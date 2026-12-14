import { CheckIcon } from "@/components/icons";
import type { PedidoEstado } from "@/lib/types";

const PASOS: { estado: PedidoEstado; label: string }[] = [
  { estado: "pendiente", label: "Pendiente" },
  { estado: "en_preparacion", label: "En preparación" },
  { estado: "entregado", label: "Entregado" },
];

export function OrderStatusTimeline({ estado }: { estado: PedidoEstado }) {
  if (estado === "cancelado") {
    return (
      <p
        role="status"
        className="rounded-md bg-danger/15 px-4 py-3 text-sm font-semibold text-danger"
      >
        Solicitud cancelada
      </p>
    );
  }

  const actual = PASOS.findIndex((p) => p.estado === estado);

  return (
    <ol aria-label="Progreso de la solicitud" className="flex flex-col gap-3 sm:flex-row sm:gap-0">
      {PASOS.map((paso, i) => {
        const hecho = i < actual;
        const esActual = i === actual;
        return (
          <li
            key={paso.estado}
            aria-current={esActual ? "step" : undefined}
            className="flex flex-1 items-center gap-3 sm:flex-col sm:text-center"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                hecho
                  ? "border-success bg-success text-primary-fg"
                  : esActual
                    ? "border-primary bg-primary text-primary-fg"
                    : "border-border bg-surface text-fg-muted"
              }`}
            >
              {hecho ? <CheckIcon className="h-4 w-4" /> : i + 1}
            </span>
            <span
              className={`text-sm ${esActual ? "font-semibold text-fg" : "text-fg-muted"}`}
            >
              {paso.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
