"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { PublishChangesButton } from "@/components/admin/PublishChangesButton";
import { ShieldIcon } from "@/components/icons";
import { logoutAdminAction } from "@/lib/actions/auth-actions";

const ADMIN_LINKS = [
  { href: "/admin", label: "Panel" },
  { href: "/admin/calificar", label: "Calificar" },
  { href: "/admin/alumnos", label: "Alumnos y salones" },
  { href: "/admin/productos", label: "Productos" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/perfil", label: "Sobre mí" },
] as const;

function isAdminLinkActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [cerrando, setCerrando] = useState(false);

  async function handleLogout() {
    setCerrando(true);
    try {
      await logoutAdminAction();
      router.refresh();
    } finally {
      setCerrando(false);
    }
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3 sm:items-center">
        <div className="flex items-center gap-2 text-sm font-semibold text-fg">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <ShieldIcon className="h-4 w-4" />
          </span>
          <span>Zona del profesor</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PublishChangesButton />
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-md border border-border px-3 py-1.5 text-xs font-medium text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
          >
            Ver sitio público
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={cerrando}
            className="inline-flex min-h-10 items-center rounded-md border border-danger/30 bg-danger/10 px-3 py-1.5 text-xs font-semibold text-danger transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {cerrando ? "Saliendo…" : "Cerrar sesión"}
          </button>
        </div>
      </div>

      <nav
        aria-label="Secciones de administración"
        className="mt-3 flex flex-wrap gap-1.5"
      >
        {ADMIN_LINKS.map((item) => {
          const active = isAdminLinkActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary text-primary-fg"
                  : "text-fg-muted hover:bg-surface-muted hover:text-fg"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
