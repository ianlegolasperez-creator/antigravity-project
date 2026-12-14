import type { Metadata } from "next";
import { Suspense } from "react";
import { PerfilEditorClient } from "@/components/admin/PerfilEditorClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDataSource } from "@/lib/data-source";

export const metadata: Metadata = {
  title: "Editar Sobre mí",
};

async function AdminPerfilContent() {
  if (!(await isAdminAuthenticated())) {
    return null;
  }
  const initialData = await getDataSource().getSnapshot();
  return <PerfilEditorClient initialData={initialData} />;
}

export default function AdminPerfilPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-fg-muted">Cargando perfil…</p>}
    >
      <AdminPerfilContent />
    </Suspense>
  );
}
