"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, ShieldIcon } from "@/components/icons";
import { loginAdminAction } from "@/lib/actions/auth-actions";

export function AdminPinGate({ isDemo }: { isDemo: boolean }) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!pin.trim()) {
      setError("Ingresa el PIN de profesor para acceder.");
      return;
    }

    setEnviando(true);
    try {
      const result = await loginAdminAction(pin);
      if (!result.ok) {
        setError(result.error);
        setEnviando(false);
        return;
      }
      setPin("");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo verificar el PIN. Inténtalo de nuevo.",
      );
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <section
        aria-labelledby="pin-gate-heading"
        className="space-y-6 rounded-lg border border-border bg-surface p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <ShieldIcon className="h-5 w-5" />
          </span>
          <div className="space-y-1">
            <h1
              id="pin-gate-heading"
              className="text-2xl font-bold tracking-tight text-fg"
            >
              Zona del profesor
            </h1>
            <p className="text-sm text-fg-muted">
              Ingresa tu PIN de administrador para calificar participaciones y
              gestionar el aula.
            </p>
          </div>
        </div>

        {isDemo ? (
          <div
            role="note"
            className="rounded-md border border-border bg-surface-muted p-3 text-xs leading-relaxed text-fg-muted"
          >
            <strong className="font-semibold text-fg">Modo demo activo:</strong>{" "}
            si no definiste la variable de entorno{" "}
            <code className="font-mono text-fg">ADMIN_PIN</code>, el PIN de
            desarrollo por defecto es{" "}
            <code className="font-mono font-semibold text-fg">1234</code>.
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="admin-pin-input"
              className="block text-sm font-medium text-fg"
            >
              PIN de administrador
            </label>
            <input
              id="admin-pin-input"
              name="pin"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              required
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              aria-invalid={error ? "true" : "false"}
              aria-describedby={error ? "admin-pin-error" : undefined}
              placeholder="••••"
              className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-base text-fg"
            />
          </div>

          {error ? (
            <div
              id="admin-pin-error"
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-2 rounded-md bg-danger/10 px-3 py-2.5 text-sm font-medium text-danger"
            >
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
            >
              Volver al inicio
            </Link>
            <button
              type="submit"
              disabled={enviando}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-fg transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {enviando ? "Verificando…" : "Entrar"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
