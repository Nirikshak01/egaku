import React, { useEffect, useMemo, useRef, useState } from 'react';
import { parseEgakuWithDiagnostics } from '../engine/parser';
import { EGAKU_PRESETS } from '../engine/presets';
import { updateCanvasFormatInProgram } from '../engine/programTransforms';
import { serializeEgakuTree, treesStructurallyEqual } from '../engine/serializer';
import { wrapOrUpdateAdjustInTree } from '../engine/treeOps';
import { EgakuCanvas } from '../engine/EgakuCanvas';
import {
  FORMAT_SPECS,
  type CanvasFormat,
} from '../engine/types';

const ALL_FORMATS = Object.keys(FORMAT_SPECS) as CanvasFormat[];

interface SelfTestCase {
  id: string;
  title: string;
  presetId: string;
  format: CanvasFormat;
  program: string;
  kind: 'native' | 'reflow' | 'adjust';
}

interface SelfTestCheckResult {
  id: string;
  parsePass: boolean;
  roundTripPass: boolean;
  zeroUnresolved: boolean;
  noTextOverflow: boolean;
  noCollisions: boolean;
  noArtboardOverflow: boolean;
  nodeIdsPresent: boolean;
  allPass: boolean;
  details: string[];
}

function buildCases(): SelfTestCase[] {
  const cases: SelfTestCase[] = [];

  for (const preset of EGAKU_PRESETS) {
    cases.push({
      id: `${preset.id}::native`,
      title: preset.title,
      presetId: preset.id,
      format: preset.format,
      program: preset.program,
      kind: 'native',
    });
  }

  for (const preset of EGAKU_PRESETS) {
    for (const format of ALL_FORMATS) {
      if (format === preset.format) continue;
      cases.push({
        id: `${preset.id}::${format}`,
        title: `${preset.title} → ${FORMAT_SPECS[format].label}`,
        presetId: preset.id,
        format,
        program: updateCanvasFormatInProgram(preset.program, format),
        kind: 'reflow',
      });
    }
  }

  const parsedSwiss = parseEgakuWithDiagnostics(EGAKU_PRESETS[0].program);
  if (parsedSwiss.parseResult.root) {
    const adjustedRoot = wrapOrUpdateAdjustInTree(
      parsedSwiss.parseResult.root,
      'heroTitle',
      { dx: 1.5, dy: -1, scaleX: 1, scaleY: 1, rotate: -1, z: 5 }
    );
    cases.push({
      id: 'adjust-wrapper-check',
      title: 'Adjust() wrapper round-trip',
      presetId: 'swiss-editorial',
      format: 'poster-2x3',
      program: serializeEgakuTree(adjustedRoot, {
        statementOrder: parsedSwiss.statementOrder,
      }),
      kind: 'adjust',
    });
  }

  return cases;
}

function rectsOverlap(
  a: DOMRect,
  b: DOMRect,
  tolerance = 1
): boolean {
  const xOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return xOverlap > tolerance && yOverlap > tolerance;
}

export const SelfTestPage: React.FC<{ onNavigateStudio: () => void }> = ({
  onNavigateStudio,
}) => {
  const testCases = useMemo(() => buildCases(), []);

  const parsedCases = useMemo(
    () =>
      testCases.map((tc) => {
        const parsed = parseEgakuWithDiagnostics(tc.program);
        const reSerialized = parsed.parseResult.root
          ? serializeEgakuTree(parsed.parseResult.root, {
              statementOrder: parsed.statementOrder,
              stateDeclarations: parsed.parseResult.stateDeclarations,
            })
          : '';
        const reparsed = reSerialized
          ? parseEgakuWithDiagnostics(reSerialized)
          : null;
        return {
          ...tc,
          parsed,
          reSerialized,
          reparsed,
        };
      }),
    [testCases]
  );

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [results, setResults] = useState<SelfTestCheckResult[]>([]);
  const [status, setStatus] = useState<'running' | 'complete'>('running');

  useEffect(() => {
    let cancelled = false;

    const runChecks = async () => {
      if (typeof document !== 'undefined' && 'fonts' in document) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore
        }
      }

      // Let ResizeObserver, font loading and DisplayType binary search settle.
      await new Promise((r) => setTimeout(r, 900));
      if (cancelled) return;

      const nextResults: SelfTestCheckResult[] = parsedCases.map((item) => {
        const details: string[] = [];
        const root = item.parsed.parseResult.root;

        const parsePass =
          Boolean(root) &&
          item.parsed.diagnostics.filter((d) => d.source !== 'unresolved').length === 0;
        if (!parsePass) {
          details.push(
            `Parse errors: ${item.parsed.diagnostics.map((d) => d.message).join('; ')}`
          );
        }

        const zeroUnresolved = item.parsed.parseResult.meta.unresolved.length === 0;
        if (!zeroUnresolved) {
          details.push(
            `Unresolved refs: ${item.parsed.parseResult.meta.unresolved.join(', ')}`
          );
        }

        const roundTripPass = Boolean(
          root &&
            item.reparsed?.parseResult.root &&
            item.reparsed.diagnostics.length === 0 &&
            treesStructurallyEqual(root, item.reparsed.parseResult.root)
        );
        if (!roundTripPass) {
          details.push('parse(serialize(parse(code))) AST mismatch');
        }

        const container = cardRefs.current[item.id];
        const artboard = container?.querySelector(
          '[data-testid="egaku-canvas-artboard"]'
        ) as HTMLElement | null;

        let noTextOverflow = true;
        let noCollisions = true;
        let noArtboardOverflow = true;
        let nodeIdsPresent = false;

        if (!artboard) {
          noTextOverflow = false;
          noCollisions = false;
          noArtboardOverflow = false;
          details.push('Artboard DOM element missing');
        } else {
          const spec = FORMAT_SPECS[item.format] ?? FORMAT_SPECS['poster-2x3'];
          if (
            artboard.offsetWidth !== spec.width ||
            artboard.offsetHeight !== spec.height
          ) {
            noArtboardOverflow = false;
            details.push(
              `Logical stage ${artboard.offsetWidth}x${artboard.offsetHeight} !== ${spec.width}x${spec.height}`
            );
          }

          const nodeEls = Array.from(
            artboard.querySelectorAll<HTMLElement>('[data-node-type]')
          );
          nodeIdsPresent =
            nodeEls.length >= 2 &&
            nodeEls.every((el) => Boolean(el.getAttribute('data-node-id')));
          if (!nodeIdsPresent) {
            details.push('Missing data-node-id attributes on rendered nodes');
          }

          const artboardRect = artboard.getBoundingClientRect();
          const scale =
            artboardRect.width / Math.max(1, artboard.offsetWidth) || 1;
          const tol = 3 * scale;

          const textBoxes = Array.from(
            artboard.querySelectorAll<HTMLElement>('[data-text-box="true"]')
          );

          for (const tb of textBoxes) {
            const nid = tb.getAttribute('data-node-id') || 'unknown';

            // Horizontal text clipping (unbreakable word wider than its box).
            if (tb.scrollWidth > tb.clientWidth + 2) {
              noTextOverflow = false;
              details.push(
                `Horizontal overflow in "${nid}": scrollWidth ${tb.scrollWidth} > ${tb.clientWidth}`
              );
            }

            const rect = tb.getBoundingClientRect();
            if (
              rect.left < artboardRect.left - tol ||
              rect.right > artboardRect.right + tol ||
              rect.top < artboardRect.top - tol ||
              rect.bottom > artboardRect.bottom + tol
            ) {
              noTextOverflow = false;
              details.push(`Text box "${nid}" extends outside the artboard`);
            }

            const parent = tb.parentElement;
            if (parent) {
              const pr = parent.getBoundingClientRect();
              if (
                rect.left < pr.left - tol ||
                rect.right > pr.right + tol ||
                rect.top < pr.top - tol ||
                rect.bottom > pr.bottom + tol
              ) {
                noTextOverflow = false;
                details.push(`Text box "${nid}" overflows its parent box`);
              }
            }
          }

          for (let i = 0; i < textBoxes.length; i++) {
            for (let j = i + 1; j < textBoxes.length; j++) {
              const a = textBoxes[i];
              const b = textBoxes[j];
              if (a.contains(b) || b.contains(a)) continue;
              const ra = a.getBoundingClientRect();
              const rb = b.getBoundingClientRect();
              if (ra.width <= 0 || rb.width <= 0) continue;
              if (rectsOverlap(ra, rb, 1.5)) {
                noCollisions = false;
                details.push(
                  `Text collision between "${a.getAttribute('data-node-id')}" and "${b.getAttribute('data-node-id')}"`
                );
              }
            }
          }
        }

        const allPass =
          parsePass &&
          roundTripPass &&
          zeroUnresolved &&
          noTextOverflow &&
          noCollisions &&
          noArtboardOverflow &&
          nodeIdsPresent;

        return {
          id: item.id,
          parsePass,
          roundTripPass,
          zeroUnresolved,
          noTextOverflow,
          noCollisions,
          noArtboardOverflow,
          nodeIdsPresent,
          allPass,
          details,
        };
      });

      setResults(nextResults);
      setStatus('complete');
    };

    runChecks();

    return () => {
      cancelled = true;
    };
  }, [parsedCases]);

  const passedCount = results.filter((r) => r.allPass).length;
  const totalCount = parsedCases.length;
  const allGreen = status === 'complete' && passedCount === totalCount;

  return (
    <div className="min-h-screen bg-[var(--wall)] text-[var(--ink)] p-6 sm:p-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Engine self-test
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1">
              {totalCount} cases: every preset, every format reflow, round-trip
              AST equality, text bounds and collisions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              data-testid="selftest-summary"
              data-status={status}
              data-all-pass={allGreen ? 'true' : 'false'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                status === 'running'
                  ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--muted)]'
                  : allGreen
                  ? 'bg-[var(--success-bg)] border-[var(--success)]/40 text-[var(--success)]'
                  : 'bg-[var(--danger-bg)] border-[var(--danger)]/40 text-[var(--danger-ink)]'
              }`}
            >
              {status === 'running'
                ? 'Running checks…'
                : allGreen
                ? `All pass (${passedCount}/${totalCount})`
                : `Fail (${passedCount}/${totalCount} passed)`}
            </div>

            <button
              type="button"
              onClick={onNavigateStudio}
              className="px-3.5 py-2 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] rounded-lg cursor-pointer"
            >
              Open studio
            </button>
          </div>
        </header>

        <section className="bg-[var(--surface)] border border-[var(--line)] rounded-lg overflow-hidden">
          <div className="max-h-[460px] overflow-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-[var(--line)] bg-[var(--wall)] text-[11px] text-[var(--muted)]">
                  <th className="py-2.5 px-3 font-medium">Case</th>
                  <th className="py-2.5 px-3 font-medium">Format</th>
                  <th className="py-2.5 px-3 font-medium">Parse</th>
                  <th className="py-2.5 px-3 font-medium">Round-trip</th>
                  <th className="py-2.5 px-3 font-medium">Refs</th>
                  <th className="py-2.5 px-3 font-medium">Text fit</th>
                  <th className="py-2.5 px-3 font-medium">Collision</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {parsedCases.map((item) => {
                  const res = results.find((r) => r.id === item.id);
                  const spec = FORMAT_SPECS[item.format];
                  const pass = (v: boolean | undefined) =>
                    res ? (v ? 'PASS' : 'FAIL') : '…';
                  return (
                    <tr key={item.id} data-testid={`selftest-row-${item.id}`}>
                      <td className="py-2 px-3 font-medium">
                        {item.title}
                        {item.kind !== 'native' ? (
                          <span className="ml-1.5 text-[10px] text-[var(--muted)]">
                            {item.kind === 'adjust' ? 'adjust' : 'reflow'}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2 px-3 text-[11px] text-[var(--muted)] whitespace-nowrap">
                        {spec.width}×{spec.height}
                      </td>
                      <td className="py-2 px-3">
                        {pass(res?.parsePass && res?.zeroUnresolved)}
                      </td>
                      <td className="py-2 px-3">
                        {pass(res?.roundTripPass)}
                      </td>
                      <td className="py-2 px-3">
                        {pass(res?.zeroUnresolved)}
                      </td>
                      <td className="py-2 px-3">
                        {pass(res?.noTextOverflow && res?.noArtboardOverflow)}
                      </td>
                      <td className="py-2 px-3">
                        {pass(res?.noCollisions)}
                      </td>
                      <td className="py-2 px-3 font-semibold">
                        {res ? (
                          <span
                            className={
                              res.allPass ? 'text-[var(--success)]' : 'text-[var(--danger-ink)]'
                            }
                          >
                            {res.allPass ? 'PASS' : 'FAIL'}
                          </span>
                        ) : (
                          '…'
                        )}
                      </td>
                      <td className="py-2 px-3 text-[11px] text-[var(--muted)] max-w-[360px]">
                        {res && res.details.length > 0
                          ? res.details.join(' | ')
                          : 'OK'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
          {parsedCases.map((item) => (
            <div
              key={item.id}
              className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-2.5 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--muted)]">
                <span className="font-medium text-[var(--ink)] truncate">
                  {item.kind === 'native'
                    ? item.title
                    : `${EGAKU_PRESETS.find((p) => p.id === item.presetId)?.title ?? ''} · ${item.kind}`}
                </span>
                <span className="shrink-0">
                  {FORMAT_SPECS[item.format].ratio}
                </span>
              </div>
              <div
                ref={(el) => {
                  cardRefs.current[item.id] = el;
                }}
                className="w-full bg-[var(--wall)] p-1.5 rounded"
              >
                <EgakuCanvas
                  root={item.parsed.parseResult.root}
                  fitMode="width"
                />
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};
