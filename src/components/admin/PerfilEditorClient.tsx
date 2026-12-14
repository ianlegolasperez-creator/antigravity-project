"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertIcon, CheckIcon, CloseIcon } from "@/components/icons";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import { actualizarPerfilProfesorAction } from "@/lib/actions/admin-actions";
import { getDataSource, isDemoMode } from "@/lib/data-source";
import type { DemoState, PerfilProfesor } from "@/lib/types";
import { perfilProfesorSchema } from "@/lib/validators";

interface PerfilDraft {
  nombre: string;
  bio: string;
  pasiones: string[];
  hobbies: string[];
  juegos: string[];
  fotoUrl: string;
  galeria: string[];
}

function esUrlHttpValida(valor: string): boolean {
  try {
    const parsed = new URL(valor);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function extraerGaleria(perfil: PerfilProfesor): string[] {
  const raw = perfil.extra?.galeria;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is string => typeof item === "string" && esUrlHttpValida(item),
  );
}

function perfilToDraft(perfil: PerfilProfesor): PerfilDraft {
  return {
    nombre: perfil.nombre,
    bio: perfil.bio,
    pasiones: [...perfil.pasiones],
    hobbies: [...perfil.hobbies],
    juegos: [...perfil.juegos],
    fotoUrl: perfil.foto_url ?? "",
    galeria: extraerGaleria(perfil),
  };
}

function TagListEditor({
  id,
  label,
  placeholder,
  items,
  onAdd,
  onRemove,
}: {
  id: string;
  label: string;
  placeholder: string;
  items: string[];
  onAdd: (item: string) => void;
  onRemove: (index: number) => void;
}) {
  const [inputVal, setInputVal] = useState("");

  function handleAgregar() {
    const trimmed = inputVal.trim();
    if (!trimmed) return;
    if (!items.includes(trimmed)) {
      onAdd(trimmed);
    }
    setInputVal("");
  }

  return (
    <div className="space-y-2 rounded-md border border-border bg-surface-muted/50 p-4">
      <label htmlFor={id} className="block text-sm font-semibold text-fg">
        {label} ({items.length}/20)
      </label>

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          maxLength={80}
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAgregar();
            }
          }}
          placeholder={placeholder}
          className="min-h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
        />
        <button
          type="button"
          disabled={items.length >= 20 || !inputVal.trim()}
          onClick={handleAgregar}
          className="min-h-10 shrink-0 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-fg hover:bg-surface-muted disabled:opacity-50"
        >
          Añadir
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-fg-muted">Sin elementos agregados aún.</p>
      ) : (
        <ul className="flex flex-wrap gap-2 pt-1">
          {items.map((item, index) => (
            <li
              key={`${item}-${index}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 py-1 pr-1.5 pl-3 text-xs font-medium text-accent"
            >
              <span className="break-all">{item}</span>
              <button
                type="button"
                onClick={() => onRemove(index)}
                aria-label={`Quitar ${item} de ${label}`}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-accent/20"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function PerfilEditorClient({
  initialData,
}: {
  initialData: DemoState;
}) {
  const router = useRouter();
  const state = useDemoSnapshot(initialData);

  const baseValues = useMemo(
    () => perfilToDraft(state.perfilProfesor),
    [state.perfilProfesor],
  );

  const [draft, setDraft] = useState<PerfilDraft | null>(null);
  const [nuevaGaleriaUrl, setNuevaGaleriaUrl] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const values = draft ?? baseValues;

  function patchDraft(partial: Partial<PerfilDraft>) {
    setFeedback(null);
    setDraft((prev) => ({ ...(prev ?? baseValues), ...partial }));
  }

  function handleAgregarGaleria() {
    setErrorMsg(null);
    const clean = nuevaGaleriaUrl.trim();
    if (!clean) return;
    if (!esUrlHttpValida(clean)) {
      setErrorMsg(
        "La URL de la galería debe comenzar con http:// o https://.",
      );
      return;
    }
    if (!values.galeria.includes(clean)) {
      patchDraft({ galeria: [...values.galeria, clean] });
    }
    setNuevaGaleriaUrl("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    for (const url of values.galeria) {
      if (!esUrlHttpValida(url)) {
        setErrorMsg(`URL inválida en la galería: ${url}`);
        return;
      }
    }

    const extraActualizado: Record<string, unknown> = {
      ...(state.perfilProfesor.extra ?? {}),
      galeria: values.galeria,
    };

    const parsed = perfilProfesorSchema.safeParse({
      nombre: values.nombre,
      bio: values.bio,
      pasiones: values.pasiones,
      hobbies: values.hobbies,
      juegos: values.juegos,
      foto_url: values.fotoUrl,
      extra: extraActualizado,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Revisa los datos del perfil.",
      );
      return;
    }

    setGuardando(true);
    try {
      if (isDemoMode()) {
        await getDataSource().updatePerfilProfesor(parsed.data);
      } else {
        const res = await actualizarPerfilProfesorAction(parsed.data);
        if (!res.ok) {
          setErrorMsg(res.error);
          setGuardando(false);
          return;
        }
        router.refresh();
      }
      setDraft(null);
      setFeedback("Perfil «Sobre mí» guardado y publicado correctamente.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar el perfil.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-fg">
            Editar «Sobre mí»
          </h1>
          <p className="text-sm text-fg-muted">
            Personaliza la información pública que tus alumnos ven en tu espacio
            personal sin necesidad de redesplegar.
          </p>
        </div>

        <Link
          href="/sobre-mi"
          className="inline-flex min-h-10 items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-xs font-semibold text-fg hover:bg-surface-muted"
        >
          Ver página «Sobre mí»
        </Link>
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

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-lg border border-border bg-surface p-5 sm:p-6"
        noValidate
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="perfil-nombre"
              className="block text-sm font-medium text-fg"
            >
              Nombre visible
            </label>
            <input
              id="perfil-nombre"
              type="text"
              required
              maxLength={80}
              value={values.nombre}
              onChange={(e) => patchDraft({ nombre: e.target.value })}
              className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="perfil-foto-url"
              className="block text-sm font-medium text-fg"
            >
              URL de foto de perfil (opcional)
            </label>
            <input
              id="perfil-foto-url"
              type="url"
              value={values.fotoUrl}
              onChange={(e) => patchDraft({ fotoUrl: e.target.value })}
              placeholder="https://…"
              className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="perfil-bio"
            className="block text-sm font-medium text-fg"
          >
            Biografía / presentación ({values.bio.length}/2000)
          </label>
          <textarea
            id="perfil-bio"
            rows={5}
            required
            maxLength={2000}
            value={values.bio}
            onChange={(e) => patchDraft({ bio: e.target.value })}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm leading-relaxed text-fg"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <TagListEditor
            id="perfil-pasiones-input"
            label="Pasiones"
            placeholder="Ej. Enseñar con retos…"
            items={values.pasiones}
            onAdd={(item) =>
              patchDraft({ pasiones: [...values.pasiones, item] })
            }
            onRemove={(idx) =>
              patchDraft({
                pasiones: values.pasiones.filter((_, i) => i !== idx),
              })
            }
          />

          <TagListEditor
            id="perfil-hobbies-input"
            label="Hobbies"
            placeholder="Ej. Ajedrez rápido…"
            items={values.hobbies}
            onAdd={(item) => patchDraft({ hobbies: [...values.hobbies, item] })}
            onRemove={(idx) =>
              patchDraft({
                hobbies: values.hobbies.filter((_, i) => i !== idx),
              })
            }
          />

          <TagListEditor
            id="perfil-juegos-input"
            label="Juegos favoritos"
            placeholder="Ej. Minecraft, Zelda…"
            items={values.juegos}
            onAdd={(item) => patchDraft({ juegos: [...values.juegos, item] })}
            onRemove={(idx) =>
              patchDraft({
                juegos: values.juegos.filter((_, i) => i !== idx),
              })
            }
          />
        </div>

        <div className="space-y-3 rounded-md border border-border bg-surface-muted/50 p-4">
          <label
            htmlFor="perfil-galeria-input"
            className="block text-sm font-semibold text-fg"
          >
            Galería de fotos (URLs opcionales)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="perfil-galeria-input"
              type="url"
              value={nuevaGaleriaUrl}
              onChange={(e) => setNuevaGaleriaUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAgregarGaleria();
                }
              }}
              placeholder="https://ejemplo.com/foto.jpg"
              className="min-h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            />
            <button
              type="button"
              disabled={!nuevaGaleriaUrl.trim()}
              onClick={handleAgregarGaleria}
              className="min-h-10 shrink-0 rounded-md border border-border bg-surface px-4 py-1.5 text-xs font-semibold text-fg hover:bg-surface-muted disabled:opacity-50"
            >
              Añadir imagen
            </button>
          </div>

          {values.galeria.length === 0 ? (
            <p className="text-xs text-fg-muted">
              Aún no hay imágenes en la galería. Si la dejas vacía, la sección
              de galería no se mostrará en la página pública.
            </p>
          ) : (
            <ul className="space-y-2 pt-1">
              {values.galeria.map((url, idx) => (
                <li
                  key={`${url}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs"
                >
                  <span className="min-w-0 truncate font-mono text-fg">
                    {url}
                  </span>
                  <button
                    type="button"
                    aria-label={`Quitar imagen ${idx + 1} de la galería`}
                    onClick={() =>
                      patchDraft({
                        galeria: values.galeria.filter((_, i) => i !== idx),
                      })
                    }
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-danger hover:bg-danger/10"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
          {draft ? (
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setErrorMsg(null);
              }}
              className="min-h-11 rounded-md border border-border px-4 py-2 text-sm font-medium text-fg-muted hover:bg-surface-muted"
            >
              Descartar cambios
            </button>
          ) : null}

          <button
            type="submit"
            disabled={guardando}
            className="min-h-11 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
          >
            {guardando ? "Guardando…" : "Guardar perfil"}
          </button>
        </div>
      </form>
    </div>
  );
}
