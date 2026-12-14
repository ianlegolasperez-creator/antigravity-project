"use client";

import { useEffect, useState } from "react";
import { getDataSource, isDemoMode } from "@/lib/data-source";
import { DEMO_DATA_UPDATED_EVENT } from "@/lib/demo/demo-data-source";
import {
  countQueuedMutations,
  getOfflineSnapshot,
  saveOfflineSnapshot,
} from "@/lib/offline/indexed-db";
import type { DemoState } from "@/lib/types";

/**
 * Devuelve el snapshot reactivo de datos:
 * - En modo demo: lee y sincroniza con localStorage (+ respaldo IndexedDB).
 * - En modo archivo: persiste el snapshot del servidor en IndexedDB para uso offline
 *   y muestra el estado optimista local cuando no hay internet o existen cambios en cola.
 */
export function useDemoSnapshot(initialData: DemoState): DemoState {
  const [state, setState] = useState<DemoState>(initialData);

  useEffect(() => {
    let activo = true;

    const sincronizarInicial = async () => {
      if (isDemoMode()) {
        try {
          const snapshot = await getDataSource().getSnapshot();
          if (activo) setState(snapshot);
        } catch {
          // Conservar estado actual si falla lectura
        }
        return;
      }

      // Modo archivo: si no hay mutaciones pendientes en cola y estamos online,
      // actualizamos IndexedDB con el snapshot fresco del servidor.
      const pending = await countQueuedMutations();
      const online =
        typeof navigator === "undefined" ? true : navigator.onLine !== false;

      if (online && pending === 0) {
        await saveOfflineSnapshot(initialData);
        if (activo) setState(initialData);
      } else {
        const cached = await getOfflineSnapshot();
        if (cached) {
          if (activo) setState(cached);
        } else {
          await saveOfflineSnapshot(initialData);
          if (activo) setState(initialData);
        }
      }
    };

    const refrescarDesdeEvento = () => {
      if (isDemoMode()) {
        getDataSource()
          .getSnapshot()
          .then((snapshot) => {
            if (activo) setState(snapshot);
          })
          .catch(() => {});
        return;
      }

      getOfflineSnapshot()
        .then((cached) => {
          if (activo && cached) {
            setState(cached);
          }
        })
        .catch(() => {});
    };

    void sincronizarInicial();
    window.addEventListener(DEMO_DATA_UPDATED_EVENT, refrescarDesdeEvento);
    window.addEventListener("storage", refrescarDesdeEvento);
    return () => {
      activo = false;
      window.removeEventListener(DEMO_DATA_UPDATED_EVENT, refrescarDesdeEvento);
      window.removeEventListener("storage", refrescarDesdeEvento);
    };
  }, [initialData]);

  return state;
}
