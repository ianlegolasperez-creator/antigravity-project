import { Suspense } from "react";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDataSource } from "@/lib/data-source";

async function AdminDashboardContent() {
  if (!(await isAdminAuthenticated())) {
    return null;
  }
  const initialData = await getDataSource().getSnapshot();
  const todayUtcDate = new Date().toISOString().slice(0, 10);
  return (
    <AdminDashboardClient
      initialData={initialData}
      todayUtcDate={todayUtcDate}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-fg-muted">Cargando panel…</p>}
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
