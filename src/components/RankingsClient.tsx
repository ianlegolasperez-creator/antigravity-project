"use client";

import { useMemo, useState } from "react";
import { DateRangeFilterBar } from "@/components/DateRangeFilterBar";
import { RankingsTable, type RankingRow } from "@/components/RankingsTable";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import { calcularRankings } from "@/lib/rankings";
import type { AlumnoRankingEntry, DateRangeFilter, DemoState } from "@/lib/types";

type Categoria = "general" | "grupo" | "salon" | "porSalon" | "porGrupo";

const TABS: { id: Categoria; label: string }[] = [
  { id: "general", label: "Mejor alumno general" },
  { id: "grupo", label: "Mejor grupo" },
  { id: "salon", label: "Mejor salón" },
  { id: "porSalon", label: "Mejor alumno por salón" },
  { id: "porGrupo", label: "Mejor alumno por grupo" },
];

function filasAlumnos(entries: AlumnoRankingEntry[]): RankingRow[] {
  return entries.map((e) => ({
    key: e.alumno.id,
    nombre: e.alumno.nombre,
    detalle: `${e.salonNombre} · ${e.grupoNombre}`,
    puntos: e.totalPuntos,
    participaciones: e.participaciones,
  }));
}

export function RankingsClient({ initialData }: { initialData: DemoState }) {
  const data = useDemoSnapshot(initialData);
  const [filtro, setFiltro] = useState<DateRangeFilter>({ preset: "todo" });
  const [categoria, setCategoria] = useState<Categoria>("general");
  const [salonSel, setSalonSel] = useState<string>("");
  const [grupoSel, setGrupoSel] = useState<string>("");

  const rankings = useMemo(
    () =>
      calcularRankings({
        salones: data.salones,
        grupos: data.grupos,
        alumnos: data.alumnos,
        puntuaciones: data.puntuaciones,
        filtroFecha: filtro,
        limite: 10,
      }),
    [data, filtro],
  );

  const salones = [...data.salones].sort((a, b) => a.orden - b.orden);
  const grupos = [...data.grupos].sort((a, b) => a.orden - b.orden);
  const salonId = salonSel || salones[0]?.id || "";
  const gruposDelSalon = grupos.filter((g) => g.salon_id === salonId);
  const grupoId = gruposDelSalon.some((g) => g.id === grupoSel)
    ? grupoSel
    : (gruposDelSalon[0]?.id ?? "");

  let contenido: React.ReactNode = null;
  const tituloActual = TABS.find((t) => t.id === categoria)?.label ?? "";

  if (categoria === "general") {
    contenido = (
      <RankingsTable
        titulo={tituloActual}
        filas={filasAlumnos(rankings.mejoresAlumnosGeneral)}
      />
    );
  } else if (categoria === "grupo") {
    contenido = (
      <RankingsTable
        titulo={tituloActual}
        filas={rankings.mejoresGrupos.map((g) => ({
          key: g.grupo.id,
          nombre: g.grupo.nombre,
          detalle: `${g.salonNombre} · ${g.totalAlumnos} alumnos`,
          puntos: g.totalPuntos,
          participaciones: g.participaciones,
        }))}
      />
    );
  } else if (categoria === "salon") {
    contenido = (
      <RankingsTable
        titulo={tituloActual}
        filas={rankings.mejoresSalones.map((s) => ({
          key: s.salon.id,
          nombre: s.salon.nombre,
          detalle: `${s.totalGrupos} grupos · ${s.totalAlumnos} alumnos`,
          puntos: s.totalPuntos,
          participaciones: s.participaciones,
        }))}
      />
    );
  } else if (categoria === "porSalon") {
    contenido = (
      <div className="space-y-4">
        <label className="flex max-w-xs flex-col gap-1 text-sm font-medium text-fg">
          Salón
          <select
            value={salonId}
            onChange={(e) => setSalonSel(e.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-fg"
          >
            {salones.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>
        <RankingsTable
          titulo={`${tituloActual}: ${salones.find((s) => s.id === salonId)?.nombre ?? ""}`}
          filas={filasAlumnos(rankings.mejoresAlumnosPorSalon[salonId] ?? [])}
        />
      </div>
    );
  } else {
    contenido = (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-4">
          <label className="flex min-w-48 flex-col gap-1 text-sm font-medium text-fg">
            Salón
            <select
              value={salonId}
              onChange={(e) => setSalonSel(e.target.value)}
              className="rounded-md border border-border bg-surface px-3 py-2 text-fg"
            >
              {salones.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-48 flex-col gap-1 text-sm font-medium text-fg">
            Grupo
            <select
              value={grupoId}
              onChange={(e) => setGrupoSel(e.target.value)}
              className="rounded-md border border-border bg-surface px-3 py-2 text-fg"
            >
              {gruposDelSalon.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
        <RankingsTable
          titulo={`${tituloActual}: ${gruposDelSalon.find((g) => g.id === grupoId)?.nombre ?? ""}`}
          filas={filasAlumnos(rankings.mejoresAlumnosPorGrupo[grupoId] ?? [])}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DateRangeFilterBar value={filtro} onChange={setFiltro} />

      <div role="group" aria-label="Categoría del ranking" className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const activo = tab.id === categoria;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activo}
              onClick={() => setCategoria(tab.id)}
              className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
                activo
                  ? "border-accent bg-accent text-primary-fg"
                  : "border-border bg-surface text-fg hover:bg-surface-muted"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <section aria-labelledby="ranking-titulo" className="space-y-3">
        <h2 id="ranking-titulo" className="text-xl font-semibold text-fg">
          {tituloActual} — Top 10
        </h2>
        {contenido}
      </section>
    </div>
  );
}
