"use client";

import Link from "next/link";
import { useState } from "react";
import { OrderRequestModal } from "@/components/OrderRequestModal";
import { ProductCard } from "@/components/ProductCard";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import { SearchIcon } from "@/components/icons";
import { etiquetaCategoria, normalizarTexto } from "@/lib/format";
import type { DemoState, Producto } from "@/lib/types";

const TODOS = "todos";
const BASE_CATEGORIAS = ["ia", "streaming", "recargas"];

export function CatalogoClient({ initialData }: { initialData: DemoState }) {
  const data = useDemoSnapshot(initialData);
  const [categoria, setCategoria] = useState(TODOS);
  const [busqueda, setBusqueda] = useState("");
  const [seleccionado, setSeleccionado] = useState<Producto | null>(null);
  const [alias, setAlias] = useState("");

  const activos = data.productos
    .filter((p) => p.activo)
    .sort((a, b) => a.orden - b.orden);

  const extras = [
    ...new Set(
      activos
        .map((p) => p.categoria.toLowerCase())
        .filter((c) => !BASE_CATEGORIAS.includes(c)),
    ),
  ];
  const categorias = [TODOS, ...BASE_CATEGORIAS, ...extras];

  const q = normalizarTexto(busqueda);
  const visibles = activos.filter((p) => {
    if (categoria !== TODOS && p.categoria.toLowerCase() !== categoria) {
      return false;
    }
    if (!q) return true;
    return (
      normalizarTexto(p.nombre).includes(q) ||
      normalizarTexto(p.descripcion ?? "").includes(q)
    );
  });

  const aliasNorm = normalizarTexto(alias);
  const misPedidos = aliasNorm
    ? data.pedidos
        .filter((p) => normalizarTexto(p.alias_alumno) === aliasNorm)
        .sort((a, b) => Date.parse(b.creado_en) - Date.parse(a.creado_en))
        .slice(0, 10)
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1">
          <label htmlFor="catalogo-buscar" className="text-sm font-medium text-fg">
            Buscar producto
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-fg-muted" />
            <input
              id="catalogo-buscar"
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-md border border-border bg-surface py-2.5 pr-3 pl-9"
            />
          </div>
        </div>
        <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-2">
          {categorias.map((c) => {
            const activo = c === categoria;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={activo}
                onClick={() => setCategoria(c)}
                className={`rounded-md border px-3 py-2 text-sm font-medium ${
                  activo
                    ? "border-primary bg-primary text-primary-fg"
                    : "border-border bg-surface text-fg hover:bg-surface-muted"
                }`}
              >
                {c === TODOS ? "Todos" : etiquetaCategoria(c)}
              </button>
            );
          })}
        </div>
      </div>

      {visibles.length === 0 ? (
        <p role="status" className="rounded-lg border border-border bg-surface p-6 text-fg-muted">
          No hay productos que coincidan con tu búsqueda.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibles.map((p) => (
            <li key={p.id}>
              <ProductCard producto={p} onSolicitar={setSeleccionado} />
            </li>
          ))}
        </ul>
      )}

      <section
        aria-labelledby="mis-solicitudes-titulo"
        className="space-y-3 rounded-lg border border-border bg-surface p-5"
      >
        <h2 id="mis-solicitudes-titulo" className="text-lg font-semibold text-fg">
          Consultar mis solicitudes
        </h2>
        <div className="space-y-1">
          <label htmlFor="consulta-alias" className="text-sm font-medium text-fg">
            Tu nombre o alias
          </label>
          <input
            id="consulta-alias"
            type="text"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            autoComplete="off"
            className="w-full max-w-sm rounded-md border border-border bg-surface px-3 py-2"
          />
        </div>
        {aliasNorm && misPedidos.length === 0 ? (
          <p role="status" className="text-sm text-fg-muted">
            No encontramos solicitudes con ese alias.
          </p>
        ) : null}
        {misPedidos.length > 0 ? (
          <ul className="divide-y divide-border">
            {misPedidos.map((p) => {
              const prod = data.productos.find((x) => x.id === p.producto_id);
              return (
                <li key={p.id} className="py-2">
                  <Link
                    href={`/pedido/${p.id}`}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    {prod?.nombre ?? "Producto"} × {p.cantidad}
                  </Link>
                  <span className="ml-2 text-xs text-fg-muted">
                    {p.estado.replace("_", " ")}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      {seleccionado ? (
        <OrderRequestModal
          key={seleccionado.id}
          producto={seleccionado}
          onClose={() => setSeleccionado(null)}
        />
      ) : null}
    </div>
  );
}
