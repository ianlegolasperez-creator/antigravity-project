import type {
  CreateAlumnoInput,
  CreateGrupoInput,
  CreatePedidoInput,
  CreateProductoInput,
  CreatePuntuacionInput,
  DemoState,
  PedidoEstado,
  UpdateAlumnoInput,
  UpdateGrupoInput,
  UpdatePerfilInput,
  UpdateProductoInput,
  UpdatePuntuacionInput,
  UpdateSalonInput,
} from "@/lib/types";

export const OFFLINE_DB_NAME = "aula_offline_db";
export const OFFLINE_DB_VERSION = 1;
const STORE_KV = "kv";
const STORE_MUTATIONS = "mutation_queue";

const KEY_SNAPSHOT = "snapshot";
const KEY_SYNC_META = "sync_meta";

export type OfflineMutationPayload =
  | { type: "createPedido"; input: CreatePedidoInput }
  | { type: "updateSalon"; id: string; input: UpdateSalonInput }
  | { type: "createGrupo"; input: CreateGrupoInput }
  | { type: "updateGrupo"; id: string; input: UpdateGrupoInput }
  | { type: "deleteGrupo"; id: string }
  | { type: "createAlumno"; input: CreateAlumnoInput }
  | { type: "updateAlumno"; id: string; input: UpdateAlumnoInput }
  | { type: "deleteAlumno"; id: string }
  | { type: "createPuntuacion"; input: CreatePuntuacionInput }
  | {
      type: "updatePuntuacion";
      id: string;
      input: UpdatePuntuacionInput;
    }
  | { type: "anularPuntuacion"; id: string; motivo: string }
  | { type: "reactivarPuntuacion"; id: string }
  | { type: "deletePuntuacion"; id: string }
  | { type: "createProducto"; input: CreateProductoInput }
  | { type: "updateProducto"; id: string; input: UpdateProductoInput }
  | { type: "deleteProducto"; id: string }
  | { type: "updatePedidoEstado"; id: string; estado: PedidoEstado }
  | { type: "deletePedido"; id: string }
  | { type: "updatePerfilProfesor"; input: UpdatePerfilInput };

export interface QueuedMutation {
  queueId: number;
  createdAt: string;
  op: OfflineMutationPayload;
}

export interface SyncMetadata {
  uncommittedChanges: boolean;
  publishQueued: boolean;
  publishQueuedAt: string | null;
  lastPublishedAt: string | null;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export const DEFAULT_SYNC_METADATA: SyncMetadata = {
  uncommittedChanges: false,
  publishQueued: false,
  publishQueuedAt: null,
  lastPublishedAt: null,
  lastSyncedAt: null,
  lastError: null,
};

// Respaldo en memoria para entornos sin IndexedDB (SSR, Vitest o modo privado restringido)
interface MemoryFallbackStore {
  kv: Map<string, unknown>;
  mutations: QueuedMutation[];
  nextId: number;
}

declare global {
  var __aulaOfflineMemoryFallback: MemoryFallbackStore | undefined;
}

function getMemoryFallback(): MemoryFallbackStore {
  if (!globalThis.__aulaOfflineMemoryFallback) {
    globalThis.__aulaOfflineMemoryFallback = {
      kv: new Map<string, unknown>(),
      mutations: [],
      nextId: 1,
    };
  }
  return globalThis.__aulaOfflineMemoryFallback;
}

function hasIndexedDbSupport(): boolean {
  return (
    typeof indexedDB !== "undefined" && typeof indexedDB.open === "function"
  );
}

let cachedDbPromise: Promise<IDBDatabase> | null = null;

function openOfflineDb(): Promise<IDBDatabase> {
  if (cachedDbPromise) {
    return cachedDbPromise;
  }

  cachedDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const request = indexedDB.open(OFFLINE_DB_NAME, OFFLINE_DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
        if (!db.objectStoreNames.contains(STORE_MUTATIONS)) {
          db.createObjectStore(STORE_MUTATIONS, {
            keyPath: "queueId",
            autoIncrement: true,
          });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          cachedDbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        cachedDbPromise = null;
        reject(
          request.error ??
            new Error("No se pudo abrir la base de datos local IndexedDB."),
        );
      };
    } catch (error) {
      cachedDbPromise = null;
      reject(error);
    }
  });

  return cachedDbPromise;
}

function runIdbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Error en operación de IndexedDB."));
  });
}

async function kvGet<T>(key: string): Promise<T | undefined> {
  if (!hasIndexedDbSupport()) {
    const val = getMemoryFallback().kv.get(key) as T | undefined;
    return val !== undefined ? structuredClone(val) : undefined;
  }

  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_KV, "readonly");
    const store = tx.objectStore(STORE_KV);
    const result = await runIdbRequest<T | undefined>(store.get(key));
    return result;
  } catch {
    const val = getMemoryFallback().kv.get(key) as T | undefined;
    return val !== undefined ? structuredClone(val) : undefined;
  }
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  const cloned = structuredClone(value);
  getMemoryFallback().kv.set(key, cloned);

  if (!hasIndexedDbSupport()) {
    return;
  }

  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_KV, "readwrite");
    const store = tx.objectStore(STORE_KV);
    await runIdbRequest(store.put(cloned, key));
  } catch {
    // Se conserva en el respaldo en memoria
  }
}

export async function getOfflineSnapshot(): Promise<DemoState | null> {
  const stored = await kvGet<DemoState>(KEY_SNAPSHOT);
  return stored ?? null;
}

export async function saveOfflineSnapshot(state: DemoState): Promise<void> {
  await kvSet(KEY_SNAPSHOT, state);
}

export async function getSyncMetadata(): Promise<SyncMetadata> {
  const stored = await kvGet<Partial<SyncMetadata>>(KEY_SYNC_META);
  if (!stored || typeof stored !== "object") {
    return { ...DEFAULT_SYNC_METADATA };
  }
  return {
    uncommittedChanges: Boolean(stored.uncommittedChanges),
    publishQueued: Boolean(stored.publishQueued),
    publishQueuedAt: stored.publishQueuedAt ?? null,
    lastPublishedAt: stored.lastPublishedAt ?? null,
    lastSyncedAt: stored.lastSyncedAt ?? null,
    lastError: stored.lastError ?? null,
  };
}

export async function updateSyncMetadata(
  patch: Partial<SyncMetadata>,
): Promise<SyncMetadata> {
  const current = await getSyncMetadata();
  const next: SyncMetadata = {
    ...current,
    ...patch,
  };
  await kvSet(KEY_SYNC_META, next);
  return next;
}

export async function enqueueOfflineMutation(
  op: OfflineMutationPayload,
): Promise<number> {
  const createdAt = new Date().toISOString();

  if (!hasIndexedDbSupport()) {
    const mem = getMemoryFallback();
    const queueId = mem.nextId++;
    mem.mutations.push({
      queueId,
      createdAt,
      op: structuredClone(op),
    });
    return queueId;
  }

  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_MUTATIONS, "readwrite");
    const store = tx.objectStore(STORE_MUTATIONS);
    const key = await runIdbRequest(
      store.add({
        createdAt,
        op: structuredClone(op),
      }),
    );
    return Number(key);
  } catch {
    const mem = getMemoryFallback();
    const queueId = mem.nextId++;
    mem.mutations.push({
      queueId,
      createdAt,
      op: structuredClone(op),
    });
    return queueId;
  }
}

export async function listQueuedMutations(): Promise<QueuedMutation[]> {
  if (!hasIndexedDbSupport()) {
    return structuredClone(getMemoryFallback().mutations);
  }

  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_MUTATIONS, "readonly");
    const store = tx.objectStore(STORE_MUTATIONS);
    const items = await runIdbRequest<QueuedMutation[]>(store.getAll());
    return [...items].sort((a, b) => a.queueId - b.queueId);
  } catch {
    return structuredClone(getMemoryFallback().mutations);
  }
}

export async function countQueuedMutations(): Promise<number> {
  const list = await listQueuedMutations();
  return list.length;
}

export async function removeQueuedMutation(queueId: number): Promise<void> {
  const mem = getMemoryFallback();
  mem.mutations = mem.mutations.filter((item) => item.queueId !== queueId);

  if (!hasIndexedDbSupport()) {
    return;
  }

  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_MUTATIONS, "readwrite");
    const store = tx.objectStore(STORE_MUTATIONS);
    await runIdbRequest(store.delete(queueId));
  } catch {
    // Ya eliminado del respaldo en memoria
  }
}

export async function resetOfflineStorage(): Promise<void> {
  const mem = getMemoryFallback();
  mem.kv.clear();
  mem.mutations = [];
  mem.nextId = 1;

  if (!hasIndexedDbSupport()) {
    return;
  }

  try {
    const db = await openOfflineDb();
    const tx = db.transaction([STORE_KV, STORE_MUTATIONS], "readwrite");
    await Promise.all([
      runIdbRequest(tx.objectStore(STORE_KV).clear()),
      runIdbRequest(tx.objectStore(STORE_MUTATIONS).clear()),
    ]);
  } catch {
    // Ignorar errores de limpieza
  }
}
