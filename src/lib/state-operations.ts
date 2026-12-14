import { SEED_VERSION } from "@/data/seed";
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

export function generateEntityId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function cloneAulaState(state: DemoState): DemoState {
  return structuredClone(state);
}

export function isValidAulaState(value: unknown): value is DemoState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DemoState>;
  return (
    candidate.version === SEED_VERSION &&
    Array.isArray(candidate.salones) &&
    Array.isArray(candidate.grupos) &&
    Array.isArray(candidate.alumnos) &&
    Array.isArray(candidate.puntuaciones) &&
    Array.isArray(candidate.productos) &&
    Array.isArray(candidate.pedidos) &&
    Boolean(candidate.perfilProfesor) &&
    typeof candidate.perfilProfesor === "object"
  );
}

// --- Lecturas puras ---

export function querySalones(state: DemoState): Salon[] {
  return [...state.salones].sort((a, b) => a.orden - b.orden);
}

export function querySalonById(state: DemoState, id: string): Salon | null {
  return state.salones.find((s) => s.id === id) ?? null;
}

export function queryGrupos(state: DemoState, salonId?: string): Grupo[] {
  const list = salonId
    ? state.grupos.filter((g) => g.salon_id === salonId)
    : state.grupos;
  return [...list].sort((a, b) => a.orden - b.orden);
}

export function queryAlumnos(
  state: DemoState,
  filters?: {
    grupoId?: string;
    salonId?: string;
    soloActivos?: boolean;
  },
): Alumno[] {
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
}

export function queryAlumnoById(state: DemoState, id: string): Alumno | null {
  return state.alumnos.find((a) => a.id === id) ?? null;
}

export function queryPuntuaciones(
  state: DemoState,
  filters?: {
    alumnoId?: string;
    incluirAnuladas?: boolean;
  },
): Puntuacion[] {
  let list = state.puntuaciones;

  if (filters?.alumnoId) {
    list = list.filter((p) => p.alumno_id === filters.alumnoId);
  }
  if (!filters?.incluirAnuladas) {
    list = list.filter((p) => !p.anulada);
  }

  return [...list].sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
}

export function queryProductos(
  state: DemoState,
  filters?: {
    soloActivos?: boolean;
    categoria?: string;
  },
): Producto[] {
  let list = state.productos;

  if (filters?.soloActivos) {
    list = list.filter((p) => p.activo);
  }
  if (filters?.categoria) {
    list = list.filter((p) => p.categoria === filters.categoria);
  }

  return [...list].sort((a, b) => a.orden - b.orden);
}

export function queryPedidos(
  state: DemoState,
  filters?: {
    estado?: PedidoEstado;
    alias?: string;
  },
): Pedido[] {
  let list = state.pedidos;

  if (filters?.estado) {
    list = list.filter((p) => p.estado === filters.estado);
  }
  if (filters?.alias) {
    const needle = filters.alias.trim().toLowerCase();
    list = list.filter((p) => p.alias_alumno.toLowerCase().includes(needle));
  }

  return [...list].sort(
    (a, b) => Date.parse(b.creado_en) - Date.parse(a.creado_en),
  );
}

export function queryPedidoById(state: DemoState, id: string): Pedido | null {
  return state.pedidos.find((p) => p.id === id) ?? null;
}

export function queryPerfilProfesor(state: DemoState): PerfilProfesor {
  return cloneAulaState(state).perfilProfesor;
}

// --- Mutaciones puras (clonan el estado y devuelven { nextState, result }) ---

export function mutateCreatePedido(
  current: DemoState,
  input: CreatePedidoInput,
): { nextState: DemoState; result: Pedido } {
  const state = cloneAulaState(current);
  const producto = state.productos.find((p) => p.id === input.producto_id);
  if (!producto) {
    throw new Error("El producto seleccionado no existe");
  }

  const nowIso = new Date().toISOString();
  const nuevo: Pedido = {
    id: generateEntityId("pedido"),
    producto_id: input.producto_id,
    cantidad: input.cantidad,
    alias_alumno: input.alias_alumno.trim(),
    nota: input.nota?.trim() || null,
    estado: "pendiente",
    creado_en: nowIso,
    actualizado_en: nowIso,
  };

  state.pedidos.unshift(nuevo);
  return { nextState: state, result: nuevo };
}

export function mutateUpdateSalon(
  current: DemoState,
  id: string,
  input: UpdateSalonInput,
): { nextState: DemoState; result: Salon } {
  const state = cloneAulaState(current);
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
  return { nextState: state, result: updated };
}

export function mutateCreateGrupo(
  current: DemoState,
  input: CreateGrupoInput,
): { nextState: DemoState; result: Grupo } {
  const state = cloneAulaState(current);
  const salonExiste = state.salones.some((s) => s.id === input.salon_id);
  if (!salonExiste) {
    throw new Error("El salón seleccionado no existe");
  }

  const nuevo: Grupo = {
    id: generateEntityId("grupo"),
    salon_id: input.salon_id,
    nombre: input.nombre.trim(),
    orden: input.orden,
  };
  state.grupos.push(nuevo);
  return { nextState: state, result: nuevo };
}

export function mutateUpdateGrupo(
  current: DemoState,
  id: string,
  input: UpdateGrupoInput,
): { nextState: DemoState; result: Grupo } {
  const state = cloneAulaState(current);
  const idx = state.grupos.findIndex((g) => g.id === id);
  if (idx === -1) {
    throw new Error("Grupo no encontrado");
  }
  const salonExiste = state.salones.some((s) => s.id === input.salon_id);
  if (!salonExiste) {
    throw new Error("El salón seleccionado no existe");
  }

  const updated: Grupo = {
    ...state.grupos[idx],
    salon_id: input.salon_id,
    nombre: input.nombre.trim(),
    orden: input.orden,
  };
  state.grupos[idx] = updated;
  return { nextState: state, result: updated };
}

export function mutateDeleteGrupo(
  current: DemoState,
  id: string,
): { nextState: DemoState; result: undefined } {
  const state = cloneAulaState(current);
  const tieneAlumnos = state.alumnos.some((a) => a.grupo_id === id);
  if (tieneAlumnos) {
    throw new Error(
      "No se puede eliminar el grupo porque tiene alumnos asignados. Reasígnalos antes de eliminarlo.",
    );
  }

  state.grupos = state.grupos.filter((g) => g.id !== id);
  return { nextState: state, result: undefined };
}

export function mutateCreateAlumno(
  current: DemoState,
  input: CreateAlumnoInput,
): { nextState: DemoState; result: Alumno } {
  const state = cloneAulaState(current);
  const grupoExiste = state.grupos.some((g) => g.id === input.grupo_id);
  if (!grupoExiste) {
    throw new Error("El grupo seleccionado no existe");
  }

  const nuevo: Alumno = {
    id: generateEntityId("alumno"),
    nombre: input.nombre.trim(),
    grupo_id: input.grupo_id,
    codigo: input.codigo?.trim() || null,
    activo: input.activo ?? true,
  };
  state.alumnos.push(nuevo);
  return { nextState: state, result: nuevo };
}

export function mutateUpdateAlumno(
  current: DemoState,
  id: string,
  input: UpdateAlumnoInput,
): { nextState: DemoState; result: Alumno } {
  const state = cloneAulaState(current);
  const idx = state.alumnos.findIndex((a) => a.id === id);
  if (idx === -1) {
    throw new Error("Alumno no encontrado");
  }
  const grupoExiste = state.grupos.some((g) => g.id === input.grupo_id);
  if (!grupoExiste) {
    throw new Error("El grupo seleccionado no existe");
  }

  const updated: Alumno = {
    ...state.alumnos[idx],
    nombre: input.nombre.trim(),
    grupo_id: input.grupo_id,
    codigo: input.codigo?.trim() || null,
    activo: input.activo,
  };
  state.alumnos[idx] = updated;
  return { nextState: state, result: updated };
}

export function mutateDeleteAlumno(
  current: DemoState,
  id: string,
): { nextState: DemoState; result: undefined } {
  const state = cloneAulaState(current);
  state.alumnos = state.alumnos.filter((a) => a.id !== id);
  state.puntuaciones = state.puntuaciones.filter((p) => p.alumno_id !== id);
  return { nextState: state, result: undefined };
}

export function mutateCreatePuntuacion(
  current: DemoState,
  input: CreatePuntuacionInput,
): { nextState: DemoState; result: Puntuacion } {
  const state = cloneAulaState(current);
  const alumnoExiste = state.alumnos.some((a) => a.id === input.alumno_id);
  if (!alumnoExiste) {
    throw new Error("El alumno seleccionado no existe");
  }

  const nueva: Puntuacion = {
    id: generateEntityId("punt"),
    alumno_id: input.alumno_id,
    puntos: input.puntos,
    comentario: input.comentario?.trim() || null,
    fecha: input.fecha ?? new Date().toISOString(),
    autor: input.autor?.trim() || "Profesor",
    anulada: false,
    motivo_anulacion: null,
  };
  state.puntuaciones.unshift(nueva);
  return { nextState: state, result: nueva };
}

export function mutateUpdatePuntuacion(
  current: DemoState,
  id: string,
  input: UpdatePuntuacionInput,
): { nextState: DemoState; result: Puntuacion } {
  const state = cloneAulaState(current);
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
  return { nextState: state, result: updated };
}

export function mutateAnularPuntuacion(
  current: DemoState,
  id: string,
  motivo: string,
): { nextState: DemoState; result: Puntuacion } {
  const state = cloneAulaState(current);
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
  return { nextState: state, result: updated };
}

export function mutateReactivarPuntuacion(
  current: DemoState,
  id: string,
): { nextState: DemoState; result: Puntuacion } {
  const state = cloneAulaState(current);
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
  return { nextState: state, result: updated };
}

export function mutateDeletePuntuacion(
  current: DemoState,
  id: string,
): { nextState: DemoState; result: undefined } {
  const state = cloneAulaState(current);
  state.puntuaciones = state.puntuaciones.filter((p) => p.id !== id);
  return { nextState: state, result: undefined };
}

export function mutateCreateProducto(
  current: DemoState,
  input: CreateProductoInput,
): { nextState: DemoState; result: Producto } {
  const state = cloneAulaState(current);
  const nuevo: Producto = {
    id: generateEntityId("prod"),
    nombre: input.nombre.trim(),
    categoria: input.categoria.trim(),
    descripcion: input.descripcion?.trim() || null,
    precio: input.precio,
    activo: input.activo ?? true,
    orden: input.orden ?? state.productos.length + 1,
    imagen_url: input.imagen_url?.trim() || null,
  };
  state.productos.push(nuevo);
  return { nextState: state, result: nuevo };
}

export function mutateUpdateProducto(
  current: DemoState,
  id: string,
  input: UpdateProductoInput,
): { nextState: DemoState; result: Producto } {
  const state = cloneAulaState(current);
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
  return { nextState: state, result: updated };
}

export function mutateDeleteProducto(
  current: DemoState,
  id: string,
): { nextState: DemoState; result: undefined } {
  const state = cloneAulaState(current);
  const tienePedidos = state.pedidos.some((p) => p.producto_id === id);
  if (tienePedidos) {
    throw new Error(
      "No se puede eliminar el producto porque tiene pedidos asociados. Desactívalo (activo: false) para ocultarlo del catálogo.",
    );
  }

  state.productos = state.productos.filter((p) => p.id !== id);
  return { nextState: state, result: undefined };
}

export function mutateUpdatePedidoEstado(
  current: DemoState,
  id: string,
  estado: PedidoEstado,
): { nextState: DemoState; result: Pedido } {
  const state = cloneAulaState(current);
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
  return { nextState: state, result: updated };
}

export function mutateDeletePedido(
  current: DemoState,
  id: string,
): { nextState: DemoState; result: undefined } {
  const state = cloneAulaState(current);
  state.pedidos = state.pedidos.filter((p) => p.id !== id);
  return { nextState: state, result: undefined };
}

export function mutateUpdatePerfilProfesor(
  current: DemoState,
  input: UpdatePerfilInput,
): { nextState: DemoState; result: PerfilProfesor } {
  const state = cloneAulaState(current);
  const updated: PerfilProfesor = {
    ...state.perfilProfesor,
    nombre: input.nombre.trim(),
    bio: input.bio.trim(),
    pasiones: input.pasiones.map((item) => item.trim()).filter(Boolean),
    hobbies: input.hobbies.map((item) => item.trim()).filter(Boolean),
    juegos: input.juegos.map((item) => item.trim()).filter(Boolean),
    foto_url: input.foto_url?.trim() || null,
    extra:
      input.extra === undefined ? state.perfilProfesor.extra : input.extra,
  };
  state.perfilProfesor = updated;
  return { nextState: state, result: updated };
}
