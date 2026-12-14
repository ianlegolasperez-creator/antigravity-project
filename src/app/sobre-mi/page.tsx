import { Suspense } from "react";
import type { Metadata } from "next";
import { SobreMiClient } from "@/components/SobreMiClient";
import { getDataSource } from "@/lib/data-source";

export const metadata: Metadata = { title: "Sobre mí" };

async function SobreMiContent() {
  const initialData = await getDataSource().getSnapshot();
  return <SobreMiClient initialData={initialData} />;
}

export default function SobreMiPage() {
  return (
    <Suspense fallback={<p className="text-fg-muted">Cargando perfil…</p>}>
      <SobreMiContent />
    </Suspense>
  );
}
