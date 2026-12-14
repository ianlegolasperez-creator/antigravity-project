import Link from "next/link";
import { Suspense } from "react";
import { HomeClient } from "@/components/HomeClient";
import { getDataSource } from "@/lib/data-source";
import {
  ArrowRightIcon,
  SearchIcon,
  ShieldIcon,
  ShoppingBagIcon,
  TrophyIcon,
  UserIcon,
} from "@/components/icons";

const PILLARS = [
  {
    title: "Evaluación y Rankings",
    description:
      "Consulta los puestos por alumno, grupo y salón con filtros temporales y busca tu ficha personal de participaciones.",
    icon: TrophyIcon,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    title: "Sobre mí",
    description:
      "Conoce al profesor más allá de la clase: pasiones, hobbies, juegos favoritos e historia personal.",
    icon: UserIcon,
    accentClass: "bg-accent/10 text-accent",
  },
  {
    title: "Catálogo de solicitudes",
    description:
      "Explora productos de IA, streaming y recargas, envía tu solicitud y sigue el estado de tu pedido por alias.",
    icon: ShoppingBagIcon,
    accentClass: "bg-success/10 text-success",
  },
] as const;

const QUICK_ACCESS = [
  {
    href: "/rankings",
    title: "Rankings de la clase",
    description: "Top general, por salón y por grupo según puntos acumulados.",
    icon: TrophyIcon,
  },
  {
    href: "/alumnos",
    title: "Mi nota",
    description: "Busca tu nombre para ver tu total, promedio e historial.",
    icon: SearchIcon,
  },
  {
    href: "/sobre-mi",
    title: "Sobre mí",
    description: "Perfil personal del profesor, intereses y pasatiempos.",
    icon: UserIcon,
  },
  {
    href: "/catalogo",
    title: "Catálogo",
    description: "Solicita productos de IA, streaming o recargas sin registro.",
    icon: ShoppingBagIcon,
  },
  {
    href: "/admin",
    title: "Zona del profesor",
    description: "Califica participaciones, gestiona alumnos, pedidos y perfil.",
    icon: ShieldIcon,
  },
] as const;

async function HomeDynamic() {
  const initialData = await getDataSource().getSnapshot();
  return <HomeClient initialData={initialData} />;
}

export default function HomePage() {
  return (
    <div className="flex flex-col gap-10">
      <section className="rounded-lg border border-border bg-surface p-6 sm:p-10">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Plataforma escolar pública
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            Aula: evaluación, rankings y catálogo en un solo lugar
          </h1>
          <p className="text-base leading-relaxed text-fg-muted sm:text-lg">
            Consulta el estado de la clase en tiempo real, revisa tu historial de
            participaciones, conoce al profesor y envía solicitudes desde el
            catálogo sin necesidad de crear una cuenta.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/rankings"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-fg transition-opacity hover:opacity-90"
            >
              Ver rankings
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link
              href="/alumnos"
              className="inline-flex items-center gap-2 rounded-md border border-border bg-surface-muted px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-border/50"
            >
              Buscar mi nota
            </Link>
          </div>
        </div>
      </section>

      <Suspense
        fallback={<p className="text-fg-muted">Cargando resumen de la clase…</p>}
      >
        <HomeDynamic />
      </Suspense>

      <section aria-labelledby="pilares-heading" className="space-y-4">
        <h2 id="pilares-heading" className="text-xl font-semibold text-fg">
          Los tres pilares de Aula
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5"
              >
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-md ${pillar.accentClass}`}
                >
                  <Icon />
                </div>
                <h3 className="text-base font-semibold text-fg">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-fg-muted">
                  {pillar.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="accesos-heading" className="space-y-4">
        <h2 id="accesos-heading" className="text-xl font-semibold text-fg">
          Accesos directos
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_ACCESS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between gap-4 rounded-lg border border-border bg-surface p-5 transition-colors hover:border-primary/50 hover:bg-surface-muted/40"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-primary">
                    <Icon />
                    <ArrowRightIcon className="h-4 w-4 text-fg-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                  <h3 className="text-base font-semibold text-fg">
                    {item.title}
                  </h3>
                  <p className="text-sm text-fg-muted">{item.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
