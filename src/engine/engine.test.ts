import test from 'node:test';
import assert from 'node:assert/strict';
import { egakuLibrary, EGAKU_COMPONENTS } from './library';
import {
  createEgakuStreamingParser,
  extractStatementLineMap,
  getEgakuSystemPrompt,
  mergeEgakuStatements,
  parseEgakuProgram,
  parseEgakuWithDiagnostics,
  parseWithLastGood,
  stripOpenUIFences,
} from './parser';
import { EGAKU_PRESETS } from './presets';
import { SvgFilters, DUOTONE_CONFIGS, getDuotoneFilterCss } from './SvgFilters';
import {
  serializeEgakuTree,
  treesStructurallyEqual,
} from './serializer';
import {
  applyTreeOperation,
  findNodeById,
  wrapOrUpdateAdjustInTree,
} from './treeOps';
import {
  insertAssetIntoProgram,
  inspectProgramStats,
  updateCanvasFormatInProgram,
  updateCanvasPostProcessingInProgram,
  updateDuotonesInProgram,
} from './programTransforms';
import { FORMAT_SPECS } from './types';

test('library registers all 28 semantic graphic components with Canvas root and Adjust', () => {
  assert.equal(EGAKU_COMPONENTS.length, 28);
  assert.equal(Object.keys(egakuLibrary.components).length, 28);
  assert.equal(egakuLibrary.root, 'Canvas');

  const jsonSchema = egakuLibrary.toJSONSchema();
  assert.ok(jsonSchema.$defs, 'Expected JSON Schema $defs to exist');
  for (const comp of EGAKU_COMPONENTS) {
    assert.ok(jsonSchema.$defs[comp.name], `Missing $defs entry for ${comp.name}`);
  }
  assert.ok(jsonSchema.$defs.Adjust, 'Missing $defs entry for Adjust');
  assert.ok(jsonSchema.$defs.GlassCard, 'Missing $defs entry for GlassCard');
  assert.ok(jsonSchema.$defs.AuraMesh, 'Missing $defs entry for AuraMesh');
  assert.ok(jsonSchema.$defs.SpecTable, 'Missing $defs entry for SpecTable');
  assert.ok(jsonSchema.$defs.ArcText, 'Missing $defs entry for ArcText');
  assert.ok(jsonSchema.$defs.TextureOverlay, 'Missing $defs entry for TextureOverlay');
  assert.ok(jsonSchema.$defs.TapeStrip, 'Missing $defs entry for TapeStrip');
  assert.ok(jsonSchema.$defs.CrosshairHUD, 'Missing $defs entry for CrosshairHUD');
  assert.ok(jsonSchema.$defs.MarqueeBand, 'Missing $defs entry for MarqueeBand');
  assert.ok(jsonSchema.$defs.PolaroidCard, 'Missing $defs entry for PolaroidCard');
});

test('FORMAT_SPECS defines exact Phase 1 logical pixel stage dimensions', () => {
  assert.deepEqual(
    { w: FORMAT_SPECS['poster-2x3'].width, h: FORMAT_SPECS['poster-2x3'].height },
    { w: 1080, h: 1620 }
  );
  assert.deepEqual(
    { w: FORMAT_SPECS['poster-4x5'].width, h: FORMAT_SPECS['poster-4x5'].height },
    { w: 1080, h: 1350 }
  );
  assert.deepEqual(
    { w: FORMAT_SPECS['thumb-16x9'].width, h: FORMAT_SPECS['thumb-16x9'].height },
    { w: 1280, h: 720 }
  );
  assert.deepEqual(
    { w: FORMAT_SPECS['banner-3x1'].width, h: FORMAT_SPECS['banner-3x1'].height },
    { w: 1500, h: 500 }
  );
  assert.deepEqual(
    { w: FORMAT_SPECS['square-1x1'].width, h: FORMAT_SPECS['square-1x1'].height },
    { w: 1080, h: 1080 }
  );
  assert.deepEqual(
    { w: FORMAT_SPECS['story-9x16'].width, h: FORMAT_SPECS['story-9x16'].height },
    { w: 1080, h: 1920 }
  );
  assert.deepEqual(
    { w: FORMAT_SPECS['logo-1x1'].width, h: FORMAT_SPECS['logo-1x1'].height },
    { w: 1080, h: 1080 }
  );
});

test('library.prompt() generates complete OpenUI Lang system prompt', () => {
  const prompt = getEgakuSystemPrompt();
  assert.ok(prompt.includes('Canvas('));
  assert.ok(prompt.includes('Adjust('));
  assert.ok(prompt.includes('DisplayType('));
  assert.ok(prompt.includes('LayeredStage('));
  assert.ok(prompt.includes('LogoLockup('));
});

test('all 106 presets parse cleanly with zero errors and round-trip identically via parse(serialize(parse(code)))', () => {
  assert.equal(EGAKU_PRESETS.length, 106);
  const categories = new Set(EGAKU_PRESETS.map((p) => p.category));
  const formats = new Set(EGAKU_PRESETS.map((p) => p.format));
  assert.equal(categories.size, 10, `expected all 10 categories, got: ${[...categories].join(', ')}`);
  assert.equal(formats.size, 7, `expected all 7 formats, got: ${[...formats].join(', ')}`);
  for (const preset of EGAKU_PRESETS) {
    const detailed = parseEgakuWithDiagnostics(preset.program);
    const result = detailed.parseResult;
    assert.ok(result.root, `Preset "${preset.id}" failed to produce a root node`);
    assert.equal(result.root.typeName, 'Canvas');
    assert.equal(
      detailed.diagnostics.length,
      0,
      `Preset "${preset.id}" had diagnostics: ${JSON.stringify(detailed.diagnostics)}`
    );
    assert.equal(result.root.props.format, preset.format);

    const serialized = serializeEgakuTree(result.root, {
      statementOrder: detailed.statementOrder,
    });
    const reparsed = parseEgakuWithDiagnostics(serialized);
    assert.equal(
      reparsed.diagnostics.length,
      0,
      `Reparsed preset "${preset.id}" had diagnostics: ${JSON.stringify(reparsed.diagnostics)}`
    );
    assert.equal(
      treesStructurallyEqual(result.root, reparsed.parseResult.root),
      true,
      `Round-trip AST mismatch for preset "${preset.id}"`
    );
  }
});

test('serializer preserves statement names/order and safely escapes quotes, newlines, and Unicode', () => {
  const trickyText = 'Line 1 "Quoted" \\ Slash\nLine 2 · 東京深夜映画祭';
  const prog = [
    'root = Canvas("poster-2x3", "#F3EFE6", "#111111", "#D92B2B", 0.2, "none", "editorial", [hero, jpCopy])',
    `hero = DisplayType("FORM FOLLOWS GRID", "anton", "xl", "solid", "#111111", "normal", "left")`,
    `jpCopy = EditorialCopy(${JSON.stringify(trickyText)}, 1, false, "sm", "#111111", false)`,
  ].join('\n');

  const parsed1 = parseEgakuWithDiagnostics(prog);
  assert.equal(parsed1.hasErrors, false);
  assert.ok(parsed1.parseResult.root);

  const serialized = serializeEgakuTree(parsed1.parseResult.root, {
    statementOrder: parsed1.statementOrder,
  });
  assert.ok(serialized.startsWith('root = Canvas('));
  assert.ok(serialized.includes('hero = DisplayType('));
  assert.ok(serialized.includes('jpCopy = EditorialCopy('));

  const parsed2 = parseEgakuWithDiagnostics(serialized);
  assert.equal(parsed2.hasErrors, false);
  assert.equal(treesStructurallyEqual(parsed1.parseResult.root, parsed2.parseResult.root), true);
  const copyNode = findNodeById(parsed2.parseResult.root, 'jpCopy');
  assert.equal(copyNode?.props.text, trickyText);
});

test('parser strips markdown fences, reports line numbers on errors, and keeps last good render', () => {
  const fenced = [
    '```openui',
    'root = Canvas("thumb-16x9", "#111111", "#FFFFFF", "#FF3B30", 0.1, "none", "editorial", [headline])',
    'headline = DisplayType("FENCED OK", "anton", "lg", "solid", "#FFFFFF", "normal", "left")',
    '```',
  ].join('\n');

  assert.ok(stripOpenUIFences(fenced).startsWith('root = Canvas('));
  const goodRes = parseWithLastGood(fenced, null);
  assert.equal(goodRes.hasErrors, false);
  assert.equal(goodRes.usedLastGood, false);
  assert.ok(goodRes.renderRoot);

  const broken = [
    'root = Canvas("thumb-16x9", "#111111", "#FFFFFF", "#FF3B30", 0.1, "none", "editorial", [missingRef])',
    'this is broken syntax without equals',
  ].join('\n');

  const { syntaxDiagnostics } = extractStatementLineMap(broken);
  assert.ok(syntaxDiagnostics.some((d) => d.line === 2));

  const badRes = parseWithLastGood(broken, goodRes.renderRoot);
  assert.equal(badRes.hasErrors, true);
  assert.equal(badRes.usedLastGood, true);
  assert.equal(badRes.renderRoot, goodRes.renderRoot);
  assert.ok(badRes.diagnostics.some((d) => d.line === 1 || d.line === 2));
});

test('Adjust wrapper and mergeStatements round-trip cleanly without breaking neighbor order', () => {
  const swiss = EGAKU_PRESETS[0].program;
  const withAdjust = applyTreeOperation(swiss, (root) =>
    wrapOrUpdateAdjustInTree(root, 'heroTitle', {
      dx: 2.5,
      dy: -1.5,
      scaleX: 1.05,
      scaleY: 1.05,
      rotate: -3,
      z: 6,
    })
  );

  const parsedAdj = parseEgakuWithDiagnostics(withAdjust);
  assert.equal(parsedAdj.hasErrors, false);
  assert.ok(withAdjust.includes('heroTitleAdj = Adjust(heroTitle, 2.5, -1.5, 1.05, 1.05, -3, 6)'));

  // Updating the same node updates existing Adjust in-place instead of nesting Adjust(Adjust(...))
  const updatedAdj = applyTreeOperation(withAdjust, (root) =>
    wrapOrUpdateAdjustInTree(root, 'heroTitle', { dx: 4 })
  );
  assert.equal(updatedAdj.match(/Adjust\(/g)?.length, 1);

  // mergeStatements patches a single node while preserving others
  const merged = mergeEgakuStatements(
    swiss,
    'subTitle = DisplayType("Refined Subtitle", "serif", "md", "italic-serif", "#D92B2B", "normal", "left")'
  );
  const parsedMerged = parseEgakuWithDiagnostics(merged);
  assert.equal(parsedMerged.hasErrors, false);
  assert.equal(
    findNodeById(parsedMerged.parseResult.root, 'subTitle')?.props.text,
    'Refined Subtitle'
  );
});

test('createEgakuStreamingParser incrementally parses character chunks and converges cleanly', () => {
  const preset = EGAKU_PRESETS[0];
  const sp = createEgakuStreamingParser();

  let sawIntermediateResult = false;
  const chunkSize = 18;
  for (let i = 0; i < preset.program.length; i += chunkSize) {
    const slice = preset.program.slice(0, i + chunkSize);
    const partial = sp.set(slice, false);
    if (partial.root) {
      sawIntermediateResult = true;
    }
  }

  const finalResult = sp.set(preset.program, true);
  assert.ok(sawIntermediateResult, 'Expected progressive root during streaming');
  assert.ok(finalResult.root, 'Expected final root after stream completion');
  assert.equal(finalResult.meta.errors.length, 0);
  assert.equal(finalResult.meta.incomplete, false);
});

test('SVG duotone filter suite covers all 6 print duotones with scoped filter IDs', () => {
  assert.equal(DUOTONE_CONFIGS.length, 6);
  assert.equal(typeof SvgFilters, 'function');
  assert.equal(getDuotoneFilterCss('none'), undefined);
  assert.equal(getDuotoneFilterCss('crimson-noir'), 'url(#egaku-duotone-crimson-noir)');
  assert.equal(
    getDuotoneFilterCss('crimson-noir', 'egk-123'),
    'url(#egk-123-duotone-crimson-noir)'
  );
});

test('programTransforms update format, grain, halftone, duotone, and assets while staying schema-valid', () => {
  const cinema = EGAKU_PRESETS[1].program;
  const reflowed = updateCanvasFormatInProgram(cinema, 'thumb-16x9');
  const reflowParsed = parseEgakuProgram(reflowed);
  assert.equal(reflowParsed.root?.props.format, 'thumb-16x9');
  assert.equal(reflowParsed.meta.errors.length, 0);

  const tweaked = updateCanvasPostProcessingInProgram(reflowed, { grain: 0.4, halftone: 'none' });
  const tweakedParsed = parseEgakuProgram(tweaked);
  assert.equal(tweakedParsed.root?.props.grain, 0.4);
  assert.equal(tweakedParsed.root?.props.halftone, 'none');

  const recolored = updateDuotonesInProgram(tweaked, 'cobalt-cream');
  assert.ok(recolored.includes('"cobalt-cream"'));
  assert.equal(parseEgakuProgram(recolored).meta.errors.length, 0);

  const withAsset = insertAssetIntoProgram(recolored, 'https://example.com/tokyo.jpg', 'photo');
  assert.ok(withAsset.includes('https://example.com/tokyo.jpg'));
  assert.equal(parseEgakuProgram(withAsset).meta.errors.length, 0);

  const stats = inspectProgramStats(withAsset, parseEgakuProgram(withAsset));
  assert.equal(stats.format, 'thumb-16x9');
  assert.equal(stats.grain, 0.4);
  assert.equal(stats.halftone, 'none');
  assert.equal(stats.duotone, 'cobalt-cream');
  assert.ok(stats.equivalentRawSvgLines > stats.lineCount);
});

test('v2.7 components, 4 new fonts, and new FX parse and round-trip cleanly', () => {
  const prog = `root = Canvas("poster-4x5", "#0B0F1A", "#F4F6FA", "#FF3D68", 0.25, "subtle", "editorial", [stage, badges, arc])
stage = LayeredStage(aura, glass, null)
aura = AuraMesh(["#4F46E5", "#EC4899", "#06B6D4"], "orbs", 0.85, 68)
glass = GlassCard(22, 0.16, "#FFFFFF", 0.36, 2.2, "editorial", [h1, h2, h3, h4, plate, tbl])
h1 = DisplayType("A24 NIGHT", "bebas", "xl", "blur-focus", "#F4F6FA", "normal", "left")
h2 = DisplayType("Luxury Edition", "playfair", "md", "solid", "#F4F6FA", "normal", "left")
h3 = DisplayType("handwritten note", "script", "md", "solid", "#FF3D68", "normal", "left")
h4 = DisplayType("VINYL 01", "unbounded", "lg", "slant-kinetic", "#F4F6FA", "normal", "left")
plate = PhotoFrame("https://example.com/art.jpg", "cover", "matte-frame", "rect", 1.1, null)
tbl = SpecTable(["DIR | C. WELLS", "YEAR | 2026"], "credits", 1, "#F4F6FA33", "#F4F6FA")
badges = EditorialGrid(2, 1, "tight", null, [b1, b2])
b1 = StickerBadge("R", "ADULT", "rating-box", "#E11D48", "#FFFFFF", -2)
b2 = StickerBadge("DROP ALERT", "LIMITED", "hazard", "#FACC15", "#111111", 3)
arc = ArcText("EGAKU v2.7 · STUDIO ·", "circle", "unbounded", "md", "#F4F6FA", "0.14em", 0)`;

  const detailed = parseEgakuWithDiagnostics(prog);
  assert.equal(detailed.diagnostics.length, 0, JSON.stringify(detailed.diagnostics));
  assert.ok(detailed.parseResult.root);

  const serialized = serializeEgakuTree(detailed.parseResult.root, {
    statementOrder: detailed.statementOrder,
  });
  const reparsed = parseEgakuWithDiagnostics(serialized);
  assert.equal(reparsed.diagnostics.length, 0, JSON.stringify(reparsed.diagnostics));
  assert.equal(treesStructurallyEqual(detailed.parseResult.root, reparsed.parseResult.root), true);

  assert.equal(getDuotoneFilterCss('matte-frame'), undefined);
  assert.equal(getDuotoneFilterCss('dither-mono'), 'url(#egaku-duotone-dither-mono)');
  assert.equal(getDuotoneFilterCss('chromatic'), 'url(#egaku-duotone-chromatic)');
});

test('Phase 3 PhotoFrame scrim/vignette/blendMode and TextureOverlay kinds parse and round-trip cleanly', () => {
  const prog = `root = Canvas("poster-2x3", "#0C0C0E", "#F5F2EB", "#E11D48", 0.2, "none", "editorial", [plate, fold, grunge, dust, dots, scan, copy, riso])
plate = PhotoFrame("https://example.com/poster.jpg", "cover", "crimson-noir", "rect", 1.2, "CAP", 50, 40, 1.1, false, "duotone-fade", 0.72, 0.45, "multiply")
fold = TextureOverlay("paper-fold", 0.35, "#111111", "multiply")
grunge = TextureOverlay("grunge", 0.22, "#000000", "overlay")
dust = TextureOverlay("dust", 0.4, "#F5F2EB", "screen")
dots = TextureOverlay("halftone-dots", 0.18, "#E11D48", "multiply")
scan = TextureOverlay("scanlines", 0.16, "#000000", "soft-light")
copy = TextureOverlay("photocopy", 0.2, "#111111", "darken")
riso = TextureOverlay("riso-speckle", 0.28, "#1B3BFF", "lighten")`;

  const detailed = parseEgakuWithDiagnostics(prog);
  assert.equal(detailed.diagnostics.length, 0, JSON.stringify(detailed.diagnostics));
  assert.ok(detailed.parseResult.root);

  const serialized = serializeEgakuTree(detailed.parseResult.root, {
    statementOrder: detailed.statementOrder,
  });
  const reparsed = parseEgakuWithDiagnostics(serialized);
  assert.equal(reparsed.diagnostics.length, 0, JSON.stringify(reparsed.diagnostics));
  assert.equal(
    treesStructurallyEqual(detailed.parseResult.root, reparsed.parseResult.root),
    true
  );
});

test('v2.2 fonts (dela, oswald, dmserif, bricolage) and components (TapeStrip, CrosshairHUD, MarqueeBand, PolaroidCard) round-trip identically', () => {
  const prog = `root = Canvas("poster-4x5", "#0C0C0E", "#F5F2EB", "#DC1E28", 0.16, "none", "none", [t1, t2, t3, t4, tape, hud, band, pol])
t1 = DisplayType("INK", "dela", "giant", "solid", "#F5F2EB", "normal", "left")
t2 = DisplayType("EDGE", "oswald", "xl", "solid", "#DC1E28", "normal", "right")
t3 = DisplayType("Atelier", "dmserif", "xl", "italic-serif", "#F5F2EB", "normal", "center")
t4 = DisplayType("DROP", "bricolage", "lg", "solid", "#F5F2EB", "normal", "left")
tape = TapeStrip("masking", "#DFC99B", -6, "md", "TKY")
hud = CrosshairHUD("viewfinder", "#F5F2EB88", "CAM-01", "4K", 2)
band = MarqueeBand("EGAKU V2.2", "oswald", "#DC1E28", "#F5F2EB", "✦", -2, "sm")
pol = PolaroidCard("https://example.com/p.jpg", "After rain", "19:42", "#FCFBF7", "#1B1917", -3, "none", "square")`;

  const detailed = parseEgakuWithDiagnostics(prog);
  assert.equal(detailed.diagnostics.length, 0, JSON.stringify(detailed.diagnostics));
  assert.ok(detailed.parseResult.root);

  const serialized = serializeEgakuTree(detailed.parseResult.root, {
    statementOrder: detailed.statementOrder,
  });
  const reparsed = parseEgakuWithDiagnostics(serialized);
  assert.equal(reparsed.diagnostics.length, 0, JSON.stringify(reparsed.diagnostics));
  assert.equal(
    treesStructurallyEqual(detailed.parseResult.root, reparsed.parseResult.root),
    true
  );
});
