export interface OpenImageResult {
  id: string;
  title: string;
  url: string;
  thumb: string;
  source: 'Openverse' | 'Wikimedia';
}

export async function searchOpenImages(query: string): Promise<OpenImageResult[]> {
  const q = query.trim();
  if (!q) return [];

  // 1. Try Openverse API (CC-licensed photos & PNGs, no key required)
  try {
    const res = await fetch(
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=12`,
      { headers: { Accept: 'application/json' } },
    );
    if (res.ok) {
      const json = (await res.json()) as {
        results?: Array<{ id?: string; title?: string; url?: string; thumbnail?: string }>;
      };
      const items = (json.results ?? [])
        .filter((r) => Boolean(r.url))
        .map((r, idx) => ({
          id: r.id || `ov-${idx}`,
          title: r.title || q,
          url: r.url!,
          thumb: r.thumbnail || r.url!,
          source: 'Openverse' as const,
        }));
      if (items.length > 0) return items;
    }
  } catch {
    // Fall back to Wikimedia Commons
  }

  // 2. Fallback: Wikimedia Commons API (CORS-enabled with origin=*)
  try {
    const wmUrl =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
      `&gsrsearch=${encodeURIComponent(q)}&gsrlimit=12&prop=imageinfo&iiprop=url&iiurlwidth=480&format=json&origin=*`;
    const res = await fetch(wmUrl);
    if (res.ok) {
      const json = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              pageid?: number;
              title?: string;
              imageinfo?: Array<{ url?: string; thumburl?: string }>;
            }
          >;
        };
      };
      const pages = Object.values(json.query?.pages ?? {});
      const items: OpenImageResult[] = [];
      for (const p of pages) {
        const info = p.imageinfo?.[0];
        if (info?.url && /\.(png|jpe?g|webp|svg)(\?|$)/i.test(info.url)) {
          items.push({
            id: String(p.pageid ?? items.length),
            title: (p.title ?? q).replace(/^File:/, ''),
            url: info.url,
            thumb: info.thumburl || info.url,
            source: 'Wikimedia',
          });
        }
      }
      if (items.length > 0) return items;
    }
  } catch {
    // Ignore
  }

  return [];
}

export async function resolveStockImageUrl(keywords: string): Promise<string> {
  const results = await searchOpenImages(keywords);
  if (results.length > 0) {
    return results[0].url;
  }
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(keywords)}?width=800&height=800&nologo=true`;
}

export async function fetchIconifySvgInner(iconName: string): Promise<string | null> {
  const colonIdx = iconName.indexOf(':');
  if (colonIdx <= 0) return null;
  const prefix = iconName.slice(0, colonIdx).trim();
  const name = iconName.slice(colonIdx + 1).trim();
  if (!prefix || !name) return null;

  try {
    const res = await fetch(
      `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(name)}.svg?height=24`,
    );
    if (!res.ok) return null;
    const svg = await res.text();
    const match = svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
    return match ? match[1].trim() : null;
  } catch {
    return null;
  }
}
