import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  actualizarAlumnoAction,
  actualizarGrupoAction,
  actualizarPerfilProfesorAction,
  actualizarProductoAction,
  actualizarSalonAction,
  anularPuntuacionAction,
  borrarPuntuacionAction,
  cambiarEstadoPedidoAction,
  crearAlumnoAction,
  crearGrupoAction,
  crearProductoAction,
  crearPuntuacionAction,
  editarPuntuacionAction,
  eliminarAlumnoAction,
  eliminarGrupoAction,
  eliminarPedidoAction,
  eliminarProductoAction,
  reactivarPuntuacionAction,
} from "@/lib/actions/admin-actions";
import { loginAdminAction, logoutAdminAction } from "@/lib/actions/auth-actions";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  verifyAdminPin,
  verifyAdminSessionToken,
} from "@/lib/auth";

const ORIGINAL_ENV = { ...process.env };

describe("autenticación PIN, cookie HMAC y protección de Server Actions", () => {
  beforeEach(() => {
    cookieJar.clear();
    process.env = { ...ORIGINAL_ENV };
    delete process.env.ADMIN_PIN;
    delete process.env.ADMIN_SESSION_SECRET;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    process.env.NEXT_PUBLIC_DEMO = "1";
  });

  afterEach(() => {
    cookieJar.clear();
    process.env = { ...ORIGINAL_ENV };
  });

  it("acepta el PIN de desarrollo 1234 en modo demo y rechaza PINs inválidos", () => {
    expect(verifyAdminPin("1234")).toBe(true);
    expect(verifyAdminPin(" 1234 ")).toBe(true);
    expect(verifyAdminPin("")).toBe(false);
    expect(verifyAdminPin("0000")).toBe(false);
    expect(verifyAdminPin("123")).toBe(false);
    expect(verifyAdminPin("12345678")).toBe(false);
  });

  it("prioriza la variable de entorno ADMIN_PIN sobre el valor de demo", () => {
    process.env.ADMIN_PIN = "987654";
    expect(verifyAdminPin("987654")).toBe(true);
    expect(verifyAdminPin("1234")).toBe(false);
  });

  it("rechaza el fallback 1234 fuera de modo demo si no existe ADMIN_PIN", () => {
    delete process.env.NEXT_PUBLIC_DEMO;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://proyecto.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key-prueba";

    expect(verifyAdminPin("1234")).toBe(false);
  });

  it("firma y valida tokens HMAC rechazando manipulaciones o expiración", () => {
    process.env.ADMIN_SESSION_SECRET = "secreto-hmac-de-prueba-seguro";
    const now = 1_700_000_000_000;
    const token = createAdminSessionToken(now);

    expect(verifyAdminSessionToken(token, now + 1_000)).toBe(true);
    expect(
      verifyAdminSessionToken(
        token,
        now + ADMIN_SESSION_TTL_SECONDS * 1000 + 1,
      ),
    ).toBe(false);

    const [payload, sig] = token.split(".");
    expect(verifyAdminSessionToken(`${payload}.firma-alterada`, now)).toBe(
      false,
    );

    const fakePayload = Buffer.from(
      JSON.stringify({ role: "admin", exp: now + 99_999_999 }),
      "utf8",
    ).toString("base64url");
    expect(verifyAdminSessionToken(`${fakePayload}.${sig}`, now)).toBe(false);
    expect(verifyAdminSessionToken(undefined, now)).toBe(false);
    expect(verifyAdminSessionToken("formato-invalido", now)).toBe(false);

    process.env.ADMIN_SESSION_SECRET = "otro-secreto-distinto";
    expect(verifyAdminSessionToken(token, now)).toBe(false);
  });

  it("bloquea todas las Server Actions de escritura cuando no hay cookie válida", async () => {
    const results = await Promise.all([
      crearPuntuacionAction({ alumno_id: "alumno-1", puntos: 5 }),
      editarPuntuacionAction("punt-1", { puntos: 4, comentario: "ok" }),
      anularPuntuacionAction("punt-1", "Motivo válido"),
      reactivarPuntuacionAction("punt-1"),
      borrarPuntuacionAction("punt-1"),
      actualizarSalonAction("salon-1", {
        nombre: "Salón 1° A",
        orden: 1,
        notas_publicas: false,
      }),
      crearGrupoAction({ salon_id: "salon-1", nombre: "Nuevo", orden: 5 }),
      actualizarGrupoAction("grupo-1-1", {
        salon_id: "salon-1",
        nombre: "Editado",
        orden: 1,
      }),
      eliminarGrupoAction("grupo-1-1"),
      crearAlumnoAction({ nombre: "Alumno Prueba", grupo_id: "grupo-1-1" }),
      actualizarAlumnoAction("alumno-1", {
        nombre: "Alumno Editado",
        grupo_id: "grupo-1-1",
        activo: true,
      }),
      eliminarAlumnoAction("alumno-1"),
      crearProductoAction({
        nombre: "Producto Test",
        categoria: "ia",
        precio: 10,
      }),
      actualizarProductoAction("prod-1", {
        nombre: "Producto Test",
        categoria: "ia",
        precio: 10,
        activo: true,
        orden: 1,
      }),
      eliminarProductoAction("prod-1"),
      cambiarEstadoPedidoAction("pedido-1", "en_preparacion"),
      eliminarPedidoAction("pedido-1"),
      actualizarPerfilProfesorAction({
        nombre: "Profe",
        bio: "Biografía suficientemente larga para validar.",
        pasiones: ["Enseñar"],
        hobbies: ["Leer"],
        juegos: ["Ajedrez"],
      }),
    ]);

    for (const res of results) {
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error).toContain("No autorizado");
      }
    }
  });

  it("permite login con PIN válido, ejecutar acción protegida y cerrar sesión", async () => {
    const badLogin = await loginAdminAction("0000");
    expect(badLogin.ok).toBe(false);
    expect(cookieJar.has(ADMIN_COOKIE_NAME)).toBe(false);

    const goodLogin = await loginAdminAction("1234");
    expect(goodLogin.ok).toBe(true);
    expect(cookieJar.has(ADMIN_COOKIE_NAME)).toBe(true);

    const res = await crearPuntuacionAction({
      alumno_id: "alumno-1",
      puntos: 5,
      comentario: "Excelente participación en prueba",
    });
    expect(res.ok).toBe(true);

    await logoutAdminAction();
    expect(cookieJar.has(ADMIN_COOKIE_NAME)).toBe(false);

    const afterLogout = await crearPuntuacionAction({
      alumno_id: "alumno-1",
      puntos: 3,
    });
    expect(afterLogout.ok).toBe(false);
  });
});
