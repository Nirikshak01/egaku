import { isElementNode, type ElementNode } from '@openuidev/lang-core';
import { extractStatementLineMap, parseEgakuProgram } from './parser';
import { serializeEgakuTree } from './serializer';
import {
  addNodeToTree,
  applyTreeOperation,
  cloneElementTree,
  deleteNodeInTree,
  duplicateNodeInTree,
  getNodeId,
  hideNodeInTree,
  moveNodeInTree,
  updateNodePropsInTree,
  wrapOrUpdateAdjustInTree,
  type AddableComponent,
  type AdjustPatch,
} from './treeOps';

function serializeWithOriginalOrder(source: string, root: ElementNode): string {
  const parsed = parseEgakuProgram(source);
  const { order } = extractStatementLineMap(source);
  return serializeEgakuTree(root, {
    statementOrder: order,
    stateDeclarations: parsed.stateDeclarations,
  });
}

function collectAllIds(root: ElementNode, out = new Set<string>()): Set<string> {
  if (root.statementId) out.add(root.statementId);
  if (root.componentId) out.add(root.componentId);
  for (const val of Object.values(root.props ?? {})) {
    collectIdsFrom(val, out);
  }
  return out;
}

function collectIdsFrom(val: unknown, out: Set<string>): void {
  if (!val || typeof val !== 'object') return;
  if (isElementNode(val)) collectAllIds(val, out);
  else if (Array.isArray(val)) {
    for (const item of val) collectIdsFrom(item, out);
  }
}

export function updateNodePropInProgram(
  source: string,
  nodeId: string,
  key: string,
  value: unknown
): string {
  return applyTreeOperation(source, (root) =>
    updateNodePropsInTree(root, nodeId, { [key]: value })
  );
}

export function updateNodePropsInProgram(
  source: string,
  nodeId: string,
  patch: Record<string, unknown>
): string {
  return applyTreeOperation(source, (root) =>
    updateNodePropsInTree(root, nodeId, patch)
  );
}

export function applyAdjustInProgram(
  source: string,
  nodeId: string,
  patch: AdjustPatch
): string {
  return applyTreeOperation(source, (root) =>
    wrapOrUpdateAdjustInTree(root, nodeId, patch)
  );
}

/** Removes the Adjust wrapper around a node, restoring its natural layout flow. */
export function resetAdjustInProgram(source: string, nodeId: string): string {
  const parsed = parseEgakuProgram(source);
  if (!parsed.root) return source;
  const root = cloneElementTree(parsed.root);

  const unwrapIn = (node: ElementNode): ElementNode => {
    const nextProps: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node.props ?? {})) {
      if (Array.isArray(v)) {
        nextProps[k] = v.map((item) => {
          if (!isElementNode(item)) return item;
          if (item.typeName === 'Adjust' && isElementNode(item.props?.child)) {
            if (getNodeId(item.props.child) === nodeId) return item.props.child;
          }
          return unwrapIn(item);
        });
      } else if (isElementNode(v)) {
        if (v.typeName === 'Adjust' && isElementNode(v.props?.child)) {
          if (getNodeId(v.props.child) === nodeId) {
            nextProps[k] = v.props.child;
            continue;
          }
        }
        nextProps[k] = unwrapIn(v);
      } else {
        nextProps[k] = v;
      }
    }
    return { ...node, props: nextProps };
  };

  const nextRoot = unwrapIn(root);
  return serializeWithOriginalOrder(source, nextRoot);
}

export function deleteNodeInProgram(source: string, nodeId: string): string {
  return applyTreeOperation(source, (root) => deleteNodeInTree(root, nodeId));
}

export function duplicateNodeInProgram(
  source: string,
  nodeId: string
): { code: string; newNodeId: string | null } {
  const parsed = parseEgakuProgram(source);
  if (!parsed.root) return { code: source, newNodeId: null };
  const beforeIds = collectAllIds(parsed.root);
  const nextRoot = duplicateNodeInTree(parsed.root, nodeId);
  const afterIds = collectAllIds(nextRoot);
  let newNodeId: string | null = null;
  for (const id of afterIds) {
    if (!beforeIds.has(id)) {
      newNodeId = id;
      break;
    }
  }
  return { code: serializeWithOriginalOrder(source, nextRoot), newNodeId };
}

export function moveNodeInProgram(
  source: string,
  nodeId: string,
  targetId: string,
  position: 'before' | 'after'
): string {
  return applyTreeOperation(source, (root) =>
    moveNodeInTree(root, nodeId, targetId, position)
  );
}

export function hideNodeInProgram(
  source: string,
  nodeId: string,
  hidden: boolean
): string {
  return applyTreeOperation(source, (root) =>
    hideNodeInTree(root, nodeId, hidden)
  );
}

export function addBlockInProgram(
  source: string,
  componentName: AddableComponent
): { code: string; newNodeId: string | null } {
  const parsed = parseEgakuProgram(source);
  if (!parsed.root) return { code: source, newNodeId: null };
  const beforeIds = collectAllIds(parsed.root);
  const nextRoot = addNodeToTree(parsed.root, componentName);
  const afterIds = collectAllIds(nextRoot);
  let newNodeId: string | null = null;
  for (const id of afterIds) {
    if (!beforeIds.has(id)) {
      newNodeId = id;
      break;
    }
  }
  return { code: serializeWithOriginalOrder(source, nextRoot), newNodeId };
}

export function findFirstNodeOfType(
  root: ElementNode | null | undefined,
  typeName: string
): ElementNode | null {
  if (!root) return null;
  if (root.typeName === typeName) return root;
  for (const val of Object.values(root.props ?? {})) {
    const found = findFirstInValue(val, typeName);
    if (found) return found;
  }
  return null;
}

function findFirstInValue(val: unknown, typeName: string): ElementNode | null {
  if (!val || typeof val !== 'object') return null;
  if (isElementNode(val)) return findFirstNodeOfType(val, typeName);
  if (Array.isArray(val)) {
    for (const item of val) {
      const found = findFirstInValue(item, typeName);
      if (found) return found;
    }
  }
  return null;
}

/** Flat list of nodes (excluding Adjust wrappers) for layer tree rendering. */
export interface LayerNode {
  id: string;
  typeName: string;
  depth: number;
  parentId: string | null;
  hidden: boolean;
  hasAdjust: boolean;
  slot?: 'back' | 'subject' | 'front';
  children: LayerNode[];
  preview: string;
  isStructural: boolean;
}

const STRUCTURAL_TYPES = new Set([
  'Canvas',
  'EditorialGrid',
  'SplitPanels',
  'LayeredStage',
  'BentoPoster',
  'GlassCard',
]);

export function previewTextForNode(node: ElementNode): string {
  const props = node.props ?? {};
  for (const key of ['text', 'wordmark', 'left', 'label', 'code', 'src', 'icon', 'kind', 'shape', 'style', 'variant']) {
    const val = props[key];
    if (typeof val === 'string' && val.trim()) {
      const clean = val.trim().replace(/\s+/g, ' ');
      return clean.length > 34 ? `${clean.slice(0, 34)}…` : clean;
    }
  }
  if (Array.isArray(props.rows) && props.rows.length > 0) {
    const first = String(props.rows[0] ?? '').trim();
    return first.length > 34 ? `${first.slice(0, 34)}…` : first;
  }
  return '';
}

const LAYERED_STAGE_SLOTS: Record<string, 'back' | 'subject' | 'front'> = {
  backLayer: 'back',
  subjectLayer: 'subject',
  frontLayer: 'front',
};

export function buildLayerTree(root: ElementNode | null): LayerNode[] {
  if (!root) return [];

  const visit = (
    node: ElementNode,
    depth: number,
    parentId: string | null,
    inheritedHidden: boolean,
    adjustWrapper: ElementNode | null,
    slot?: 'back' | 'subject' | 'front'
  ): LayerNode[] => {
    // Transparent Adjust wrapper: surface its child at the same level.
    if (node.typeName === 'Adjust' && isElementNode(node.props?.child)) {
      const child = node.props.child;
      const hiddenHere = node.props.hidden === true || inheritedHidden;
      return visit(child, depth, parentId, hiddenHere, node, slot);
    }

    const id = getNodeId(node) ?? '';
    const hiddenHere = inheritedHidden;
    const childNodes: LayerNode[] = [];
    const isStage = node.typeName === 'LayeredStage';
    for (const [key, val] of Object.entries(node.props ?? {})) {
      const childSlot = isStage ? LAYERED_STAGE_SLOTS[key] : undefined;
      if (isElementNode(val)) {
        childNodes.push(...visit(val, depth + 1, id, hiddenHere, null, childSlot));
      } else if (Array.isArray(val)) {
        for (const item of val) {
          if (isElementNode(item)) {
            childNodes.push(...visit(item, depth + 1, id, hiddenHere, null, childSlot));
          }
        }
      }
    }

    const layer: LayerNode = {
      id,
      typeName: node.typeName,
      depth,
      parentId,
      hidden: hiddenHere,
      hasAdjust: Boolean(adjustWrapper),
      slot,
      children: childNodes,
      preview: previewTextForNode(node),
      isStructural: STRUCTURAL_TYPES.has(node.typeName),
    };
    return [layer];
  };

  return visit(root, 0, null, false, null);
}

export function flattenLayerTree(nodes: LayerNode[]): LayerNode[] {
  const out: LayerNode[] = [];
  const walk = (list: LayerNode[]) => {
    for (const n of list) {
      out.push(n);
      walk(n.children);
    }
  };
  walk(nodes);
  return out;
}
