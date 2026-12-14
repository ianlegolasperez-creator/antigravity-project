import { demoDataSource } from "@/lib/demo/demo-data-source";
import { supabaseDataSource } from "@/lib/supabase/supabase-data-source";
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

export interface DataSource {
  // Lecturas
  getSnapshot(): Promise<DemoState>;
  listSalones(): Promise<Salon[]>;
  getSalonById(id: string): Promise<Salon | null>;
  listGrupos(salonId?: string): Promise<Grupo[]>;
  listAlumnos(filters?: {
    grupoId?: string;
    salonId?: string;
    soloActivos?: boolean;
  }): Promise<Alumno[]>;
  getAlumnoById(id: string): Promise<Alumno | null>;
  listPuntuaciones(filters?: {
    alumnoId?: string;
    incluirAnuladas?: boolean;
  }): Promise<Puntuacion[]>;
  listProductos(filters?: {
    soloActivos?: boolean;
    categoria?: string;
  }): Promise<Producto[]>;
  listPedidos(filters?: {
    estado?: PedidoEstado;
    alias?: string;
  }): Promise<Pedido[]>;
  getPedidoById(id: string): Promise<Pedido | null>;
  getPerfilProfesor(): Promise<PerfilProfesor>;

  // Escritura pública
  createPedido(input: CreatePedidoInput): Promise<Pedido>;

  // Escrituras admin
  updateSalon(id: string, input: UpdateSalonInput): Promise<Salon>;
  createGrupo(input: CreateGrupoInput): Promise<Grupo>;
  updateGrupo(id: string, input: UpdateGrupoInput): Promise<Grupo>;
  deleteGrupo(id: string): Promise<void>;
  createAlumno(input: CreateAlumnoInput): Promise<Alumno>;
  updateAlumno(id: string, input: UpdateAlumnoInput): Promise<Alumno>;
  deleteAlumno(id: string): Promise<void>;
  createPuntuacion(input: CreatePuntuacionInput): Promise<Puntuacion>;
  updatePuntuacion(
    id: string,
    input: UpdatePuntuacionInput,
  ): Promise<Puntuacion>;
  anularPuntuacion(id: string, motivo: string): Promise<Puntuacion>;
  reactivarPuntuacion(id: string): Promise<Puntuacion>;
  deletePuntuacion(id: string): Promise<void>;
  createProducto(input: CreateProductoInput): Promise<Producto>;
  updateProducto(id: string, input: UpdateProductoInput): Promise<Producto>;
  deleteProducto(id: string): Promise<void>;
  updatePedidoEstado(id: string, estado: PedidoEstado): Promise<Pedido>;
  deletePedido(id: string): Promise<void>;
  updatePerfilProfesor(input: UpdatePerfilInput): Promise<PerfilProfesor>;
}

export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO === "1") {
    return true;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !url || !anonKey;
}

export function getDataSource(): DataSource {
  return isDemoMode() ? demoDataSource : supabaseDataSource;
}
