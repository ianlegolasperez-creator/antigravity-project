"use client";

import type { DateRangeFilter, DateRangePreset } from "@/lib/types";

const PRESETS: { value: DateRangePreset; label: string }[] = [
  { value: "todo", label: "Todo" },
  { value: "mes", label: "Último mes" },
  { value: "trimestre", label: "Último trimestre" },
  { value: "personalizado", label: "Personalizado" },
];

export function DateRangeFilterBar({
  value,
  onChange,
}: {
  value: DateRangeFilter;
  onChange: (next: DateRangeFilter) => void;
}) {
  return (
    <fieldset className="space-y-3 rounded-lg border border-border bg-surface p-4">
      <legend className="px-1 text-sm font-semibold text-fg">
        Periodo de tiempo
      </legend>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => {
          const activo = value.preset === preset.value;
          return (
            <button
              key={preset.value}
              type="button"
              aria-pressed={activo}
              onClick={() => onChange({ ...value, preset: preset.value })}
              className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
                activo
                  ? "border-primary bg-primary text-primary-fg"
                  : "border-border bg-surface-muted text-fg hover:bg-border/50"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      {value.preset === "personalizado" ? (
        <div className="flex flex-wrap gap-4">
          <label className="flex flex-col gap-1 text-sm text-fg-muted">
            Desde
            <input
              type="date"
              value={value.desde ?? ""}
              onChange={(e) => onChange({ ...value, desde: e.target.value })}
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-fg"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-fg-muted">
            Hasta
            <input
              type="date"
              value={value.hasta ?? ""}
              onChange={(e) => onChange({ ...value, hasta: e.target.value })}
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-fg"
            />
          </label>
        </div>
      ) : null}
    </fieldset>
  );
}
