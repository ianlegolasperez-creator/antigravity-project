import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { execFileMock, cookieJar } = vi.hoisted(() => ({
  execFileMock: vi.fn(),
  cookieJar: new Map<string, string>(),
}));

vi.mock("node:child_process", () => ({
  execFile: execFileMock,
}));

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

import { createSeedState } from "@/data/seed";
import { ADMIN_COOKIE_NAME, createAdminSessionToken } from "@/lib/auth";
import {
  enqueueOfflineMutation,
  getOfflineSnapshot,
  getSyncMetadata,
  listQueuedMutations,
  resetOfflineStorage,
} from "@/lib/offline/indexed-db";
import {
  flushOfflineQueue,
  requestPublishChanges,
} from "@/lib/offline/sync-manager";
import { publishChanges } from "@/lib/publish";

const ORIGINAL_ENV = { ...process.env };

describe("publishChanges (Git) y cola de sincronización offline", () => {
  beforeEach(async () => {
    process.env = { ...ORIGINAL_ENV };
    cookieJar.clear();
    execFileMock.mockReset();
    await resetOfflineStorage();
  });

  afterEach(async () => {
    process.env = { ...ORIGINAL_ENV };
    cookieJar.clear();
    await resetOfflineStorage();
  });

  it("funciona en modo demo sin ejecutar comandos git", async () => {
    process.env.NEXT_PUBLIC_DEMO = "1";

    const res = await publishChanges();

    expect(res.ok).toBe(true);
    expect(res.mode).toBe("demo");
    expect(res.publishedAt).toBeDefined();
    expect(execFileMock).not.toHaveBeenCalled();
  });

  it("exige sesión de profesor en modo archivo antes de ejecutar git", async () => {
    delete process.env.NEXT_PUBLIC_DEMO;
    process.env.NEXT_PUBLIC_DATA_MODE = "archivo";
    process.env.ADMIN_PIN = "998877";

    const res = await publishChanges();

    expect(res.ok).toBe(false);
    expect(res.error).toContain("No autorizado");
    expect(execFileMock).not.toHaveBeenCalled();
  });

  it("ejecuta git add -A, git commit -m 'Publicar cambios' y git push origin master", async () => {
    delete process.env.NEXT_PUBLIC_DEMO;
    process.env.NEXT_PUBLIC_DATA_MODE = "archivo";
    process.env.ADMIN_PIN = "998877";
    process.env.ADMIN_SESSION_SECRET = "secreto-prueba-git";
    cookieJar.set(ADMIN_COOKIE_NAME, createAdminSessionToken());

    const commandsRun: string[][] = [];
    execFileMock.mockImplementation(
      (
        _cmd: string,
        args: string[],
        _opts: unknown,
        cb: (err: Error | null, res: { stdout: string; stderr: string }) => void,
      ) => {
        commandsRun.push(args);
        cb(null, { stdout: "ok", stderr: "" });
      },
    );

    const res = await publishChanges();

    expect(res.ok).toBe(true);
    expect(res.mode).toBe("archivo");
    expect(res.committed).toBe(true);
    expect(res.pushed).toBe(true);
    expect(commandsRun).toEqual([
      ["add", "-A"],
      ["commit", "-m", "Publicar cambios"],
      ["push", "origin", "master"],
    ]);
  });

  it("continúa con git push origin master si no había cambios nuevos para commit", async () => {
    delete process.env.NEXT_PUBLIC_DEMO;
    process.env.NEXT_PUBLIC_DATA_MODE = "archivo";
    process.env.ADMIN_PIN = "998877";
    process.env.ADMIN_SESSION_SECRET = "secreto-prueba-git";
    cookieJar.set(ADMIN_COOKIE_NAME, createAdminSessionToken());

    execFileMock.mockImplementation(
      (
        _cmd: string,
        args: string[],
        _opts: unknown,
        cb: (err: Error | null, res?: { stdout: string; stderr: string }) => void,
      ) => {
        if (args[0] === "commit") {
          const cleanErr = Object.assign(new Error("nothing to commit"), {
            stdout: "nothing to commit, working tree clean",
            stderr: "",
          });
          cb(cleanErr);
          return;
        }
        cb(null, { stdout: "ok", stderr: "" });
      },
    );

    const res = await publishChanges();

    expect(res.ok).toBe(true);
    expect(res.committed).toBe(false);
    expect(res.pushed).toBe(true);
  });

  it("encola cambios y publicación sin internet y los sincroniza al reconectar", async () => {
    delete process.env.NEXT_PUBLIC_DEMO;
    process.env.NEXT_PUBLIC_DATA_MODE = "archivo";

    let online = false;
    const replayedOps: string[] = [];
    let publishCalls = 0;

    await enqueueOfflineMutation({
      type: "createPuntuacion",
      input: { alumno_id: "alumno-1", puntos: 5, comentario: "Offline 1" },
    });
    await enqueueOfflineMutation({
      type: "updatePedidoEstado",
      id: "pedido-1",
      estado: "entregado",
    });

    // Intentar publicar sin conexión -> debe guardar en cola sin publicar aún
    const offlinePub = await requestPublishChanges({
      isOnline: () => online,
      runPublish: async () => {
        publishCalls += 1;
        return { ok: true, mode: "archivo", publishedAt: "2026-10-16T00:00:00.000Z" };
      },
    });

    expect(offlinePub.ok).toBe(true);
    expect(offlinePub.queued).toBe(true);
    expect(publishCalls).toBe(0);

    const metaWhileOffline = await getSyncMetadata();
    expect(metaWhileOffline.publishQueued).toBe(true);
    expect(await listQueuedMutations()).toHaveLength(2);

    // Vuelve internet -> drena mutaciones en orden FIFO, actualiza snapshot y publica
    online = true;
    const seedSnap = createSeedState();

    await flushOfflineQueue({
      isOnline: () => online,
      replayMutation: async (op) => {
        replayedOps.push(op.type);
        return { ok: true };
      },
      fetchSnapshot: async () => seedSnap,
      runPublish: async () => {
        publishCalls += 1;
        return {
          ok: true,
          mode: "archivo",
          publishedAt: "2026-10-16T10:30:00.000Z",
        };
      },
    });

    expect(replayedOps).toEqual(["createPuntuacion", "updatePedidoEstado"]);
    expect(publishCalls).toBe(1);
    expect(await listQueuedMutations()).toHaveLength(0);

    const metaAfterSync = await getSyncMetadata();
    expect(metaAfterSync.publishQueued).toBe(false);
    expect(metaAfterSync.uncommittedChanges).toBe(false);
    expect(metaAfterSync.lastPublishedAt).toBe("2026-10-16T10:30:00.000Z");

    const storedSnap = await getOfflineSnapshot();
    expect(storedSnap?.salones).toHaveLength(4);
  });
});
