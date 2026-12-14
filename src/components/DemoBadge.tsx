import { isDemoMode } from "@/lib/mode";

export function DemoBadge() {
  if (!isDemoMode()) {
    return null;
  }

  return (
    <span
      title="Los datos se guardan localmente en este navegador con información de ejemplo."
      className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-0.5 text-xs font-medium text-warning"
    >
      <span
        className="h-1.5 w-1.5 rounded-full bg-warning"
        aria-hidden="true"
      />
      Modo demo
    </span>
  );
}
