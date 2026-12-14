"use client";

import { useEffect, useState } from "react";
import { AlertIcon, CheckIcon, UploadCloudIcon } from "@/components/icons";
import { DEFAULT_SYNC_METADATA } from "@/lib/offline/indexed-db";
import {
  AULA_SYNC_UPDATED_EVENT,
  getSyncUiSnapshot,
  refreshGitDirtyStatus,
  requestPublishChanges,
  type SyncUiSnapshot,
} from "@/lib/offline/sync-manager";

function formatTiempoRelativoPublicacion(
  isoDate: string,
  nowMs: number,
): string {
  const diffMs = Math.max(0, nowMs - Date.parse(isoDate));
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 45) {
    return "Publicado hace unos segundos";
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `Publicado hace ${diffMin} min`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `Publicado hace ${diffHours} h`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `Publicado hace ${diffDays} d`;
}

export function PublishChangesButton() {
  const [snapshot, setSnapshot] = useState<SyncUiSnapshot>({
    online: true,
    syncing: false,
    publishing: false,
    pendingMutationsCount: 0,
    hasPendingGitChanges: false,
    meta: DEFAULT_SYNC_METADATA,
  });
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [aviso, setAviso] = useState<{
    tipo: "info" | "error";
    texto: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    const cargar = async () => {
      const next = await getSyncUiSnapshot();
      if (active) {
        setSnapshot(next);
        setNowMs(Date.now());
      }
    };

    void cargar();
    void refreshGitDirtyStatus();

    const onSyncChange = () => {
      void cargar();
    };

    const interval = window.setInterval(() => {
      if (active) {
        setNowMs(Date.now());
      }
    }, 15_000);

    window.addEventListener(AULA_SYNC_UPDATED_EVENT, onSyncChange);
    window.addEventListener("online", onSyncChange);
    window.addEventListener("offline", onSyncChange);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener(AULA_SYNC_UPDATED_EVENT, onSyncChange);
      window.removeEventListener("online", onSyncChange);
      window.removeEventListener("offline", onSyncChange);
    };
  }, []);

  const enProceso = snapshot.publishing || snapshot.syncing;
  const hayCambiosPendientes =
    snapshot.meta.publishQueued ||
    snapshot.pendingMutationsCount > 0 ||
    snapshot.meta.uncommittedChanges ||
    snapshot.hasPendingGitChanges;

  let estadoTexto = "Sincronizado";
  let estadoClase = "border-success/30 bg-success/10 text-success";
  let puntoClase = "bg-success";

  if (enProceso) {
    estadoTexto = "Publicando…";
    estadoClase = "border-primary/30 bg-primary/10 text-primary";
    puntoClase = "bg-primary";
  } else if (hayCambiosPendientes) {
    if (snapshot.meta.publishQueued) {
      estadoTexto = "Cambios pendientes (en cola)";
    } else if (snapshot.pendingMutationsCount > 0) {
      estadoTexto = `Cambios pendientes (${snapshot.pendingMutationsCount})`;
    } else {
      estadoTexto = "Cambios pendientes";
    }
    estadoClase = "border-warning/30 bg-warning/15 text-warning";
    puntoClase = "bg-warning";
  } else if (snapshot.meta.lastPublishedAt) {
    estadoTexto = formatTiempoRelativoPublicacion(
      snapshot.meta.lastPublishedAt,
      nowMs,
    );
    estadoClase = "border-success/30 bg-success/10 text-success";
    puntoClase = "bg-success";
  }

  async function handlePublicar() {
    setAviso(null);
    const res = await requestPublishChanges();
    if (!res.ok) {
      setAviso({
        tipo: "error",
        texto: res.error ?? "No se pudieron publicar los cambios.",
      });
      return;
    }

    if (res.queued) {
      setAviso({
        tipo: "info",
        texto:
          res.message ??
          "Publicación guardada en cola. Se publicará al recuperar conexión.",
      });
      return;
    }

    if (res.message) {
      setAviso({
        tipo: "info",
        texto: res.message,
      });
    }
  }

  const errorVisible =
    aviso?.tipo === "error" ? aviso.texto : snapshot.meta.lastError;

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <span
          role="status"
          aria-live="polite"
          aria-label={`Estado de publicación: ${estadoTexto}`}
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${estadoClase}`}
        >
          <span
            className={`h-2 w-2 rounded-full ${puntoClase}`}
            aria-hidden="true"
          />
          <span>{estadoTexto}</span>
        </span>

        <button
          type="button"
          onClick={handlePublicar}
          disabled={enProceso}
          aria-busy={enProceso}
          aria-label="Publicar cambios en el repositorio Git"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-fg transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <UploadCloudIcon className="h-4 w-4" />
          <span>{enProceso ? "Publicando…" : "Publicar cambios"}</span>
        </button>
      </div>

      {errorVisible ? (
        <p
          role="alert"
          className="inline-flex items-center gap-1.5 rounded-md bg-danger/10 px-2.5 py-1 text-xs font-medium text-danger"
        >
          <AlertIcon className="h-3.5 w-3.5 shrink-0" />
          <span>{errorVisible}</span>
        </p>
      ) : aviso?.tipo === "info" ? (
        <p
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 text-xs font-medium text-fg-muted"
        >
          <CheckIcon className="h-3.5 w-3.5 shrink-0 text-success" />
          <span>{aviso.texto}</span>
        </p>
      ) : null}
    </div>
  );
}
