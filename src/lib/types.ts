/**
 * Tipos de dominio según el esquema de REQUIREMENTS.md.
 */

export interface Salon {
  id: string;
  nombre: string;
  orden: number;
  notas_publicas: boolean;
}

export interface Grupo {
  id: string;
  salon_id: string;
  nombre: string;
  orden: number;
}

export interface Alumno {
  id: string;
  nombre: string;
  grupo_id: string;
  codigo: string | null;
  activo: boolean;
}

export type PuntosValor = 1 | 2 | 3 | 4 | 5;

export interface Puntuacion {
  id: string;
  alumno_id: string;
  puntos: PuntosValor;
  comentario: string | null;
  fecha: string;
  autor: string;
  anulada: boolean;
  motivo_anulacion: string | null;
}

export type ProductoCategoria =
  | "ia"
  | "streaming"
  | "recargas"
  | (string & {});

export interface Producto {
  id: string;
  nombre: string;
  categoria: ProductoCategoria;
  descripcion: string | null;
  precio: number;
  activo: boolean;
  orden: number;
  imagen_url: string | null;
}

export type PedidoEstado =
  | "pendiente"
  | "en_preparacion"
  | "entregado"
  | "cancelado";

export interface Pedido {
  id: string;
  producto_id: string;
  cantidad: number;
  alias_alumno: string;
  nota: string | null;
  estado: PedidoEstado;
  creado_en: string;
  actualizado_en: string;
}

export interface PerfilProfesor {
  id: string;
  nombre: string;
  bio: string;
  pasiones: string[];
  hobbies: string[];
  juegos: string[];
  foto_url: string | null;
  extra: Record<string, unknown> | null;
}

export type DateRangePreset = "todo" | "mes" | "trimestre" | "personalizado";

export interface DateRangeFilter {
  preset: DateRangePreset;
  desde?: string; // ISO date YYYY-MM-DD
  hasta?: string; // ISO date YYYY-MM-DD
}

export interface AlumnoRankingEntry {
  alumno: Alumno;
  grupoNombre: string;
  salonId: string;
  salonNombre: string;
  totalPuntos: number;
  participaciones: number;
  participacionesRecientes: number;
  ultimaParticipacion: string | null;
}

export interface GrupoRankingEntry {
  grupo: Grupo;
  salonNombre: string;
  totalPuntos: number;
  participaciones: number;
  participacionesRecientes: number;
  ultimaParticipacion: string | null;
  totalAlumnos: number;
}

export interface SalonRankingEntry {
  salon: Salon;
  totalPuntos: number;
  participaciones: number;
  participacionesRecientes: number;
  ultimaParticipacion: string | null;
  totalGrupos: number;
  totalAlumnos: number;
}

export interface RankingsResult {
  mejoresAlumnosGeneral: AlumnoRankingEntry[];
  mejoresGrupos: GrupoRankingEntry[];
  mejoresSalones: SalonRankingEntry[];
  mejoresAlumnosPorSalon: Record<string, AlumnoRankingEntry[]>;
  mejoresAlumnosPorGrupo: Record<string, AlumnoRankingEntry[]>;
}

export interface AlumnoFicha {
  alumno: Alumno;
  grupo: Grupo;
  salon: Salon;
  totalPuntos: number;
  promedio: number;
  participaciones: number;
  ultimaParticipacion: string | null;
  historial: Puntuacion[];
}

export interface DemoState {
  version: number;
  salones: Salon[];
  grupos: Grupo[];
  alumnos: Alumno[];
  puntuaciones: Puntuacion[];
  productos: Producto[];
  pedidos: Pedido[];
  perfilProfesor: PerfilProfesor;
}

export interface CreatePuntuacionInput {
  alumno_id: string;
  puntos: PuntosValor;
  comentario?: string | null;
  autor?: string;
  fecha?: string;
}

export interface UpdatePuntuacionInput {
  puntos: PuntosValor;
  comentario?: string | null;
}

export interface UpdateSalonInput {
  nombre: string;
  orden: number;
  notas_publicas: boolean;
}

export interface CreateGrupoInput {
  salon_id: string;
  nombre: string;
  orden: number;
}

export interface UpdateGrupoInput {
  salon_id: string;
  nombre: string;
  orden: number;
}

export interface CreateAlumnoInput {
  nombre: string;
  grupo_id: string;
  codigo?: string | null;
  activo?: boolean;
}

export interface UpdateAlumnoInput {
  nombre: string;
  grupo_id: string;
  codigo?: string | null;
  activo: boolean;
}

export interface CreateProductoInput {
  nombre: string;
  categoria: ProductoCategoria;
  descripcion?: string | null;
  precio: number;
  activo?: boolean;
  orden?: number;
  imagen_url?: string | null;
}

export interface UpdateProductoInput {
  nombre: string;
  categoria: ProductoCategoria;
  descripcion?: string | null;
  precio: number;
  activo: boolean;
  orden: number;
  imagen_url?: string | null;
}

export interface CreatePedidoInput {
  producto_id: string;
  cantidad: number;
  alias_alumno: string;
  nota?: string | null;
}

export interface UpdatePerfilInput {
  nombre: string;
  bio: string;
  pasiones: string[];
  hobbies: string[];
  juegos: string[];
  foto_url?: string | null;
  extra?: Record<string, unknown> | null;
}
