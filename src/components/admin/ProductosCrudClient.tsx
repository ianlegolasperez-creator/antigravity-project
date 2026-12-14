"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertIcon, CheckIcon } from "@/components/icons";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import {
  actualizarProductoAction,
  crearProductoAction,
  eliminarProductoAction,
} from "@/lib/actions/admin-actions";
import { getDataSource, isDemoMode } from "@/lib/data-source";
import { etiquetaCategoria, formatPrecio } from "@/lib/format";
import type { DemoState, Producto } from "@/lib/types";
import { productoSchema } from "@/lib/validators";

const CATEGORIAS_SUGERIDAS = ["ia", "streaming", "recargas"] as const;

export function ProductosCrudClient({
  initialData,
}: {
  initialData: DemoState;
}) {
  const router = useRouter();
  const state = useDemoSnapshot(initialData);

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("ia");
  const [descripcion, setDescripcion] = useState("");
  const [precio, setPrecio] = useState("5.00");
  const [orden, setOrden] = useState(String(state.productos.length + 1));
  const [imagenUrl, setImagenUrl] = useState("");
  const [activo, setActivo] = useState(true);

  const [filtroCategoria, setFiltroCategoria] = useState<string>("todas");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const categoriasDisponibles = useMemo(() => {
    const set = new Set<string>(CATEGORIAS_SUGERIDAS);
    for (const prod of state.productos) {
      if (prod.categoria.trim()) {
        set.add(prod.categoria.trim());
      }
    }
    return Array.from(set);
  }, [state.productos]);

  const productosFiltrados = useMemo(() => {
    const base =
      filtroCategoria === "todas"
        ? state.productos
        : state.productos.filter((p) => p.categoria === filtroCategoria);
    return [...base].sort((a, b) => a.orden - b.orden);
  }, [state.productos, filtroCategoria]);

  function resetFormulario(nextOrden?: number) {
    setEditandoId(null);
    setNombre("");
    setCategoria("ia");
    setDescripcion("");
    setPrecio("5.00");
    setOrden(String(nextOrden ?? state.productos.length + 1));
    setImagenUrl("");
    setActivo(true);
  }

  function cargarEnFormulario(producto: Producto) {
    setErrorMsg(null);
    setFeedback(null);
    setEditandoId(producto.id);
    setNombre(producto.nombre);
    setCategoria(producto.categoria);
    setDescripcion(producto.descripcion ?? "");
    setPrecio(String(producto.precio));
    setOrden(String(producto.orden));
    setImagenUrl(producto.imagen_url ?? "");
    setActivo(producto.activo);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    const parsed = productoSchema.safeParse({
      nombre,
      categoria: categoria.trim().toLowerCase(),
      descripcion,
      precio,
      activo,
      orden,
      imagen_url: imagenUrl,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Revisa los datos del producto.",
      );
      return;
    }

    setGuardando(true);
    try {
      if (editandoId) {
        if (isDemoMode()) {
          await getDataSource().updateProducto(editandoId, parsed.data);
        } else {
          const res = await actualizarProductoAction(editandoId, parsed.data);
          if (!res.ok) {
            setErrorMsg(res.error);
            setGuardando(false);
            return;
          }
          router.refresh();
        }
        resetFormulario(state.productos.length + 1);
        setFeedback(`Producto «${parsed.data.nombre}» actualizado.`);
      } else {
        if (isDemoMode()) {
          await getDataSource().createProducto(parsed.data);
        } else {
          const res = await crearProductoAction(parsed.data);
          if (!res.ok) {
            setErrorMsg(res.error);
            setGuardando(false);
            return;
          }
          router.refresh();
        }
        resetFormulario(state.productos.length + 2);
        setFeedback(`Producto «${parsed.data.nombre}» añadido al catálogo.`);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo guardar el producto.",
      );
    } finally {
      setGuardando(false);
    }
  }

  async function handleToggleActivo(producto: Producto) {
    setErrorMsg(null);
    setFeedback(null);
    const payload = {
      nombre: producto.nombre,
      categoria: producto.categoria,
      descripcion: producto.descripcion,
      precio: producto.precio,
      activo: !producto.activo,
      orden: producto.orden,
      imagen_url: producto.imagen_url,
    };

    setOcupadoId(producto.id);
    try {
      if (isDemoMode()) {
        await getDataSource().updateProducto(producto.id, payload);
      } else {
        const res = await actualizarProductoAction(producto.id, payload);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setFeedback(
        `Producto «${producto.nombre}» ${payload.activo ? "activado en el catálogo" : "ocultado del catálogo"}.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "No se pudo cambiar el estado del producto.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  async function handleEliminar(producto: Producto) {
    setErrorMsg(null);
    setFeedback(null);
    setOcupadoId(producto.id);
    try {
      if (isDemoMode()) {
        await getDataSource().deleteProducto(producto.id);
      } else {
        const res = await eliminarProductoAction(producto.id);
        if (!res.ok) {
          setErrorMsg(res.error);
          setConfirmDeleteId(null);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      if (editandoId === producto.id) {
        resetFormulario();
      }
      setConfirmDeleteId(null);
      setFeedback(`Producto «${producto.nombre}» eliminado.`);
    } catch (err) {
      setConfirmDeleteId(null);
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo eliminar el producto.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-fg">
          Catálogo de productos
        </h1>
        <p className="text-sm text-fg-muted">
          Administra los productos disponibles para solicitud pública en IA,
          streaming, recargas u otras categorías.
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
        aria-labelledby="producto-form-heading"
        className="rounded-lg border border-border bg-surface p-5 sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="producto-form-heading"
            className="text-lg font-semibold text-fg"
          >
            {editandoId ? "Editar producto" : "Nuevo producto"}
          </h2>
          {editandoId ? (
            <button
              type="button"
              onClick={() => resetFormulario()}
              className="min-h-9 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-fg-muted hover:bg-surface-muted"
            >
              Cancelar edición
            </button>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="prod-nombre"
                className="block text-sm font-medium text-fg"
              >
                Nombre del producto
              </label>
              <input
                id="prod-nombre"
                type="text"
                required
                maxLength={80}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. ChatGPT Plus (1 mes)"
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prod-categoria"
                className="block text-sm font-medium text-fg"
              >
                Categoría
              </label>
              <input
                id="prod-categoria"
                list="prod-categorias-sugeridas"
                type="text"
                required
                maxLength={40}
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                placeholder="ia, streaming, recargas…"
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
              />
              <datalist id="prod-categorias-sugeridas">
                {categoriasDisponibles.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {CATEGORIAS_SUGERIDAS.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    aria-pressed={categoria.trim().toLowerCase() === sug}
                    onClick={() => setCategoria(sug)}
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                      categoria.trim().toLowerCase() === sug
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-surface-muted text-fg-muted hover:text-fg"
                    }`}
                  >
                    {etiquetaCategoria(sug)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="prod-descripcion"
              className="block text-sm font-medium text-fg"
            >
              Descripción (opcional)
            </label>
            <textarea
              id="prod-descripcion"
              rows={2}
              maxLength={400}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Detalle breve sobre vigencia, entrega o condiciones…"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="prod-precio"
                className="block text-sm font-medium text-fg"
              >
                Precio (USD)
              </label>
              <input
                id="prod-precio"
                type="number"
                min={0}
                step="0.01"
                required
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prod-orden"
                className="block text-sm font-medium text-fg"
              >
                Orden de aparición
              </label>
              <input
                id="prod-orden"
                type="number"
                min={0}
                step={1}
                value={orden}
                onChange={(e) => setOrden(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prod-imagen"
                className="block text-sm font-medium text-fg"
              >
                URL de imagen (opcional)
              </label>
              <input
                id="prod-imagen"
                type="url"
                value={imagenUrl}
                onChange={(e) => setImagenUrl(e.target.value)}
                placeholder="https://…"
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label
              htmlFor="prod-activo"
              className="inline-flex items-center gap-2 text-sm font-medium text-fg"
            >
              <input
                id="prod-activo"
                type="checkbox"
                checked={activo}
                onChange={(e) => setActivo(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              <span>Visible en el catálogo público</span>
            </label>

            <button
              type="submit"
              disabled={guardando}
              className="min-h-11 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
            >
              {guardando
                ? "Guardando…"
                : editandoId
                  ? "Guardar cambios"
                  : "Crear producto"}
            </button>
          </div>
        </form>
      </section>

      <section
        aria-labelledby="productos-listado-heading"
        className="space-y-4 rounded-lg border border-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2
            id="productos-listado-heading"
            className="text-lg font-semibold text-fg"
          >
            Productos registrados ({productosFiltrados.length})
          </h2>

          <div className="flex items-center gap-2">
            <label
              htmlFor="filtro-prod-categoria"
              className="text-xs font-medium text-fg-muted"
            >
              Categoría:
            </label>
            <select
              id="filtro-prod-categoria"
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
              className="min-h-10 rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            >
              <option value="todas">Todas las categorías</option>
              {categoriasDisponibles.map((cat) => (
                <option key={cat} value={cat}>
                  {etiquetaCategoria(cat)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {productosFiltrados.length === 0 ? (
          <p className="rounded-md bg-surface-muted p-6 text-center text-sm text-fg-muted">
            No hay productos en esta categoría.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {productosFiltrados.map((prod) => {
              const ocupado = ocupadoId === prod.id;
              const confirmando = confirmDeleteId === prod.id;

              return (
                <li
                  key={prod.id}
                  className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        {etiquetaCategoria(prod.categoria)}
                      </span>
                      <span className="font-semibold text-fg">
                        {prod.nombre}
                      </span>
                      <span className="font-mono text-sm font-semibold text-fg">
                        {formatPrecio(prod.precio)}
                      </span>
                      <span className="text-xs text-fg-muted">
                        · Orden {prod.orden}
                      </span>
                    </div>
                    {prod.descripcion ? (
                      <p className="break-words text-xs text-fg-muted">
                        {prod.descripcion}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prod.activo}
                      aria-label={`Visibilidad de ${prod.nombre}`}
                      disabled={ocupado}
                      onClick={() => handleToggleActivo(prod)}
                      className={`min-h-9 rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-60 ${
                        prod.activo
                          ? "border-success/40 bg-success/15 text-success"
                          : "border-border bg-surface-muted text-fg-muted"
                      }`}
                    >
                      {prod.activo ? "Activo" : "Inactivo"}
                    </button>

                    <button
                      type="button"
                      onClick={() => cargarEnFormulario(prod)}
                      className="min-h-9 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-muted"
                    >
                      Editar
                    </button>

                    {!confirmando ? (
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => {
                          setErrorMsg(null);
                          setConfirmDeleteId(prod.id);
                        }}
                        className="min-h-9 rounded-md border border-danger/30 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-60"
                      >
                        Eliminar
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => handleEliminar(prod)}
                          className="min-h-9 rounded-md bg-danger px-3 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                        >
                          Confirmar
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
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
