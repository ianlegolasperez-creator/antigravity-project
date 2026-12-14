import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/rankings", label: "Rankings" },
  { href: "/alumnos", label: "Mi nota" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/sobre-mi", label: "Sobre mí" },
  { href: "/admin", label: "Zona del profe" },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-sm text-fg-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-medium text-fg">
          Aula <span className="font-normal text-fg-muted">— Evaluación, rankings y catálogo escolar</span>
        </p>
        <nav aria-label="Accesos rápidos del pie de página" className="flex flex-wrap gap-x-5 gap-y-2">
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-fg"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
