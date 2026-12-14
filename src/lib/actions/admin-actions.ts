"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { getDataSource } from "@/lib/data-source";
import type {
  Alumno,
  CreateAlumnoInput,
  CreateGrupoInput,
  CreateProductoInput,
  CreatePuntuacionInput,
  Grupo,
  Pedido,
  PedidoEstado,
  PerfilProfesor,
  Producto,
  PuntosValor,
  Puntuacion,
  Salon,
  UpdateAlumnoInput,
  UpdateGrupoInput,
  UpdatePerfilInput,
  UpdateProductoInput,
  UpdatePuntuacionInput,
  UpdateSalonInput,
} from "@/lib/types";
import {
  alumnoSchema,
  anularPuntuacionSchema,
  createPuntuacionSchema,
  grupoSchema,
  pedidoEstadoSchema,
  perfilProfesorSchema,
  productoSchema,
  updatePuntuacionSchema,
  updateSalonSchema,
} from "@/lib/validators";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function formatError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function validateId(id: string): string | null {
  const clean = typeof id === "string" ? id.trim() : "";
  return clean.length > 0 ? clean : null;
}

function revalidateEvaluacionPaths(salonId?: string) {
  revalidatePath("/");
  revalidatePath("/rankings");
  revalidatePath("/alumnos");
  revalidatePath("/salones/[id]", "page");
  if (salonId) {
    revalidatePath(`/salones/${salonId}`);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/calificar");
  revalidatePath("/admin/alumnos");
}

function revalidateCatalogoPaths(pedidoId?: string) {
  revalidatePath("/");
  revalidatePath("/catalogo");
  revalidatePath("/pedido/[id]", "page");
  if (pedidoId) {
    revalidatePath(`/pedido/${pedidoId}`);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/productos");
  revalidatePath("/admin/pedidos");
}

export async function crearPuntuacionAction(
  input: CreatePuntuacionInput,
): Promise<ActionResult<Puntuacion>> {
  try {
    await requireAdminSession();
    const parsed = createPuntuacionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de puntuación inválidos",
      };
    }

    const creada = await getDataSource().createPuntuacion({
      alumno_id: parsed.data.alumno_id,
      puntos: parsed.data.puntos as PuntosValor,
      comentario: parsed.data.comentario,
      autor: parsed.data.autor,
      fecha: parsed.data.fecha,
    });
    revalidateEvaluacionPaths();
    return { ok: true, data: creada };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo guardar la puntuación."),
    };
  }
}

export async function editarPuntuacionAction(
  id: string,
  input: UpdatePuntuacionInput,
): Promise<ActionResult<Puntuacion>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de puntuación inválido." };
    }

    const parsed = updatePuntuacionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de puntuación inválidos",
      };
    }

    const actualizada = await getDataSource().updatePuntuacion(cleanId, {
      puntos: parsed.data.puntos as PuntosValor,
      comentario: parsed.data.comentario,
    });
    revalidateEvaluacionPaths();
    return { ok: true, data: actualizada };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo editar la puntuación."),
    };
  }
}

export async function anularPuntuacionAction(
  id: string,
  motivo: string,
): Promise<ActionResult<Puntuacion>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de puntuación inválido." };
    }

    const parsed = anularPuntuacionSchema.safeParse({
      motivo_anulacion: motivo,
    });
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Motivo de anulación inválido",
      };
    }

    const anulada = await getDataSource().anularPuntuacion(
      cleanId,
      parsed.data.motivo_anulacion,
    );
    revalidateEvaluacionPaths();
    return { ok: true, data: anulada };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo anular la puntuación."),
    };
  }
}

export async function reactivarPuntuacionAction(
  id: string,
): Promise<ActionResult<Puntuacion>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de puntuación inválido." };
    }

    const reactivada = await getDataSource().reactivarPuntuacion(cleanId);
    revalidateEvaluacionPaths();
    return { ok: true, data: reactivada };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo reactivar la puntuación."),
    };
  }
}

export async function borrarPuntuacionAction(
  id: string,
): Promise<ActionResult<null>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de puntuación inválido." };
    }

    await getDataSource().deletePuntuacion(cleanId);
    revalidateEvaluacionPaths();
    return { ok: true, data: null };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo eliminar la puntuación."),
    };
  }
}

export async function actualizarSalonAction(
  id: string,
  input: UpdateSalonInput,
): Promise<ActionResult<Salon>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de salón inválido." };
    }

    const parsed = updateSalonSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos del salón inválidos",
      };
    }

    const actualizado = await getDataSource().updateSalon(cleanId, parsed.data);
    revalidateEvaluacionPaths(cleanId);
    return { ok: true, data: actualizado };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo actualizar el salón."),
    };
  }
}

export async function crearGrupoAction(
  input: CreateGrupoInput,
): Promise<ActionResult<Grupo>> {
  try {
    await requireAdminSession();
    const parsed = grupoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos del grupo inválidos",
      };
    }

    const creado = await getDataSource().createGrupo(parsed.data);
    revalidateEvaluacionPaths(parsed.data.salon_id);
    return { ok: true, data: creado };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo crear el grupo."),
    };
  }
}

export async function actualizarGrupoAction(
  id: string,
  input: UpdateGrupoInput,
): Promise<ActionResult<Grupo>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de grupo inválido." };
    }

    const parsed = grupoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos del grupo inválidos",
      };
    }

    const actualizado = await getDataSource().updateGrupo(cleanId, parsed.data);
    revalidateEvaluacionPaths(parsed.data.salon_id);
    return { ok: true, data: actualizado };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo actualizar el grupo."),
    };
  }
}

export async function eliminarGrupoAction(
  id: string,
): Promise<ActionResult<null>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de grupo inválido." };
    }

    await getDataSource().deleteGrupo(cleanId);
    revalidateEvaluacionPaths();
    return { ok: true, data: null };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo eliminar el grupo."),
    };
  }
}

export async function crearAlumnoAction(
  input: CreateAlumnoInput,
): Promise<ActionResult<Alumno>> {
  try {
    await requireAdminSession();
    const parsed = alumnoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos del alumno inválidos",
      };
    }

    const creado = await getDataSource().createAlumno(parsed.data);
    revalidateEvaluacionPaths();
    return { ok: true, data: creado };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo crear el alumno."),
    };
  }
}

export async function actualizarAlumnoAction(
  id: string,
  input: UpdateAlumnoInput,
): Promise<ActionResult<Alumno>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de alumno inválido." };
    }

    const parsed = alumnoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos del alumno inválidos",
      };
    }

    const actualizado = await getDataSource().updateAlumno(
      cleanId,
      parsed.data,
    );
    revalidateEvaluacionPaths();
    return { ok: true, data: actualizado };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo actualizar el alumno."),
    };
  }
}

export async function eliminarAlumnoAction(
  id: string,
): Promise<ActionResult<null>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de alumno inválido." };
    }

    await getDataSource().deleteAlumno(cleanId);
    revalidateEvaluacionPaths();
    return { ok: true, data: null };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo eliminar el alumno."),
    };
  }
}

export async function crearProductoAction(
  input: CreateProductoInput,
): Promise<ActionResult<Producto>> {
  try {
    await requireAdminSession();
    const parsed = productoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Datos del producto inválidos",
      };
    }

    const creado = await getDataSource().createProducto(parsed.data);
    revalidateCatalogoPaths();
    return { ok: true, data: creado };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo crear el producto."),
    };
  }
}

export async function actualizarProductoAction(
  id: string,
  input: UpdateProductoInput,
): Promise<ActionResult<Producto>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de producto inválido." };
    }

    const parsed = productoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Datos del producto inválidos",
      };
    }

    const actualizado = await getDataSource().updateProducto(
      cleanId,
      parsed.data,
    );
    revalidateCatalogoPaths();
    return { ok: true, data: actualizado };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo actualizar el producto."),
    };
  }
}

export async function eliminarProductoAction(
  id: string,
): Promise<ActionResult<null>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de producto inválido." };
    }

    await getDataSource().deleteProducto(cleanId);
    revalidateCatalogoPaths();
    return { ok: true, data: null };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo eliminar el producto."),
    };
  }
}

export async function cambiarEstadoPedidoAction(
  id: string,
  estado: PedidoEstado,
): Promise<ActionResult<Pedido>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de pedido inválido." };
    }

    const parsed = pedidoEstadoSchema.safeParse(estado);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Estado de pedido inválido",
      };
    }

    const actualizado = await getDataSource().updatePedidoEstado(
      cleanId,
      parsed.data,
    );
    revalidateCatalogoPaths(cleanId);
    return { ok: true, data: actualizado };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo cambiar el estado del pedido."),
    };
  }
}

export async function eliminarPedidoAction(
  id: string,
): Promise<ActionResult<null>> {
  try {
    await requireAdminSession();
    const cleanId = validateId(id);
    if (!cleanId) {
      return { ok: false, error: "Identificador de pedido inválido." };
    }

    await getDataSource().deletePedido(cleanId);
    revalidateCatalogoPaths(cleanId);
    return { ok: true, data: null };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo eliminar el pedido."),
    };
  }
}

export async function actualizarPerfilProfesorAction(
  input: UpdatePerfilInput,
): Promise<ActionResult<PerfilProfesor>> {
  try {
    await requireAdminSession();
    const parsed = perfilProfesorSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Datos del perfil inválidos",
      };
    }

    const actualizado = await getDataSource().updatePerfilProfesor(parsed.data);
    revalidatePath("/sobre-mi");
    revalidatePath("/admin");
    revalidatePath("/admin/perfil");
    return { ok: true, data: actualizado };
  } catch (error) {
    return {
      ok: false,
      error: formatError(error, "No se pudo actualizar el perfil."),
    };
  }
}
