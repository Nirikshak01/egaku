import {
  createParser,
  createStreamingParser,
  mergeStatements,
  split,
  tokenize,
  type ElementNode,
  type ParseResult,
  type Parser,
  type StreamParser,
} from '@openuidev/lang-core';
import { egakuLibrary } from './library';
import type { ParseDiagnostic } from './types';

const librarySchema = egakuLibrary.toJSONSchema();

let cachedParser: Parser | null = null;

export function getEgakuParser(): Parser {
  if (!cachedParser) {
    cachedParser = createParser(librarySchema, 'Canvas');
  }
  return cachedParser;
}

/**
 * Strips markdown code fences (```openui, ```lang, ```) while preserving inner program text.
 */
export function stripOpenUIFences(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!trimmed.includes('```')) return trimmed;

  const lines = trimmed.split(/\r?\n/);
  const blocks: string[][] = [];
  const outside: string[] = [];
  let currentBlock: string[] | null = null;

  for (const line of lines) {
    const t = line.trim();
    if (t.startsWith('```')) {
      if (currentBlock === null) {
        currentBlock = [];
      } else {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      continue;
    }
    if (currentBlock !== null) {
      currentBlock.push(line);
    } else {
      outside.push(line);
    }
  }

  if (currentBlock !== null && currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  if (blocks.length > 0) {
    const chosen =
      blocks.find((b) => b.some((l) => /^\s*root\s*=/.test(l))) ?? blocks[0];
    return chosen.join('\n').trim();
  }

  return outside.join('\n').trim();
}

export function extractStatementLineMap(source: string): {
  order: string[];
  lineByStatementId: Map<string, number>;
  syntaxDiagnostics: ParseDiagnostic[];
} {
  const clean = stripOpenUIFences(source);
  const lines = clean.split(/\r?\n/);
  const lineByStatementId = new Map<string, number>();
  const order: string[] = [];
  const syntaxDiagnostics: ParseDiagnostic[] = [];

  if (!clean.trim()) {
    return { order, lineByStatementId, syntaxDiagnostics };
  }

  // Use @openuidev/lang-core tokenizer + split to locate valid statements by byte offset
  const stmts = split(tokenize(clean));
  const offsetToLine = (offset: number): number => {
    let line = 1;
    for (let i = 0; i < offset && i < clean.length; i++) {
      if (clean[i] === '\n') line++;
    }
    return line;
  };

  const validStmtLines = new Set<number>();
  for (const s of stmts) {
    const lineNum = typeof s.start === 'number' ? offsetToLine(s.start) : 1;
    if (!lineByStatementId.has(s.id)) {
      order.push(s.id);
    }
    lineByStatementId.set(s.id, lineNum);
    const endLine =
      typeof s.end === 'number'
        ? offsetToLine(Math.max(s.start ?? 0, s.end - 1))
        : lineNum;
    for (let ln = lineNum; ln <= endLine; ln++) {
      validStmtLines.add(ln);
    }
  }

  // Detect lines that split() skipped due to malformed syntax (missing '=', unclosed parens/quotes, etc.)
  let parenBalance = 0;
  let bracketBalance = 0;
  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) continue;

    // Count delimiters outside quotes roughly to allow multi-line statements
    let inQuote: '"' | "'" | null = null;
    for (let c = 0; c < rawLine.length; c++) {
      const ch = rawLine[c];
      if (inQuote) {
        if (ch === '\\') c++;
        else if (ch === inQuote) inQuote = null;
        continue;
      }
      if (ch === '"' || ch === "'") inQuote = ch;
      else if (ch === '(') parenBalance++;
      else if (ch === ')') parenBalance--;
      else if (ch === '[') bracketBalance++;
      else if (ch === ']') bracketBalance--;
    }

    if (inQuote !== null) {
      syntaxDiagnostics.push({
        source: 'syntax',
        code: 'unclosed-string',
        message: 'Unclosed string literal.',
        line: lineNum,
      });
    }

    if (!validStmtLines.has(lineNum) && parenBalance === 0 && bracketBalance === 0) {
      if (!trimmed.includes('=')) {
        syntaxDiagnostics.push({
          source: 'syntax',
          code: 'missing-assignment',
          message: `Invalid statement "${trimmed.slice(0, 48)}": expected \`name = Component(...)\`.`,
          line: lineNum,
        });
      }
    }
  }

  if (parenBalance !== 0 || bracketBalance !== 0) {
    syntaxDiagnostics.push({
      source: 'syntax',
      code: 'unbalanced-delimiters',
      message:
        parenBalance !== 0
          ? 'Unbalanced parentheses in program.'
          : 'Unbalanced brackets in program.',
      line: lines.length,
    });
  }

  return { order, lineByStatementId, syntaxDiagnostics };
}

function findLineForIdentifier(source: string, ident: string): number | null {
  const lines = stripOpenUIFences(source).split(/\r?\n/);
  const re = new RegExp(`\\b${ident.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
  for (let i = 0; i < lines.length; i++) {
    if (re.test(lines[i])) return i + 1;
  }
  return null;
}

export interface EgakuDetailedParse {
  cleanSource: string;
  parseResult: ParseResult;
  diagnostics: ParseDiagnostic[];
  statementOrder: string[];
  lineByStatementId: Map<string, number>;
  hasErrors: boolean;
}

export function parseEgakuProgram(source: string): ParseResult {
  const clean = stripOpenUIFences(source);
  return getEgakuParser().parse(clean);
}

/**
 * Applies a patch of changed/new statements to an existing program using
 * @openuidev/lang-core's mergeStatements (patch statements override by id,
 * unreachable statements are garbage-collected).
 */
export function mergeOpenUIStatements(existing: string, patch: string, rootId = 'root'): string {
  return mergeStatements(stripOpenUIFences(existing), stripOpenUIFences(patch), rootId);
}

export function parseEgakuWithDiagnostics(source: string): EgakuDetailedParse {
  const cleanSource = stripOpenUIFences(source);
  const { order, lineByStatementId, syntaxDiagnostics } =
    extractStatementLineMap(cleanSource);
  const parseResult = getEgakuParser().parse(cleanSource);

  const diagnostics: ParseDiagnostic[] = [...syntaxDiagnostics];

  for (const err of parseResult.meta.errors) {
    if (err.severity === 'warning') continue;
    const line =
      (err.statementId ? lineByStatementId.get(err.statementId) : undefined) ??
      (err.statementId ? findLineForIdentifier(cleanSource, err.statementId) : null) ??
      (err.component ? findLineForIdentifier(cleanSource, err.component) : null);
    diagnostics.push({
      source: 'parser',
      code: err.code,
      message: err.message,
      line,
      statementId: err.statementId,
      component: err.component,
    });
  }

  for (const refName of parseResult.meta.unresolved) {
    diagnostics.push({
      source: 'unresolved',
      code: 'unresolved-ref',
      message: `Unresolved reference "${refName}" is not defined.`,
      line: findLineForIdentifier(cleanSource, refName),
      statementId: refName,
    });
  }

  if (!parseResult.root && diagnostics.length === 0) {
    diagnostics.push({
      source: 'parser',
      code: 'no-root',
      message: 'Program must define `root = Canvas(...)`.',
      line: cleanSource.trim() ? 1 : null,
      statementId: 'root',
      component: 'Canvas',
    });
  }

  return {
    cleanSource,
    parseResult,
    diagnostics,
    statementOrder: order,
    lineByStatementId,
    hasErrors: diagnostics.length > 0 || !parseResult.root,
  };
}

export function parseWithLastGood(
  source: string,
  lastGoodRoot: ElementNode | null
): EgakuDetailedParse & { renderRoot: ElementNode | null; usedLastGood: boolean } {
  const detailed = parseEgakuWithDiagnostics(source);
  if (!detailed.hasErrors && detailed.parseResult.root) {
    return {
      ...detailed,
      renderRoot: detailed.parseResult.root,
      usedLastGood: false,
    };
  }
  return {
    ...detailed,
    renderRoot: lastGoodRoot ?? detailed.parseResult.root,
    usedLastGood: Boolean(lastGoodRoot),
  };
}

export function mergeEgakuStatements(existing: string, patch: string): string {
  return mergeStatements(stripOpenUIFences(existing), stripOpenUIFences(patch), 'root');
}

export function createEgakuStreamingParser(): StreamParser {
  return createStreamingParser(librarySchema, 'Canvas');
}

export function getEgakuSystemPrompt(): string {
  return egakuLibrary.prompt({
    preamble:
      'You are Egaku v2, a studio-grade generative graphic design engine outputting OpenUI Lang programs rooted at Canvas(...).',
    additionalRules: [
      'Always define root = Canvas(...) as the entry point.',
      'Compose multi-layered editorial layouts using EditorialGrid, SplitPanels, LayeredStage, and BentoPoster.',
      'Pair contrasting display fonts (anton, syne, serif, grotesk, mono, jp) with deliberate whitespace and print accents.',
    ],
  });
}
