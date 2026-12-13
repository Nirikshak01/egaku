import { parseOpenUI } from './parser.js';
import { renderToSvg } from './renderer.js';
import type { TokenMetrics } from './types.js';

/**
 * Estimates LLM token count using ~4 chars/token + line-structure overhead.
 */
export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const nonEmptyLines = trimmed.split('\n').filter((l) => l.trim().length > 0).length;
  // approx chars / 4 + small line boundary overhead
  return Math.max(1, Math.ceil(trimmed.length / 4 + nonEmptyLines * 0.25));
}

/**
 * Compares OpenUI Vector Lang token count against the equivalent standalone SVG token count.
 */
export function calculateTokenMetrics(openuiCode: string, svgCode?: string): TokenMetrics {
  const resolvedSvg = svgCode ?? renderToSvg(parseOpenUI(openuiCode));
  const openuiChars = openuiCode.trim().length;
  const svgChars = resolvedSvg.trim().length;
  const openuiLines = openuiCode ? openuiCode.split('\n').filter((l) => l.trim().length > 0).length : 0;
  const svgLines = resolvedSvg ? resolvedSvg.split('\n').filter((l) => l.trim().length > 0).length : 0;

  const openuiTokens = estimateTokens(openuiCode);
  const svgTokens = estimateTokens(resolvedSvg);
  const savedTokens = Math.max(0, svgTokens - openuiTokens);
  const savingsPercent = svgTokens > 0 ? Number(((savedTokens / svgTokens) * 100).toFixed(1)) : 0;
  const compressionRatio = openuiTokens > 0 ? Number((svgTokens / openuiTokens).toFixed(2)) : 1;

  return {
    openuiChars,
    openuiLines,
    openuiTokens,
    svgChars,
    svgLines,
    svgTokens,
    savedTokens,
    savingsPercent,
    compressionRatio,
  };
}
