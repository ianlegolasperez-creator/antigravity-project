"use server";

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { isDemoMode } from "@/lib/data-source";

const execFileAsync = promisify(execFile);
const WINDOWS_FALLBACK_GIT_BIN = "C:\\Program Files\\Git\\cmd\\git.exe";

async function runGit(
  args: string[],
  cwd: string,
): Promise<{ stdout: string; stderr: string }> {
  try {
    return await execFileAsync("git", args, { cwd });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (
      process.platform === "win32" &&
      (code === "EACCES" || code === "EPERM" || code === "ENOENT")
    ) {
      return execFileAsync(WINDOWS_FALLBACK_GIT_BIN, args, { cwd });
    }
    throw error;
  }
}

export interface PublishResult {
  ok: boolean;
  mode: "demo" | "archivo";
  publishedAt?: string;
  committed?: boolean;
  pushed?: boolean;
  message?: string;
  error?: string;
}

export interface GitPublishStatus {
  ok: boolean;
  mode: "demo" | "archivo";
  hasPendingGitChanges: boolean;
}

interface ExecErrorLike {
  code?: number | string;
  stdout?: string;
  stderr?: string;
  message?: string;
}

function isNothingToCommitError(error: unknown): boolean {
  const err = error as ExecErrorLike | undefined;
  const combined =
    `${err?.stdout ?? ""}\n${err?.stderr ?? ""}\n${err?.message ?? ""}`.toLowerCase();
  return (
    combined.includes("nothing to commit") ||
    combined.includes("working tree clean") ||
    combined.includes("nada para hacer commit") ||
    combined.includes("árbol de trabajo limpio") ||
    combined.includes("arbol de trabajo limpio") ||
    combined.includes("nothing added to commit")
  );
}

function extractGitErrorMessage(error: unknown, fallback: string): string {
  const err = error as ExecErrorLike | undefined;
  const stderr = typeof err?.stderr === "string" ? err.stderr.trim() : "";
  if (stderr.length > 0) {
    return `${fallback}: ${stderr.split("\n")[0]}`;
  }
  const stdout = typeof err?.stdout === "string" ? err.stdout.trim() : "";
  if (stdout.length > 0) {
    return `${fallback}: ${stdout.split("\n")[0]}`;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

/**
 * Publica los cambios actuales ejecutando:
 *   1. git add -A
 *   2. git commit -m "Publicar cambios"
 *   3. git push origin master
 *
 * Funciona tanto desde el cliente (Server Action) como en modo demostración.
 */
export async function publishChanges(): Promise<PublishResult> {
  const publishedAt = new Date().toISOString();

  if (isDemoMode()) {
    return {
      ok: true,
      mode: "demo",
      publishedAt,
      committed: true,
      pushed: true,
      message: "Cambios publicados en modo demostración.",
    };
  }

  try {
    await requireAdminSession();
  } catch (error) {
    return {
      ok: false,
      mode: "archivo",
      error:
        error instanceof Error
          ? error.message
          : "No autorizado: sesión de profesor requerida",
    };
  }

  const cwd = process.cwd();

  try {
    await runGit(["add", "-A"], cwd);
  } catch (error) {
    return {
      ok: false,
      mode: "archivo",
      error: extractGitErrorMessage(
        error,
        "No se pudieron preparar los archivos con git add",
      ),
    };
  }

  let committed = true;
  try {
    await runGit(["commit", "-m", "Publicar cambios"], cwd);
  } catch (error) {
    if (isNothingToCommitError(error)) {
      committed = false;
    } else {
      return {
        ok: false,
        mode: "archivo",
        error: extractGitErrorMessage(
          error,
          "No se pudo crear el commit de publicación",
        ),
      };
    }
  }

  try {
    await runGit(["push", "origin", "master"], cwd);
  } catch (error) {
    return {
      ok: false,
      mode: "archivo",
      committed,
      pushed: false,
      error: extractGitErrorMessage(
        error,
        "No se pudo publicar en origin/master",
      ),
    };
  }

  try {
    revalidatePath("/", "layout");
  } catch {
    // Ignorar fuera del contexto de petición Next.js (ej. tests unitarios)
  }

  return {
    ok: true,
    mode: "archivo",
    publishedAt,
    committed,
    pushed: true,
    message: committed
      ? "Cambios confirmados y publicados en Git."
      : "Repositorio sincronizado con origin/master.",
  };
}

/**
 * Consulta si existen cambios sin confirmar en el árbol de trabajo Git.
 */
export async function getGitPublishStatusAction(): Promise<GitPublishStatus> {
  if (isDemoMode()) {
    return {
      ok: true,
      mode: "demo",
      hasPendingGitChanges: false,
    };
  }

  try {
    await requireAdminSession();
    const { stdout } = await runGit(["status", "--porcelain"], process.cwd());
    return {
      ok: true,
      mode: "archivo",
      hasPendingGitChanges: stdout.trim().length > 0,
    };
  } catch {
    return {
      ok: false,
      mode: "archivo",
      hasPendingGitChanges: false,
    };
  }
}
