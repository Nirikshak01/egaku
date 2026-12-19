import LZString from 'lz-string';

const HASH_PREFIX = '#d=';

export function encodeShareCode(code: string): string {
  return LZString.compressToEncodedURIComponent(code);
}

export function decodeShareCode(payload: string): string | null {
  try {
    const decoded = LZString.decompressFromEncodedURIComponent(payload);
    if (typeof decoded === 'string' && decoded.trim().length > 0) return decoded;
    return null;
  } catch {
    return null;
  }
}

export function buildShareUrl(code: string, origin?: string, pathname?: string): string {
  const baseOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : 'https://egaku.local');
  const path = pathname && pathname.startsWith('/studio') ? pathname : '/studio';
  return `${baseOrigin}${path}${HASH_PREFIX}${encodeShareCode(code)}`;
}

export function readShareCodeFromHash(hash?: string): string | null {
  const raw =
    hash ?? (typeof window !== 'undefined' ? window.location.hash : '');
  if (!raw || !raw.startsWith(HASH_PREFIX)) return null;
  return decodeShareCode(raw.slice(HASH_PREFIX.length));
}
