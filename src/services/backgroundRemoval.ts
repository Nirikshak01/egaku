import { buildClientImageRelayUrl } from './exporter';
import { resolveAssetUrl, saveAssetBlob } from './storage';

/**
 * License-compatible in-browser background removal model.
 * Xenova/modnet is Apache-2.0 licensed and exported to ONNX for Transformers.js.
 */
export const BACKGROUND_REMOVAL_MODEL = 'Xenova/modnet';
export const BACKGROUND_REMOVAL_MODEL_LICENSE = 'Apache-2.0';
export const BACKGROUND_REMOVAL_DTYPE = 'q8';

/**
 * Transformers.js loads the ONNX Runtime WebAssembly binary from jsDelivr.
 * Cloudflare Pages caps individual files at 25 MiB, while the asyncify WASM is
 * ~26 MiB, so the build omits the local copy (see vite.config.ts) and runtime
 * is pinned to this CDN path.
 */
export const ONNX_RUNTIME_WEB_VERSION = '1.31.0-dev.20260911-2a43ec07e';
export const ONNX_RUNTIME_CDN_BASE = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ONNX_RUNTIME_WEB_VERSION}/dist`;

export function getOnnxWasmPaths(): { mjs: string; wasm: string } {
  return {
    mjs: `${ONNX_RUNTIME_CDN_BASE}/ort-wasm-simd-threaded.asyncify.mjs`,
    wasm: `${ONNX_RUNTIME_CDN_BASE}/ort-wasm-simd-threaded.asyncify.wasm`,
  };
}

export type BackgroundRemovalProgressHandler = (message: string) => void;

interface TransformersModule {
  pipeline: (
    task: 'background-removal',
    model: string,
    options?: {
      dtype?: string;
      progress_callback?: (event: {
        status?: string;
        file?: string;
        progress?: number;
        loaded?: number;
        total?: number;
      }) => void;
    }
  ) => Promise<
    (input: unknown) => Promise<
      { toBlob: (type?: string, quality?: number) => Promise<Blob> } | Array<{ toBlob: (type?: string, quality?: number) => Promise<Blob> }>
    >
  >;
  RawImage: {
    fromBlob: (blob: Blob) => Promise<unknown>;
  };
  env?: {
    backends?: {
      onnx?: {
        wasm?: {
          wasmPaths?: string | { mjs?: string; wasm?: string };
        };
      };
    };
  };
}

type Segmenter = (
  input: unknown
) => Promise<
  { toBlob: (type?: string, quality?: number) => Promise<Blob> } | Array<{ toBlob: (type?: string, quality?: number) => Promise<Blob> }>
>;

interface PipelineCache {
  promise: Promise<{ segmenter: Segmenter; RawImage: TransformersModule['RawImage'] }> | null;
  progressHandlers: Set<BackgroundRemovalProgressHandler>;
}

const pipelineCache: PipelineCache = {
  promise: null,
  progressHandlers: new Set(),
};

function formatProgressEvent(event: {
  status?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}): string | null {
  if (!event?.status) return null;
  if (event.status === 'progress') {
    const pct = typeof event.progress === 'number' ? `${Math.round(event.progress)}%` : null;
    const file = event.file ? event.file.split('/').pop() : null;
    if (pct && file) return `downloading ${file} (${pct})`;
    if (pct) return `downloading model (${pct})`;
    return 'downloading model…';
  }
  if (event.status === 'download' || event.status === 'initiate') {
    return event.file ? `preparing ${event.file.split('/').pop()}` : 'preparing model…';
  }
  if (event.status === 'ready') return 'model ready';
  return null;
}

export function isBackgroundRemovalSupported(): boolean {
  return typeof window !== 'undefined' && typeof WebAssembly === 'object';
}

async function loadSegmenter(
  onProgress?: BackgroundRemovalProgressHandler
): Promise<{ segmenter: Segmenter; RawImage: TransformersModule['RawImage'] }> {
  if (!isBackgroundRemovalSupported()) {
    throw new Error('In-browser background removal requires WebAssembly support.');
  }
  if (onProgress) pipelineCache.progressHandlers.add(onProgress);
  if (pipelineCache.promise) return pipelineCache.promise;

  pipelineCache.promise = (async () => {
    const transformers = (await import('@huggingface/transformers')) as unknown as TransformersModule;
    const onnxWasm = transformers.env?.backends?.onnx?.wasm;
    if (onnxWasm) {
      onnxWasm.wasmPaths = getOnnxWasmPaths();
    }
    let lastReported = 0;
    const segmenter = await transformers.pipeline('background-removal', BACKGROUND_REMOVAL_MODEL, {
      dtype: BACKGROUND_REMOVAL_DTYPE,
      progress_callback: (event) => {
        const now = Date.now();
        if (now - lastReported < 200 && event.status === 'progress') return;
        lastReported = now;
        const message = formatProgressEvent(event);
        if (!message) return;
        for (const handler of pipelineCache.progressHandlers) {
          try {
            handler(message);
          } catch {
            // Ignore UI progress handler errors
          }
        }
      },
    });
    return { segmenter: segmenter as unknown as Segmenter, RawImage: transformers.RawImage };
  })();

  try {
    return await pipelineCache.promise;
  } catch (err) {
    pipelineCache.promise = null;
    throw err;
  } finally {
    if (onProgress) pipelineCache.progressHandlers.delete(onProgress);
  }
}

export function resetBackgroundRemovalPipelineForTests(): void {
  pipelineCache.promise = null;
  pipelineCache.progressHandlers.clear();
}

/**
 * Fetches the source image as a Blob entirely in the browser.
 * Remote https images are fetched directly from the user's IP (Wallhaven,
 * Unsplash and Wikimedia send CORS headers); hosts that block CORS fall back
 * to a client-side image relay request from the browser.
 */
export async function fetchImageBlobForCutout(src: string): Promise<Blob> {
  const raw = src.trim();
  if (!raw) throw new Error('This frame has no image source to process.');
  if (raw.startsWith('query:')) {
    throw new Error('Resolve the query image first (replace the image), then remove its background.');
  }

  const candidates: string[] = [];
  if (raw.startsWith('asset:')) {
    const objectUrl = await resolveAssetUrl(raw);
    if (!objectUrl) throw new Error('Stored image asset was not found in this browser.');
    candidates.push(objectUrl);
  } else if (raw.startsWith('/') || raw.startsWith('blob:')) {
    candidates.push(raw);
  } else {
    if (!/^https:\/\//i.test(raw)) {
      throw new Error('Only https:// image URLs can be processed for background removal.');
    }
    candidates.push(raw);
    const relayUrl = buildClientImageRelayUrl(raw);
    if (relayUrl) candidates.push(relayUrl);
  }

  let lastError: Error | null = null;
  for (let idx = 0; idx < candidates.length; idx++) {
    const target = candidates[idx];
    try {
      const res = await fetch(target, idx === 0 && /^https:\/\//i.test(target) ? { mode: 'cors' } : undefined);
      if (!res.ok) {
        lastError = new Error(`Could not load source image (HTTP ${res.status}).`);
        continue;
      }
      const contentType = res.headers.get('content-type') || '';
      if (contentType && !contentType.toLowerCase().startsWith('image/')) {
        lastError = new Error('Source URL is not an image.');
        continue;
      }
      return await res.blob();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Could not load source image.');
    }
  }
  throw lastError ?? new Error('Could not load source image.');
}

export interface CutoutResult {
  ref: string;
  assetId: string;
  blob: Blob;
  originalSrc: string;
}

/**
 * Runs real in-browser background removal with Transformers.js (Xenova/modnet)
 * and stores the transparent PNG as a local browser asset.
 */
export async function removeBackgroundAndStore(
  src: string,
  options?: {
    signal?: AbortSignal;
    onProgress?: BackgroundRemovalProgressHandler;
  }
): Promise<CutoutResult> {
  if (options?.signal?.aborted) {
    throw new DOMException('Background removal cancelled.', 'AbortError');
  }
  options?.onProgress?.('loading source image…');
  const sourceBlob = await fetchImageBlobForCutout(src);
  if (options?.signal?.aborted) {
    throw new DOMException('Background removal cancelled.', 'AbortError');
  }

  const { segmenter, RawImage } = await loadSegmenter(options?.onProgress);
  if (options?.signal?.aborted) {
    throw new DOMException('Background removal cancelled.', 'AbortError');
  }

  options?.onProgress?.('isolating subject…');
  const inputImage = await RawImage.fromBlob(sourceBlob);
  const output = await segmenter(inputImage);
  if (options?.signal?.aborted) {
    throw new DOMException('Background removal cancelled.', 'AbortError');
  }
  const result = Array.isArray(output) ? output[0] : output;
  if (!result || typeof result.toBlob !== 'function') {
    throw new Error('Background removal model returned no image.');
  }
  const transparentBlob = await result.toBlob('image/png', 1);
  if (!transparentBlob || transparentBlob.size === 0) {
    throw new Error('Background removal produced an empty image.');
  }
  const saved = await saveAssetBlob(transparentBlob, 'cutout.png');
  return {
    ref: saved.ref,
    assetId: saved.id,
    blob: transparentBlob,
    originalSrc: src,
  };
}
