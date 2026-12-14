# REQUIREMENTS.md — Sistema de evaluación + perfil del profesor + catálogo

> Requisitos confirmados por el profesor. **Decisiones de arquitectura cerradas** salvo
> lo marcado como ⚙️ (configurable en runtime).

---

## Visión

Una app web donde el profesor evalúa a sus alumnos, cualquiera puede entrar y ver el
estado de la clase, y además hay un espacio personal del profesor y un catálogo de
productos (IA, streaming, recargas).

---

## Decisiones de arquitectura (✅ confirmadas)

| # | Decisión | Valor |
|---|----------|-------|
| 1 | Acceso | **Público: cualquiera entra y ve.** Sin registro para ver. Zona del profe con PIN de administrador. |
| 2 | Datos | **Supabase** (Postgres + Auth + RLS) en la nube. |
| 3 | Tienda | **Catálogo + solicitud.** Sin pasarela de pago. El alumno pide, el profesor entrega y gestiona. |
| 4 | Uso | **Mixto:** el profe en el aula (portátil/proyector) + alumnos desde sus teléfonos con datos. |
| 5 | Stack | **Next.js (App Router) + Supabase + TypeScript.** Una sola app, login y datos incluidos. |

---

## Modelo de acceso (detalle de la decisión 1)

- **Vista pública (sin cuenta):** rankings, "Sobre mí", catálogo, y tablero de notas.
- **Mi nota:** el alumno busca su nombre en el buscador y ve su ficha: total, promedio,
  nº de participaciones e historial. Sin login.
- ⚙️ **Interruptor "notas públicas"** por salón — default activado; se puede apagar para
  que solo el propio alumno vea su nota.
- **Zona del profesor (PIN admin):** calificar, gestionar alumnos/grupos/salones,
  productos, pedidos, y editar "Sobre mí".

---

## Módulo 1 — Evaluación (core)

**Qué hace**
- El profesor asigna **1 a 5 puntos** por participación.
- Control total del profesor: crear, editar, anular y borrar puntuaciones.
- Cualquiera ve el estado de la clase; el alumno ve su ficha completa.

**Estructura**
- **4 salones** × **4 grupos** = **16 grupos**. Cada alumno pertenece a un grupo de un salón.

**Datos**
- `alumnos`: nombre, grupo_id, salon_id, código corto opcional.
- `puntuaciones`: alumno_id, puntos (1–5 int), comentario opcional, fecha, autor.
- `notas_anuladas`: se modela con `anulada boolean` + `motivo_anulacion` (borrado duro
  opcional desde la zona admin).

---

## Módulo 2 — Puestos / Rankings

**Categorías**
- Mejor alumno en general (agregado de toda la institución).
- Mejor grupo.
- Mejor salón.
- Mejor alumno por grupo y mejor alumno por salón.

**Reglas (decididas)**
- Métrica: **suma acumulada de puntos** (no promedio).
- Desempate: a más participaciones, luego a más participaciones recientes, luego alfabético.
- Top 10 por categoría.
- ⚙️ Filtro temporal: todo / mes / trimestre / rango de fechas.

---

## Módulo 3 — "Sobre mí" (espacio del profesor)

Objetivo: que los alumnos conozcan al profesor más allá de la clase.

**Contenido**
- Datos personales (lo que el profesor decida compartir).
- Qué le gusta, pasiones.
- Hobbies.
- Los juegos que le gustan.
- (Opcional) Galería / fotos.

Editable desde la zona del profesor (no requiere redeploy).

---

## Módulo 4 — Catálogo (catálogo + solicitud)

**Categorías de producto**
- **IA**: ChatGPT, Claude, Gemini, etc.
- **Streaming**: Netflix, Disney+, Spotify, etc.
- **Recargas**: diamantes de Free Fire, UC, etc.
- (Extensible: gift cards, servicios, Indirecta.)

**Flujo**
1. El alumno navega el catálogo público.
2. Deja una **solicitud** con producto + cantidad + nota opcional.
3. La solicitud entra a una **bandeja de pedidos** en la zona del profesor.
4. El profesor marca: pendiente → en preparación → entregado (o cancelado).
5. El alumno puede ver el **estado de sus solicitudes** (por nombre/alias de pedido).

**Datos**
- `productos`: nombre, categoría, descripción, precio, activo, stock?, imagen?, orden.
- `pedidos`: producto_id, cantidad, alias_alumno, nota, estado, creado_en.

---

## Esquema Supabase (resumen)

```
salones        (id, nombre, orden, notas_publicas bool)
grupos         (id, salon_id, nombre, orden)
alumnos        (id, nombre, grupo_id, codigo, activo)
puntuaciones   (id, alumno_id, puntos int 1..5, comentario, fecha, autor, anulada bool, motivo_anulacion)
productos      (id, nombre, categoria, descripcion, precio, activo, orden, imagen_url)
pedidos        (id, producto_id, cantidad, alias_alumno, nota, estado, creado_en, actualizado_en)
perfil_profesor (id singleton, nombre, bio, pasiones, hobbies, juegos, foto_url, extra jsonb)
```

RLS: lectura pública de `salones`, `grupos`, `alumnos`, `puntuaciones`, `productos`,
`perfil_profesor` y `pedidos` (alias). Escritura solo con el PIN admin (vía Edge Function
o RPC con secreto). En producción se usará un custom claim `is_admin` sobre la tabla de
administradores para no exponer el PIN en el cliente.

---

## Modo demo

La app arranca con **datos semilla** (16 grupos, ~60 alumnos, puntuaciones, catálogo
poblado) para poder probarla de inmediato, sin credenciales de Supabase. Al conectar un
proyecto Supabase real, el seed corre una sola vez y la app usa la base de verdad.

---

## Fuera de alcance por ahora

- Pasarela de pago (decidido: no).
- App móvil nativa (la web responde bien en celular).
- Notificaciones push / email.
- Multi-profesor / multi-colegio.
