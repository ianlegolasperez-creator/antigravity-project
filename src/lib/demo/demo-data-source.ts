import { createSeedState, SEED_VERSION } from "@/data/seed";
import type { DataSource } from "@/lib/data-source";
import {
  saveOfflineSnapshot,
  updateSyncMetadata,
} from "@/lib/offline/indexed-db";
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

export const DEMO_STORAGE_KEY = "aula_demo_state_v1";
export const DEMO_DATA_UPDATED_EVENT = "aula:data-updated";
const DEMO_SYNC_UPDATED_EVENT = "aula:sync-updated";

declare global {
  var __aulaDemoState: DemoState | undefined;
}

function readState(): DemoState {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValidAulaState(parsed)) {
          return cloneAulaState(parsed);
        }
      }
    } catch {
      // Si el JSON está corrupto o localStorage falla, reiniciamos desde el seed
    }
    const fresh = createSeedState();
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignorar errores de cuota/privacidad
    }
    void saveOfflineSnapshot(fresh);
    return fresh;
  }

  if (
    !globalThis.__aulaDemoState ||
    globalThis.__aulaDemoState.version !== SEED_VERSION
  ) {
    globalThis.__aulaDemoState = createSeedState();
  }
  return cloneAulaState(globalThis.__aulaDemoState);
}

function writeState(nextState: DemoState): DemoState {
  const cloned = cloneAulaState(nextState);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(cloned));
    } catch {
      // Ignorar errores de almacenamiento
    }
    void saveOfflineSnapshot(cloned);
    void updateSyncMetadata({
      uncommittedChanges: true,
      lastError: null,
    }).then(() => {
      window.dispatchEvent(new Event(DEMO_SYNC_UPDATED_EVENT));
    });
    window.dispatchEvent(new Event(DEMO_DATA_UPDATED_EVENT));
    window.dispatchEvent(new Event(DEMO_SYNC_UPDATED_EVENT));
    return cloneAulaState(cloned);
  }

  globalThis.__aulaDemoState = cloneAulaState(cloned);
  return cloneAulaState(cloned);
}

export function resetDemoState(): DemoState {
  const fresh = createSeedState();
  return writeState(fresh);
}

export const demoDataSource: DataSource = {
  async getSnapshot() {
    return readState();
  },

  async listSalones() {
    return querySalones(readState());
  },

  async getSalonById(id: string) {
    return querySalonById(readState(), id);
  },

  async listGrupos(salonId?: string) {
    return queryGrupos(readState(), salonId);
  },

  async listAlumnos(filters) {
    return queryAlumnos(readState(), filters);
  },

  async getAlumnoById(id: string) {
    return queryAlumnoById(readState(), id);
  },

  async listPuntuaciones(filters) {
    return queryPuntuaciones(readState(), filters);
  },

  async listProductos(filters) {
    return queryProductos(readState(), filters);
  },

  async listPedidos(filters) {
    return queryPedidos(readState(), filters);
  },

  async getPedidoById(id: string) {
    return queryPedidoById(readState(), id);
  },

  async getPerfilProfesor() {
    return queryPerfilProfesor(readState());
  },

  async createPedido(input: CreatePedidoInput) {
    const { nextState, result } = mutateCreatePedido(readState(), input);
    writeState(nextState);
    return result;
  },

  async updateSalon(id: string, input: UpdateSalonInput) {
    const { nextState, result } = mutateUpdateSalon(readState(), id, input);
    writeState(nextState);
    return result;
  },

  async createGrupo(input: CreateGrupoInput) {
    const { nextState, result } = mutateCreateGrupo(readState(), input);
    writeState(nextState);
    return result;
  },

  async updateGrupo(id: string, input: UpdateGrupoInput) {
    const { nextState, result } = mutateUpdateGrupo(readState(), id, input);
    writeState(nextState);
    return result;
  },

  async deleteGrupo(id: string) {
    const { nextState } = mutateDeleteGrupo(readState(), id);
    writeState(nextState);
  },

  async createAlumno(input: CreateAlumnoInput) {
    const { nextState, result } = mutateCreateAlumno(readState(), input);
    writeState(nextState);
    return result;
  },

  async updateAlumno(id: string, input: UpdateAlumnoInput) {
    const { nextState, result } = mutateUpdateAlumno(readState(), id, input);
    writeState(nextState);
    return result;
  },

  async deleteAlumno(id: string) {
    const { nextState } = mutateDeleteAlumno(readState(), id);
    writeState(nextState);
  },

  async createPuntuacion(input: CreatePuntuacionInput) {
    const { nextState, result } = mutateCreatePuntuacion(readState(), input);
    writeState(nextState);
    return result;
  },

  async updatePuntuacion(id: string, input: UpdatePuntuacionInput) {
    const { nextState, result } = mutateUpdatePuntuacion(
      readState(),
      id,
      input,
    );
    writeState(nextState);
    return result;
  },

  async anularPuntuacion(id: string, motivo: string) {
    const { nextState, result } = mutateAnularPuntuacion(
      readState(),
      id,
      motivo,
    );
    writeState(nextState);
    return result;
  },

  async reactivarPuntuacion(id: string) {
    const { nextState, result } = mutateReactivarPuntuacion(readState(), id);
    writeState(nextState);
    return result;
  },

  async deletePuntuacion(id: string) {
    const { nextState } = mutateDeletePuntuacion(readState(), id);
    writeState(nextState);
  },

  async createProducto(input: CreateProductoInput) {
    const { nextState, result } = mutateCreateProducto(readState(), input);
    writeState(nextState);
    return result;
  },

  async updateProducto(id: string, input: UpdateProductoInput) {
    const { nextState, result } = mutateUpdateProducto(readState(), id, input);
    writeState(nextState);
    return result;
  },

  async deleteProducto(id: string) {
    const { nextState } = mutateDeleteProducto(readState(), id);
    writeState(nextState);
  },

  async updatePedidoEstado(id: string, estado: PedidoEstado) {
    const { nextState, result } = mutateUpdatePedidoEstado(
      readState(),
      id,
      estado,
    );
    writeState(nextState);
    return result;
  },

  async deletePedido(id: string) {
    const { nextState } = mutateDeletePedido(readState(), id);
    writeState(nextState);
  },

  async updatePerfilProfesor(input: UpdatePerfilInput) {
    const { nextState, result } = mutateUpdatePerfilProfesor(
      readState(),
      input,
    );
    writeState(nextState);
    return result;
  },
};
