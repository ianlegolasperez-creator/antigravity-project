"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertIcon } from "@/components/icons";
import {
  AULA_SYNC_UPDATED_EVENT,
  flushOfflineQueue,
  getSyncUiSnapshot,
} from "@/lib/offline/sync-manager";

export function PwaProvider() {
  const router = useRouter();
  const [offlineInfo, setOfflineInfo] = useState<{
    mounted: boolean;
    online: boolean;
    pendingCount: number;
    publishQueued: boolean;
  }>({
    mounted: false,
    online: true,
    pendingCount: 0,
    publishQueued: false,
  });

  useEffect(() => {
    let active = true;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Ignorar en entornos de desarrollo donde el SW no pueda registrarse
      });
    }

    const actualizarEstado = async () => {
      const snap = await getSyncUiSnapshot();
      if (!active) return;
      setOfflineInfo({
        mounted: true,
        online: snap.online,
        pendingCount: snap.pendingMutationsCount,
        publishQueued: snap.meta.publishQueued,
      });
    };

    const intentarSincronizar = async () => {
      await actualizarEstado();
      if (navigator.onLine) {
        await flushOfflineQueue();
        if (active) {
          await actualizarEstado();
          router.refresh();
        }
      }
    };

    const handleSwMessage = (event: MessageEvent) => {
      if (
        event.data &&
        typeof event.data === "object" &&
        event.data.type === "AULA_SYNC_NOW"
      ) {
        void intentarSincronizar();
      }
    };

    void intentarSincronizar();

    const onOnline = () => {
      void intentarSincronizar();
    };
    const onOffline = () => {
      void actualizarEstado();
    };
    const onSyncUpdate = () => {
      void actualizarEstado();
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener(AULA_SYNC_UPDATED_EVENT, onSyncUpdate);
    navigator.serviceWorker?.addEventListener("message", handleSwMessage);

    return () => {
      active = false;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener(AULA_SYNC_UPDATED_EVENT, onSyncUpdate);
      navigator.serviceWorker?.removeEventListener("message", handleSwMessage);
    };
  }, [router]);

  if (!offlineInfo.mounted || offlineInfo.online) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-warning/30 bg-warning/10 px-4 py-2 text-xs font-medium text-warning"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <AlertIcon className="h-4 w-4 shrink-0" />
          <span>
            Modo sin conexión activo: puedes seguir consultando y guardando
            cambios localmente.
          </span>
        </span>
        {(offlineInfo.pendingCount > 0 || offlineInfo.publishQueued) && (
          <span className="rounded-full bg-warning/15 px-2.5 py-0.5 font-semibold">
            {offlineInfo.pendingCount > 0
              ? `${offlineInfo.pendingCount} ${offlineInfo.pendingCount === 1 ? "cambio en cola" : "cambios en cola"}`
              : "Publicación en cola"}
          </span>
        )}
      </div>
    </div>
  );
}
