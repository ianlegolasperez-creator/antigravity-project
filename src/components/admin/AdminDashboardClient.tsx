"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRightIcon,
  CheckIcon,
  ShoppingBagIcon,
  StarIcon,
  TrophyIcon,
  UserIcon,
  UsersIcon,
} from "@/components/icons";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import { isDemoMode } from "@/lib/data-source";
import { resetDemoState } from "@/lib/demo/demo-data-source";
import type { DemoState } from "@/lib/types";

const ADMIN_SECTIONS = [
  {
    href: "/admin/calificar",
    title: "Calificar participaciones",
    description:
      "Elige salón, grupo y alumno para asignar de 1 a 5 puntos, editar o anular registros.",
    icon: StarIcon,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    href: "/admin/alumnos",
    title: "Salones, grupos y alumnos",
    description:
      "Controla el interruptor de notas públicas por salón y administra los 16 grupos y sus alumnos.",
    icon: UsersIcon,
    accentClass: "bg-accent/10 text-accent",
  },
  {
    href: "/admin/productos",
    title: "Catálogo de productos",
    description:
      "Crea, edita, ordena o desactiva productos de IA, streaming, recargas y categorías propias.",
    icon: ShoppingBagIcon,
    accentClass: "bg-success/10 text-success",
  },
  {
    href: "/admin/pedidos",
    title: "Bandeja de pedidos",
    description:
      "Revisa solicitudes de los alumnos y avanza su estado: pendiente, en preparación, entregado o cancelado.",
    icon: TrophyIcon,
    accentClass: "bg-warning/15 text-warning",
  },
  {
    href: "/admin/perfil",
    title: "Editar «Sobre mí»",
    description:
      "Actualiza tu biografía, pasiones, hobbies, juegos favoritos, foto y galería personal.",
    icon: UserIcon,
    accentClass: "bg-primary/10 text-primary",
  },
] as const;

export function AdminDashboardClient({
  initialData,
  todayUtcDate,
}: {
  initialData: DemoState;
  todayUtcDate: string;
}) {
  const state = useDemoSnapshot(initialData);
  const demo = isDemoMode();
  const [confirmandoReset, setConfirmandoReset] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const pedidosPendientes = state.pedidos.filter(
    (p) => p.estado === "pendiente",
  ).length;

  const participacionesHoy = state.puntuaciones.filter(
    (p) => !p.anulada && p.fecha.slice(0, 10) === todayUtcDate,
  ).length;

  const alumnosActivos = state.alumnos.filter((a) => a.activo).length;

  const salonesPublicos = state.salones.filter((s) => s.notas_publicas).length;

  function handleResetDemo() {
    resetDemoState();
    setConfirmandoReset(false);
    setMensaje("Datos de demostración restaurados al estado inicial.");
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-fg">
            Panel del profesor
          </h1>
          <p className="text-sm text-fg-muted">
            Resumen operativo de evaluaciones, alumnos, catálogo y solicitudes.
          </p>
        </div>

        <Link
          href="/admin/calificar"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-fg transition-opacity hover:opacity-90"
        >
          <StarIcon className="h-4 w-4" />
          Calificar ahora
        </Link>
      </header>

      {mensaje ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
        >
          <CheckIcon className="h-4 w-4 shrink-0" />
          <span>{mensaje}</span>
        </div>
      ) : null}

      <section
        aria-label="Indicadores rápidos"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs font-medium text-fg-muted">
            Pedidos pendientes
          </p>
          <p className="mt-1 text-2xl font-bold text-fg">{pedidosPendientes}</p>
          <p className="mt-0.5 text-xs text-fg-muted">
            de {state.pedidos.length} solicitudes
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs font-medium text-fg-muted">
            Participaciones hoy
          </p>
          <p className="mt-1 text-2xl font-bold text-fg">
            {participacionesHoy}
          </p>
          <p className="mt-0.5 text-xs text-fg-muted">puntos válidos del día</p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs font-medium text-fg-muted">Alumnos activos</p>
          <p className="mt-1 text-2xl font-bold text-fg">{alumnosActivos}</p>
          <p className="mt-0.5 text-xs text-fg-muted">
            en {state.grupos.length} grupos
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs font-medium text-fg-muted">
            Salones con notas públicas
          </p>
          <p className="mt-1 text-2xl font-bold text-fg">
            {salonesPublicos} / {state.salones.length}
          </p>
          <p className="mt-0.5 text-xs text-fg-muted">visibles en tableros</p>
        </div>
      </section>

      <section aria-labelledby="admin-secciones-heading" className="space-y-3">
        <h2
          id="admin-secciones-heading"
          className="text-lg font-semibold text-fg"
        >
          Herramientas de gestión
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ADMIN_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <Link
                key={section.href}
                href={section.href}
                className="group flex flex-col justify-between gap-4 rounded-lg border border-border bg-surface p-5 transition-colors hover:border-primary/50 hover:bg-surface-muted/40"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-md ${section.accentClass}`}
                    >
                      <Icon />
                    </span>
                    <ArrowRightIcon className="h-4 w-4 text-fg-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                  <h3 className="text-base font-semibold text-fg">
                    {section.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-fg-muted">
                    {section.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {demo ? (
        <section
          aria-labelledby="demo-reset-heading"
          className="rounded-lg border border-border bg-surface p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2
                id="demo-reset-heading"
                className="text-base font-semibold text-fg"
              >
                Datos del modo demostración
              </h2>
              <p className="text-sm text-fg-muted">
                Restaura los 4 salones, 16 grupos, 60 alumnos, puntuaciones y
                pedidos semilla en este navegador.
              </p>
            </div>

            {!confirmandoReset ? (
              <button
                type="button"
                onClick={() => {
                  setMensaje(null);
                  setConfirmandoReset(true);
                }}
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface-muted px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-border/50"
              >
                Restaurar datos demo
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmandoReset(false)}
                  className="inline-flex min-h-10 items-center justify-center rounded-md border border-border px-3 py-2 text-sm font-medium text-fg-muted hover:bg-surface-muted"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex min-h-10 items-center justify-center rounded-md bg-danger px-4 py-2 text-sm font-semibold text-primary-fg hover:opacity-90"
                >
                  Confirmar restauración
                </button>
              </div>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
