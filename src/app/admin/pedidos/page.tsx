import type { Metadata } from "next";
import { Suspense } from "react";
import { PedidosInboxClient } from "@/components/admin/PedidosInboxClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDataSource } from "@/lib/data-source";

export const metadata: Metadata = {
  title: "Bandeja de pedidos",
};

async function AdminPedidosContent() {
  if (!(await isAdminAuthenticated())) {
    return null;
  }
  const initialData = await getDataSource().getSnapshot();
  return <PedidosInboxClient initialData={initialData} />;
}

export default function AdminPedidosPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-fg-muted">Cargando bandeja de pedidos…</p>
      }
    >
      <AdminPedidosContent />
    </Suspense>
  );
}
