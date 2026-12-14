"use client";

import Link from "next/link";
import { useMemo } from "react";
import { RankingsTable } from "@/components/RankingsTable";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import { ArrowRightIcon } from "@/components/icons";
import { calcularRankings } from "@/lib/rankings";
import type { DemoState } from "@/lib/types";

export function HomeClient({ initialData }: { initialData: DemoState }) {
  const data = useDemoSnapshot(initialData);

  const rankings = useMemo(
    () =>
      calcularRankings({
        salones: data.salones,
        grupos: data.grupos,
        alumnos: data.alumnos,
        puntuaciones: data.puntuaciones,
        limite: 3,
      }),
    [data],
  );

  const alumnosActivos = data.alumnos.filter((a) => a.activo).length;
  const idsActivos = new Set(data.alumnos.filter((a) => a.activo).map((a) => a.id));
  const participaciones = data.puntuaciones.filter(
    (p) => !p.anulada && idsActivos.has(p.alumno_id),
  ).length;
  const salones = [...data.salones].sort((a, b) => a.orden - b.orden);

  const resumen = [
    { label: "Salones", valor: data.salones.length },
    { label: "Grupos", valor: data.grupos.length },
    { label: "Alumnos activos", valor: alumnosActivos },
    { label: "Participaciones válidas", valor: participaciones },
  ];

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="resumen-heading" className="space-y-4">
        <h2 id="resumen-heading" className="text-xl font-semibold text-fg">
          Resumen de la clase
        </h2>
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {resumen.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-border bg-surface p-4"
            >
              <dt className="text-sm text-fg-muted">{item.label}</dt>
              <dd className="text-3xl font-bold text-fg">{item.valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="top3-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="top3-heading" className="text-xl font-semibold text-fg">
            Top 3 de la clase
          </h2>
          <Link
            href="/rankings"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Ver rankings completos
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-fg">Mejor alumno</h3>
            <RankingsTable
              titulo="Top 3 mejores alumnos"
              filas={rankings.mejoresAlumnosGeneral.map((e) => ({
                key: e.alumno.id,
                nombre: e.alumno.nombre,
                detalle: `${e.salonNombre} · ${e.grupoNombre}`,
                puntos: e.totalPuntos,
                participaciones: e.participaciones,
              }))}
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-fg">Mejor grupo</h3>
            <RankingsTable
              titulo="Top 3 mejores grupos"
              filas={rankings.mejoresGrupos.map((g) => ({
                key: g.grupo.id,
                nombre: g.grupo.nombre,
                detalle: g.salonNombre,
                puntos: g.totalPuntos,
                participaciones: g.participaciones,
              }))}
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-fg">Mejor salón</h3>
            <RankingsTable
              titulo="Top 3 mejores salones"
              filas={rankings.mejoresSalones.map((s) => ({
                key: s.salon.id,
                nombre: s.salon.nombre,
                puntos: s.totalPuntos,
                participaciones: s.participaciones,
              }))}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="salones-heading" className="space-y-4">
        <h2 id="salones-heading" className="text-xl font-semibold text-fg">
          Salones
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {salones.map((salon) => (
            <li key={salon.id}>
              <Link
                href={`/salones/${salon.id}`}
                className="flex h-full items-center justify-between gap-2 rounded-lg border border-border bg-surface p-5 font-semibold text-fg transition-colors hover:border-primary/50 hover:bg-surface-muted/40"
              >
                {salon.nombre}
                <ArrowRightIcon className="h-4 w-4 text-fg-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
