import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SalonBoardClient } from "@/components/SalonBoardClient";
import { getDataSource } from "@/lib/data-source";

async function SalonContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const initialData = await getDataSource().getSnapshot();
  const salon = initialData.salones.find((s) => s.id === id);
  if (!salon) notFound();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-fg">
          {salon.nombre}
        </h1>
        <p className="text-fg-muted">
          Puntos acumulados por grupo y alumno.
        </p>
      </header>
      <SalonBoardClient salonId={id} initialData={initialData} />
    </div>
  );
}

export default function SalonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-fg-muted">Cargando salón…</p>}>
      <SalonContent params={params} />
    </Suspense>
  );
}
