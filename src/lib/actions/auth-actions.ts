"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  verifyAdminPin,
} from "@/lib/auth";

export async function loginAdminAction(
  pin: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const cleanPin = typeof pin === "string" ? pin.trim() : "";
  if (!cleanPin) {
    return {
      ok: false,
      error: "Ingresa el PIN de profesor para continuar.",
    };
  }

  if (!verifyAdminPin(cleanPin)) {
    return {
      ok: false,
      error: "PIN incorrecto. Verifica el código e inténtalo nuevamente.",
    };
  }

  try {
    const token = createAdminSessionToken();
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "No se pudo iniciar la sesión de profesor.",
    };
  }
}

export async function logoutAdminAction(): Promise<{ ok: true }> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
