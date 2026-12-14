import type { DataSource } from "@/lib/data-source";

const NOT_IMPLEMENTED_MESSAGE =
  "SupabaseDataSource pendiente de implementar en Tarea 5";

function notImplemented(): never {
  throw new Error(NOT_IMPLEMENTED_MESSAGE);
}

export const supabaseDataSource: DataSource = {
  async getSnapshot() {
    return notImplemented();
  },
  async listSalones() {
    return notImplemented();
  },
  async getSalonById() {
    return notImplemented();
  },
  async listGrupos() {
    return notImplemented();
  },
  async listAlumnos() {
    return notImplemented();
  },
  async getAlumnoById() {
    return notImplemented();
  },
  async listPuntuaciones() {
    return notImplemented();
  },
  async listProductos() {
    return notImplemented();
  },
  async listPedidos() {
    return notImplemented();
  },
  async getPedidoById() {
    return notImplemented();
  },
  async getPerfilProfesor() {
    return notImplemented();
  },
  async createPedido() {
    return notImplemented();
  },
  async updateSalon() {
    return notImplemented();
  },
  async createGrupo() {
    return notImplemented();
  },
  async updateGrupo() {
    return notImplemented();
  },
  async deleteGrupo() {
    return notImplemented();
  },
  async createAlumno() {
    return notImplemented();
  },
  async updateAlumno() {
    return notImplemented();
  },
  async deleteAlumno() {
    return notImplemented();
  },
  async createPuntuacion() {
    return notImplemented();
  },
  async updatePuntuacion() {
    return notImplemented();
  },
  async anularPuntuacion() {
    return notImplemented();
  },
  async reactivarPuntuacion() {
    return notImplemented();
  },
  async deletePuntuacion() {
    return notImplemented();
  },
  async createProducto() {
    return notImplemented();
  },
  async updateProducto() {
    return notImplemented();
  },
  async deleteProducto() {
    return notImplemented();
  },
  async updatePedidoEstado() {
    return notImplemented();
  },
  async deletePedido() {
    return notImplemented();
  },
  async updatePerfilProfesor() {
    return notImplemented();
  },
};
