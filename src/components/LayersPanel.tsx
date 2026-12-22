import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ElementNode } from '@openuidev/lang-core';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildLayerTree,
  flattenLayerTree,
  type LayerNode,
} from '../engine/edits';
import { ADDABLE_BLOCK_LABELS, COMPONENT_LABELS } from '../engine/schemaIntrospect';
import type { AddableComponent } from '../engine/treeOps';

export interface LayersPanelProps {
  root: ElementNode | null;
  selectedNodeId: string | null;
  disabled?: boolean;
  onSelect: (nodeId: string | null) => void;
  onReorder: (nodeId: string, targetId: string, position: 'before' | 'after') => void;
  onToggleHidden: (nodeId: string, hidden: boolean) => void;
  onDuplicate: (nodeId: string) => void;
  onDelete: (nodeId: string) => void;
  onAddBlock: (componentName: AddableComponent) => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  root,
  selectedNodeId,
  disabled,
  onSelect,
  onReorder,
  onToggleHidden,
  onDuplicate,
  onDelete,
  onAddBlock,
}) => {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [addOpen, setAddOpen] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    id: string;
    position: 'before' | 'after';
  } | null>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const tree = useMemo(() => buildLayerTree(root), [root]);
  const flat = useMemo(() => flattenLayerTree(tree), [tree]);
  const byId = useMemo(() => {
    const map = new Map<string, LayerNode>();
    for (const n of flat) map.set(n.id, n);
    return map;
  }, [flat]);

  // Auto-expand collapsed ancestors & scroll selected row into view when selected from canvas.
  useEffect(() => {
    if (!selectedNodeId || !byId.has(selectedNodeId)) return;
    const ancestors: string[] = [];
    let curr = byId.get(selectedNodeId);
    while (curr?.parentId) {
      ancestors.push(curr.parentId);
      curr = byId.get(curr.parentId);
    }
    if (ancestors.length > 0) {
      setCollapsed((prev) => {
        let changed = false;
        const next = new Set(prev);
        for (const a of ancestors) {
          if (next.has(a)) {
            next.delete(a);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
    const raf = window.requestAnimationFrame(() => {
      rowRefs.current.get(selectedNodeId)?.scrollIntoView({ block: 'nearest' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [selectedNodeId, byId]);

  const isCollapsed = (id: string) => collapsed.has(id);
  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleRows = useMemo(() => {
    const rows: LayerNode[] = [];
    const walk = (nodes: LayerNode[]) => {
      for (const n of nodes) {
        rows.push(n);
        if (!collapsed.has(n.id) && n.children.length > 0) walk(n.children);
      }
    };
    walk(tree);
    return rows;
  }, [tree, collapsed]);

  const handleDrop = (target: LayerNode) => {
    if (!dragId || !dropTarget) return;
    const source = byId.get(dragId);
    if (!source || source.id === target.id) return;
    if (source.parentId !== target.parentId) {
      setDropTarget(null);
      setDragId(null);
      return;
    }
    if (source.parentId === target.id) {
      setDropTarget(null);
      setDragId(null);
      return;
    }
    onReorder(source.id, target.id, dropTarget.position);
    setDropTarget(null);
    setDragId(null);
  };

  return (
    <div
      aria-label="Layers panel"
      className="w-full h-full bg-[var(--surface)] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-[var(--line)] flex items-center justify-between gap-2 shrink-0">
        <span className="text-[11px] text-[var(--muted)]">
          Layers · {flat.length} nodes
        </span>
        <button
          type="button"
          onClick={() => setAddOpen((v) => !v)}
          disabled={disabled || !root}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
        >
          <Plus className="w-3 h-3" />
          <span>Add block</span>
        </button>
      </div>

      {disabled ? (
        <div className="px-3 py-2 text-[11px] bg-[var(--danger-bg)] text-[var(--danger-ink)] border-b border-[var(--danger)]/25 shrink-0">
          Code has parse errors. Fix them in the Code tab to edit layers.
        </div>
      ) : null}

      {/* Add block picker */}
      {addOpen ? (
        <div className="border-b border-[var(--line)] bg-[var(--wall)] p-2 max-h-[260px] overflow-y-auto shrink-0">
          <div className="flex items-center justify-between mb-1.5 px-1">
            <span className="text-[11px] font-semibold text-[var(--ink)]">
              Add block to canvas
            </span>
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              aria-label="Close add block menu"
              className="p-0.5 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {['Typography', 'Visuals', 'Layout', 'Craft'].map((group) => (
            <div key={group} className="mb-1.5 last:mb-0">
              <div className="px-1 py-0.5 text-[10px] text-[var(--muted)]">
                {group}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {ADDABLE_BLOCK_LABELS.filter((b) => b.group === group).map((block) => (
                  <button
                    key={block.name}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onAddBlock(block.name as AddableComponent);
                      setAddOpen(false);
                    }}
                    className="px-2 py-1.5 text-left text-[11px] font-medium bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--ink)] text-[var(--ink)] cursor-pointer disabled:opacity-40"
                  >
                    {block.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Tree */}
      <div className="flex-1 min-h-0 overflow-y-auto py-1">
        {visibleRows.length === 0 ? (
          <div className="px-3 py-6 text-xs text-[var(--muted)] text-center">
            No layers yet.
          </div>
        ) : (
          visibleRows.map((node) => {
            const selected = selectedNodeId === node.id;
            const isRoot = node.typeName === 'Canvas';
            const hasChildren = node.children.length > 0;
            const collapsedHere = isCollapsed(node.id);
            const dropHere = dropTarget?.id === node.id;
            const label = COMPONENT_LABELS[node.typeName] ?? node.typeName;
            return (
              <div
                key={node.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(node.id, el);
                  else rowRefs.current.delete(node.id);
                }}
                draggable={!isRoot && !disabled}
                onDragStart={(e) => {
                  setDragId(node.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', node.id);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setDropTarget(null);
                }}
                onDragOver={(e) => {
                  if (!dragId || dragId === node.id) return;
                  const source = byId.get(dragId);
                  if (!source || source.parentId !== node.parentId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  const rect = e.currentTarget.getBoundingClientRect();
                  const position = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                  if (dropTarget?.id !== node.id || dropTarget.position !== position) {
                    setDropTarget({ id: node.id, position });
                  }
                }}
                onDragLeave={() => {
                  if (dropTarget?.id === node.id) setDropTarget(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(node);
                }}
                onClick={() => onSelect(node.id)}
                style={{ paddingLeft: `${8 + node.depth * 12}px` }}
                className={`group relative pr-1.5 py-1.5 flex items-center gap-1.5 cursor-pointer border-l-2 transition-colors ${
                  selected
                    ? 'bg-[var(--accent-soft)] border-l-[var(--accent)]'
                    : 'border-l-transparent hover:bg-[var(--wall)]'
                } ${node.hidden ? 'opacity-45' : ''} ${
                  dragId === node.id ? 'opacity-60' : ''
                }`}
              >
                {dropHere ? (
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 h-0.5 bg-[var(--accent)] ${
                      dropTarget?.position === 'before' ? 'top-0' : 'bottom-0'
                    }`}
                  />
                ) : null}

                {/* Collapse chevron */}
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleCollapse(node.id);
                    }}
                    aria-label={collapsedHere ? `Expand ${label}` : `Collapse ${label}`}
                    className="p-0.5 -m-0.5 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer shrink-0"
                  >
                    {collapsedHere ? (
                      <ChevronRight className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                ) : (
                  <span className="w-3 shrink-0" aria-hidden="true" />
                )}

                {!isRoot ? (
                  <GripVertical className="w-3 h-3 text-[var(--muted)] group-hover:text-[var(--muted)] shrink-0" />
                ) : null}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11.5px] font-medium text-[var(--ink)] truncate">
                      {label}
                    </span>
                    {node.slot ? (
                      <span
                        className={`text-[9px] px-1 py-px shrink-0 ${
                          node.slot === 'front'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : node.slot === 'subject'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-[var(--wall-strong)] text-[var(--muted)]'
                        }`}
                      >
                        {node.slot === 'front' ? 'Front' : node.slot === 'subject' ? 'Subject' : 'Back'}
                      </span>
                    ) : null}
                    {node.hasAdjust ? (
                      <span className="text-[9px] px-1 py-px bg-[var(--accent)]/10 text-[var(--accent)] shrink-0">
                        Adj
                      </span>
                    ) : null}
                  </div>
                  <div className="text-[10px] text-[var(--muted)] truncate">
                    {node.preview || node.id}
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0 opacity-70 group-hover:opacity-100">
                  {!isRoot ? (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleHidden(node.id, !node.hidden);
                        }}
                        disabled={disabled}
                        aria-label={node.hidden ? `Show ${label}` : `Hide ${label}`}
                        title={node.hidden ? 'Show' : 'Hide'}
                        className="p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-40"
                      >
                        {node.hidden ? (
                          <EyeOff className="w-3 h-3" />
                        ) : (
                          <Eye className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicate(node.id);
                        }}
                        disabled={disabled}
                        aria-label={`Duplicate ${label}`}
                        title="Duplicate (Ctrl+D)"
                        className="p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-40"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(node.id);
                        }}
                        disabled={disabled}
                        aria-label={`Delete ${label}`}
                        title="Delete"
                        className="p-1 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="px-3 py-2 border-t border-[var(--line)] text-[10px] text-[var(--muted)] shrink-0">
        Click again or Alt+click overlaps to cycle layers · drag rows to reorder
      </div>
    </div>
  );
};
