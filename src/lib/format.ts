/** Utilidades de formato para la vista pública (determinísticas: zona UTC). */

export function formatFecha(iso: string | null): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "—";
  return new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(ms));
}

export function formatFechaHora(iso: string | null): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "—";
  return new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(ms));
}

export function formatPrecio(valor: number): string {
  return new Intl.NumberFormat("es", {
    style: "currency",
    currency: "USD",
  }).format(valor);
}

export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

const CATEGORIA_LABELS: Record<string, string> = {
  ia: "IA",
  streaming: "Streaming",
  recargas: "Recargas",
};

export function etiquetaCategoria(categoria: string): string {
  const known = CATEGORIA_LABELS[categoria.toLowerCase()];
  if (known) return known;
  return categoria.charAt(0).toUpperCase() + categoria.slice(1);
}
