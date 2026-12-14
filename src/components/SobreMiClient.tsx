"use client";

import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import type { DemoState } from "@/lib/types";

function esUrlHttp(valor: unknown): valor is string {
  if (typeof valor !== "string") return false;
  try {
    const u = new URL(valor);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");
}

function ChipSection({ titulo, items }: { titulo: string; items: string[] }) {
  return (
    <section
      aria-label={titulo}
      className="rounded-lg border border-border bg-surface p-5"
    >
      <h2 className="mb-3 text-lg font-semibold text-fg">{titulo}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-fg-muted">Aún no hay nada por aquí.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li
              key={item}
              className="rounded-full bg-accent/10 px-3 py-1 text-sm font-medium text-accent"
            >
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function SobreMiClient({ initialData }: { initialData: DemoState }) {
  const { perfilProfesor: perfil } = useDemoSnapshot(initialData);
  const galeriaRaw = perfil.extra?.galeria;
  const galeria = Array.isArray(galeriaRaw) ? galeriaRaw.filter(esUrlHttp) : [];

  return (
    <div className="space-y-6">
      <section className="flex flex-col items-center gap-5 rounded-lg border border-border bg-surface p-6 text-center sm:flex-row sm:text-left">
        {perfil.foto_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={perfil.foto_url}
            alt={`Foto de ${perfil.nombre}`}
            loading="lazy"
            decoding="async"
            className="h-28 w-28 rounded-full border border-border object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-primary text-3xl font-bold text-primary-fg"
          >
            {iniciales(perfil.nombre)}
          </div>
        )}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-fg">
            {perfil.nombre}
          </h1>
          <p className="whitespace-pre-line leading-relaxed text-fg-muted">
            {perfil.bio}
          </p>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <ChipSection titulo="Pasiones" items={perfil.pasiones} />
        <ChipSection titulo="Hobbies" items={perfil.hobbies} />
        <ChipSection titulo="Juegos que me gustan" items={perfil.juegos} />
      </div>

      {galeria.length > 0 ? (
        <section aria-labelledby="galeria-titulo" className="space-y-3">
          <h2 id="galeria-titulo" className="text-lg font-semibold text-fg">
            Galería
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {galeria.map((url, i) => (
              <li key={`${url}-${i}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Imagen ${i + 1} de la galería`}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square w-full rounded-lg border border-border object-cover"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
