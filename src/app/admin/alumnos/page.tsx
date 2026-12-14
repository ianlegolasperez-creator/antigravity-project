import type { Metadata } from "next";
import { Suspense } from "react";
import { AlumnosCrudClient } from "@/components/admin/AlumnosCrudClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDataSource } from "@/lib/data-source";

export const metadata: Metadata = {
  title: "Salones, grupos y alumnos",
};

async function AdminAlumnosContent() {
  if (!(await isAdminAuthenticated())) {
    return null;
  }
  const initialData = await getDataSource().getSnapshot();
  return <AlumnosCrudClient initialData={initialData} />;
}

export default function AdminAlumnosPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-fg-muted">
          Cargando salones, grupos y alumnos…
        </p>
      }
    >
      <AdminAlumnosContent />
    </Suspense>
  );
}
