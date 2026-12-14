import fs from "node:fs/promises";
import path from "node:path";
import { createSeedState } from "@/data/seed";
import type { DataSource } from "@/lib/data-source";
import {
  cloneAulaState,
  isValidAulaState,
  mutateAnularPuntuacion,
  mutateCreateAlumno,
  mutateCreateGrupo,
  mutateCreatePedido,
  mutateCreateProducto,
  mutateCreatePuntuacion,
  mutateDeleteAlumno,
  mutateDeleteGrupo,
  mutateDeletePedido,
  mutateDeleteProducto,
  mutateDeletePuntuacion,
  mutateReactivarPuntuacion,
  mutateUpdateAlumno,
  mutateUpdateGrupo,
  mutateUpdatePedidoEstado,
  mutateUpdatePerfilProfesor,
  mutateUpdateProducto,
  mutateUpdatePuntuacion,
  mutateUpdateSalon,
  queryAlumnoById,
  queryAlumnos,
  queryGrupos,
  queryPedidoById,
  queryPedidos,
  queryPerfilProfesor,
  queryProductos,
  queryPuntuaciones,
  querySalonById,
  querySalones,
} from "@/lib/state-operations";
import type {
  CreateAlumnoInput,
  CreateGrupoInput,
  CreatePedidoInput,
  CreateProductoInput,
  CreatePuntuacionInput,
  DemoState,
  PedidoEstado,
  UpdateAlumnoInput,
  UpdateGrupoInput,
  UpdatePerfilInput,
  UpdateProductoInput,
  UpdatePuntuacionInput,
  UpdateSalonInput,
} from "@/lib/types";

declare global {
  var __aulaFileLockQueues: Map<string, Promise<void>> | undefined;
}

const LOCK_RETRY_DELAY_MS = 15;
const LOCK_MAX_WAIT_MS = 5_000;
const STALE_LOCK_AGE_MS = 10_000;

/**
 * Resuelve la ruta absoluta al archivo fuente de verdad (`data/aula.json` por defecto,
 * o `process.env.AULA_DATA_FILE` para entornos de prueba aislados).
 */
export function resolveAulaFilePath(customPath?: string): string {
  if (customPath) {
    return path.resolve(customPath);
  }
  const envPath = process.env.AULA_DATA_FILE?.trim();
  if (envPath && envPath.length > 0) {
    return path.resolve(envPath);
  }
  return path.join(process.cwd(), "data", "aula.json");
}

function getLockMap(): Map<string, Promise<void>> {
  if (!globalThis.__aulaFileLockQueues) {
    globalThis.__aulaFileLockQueues = new Map<string, Promise<void>>();
  }
  return globalThis.__aulaFileLockQueues;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function acquireAdvisoryLockFile(filePath: string): Promise<() => Promise<void>> {
  const lockFile = `${filePath}.lock`;
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const deadline = Date.now() + LOCK_MAX_WAIT_MS;

  while (true) {
    try {
      const handle = await fs.open(lockFile, "wx");
      await handle.writeFile(`${process.pid}:${Date.now()}`, "utf8");
      await handle.close();

      return async () => {
        try {
          await fs.unlink(lockFile);
        } catch {
          // Si ya se liberó, ignorar
        }
      };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      if (code !== "EEXIST" && code !== "EPERM" && code !== "EACCES") {
        throw error;
      }

      try {
        const stats = await fs.stat(lockFile);
        if (Date.now() - stats.mtimeMs > STALE_LOCK_AGE_MS) {
          await fs.unlink(lockFile).catch(() => {});
          continue;
        }
      } catch {
        // El lock desapareció entre open y stat; reintentar de inmediato
        continue;
      }

      if (Date.now() >= deadline) {
        throw new Error(
          "Tiempo de espera agotado al adquirir el bloqueo de data/aula.json.",
        );
      }
      await sleep(LOCK_RETRY_DELAY_MS);
    }
  }
}

/**
 * Serializa todas las lecturas y escrituras sobre un mismo archivo JSON
 * usando una cola mutex en memoria + archivo `.lock` entre procesos.
 */
export async function withFileLock<T>(
  filePath: string,
  operation: () => Promise<T>,
): Promise<T> {
  const normalizedKey = path.resolve(filePath).toLowerCase();
  const lockMap = getLockMap();
  const previous = lockMap.get(normalizedKey) ?? Promise.resolve();

  let releaseInMemory!: () => void;
  const currentGate = new Promise<void>((resolve) => {
    releaseInMemory = resolve;
  });

  const chained = previous.then(() => currentGate);
  lockMap.set(normalizedKey, chained);

  await previous;

  let releaseFileLock: (() => Promise<void>) | null = null;
  try {
    releaseFileLock = await acquireAdvisoryLockFile(filePath);
    return await operation();
  } finally {
    if (releaseFileLock) {
      await releaseFileLock();
    }
    releaseInMemory();
    if (lockMap.get(normalizedKey) === chained) {
      lockMap.delete(normalizedKey);
    }
  }
}

async function atomicWriteJson(filePath: string, state: DemoState): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const serialized = `${JSON.stringify(state, null, 2)}\n`;
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random()
    .toString(36)
    .slice(2, 8)}.tmp`;

  try {
    await fs.writeFile(tmpPath, serialized, "utf8");
    try {
      await fs.rename(tmpPath, filePath);
    } catch (renameErr) {
      const code = (renameErr as NodeJS.ErrnoException)?.code;
      if (code === "EPERM" || code === "EACCES" || code === "EXDEV") {
        // En Windows un indexador puede bloquear brevemente rename; reintento y escritura directa segura
        await sleep(20);
        await fs.writeFile(filePath, serialized, "utf8");
      } else {
        throw renameErr;
      }
    }
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function readStateUnlocked(filePath: string): Promise<DemoState> {
  let raw: string;
  try {
    raw = await fs.readFile(filePath, "utf8");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      const initial = createSeedState();
      await atomicWriteJson(filePath, initial);
      return cloneAulaState(initial);
    }
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(
      `El archivo de datos (${path.basename(filePath)}) contiene JSON inválido y no se modificó para evitar pérdida de datos.`,
    );
  }

  if (!isValidAulaState(parsed)) {
    throw new Error(
      `El archivo de datos (${path.basename(filePath)}) no cumple con la estructura esperada de Aula.`,
    );
  }

  return cloneAulaState(parsed);
}

async function readAulaFile(filePath: string): Promise<DemoState> {
  return withFileLock(filePath, () => readStateUnlocked(filePath));
}

async function updateAulaFile<R>(
  filePath: string,
  mutator: (current: DemoState) => { nextState: DemoState; result: R },
): Promise<R> {
  return withFileLock(filePath, async () => {
    const current = await readStateUnlocked(filePath);
    const { nextState, result } = mutator(current);
    await atomicWriteJson(filePath, nextState);
    return result;
  });
}

export function createFileDataSource(customFilePath?: string): DataSource {
  const getPath = () => resolveAulaFilePath(customFilePath);

  return {
    async getSnapshot() {
      return readAulaFile(getPath());
    },

    async listSalones() {
      const state = await readAulaFile(getPath());
      return querySalones(state);
    },

    async getSalonById(id: string) {
      const state = await readAulaFile(getPath());
      return querySalonById(state, id);
    },

    async listGrupos(salonId?: string) {
      const state = await readAulaFile(getPath());
      return queryGrupos(state, salonId);
    },

    async listAlumnos(filters) {
      const state = await readAulaFile(getPath());
      return queryAlumnos(state, filters);
    },

    async getAlumnoById(id: string) {
      const state = await readAulaFile(getPath());
      return queryAlumnoById(state, id);
    },

    async listPuntuaciones(filters) {
      const state = await readAulaFile(getPath());
      return queryPuntuaciones(state, filters);
    },

    async listProductos(filters) {
      const state = await readAulaFile(getPath());
      return queryProductos(state, filters);
    },

    async listPedidos(filters) {
      const state = await readAulaFile(getPath());
      return queryPedidos(state, filters);
    },

    async getPedidoById(id: string) {
      const state = await readAulaFile(getPath());
      return queryPedidoById(state, id);
    },

    async getPerfilProfesor() {
      const state = await readAulaFile(getPath());
      return queryPerfilProfesor(state);
    },

    async createPedido(input: CreatePedidoInput) {
      return updateAulaFile(getPath(), (s) => mutateCreatePedido(s, input));
    },

    async updateSalon(id: string, input: UpdateSalonInput) {
      return updateAulaFile(getPath(), (s) => mutateUpdateSalon(s, id, input));
    },

    async createGrupo(input: CreateGrupoInput) {
      return updateAulaFile(getPath(), (s) => mutateCreateGrupo(s, input));
    },

    async updateGrupo(id: string, input: UpdateGrupoInput) {
      return updateAulaFile(getPath(), (s) => mutateUpdateGrupo(s, id, input));
    },

    async deleteGrupo(id: string) {
      return updateAulaFile(getPath(), (s) => mutateDeleteGrupo(s, id));
    },

    async createAlumno(input: CreateAlumnoInput) {
      return updateAulaFile(getPath(), (s) => mutateCreateAlumno(s, input));
    },

    async updateAlumno(id: string, input: UpdateAlumnoInput) {
      return updateAulaFile(getPath(), (s) => mutateUpdateAlumno(s, id, input));
    },

    async deleteAlumno(id: string) {
      return updateAulaFile(getPath(), (s) => mutateDeleteAlumno(s, id));
    },

    async createPuntuacion(input: CreatePuntuacionInput) {
      return updateAulaFile(getPath(), (s) => mutateCreatePuntuacion(s, input));
    },

    async updatePuntuacion(id: string, input: UpdatePuntuacionInput) {
      return updateAulaFile(getPath(), (s) =>
        mutateUpdatePuntuacion(s, id, input),
      );
    },

    async anularPuntuacion(id: string, motivo: string) {
      return updateAulaFile(getPath(), (s) =>
        mutateAnularPuntuacion(s, id, motivo),
      );
    },

    async reactivarPuntuacion(id: string) {
      return updateAulaFile(getPath(), (s) => mutateReactivarPuntuacion(s, id));
    },

    async deletePuntuacion(id: string) {
      return updateAulaFile(getPath(), (s) => mutateDeletePuntuacion(s, id));
    },

    async createProducto(input: CreateProductoInput) {
      return updateAulaFile(getPath(), (s) => mutateCreateProducto(s, input));
    },

    async updateProducto(id: string, input: UpdateProductoInput) {
      return updateAulaFile(getPath(), (s) =>
        mutateUpdateProducto(s, id, input),
      );
    },

    async deleteProducto(id: string) {
      return updateAulaFile(getPath(), (s) => mutateDeleteProducto(s, id));
    },

    async updatePedidoEstado(id: string, estado: PedidoEstado) {
      return updateAulaFile(getPath(), (s) =>
        mutateUpdatePedidoEstado(s, id, estado),
      );
    },

    async deletePedido(id: string) {
      return updateAulaFile(getPath(), (s) => mutateDeletePedido(s, id));
    },

    async updatePerfilProfesor(input: UpdatePerfilInput) {
      return updateAulaFile(getPath(), (s) =>
        mutateUpdatePerfilProfesor(s, input),
      );
    },
  };
}

export const fileDataSource: DataSource = createFileDataSource();
