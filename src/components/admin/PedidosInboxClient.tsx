"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertIcon, CheckIcon } from "@/components/icons";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import {
  cambiarEstadoPedidoAction,
  eliminarPedidoAction,
} from "@/lib/actions/admin-actions";
import { getDataSource, isDemoMode } from "@/lib/data-source";
import {
  etiquetaCategoria,
  formatFechaHora,
  formatPrecio,
  normalizarTexto,
} from "@/lib/format";
import type { DemoState, Pedido, PedidoEstado } from "@/lib/types";
import { pedidoEstadoSchema } from "@/lib/validators";

const ESTADOS_META: {
  valor: PedidoEstado;
  etiqueta: string;
  badgeClass: string;
}[] = [
  {
    valor: "pendiente",
    etiqueta: "Pendiente",
    badgeClass: "bg-warning/15 text-warning",
  },
  {
    valor: "en_preparacion",
    etiqueta: "En preparación",
    badgeClass: "bg-primary/15 text-primary",
  },
  {
    valor: "entregado",
    etiqueta: "Entregado",
    badgeClass: "bg-success/15 text-success",
  },
  {
    valor: "cancelado",
    etiqueta: "Cancelado",
    badgeClass: "bg-danger/15 text-danger",
  },
];

function metaDeEstado(estado: PedidoEstado) {
  return (
    ESTADOS_META.find((e) => e.valor === estado) ?? {
      valor: estado,
      etiqueta: estado,
      badgeClass: "bg-surface-muted text-fg-muted",
    }
  );
}

export function PedidosInboxClient({
  initialData,
}: {
  initialData: DemoState;
}) {
  const router = useRouter();
  const state = useDemoSnapshot(initialData);

  const [filtroEstado, setFiltroEstado] = useState<"todos" | PedidoEstado>(
    "todos",
  );
  const [busquedaAlias, setBusquedaAlias] = useState("");
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const productosMap = useMemo(
    () => new Map(state.productos.map((p) => [p.id, p])),
    [state.productos],
  );

  const conteosPorEstado = useMemo(() => {
    const counts: Record<"todos" | PedidoEstado, number> = {
      todos: state.pedidos.length,
      pendiente: 0,
      en_preparacion: 0,
      entregado: 0,
      cancelado: 0,
    };
    for (const ped of state.pedidos) {
      counts[ped.estado] += 1;
    }
    return counts;
  }, [state.pedidos]);

  const pedidosFiltrados = useMemo(() => {
    const needle = normalizarTexto(busquedaAlias);
    return [...state.pedidos]
      .filter((ped) => {
        if (filtroEstado !== "todos" && ped.estado !== filtroEstado) {
          return false;
        }
        if (needle) {
          const alias = normalizarTexto(ped.alias_alumno);
          const prodNombre = normalizarTexto(
            productosMap.get(ped.producto_id)?.nombre ?? "",
          );
          const nota = normalizarTexto(ped.nota ?? "");
          if (
            !alias.includes(needle) &&
            !prodNombre.includes(needle) &&
            !nota.includes(needle)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => Date.parse(b.creado_en) - Date.parse(a.creado_en));
  }, [state.pedidos, filtroEstado, busquedaAlias, productosMap]);

  async function handleCambiarEstado(pedido: Pedido, nuevoEstado: PedidoEstado) {
    setErrorMsg(null);
    setFeedback(null);

    const parsed = pedidoEstadoSchema.safeParse(nuevoEstado);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Estado de pedido inválido.",
      );
      return;
    }

    setOcupadoId(pedido.id);
    try {
      if (isDemoMode()) {
        await getDataSource().updatePedidoEstado(pedido.id, parsed.data);
      } else {
        const res = await cambiarEstadoPedidoAction(pedido.id, parsed.data);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setFeedback(
        `Solicitud de ${pedido.alias_alumno} actualizada a «${metaDeEstado(parsed.data).etiqueta}».`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar el estado del pedido.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  async function handleEliminar(pedido: Pedido) {
    setErrorMsg(null);
    setFeedback(null);
    setOcupadoId(pedido.id);
    try {
      if (isDemoMode()) {
        await getDataSource().deletePedido(pedido.id);
      } else {
        const res = await eliminarPedidoAction(pedido.id);
        if (!res.ok) {
          setErrorMsg(res.error);
          setConfirmDeleteId(null);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setConfirmDeleteId(null);
      setFeedback(`Solicitud de ${pedido.alias_alumno} eliminada.`);
    } catch (err) {
      setConfirmDeleteId(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar la solicitud.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-fg">
          Bandeja de pedidos
        </h1>
        <p className="text-sm text-fg-muted">
          Gestiona las solicitudes del catálogo y avanza su progreso desde
          pendiente hasta entregado o cancelado.
        </p>
      </header>

      {feedback ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
        >
          <CheckIcon className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-2 rounded-md bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <section
        aria-label="Filtros de solicitudes"
        className="space-y-4 rounded-lg border border-border bg-surface p-4 sm:p-5"
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
          <button
            type="button"
            aria-pressed={filtroEstado === "todos"}
            onClick={() => setFiltroEstado("todos")}
            className={`min-h-10 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filtroEstado === "todos"
                ? "border-primary bg-primary text-primary-fg"
                : "border-border bg-surface-muted text-fg hover:bg-border/50"
            }`}
          >
            Todos ({conteosPorEstado.todos})
          </button>

          {ESTADOS_META.map((est) => {
            const activo = filtroEstado === est.valor;
            return (
              <button
                key={est.valor}
                type="button"
                aria-pressed={activo}
                onClick={() => setFiltroEstado(est.valor)}
                className={`min-h-10 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activo
                    ? "border-primary bg-primary text-primary-fg"
                    : "border-border bg-surface-muted text-fg hover:bg-border/50"
                }`}
              >
                {est.etiqueta} ({conteosPorEstado[est.valor]})
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <label
            htmlFor="pedidos-buscar-alias"
            className="block text-xs font-medium text-fg-muted"
          >
            Buscar por alias del alumno, producto o nota
          </label>
          <input
            id="pedidos-buscar-alias"
            type="search"
            value={busquedaAlias}
            onChange={(e) => setBusquedaAlias(e.target.value)}
            placeholder="Ej. Sebas, ChatGPT, urgente…"
            className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
          />
        </div>
      </section>

      <section
        aria-labelledby="lista-pedidos-heading"
        className="space-y-3"
      >
        <h2 id="lista-pedidos-heading" className="sr-only">
          Solicitudes recibidas
        </h2>

        {pedidosFiltrados.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-8 text-center">
            <p className="text-sm text-fg-muted">
              No hay solicitudes que coincidan con el filtro actual.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {pedidosFiltrados.map((pedido) => {
              const producto = productosMap.get(pedido.producto_id);
              const meta = metaDeEstado(pedido.estado);
              const ocupado = ocupadoId === pedido.id;
              const confirmando = confirmDeleteId === pedido.id;
              const totalEstimado = producto
                ? producto.precio * pedido.cantidad
                : null;

              return (
                <li
                  key={pedido.id}
                  className="space-y-4 rounded-lg border border-border bg-surface p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          {meta.etiqueta}
                        </span>
                        <span className="font-semibold text-fg">
                          {producto?.nombre ?? "Producto eliminado"}
                        </span>
                        {producto ? (
                          <span className="text-xs text-fg-muted">
                            ({etiquetaCategoria(producto.categoria)})
                          </span>
                        ) : null}
                      </div>

                      <p className="text-sm text-fg">
                        Alumno / alias:{" "}
                        <strong className="font-semibold">
                          {pedido.alias_alumno}
                        </strong>{" "}
                        · Cantidad:{" "}
                        <strong className="font-semibold">
                          {pedido.cantidad}
                        </strong>
                        {totalEstimado !== null ? (
                          <span className="text-fg-muted">
                            {" "}
                            · Total ref.: {formatPrecio(totalEstimado)}
                          </span>
                        ) : null}
                      </p>

                      {pedido.nota ? (
                        <p className="break-words rounded-md bg-surface-muted px-3 py-2 text-xs text-fg">
                          <span className="font-semibold">Nota:</span>{" "}
                          {pedido.nota}
                        </p>
                      ) : null}

                      <p className="text-xs text-fg-muted">
                        Solicitado: {formatFechaHora(pedido.creado_en)} ·
                        Actualizado: {formatFechaHora(pedido.actualizado_en)} ·{" "}
                        <Link
                          href={`/pedido/${pedido.id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          Ver seguimiento público
                        </Link>
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:items-end">
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`estado-pedido-${pedido.id}`}
                          className="text-xs font-medium text-fg-muted"
                        >
                          Estado:
                        </label>
                        <select
                          id={`estado-pedido-${pedido.id}`}
                          value={pedido.estado}
                          disabled={ocupado}
                          onChange={(e) =>
                            handleCambiarEstado(
                              pedido,
                              e.target.value as PedidoEstado,
                            )
                          }
                          className="min-h-9 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-fg disabled:opacity-60"
                        >
                          {ESTADOS_META.map((est) => (
                            <option key={est.valor} value={est.valor}>
                              {est.etiqueta}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {pedido.estado === "pendiente" ? (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() =>
                            handleCambiarEstado(pedido, "en_preparacion")
                          }
                          className="min-h-9 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                        >
                          Pasar a En preparación
                        </button>
                      ) : null}

                      {pedido.estado === "en_preparacion" ? (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() =>
                            handleCambiarEstado(pedido, "entregado")
                          }
                          className="min-h-9 rounded-md bg-success px-3 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                        >
                          Marcar como Entregado
                        </button>
                      ) : null}

                      {pedido.estado !== "cancelado" &&
                      pedido.estado !== "entregado" ? (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() =>
                            handleCambiarEstado(pedido, "cancelado")
                          }
                          className="min-h-9 rounded-md border border-warning/40 bg-warning/10 px-3 py-1.5 text-xs font-semibold text-warning hover:opacity-90 disabled:opacity-60"
                        >
                          Cancelar solicitud
                        </button>
                      ) : null}
                    </div>

                    <div>
                      {!confirmando ? (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => {
                            setErrorMsg(null);
                            setConfirmDeleteId(pedido.id);
                          }}
                          className="min-h-9 rounded-md border border-danger/30 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-60"
                        >
                          Eliminar pedido
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => handleEliminar(pedido)}
                            className="min-h-9 rounded-md bg-danger px-3 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                          >
                            Confirmar eliminación
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-9 rounded-md border border-border px-2.5 py-1.5 text-xs text-fg-muted hover:bg-surface-muted"
                          >
                            No
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
