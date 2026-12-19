import React, { useEffect, useMemo, useRef, useState } from 'react';
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { lintGutter, linter, type Diagnostic as CmDiagnostic } from '@codemirror/lint';
import {
  Decoration,
  EditorView,
  type DecorationSet,
} from '@codemirror/view';
import { StateEffect, StateField } from '@codemirror/state';
import { Check, ClipboardPaste, Copy, Link2 } from 'lucide-react';
import { stripOpenUIFences } from '../engine/parser';
import { buildShareUrl } from '../services/share';
import type { ParseDiagnostic } from '../engine/types';

const setSelectedLineEffect = StateEffect.define<number | null>();

const selectedLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    let line: number | null | undefined;
    for (const effect of tr.effects) {
      if (effect.is(setSelectedLineEffect)) {
        line = effect.value;
      }
    }
    if (line === undefined) {
      return deco.map(tr.changes);
    }
    if (line === null || line < 1 || line > tr.state.doc.lines) {
      return Decoration.none;
    }
    return Decoration.set([
      Decoration.line({ class: 'egaku-cm-selected-line' }).range(
        tr.state.doc.line(line).from
      ),
    ]);
  },
  provide: (field) => EditorView.decorations.from(field),
});

const editorHighlight = HighlightStyle.define([
  { tag: tags.variableName, color: 'var(--ink)' },
  { tag: [tags.typeName, tags.className, tags.function(tags.variableName)], color: 'var(--accent)' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--success)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--warning-ink)' },
  { tag: [tags.propertyName, tags.attributeName], color: 'var(--ink)' },
  { tag: [tags.keyword, tags.operator], color: 'var(--accent)' },
  { tag: [tags.comment, tags.meta], color: 'var(--muted)' },
  { tag: tags.invalid, color: 'var(--danger)' },
]);

const editorTheme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '12px',
    backgroundColor: 'var(--wall)',
    color: 'var(--ink)',
  },
  '.cm-scroller': {
    fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
    lineHeight: '1.6',
    overflow: 'auto',
  },
  '.cm-content': {
    padding: '12px 0',
    caretColor: 'var(--ink)',
  },
  '.cm-gutters': {
    backgroundColor: 'var(--wall)',
    color: 'var(--muted)',
    borderRight: '1px solid var(--line)',
    paddingRight: '4px',
  },
  '.cm-activeLine': { backgroundColor: 'rgba(127,127,140,0.09)' },
  '.cm-activeLineGutter': { backgroundColor: 'rgba(127,127,140,0.12)', color: 'var(--ink)' },
  '.cm-selectionBackground, ::selection': { backgroundColor: 'var(--accent-soft) !important' },
  '.cm-lintRange-error': {
    backgroundImage: 'none',
    textDecoration: 'underline wavy var(--danger)',
    textUnderlineOffset: '2px',
  },
  '.cm-diagnostic-error': {
    borderLeft: '3px solid var(--danger)',
  },
  '.cm-tooltip': {
    border: '1px solid var(--line)',
    borderRadius: '8px',
    backgroundColor: 'var(--surface)',
    color: 'var(--ink)',
    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
    fontSize: '11px',
  },
});

function buildLintDiagnostics(
  doc: { lines: number; line: (n: number) => { from: number; to: number } },
  diagnostics: ParseDiagnostic[]
): CmDiagnostic[] {
  const out: CmDiagnostic[] = [];
  const seen = new Set<string>();
  for (const diag of diagnostics) {
    const lineNumber =
      diag.line !== null && diag.line >= 1 && diag.line <= doc.lines
        ? diag.line
        : doc.lines > 0
        ? 1
        : null;
    if (lineNumber === null) continue;
    const key = `${lineNumber}:${diag.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const line = doc.line(lineNumber);
    out.push({
      from: line.from,
      to: Math.max(line.from, line.to),
      severity: 'error',
      message: `${diag.line !== null ? `Line ${diag.line}: ` : ''}${diag.message}`,
    });
  }
  return out;
}

export interface CodeEditorProps {
  sourceCode: string;
  onChange: (nextCode: string) => void;
  /** Discrete clipboard paste action (kept as its own undo/redo step). */
  onPasteCode?: (nextCode: string) => void;
  diagnostics: ParseDiagnostic[];
  selectedLine: number | null;
  lineCount: number;
  nodeCount: number;
  onNotify?: (message: string) => void;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  sourceCode,
  onChange,
  onPasteCode,
  diagnostics,
  selectedLine,
  lineCount,
  nodeCount,
  onNotify,
}) => {
  const editorRef = useRef<ReactCodeMirrorRef | null>(null);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const lastScrolledLineRef = useRef<number | null>(null);

  const lintExtension = useMemo(
    () =>
      linter(
        (view) => buildLintDiagnostics(view.state.doc, diagnostics),
        { delay: 150 }
      ),
    [diagnostics]
  );

  const extensions = useMemo(
    () => [
      javascript(),
      EditorView.lineWrapping,
      lintGutter(),
      lintExtension,
      selectedLineField,
      syntaxHighlighting(editorHighlight),
      editorTheme,
    ],
    [lintExtension]
  );

  // Highlight + scroll to the selected block's statement line
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;

    const applyHighlight = (allowScroll: boolean) => {
      const view = editorRef.current?.view;
      if (!view) {
        if (!cancelled) rafId = window.requestAnimationFrame(() => applyHighlight(allowScroll));
        return;
      }
      if (selectedLine === null || selectedLine < 1 || selectedLine > view.state.doc.lines) {
        view.dispatch({ effects: setSelectedLineEffect.of(null) });
        lastScrolledLineRef.current = null;
        return;
      }
      const effects: StateEffect<unknown>[] = [
        setSelectedLineEffect.of(selectedLine),
      ];
      if (allowScroll && lastScrolledLineRef.current !== selectedLine) {
        const pos = view.state.doc.line(selectedLine).from;
        effects.push(EditorView.scrollIntoView(pos, { y: 'nearest' }));
        lastScrolledLineRef.current = selectedLine;
      }
      view.dispatch({ effects });
    };

    applyHighlight(true);

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [selectedLine, sourceCode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sourceCode);
      setCopied(true);
      setActionMessage(null);
      onNotify?.('Copied OpenUI Lang code');
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setActionMessage('Clipboard write blocked by browser.');
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        setActionMessage('Clipboard is empty.');
        return;
      }
      const cleaned = stripOpenUIFences(text);
      (onPasteCode ?? onChange)(cleaned);
      setActionMessage(null);
      onNotify?.('Pasted OpenUI Lang code from clipboard');
    } catch {
      setActionMessage('Clipboard read blocked — press Ctrl+V inside the editor instead.');
    }
  };

  const handleShare = async () => {
    const url = buildShareUrl(sourceCode);
    try {
      await navigator.clipboard.writeText(url);
      setShared(true);
      setActionMessage(null);
      onNotify?.('Copied share link (code compressed in URL hash)');
      window.setTimeout(() => setShared(false), 1800);
    } catch {
      window.history.replaceState(null, '', url);
      setActionMessage('Share link placed in the address bar (clipboard unavailable).');
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Editor toolbar */}
      <div className="px-2.5 py-1.5 border-b border-[var(--line)] bg-[var(--surface)] flex items-center gap-1 flex-wrap shrink-0">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[var(--ink)] border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)] cursor-pointer"
          title="Copy code"
        >
          {copied ? <Check className="w-3 h-3 text-[var(--success)]" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy code'}</span>
        </button>
        <button
          type="button"
          onClick={handlePaste}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[var(--ink)] border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)] cursor-pointer"
          title="Paste code (fences are stripped automatically)"
        >
          <ClipboardPaste className="w-3 h-3" />
          <span>Paste code</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[var(--ink)] border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)] cursor-pointer"
          title="Copy share link with compressed code in URL hash"
        >
          {shared ? <Check className="w-3 h-3 text-[var(--success)]" /> : <Link2 className="w-3 h-3" />}
          <span>{shared ? 'Link copied' : 'Share link'}</span>
        </button>
      </div>

      {actionMessage ? (
        <div className="px-3 py-1.5 text-[11px] bg-[var(--warning-bg)] text-[var(--warning-ink)] border-b border-[var(--warning-ink)] shrink-0">
          {actionMessage}
        </div>
      ) : null}

      <div className="flex-1 min-h-0 relative overflow-hidden bg-[var(--wall)]">
        <CodeMirror
          ref={editorRef}
          value={sourceCode}
          height="100%"
          theme="none"
          extensions={extensions}
          onChange={onChange}
          basicSetup={{
            lineNumbers: true,
            foldGutter: false,
            highlightActiveLine: true,
            highlightActiveLineGutter: true,
            autocompletion: false,
            searchKeymap: false,
            bracketMatching: true,
            closeBrackets: false,
            indentOnInput: false,
            tabSize: 2,
          }}
          className="h-full"
        />
      </div>

      {diagnostics.length > 0 ? (
        <div
          role="status"
          data-testid="parse-diagnostics"
          className="border-t border-[var(--danger)]/35 bg-[var(--danger-bg)] px-4 py-2.5 text-xs text-[var(--danger-ink)] max-h-40 overflow-auto shrink-0"
        >
          <div className="font-semibold mb-1 flex items-center justify-between gap-2">
            <span>Parse Diagnostics ({diagnostics.length})</span>
            <span className="text-[10px] px-1.5 py-0.5 bg-[var(--surface)] border border-[var(--danger)]/30 text-[var(--danger-ink)]">
              Last good render kept
            </span>
          </div>
          <ul className="space-y-1 font-mono text-[11px]">
            {diagnostics.map((diag, idx) => (
              <li key={idx} className="break-words">
                {diag.line !== null ? (
                  <span className="font-bold mr-1">Line {diag.line}:</span>
                ) : null}
                {diag.component ? `[${diag.component}] ` : ''}
                {diag.message}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="border-t border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-[11px] tabular-nums text-[var(--muted)] flex items-center justify-between shrink-0">
          <span>{lineCount} lines · Schema valid</span>
          <span>{nodeCount} nodes</span>
        </div>
      )}
    </div>
  );
};
