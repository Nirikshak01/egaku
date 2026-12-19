import { domToCanvas, domToJpeg, domToPng, domToWebp } from 'modern-screenshot';
import { jsPDF } from 'jspdf';
import { FORMAT_SPECS, type CanvasFormat } from '../engine/types';
import { buildDesignBundle, downloadBlob } from './storage';

export type ImageExportFormat = 'png' | 'jpg' | 'webp' | 'pdf';
export type ExportScale = 1 | 2 | 4;

export type ExportRequest =
  | { kind: 'image'; format: ImageExportFormat; scale: ExportScale }
  | { kind: 'oui' }
  | { kind: 'bundle' };

export interface ExportResult {
  kind: ExportRequest['kind'];
  format: ImageExportFormat | 'oui' | 'bundle';
  scale: ExportScale | null;
  widthPx: number;
  heightPx: number;
  filename: string;
  label: string;
  reducedForDeviceLimit: boolean;
}

/** Conservative per-side and total-pixel limits that every mainstream browser canvas accepts. */
export const MAX_SAFE_CANVAS_SIDE = 8192;
export const MAX_SAFE_CANVAS_AREA = 64_000_000;

export function isRemoteHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Client-side fallback for remote images whose host blocks CORS. The browser
 * requests wsrv.nl directly from the user's IP; egaku has no image proxy.
 */
export function buildClientImageRelayUrl(rawUrl: string): string | null {
  if (!isRemoteHttpUrl(rawUrl)) return null;
  try {
    if (new URL(rawUrl).protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return `https://wsrv.nl/?url=${encodeURIComponent(rawUrl)}`;
}

export interface TargetExportDimensions {
  widthPx: number;
  heightPx: number;
  /** Multiplier actually applied (may be lower than requested on constrained devices). */
  multiplier: number;
  requestedScale: ExportScale;
  reducedForDeviceLimit: boolean;
}

export function computeTargetExportDimensions(
  format: CanvasFormat,
  scale: ExportScale,
  limits: { maxSide?: number; maxArea?: number } = {}
): TargetExportDimensions {
  const spec = FORMAT_SPECS[format] ?? FORMAT_SPECS['poster-2x3'];
  const maxSide = limits.maxSide ?? MAX_SAFE_CANVAS_SIDE;
  const maxArea = limits.maxArea ?? MAX_SAFE_CANVAS_AREA;
  const sideLimit = Math.min(maxSide / spec.width, maxSide / spec.height);
  const areaLimit = Math.sqrt(maxArea / (spec.width * spec.height));
  const safeMax = Math.max(0.1, Math.min(scale, sideLimit, areaLimit));
  const multiplier = Math.min(scale, safeMax);
  const widthPx = Math.max(1, Math.round(spec.width * multiplier));
  const heightPx = Math.max(1, Math.round(spec.height * multiplier));
  return {
    widthPx,
    heightPx,
    multiplier,
    requestedScale: scale,
    reducedForDeviceLimit: multiplier < scale - 1e-6,
  };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to encode image blob.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image blob.'));
    reader.readAsDataURL(blob);
  });
}

async function fetchUrlAsDataUrl(url: string): Promise<string | false> {
  if (!url || url.startsWith('data:')) return false;

  // Object URLs created for uploaded assets (asset:<id> resolved via IndexedDB)
  if (url.startsWith('blob:')) {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      return await blobToDataUrl(blob);
    } catch {
      return false;
    }
  }

  // Same-origin assets (e.g. /src/assets/...)
  if (typeof window !== 'undefined' && url.startsWith('/')) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const blob = await res.blob();
        if (blob.type.startsWith('image/')) return await blobToDataUrl(blob);
      }
    } catch {
      return false;
    }
  }

  if (!isRemoteHttpUrl(url)) return false;

  if (typeof window !== 'undefined' && url.startsWith(window.location.origin)) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const blob = await res.blob();
        if (blob.type.startsWith('image/')) return await blobToDataUrl(blob);
      }
    } catch {
      // Fall through
    }
  }

  // 1. Direct CORS fetch from the browser (user's IP)
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.type.startsWith('image/')) return await blobToDataUrl(blob);
    }
  } catch {
    // Fall through to the client-side relay for hosts without CORS headers
  }

  // 2. Client-side relay (wsrv.nl) fallback for hosts that block CORS
  const relayUrl = buildClientImageRelayUrl(url);
  if (relayUrl && typeof window !== 'undefined') {
    try {
      const res = await fetch(relayUrl);
      if (res.ok) {
        const contentType = res.headers.get('content-type') ?? '';
        if (contentType.startsWith('image/')) {
          const blob = await res.blob();
          return await blobToDataUrl(blob);
        }
      }
    } catch {
      // Return false below
    }
  }
  return false;
}

async function waitForArtboardReady(artboard: HTMLElement): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness failures
    }
  }

  // Wait for every <img> in the artboard (including resolved asset: / query: photos).
  const deadline = Date.now() + 6000;
  while (Date.now() < deadline) {
    const images = Array.from(artboard.querySelectorAll('img'));
    const pending = images.filter((img) => !img.complete || img.naturalWidth === 0);
    if (pending.length === 0) break;
    await new Promise<void>((resolve) => window.setTimeout(resolve, 80));
  }

  const images = Array.from(artboard.querySelectorAll('img'));
  await Promise.all(
    images.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const done = () => {
            img.removeEventListener('load', done);
            img.removeEventListener('error', done);
            resolve();
          };
          img.addEventListener('load', done);
          img.addEventListener('error', done);
          window.setTimeout(done, 4500);
        });
      }
      if (typeof img.decode === 'function') {
        await img.decode().catch(() => {});
      }
    })
  );

  // Let auto-fit layout effects settle after fonts/images load.
  await new Promise<void>((resolve) =>
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))
  );
}

function triggerFileDownload(href: string, filename: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function sanitizeFileSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'egaku-design'
  );
}

export async function exportArtboardDesign(params: {
  request: ExportRequest;
  artboardElement: HTMLElement | null;
  format: CanvasFormat;
  programSource: string;
  titleSlug?: string;
  onProgress?: (label: string) => void;
}): Promise<ExportResult> {
  const slug = sanitizeFileSlug(params.titleSlug ?? params.format);
  const spec = FORMAT_SPECS[params.format] ?? FORMAT_SPECS['poster-2x3'];

  if (params.request.kind === 'oui') {
    const filename = `${slug}.oui`;
    downloadBlob(
      new Blob([params.programSource], { type: 'text/plain;charset=utf-8' }),
      filename
    );
    return {
      kind: 'oui',
      format: 'oui',
      scale: null,
      widthPx: spec.width,
      heightPx: spec.height,
      filename,
      label: `Exported ${filename}`,
      reducedForDeviceLimit: false,
    };
  }

  if (params.request.kind === 'bundle') {
    params.onProgress?.('Embedding uploaded assets...');
    const bundle = await buildDesignBundle(
      params.programSource,
      params.titleSlug?.trim() || 'Egaku design'
    );
    const filename = `${slug}.egaku.json`;
    downloadBlob(
      new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }),
      filename
    );
    const assetCount = Object.keys(bundle.assets).length;
    return {
      kind: 'bundle',
      format: 'bundle',
      scale: null,
      widthPx: spec.width,
      heightPx: spec.height,
      filename,
      label: `Exported ${filename}${assetCount ? ` (${assetCount} embedded asset${assetCount === 1 ? '' : 's'})` : ''}`,
      reducedForDeviceLimit: false,
    };
  }

  const { format: imageFormat, scale: requestedScale } = params.request;
  const artboard = params.artboardElement;
  if (!artboard) {
    throw new Error('Artboard element is not ready for export.');
  }

  params.onProgress?.('Waiting for fonts & images...');
  await waitForArtboardReady(artboard);

  const target = computeTargetExportDimensions(params.format, requestedScale);
  // Capture the logical fixed stage (spec.width × spec.height), not the
  // visually scaled preview rect that getBoundingClientRect() reports when an
  // ancestor (studio canvas, gallery card) applies CSS transform: scale().
  const renderScale = target.widthPx / Math.max(1, spec.width);

  const commonOptions = {
    width: spec.width,
    height: spec.height,
    scale: renderScale,
    maximumCanvasSize: Math.max(MAX_SAFE_CANVAS_SIDE, target.widthPx, target.heightPx) + 1024,
    timeout: 30000,
    style: {
      transform: 'none',
      margin: '0',
    },
    fetchFn: fetchUrlAsDataUrl,
    onCloneEachNode: (cloned: Node) => {
      if (cloned instanceof HTMLImageElement) {
        cloned.crossOrigin = 'anonymous';
        cloned.referrerPolicy = 'no-referrer';
      }
      // modern-screenshot inlines the computed pixel height onto every node.
      // Multi-column text boxes rely on auto height to balance columns; a
      // frozen fractional height can push the last line into the next column
      // when the export renders at a different scale than the studio preview.
      if (
        cloned instanceof HTMLElement &&
        cloned.getAttribute('data-text-box') === 'true' &&
        (cloned.style.columnCount || cloned.style.columns)
      ) {
        cloned.style.height = 'auto';
        cloned.style.blockSize = 'auto';
      }
    },
  };

  const limitNote = target.reducedForDeviceLimit
    ? ` (largest safe size; ${requestedScale}× exceeds this device's canvas limit)`
    : '';
  const sizeTag = `${requestedScale}x`;

  if (imageFormat === 'png') {
    params.onProgress?.(`Rendering ${target.widthPx}×${target.heightPx} PNG...`);
    const dataUrl = await domToPng(artboard, commonOptions);
    const filename = `${slug}-${sizeTag}.png`;
    triggerFileDownload(dataUrl, filename);
    return {
      kind: 'image',
      format: 'png',
      scale: requestedScale,
      widthPx: target.widthPx,
      heightPx: target.heightPx,
      filename,
      label: `Exported ${target.widthPx}×${target.heightPx} PNG${limitNote}`,
      reducedForDeviceLimit: target.reducedForDeviceLimit,
    };
  }

  if (imageFormat === 'jpg') {
    params.onProgress?.(`Rendering ${target.widthPx}×${target.heightPx} JPG...`);
    const dataUrl = await domToJpeg(artboard, { ...commonOptions, quality: 0.92 });
    const filename = `${slug}-${sizeTag}.jpg`;
    triggerFileDownload(dataUrl, filename);
    return {
      kind: 'image',
      format: 'jpg',
      scale: requestedScale,
      widthPx: target.widthPx,
      heightPx: target.heightPx,
      filename,
      label: `Exported ${target.widthPx}×${target.heightPx} JPG${limitNote}`,
      reducedForDeviceLimit: target.reducedForDeviceLimit,
    };
  }

  if (imageFormat === 'webp') {
    params.onProgress?.(`Rendering ${target.widthPx}×${target.heightPx} WebP...`);
    const dataUrl = await domToWebp(artboard, { ...commonOptions, quality: 0.92 });
    const filename = `${slug}-${sizeTag}.webp`;
    triggerFileDownload(dataUrl, filename);
    return {
      kind: 'image',
      format: 'webp',
      scale: requestedScale,
      widthPx: target.widthPx,
      heightPx: target.heightPx,
      filename,
      label: `Exported ${target.widthPx}×${target.heightPx} WebP${limitNote}`,
      reducedForDeviceLimit: target.reducedForDeviceLimit,
    };
  }

  // Print PDF at the chosen raster multiplier
  params.onProgress?.(`Generating ${target.widthPx}×${target.heightPx} PDF...`);
  const canvas = await domToCanvas(artboard, commonOptions);
  const imgData = canvas.toDataURL('image/png');
  const orientation = target.widthPx > target.heightPx ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [target.widthPx, target.heightPx],
    hotfixes: ['px_scaling'],
  });
  pdf.addImage(imgData, 'PNG', 0, 0, target.widthPx, target.heightPx, undefined, 'FAST');
  const filename = `${slug}-${sizeTag}-print.pdf`;
  pdf.save(filename);
  return {
    kind: 'image',
    format: 'pdf',
    scale: requestedScale,
    widthPx: target.widthPx,
    heightPx: target.heightPx,
    filename,
    label: `Exported ${target.widthPx}×${target.heightPx} PDF${limitNote}`,
    reducedForDeviceLimit: target.reducedForDeviceLimit,
  };
}
