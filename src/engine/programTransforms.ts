import { isElementNode, type ElementNode, type ParseResult } from '@openuidev/lang-core';
import { extractStatementLineMap, parseEgakuProgram } from './parser';
import { serializeEgakuTree } from './serializer';
import {
  cloneElementTree,
  makeUniqueStatementId,
} from './treeOps';
import type { CanvasFormat, DuotoneFilter } from './types';

export interface ProgramInspection {
  lineCount: number;
  statementCount: number;
  componentCount: number;
  equivalentRawSvgLines: number;
  format: CanvasFormat;
  grain: number;
  halftone: 'none' | 'subtle' | 'bold';
  duotone: DuotoneFilter;
  componentBreakdown: Array<{ name: string; count: number }>;
}

function walkElements(
  node: ElementNode,
  visit: (el: ElementNode) => void
): void {
  visit(node);
  for (const val of Object.values(node.props ?? {})) {
    walkValue(val, visit);
  }
}

function walkValue(val: unknown, visit: (el: ElementNode) => void): void {
  if (!val || typeof val !== 'object') return;
  if (isElementNode(val)) {
    walkElements(val, visit);
  } else if (Array.isArray(val)) {
    for (const item of val) walkValue(item, visit);
  }
}

function collectStatementIds(root: ElementNode, out = new Set<string>()): Set<string> {
  walkElements(root, (el) => {
    if (el.statementId) out.add(el.statementId);
  });
  return out;
}

export function updateCanvasFormatInProgram(
  source: string,
  nextFormat: CanvasFormat
): string {
  const parsed = parseEgakuProgram(source);
  if (!parsed.root || parsed.root.typeName !== 'Canvas') return source;
  const nextRoot = cloneElementTree(parsed.root);
  nextRoot.props = {
    ...nextRoot.props,
    format: nextFormat,
  };
  const { order } = extractStatementLineMap(source);
  return serializeEgakuTree(nextRoot, {
    statementOrder: order,
    stateDeclarations: parsed.stateDeclarations,
  });
}

export function updateCanvasPostProcessingInProgram(
  source: string,
  patch: { grain?: number; halftone?: 'none' | 'subtle' | 'bold' }
): string {
  const parsed = parseEgakuProgram(source);
  if (!parsed.root || parsed.root.typeName !== 'Canvas') return source;
  const nextRoot = cloneElementTree(parsed.root);
  const nextProps = { ...nextRoot.props };
  if (typeof patch.grain === 'number') {
    nextProps.grain = Math.max(0, Math.min(1, Number(patch.grain.toFixed(2))));
  }
  if (patch.halftone) {
    nextProps.halftone = patch.halftone;
  }
  nextRoot.props = nextProps;
  const { order } = extractStatementLineMap(source);
  return serializeEgakuTree(nextRoot, {
    statementOrder: order,
    stateDeclarations: parsed.stateDeclarations,
  });
}

export function updateDuotonesInProgram(
  source: string,
  duotone: DuotoneFilter
): string {
  const parsed = parseEgakuProgram(source);
  if (!parsed.root) return source;
  const nextRoot = cloneElementTree(parsed.root);
  walkElements(nextRoot, (el) => {
    if (el.typeName === 'PhotoFrame' || el.typeName === 'SplitPanels') {
      el.props = {
        ...el.props,
        duotone,
      };
    }
  });
  const { order } = extractStatementLineMap(source);
  return serializeEgakuTree(nextRoot, {
    statementOrder: order,
    stateDeclarations: parsed.stateDeclarations,
  });
}

export function insertAssetIntoProgram(
  source: string,
  assetValue: string,
  kind: 'photo' | 'icon'
): string {
  const cleanVal = assetValue.trim();
  if (!cleanVal) return source;

  const parsed = parseEgakuProgram(source);
  if (!parsed.root) return source;

  const nextRoot = cloneElementTree(parsed.root);
  let replaced = false;

  if (kind === 'photo') {
    walkElements(nextRoot, (el) => {
      if (replaced) return;
      if (el.typeName === 'PhotoFrame') {
        el.props = { ...el.props, src: cleanVal };
        replaced = true;
      } else if (el.typeName === 'SplitPanels') {
        el.props = { ...el.props, imageUrl: cleanVal };
        replaced = true;
      }
    });
  } else {
    walkElements(nextRoot, (el) => {
      if (replaced) return;
      if (el.typeName === 'IconMark' || el.typeName === 'LogoLockup') {
        el.props = { ...el.props, icon: cleanVal };
        replaced = true;
      }
    });
  }

  if (!replaced && nextRoot.typeName === 'Canvas') {
    const usedIds = collectStatementIds(nextRoot);
    const varName = makeUniqueStatementId(
      kind === 'photo' ? 'insertedPhoto' : 'insertedIcon',
      usedIds
    );
    const newNode: ElementNode =
      kind === 'photo'
        ? {
            type: 'element',
            statementId: varName,
            componentId: varName,
            typeName: 'PhotoFrame',
            partial: false,
            props: {
              src: cleanVal,
              fit: 'cover',
              duotone: 'none',
              clipShape: 'rect',
              contrast: 1.08,
            },
          }
        : {
            type: 'element',
            statementId: varName,
            componentId: varName,
            typeName: 'IconMark',
            partial: false,
            props: {
              icon: cleanVal,
              size: 'lg',
              color: (nextRoot.props.ink as string | undefined) ?? '#111111',
              shape: 'none',
            },
          };

    const existingChildren = Array.isArray(nextRoot.props.children)
      ? [...nextRoot.props.children]
      : [];
    existingChildren.push(newNode);
    nextRoot.props = {
      ...nextRoot.props,
      children: existingChildren,
    };
  }

  const { order } = extractStatementLineMap(source);
  return serializeEgakuTree(nextRoot, {
    statementOrder: order,
    stateDeclarations: parsed.stateDeclarations,
  });
}

export function inspectProgramStats(
  source: string,
  parseResult: ParseResult
): ProgramInspection {
  const nonEmptyLines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const counts = new Map<string, number>();
  let format: CanvasFormat = 'poster-2x3';
  let grain = 0.16;
  let halftone: 'none' | 'subtle' | 'bold' = 'none';
  let duotone: DuotoneFilter = 'none';
  let foundDuotone = false;

  if (parseResult.root) {
    walkElements(parseResult.root, (el) => {
      counts.set(el.typeName, (counts.get(el.typeName) ?? 0) + 1);
      if (el.typeName === 'Canvas') {
        if (typeof el.props.format === 'string') {
          format = el.props.format as CanvasFormat;
        }
        if (typeof el.props.grain === 'number' && Number.isFinite(el.props.grain)) {
          grain = el.props.grain;
        }
        if (
          el.props.halftone === 'none' ||
          el.props.halftone === 'subtle' ||
          el.props.halftone === 'bold'
        ) {
          halftone = el.props.halftone;
        }
      }
      if (
        !foundDuotone &&
        (el.typeName === 'PhotoFrame' || el.typeName === 'SplitPanels') &&
        typeof el.props.duotone === 'string'
      ) {
        duotone = el.props.duotone as DuotoneFilter;
        foundDuotone = true;
      }
    });
  }

  const componentCount = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
  const componentBreakdown = Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const equivalentRawSvgLines = Math.max(80, componentCount * 28);

  return {
    lineCount: nonEmptyLines.length,
    statementCount: parseResult.meta.statementCount,
    componentCount,
    equivalentRawSvgLines,
    format,
    grain,
    halftone,
    duotone,
    componentBreakdown,
  };
}
