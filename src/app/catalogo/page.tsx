import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogoClient } from "@/components/CatalogoClient";
import { getDataSource } from "@/lib/data-source";

export const metadata: Metadata = { title: "Catálogo" };

async function CatalogoContent() {
  const initialData = await getDataSource().getSnapshot();
  return <CatalogoClient initialData={initialData} />;
}

export default function CatalogoPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-fg">Catálogo</h1>
        <p className="text-fg-muted">
          Elige un producto y envía tu solicitud. No hay pagos en línea: el
          profesor gestiona cada pedido.
        </p>
      </header>
      <Suspense fallback={<p className="text-fg-muted">Cargando catálogo…</p>}>
        <CatalogoContent />
      </Suspense>
    </div>
  );
}
