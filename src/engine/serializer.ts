import { isElementNode, type ElementNode } from '@openuidev/lang-core';
import { egakuLibrary } from './library';

interface ParamMeta {
  name: string;
  required: boolean;
}

let cachedParamMap: Map<string, ParamMeta[]> | null = null;

function getParamMap(): Map<string, ParamMeta[]> {
  if (cachedParamMap) return cachedParamMap;
  const jsonSchema = egakuLibrary.toJSONSchema();
  const defs = jsonSchema.$defs ?? {};
  const map = new Map<string, ParamMeta[]>();

  for (const [compName, def] of Object.entries(defs)) {
    const props = (def as { properties?: Record<string, unknown> }).properties ?? {};
    const requiredSet = new Set(
      (def as { required?: string[] }).required ?? []
    );
    const params: ParamMeta[] = Object.keys(props).map((name) => ({
      name,
      required: requiredSet.has(name),
    }));
    map.set(compName, params);
  }

  cachedParamMap = map;
  return map;
}

/**
 * Escapes strings cleanly for OpenUI Lang double-quoted literals
 * (compatible with JSON.parse inside @openuidev/lang-core's tokenizer).
 */
export function escapeOpenUIString(value: string): string {
  let out = '"';
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    const code = value.charCodeAt(i);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\b') out += '\\b';
    else if (ch === '\f') out += '\\f';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (code < 0x20 || code === 0x2028 || code === 0x2029) {
      out += `\\u${code.toString(16).padStart(4, '0')}`;
    } else {
      out += ch;
    }
  }
  out += '"';
  return out;
}

interface CollectedStatement {
  id: string;
  text: string;
}

function serializeValue(
  value: unknown,
  collector: Map<string, CollectedStatement>,
  discoveryOrder: string[]
): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'string') return escapeOpenUIString(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '0';
    return Object.is(value, -0) ? '0' : String(value);
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (isElementNode(value)) {
    return serializeElementAsValue(value, collector, discoveryOrder);
  }
  if (Array.isArray(value)) {
    const items = value.map((item) =>
      serializeValue(item, collector, discoveryOrder)
    );
    return `[${items.join(', ')}]`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).map(
      ([k, v]) => {
        const keyStr = /^[A-Za-z_$][\w$]*$/.test(k)
          ? k
          : escapeOpenUIString(k);
        return `${keyStr}: ${serializeValue(v, collector, discoveryOrder)}`;
      }
    );
    return `{${entries.join(', ')}}`;
  }
  return 'null';
}

function serializeElementExpr(
  node: ElementNode,
  collector: Map<string, CollectedStatement>,
  discoveryOrder: string[]
): string {
  const paramMap = getParamMap();
  const params = paramMap.get(node.typeName);
  const props = node.props ?? {};

  if (!params) {
    const fallbackArgs = Object.values(props).map((val) =>
      serializeValue(val, collector, discoveryOrder)
    );
    return `${node.typeName}(${fallbackArgs.join(', ')})`;
  }

  const args: string[] = [];
  for (const param of params) {
    args.push(serializeValue(props[param.name], collector, discoveryOrder));
  }

  while (args.length > 0) {
    const idx = args.length - 1;
    if (args[idx] !== 'null') break;
    if (params[idx].required) break;
    args.pop();
  }

  return `${node.typeName}(${args.join(', ')})`;
}

function serializeElementAsValue(
  node: ElementNode,
  collector: Map<string, CollectedStatement>,
  discoveryOrder: string[]
): string {
  if (node.statementId) {
    const id = node.statementId;
    if (!collector.has(id)) {
      // Reserve order slot before descending so parent precedes child if unordered
      discoveryOrder.push(id);
      collector.set(id, { id, text: '' });
      const expr = serializeElementExpr(node, collector, discoveryOrder);
      collector.set(id, { id, text: `${id} = ${expr}` });
    }
    return id;
  }
  return serializeElementExpr(node, collector, discoveryOrder);
}

export interface SerializeEgakuOptions {
  /** Preserves statement declaration order from an existing program. */
  statementOrder?: string[];
  stateDeclarations?: Record<string, unknown>;
}

/**
 * Deterministic OpenUI Lang serializer preserving statement names and order,
 * escaping quotes, newlines, control chars, and Unicode safely.
 */
export function serializeEgakuTree(
  root: ElementNode,
  options?: SerializeEgakuOptions
): string {
  const collector = new Map<string, CollectedStatement>();
  const discoveryOrder: string[] = [];

  const rootId = root.statementId || 'root';
  discoveryOrder.push(rootId);
  collector.set(rootId, { id: rootId, text: '' });
  const rootExpr = serializeElementExpr(root, collector, discoveryOrder);
  collector.set(rootId, { id: rootId, text: `${rootId} = ${rootExpr}` });

  const finalOrder: string[] = [];
  const emitted = new Set<string>();

  if (options?.statementOrder?.length) {
    for (const id of options.statementOrder) {
      if (collector.has(id) && !emitted.has(id)) {
        finalOrder.push(id);
        emitted.add(id);
      }
    }
  }

  for (const id of discoveryOrder) {
    if (collector.has(id) && !emitted.has(id)) {
      finalOrder.push(id);
      emitted.add(id);
    }
  }

  const lines = finalOrder
    .map((id) => collector.get(id)?.text)
    .filter((t): t is string => Boolean(t));

  if (options?.stateDeclarations) {
    for (const [varName, value] of Object.entries(options.stateDeclarations)) {
      if (value === null || value === undefined) continue;
      lines.push(
        `${varName} = ${serializeValue(value, collector, discoveryOrder)}`
      );
    }
  }

  return lines.join('\n');
}

function normalizePropValue(val: unknown): unknown {
  if (val === undefined || val === null) return null;
  if (Array.isArray(val)) return val.map(normalizePropValue);
  if (isElementNode(val)) return val;
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(val as Record<string, unknown>).sort()) {
      const normalized = normalizePropValue(
        (val as Record<string, unknown>)[key]
      );
      if (normalized !== null) {
        out[key] = normalized;
      }
    }
    return out;
  }
  return val;
}

/**
 * Deep structural comparison of two parsed ElementNode trees.
 * Ignores volatile streaming flags (`partial`) and trailing null/undefined optionals.
 */
export function treesStructurallyEqual(
  a: ElementNode | null | undefined,
  b: ElementNode | null | undefined
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.typeName !== b.typeName) return false;
  if ((a.statementId ?? null) !== (b.statementId ?? null)) return false;

  const propsA = a.props ?? {};
  const propsB = b.props ?? {};
  const allKeys = new Set([...Object.keys(propsA), ...Object.keys(propsB)]);

  for (const key of allKeys) {
    const va = normalizePropValue(propsA[key]);
    const vb = normalizePropValue(propsB[key]);
    if (!valuesEqual(va, vb)) return false;
  }

  return true;
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null) return a === b;
  if (isElementNode(a) || isElementNode(b)) {
    if (!isElementNode(a) || !isElementNode(b)) return false;
    return treesStructurallyEqual(a, b);
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i++) {
      if (!valuesEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const objA = a as Record<string, unknown>;
    const objB = b as Record<string, unknown>;
    const keys = new Set([...Object.keys(objA), ...Object.keys(objB)]);
    for (const k of keys) {
      if (!valuesEqual(objA[k] ?? null, objB[k] ?? null)) return false;
    }
    return true;
  }
  return false;
}
