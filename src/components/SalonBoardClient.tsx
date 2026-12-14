"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import { AlertIcon } from "@/components/icons";
import { calcularRankings } from "@/lib/rankings";
import type { DemoState } from "@/lib/types";

export function SalonBoardClient({
  salonId,
  initialData,
}: {
  salonId: string;
  initialData: DemoState;
}) {
  const data = useDemoSnapshot(initialData);
  const salon = data.salones.find((s) => s.id === salonId);

  const rankings = useMemo(
    () =>
      calcularRankings({
        salones: data.salones,
        grupos: data.grupos,
        alumnos: data.alumnos,
        puntuaciones: data.puntuaciones,
        limite: 1000,
      }),
    [data],
  );

  if (!salon) {
    return (
      <p className="rounded-lg border border-border bg-surface p-6 text-fg-muted">
        Este salón ya no existe.{" "}
        <Link href="/" className="font-medium text-primary hover:underline">
          Volver al inicio
        </Link>
      </p>
    );
  }

  if (!salon.notas_publicas) {
    return (
      <div
        role="status"
        className="flex gap-3 rounded-lg border border-warning/50 bg-surface p-5 text-fg"
      >
        <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div className="space-y-2">
          <p className="font-semibold">
            El tablero público de {salon.nombre} está desactivado
            temporalmente.
          </p>
          <p className="text-sm text-fg-muted">
            Cada alumno puede consultar su propia ficha en{" "}
            <Link
              href="/alumnos"
              className="font-medium text-primary hover:underline"
            >
              Mi nota
            </Link>
            .
          </p>
        </div>
      </div>
    );
  }

  const grupos = data.grupos
    .filter((g) => g.salon_id === salon.id)
    .sort((a, b) => a.orden - b.orden);
  const porAlumno = new Map(
    (rankings.mejoresAlumnosPorSalon[salon.id] ?? []).map((e) => [
      e.alumno.id,
      e,
    ]),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {grupos.map((grupo) => {
        const miembros = data.alumnos
          .filter((a) => a.activo && a.grupo_id === grupo.id)
          .map((a) => ({ alumno: a, stats: porAlumno.get(a.id) }))
          .sort(
            (x, y) =>
              (y.stats?.totalPuntos ?? 0) - (x.stats?.totalPuntos ?? 0) ||
              x.alumno.nombre.localeCompare(y.alumno.nombre, "es"),
          );
        const total = miembros.reduce(
          (acc, m) => acc + (m.stats?.totalPuntos ?? 0),
          0,
        );
        return (
          <section
            key={grupo.id}
            aria-labelledby={`grupo-${grupo.id}`}
            className="overflow-hidden rounded-lg border border-border bg-surface"
          >
            <header className="flex items-center justify-between gap-2 border-b border-border bg-surface-muted px-4 py-3">
              <h2
                id={`grupo-${grupo.id}`}
                className="text-lg font-semibold text-fg"
              >
                {grupo.nombre}
              </h2>
              <span className="text-sm text-fg-muted">
                Total: <strong className="text-fg">{total}</strong> pts
              </span>
            </header>
            {miembros.length === 0 ? (
              <p className="p-4 text-sm text-fg-muted">
                Este grupo no tiene alumnos activos.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">
                    Notas del {grupo.nombre}
                  </caption>
                  <thead className="text-xs uppercase text-fg-muted">
                    <tr>
                      <th scope="col" className="px-4 py-2">
                        Alumno
                      </th>
                      <th scope="col" className="px-4 py-2 text-right">
                        Puntos
                      </th>
                      <th scope="col" className="px-4 py-2 text-right">
                        Particip.
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {miembros.map(({ alumno, stats }) => (
                      <tr key={alumno.id} className="border-t border-border">
                        <th scope="row" className="px-4 py-2 font-medium">
                          <Link
                            href={`/alumnos?id=${alumno.id}`}
                            className="text-primary hover:underline"
                          >
                            {alumno.nombre}
                          </Link>
                        </th>
                        <td className="px-4 py-2 text-right font-bold text-fg">
                          {stats?.totalPuntos ?? 0}
                        </td>
                        <td className="px-4 py-2 text-right text-fg-muted">
                          {stats?.participaciones ?? 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
