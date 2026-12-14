"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CloseIcon } from "@/components/icons";
import { crearPedidoPublicoAction } from "@/lib/actions/pedido-public-actions";
import { getDataSource, isDemoMode } from "@/lib/data-source";
import { etiquetaCategoria, formatPrecio } from "@/lib/format";
import type { Producto } from "@/lib/types";
import { createPedidoSchema } from "@/lib/validators";

export function OrderRequestModal({
  producto,
  onClose,
}: {
  producto: Producto;
  onClose: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [cantidad, setCantidad] = useState("1");
  const [alias, setAlias] = useState("");
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsed = createPedidoSchema.safeParse({
      producto_id: producto.id,
      cantidad,
      alias_alumno: alias,
      nota,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos ingresados");
      return;
    }

    setEnviando(true);
    try {
      if (isDemoMode()) {
        const pedido = await getDataSource().createPedido(parsed.data);
        router.push(`/pedido/${pedido.id}`);
      } else {
        const res = await crearPedidoPublicoAction(parsed.data);
        if (!res.ok) {
          setError(res.error);
          setEnviando(false);
          return;
        }
        router.push(`/pedido/${res.data.id}`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo enviar la solicitud",
      );
      setEnviando(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="solicitud-titulo"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-border bg-surface p-0 text-fg backdrop:bg-fg/50"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5" noValidate>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="solicitud-titulo" className="text-lg font-semibold">
              Solicitar {producto.nombre}
            </h2>
            <p className="text-sm text-fg-muted">
              {etiquetaCategoria(producto.categoria)} ·{" "}
              {formatPrecio(producto.precio)} c/u
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Cerrar solicitud"
            className="rounded-md p-1.5 text-fg-muted hover:bg-surface-muted"
          >
            <CloseIcon />
          </button>
        </div>

        <p className="rounded-md bg-surface-muted p-3 text-sm text-fg-muted">
          Esto es una solicitud, no un pago. El profesor la revisará y verás su
          estado con tu alias.
        </p>

        <div className="space-y-1">
          <label htmlFor="pedido-cantidad" className="text-sm font-medium">
            Cantidad
          </label>
          <input
            id="pedido-cantidad"
            type="number"
            min={1}
            max={99}
            step={1}
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            className="w-full rounded-md border border-border bg-surface px-3 py-2"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="pedido-alias" className="text-sm font-medium">
            Tu nombre o alias
          </label>
          <input
            id="pedido-alias"
            type="text"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            required
            autoComplete="off"
            className="w-full rounded-md border border-border bg-surface px-3 py-2"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="pedido-nota" className="text-sm font-medium">
            Nota (opcional)
          </label>
          <textarea
            id="pedido-nota"
            rows={3}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            className="w-full rounded-md border border-border bg-surface px-3 py-2"
          />
        </div>

        {error ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-surface-muted"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={enviando}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-fg disabled:opacity-60"
          >
            {enviando ? "Enviando…" : "Enviar solicitud"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
