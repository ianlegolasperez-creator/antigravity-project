export type DataSourceMode = "demo" | "archivo";

/**
 * Determina el modo activo de origen de datos:
 * - "demo": persistencia local en navegador (localStorage + respaldo IndexedDB)
 *   cuando `NEXT_PUBLIC_DEMO === "1"` o `NEXT_PUBLIC_DATA_MODE === "demo"`.
 * - "archivo": fuente única de verdad en `data/aula.json` (con caché offline IndexedDB).
 */
export function getDataSourceMode(): DataSourceMode {
  const explicitMode = process.env.NEXT_PUBLIC_DATA_MODE?.trim().toLowerCase();
  if (explicitMode === "demo") {
    return "demo";
  }
  if (explicitMode === "archivo") {
    return "archivo";
  }
  if (process.env.NEXT_PUBLIC_DEMO === "1") {
    return "demo";
  }
  return "archivo";
}

export function isDemoMode(): boolean {
  return getDataSourceMode() === "demo";
}

export function isFileMode(): boolean {
  return getDataSourceMode() === "archivo";
}
