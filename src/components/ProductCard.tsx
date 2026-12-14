import { formatPrecio, etiquetaCategoria } from "@/lib/format";
import type { Producto } from "@/lib/types";

export function ProductCard({
  producto,
  onSolicitar,
}: {
  producto: Producto;
  onSolicitar: (producto: Producto) => void;
}) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface">
      {producto.imagen_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={producto.imagen_url}
          alt={`Imagen de ${producto.nombre}`}
          loading="lazy"
          decoding="async"
          className="aspect-video w-full object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex aspect-video w-full items-center justify-center bg-surface-muted text-sm font-semibold text-fg-muted"
        >
          {etiquetaCategoria(producto.categoria)}
        </div>
      )}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <span className="w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
          {etiquetaCategoria(producto.categoria)}
        </span>
        <h3 className="text-base font-semibold text-fg">{producto.nombre}</h3>
        {producto.descripcion ? (
          <p className="flex-1 text-sm text-fg-muted">{producto.descripcion}</p>
        ) : (
          <div className="flex-1" />
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="text-lg font-bold text-fg">
            {formatPrecio(producto.precio)}
          </span>
          <button
            type="button"
            onClick={() => onSolicitar(producto)}
            aria-label={`Solicitar ${producto.nombre}`}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-fg transition-opacity hover:opacity-90"
          >
            Solicitar
          </button>
        </div>
      </div>
    </article>
  );
}
