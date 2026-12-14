import type { Metadata } from "next";
import { Suspense } from "react";
import { CalificarClient } from "@/components/admin/CalificarClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDataSource } from "@/lib/data-source";

export const metadata: Metadata = {
  title: "Calificar participaciones",
};

async function CalificarContent() {
  if (!(await isAdminAuthenticated())) {
    return null;
  }
  const initialData = await getDataSource().getSnapshot();
  return <CalificarClient initialData={initialData} />;
}

export default function AdminCalificarPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-fg-muted">Cargando módulo de calificación…</p>
      }
    >
      <CalificarContent />
    </Suspense>
  );
}
