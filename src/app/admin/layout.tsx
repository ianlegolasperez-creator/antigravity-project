import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminPinGate } from "@/components/admin/AdminPinGate";
import { isAdminAuthenticated } from "@/lib/auth";
import { isDemoMode } from "@/lib/data-source";

export const metadata: Metadata = {
  title: "Zona del profesor",
};

async function AdminAuthBoundary({
  children,
}: {
  children: React.ReactNode;
}) {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    return <AdminPinGate isDemo={isDemoMode()} />;
  }

  return (
    <div className="space-y-6">
      <AdminNav />
      <div>{children}</div>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <p className="py-8 text-sm text-fg-muted">
          Verificando sesión de profesor…
        </p>
      }
    >
      <AdminAuthBoundary>{children}</AdminAuthBoundary>
    </Suspense>
  );
}
