import { Suspense } from "react";
import type { Metadata } from "next";
import { RankingsClient } from "@/components/RankingsClient";
import { getDataSource } from "@/lib/data-source";

export const metadata: Metadata = { title: "Rankings" };

async function RankingsContent() {
  const initialData = await getDataSource().getSnapshot();
  return <RankingsClient initialData={initialData} />;
}

export default function RankingsPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-fg">Rankings</h1>
        <p className="text-fg-muted">
          Puestos por puntos acumulados. Filtra por periodo y categoría.
        </p>
      </header>
      <Suspense
        fallback={<p className="text-fg-muted">Cargando rankings…</p>}
      >
        <RankingsContent />
      </Suspense>
    </div>
  );
}
