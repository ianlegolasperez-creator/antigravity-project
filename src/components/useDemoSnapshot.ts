"use client";

import { useEffect, useState } from "react";
import { getDataSource, isDemoMode } from "@/lib/data-source";
import { DEMO_DATA_UPDATED_EVENT } from "@/lib/demo/demo-data-source";
import type { DemoState } from "@/lib/types";

/**
 * Devuelve el snapshot de datos. En modo demo se refresca desde localStorage
 * al montar y cada vez que cambian los datos (evento propio o "storage").
 */
export function useDemoSnapshot(initialData: DemoState): DemoState {
  const [state, setState] = useState<DemoState>(initialData);

  useEffect(() => {
    if (!isDemoMode()) return;

    let activo = true;
    const refrescar = () => {
      getDataSource()
        .getSnapshot()
        .then((snapshot) => {
          if (activo) setState(snapshot);
        })
        .catch(() => {
          // Se conservan los datos actuales si falla la lectura
        });
    };

    refrescar();
    window.addEventListener(DEMO_DATA_UPDATED_EVENT, refrescar);
    window.addEventListener("storage", refrescar);
    return () => {
      activo = false;
      window.removeEventListener(DEMO_DATA_UPDATED_EVENT, refrescar);
      window.removeEventListener("storage", refrescar);
    };
  }, []);

  return state;
}
