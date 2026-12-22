export interface PublicAssetItem {
  id: string;
  url: string;
  thumbnailUrl: string;
  title: string;
  source: 'openverse' | 'wikimedia' | 'wallhaven' | 'unsplash' | 'monid';
  attribution?: string;
  sourceUrl?: string;
}

export interface IconSearchItem {
  id: string;
  prefix: string;
  name: string;
}

export interface PublicAssetSettings {
  wallhavenEnabled: boolean;
  unsplashEnabled: boolean;
  unsplashAccessKey: string;
  openverseEnabled: boolean;
  wikimediaEnabled: boolean;
}

export const PUBLIC_ASSET_SETTINGS_KEY = 'egaku_asset_sources_v1';

export function createDefaultPublicAssetSettings(): PublicAssetSettings {
  return {
    wallhavenEnabled: true,
    unsplashEnabled: true,
    unsplashAccessKey: '',
    openverseEnabled: true,
    wikimediaEnabled: true,
  };
}

export function loadPublicAssetSettings(): PublicAssetSettings {
  const defaults = createDefaultPublicAssetSettings();
  if (typeof window === 'undefined' || !window.localStorage) return defaults;
  try {
    const raw = window.localStorage.getItem(PUBLIC_ASSET_SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PublicAssetSettings>;
    return {
      wallhavenEnabled:
        typeof parsed.wallhavenEnabled === 'boolean'
          ? parsed.wallhavenEnabled
          : defaults.wallhavenEnabled,
      unsplashEnabled:
        typeof parsed.unsplashEnabled === 'boolean'
          ? parsed.unsplashEnabled
          : defaults.unsplashEnabled,
      unsplashAccessKey:
        typeof parsed.unsplashAccessKey === 'string'
          ? parsed.unsplashAccessKey
          : defaults.unsplashAccessKey,
      openverseEnabled:
        typeof parsed.openverseEnabled === 'boolean'
          ? parsed.openverseEnabled
          : defaults.openverseEnabled,
      wikimediaEnabled:
        typeof parsed.wikimediaEnabled === 'boolean'
          ? parsed.wikimediaEnabled
          : defaults.wikimediaEnabled,
    };
  } catch {
    return defaults;
  }
}

export function savePublicAssetSettings(settings: PublicAssetSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PUBLIC_ASSET_SETTINGS_KEY, JSON.stringify(settings));
    clearAllPublicAssetCaches();
  } catch {
    // Ignore storage quota errors
  }
}

export function describeActiveAssetSources(
  settings: PublicAssetSettings = loadPublicAssetSettings()
): string[] {
  const active: string[] = [];
  if (settings.wallhavenEnabled) active.push('Wallhaven');
  if (settings.unsplashEnabled && settings.unsplashAccessKey.trim()) active.push('Unsplash');
  if (settings.openverseEnabled) active.push('Openverse');
  if (settings.wikimediaEnabled) active.push('Wikimedia');
  return active;
}

function clearAllPublicAssetCaches(): void {
  clearPublicSearchCache();
  clearPhotoQueryCache();
  clearWallhavenCache();
}

// Small in-memory TTL-free cache + inflight dedupe shared across public asset
// sources so debounced typing and repeated generation prompts reuse results.
const publicSearchCache = new Map<string, unknown>();
const publicSearchInflight = new Map<string, Promise<unknown>>();

async function cachedPublicSearch<T>(
  key: string,
  run: () => Promise<T>
): Promise<T> {
  if (publicSearchCache.has(key)) return publicSearchCache.get(key) as T;
  const inflight = publicSearchInflight.get(key);
  if (inflight) return inflight as Promise<T>;
  const promise = run()
    .then((value) => {
      publicSearchCache.set(key, value);
      return value;
    })
    .finally(() => {
      publicSearchInflight.delete(key);
    });
  publicSearchInflight.set(key, promise);
  return promise;
}

export function clearPublicSearchCache(): void {
  publicSearchCache.clear();
  publicSearchInflight.clear();
}

const imageQueryCache = new Map<string, string | null>();
const inflightImageQueries = new Map<string, Promise<string | null>>();

export function isSafeImageUrl(url: string): boolean {
  if (url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const LOW_QUALITY_TITLE_RE =
  /\b(minecraft|roblox|gmod|garry'?s?\s*mod|screenshot|diagram|chart|map\s+of|logo|flag\s+of|coat\s+of\s+arms|herbarium|watermark)\b/i;

function isRelevantAssetItem(title: string | undefined, url: string): boolean {
  if (/\.svg(\?|$)/i.test(url)) return false;
  if (title && LOW_QUALITY_TITLE_RE.test(title)) return false;
  return true;
}

export async function searchOpenverseImages(
  query: string,
  limit = 8
): Promise<PublicAssetItem[]> {
  const clean = query.trim();
  if (!clean) return [];
  const cacheKey = `openverse|${clean.toLowerCase()}|${limit}`;
  return cachedPublicSearch(cacheKey, async () => {
  try {
    const endpoint = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
      clean
    )}&page_size=${limit}`;
    const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        id?: string;
        url?: string;
        thumbnail?: string;
        title?: string;
        creator?: string;
        license?: string;
        foreign_landing_url?: string;
      }>;
    };
    const results = Array.isArray(data.results) ? data.results : [];
    const seenUrls = new Set<string>();
    const items: PublicAssetItem[] = [];
    for (let idx = 0; idx < results.length; idx++) {
      const item = results[idx];
      if (typeof item.url !== 'string' || !isSafeImageUrl(item.url)) continue;
      if (!isRelevantAssetItem(item.title, item.url)) continue;
      if (seenUrls.has(item.url)) continue;
      seenUrls.add(item.url);
      items.push({
        id: item.id ?? `ov-${idx}`,
        url: item.url,
        thumbnailUrl:
          typeof item.thumbnail === 'string' && isSafeImageUrl(item.thumbnail)
            ? item.thumbnail
            : item.url,
        title: item.title?.trim() || clean,
        source: 'openverse',
        attribution: item.creator
          ? `${item.creator}${item.license ? ` (${item.license})` : ''}`
          : undefined,
        sourceUrl:
          typeof item.foreign_landing_url === 'string' &&
          isSafeImageUrl(item.foreign_landing_url)
            ? item.foreign_landing_url
            : undefined,
      });
    }
    return items;
  } catch {
    return [];
  }
  });
}

export async function searchWikimediaImages(
  query: string,
  limit = 8
): Promise<PublicAssetItem[]> {
  const clean = query.trim();
  if (!clean) return [];
  const cacheKey = `wikimedia|${clean.toLowerCase()}|${limit}`;
  return cachedPublicSearch(cacheKey, async () => {
  try {
    const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      clean
    )}&gsrlimit=${limit}&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=1200&format=json&origin=*`;
    const res = await fetch(endpoint);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            pageid?: number;
            title?: string;
            imageinfo?: Array<{
              url?: string;
              thumburl?: string;
              mime?: string;
              descriptionurl?: string;
              extmetadata?: Record<string, { value?: string } | undefined>;
            }>;
          }
        >;
      };
    };

    const pages = data.query?.pages ? Object.values(data.query.pages) : [];
    const items: PublicAssetItem[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      if (info.mime && !/^image\/(jpeg|jpg|png|webp)$/i.test(info.mime)) continue;
      const chosen = info.thumburl || info.url;
      if (!chosen || !isSafeImageUrl(chosen)) continue;
      const cleanTitle = (page.title ?? clean).replace(/^File:/i, '');
      if (!isRelevantAssetItem(cleanTitle, chosen)) continue;
      const meta = info.extmetadata ?? {};
      const stripHtml = (html: string | undefined) =>
        html ? html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
      const artist = stripHtml(meta.Artist?.value) || stripHtml(meta.Credit?.value);
      const license = stripHtml(meta.LicenseShortName?.value);
      const attributionParts = [artist, license].filter(Boolean);
      items.push({
        id: `wm-${page.pageid ?? items.length}`,
        url: chosen,
        thumbnailUrl: info.thumburl && isSafeImageUrl(info.thumburl) ? info.thumburl : chosen,
        title: cleanTitle,
        source: 'wikimedia',
        attribution:
          attributionParts.length > 0
            ? attributionParts.join(' · ')
            : 'Wikimedia Commons',
        sourceUrl:
          info.descriptionurl && isSafeImageUrl(info.descriptionurl)
            ? info.descriptionurl
            : undefined,
      });
    }
    return items;
  } catch {
    return [];
  }
  });
}

export interface UnsplashSearchOptions {
  orientation?: 'portrait' | 'landscape' | 'square';
  perPage?: number;
  accessKey?: string;
}

interface UnsplashPhoto {
  id?: string;
  description?: string | null;
  alt_description?: string | null;
  urls?: {
    raw?: string;
    full?: string;
    regular?: string;
    small?: string;
    thumb?: string;
  };
  user?: { name?: string; username?: string };
  links?: { html?: string };
}

export function mapUnsplashResponse(
  payload: { results?: UnsplashPhoto[] },
  fallbackTitle: string
): PublicAssetItem[] {
  const raw = Array.isArray(payload.results) ? payload.results : [];
  const items: PublicAssetItem[] = [];
  const seen = new Set<string>();
  for (let idx = 0; idx < raw.length; idx++) {
    const photo = raw[idx];
    const url = photo.urls?.regular || photo.urls?.full || photo.urls?.small;
    if (typeof url !== 'string' || !isSafeImageUrl(url)) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    const thumb = photo.urls?.small || photo.urls?.thumb || url;
    const title =
      photo.alt_description?.trim() || photo.description?.trim() || fallbackTitle;
    const author = photo.user?.name?.trim();
    items.push({
      id: photo.id ?? `us-${idx}`,
      url,
      thumbnailUrl:
        typeof thumb === 'string' && isSafeImageUrl(thumb) ? thumb : url,
      title,
      source: 'unsplash',
      attribution: author ? `${author} · Unsplash` : 'Unsplash',
      sourceUrl:
        photo.links?.html && isSafeImageUrl(photo.links.html)
          ? photo.links.html
          : undefined,
    });
  }
  return items;
}

export async function searchUnsplashImages(
  query: string,
  options: UnsplashSearchOptions = {}
): Promise<PublicAssetItem[]> {
  const clean = query.trim();
  if (!clean) return [];
  const settings = loadPublicAssetSettings();
  if (!settings.unsplashEnabled) {
    throw new Error('Unsplash is disabled in Image sources settings.');
  }
  const accessKey = (options.accessKey ?? settings.unsplashAccessKey).trim();
  if (!accessKey) {
    throw new Error(
      'Unsplash needs a free access key. Open API keys → Image sources to add one.'
    );
  }
  const perPage = Math.max(1, Math.min(30, Math.floor(options.perPage ?? 12)));
  const orientation =
    options.orientation === 'square' ? 'squarish' : options.orientation;
  const cacheKey = `unsplash|${clean.toLowerCase()}|${perPage}|${orientation ?? ''}|${accessKey.length}`;
  return cachedPublicSearch(cacheKey, async () => {
    const params = new URLSearchParams({
      query: clean,
      per_page: String(perPage),
      content_filter: 'high',
    });
    if (orientation) params.set('orientation', orientation);
    const endpoint = `https://api.unsplash.com/search/photos?${params.toString()}`;
    // Called directly from the browser (user's IP) to Unsplash's CORS-enabled API.
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Client-ID ${accessKey}`,
      },
    });
    if (!res.ok) {
      let message = `Unsplash request failed (HTTP ${res.status}).`;
      try {
        const body = (await res.json()) as { errors?: string[]; message?: string };
        if (Array.isArray(body.errors) && body.errors[0]) message = body.errors[0];
        else if (typeof body.message === 'string') message = body.message;
      } catch {
        // Keep default message
      }
      throw new Error(message);
    }
    const data = (await res.json()) as { results?: UnsplashPhoto[] };
    return mapUnsplashResponse(data, clean);
  });
}

export async function searchIconifyIcons(
  query: string,
  limit = 12
): Promise<IconSearchItem[]> {
  const clean = query.trim();
  if (!clean) return [];
  const safeLimit = Math.max(1, Math.min(64, Math.floor(limit)));
  const cacheKey = `iconify|${clean.toLowerCase()}|${safeLimit}`;
  return cachedPublicSearch(cacheKey, async () => {
  try {
    const endpoint = `https://api.iconify.design/search?query=${encodeURIComponent(
      clean
    )}&limit=${safeLimit}`;
    const res = await fetch(endpoint);
    if (!res.ok) return [];
    const data = (await res.json()) as { icons?: string[] };
    const icons = Array.isArray(data.icons) ? data.icons : [];
    return icons
      .filter((icon) => typeof icon === 'string' && icon.includes(':'))
      .map((icon) => {
        const [prefix, name] = icon.split(':', 2);
        return { id: icon, prefix, name };
      });
  } catch {
    return [];
  }
  });
}

const ILLUSTRATION_QUERY_RE =
  /\b(anime|manga|mangaka|illustration|illustrated|wallpaper|chibi|shonen|shojo|mecha|otaku|character\s+art|cel[- ]?shaded|visual\s+novel|japanese\s+(?:animation|art|poster|film))\b/i;

export function isIllustrationQuery(query: string): boolean {
  return ILLUSTRATION_QUERY_RE.test(query);
}

const QUERY_STOP_WORDS =
  /\b(make|create|design|generate|build|a|an|the|for|of|with|and|in|on|to|using|please|poster|banner|thumbnail|flyer|cover|social|media|post|style|featuring|about|that|this|include|bold|modern|minimal|clean|high|resolution)\b/gi;

const QUERY_MOOD_WORDS =
  /\b(moody|cinematic|dramatic|aesthetic|atmospheric|background|backdrop|wallpaper|editorial|ultra|detailed|hyper|realistic|photorealistic|photography|photo|image|picture|lighting|shot|closeup|close-up|black|white|dark|bright|light|soft|harsh|deep|raw|sharp|blurry|cool|crazy|vibe|vibes|look|textured|texture|frame|plate|minimalist|studio|professional|quality|4k|8k|hd)\b/gi;

/** Turn long art-direction prompts into a concise image-search query. */
export function derivePublicSearchQuery(rawQuery: string): string {
  const clean = rawQuery.replace(/["'`]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const keyword = clean
    .replace(QUERY_STOP_WORDS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 6)
    .join(' ');
  if (keyword) return keyword;
  return clean.split(' ').filter(Boolean).slice(0, 6).join(' ');
}

/**
 * Compress verbose AI-generated queries (e.g. "moody shadow silhouette portrait cinematic black background")
 * into 1–3 high-signal concrete keywords that stock & wallpaper APIs actually match.
 */
export function compactImageSearchQuery(rawQuery: string): string {
  const base = derivePublicSearchQuery(rawQuery);
  if (!base) return '';
  const coreTokens = base
    .replace(QUERY_MOOD_WORDS, ' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter((t) => t.length > 1);
  const chosen = coreTokens.length > 0 ? coreTokens : base.split(' ').filter(Boolean);
  return chosen.slice(0, 2).join(' ');
}

/**
 * Build progressively broader keyword candidates (max 3) so empty AND-search
 * results retry with tighter nouns instead of failing or grabbing junk.
 */
export function buildSearchQueryCandidates(rawQuery: string): string[] {
  const out: string[] = [];
  const push = (val: string) => {
    const t = val.replace(/\s+/g, ' ').trim();
    if (!t) return;
    if (!out.some((existing) => existing.toLowerCase() === t.toLowerCase())) {
      out.push(t);
    }
  };
  const base = derivePublicSearchQuery(rawQuery);
  const coreTokens = base
    .replace(QUERY_MOOD_WORDS, ' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter((t) => t.length > 1);

  if (coreTokens.length >= 2) {
    push(coreTokens.slice(0, 2).join(' '));
    push(coreTokens[coreTokens.length - 1]);
    push(coreTokens[0]);
  } else if (coreTokens.length === 1) {
    push(coreTokens[0]);
  }
  push(base.split(' ').slice(0, 2).join(' '));
  return out.slice(0, 3);
}

/** Infer Wallhaven SFW category bitmask (General/Anime/People). */
export function inferWallhavenCategories(
  query: string,
  preferredSource?: ImageSourcePreference
): string {
  if (isIllustrationQuery(query)) return '010';
  if (preferredSource === 'wallhaven') return '111';
  return '101';
}

export type ImageOrientation = 'portrait' | 'landscape' | 'square';
export type ImageSourcePreference = 'wallhaven' | 'unsplash' | 'openverse' | 'wikimedia';

export function formatToOrientation(
  format?: string
): ImageOrientation {
  if (format === 'thumb-16x9' || format === 'banner-3x1') return 'landscape';
  if (format === 'square-1x1' || format === 'logo-1x1') return 'square';
  return 'portrait';
}

export function detectPreferredImageSource(
  prompt: string
): ImageSourcePreference | undefined {
  const lower = prompt.toLowerCase();
  if (/\bwallhaven\b/.test(lower)) return 'wallhaven';
  if (/\bunsplash\b/.test(lower)) return 'unsplash';
  if (/\bopenverse\b/.test(lower)) return 'openverse';
  if (/\bwikimedia\b|\bcommons\b/.test(lower)) return 'wikimedia';
  return undefined;
}

export interface PublicVisualSearchOptions {
  /** When true (Monid failure fallback), Wallhaven is tried before other sources. */
  preferWallhaven?: boolean;
  /** Target canvas orientation so landscape/square designs don't get portrait crops. */
  orientation?: ImageOrientation;
  /** Prioritize a specific provider when explicitly requested in the prompt. */
  preferredSource?: ImageSourcePreference;
  settings?: PublicAssetSettings;
}

export async function searchPublicVisualAssets(
  query: string,
  options: PublicVisualSearchOptions = {}
): Promise<{ items: PublicAssetItem[]; toolsUsed: string[]; resolvedQuery?: string }> {
  const rawQuery = query.trim();
  if (!rawQuery) return { items: [], toolsUsed: [] };

  const settings = options.settings ?? loadPublicAssetSettings();
  const baseQuery = derivePublicSearchQuery(rawQuery);
  const candidates = buildSearchQueryCandidates(rawQuery);
  const compactQuery = candidates[0] || baseQuery;
  const preferIllustration = isIllustrationQuery(rawQuery);
  const orientation: ImageOrientation = options.orientation ?? 'portrait';
  const wallhavenCategories = inferWallhavenCategories(rawQuery, options.preferredSource);

  const searchWallhavenSmart = async (): Promise<PublicAssetItem[]> => {
    if (!settings.wallhavenEnabled) return [];
    const primary = await searchWallhavenImages(compactQuery, {
      orientation,
      categories: wallhavenCategories,
    }).catch(() => [] as PublicAssetItem[]);
    if (primary.length > 0) return primary;
    const broader = candidates.find(
      (c) => c.toLowerCase() !== compactQuery.toLowerCase()
    );
    if (!broader) return [];
    return searchWallhavenImages(broader, {
      orientation,
      categories: wallhavenCategories,
    }).catch(() => [] as PublicAssetItem[]);
  };

  const [wallhaven, unsplash, openverse, wikimedia] = await Promise.all([
    searchWallhavenSmart(),
    settings.unsplashEnabled && settings.unsplashAccessKey.trim()
      ? searchUnsplashImages(compactQuery, {
          orientation,
          perPage: 12,
          accessKey: settings.unsplashAccessKey,
        }).catch(() => [] as PublicAssetItem[])
      : Promise.resolve([] as PublicAssetItem[]),
    settings.openverseEnabled
      ? searchOpenverseImages(compactQuery, 8).catch(() => [] as PublicAssetItem[])
      : Promise.resolve([] as PublicAssetItem[]),
    settings.wikimediaEnabled
      ? searchWikimediaImages(compactQuery, 8).catch(() => [] as PublicAssetItem[])
      : Promise.resolve([] as PublicAssetItem[]),
  ]);

  const mergeSources = (
    groups: Array<{ label: string; items: PublicAssetItem[] }>
  ): { items: PublicAssetItem[]; toolsUsed: string[] } => {
    const used: string[] = [];
    const seen = new Set<string>();
    const merged: PublicAssetItem[] = [];
    for (const group of groups) {
      if (group.items.length === 0) continue;
      used.push(group.label);
      for (const item of group.items) {
        if (seen.has(item.url)) continue;
        seen.add(item.url);
        merged.push(item);
        if (merged.length >= 12) break;
      }
    }
    return { items: merged, toolsUsed: used };
  };

  const byKey: Record<ImageSourcePreference, { label: string; items: PublicAssetItem[] }> = {
    wallhaven: { label: 'wallhaven', items: wallhaven },
    unsplash: { label: 'unsplash', items: unsplash },
    openverse: { label: 'openverse/images', items: openverse },
    wikimedia: { label: 'wikimedia/commons', items: wikimedia },
  };

  const defaultOrder: ImageSourcePreference[] =
    options.preferWallhaven || preferIllustration
      ? ['wallhaven', 'unsplash', 'openverse', 'wikimedia']
      : ['unsplash', 'wallhaven', 'openverse', 'wikimedia'];

  const ordered = options.preferredSource
    ? [
        options.preferredSource,
        ...defaultOrder.filter((key) => key !== options.preferredSource),
      ]
    : defaultOrder;

  const mergedResult = mergeSources(ordered.map((key) => byKey[key]));
  return { ...mergedResult, resolvedQuery: compactQuery };
}

/**
 * In-memory cached resolver for PhotoFrame("query:...") keywords.
 * Optionally delegates to a custom resolver (e.g. Monid) before falling back to Openverse/Wikimedia.
 */
export async function resolvePhotoQueryUrl(
  rawQuery: string,
  customResolver?: (query: string) => Promise<string | null>
): Promise<string | null> {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) return null;

  if (imageQueryCache.has(normalized)) {
    return imageQueryCache.get(normalized) ?? null;
  }

  const existingPromise = inflightImageQueries.get(normalized);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async () => {
    try {
      if (customResolver) {
        const fromCustom = await customResolver(rawQuery.trim()).catch(() => null);
        if (fromCustom && isSafeImageUrl(fromCustom)) {
          imageQueryCache.set(normalized, fromCustom);
          return fromCustom;
        }
      }

      const { items } = await searchPublicVisualAssets(rawQuery.trim());
      const firstUrl = items[0]?.url ?? null;
      imageQueryCache.set(normalized, firstUrl);
      return firstUrl;
    } finally {
      inflightImageQueries.delete(normalized);
    }
  })();

  inflightImageQueries.set(normalized, promise);
  return promise;
}

export function clearPhotoQueryCache(): void {
  imageQueryCache.clear();
  inflightImageQueries.clear();
}

// ---------------------------------------------------------------------------
// Wallhaven (anime / illustration art) fetched client-side from the browser
// ---------------------------------------------------------------------------
// Wallhaven's API does not send CORS headers, so the browser calls the
// CORS-enabled Jina Reader relay directly from the user's IP. egaku's static
// host never proxies or scrapes Wallhaven on the user's behalf.

export interface WallhavenSearchOptions {
  orientation?: 'portrait' | 'landscape' | 'square';
  page?: number;
  categories?: string;
}

/** Jina Reader allows 20 requests/min per client IP; cache/dedupe keeps normal use well below it. */
export const WALLHAVEN_MAX_REQUESTS_PER_MINUTE = 20;

interface WallhavenApiItem {
  id?: string;
  url?: string;
  thumbnailUrl?: string;
  title?: string;
  sourceUrl?: string;
  resolution?: string;
  dimensionX?: number;
  dimensionY?: number;
}

interface WallhavenRawEntry {
  id?: string;
  short_url?: string;
  path?: string;
  resolution?: string;
  dimension_x?: number;
  dimension_y?: number;
  thumbs?: { large?: string; original?: string; small?: string };
}

interface WallhavenRawPayload {
  data?: WallhavenRawEntry[];
  error?: string;
  message?: string;
}

const wallhavenCache = new Map<string, PublicAssetItem[]>();
const wallhavenInflight = new Map<string, Promise<PublicAssetItem[]>>();
const wallhavenRequestTimes: number[] = [];

export function clearWallhavenCache(): void {
  wallhavenCache.clear();
  wallhavenInflight.clear();
  wallhavenRequestTimes.length = 0;
}

/**
 * Parses either a plain Wallhaven API JSON body or Jina Reader's wrapper
 * (`Title: ... Markdown Content: {json}`).
 */
export function extractWallhavenPayload(raw: string): WallhavenRawPayload | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidates = [trimmed];
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace > 0) candidates.push(trimmed.slice(firstBrace));
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      if (parsed && typeof parsed === 'object') {
        const payload = parsed as WallhavenRawPayload;
        if (Array.isArray(payload.data) || typeof payload.error === 'string') {
          return payload;
        }
      }
    } catch {
      // Try the next candidate slice
    }
  }
  return null;
}

export function buildWallhavenReaderUrl(query: string, options: WallhavenSearchOptions = {}): string {
  const clean = query.trim() || 'anime illustration';
  const orientation = options.orientation ?? 'portrait';
  const page = Math.max(1, Math.min(10, options.page ?? 1));
  const categories =
    options.categories && /^[0-9]{3}$/.test(options.categories) ? options.categories : '010';
  const params = new URLSearchParams({
    purity: '100',
    categories,
    orientation,
    page: String(page),
    sorting: 'relevance',
    atleast: '1280x720',
    q: clean,
  });
  return `https://r.jina.ai/https://wallhaven.cc/api/v1/search?${params.toString()}`;
}

export function mapWallhavenApiPayload(
  payload: WallhavenRawPayload,
  fallbackTitle: string
): PublicAssetItem[] {
  const raw = Array.isArray(payload.data) ? payload.data : [];
  const normalized: WallhavenApiItem[] = raw.map((entry) => ({
    id: entry.id,
    url: entry.path,
    thumbnailUrl:
      entry.thumbs?.large || entry.thumbs?.original || entry.thumbs?.small || entry.path,
    title: entry.id ? `Wallhaven #${entry.id}` : fallbackTitle,
    resolution: entry.resolution,
    dimensionX: entry.dimension_x,
    dimensionY: entry.dimension_y,
    sourceUrl: entry.short_url || (entry.id ? `https://wallhaven.cc/w/${entry.id}` : undefined),
  }));
  return mapWallhavenResponse({ items: normalized }, fallbackTitle);
}

export function mapWallhavenResponse(
  payload: { items?: WallhavenApiItem[] },
  fallbackTitle: string
): PublicAssetItem[] {
  const raw = Array.isArray(payload.items) ? payload.items : [];
  const items: PublicAssetItem[] = [];
  const seen = new Set<string>();
  for (let idx = 0; idx < raw.length; idx++) {
    const item = raw[idx];
    if (typeof item.url !== 'string' || !isSafeImageUrl(item.url)) continue;
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    items.push({
      id: item.id ?? `wh-${idx}`,
      url: item.url,
      thumbnailUrl:
        typeof item.thumbnailUrl === 'string' && isSafeImageUrl(item.thumbnailUrl)
          ? item.thumbnailUrl
          : item.url,
      title: item.title?.trim() || fallbackTitle,
      source: 'wallhaven',
      attribution: item.resolution ? `Wallhaven · ${item.resolution}` : 'Wallhaven',
      sourceUrl:
        typeof item.sourceUrl === 'string' && isSafeImageUrl(item.sourceUrl)
          ? item.sourceUrl
          : undefined,
    });
  }
  return items;
}

export async function searchWallhavenImages(
  query: string,
  options: WallhavenSearchOptions = {}
): Promise<PublicAssetItem[]> {
  const settings = loadPublicAssetSettings();
  if (!settings.wallhavenEnabled) {
    throw new Error('Wallhaven is disabled in Image sources settings.');
  }
  const clean = query.trim() || 'anime illustration';
  const orientation = options.orientation ?? 'portrait';
  const page = Math.max(1, Math.min(10, options.page ?? 1));
  const categories =
    options.categories && /^[0-9]{3}$/.test(options.categories) ? options.categories : '010';
  const cacheKey = `${clean.toLowerCase()}|${orientation}|${categories}|${page}`;
  const cached = wallhavenCache.get(cacheKey);
  if (cached) return cached;
  const inflight = wallhavenInflight.get(cacheKey);
  if (inflight) return inflight;

  const now = Date.now();
  while (wallhavenRequestTimes.length > 0 && now - wallhavenRequestTimes[0] > 60_000) {
    wallhavenRequestTimes.shift();
  }
  if (wallhavenRequestTimes.length >= WALLHAVEN_MAX_REQUESTS_PER_MINUTE) {
    throw new Error('Wallhaven search limit reached (20/min). Wait a moment and try again.');
  }
  wallhavenRequestTimes.push(now);

  const readerUrl = buildWallhavenReaderUrl(clean, {
    orientation,
    page,
    categories,
  });
  const promise = (async () => {
    const res = await fetch(readerUrl, {
      method: 'GET',
      headers: { Accept: 'text/plain' },
    });
    if (!res.ok) {
      const message =
        res.status === 429
          ? 'Wallhaven search relay is busy (20 requests/min). Wait a moment and try again.'
          : `Wallhaven search failed (HTTP ${res.status}).`;
      throw new Error(message);
    }
    const payload = extractWallhavenPayload(await res.text());
    if (!payload) {
      throw new Error('Wallhaven search returned an unexpected response.');
    }
    if (payload.error || (!Array.isArray(payload.data) && typeof payload.message === 'string')) {
      throw new Error(`Wallhaven: ${payload.error || payload.message}`);
    }
    const items = mapWallhavenApiPayload(payload, clean);
    wallhavenCache.set(cacheKey, items);
    return items;
  })();

  wallhavenInflight.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    wallhavenInflight.delete(cacheKey);
  }
}
