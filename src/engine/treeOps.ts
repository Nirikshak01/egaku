import { isElementNode, type ElementNode } from '@openuidev/lang-core';
import {
  extractStatementLineMap,
  mergeEgakuStatements,
  parseEgakuProgram,
} from './parser';
import { serializeEgakuTree } from './serializer';

export interface AdjustPatch {
  dx?: number;
  dy?: number;
  scaleX?: number;
  scaleY?: number;
  rotate?: number;
  z?: number;
  hidden?: boolean;
}

export function cloneElementTree(node: ElementNode): ElementNode {
  return cloneValue(node) as ElementNode;
}

function cloneValue(val: unknown): unknown {
  if (val === null || val === undefined || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map(cloneValue);
  if (isElementNode(val)) {
    const nextProps: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.props ?? {})) {
      nextProps[k] = cloneValue(v);
    }
    return {
      ...val,
      props: nextProps,
    };
  }
  const obj: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    obj[k] = cloneValue(v);
  }
  return obj;
}

export function getNodeId(node: ElementNode): string | undefined {
  return node.statementId ?? node.componentId;
}

export function findNodeById(
  root: ElementNode | null | undefined,
  nodeId: string
): ElementNode | null {
  if (!root) return null;
  if (getNodeId(root) === nodeId) return root;

  for (const val of Object.values(root.props ?? {})) {
    const found = findInValue(val, nodeId);
    if (found) return found;
  }
  return null;
}

function findInValue(val: unknown, nodeId: string): ElementNode | null {
  if (!val || typeof val !== 'object') return null;
  if (isElementNode(val)) return findNodeById(val, nodeId);
  if (Array.isArray(val)) {
    for (const item of val) {
      const found = findInValue(item, nodeId);
      if (found) return found;
    }
  }
  return null;
}

function collectUsedStatementIds(root: ElementNode, out = new Set<string>()): Set<string> {
  if (root.statementId) out.add(root.statementId);
  for (const val of Object.values(root.props ?? {})) {
    collectIdsFromValue(val, out);
  }
  return out;
}

function collectIdsFromValue(val: unknown, out: Set<string>): void {
  if (!val || typeof val !== 'object') return;
  if (isElementNode(val)) {
    collectUsedStatementIds(val, out);
  } else if (Array.isArray(val)) {
    for (const item of val) collectIdsFromValue(item, out);
  }
}

export function makeUniqueStatementId(base: string, used: Set<string>): string {
  const clean = base.replace(/[^A-Za-z0-9_]/g, '') || 'node';
  if (!used.has(clean)) return clean;
  let i = 2;
  while (used.has(`${clean}${i}`)) i++;
  return `${clean}${i}`;
}

export function updateNodePropsInTree(
  root: ElementNode,
  nodeId: string,
  patch: Record<string, unknown>
): ElementNode {
  const cloned = cloneElementTree(root);
  const target = findNodeById(cloned, nodeId);
  if (!target) return cloned;
  target.props = {
    ...(target.props ?? {}),
    ...patch,
  };
  return cloned;
}

/**
 * Wraps `targetNodeId` in Adjust(child, dx, dy, scaleX, scaleY, rotate, z)
 * or updates the existing Adjust wrapper in-place without reflowing neighbors.
 */
function buildAdjustProps(
  existing: Record<string, unknown> | undefined,
  patch: AdjustPatch
): Record<string, unknown> {
  const prev = existing ?? {};
  const next: Record<string, unknown> = {
    ...prev,
    dx: patch.dx ?? (prev.dx as number | undefined) ?? 0,
    dy: patch.dy ?? (prev.dy as number | undefined) ?? 0,
    scaleX: patch.scaleX ?? (prev.scaleX as number | undefined) ?? 1,
    scaleY: patch.scaleY ?? (prev.scaleY as number | undefined) ?? 1,
    rotate: patch.rotate ?? (prev.rotate as number | undefined) ?? 0,
    z: patch.z ?? (prev.z as number | undefined) ?? 1,
  };
  const nextHidden =
    patch.hidden !== undefined ? patch.hidden : prev.hidden === true;
  if (nextHidden) next.hidden = true;
  else delete next.hidden;
  return next;
}

export function wrapOrUpdateAdjustInTree(
  root: ElementNode,
  targetNodeId: string,
  patch: AdjustPatch
): ElementNode {
  const cloned = cloneElementTree(root);
  const usedIds = collectUsedStatementIds(cloned);

  const transformNode = (node: ElementNode): ElementNode => {
    const id = getNodeId(node);

    // Case 1: target itself is already an Adjust wrapper
    if (id === targetNodeId && node.typeName === 'Adjust') {
      return {
        ...node,
        props: buildAdjustProps(node.props, patch),
      };
    }

    // Case 2: node is an Adjust wrapping the target child
    if (
      node.typeName === 'Adjust' &&
      isElementNode(node.props?.child) &&
      getNodeId(node.props.child) === targetNodeId
    ) {
      return {
        ...node,
        props: buildAdjustProps(node.props, patch),
      };
    }

    // Case 3: node itself is the non-Adjust target -> wrap it
    if (id === targetNodeId && node.typeName !== 'Canvas') {
      const wrapperId = node.statementId
        ? makeUniqueStatementId(`${node.statementId}Adj`, usedIds)
        : undefined;
      if (wrapperId) usedIds.add(wrapperId);
      return {
        type: 'element',
        statementId: wrapperId,
        componentId: wrapperId ?? node.componentId,
        typeName: 'Adjust',
        partial: false,
        hasDynamicProps: false,
        props: buildAdjustProps({ child: node }, patch),
      };
    }

    // Recurse into props
    const nextProps: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node.props ?? {})) {
      nextProps[k] = transformValue(v);
    }
    return {
      ...node,
      props: nextProps,
    };
  };

  const transformValue = (val: unknown): unknown => {
    if (!val || typeof val !== 'object') return val;
    if (isElementNode(val)) return transformNode(val);
    if (Array.isArray(val)) return val.map(transformValue);
    return val;
  };

  return transformNode(cloned);
}

/**
 * Pure tree-operation round-trip: code -> parse -> transform tree -> serialize -> code
 * while keeping existing statement names and order.
 */
export function applyTreeOperation(
  sourceCode: string,
  transform: (root: ElementNode) => ElementNode
): string {
  const parsed = parseEgakuProgram(sourceCode);
  if (!parsed.root) return sourceCode;
  const { order } = extractStatementLineMap(sourceCode);
  const nextRoot = transform(parsed.root);
  return serializeEgakuTree(nextRoot, {
    statementOrder: order,
    stateDeclarations: parsed.stateDeclarations,
  });
}

export function applyMergePatch(existingCode: string, patchCode: string): string {
  return mergeEgakuStatements(existingCode, patchCode);
}

// ---------------------------------------------------------------------------
// Phase 2 editor tree operations
// ---------------------------------------------------------------------------

export interface LocatedNode {
  node: ElementNode;
  parent: ElementNode | null;
  propKey: string | null;
  index: number | null;
  array: ElementNode[] | null;
  /** Adjust wrapper directly around this node, when one exists. */
  wrapper: ElementNode | null;
}

function locateNodeRecursive(
  current: ElementNode,
  targetId: string,
  parent: ElementNode | null,
  propKey: string | null,
  index: number | null,
  array: ElementNode[] | null
): LocatedNode | null {
  if (current.typeName === 'Adjust' && isElementNode(current.props?.child)) {
    const child = current.props.child;
    if (getNodeId(child) === targetId) {
      return { node: child, parent, propKey, index, array, wrapper: current };
    }
  }
  if (current.typeName !== 'Adjust' && getNodeId(current) === targetId) {
    return { node: current, parent, propKey, index, array, wrapper: null };
  }

  for (const [k, v] of Object.entries(current.props ?? {})) {
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) {
        const item = v[i];
        if (isElementNode(item)) {
          const found = locateNodeRecursive(
            item,
            targetId,
            current,
            k,
            i,
            v as ElementNode[]
          );
          if (found) return found;
        }
      }
    } else if (isElementNode(v)) {
      const found = locateNodeRecursive(v, targetId, current, k, null, null);
      if (found) return found;
    }
  }
  return null;
}

export function locateNodeInTree(
  root: ElementNode,
  targetId: string
): LocatedNode | null {
  return locateNodeRecursive(root, targetId, null, null, null, null);
}

/** Adjust wrappers are transparent in the UI: selection always targets the inner node id. */
export function normalizeSelectionId(root: ElementNode | null, nodeId: string): string {
  if (!root) return nodeId;
  const node = findNodeById(root, nodeId);
  if (!node) return nodeId;
  if (node.typeName === 'Adjust' && isElementNode(node.props?.child)) {
    const child = node.props.child;
    const childId = getNodeId(child);
    return childId ? normalizeSelectionId(root, childId) : nodeId;
  }
  return nodeId;
}

export interface EffectiveAdjust {
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  rotate: number;
  z: number | undefined;
  hidden: boolean;
  hasWrapper: boolean;
  wrapperId: string | null;
}

export function getEffectiveAdjust(
  root: ElementNode | null,
  nodeId: string
): EffectiveAdjust {
  const loc = root ? locateNodeInTree(root, nodeId) : null;
  const w = loc?.wrapper;
  const num = (val: unknown, fallback: number) => {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    dx: num(w?.props?.dx, 0),
    dy: num(w?.props?.dy, 0),
    scaleX: num(w?.props?.scaleX, 1),
    scaleY: num(w?.props?.scaleY, 1),
    rotate: num(w?.props?.rotate, 0),
    z:
      w?.props?.z !== undefined && w?.props?.z !== null
        ? num(w.props.z, 1)
        : undefined,
    hidden: w?.props?.hidden === true,
    hasWrapper: Boolean(w),
    wrapperId: w ? getNodeId(w) ?? null : null,
  };
}

export function deleteNodeInTree(root: ElementNode, nodeId: string): ElementNode {
  const cloned = cloneElementTree(root);
  const loc = locateNodeInTree(cloned, nodeId);
  if (!loc || loc.node.typeName === 'Canvas') return cloned;
  if (!loc.parent || !loc.array || loc.index === null) return cloned;
  loc.array.splice(loc.index, 1);
  return cloned;
}

function reIdSubtree(node: ElementNode, used: Set<string>): ElementNode {
  const cloned = cloneValue(node) as ElementNode;
  const walk = (el: ElementNode) => {
    const oldId = el.statementId ?? el.componentId;
    if (oldId) {
      const base = oldId.replace(/[^A-Za-z0-9_]/g, '') || 'node';
      const newId = makeUniqueStatementId(`${base}Copy`, used);
      used.add(newId);
      el.statementId = newId;
      el.componentId = newId;
    }
    for (const val of Object.values(el.props ?? {})) {
      if (isElementNode(val)) {
        walk(val);
      } else if (Array.isArray(val)) {
        for (const item of val) {
          if (isElementNode(item)) walk(item);
        }
      }
    }
  };
  walk(cloned);
  return cloned;
}

export function duplicateNodeInTree(root: ElementNode, nodeId: string): ElementNode {
  const cloned = cloneElementTree(root);
  const loc = locateNodeInTree(cloned, nodeId);
  if (!loc || !loc.array || loc.index === null) return cloned;
  const source = loc.wrapper ?? loc.node;
  const used = collectUsedStatementIds(cloned);
  const copy = reIdSubtree(source, used);
  loc.array.splice(loc.index + 1, 0, copy);
  return cloned;
}

export function moveNodeInTree(
  root: ElementNode,
  nodeId: string,
  targetId: string,
  position: 'before' | 'after' = 'before'
): ElementNode {
  const cloned = cloneElementTree(root);
  if (nodeId === targetId) return cloned;
  const src = locateNodeInTree(cloned, nodeId);
  const dst = locateNodeInTree(cloned, targetId);
  if (
    !src ||
    !dst ||
    !src.array ||
    src.index === null ||
    !dst.array ||
    dst.index === null
  ) {
    return cloned;
  }
  const sourceItem = src.array[src.index];
  const targetItem = dst.array[dst.index];
  if (!sourceItem || !targetItem || sourceItem === targetItem) return cloned;
  src.array.splice(src.index, 1);
  const targetIndexNow = dst.array.indexOf(targetItem);
  if (targetIndexNow < 0) {
    // Target lived inside the removed subtree; put source back.
    src.array.splice(src.index, 0, sourceItem);
    return cloned;
  }
  const insertAt = position === 'after' ? targetIndexNow + 1 : targetIndexNow;
  dst.array.splice(insertAt, 0, sourceItem);
  return cloned;
}

export function hideNodeInTree(
  root: ElementNode,
  nodeId: string,
  hidden: boolean
): ElementNode {
  return wrapOrUpdateAdjustInTree(root, nodeId, { hidden });
}

export const ADDABLE_COMPONENTS = [
  'DisplayType',
  'VerticalType',
  'EditorialCopy',
  'KineticRepeat',
  'MetaStrip',
  'ArcText',
  'SpecTable',
  'PhotoFrame',
  'IconMark',
  'GeoShape',
  'AuraMesh',
  'BarcodeTag',
  'StickerBadge',
  'RoughMark',
  'CropMarks',
  'TextureOverlay',
  'TapeStrip',
  'CrosshairHUD',
  'MarqueeBand',
  'PolaroidCard',
  'LogoLockup',
  'EditorialGrid',
  'SplitPanels',
  'LayeredStage',
  'BentoPoster',
  'GlassCard',
  'Adjust',
] as const;

export type AddableComponent = (typeof ADDABLE_COMPONENTS)[number];

function makeDefaultNode(
  typeName: string,
  baseId: string,
  props: Record<string, unknown>,
  used: Set<string>
): ElementNode {
  const id = makeUniqueStatementId(baseId, used);
  used.add(id);
  return {
    type: 'element',
    statementId: id,
    componentId: id,
    typeName,
    partial: false,
    hasDynamicProps: false,
    props,
  };
}

export function createDefaultBlock(
  componentName: AddableComponent,
  ctx: { ink: string; accent: string; bg: string },
  used: Set<string>
): ElementNode | null {
  const { ink, accent, bg } = ctx;
  const mk = (base: string, typeName: string, props: Record<string, unknown>) =>
    makeDefaultNode(typeName, base, props, used);
  const localPhoto = '/src/assets/images/studio_desk_wide_1797496028226.jpg';

  switch (componentName) {
    case 'DisplayType':
      return mk('newHeadline', 'DisplayType', {
        text: 'NEW HEADLINE',
        font: 'anton',
        size: 'lg',
        style: 'solid',
        color: ink,
        blendMode: 'normal',
        align: 'left',
      });
    case 'VerticalType':
      return mk('verticalType', 'VerticalType', {
        text: 'VERTICAL TYPE',
        font: 'grotesk',
        size: 'md',
        color: ink,
        tracking: '0.18em',
        position: 'right',
      });
    case 'EditorialCopy':
      return mk('newCopy', 'EditorialCopy', {
        text: 'Double-click to edit this body copy. Adjust size, columns, and color from the inspector.',
        columns: 1,
        serif: false,
        size: 'sm',
        color: ink,
        uppercase: false,
      });
    case 'KineticRepeat':
      return mk('kineticRepeat', 'KineticRepeat', {
        text: 'REPEAT',
        count: 4,
        font: 'anton',
        style: 'outline',
        color: accent,
      });
    case 'MetaStrip':
      return mk('metaStrip', 'MetaStrip', {
        left: 'ISSUE 01',
        center: 'EGAKU STUDIO',
        right: '2026',
        borderTop: true,
        borderBottom: false,
        color: ink,
      });
    case 'PhotoFrame':
      return mk('newPhoto', 'PhotoFrame', {
        src: localPhoto,
        fit: 'cover',
        duotone: 'none',
        clipShape: 'rect',
        contrast: 1.05,
      });
    case 'IconMark':
      return mk('newIcon', 'IconMark', {
        icon: 'lucide:sparkles',
        size: 'lg',
        color: ink,
        bg: 'transparent',
        shape: 'none',
      });
    case 'GeoShape':
      return mk('newShape', 'GeoShape', {
        shape: 'circle',
        color: accent,
        secondaryColor: 'transparent',
        opacity: 0.95,
        blendMode: 'normal',
      });
    case 'BarcodeTag':
      return mk('newBarcode', 'BarcodeTag', {
        code: 'EGAKU-2026',
        label: 'STUDIO EDITION',
        color: ink,
        orientation: 'horizontal',
      });
    case 'StickerBadge':
      return mk('newBadge', 'StickerBadge', {
        text: 'NEW',
        subtext: 'EDITION',
        shape: 'starburst',
        bg: accent,
        color: bg,
        rotate: -8,
      });
    case 'RoughMark':
      return mk('newMark', 'RoughMark', {
        kind: 'underline',
        color: accent,
        strokeWidth: 2.5,
      });
    case 'CropMarks':
      return mk('newCrops', 'CropMarks', {
        style: 'corners',
        color: ink,
      });
    case 'TextureOverlay':
      return mk('newTexture', 'TextureOverlay', {
        kind: 'paper-fold',
        opacity: 0.35,
        color: ink,
        blendMode: 'multiply',
      });
    case 'TapeStrip':
      return mk('newTape', 'TapeStrip', {
        style: 'masking',
        color: '#E9DFC4',
        rotate: -6,
        width: 'md',
        label: '',
      });
    case 'CrosshairHUD':
      return mk('newHud', 'CrosshairHUD', {
        variant: 'viewfinder',
        color: accent,
        label: 'REC 01',
        sublabel: '24 FPS',
        strokeWidth: 2,
      });
    case 'MarqueeBand':
      return mk('newMarquee', 'MarqueeBand', {
        text: 'EGAKU STUDIO',
        font: 'oswald',
        bg: accent,
        color: bg,
        separator: ' ✦ ',
        rotate: 0,
        size: 'md',
      });
    case 'PolaroidCard':
      return mk('newPolaroid', 'PolaroidCard', {
        src: localPhoto,
        caption: 'memory 01',
        subcaption: '2026',
        frameColor: '#FAF8F4',
        inkColor: '#1A1A1A',
        rotate: -3,
        duotone: 'none',
        aspect: 'square',
      });
    case 'LogoLockup':
      return mk('newLogo', 'LogoLockup', {
        icon: 'lucide:compass',
        wordmark: 'EGAKU',
        tagline: 'STUDIO',
        layout: 'stacked',
        font: 'syne',
        color: ink,
        accent,
      });
    case 'EditorialGrid': {
      const headline = mk('gridHeadline', 'DisplayType', {
        text: 'GRID HEADLINE',
        font: 'anton',
        size: 'md',
        style: 'solid',
        color: ink,
        blendMode: 'normal',
        align: 'left',
      });
      const copy = mk('gridCopy', 'EditorialCopy', {
        text: 'Add or edit the blocks inside this two-column editorial grid.',
        columns: 1,
        serif: false,
        size: 'sm',
        color: ink,
        uppercase: false,
      });
      return mk('newGrid', 'EditorialGrid', {
        columns: 2,
        rows: 1,
        gap: 'normal',
        dividerColor: `${ink}33`,
        children: [headline, copy],
      });
    }
    case 'SplitPanels':
      return mk('newPanels', 'SplitPanels', {
        slices: 3,
        direction: 'vertical',
        gap: 1.2,
        imageUrl: localPhoto,
        duotone: 'none',
        skew: 0,
        children: [],
      });
    case 'LayeredStage': {
      const back = mk('layerBack', 'DisplayType', {
        text: 'BEHIND',
        font: 'anton',
        size: 'giant',
        style: 'stretched',
        color: accent,
        blendMode: 'normal',
        align: 'center',
      });
      const subject = mk('layerSubject', 'PhotoFrame', {
        src: localPhoto,
        fit: 'cover',
        duotone: 'none',
        clipShape: 'rect',
        contrast: 1.08,
      });
      const front = mk('layerFront', 'DisplayType', {
        text: 'In Front',
        font: 'serif',
        size: 'md',
        style: 'italic-serif',
        color: ink,
        blendMode: 'normal',
        align: 'left',
      });
      return mk('newLayeredStage', 'LayeredStage', {
        backLayer: back,
        subjectLayer: subject,
        frontLayer: front,
      });
    }
    case 'BentoPoster': {
      const photo = mk('bentoPhoto', 'PhotoFrame', {
        src: localPhoto,
        fit: 'cover',
        duotone: 'none',
        clipShape: 'rect',
        contrast: 1.05,
      });
      const copy = mk('bentoCopy', 'EditorialCopy', {
        text: 'Modular bento cell. Rearrange, hide, or edit this block.',
        columns: 1,
        serif: false,
        size: 'sm',
        color: ink,
        uppercase: false,
      });
      return mk('newBento', 'BentoPoster', {
        columns: 2,
        gap: 2,
        radius: 1.5,
        borderColor: `${ink}26`,
        children: [photo, copy],
      });
    }
    case 'GlassCard': {
      const title = mk('glassTitle', 'DisplayType', {
        text: 'FROSTED LAYER',
        font: 'unbounded',
        size: 'md',
        style: 'solid',
        color: ink,
        blendMode: 'normal',
        align: 'left',
      });
      const copy = mk('glassCopy', 'EditorialCopy', {
        text: 'Real backdrop-filter acrylic panel with subtle specular border.',
        columns: 1,
        serif: false,
        size: 'xs',
        color: ink,
        uppercase: false,
      });
      return mk('newGlass', 'GlassCard', {
        blur: 18,
        opacity: 0.16,
        tint: '#FFFFFF',
        borderOpacity: 0.36,
        radius: 2,
        padding: 'editorial',
        children: [title, copy],
      });
    }
    case 'AuraMesh':
      return mk('newAura', 'AuraMesh', {
        colors: [accent, '#4F46E5', '#06B6D4'],
        style: 'orbs',
        intensity: 0.78,
        blur: 64,
      });
    case 'SpecTable':
      return mk('newSpecTable', 'SpecTable', {
        rows: ['01 | EDITION', '02 | ARCHIVE', '03 | TOKYO 2026'],
        variant: 'specs',
        columns: 1,
        dividerColor: `${ink}33`,
        color: ink,
      });
    case 'ArcText':
      return mk('newArcText', 'ArcText', {
        text: 'EGAKU STUDIO · EDITION 2026 ·',
        shape: 'circle',
        font: 'unbounded',
        size: 'md',
        color: ink,
        letterSpacing: '0.14em',
        rotate: 0,
      });
    case 'Adjust': {
      const child = mk('adjustChild', 'DisplayType', {
        text: 'ADJUSTED TITLE',
        font: 'anton',
        size: 'md',
        style: 'solid',
        color: ink,
        blendMode: 'normal',
        align: 'center',
      });
      return mk('newAdjust', 'Adjust', {
        child,
        dx: 0,
        dy: 0,
        scaleX: 1,
        scaleY: 1,
        rotate: -3,
        z: 2,
      });
    }
    default:
      return null;
  }
}

export function addNodeToTree(
  root: ElementNode,
  componentName: AddableComponent
): ElementNode {
  const cloned = cloneElementTree(root);
  const canvas =
    cloned.typeName === 'Canvas' ? cloned : findNodeById(cloned, 'root');
  if (!canvas || canvas.typeName !== 'Canvas') return cloned;
  const used = collectUsedStatementIds(cloned);
  const ctx = {
    ink: typeof canvas.props.ink === 'string' ? canvas.props.ink : '#111111',
    accent:
      typeof canvas.props.accent === 'string' ? canvas.props.accent : '#D92B2B',
    bg: typeof canvas.props.bg === 'string' ? canvas.props.bg : '#F3EFE6',
  };
  const node = createDefaultBlock(componentName, ctx, used);
  if (!node) return cloned;
  const existing = Array.isArray(canvas.props.children)
    ? [...(canvas.props.children as ElementNode[])]
    : [];
  existing.push(node);
  canvas.props = { ...canvas.props, children: existing };
  return cloned;
}

/** Applies a tree transform and re-serializes while preserving statement order. */
export function applyTreeOperationWithOrder(
  sourceCode: string,
  transform: (root: ElementNode) => ElementNode
): string {
  return applyTreeOperation(sourceCode, transform);
}
