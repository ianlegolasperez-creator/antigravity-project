import { createSeedState, SEED_VERSION } from "@/data/seed";
import type { DataSource } from "@/lib/data-source";
import type {
  Alumno,
  CreateAlumnoInput,
  CreateGrupoInput,
  CreatePedidoInput,
  CreateProductoInput,
  CreatePuntuacionInput,
  DemoState,
  Grupo,
  Pedido,
  PedidoEstado,
  PerfilProfesor,
  Producto,
  Puntuacion,
  Salon,
  UpdateAlumnoInput,
  UpdateGrupoInput,
  UpdatePerfilInput,
  UpdateProductoInput,
  UpdatePuntuacionInput,
  UpdateSalonInput,
} from "@/lib/types";

export const DEMO_STORAGE_KEY = "aula_demo_state_v1";
export const DEMO_DATA_UPDATED_EVENT = "aula:data-updated";

declare global {
  var __aulaDemoState: DemoState | undefined;
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}`;
}

function cloneState(state: DemoState): DemoState {
  return structuredClone(state);
}

function readState(): DemoState {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DemoState>;
        if (parsed && parsed.version === SEED_VERSION && Array.isArray(parsed.salones)) {
          return parsed as DemoState;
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
    return fresh;
  }

  if (!globalThis.__aulaDemoState || globalThis.__aulaDemoState.version !== SEED_VERSION) {
    globalThis.__aulaDemoState = createSeedState();
  }
  return cloneState(globalThis.__aulaDemoState);
}

function writeState(nextState: DemoState): DemoState {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(nextState));
      window.dispatchEvent(new Event(DEMO_DATA_UPDATED_EVENT));
    } catch {
      // Ignorar errores de almacenamiento
    }
    return cloneState(nextState);
  }

  globalThis.__aulaDemoState = cloneState(nextState);
  return cloneState(nextState);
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
    const state = readState();
    return [...state.salones].sort((a, b) => a.orden - b.orden);
  },

  async getSalonById(id: string) {
    const state = readState();
    return state.salones.find((s) => s.id === id) ?? null;
  },

  async listGrupos(salonId?: string) {
    const state = readState();
    const list = salonId
      ? state.grupos.filter((g) => g.salon_id === salonId)
      : state.grupos;
    return [...list].sort((a, b) => a.orden - b.orden);
  },

  async listAlumnos(filters) {
    const state = readState();
    let list = state.alumnos;

    if (filters?.soloActivos) {
      list = list.filter((a) => a.activo);
    }
    if (filters?.grupoId) {
      list = list.filter((a) => a.grupo_id === filters.grupoId);
    }
    if (filters?.salonId) {
      const grupoIds = new Set(
        state.grupos
          .filter((g) => g.salon_id === filters.salonId)
          .map((g) => g.id),
      );
      list = list.filter((a) => grupoIds.has(a.grupo_id));
    }

    return [...list].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
    );
  },

  async getAlumnoById(id: string) {
    const state = readState();
    return state.alumnos.find((a) => a.id === id) ?? null;
  },

  async listPuntuaciones(filters) {
    const state = readState();
    let list = state.puntuaciones;

    if (filters?.alumnoId) {
      list = list.filter((p) => p.alumno_id === filters.alumnoId);
    }
    if (!filters?.incluirAnuladas) {
      list = list.filter((p) => !p.anulada);
    }

    return [...list].sort(
      (a, b) => Date.parse(b.fecha) - Date.parse(a.fecha),
    );
  },

  async listProductos(filters) {
    const state = readState();
    let list = state.productos;

    if (filters?.soloActivos) {
      list = list.filter((p) => p.activo);
    }
    if (filters?.categoria) {
      list = list.filter((p) => p.categoria === filters.categoria);
    }

    return [...list].sort((a, b) => a.orden - b.orden);
  },

  async listPedidos(filters) {
    const state = readState();
    let list = state.pedidos;

    if (filters?.estado) {
      list = list.filter((p) => p.estado === filters.estado);
    }
    if (filters?.alias) {
      const needle = filters.alias.trim().toLowerCase();
      list = list.filter((p) =>
        p.alias_alumno.toLowerCase().includes(needle),
      );
    }

    return [...list].sort(
      (a, b) => Date.parse(b.creado_en) - Date.parse(a.creado_en),
    );
  },

  async getPedidoById(id: string) {
    const state = readState();
    return state.pedidos.find((p) => p.id === id) ?? null;
  },

  async getPerfilProfesor() {
    const state = readState();
    return state.perfilProfesor;
  },

  async createPedido(input: CreatePedidoInput) {
    const state = readState();
    const producto = state.productos.find((p) => p.id === input.producto_id);
    if (!producto) {
      throw new Error("El producto seleccionado no existe");
    }

    const nowIso = new Date().toISOString();
    const nuevo: Pedido = {
      id: generateId("pedido"),
      producto_id: input.producto_id,
      cantidad: input.cantidad,
      alias_alumno: input.alias_alumno.trim(),
      nota: input.nota?.trim() || null,
      estado: "pendiente",
      creado_en: nowIso,
      actualizado_en: nowIso,
    };

    state.pedidos.unshift(nuevo);
    writeState(state);
    return nuevo;
  },

  async updateSalon(id: string, input: UpdateSalonInput) {
    const state = readState();
    const idx = state.salones.findIndex((s) => s.id === id);
    if (idx === -1) {
      throw new Error("Salón no encontrado");
    }

    const updated: Salon = {
      ...state.salones[idx],
      nombre: input.nombre.trim(),
      orden: input.orden,
      notas_publicas: input.notas_publicas,
    };
    state.salones[idx] = updated;
    writeState(state);
    return updated;
  },

  async createGrupo(input: CreateGrupoInput) {
    const state = readState();
    const salonExiste = state.salones.some((s) => s.id === input.salon_id);
    if (!salonExiste) {
      throw new Error("El salón seleccionado no existe");
    }

    const nuevo: Grupo = {
      id: generateId("grupo"),
      salon_id: input.salon_id,
      nombre: input.nombre.trim(),
      orden: input.orden,
    };
    state.grupos.push(nuevo);
    writeState(state);
    return nuevo;
  },

  async updateGrupo(id: string, input: UpdateGrupoInput) {
    const state = readState();
    const idx = state.grupos.findIndex((g) => g.id === id);
    if (idx === -1) {
      throw new Error("Grupo no encontrado");
    }

    const updated: Grupo = {
      ...state.grupos[idx],
      salon_id: input.salon_id,
      nombre: input.nombre.trim(),
      orden: input.orden,
    };
    state.grupos[idx] = updated;
    writeState(state);
    return updated;
  },

  async deleteGrupo(id: string) {
    const state = readState();
    const tieneAlumnos = state.alumnos.some((a) => a.grupo_id === id);
    if (tieneAlumnos) {
      throw new Error(
        "No se puede eliminar el grupo porque tiene alumnos asignados. Reasígnalos antes de eliminarlo.",
      );
    }

    state.grupos = state.grupos.filter((g) => g.id !== id);
    writeState(state);
  },

  async createAlumno(input: CreateAlumnoInput) {
    const state = readState();
    const grupoExiste = state.grupos.some((g) => g.id === input.grupo_id);
    if (!grupoExiste) {
      throw new Error("El grupo seleccionado no existe");
    }

    const nuevo: Alumno = {
      id: generateId("alumno"),
      nombre: input.nombre.trim(),
      grupo_id: input.grupo_id,
      codigo: input.codigo?.trim() || null,
      activo: input.activo ?? true,
    };
    state.alumnos.push(nuevo);
    writeState(state);
    return nuevo;
  },

  async updateAlumno(id: string, input: UpdateAlumnoInput) {
    const state = readState();
    const idx = state.alumnos.findIndex((a) => a.id === id);
    if (idx === -1) {
      throw new Error("Alumno no encontrado");
    }

    const updated: Alumno = {
      ...state.alumnos[idx],
      nombre: input.nombre.trim(),
      grupo_id: input.grupo_id,
      codigo: input.codigo?.trim() || null,
      activo: input.activo,
    };
    state.alumnos[idx] = updated;
    writeState(state);
    return updated;
  },

  async deleteAlumno(id: string) {
    const state = readState();
    state.alumnos = state.alumnos.filter((a) => a.id !== id);
    state.puntuaciones = state.puntuaciones.filter((p) => p.alumno_id !== id);
    writeState(state);
  },

  async createPuntuacion(input: CreatePuntuacionInput) {
    const state = readState();
    const alumnoExiste = state.alumnos.some((a) => a.id === input.alumno_id);
    if (!alumnoExiste) {
      throw new Error("El alumno seleccionado no existe");
    }

    const nueva: Puntuacion = {
      id: generateId("punt"),
      alumno_id: input.alumno_id,
      puntos: input.puntos,
      comentario: input.comentario?.trim() || null,
      fecha: input.fecha ?? new Date().toISOString(),
      autor: input.autor?.trim() || "Profesor",
      anulada: false,
      motivo_anulacion: null,
    };
    state.puntuaciones.unshift(nueva);
    writeState(state);
    return nueva;
  },

  async updatePuntuacion(id: string, input: UpdatePuntuacionInput) {
    const state = readState();
    const idx = state.puntuaciones.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error("Puntuación no encontrada");
    }

    const updated: Puntuacion = {
      ...state.puntuaciones[idx],
      puntos: input.puntos,
      comentario: input.comentario?.trim() || null,
    };
    state.puntuaciones[idx] = updated;
    writeState(state);
    return updated;
  },

  async anularPuntuacion(id: string, motivo: string) {
    const state = readState();
    const idx = state.puntuaciones.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error("Puntuación no encontrada");
    }

    const updated: Puntuacion = {
      ...state.puntuaciones[idx],
      anulada: true,
      motivo_anulacion: motivo.trim(),
    };
    state.puntuaciones[idx] = updated;
    writeState(state);
    return updated;
  },

  async reactivarPuntuacion(id: string) {
    const state = readState();
    const idx = state.puntuaciones.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error("Puntuación no encontrada");
    }

    const updated: Puntuacion = {
      ...state.puntuaciones[idx],
      anulada: false,
      motivo_anulacion: null,
    };
    state.puntuaciones[idx] = updated;
    writeState(state);
    return updated;
  },

  async deletePuntuacion(id: string) {
    const state = readState();
    state.puntuaciones = state.puntuaciones.filter((p) => p.id !== id);
    writeState(state);
  },

  async createProducto(input: CreateProductoInput) {
    const state = readState();
    const nuevo: Producto = {
      id: generateId("prod"),
      nombre: input.nombre.trim(),
      categoria: input.categoria.trim(),
      descripcion: input.descripcion?.trim() || null,
      precio: input.precio,
      activo: input.activo ?? true,
      orden: input.orden ?? state.productos.length + 1,
      imagen_url: input.imagen_url?.trim() || null,
    };
    state.productos.push(nuevo);
    writeState(state);
    return nuevo;
  },

  async updateProducto(id: string, input: UpdateProductoInput) {
    const state = readState();
    const idx = state.productos.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error("Producto no encontrado");
    }

    const updated: Producto = {
      ...state.productos[idx],
      nombre: input.nombre.trim(),
      categoria: input.categoria.trim(),
      descripcion: input.descripcion?.trim() || null,
      precio: input.precio,
      activo: input.activo,
      orden: input.orden,
      imagen_url: input.imagen_url?.trim() || null,
    };
    state.productos[idx] = updated;
    writeState(state);
    return updated;
  },

  async deleteProducto(id: string) {
    const state = readState();
    const tienePedidos = state.pedidos.some((p) => p.producto_id === id);
    if (tienePedidos) {
      throw new Error(
        "No se puede eliminar el producto porque tiene pedidos asociados. Desactívalo (activo: false) para ocultarlo del catálogo.",
      );
    }

    state.productos = state.productos.filter((p) => p.id !== id);
    writeState(state);
  },

  async updatePedidoEstado(id: string, estado: PedidoEstado) {
    const state = readState();
    const idx = state.pedidos.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error("Pedido no encontrado");
    }

    const updated: Pedido = {
      ...state.pedidos[idx],
      estado,
      actualizado_en: new Date().toISOString(),
    };
    state.pedidos[idx] = updated;
    writeState(state);
    return updated;
  },

  async deletePedido(id: string) {
    const state = readState();
    state.pedidos = state.pedidos.filter((p) => p.id !== id);
    writeState(state);
  },

  async updatePerfilProfesor(input: UpdatePerfilInput) {
    const state = readState();
    const updated: PerfilProfesor = {
      ...state.perfilProfesor,
      nombre: input.nombre.trim(),
      bio: input.bio.trim(),
      pasiones: input.pasiones.map((item) => item.trim()).filter(Boolean),
      hobbies: input.hobbies.map((item) => item.trim()).filter(Boolean),
      juegos: input.juegos.map((item) => item.trim()).filter(Boolean),
      foto_url: input.foto_url?.trim() || null,
      extra: input.extra === undefined ? state.perfilProfesor.extra : input.extra,
    };
    state.perfilProfesor = updated;
    writeState(state);
    return updated;
  },
};
