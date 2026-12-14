import { Suspense } from "react";
import type { Metadata } from "next";
import { AlumnosSearchClient } from "@/components/AlumnosSearchClient";
import { getDataSource } from "@/lib/data-source";

export const metadata: Metadata = { title: "Mi nota" };

type SearchParams = Promise<{ q?: string | string[]; id?: string | string[] }>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function AlumnosContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const initialData = await getDataSource().getSnapshot();
  const q = first(sp.q);
  const id = first(sp.id);
  return (
    <AlumnosSearchClient
      key={`${q}|${id}`}
      initialData={initialData}
      initialQuery={q}
      initialId={id}
    />
  );
}

export default function AlumnosPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-fg">Mi nota</h1>
        <p className="text-fg-muted">
          Consulta tu ficha con total, promedio e historial de puntuaciones.
        </p>
      </header>
      <Suspense fallback={<p className="text-fg-muted">Cargando buscador…</p>}>
        <AlumnosContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
