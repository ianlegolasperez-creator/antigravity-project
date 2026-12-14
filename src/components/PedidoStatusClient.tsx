"use client";

import Link from "next/link";
import { useState } from "react";
import { OrderStatusTimeline } from "@/components/OrderStatusTimeline";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import { etiquetaCategoria, formatFechaHora, normalizarTexto } from "@/lib/format";
import type { DemoState } from "@/lib/types";

export function PedidoStatusClient({
  pedidoId,
  initialData,
}: {
  pedidoId: string;
  initialData: DemoState;
}) {
  const data = useDemoSnapshot(initialData);
  const [alias, setAlias] = useState("");
  const pedido = data.pedidos.find((p) => p.id === pedidoId);

  if (!pedido) {
    const aliasNorm = normalizarTexto(alias);
    const encontrados = aliasNorm
      ? data.pedidos.filter(
          (p) => normalizarTexto(p.alias_alumno) === aliasNorm,
        )
      : [];
    return (
      <section className="space-y-4 rounded-lg border border-border bg-surface p-6">
        <h1 className="text-2xl font-bold text-fg">Pedido no encontrado</h1>
        <p className="text-fg-muted">
          No encontramos esta solicitud. Busca tus pedidos con tu alias o vuelve
          al catálogo.
        </p>
        <div className="space-y-1">
          <label htmlFor="pedido-buscar-alias" className="text-sm font-medium text-fg">
            Tu nombre o alias
          </label>
          <input
            id="pedido-buscar-alias"
            type="text"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            autoComplete="off"
            className="w-full max-w-sm rounded-md border border-border bg-surface px-3 py-2"
          />
        </div>
        {encontrados.length > 0 ? (
          <ul className="space-y-1">
            {encontrados.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/pedido/${p.id}`}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Pedido {p.id}
                </Link>
              </li>
            ))}
          </ul>
        ) : aliasNorm ? (
          <p role="status" className="text-sm text-fg-muted">
            No hay solicitudes con ese alias.
          </p>
        ) : null}
        <Link
          href="/catalogo"
          className="inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-fg"
        >
          Ir al catálogo
        </Link>
      </section>
    );
  }

  const producto = data.productos.find((p) => p.id === pedido.producto_id);
  const detalles: { label: string; valor: string }[] = [
    { label: "Producto", valor: producto?.nombre ?? "Producto no disponible" },
    {
      label: "Categoría",
      valor: producto ? etiquetaCategoria(producto.categoria) : "—",
    },
    { label: "Cantidad", valor: String(pedido.cantidad) },
    { label: "Alias", valor: pedido.alias_alumno },
    { label: "Nota", valor: pedido.nota ?? "Sin nota" },
    { label: "Creado", valor: formatFechaHora(pedido.creado_en) },
    { label: "Actualizado", valor: formatFechaHora(pedido.actualizado_en) },
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-fg">
          Estado de tu solicitud
        </h1>
        <p className="text-sm text-fg-muted">Código: {pedido.id}</p>
      </header>
      <section
        aria-label="Progreso"
        className="rounded-lg border border-border bg-surface p-5"
      >
        <OrderStatusTimeline estado={pedido.estado} />
      </section>
      <dl className="grid gap-4 rounded-lg border border-border bg-surface p-5 sm:grid-cols-2">
        {detalles.map((d) => (
          <div key={d.label}>
            <dt className="text-sm text-fg-muted">{d.label}</dt>
            <dd className="font-medium text-fg">{d.valor}</dd>
          </div>
        ))}
      </dl>
      <Link href="/catalogo" className="text-sm font-medium text-primary hover:underline">
        Volver al catálogo
      </Link>
    </div>
  );
}
