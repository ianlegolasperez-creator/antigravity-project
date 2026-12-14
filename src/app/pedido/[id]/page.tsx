import { Suspense } from "react";
import { PedidoStatusClient } from "@/components/PedidoStatusClient";
import { getDataSource } from "@/lib/data-source";

async function PedidoContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const initialData = await getDataSource().getSnapshot();
  return <PedidoStatusClient pedidoId={id} initialData={initialData} />;
}

export default function PedidoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-fg-muted">Cargando solicitud…</p>}>
      <PedidoContent params={params} />
    </Suspense>
  );
}
