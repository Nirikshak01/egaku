export interface SavedDesign {
  id: string;
  title: string;
  code: string;
  presetId?: string;
  updatedAt: number;
}

export interface StoredAsset {
  id: string;
  blob: Blob;
  name: string;
  type: string;
  createdAt: number;
}

export interface DesignBundle {
  format: 'egaku-design';
  version: 1;
  title: string;
  code: string;
  assets: Record<string, string>;
  exportedAt: string;
}

const DB_NAME = 'egaku-studio-v2';
const DB_VERSION = 1;
const DESIGNS_STORE = 'designs';
const ASSETS_STORE = 'assets';

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memoryDesigns = new Map<string, SavedDesign>();
const memoryAssets = new Map<string, StoredAsset>();
const assetUrlCache = new Map<string, string>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DESIGNS_STORE)) {
          db.createObjectStore(DESIGNS_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(ASSETS_STORE)) {
          db.createObjectStore(ASSETS_STORE, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export function makeDesignId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `design_${Date.now().toString(36)}_${rand}`;
}

export function makeAssetId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `a${Date.now().toString(36)}${rand}`;
}

// ---------------------------------------------------------------------------
// Designs
// ---------------------------------------------------------------------------

export async function listSavedDesigns(): Promise<SavedDesign[]> {
  const db = await openDb();
  if (!db) {
    return Array.from(memoryDesigns.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }
  try {
    const tx = db.transaction(DESIGNS_STORE, 'readonly');
    const store = tx.objectStore(DESIGNS_STORE);
    const all = await idbRequest(store.getAll() as IDBRequest<SavedDesign[]>);
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function getSavedDesign(id: string): Promise<SavedDesign | null> {
  const db = await openDb();
  if (!db) return memoryDesigns.get(id) ?? null;
  try {
    const tx = db.transaction(DESIGNS_STORE, 'readonly');
    const result = await idbRequest(
      tx.objectStore(DESIGNS_STORE).get(id) as IDBRequest<SavedDesign | undefined>
    );
    return result ?? null;
  } catch {
    return null;
  }
}

export async function saveSavedDesign(design: SavedDesign): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryDesigns.set(design.id, design);
    return;
  }
  try {
    const tx = db.transaction(DESIGNS_STORE, 'readwrite');
    tx.objectStore(DESIGNS_STORE).put(design);
    await txDone(tx);
  } catch {
    memoryDesigns.set(design.id, design);
  }
}

export async function deleteSavedDesign(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryDesigns.delete(id);
    return;
  }
  try {
    const tx = db.transaction(DESIGNS_STORE, 'readwrite');
    tx.objectStore(DESIGNS_STORE).delete(id);
    await txDone(tx);
  } catch {
    memoryDesigns.delete(id);
  }
}

// ---------------------------------------------------------------------------
// Uploaded assets (stored in IndexedDB, referenced as asset:<id> in code)
// ---------------------------------------------------------------------------

export async function saveAssetBlob(
  blob: Blob,
  name = 'upload',
  explicitId?: string
): Promise<{ id: string; ref: string }> {
  const id = explicitId ?? makeAssetId();
  const record: StoredAsset = {
    id,
    blob,
    name,
    type: blob.type || 'image/png',
    createdAt: Date.now(),
  };
  const db = await openDb();
  if (!db) {
    memoryAssets.set(id, record);
  } else {
    try {
      const tx = db.transaction(ASSETS_STORE, 'readwrite');
      tx.objectStore(ASSETS_STORE).put(record);
      await txDone(tx);
    } catch {
      memoryAssets.set(id, record);
    }
  }
  const existingUrl = assetUrlCache.get(id);
  if (existingUrl) {
    URL.revokeObjectURL(existingUrl);
    assetUrlCache.delete(id);
  }
  return { id, ref: `asset:${id}` };
}

export async function getAssetRecord(id: string): Promise<StoredAsset | null> {
  const db = await openDb();
  if (!db) return memoryAssets.get(id) ?? null;
  try {
    const tx = db.transaction(ASSETS_STORE, 'readonly');
    const result = await idbRequest(
      tx.objectStore(ASSETS_STORE).get(id) as IDBRequest<StoredAsset | undefined>
    );
    return result ?? memoryAssets.get(id) ?? null;
  } catch {
    return memoryAssets.get(id) ?? null;
  }
}

/** Resolves an `asset:<id>` reference (or raw id) into a renderable object URL. */
export async function resolveAssetUrl(refOrId: string): Promise<string | null> {
  const id = refOrId.startsWith('asset:') ? refOrId.slice('asset:'.length) : refOrId;
  if (!id) return null;
  const cached = assetUrlCache.get(id);
  if (cached) return cached;
  const record = await getAssetRecord(id);
  if (!record) return null;
  const url = URL.createObjectURL(record.blob);
  assetUrlCache.set(id, url);
  return url;
}

export function clearAssetUrlCache(): void {
  for (const url of assetUrlCache.values()) URL.revokeObjectURL(url);
  assetUrlCache.clear();
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read asset blob.'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read asset blob.'));
    reader.readAsDataURL(blob);
  });
}

export async function getAssetDataUrl(id: string): Promise<string | null> {
  const record = await getAssetRecord(id);
  if (!record) return null;
  try {
    return await blobToDataUrl(record.blob);
  } catch {
    return null;
  }
}

export async function saveAssetDataUrl(
  dataUrl: string,
  name = 'bundle-asset',
  explicitId?: string
): Promise<{ id: string; ref: string } | null> {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) return null;
  const mime = match[1] || 'image/png';
  const isBase64 = Boolean(match[2]);
  try {
    let blob: Blob;
    if (isBase64) {
      const binary = atob(match[3]);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      blob = new Blob([bytes], { type: mime });
    } else {
      blob = new Blob([decodeURIComponent(match[3])], { type: mime });
    }
    return await saveAssetBlob(blob, name, explicitId);
  } catch {
    return null;
  }
}

export function extractAssetIdsFromCode(code: string): string[] {
  const ids = new Set<string>();
  const re = /asset:([A-Za-z0-9_-]+)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(code)) !== null) {
    if (match[1]) ids.add(match[1]);
  }
  return Array.from(ids);
}

// ---------------------------------------------------------------------------
// Portable .egaku.json design bundles (embed uploaded assets)
// ---------------------------------------------------------------------------

export async function buildDesignBundle(code: string, title: string): Promise<DesignBundle> {
  const ids = extractAssetIdsFromCode(code);
  const assets: Record<string, string> = {};
  for (const id of ids) {
    const dataUrl = await getAssetDataUrl(id);
    if (dataUrl) assets[id] = dataUrl;
  }
  return {
    format: 'egaku-design',
    version: 1,
    title,
    code,
    assets,
    exportedAt: new Date().toISOString(),
  };
}

export async function importDesignBundle(
  rawJson: string
): Promise<{ title: string; code: string; restoredAssets: number; missingAssets: string[] }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Not a valid .egaku.json file (invalid JSON).');
  }
  const bundle = parsed as Partial<DesignBundle>;
  if (!bundle || typeof bundle.code !== 'string' || bundle.format !== 'egaku-design') {
    throw new Error('Not an Egaku design bundle (.egaku.json).');
  }
  const assets = bundle.assets && typeof bundle.assets === 'object' ? bundle.assets : {};
  let restoredAssets = 0;
  for (const [id, dataUrl] of Object.entries(assets)) {
    if (typeof dataUrl !== 'string') continue;
    const saved = await saveAssetDataUrl(dataUrl, `${id}.image`, id);
    if (saved) restoredAssets++;
  }
  const referenced = extractAssetIdsFromCode(bundle.code);
  const missingAssets: string[] = [];
  for (const id of referenced) {
    if (!assets[id]) missingAssets.push(id);
  }
  return {
    title: typeof bundle.title === 'string' && bundle.title.trim() ? bundle.title : 'Imported design',
    code: bundle.code,
    restoredAssets,
    missingAssets,
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
