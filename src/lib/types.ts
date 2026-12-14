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
