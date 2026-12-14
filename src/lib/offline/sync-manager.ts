import {
  actualizarAlumnoAction,
  actualizarGrupoAction,
  actualizarPerfilProfesorAction,
  actualizarProductoAction,
  actualizarSalonAction,
  anularPuntuacionAction,
  borrarPuntuacionAction,
  cambiarEstadoPedidoAction,
  crearAlumnoAction,
  crearGrupoAction,
  crearProductoAction,
  crearPuntuacionAction,
  editarPuntuacionAction,
  eliminarAlumnoAction,
  eliminarGrupoAction,
  eliminarPedidoAction,
  eliminarProductoAction,
  reactivarPuntuacionAction,
} from "@/lib/actions/admin-actions";
import { crearPedidoPublicoAction } from "@/lib/actions/pedido-public-actions";
import { obtenerSnapshotAction } from "@/lib/actions/snapshot-actions";
import { isDemoMode } from "@/lib/mode";
import {
  countQueuedMutations,
  getSyncMetadata,
  listQueuedMutations,
  type OfflineMutationPayload,
  removeQueuedMutation,
  saveOfflineSnapshot,
  type SyncMetadata,
  updateSyncMetadata,
} from "@/lib/offline/indexed-db";
import {
  getGitPublishStatusAction,
  type PublishResult,
  publishChanges,
} from "@/lib/publish";
import type { DemoState } from "@/lib/types";

export const AULA_DATA_UPDATED_EVENT = "aula:data-updated";
export const AULA_SYNC_UPDATED_EVENT = "aula:sync-updated";

export interface SyncExecutorOverrides {
  isOnline?: () => boolean;
  replayMutation?: (
    op: OfflineMutationPayload,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  fetchSnapshot?: () => Promise<DemoState>;
  runPublish?: () => Promise<PublishResult>;
}

export interface RequestPublishResponse {
  ok: boolean;
  queued: boolean;
  publishedAt?: string;
  message?: string;
  error?: string;
}

export interface SyncUiSnapshot {
  online: boolean;
  syncing: boolean;
  publishing: boolean;
  pendingMutationsCount: number;
  hasPendingGitChanges: boolean;
  meta: SyncMetadata;
}

let activeSyncPromise: Promise<void> | null = null;
let syncingFlag = false;
let publishingFlag = false;
let gitDirtyFlag = false;

export function dispatchAulaEvents(options?: {
  dataUpdated?: boolean;
  syncUpdated?: boolean;
}): void {
  if (typeof window === "undefined") return;
  if (options?.dataUpdated) {
    window.dispatchEvent(new Event(AULA_DATA_UPDATED_EVENT));
  }
  if (options?.syncUpdated !== false) {
    window.dispatchEvent(new Event(AULA_SYNC_UPDATED_EVENT));
  }
}

export function isBrowserOnline(override?: () => boolean): boolean {
  if (override) return override();
  if (typeof navigator !== "undefined" && typeof navigator.onLine === "boolean") {
    return navigator.onLine;
  }
  return true;
}

export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  if (!(error instanceof Error)) {
    return false;
  }
  const msg = error.message.toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed") ||
    msg.includes("load failed") ||
    msg.includes("fetch failed") ||
    msg.includes("internet") ||
    msg.includes("offline")
  );
}

export async function markLocalMutationRecorded(): Promise<void> {
  await updateSyncMetadata({
    uncommittedChanges: true,
    lastError: null,
  });
  dispatchAulaEvents({ dataUpdated: true, syncUpdated: true });
}

export async function executeServerMutation(
  op: OfflineMutationPayload,
): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  switch (op.type) {
    case "createPedido":
      return crearPedidoPublicoAction(op.input);
    case "updateSalon":
      return actualizarSalonAction(op.id, op.input);
    case "createGrupo":
      return crearGrupoAction(op.input);
    case "updateGrupo":
      return actualizarGrupoAction(op.id, op.input);
    case "deleteGrupo":
      return eliminarGrupoAction(op.id);
    case "createAlumno":
      return crearAlumnoAction(op.input);
    case "updateAlumno":
      return actualizarAlumnoAction(op.id, op.input);
    case "deleteAlumno":
      return eliminarAlumnoAction(op.id);
    case "createPuntuacion":
      return crearPuntuacionAction(op.input);
    case "updatePuntuacion":
      return editarPuntuacionAction(op.id, op.input);
    case "anularPuntuacion":
      return anularPuntuacionAction(op.id, op.motivo);
    case "reactivarPuntuacion":
      return reactivarPuntuacionAction(op.id);
    case "deletePuntuacion":
      return borrarPuntuacionAction(op.id);
    case "createProducto":
      return crearProductoAction(op.input);
    case "updateProducto":
      return actualizarProductoAction(op.id, op.input);
    case "deleteProducto":
      return eliminarProductoAction(op.id);
    case "updatePedidoEstado":
      return cambiarEstadoPedidoAction(op.id, op.estado);
    case "deletePedido":
      return eliminarPedidoAction(op.id);
    case "updatePerfilProfesor":
      return actualizarPerfilProfesorAction(op.input);
  }
}

async function registerBackgroundSyncIfSupported(): Promise<void> {
  if (
    typeof navigator === "undefined" ||
    !("serviceWorker" in navigator)
  ) {
    return;
  }
  try {
    const registration = await navigator.serviceWorker.ready;
    const syncManager = (
      registration as ServiceWorkerRegistration & {
        sync?: { register: (tag: string) => Promise<void> };
      }
    ).sync;
    if (syncManager) {
      await syncManager.register("aula-sync-queue");
    }
  } catch {
    // Background Sync no disponible en este navegador; el evento 'online' actúa como respaldo
  }
}

async function flushQueuedMutationsOnly(
  overrides?: SyncExecutorOverrides,
): Promise<{
  completedAll: boolean;
  replayedCount: number;
}> {
  if (!isBrowserOnline(overrides?.isOnline)) {
    return { completedAll: false, replayedCount: 0 };
  }

  const queued = await listQueuedMutations();
  if (queued.length === 0) {
    return { completedAll: true, replayedCount: 0 };
  }

  if (isDemoMode() && !overrides?.replayMutation) {
    for (const item of queued) {
      await removeQueuedMutation(item.queueId);
    }
    return { completedAll: true, replayedCount: queued.length };
  }

  const replay =
    overrides?.replayMutation ??
    (async (op: OfflineMutationPayload) => {
      const res = await executeServerMutation(op);
      return res.ok ? { ok: true as const } : { ok: false as const, error: res.error };
    });

  let replayedCount = 0;

  for (const item of queued) {
    if (!isBrowserOnline(overrides?.isOnline)) {
      return { completedAll: false, replayedCount };
    }

    try {
      const res = await replay(item.op);
      if (res.ok) {
        await removeQueuedMutation(item.queueId);
        replayedCount += 1;
      } else {
        // Error de validación o sesión: registramos aviso y retiramos para no bloquear la cola indefinidamente
        await removeQueuedMutation(item.queueId);
        await updateSyncMetadata({
          lastError: res.error,
        });
      }
    } catch (error) {
      if (isNetworkError(error)) {
        return { completedAll: false, replayedCount };
      }
      await removeQueuedMutation(item.queueId);
      await updateSyncMetadata({
        lastError:
          error instanceof Error
            ? error.message
            : "Error al sincronizar un cambio pendiente.",
      });
    }
  }

  if (replayedCount > 0 && (!isDemoMode() || overrides?.fetchSnapshot)) {
    try {
      const fetchSnap = overrides?.fetchSnapshot ?? obtenerSnapshotAction;
      const freshSnapshot = await fetchSnap();
      await saveOfflineSnapshot(freshSnapshot);
      await updateSyncMetadata({
        lastSyncedAt: new Date().toISOString(),
        uncommittedChanges: true,
      });
      dispatchAulaEvents({ dataUpdated: true, syncUpdated: true });
    } catch {
      // Si falla la recarga del snapshot, conservamos la copia local
    }
  }

  return { completedAll: true, replayedCount };
}

/**
 * Sincroniza todos los cambios pendientes en IndexedDB al recuperar internet,
 * y si había una publicación en cola (`publishQueued`), ejecuta `publishChanges()`.
 */
export async function flushOfflineQueue(
  overrides?: SyncExecutorOverrides,
): Promise<void> {
  if (!isBrowserOnline(overrides?.isOnline)) {
    return;
  }

  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = (async () => {
    syncingFlag = true;
    dispatchAulaEvents({ syncUpdated: true });

    try {
      const { completedAll } = await flushQueuedMutationsOnly(overrides);
      if (!completedAll) {
        return;
      }

      const meta = await getSyncMetadata();
      if (meta.publishQueued && isBrowserOnline(overrides?.isOnline)) {
        publishingFlag = true;
        dispatchAulaEvents({ syncUpdated: true });

        try {
          const runPub = overrides?.runPublish ?? publishChanges;
          const res = await runPub();
          if (res.ok) {
            gitDirtyFlag = false;
            await updateSyncMetadata({
              publishQueued: false,
              publishQueuedAt: null,
              uncommittedChanges: false,
              lastPublishedAt: res.publishedAt ?? new Date().toISOString(),
              lastError: null,
            });
          } else {
            await updateSyncMetadata({
              publishQueued: false,
              publishQueuedAt: null,
              lastError: res.error ?? "No se pudo completar la publicación en cola.",
            });
          }
        } catch (error) {
          if (!isNetworkError(error)) {
            await updateSyncMetadata({
              publishQueued: false,
              publishQueuedAt: null,
              lastError:
                error instanceof Error
                  ? error.message
                  : "Error inesperado al publicar cambios en cola.",
            });
          }
        } finally {
          publishingFlag = false;
        }
      }
    } finally {
      syncingFlag = false;
      activeSyncPromise = null;
      dispatchAulaEvents({ syncUpdated: true });
    }
  })();

  return activeSyncPromise;
}

/**
 * Acción invocada por el botón «Publicar cambios» en `/admin`.
 * - Sin conexión: guarda la publicación en la cola de IndexedDB para publicarla al reconectar.
 * - Con conexión: sincroniza primero la cola pendiente y ejecuta `publishChanges()`.
 */
export async function requestPublishChanges(
  overrides?: SyncExecutorOverrides,
): Promise<RequestPublishResponse> {
  if (!isBrowserOnline(overrides?.isOnline)) {
    const queuedAt = new Date().toISOString();
    await updateSyncMetadata({
      publishQueued: true,
      publishQueuedAt: queuedAt,
      uncommittedChanges: true,
      lastError: null,
    });
    await registerBackgroundSyncIfSupported();
    dispatchAulaEvents({ syncUpdated: true });
    return {
      ok: true,
      queued: true,
      message:
        "Sin conexión: la publicación se guardó en la cola y se enviará automáticamente al recuperar internet.",
    };
  }

  publishingFlag = true;
  dispatchAulaEvents({ syncUpdated: true });

  try {
    const { completedAll } = await flushQueuedMutationsOnly(overrides);
    if (!completedAll) {
      await updateSyncMetadata({
        publishQueued: true,
        publishQueuedAt: new Date().toISOString(),
        uncommittedChanges: true,
        lastError: null,
      });
      await registerBackgroundSyncIfSupported();
      return {
        ok: true,
        queued: true,
        message:
          "Conexión inestable: los cambios quedaron en cola para publicarse al reconectar.",
      };
    }

    const runPub = overrides?.runPublish ?? publishChanges;
    const res = await runPub();

    if (res.ok) {
      const publishedAt = res.publishedAt ?? new Date().toISOString();
      gitDirtyFlag = false;
      await updateSyncMetadata({
        uncommittedChanges: false,
        publishQueued: false,
        publishQueuedAt: null,
        lastPublishedAt: publishedAt,
        lastError: null,
      });
      return {
        ok: true,
        queued: false,
        publishedAt,
        message: res.message ?? "Cambios publicados correctamente.",
      };
    }

    await updateSyncMetadata({
      lastError: res.error ?? "No se pudieron publicar los cambios.",
    });
    return {
      ok: false,
      queued: false,
      error: res.error ?? "No se pudieron publicar los cambios.",
    };
  } catch (error) {
    if (isNetworkError(error)) {
      await updateSyncMetadata({
        publishQueued: true,
        publishQueuedAt: new Date().toISOString(),
        uncommittedChanges: true,
        lastError: null,
      });
      await registerBackgroundSyncIfSupported();
      return {
        ok: true,
        queued: true,
        message:
          "Se perdió la conexión: la publicación quedó guardada en cola para reintentarse al volver a internet.",
      };
    }

    const message =
      error instanceof Error
        ? error.message
        : "Error inesperado al publicar los cambios.";
    await updateSyncMetadata({ lastError: message });
    return {
      ok: false,
      queued: false,
      error: message,
    };
  } finally {
    publishingFlag = false;
    dispatchAulaEvents({ syncUpdated: true });
  }
}

export async function refreshGitDirtyStatus(): Promise<boolean> {
  if (isDemoMode() || !isBrowserOnline()) {
    return gitDirtyFlag;
  }
  try {
    const status = await getGitPublishStatusAction();
    if (status.ok) {
      gitDirtyFlag = status.hasPendingGitChanges;
      dispatchAulaEvents({ syncUpdated: true });
    }
  } catch {
    // Ignorar fallos de red al consultar estado
  }
  return gitDirtyFlag;
}

export async function getSyncUiSnapshot(): Promise<SyncUiSnapshot> {
  const [meta, pendingMutationsCount] = await Promise.all([
    getSyncMetadata(),
    countQueuedMutations(),
  ]);
  return {
    online: isBrowserOnline(),
    syncing: syncingFlag,
    publishing: publishingFlag,
    pendingMutationsCount,
    hasPendingGitChanges: gitDirtyFlag,
    meta,
  };
}
