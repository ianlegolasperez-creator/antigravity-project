"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { DemoBadge } from "@/components/DemoBadge";
import { CloseIcon, MenuIcon, ShieldIcon, StarIcon } from "@/components/icons";

const NAV_LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/rankings", label: "Rankings" },
  { href: "/alumnos", label: "Mi nota" },
  { href: "/sobre-mi", label: "Sobre mí" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/admin", label: "Profe" },
] as const;

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md text-base font-semibold tracking-tight text-fg"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-fg">
              <StarIcon className="h-4 w-4" />
            </span>
            <span>Aula</span>
          </Link>
          <DemoBadge />
        </div>

        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            const isAdmin = item.href === "/admin";

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-fg-muted hover:bg-surface-muted hover:text-fg"
                }`}
              >
                {isAdmin && <ShieldIcon className="h-4 w-4" />}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="menu-movil"
          aria-label={menuOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface text-fg transition-colors hover:bg-surface-muted md:hidden"
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="menu-movil"
          aria-label="Navegación móvil"
          className="border-t border-border bg-surface px-4 py-3 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = isActiveRoute(pathname, item.href);
              const isAdmin = item.href === "/admin";

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-fg-muted hover:bg-surface-muted hover:text-fg"
                    }`}
                  >
                    {isAdmin && <ShieldIcon className="h-4 w-4" />}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
