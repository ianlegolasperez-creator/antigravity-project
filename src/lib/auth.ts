import crypto from "node:crypto";
import { cookies } from "next/headers";
import { isDemoMode } from "@/lib/data-source";

export const ADMIN_COOKIE_NAME = "aula_admin_session";

/**
 * PIN de desarrollo utilizado únicamente cuando `ADMIN_PIN` no está definido
 * en las variables de entorno y la aplicación corre en modo demo (`isDemoMode()`).
 * En producción (Supabase sin modo demo), `ADMIN_PIN` es obligatorio.
 */
const DEMO_DEV_ADMIN_PIN = "1234";

/**
 * Secreto HMAC de desarrollo utilizado únicamente cuando `ADMIN_SESSION_SECRET`
 * no está definido y `isDemoMode()` es verdadero.
 */
const DEMO_DEV_SESSION_SECRET = "aula-demo-hmac-secret-local-dev";

export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 horas
const ADMIN_SESSION_TTL_MS = ADMIN_SESSION_TTL_SECONDS * 1000;

interface AdminSessionPayload {
  role: "admin";
  exp: number;
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function resolveExpectedAdminPin(): string | null {
  const configured = process.env.ADMIN_PIN?.trim();
  if (configured && configured.length > 0) {
    return configured;
  }
  if (isDemoMode()) {
    return DEMO_DEV_ADMIN_PIN;
  }
  return null;
}

function resolveSessionSecret(): string | null {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured && configured.length > 0) {
    return configured;
  }
  if (isDemoMode()) {
    return DEMO_DEV_SESSION_SECRET;
  }
  const fallbackFromPin = process.env.ADMIN_PIN?.trim();
  if (fallbackFromPin && fallbackFromPin.length > 0) {
    // Si el administrador configuró ADMIN_PIN pero omitió ADMIN_SESSION_SECRET,
    // derivamos una clave HMAC determinista con SHA-256 sin usar un secreto quemado.
    return crypto
      .createHash("sha256")
      .update(`aula-admin-session:${fallbackFromPin}`, "utf8")
      .digest("hex");
  }
  return null;
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64, "utf8")
    .digest("base64url");
}

/**
 * Compara el PIN recibido contra `process.env.ADMIN_PIN` (o el PIN de demo si
 * `isDemoMode()` está activo) en tiempo constante mediante SHA-256 + `timingSafeEqual`.
 */
export function verifyAdminPin(pin: string): boolean {
  const expected = resolveExpectedAdminPin();
  if (!expected) {
    return false;
  }

  const candidate = typeof pin === "string" ? pin.trim() : "";
  const expectedHash = sha256Digest(expected);
  const candidateHash = sha256Digest(candidate);
  const matches = crypto.timingSafeEqual(expectedHash, candidateHash);

  return matches && candidate.length > 0;
}

/**
 * Crea un token de sesión firmado con HMAC-SHA256 en formato `<payloadB64>.<firmaB64>`.
 */
export function createAdminSessionToken(nowMs: number = Date.now()): string {
  const secret = resolveSessionSecret();
  if (!secret) {
    throw new Error(
      "Falta configurar ADMIN_SESSION_SECRET (o ADMIN_PIN) en las variables de entorno.",
    );
  }

  const payload: AdminSessionPayload = {
    role: "admin",
    exp: nowMs + ADMIN_SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signatureB64 = signPayload(payloadB64, secret);
  return `${payloadB64}.${signatureB64}`;
}

/**
 * Verifica formato, firma HMAC en tiempo constante y expiración del token de sesión.
 */
export function verifyAdminSessionToken(
  token: string | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!token || typeof token !== "string") {
    return false;
  }

  const secret = resolveSessionSecret();
  if (!secret) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return false;
  }

  const [payloadB64, signatureB64] = parts;
  if (!payloadB64 || !signatureB64) {
    return false;
  }

  const expectedSignatureB64 = signPayload(payloadB64, secret);
  const providedHash = sha256Digest(signatureB64);
  const expectedHash = sha256Digest(expectedSignatureB64);

  if (!crypto.timingSafeEqual(providedHash, expectedHash)) {
    return false;
  }

  try {
    const rawJson = Buffer.from(payloadB64, "base64url").toString("utf8");
    const parsed = JSON.parse(rawJson) as Partial<AdminSessionPayload>;
    if (
      !parsed ||
      parsed.role !== "admin" ||
      typeof parsed.exp !== "number" ||
      !Number.isFinite(parsed.exp)
    ) {
      return false;
    }
    return parsed.exp > nowMs;
  } catch {
    return false;
  }
}

/**
 * Comprueba si la petición actual incluye una cookie de sesión de profesor válida.
 */
export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

/**
 * Exige una sesión de profesor válida; lanza un error si la cookie falta o es inválida.
 */
export async function requireAdminSession(): Promise<void> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    throw new Error("No autorizado: sesión de profesor requerida");
  }
}
