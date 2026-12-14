import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Aula — Evaluación, Rankings y Catálogo",
    template: "%s | Aula",
  },
  description:
    "Plataforma de evaluación por participación, rankings de clase, espacio del profesor y catálogo de solicitudes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg text-fg">
        <a
          href="#contenido-principal"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-fg"
        >
          Saltar al contenido principal
        </a>
        <Suspense fallback={<div className="h-16 border-b border-border bg-surface" />}>
          <Navbar />
        </Suspense>
        <main
          id="contenido-principal"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6"
        >
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
