import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductosCrudClient } from "@/components/admin/ProductosCrudClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDataSource } from "@/lib/data-source";

export const metadata: Metadata = {
  title: "Catálogo de productos",
};

async function AdminProductosContent() {
  if (!(await isAdminAuthenticated())) {
    return null;
  }
  const initialData = await getDataSource().getSnapshot();
  return <ProductosCrudClient initialData={initialData} />;
}

export default function AdminProductosPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-fg-muted">Cargando productos del catálogo…</p>
      }
    >
      <AdminProductosContent />
    </Suspense>
  );
}
