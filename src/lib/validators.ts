import { z } from "zod";

const optionalHttpUrlSchema = z
  .union([
    z
      .string()
      .trim()
      .refine(
        (val) => {
          if (val === "") return true;
          try {
            const parsed = new URL(val);
            return parsed.protocol === "http:" || parsed.protocol === "https:";
          } catch {
            return false;
          }
        },
        { message: "La URL debe comenzar con http:// o https://" },
      ),
    z.null(),
  ])
  .optional()
  .transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    return val;
  });

const optionalTrimmedString = (max: number, label: string) =>
  z
    .union([
      z.string().trim().max(max, `${label} no puede superar los ${max} caracteres`),
      z.null(),
    ])
    .optional()
    .transform((val) => {
      if (val === undefined || val === null || val === "") return null;
      return val;
    });

export const createPuntuacionSchema = z.object({
  alumno_id: z.string().trim().min(1, "Debe seleccionar un alumno"),
  puntos: z.coerce
    .number({ message: "Los puntos deben ser un número" })
    .int("Los puntos deben ser un número entero")
    .min(1, "La puntuación mínima es 1")
    .max(5, "La puntuación máxima es 5"),
  comentario: optionalTrimmedString(300, "El comentario"),
  autor: z
    .string()
    .trim()
    .min(1, "El autor es obligatorio")
    .max(80, "El autor no puede superar los 80 caracteres")
    .default("Profesor"),
  fecha: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "La fecha debe tener un formato ISO válido",
    })
    .optional(),
});

export const updatePuntuacionSchema = z.object({
  puntos: z.coerce
    .number({ message: "Los puntos deben ser un número" })
    .int("Los puntos deben ser un número entero")
    .min(1, "La puntuación mínima es 1")
    .max(5, "La puntuación máxima es 5"),
  comentario: optionalTrimmedString(300, "El comentario"),
});

export const anularPuntuacionSchema = z.object({
  motivo_anulacion: z
    .string()
    .trim()
    .min(3, "El motivo de anulación debe tener al menos 3 caracteres")
    .max(240, "El motivo de anulación no puede superar los 240 caracteres"),
});

export const updateSalonSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre del salón debe tener al menos 2 caracteres")
    .max(60, "El nombre del salón no puede superar los 60 caracteres"),
  orden: z.coerce
    .number({ message: "El orden debe ser un número" })
    .int("El orden debe ser un número entero")
    .min(1, "El orden mínimo es 1"),
  notas_publicas: z.boolean({
    message: "El indicador de notas públicas debe ser verdadero o falso",
  }),
});

export const grupoSchema = z.object({
  salon_id: z.string().trim().min(1, "Debe seleccionar un salón"),
  nombre: z
    .string()
    .trim()
    .min(1, "El nombre del grupo es obligatorio")
    .max(60, "El nombre del grupo no puede superar los 60 caracteres"),
  orden: z.coerce
    .number({ message: "El orden debe ser un número" })
    .int("El orden debe ser un número entero")
    .min(1, "El orden mínimo es 1"),
});

export const alumnoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre del alumno debe tener al menos 2 caracteres")
    .max(80, "El nombre del alumno no puede superar los 80 caracteres"),
  grupo_id: z.string().trim().min(1, "Debe seleccionar un grupo"),
  codigo: optionalTrimmedString(20, "El código"),
  activo: z.boolean().default(true),
});

export const productoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre del producto debe tener al menos 2 caracteres")
    .max(80, "El nombre del producto no puede superar los 80 caracteres"),
  categoria: z
    .string()
    .trim()
    .min(1, "La categoría es obligatoria")
    .max(40, "La categoría no puede superar los 40 caracteres"),
  descripcion: optionalTrimmedString(400, "La descripción"),
  precio: z.coerce
    .number({ message: "El precio debe ser un número" })
    .min(0, "El precio no puede ser negativo"),
  activo: z.boolean().default(true),
  orden: z.coerce
    .number({ message: "El orden debe ser un número" })
    .int("El orden debe ser un número entero")
    .min(0, "El orden mínimo es 0")
    .default(0),
  imagen_url: optionalHttpUrlSchema,
});

export const createPedidoSchema = z.object({
  producto_id: z.string().trim().min(1, "Debe seleccionar un producto"),
  cantidad: z.coerce
    .number({ message: "La cantidad debe ser un número" })
    .int("La cantidad debe ser un número entero")
    .min(1, "La cantidad mínima es 1")
    .max(99, "La cantidad máxima es 99"),
  alias_alumno: z
    .string()
    .trim()
    .min(2, "Tu nombre o alias debe tener al menos 2 caracteres")
    .max(60, "Tu nombre o alias no puede superar los 60 caracteres"),
  nota: optionalTrimmedString(300, "La nota"),
});

export const pedidoEstadoSchema = z.enum(
  ["pendiente", "en_preparacion", "entregado", "cancelado"],
  {
    message:
      "Estado inválido. Debe ser pendiente, en_preparacion, entregado o cancelado",
  },
);

const chipListSchema = (label: string) =>
  z
    .array(
      z
        .string()
        .trim()
        .min(1, `Cada elemento de ${label} debe tener al menos 1 carácter`),
    )
    .max(20, `${label} no puede tener más de 20 elementos`);

export const perfilProfesorSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(80, "El nombre no puede superar los 80 caracteres"),
  bio: z
    .string()
    .trim()
    .min(10, "La biografía debe tener al menos 10 caracteres")
    .max(2000, "La biografía no puede superar los 2000 caracteres"),
  pasiones: chipListSchema("pasiones"),
  hobbies: chipListSchema("hobbies"),
  juegos: chipListSchema("juegos"),
  foto_url: optionalHttpUrlSchema,
  extra: z.record(z.string(), z.unknown()).nullable().optional(),
});
