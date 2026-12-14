"use client";

import type { PuntosValor } from "@/lib/types";

const SCORE_OPTIONS: { valor: PuntosValor; etiqueta: string }[] = [
  { valor: 1, etiqueta: "Básico" },
  { valor: 2, etiqueta: "Regular" },
  { valor: 3, etiqueta: "Bien" },
  { valor: 4, etiqueta: "Muy bien" },
  { valor: 5, etiqueta: "Excelente" },
];

export function ScoreSelector({
  value,
  onChange,
  labelId,
  disabled = false,
}: {
  value: PuntosValor;
  onChange: (puntos: PuntosValor) => void;
  labelId?: string;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-label={labelId ? undefined : "Seleccionar puntos del 1 al 5"}
      className="grid grid-cols-5 gap-2"
    >
      {SCORE_OPTIONS.map((opt) => {
        const selected = value === opt.valor;
        return (
          <button
            key={opt.valor}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            aria-label={`${opt.valor} ${opt.valor === 1 ? "punto" : "puntos"} (${opt.etiqueta})`}
            onClick={() => onChange(opt.valor)}
            className={`flex min-h-14 flex-col items-center justify-center rounded-md border px-2 py-2 text-center transition-colors disabled:opacity-60 ${
              selected
                ? "border-primary bg-primary text-primary-fg"
                : "border-border bg-surface text-fg hover:bg-surface-muted"
            }`}
          >
            <span className="text-lg font-bold leading-none">+{opt.valor}</span>
            <span
              className={`mt-1 hidden text-[11px] sm:inline ${
                selected ? "text-primary-fg/90" : "text-fg-muted"
              }`}
            >
              {opt.etiqueta}
            </span>
          </button>
        );
      })}
    </div>
  );
}
