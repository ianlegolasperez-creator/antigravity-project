import { createSeedState } from "@/data/seed";
import { obtenerSnapshotAction } from "@/lib/actions/snapshot-actions";
import type { DataSource } from "@/lib/data-source";
import {
  countQueuedMutations,
  enqueueOfflineMutation,
  getOfflineSnapshot,
  type OfflineMutationPayload,
  saveOfflineSnapshot,
  updateSyncMetadata,
} from "@/lib/offline/indexed-db";
import {
  dispatchAulaEvents,
  executeServerMutation,
  isBrowserOnline,
  isNetworkError,
} from "@/lib/offline/sync-manager";
import {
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

async function readClientSnapshot(): Promise<DemoState> {
  const cached = await getOfflineSnapshot();
  const pendingCount = await countQueuedMutations();

  if (cached && (!isBrowserOnline() || pendingCount > 0)) {
    return cached;
  }

  if (isBrowserOnline()) {
    try {
      const fresh = await obtenerSnapshotAction();
      await saveOfflineSnapshot(fresh);
      return fresh;
    } catch {
      if (cached) return cached;
    }
  }

  if (cached) {
    return cached;
  }

  const fallback = createSeedState();
  await saveOfflineSnapshot(fallback);
  return fallback;
}

async function performOfflineAwareWrite<R>(
  op: OfflineMutationPayload,
  localMutator: (current: DemoState) => { nextState: DemoState; result: R },
): Promise<R> {
  const pendingCount = await countQueuedMutations();

  // Si estamos en línea y no hay mutaciones previas pendientes de drenar, ejecutamos directo en el servidor
  if (isBrowserOnline() && pendingCount === 0) {
    try {
      const res = await executeServerMutation(op);
      if (!res.ok) {
        throw new Error(res.error);
      }

      const current = (await getOfflineSnapshot()) ?? createSeedState();
      try {
        const { nextState } = localMutator(current);
        await saveOfflineSnapshot(nextState);
      } catch {
        // El próximo snapshot del servidor reconciliará cualquier diferencia
      }

      try {
        const fresh = await obtenerSnapshotAction();
        await saveOfflineSnapshot(fresh);
      } catch {
        // Conservamos la actualización optimista si la lectura posterior falla
      }

      await updateSyncMetadata({
        uncommittedChanges: true,
        lastSyncedAt: new Date().toISOString(),
        lastError: null,
      });
      dispatchAulaEvents({ dataUpdated: true, syncUpdated: true });
      return res.data as R;
    } catch (error) {
      if (!isNetworkError(error)) {
        throw error;
      }
      // Si el fallo fue de red, caemos de forma transparente al guardado offline en IndexedDB
    }
  }

  // Modo offline (o con cola pendiente para preservar orden FIFO estricto)
  const current = (await getOfflineSnapshot()) ?? createSeedState();
  const { nextState, result } = localMutator(current);
  await saveOfflineSnapshot(nextState);
  await enqueueOfflineMutation(op);
  await updateSyncMetadata({
    uncommittedChanges: true,
    lastError: null,
  });
  dispatchAulaEvents({ dataUpdated: true, syncUpdated: true });
  return result;
}

export const fileDataSource: DataSource = {
  async getSnapshot() {
    return readClientSnapshot();
  },

  async listSalones() {
    const state = await readClientSnapshot();
    return querySalones(state);
  },

  async getSalonById(id: string) {
    const state = await readClientSnapshot();
    return querySalonById(state, id);
  },

  async listGrupos(salonId?: string) {
    const state = await readClientSnapshot();
    return queryGrupos(state, salonId);
  },

  async listAlumnos(filters) {
    const state = await readClientSnapshot();
    return queryAlumnos(state, filters);
  },

  async getAlumnoById(id: string) {
    const state = await readClientSnapshot();
    return queryAlumnoById(state, id);
  },

  async listPuntuaciones(filters) {
    const state = await readClientSnapshot();
    return queryPuntuaciones(state, filters);
  },

  async listProductos(filters) {
    const state = await readClientSnapshot();
    return queryProductos(state, filters);
  },

  async listPedidos(filters) {
    const state = await readClientSnapshot();
    return queryPedidos(state, filters);
  },

  async getPedidoById(id: string) {
    const state = await readClientSnapshot();
    return queryPedidoById(state, id);
  },

  async getPerfilProfesor() {
    const state = await readClientSnapshot();
    return queryPerfilProfesor(state);
  },

  async createPedido(input: CreatePedidoInput) {
    return performOfflineAwareWrite(
      { type: "createPedido", input },
      (s) => mutateCreatePedido(s, input),
    );
  },

  async updateSalon(id: string, input: UpdateSalonInput) {
    return performOfflineAwareWrite(
      { type: "updateSalon", id, input },
      (s) => mutateUpdateSalon(s, id, input),
    );
  },

  async createGrupo(input: CreateGrupoInput) {
    return performOfflineAwareWrite(
      { type: "createGrupo", input },
      (s) => mutateCreateGrupo(s, input),
    );
  },

  async updateGrupo(id: string, input: UpdateGrupoInput) {
    return performOfflineAwareWrite(
      { type: "updateGrupo", id, input },
      (s) => mutateUpdateGrupo(s, id, input),
    );
  },

  async deleteGrupo(id: string) {
    await performOfflineAwareWrite(
      { type: "deleteGrupo", id },
      (s) => mutateDeleteGrupo(s, id),
    );
  },

  async createAlumno(input: CreateAlumnoInput) {
    return performOfflineAwareWrite(
      { type: "createAlumno", input },
      (s) => mutateCreateAlumno(s, input),
    );
  },

  async updateAlumno(id: string, input: UpdateAlumnoInput) {
    return performOfflineAwareWrite(
      { type: "updateAlumno", id, input },
      (s) => mutateUpdateAlumno(s, id, input),
    );
  },

  async deleteAlumno(id: string) {
    await performOfflineAwareWrite(
      { type: "deleteAlumno", id },
      (s) => mutateDeleteAlumno(s, id),
    );
  },

  async createPuntuacion(input: CreatePuntuacionInput) {
    return performOfflineAwareWrite(
      { type: "createPuntuacion", input },
      (s) => mutateCreatePuntuacion(s, input),
    );
  },

  async updatePuntuacion(id: string, input: UpdatePuntuacionInput) {
    return performOfflineAwareWrite(
      { type: "updatePuntuacion", id, input },
      (s) => mutateUpdatePuntuacion(s, id, input),
    );
  },

  async anularPuntuacion(id: string, motivo: string) {
    return performOfflineAwareWrite(
      { type: "anularPuntuacion", id, motivo },
      (s) => mutateAnularPuntuacion(s, id, motivo),
    );
  },

  async reactivarPuntuacion(id: string) {
    return performOfflineAwareWrite(
      { type: "reactivarPuntuacion", id },
      (s) => mutateReactivarPuntuacion(s, id),
    );
  },

  async deletePuntuacion(id: string) {
    await performOfflineAwareWrite(
      { type: "deletePuntuacion", id },
      (s) => mutateDeletePuntuacion(s, id),
    );
  },

  async createProducto(input: CreateProductoInput) {
    return performOfflineAwareWrite(
      { type: "createProducto", input },
      (s) => mutateCreateProducto(s, input),
    );
  },

  async updateProducto(id: string, input: UpdateProductoInput) {
    return performOfflineAwareWrite(
      { type: "updateProducto", id, input },
      (s) => mutateUpdateProducto(s, id, input),
    );
  },

  async deleteProducto(id: string) {
    await performOfflineAwareWrite(
      { type: "deleteProducto", id },
      (s) => mutateDeleteProducto(s, id),
    );
  },

  async updatePedidoEstado(id: string, estado: PedidoEstado) {
    return performOfflineAwareWrite(
      { type: "updatePedidoEstado", id, estado },
      (s) => mutateUpdatePedidoEstado(s, id, estado),
    );
  },

  async deletePedido(id: string) {
    await performOfflineAwareWrite(
      { type: "deletePedido", id },
      (s) => mutateDeletePedido(s, id),
    );
  },

  async updatePerfilProfesor(input: UpdatePerfilInput) {
    return performOfflineAwareWrite(
      { type: "updatePerfilProfesor", input },
      (s) => mutateUpdatePerfilProfesor(s, input),
    );
  },
};
