"use server";

import { revalidatePath } from "next/cache";
import { getDataSource } from "@/lib/data-source";
import type { CreatePedidoInput, Pedido } from "@/lib/types";
import { createPedidoSchema } from "@/lib/validators";

export async function crearPedidoPublicoAction(
  input: CreatePedidoInput,
): Promise<{ ok: true; data: Pedido } | { ok: false; error: string }> {
  const parsed = createPedidoSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos de solicitud inválidos",
    };
  }

  try {
    const pedido = await getDataSource().createPedido(parsed.data);
    revalidatePath("/catalogo");
    revalidatePath("/admin/pedidos");
    revalidatePath(`/pedido/${pedido.id}`);
    return { ok: true, data: pedido };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "No se pudo crear la solicitud. Inténtalo de nuevo.",
    };
  }
}
