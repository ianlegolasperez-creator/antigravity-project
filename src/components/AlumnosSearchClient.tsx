"use client";

import { useState } from "react";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import { SearchIcon } from "@/components/icons";
import { formatFecha, normalizarTexto } from "@/lib/format";
import { calcularFichaAlumno } from "@/lib/rankings";
import type { DemoState } from "@/lib/types";

export function AlumnosSearchClient({
  initialData,
  initialQuery,
  initialId,
}: {
  initialData: DemoState;
  initialQuery: string;
  initialId: string;
}) {
  const data = useDemoSnapshot(initialData);
  const [query, setQuery] = useState(initialQuery);
  const [selectedId, setSelectedId] = useState(initialId);

  const q = normalizarTexto(query);
  const resultados = q
    ? data.alumnos
        .filter(
          (a) =>
            a.activo &&
            (normalizarTexto(a.nombre).includes(q) ||
              (a.codigo ? normalizarTexto(a.codigo).includes(q) : false)),
        )
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
        .slice(0, 20)
    : [];

  const ficha = selectedId ? calcularFichaAlumno(selectedId, data) : null;

  return (
    <div className="space-y-6">
      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className="space-y-2"
      >
        <label htmlFor="buscar-alumno" className="text-sm font-medium text-fg">
          Busca tu nombre o código
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-fg-muted" />
          <input
            id="buscar-alumno"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedId("");
            }}
            placeholder="Ej. María"
            autoComplete="off"
            className="w-full rounded-md border border-border bg-surface py-2.5 pr-3 pl-9 text-fg"
          />
        </div>
      </form>

      {!ficha && q ? (
        resultados.length === 0 ? (
          <p role="status" className="text-fg-muted">
            No se encontró ningún alumno con ese nombre.
          </p>
        ) : (
          <ul
            aria-label="Resultados de la búsqueda"
            className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface"
          >
            {resultados.map((a) => {
              const grupo = data.grupos.find((g) => g.id === a.grupo_id);
              const salon = data.salones.find((s) => s.id === grupo?.salon_id);
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    className="flex w-full flex-col items-start px-4 py-3 text-left hover:bg-surface-muted"
                  >
                    <span className="font-medium text-fg">{a.nombre}</span>
                    <span className="text-xs text-fg-muted">
                      {salon?.nombre} · {grupo?.nombre}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )
      ) : null}

      {!ficha && !q ? (
        <p className="text-fg-muted">
          Escribe tu nombre para ver tu total, promedio e historial.
        </p>
      ) : null}

      {ficha ? (
        <article aria-labelledby="ficha-nombre" className="space-y-6">
          <header className="space-y-1">
            <h2 id="ficha-nombre" className="text-2xl font-bold text-fg">
              {ficha.alumno.nombre}
            </h2>
            <p className="text-sm text-fg-muted">
              {ficha.salon.nombre} · {ficha.grupo.nombre}
              {ficha.alumno.codigo ? ` · Código ${ficha.alumno.codigo}` : ""}
            </p>
            <button
              type="button"
              onClick={() => setSelectedId("")}
              className="text-sm font-medium text-primary hover:underline"
            >
              Buscar otro alumno
            </button>
          </header>

          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: "Total de puntos", valor: String(ficha.totalPuntos) },
              { label: "Promedio", valor: ficha.promedio.toFixed(2) },
              {
                label: "Participaciones",
                valor: String(ficha.participaciones),
              },
              {
                label: "Última participación",
                valor: formatFecha(ficha.ultimaParticipacion),
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border border-border bg-surface p-4"
              >
                <dt className="text-sm text-fg-muted">{kpi.label}</dt>
                <dd className="text-2xl font-bold text-fg">{kpi.valor}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="historial-titulo" className="space-y-3">
            <h3
              id="historial-titulo"
              className="text-lg font-semibold text-fg"
            >
              Historial de puntuaciones
            </h3>
            {ficha.historial.length === 0 ? (
              <p className="text-fg-muted">Aún no tienes participaciones.</p>
            ) : (
              <ul className="space-y-3">
                {ficha.historial.map((p) => (
                  <li
                    key={p.id}
                    className={`rounded-lg border border-border bg-surface p-4 ${
                      p.anulada ? "opacity-70" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-fg ${
                          p.anulada ? "line-through" : ""
                        }`}
                      >
                        <span className="sr-only">Puntos: </span>
                        {p.puntos}
                      </span>
                      <span className="text-sm text-fg-muted">
                        {formatFecha(p.fecha)} · {p.autor}
                      </span>
                      {p.anulada ? (
                        <span className="rounded-full bg-danger/15 px-2.5 py-0.5 text-xs font-semibold text-danger">
                          Anulada
                        </span>
                      ) : null}
                    </div>
                    {p.comentario ? (
                      <p className="mt-2 text-sm text-fg">{p.comentario}</p>
                    ) : null}
                    {p.anulada ? (
                      <p className="mt-2 text-sm text-fg-muted">
                        Motivo: {p.motivo_anulacion ?? "sin motivo"}. Esta
                        puntuación no suma en el total ni en el promedio.
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </article>
      ) : null}
    </div>
  );
}
