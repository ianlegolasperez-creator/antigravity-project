# REQUIREMENTS.md — Sistema de evaluación + perfil del profesor + catálogo

> Requisitos recogidos por el profesor. Estado: **borrador inicial**, pendiente de
> confirmar las decisiones de arquitectura marcadas con ❓.

---

## Visión

Una app/página web donde el profesor evalúa a sus alumnos, los alumnos ven sus
notas, y además el profesor tiene un espacio personal para que lo conozcan y un
catálogo de productos (IA, streaming, recargas).

---

## Módulo 1 — Evaluación (core)

**Qué hace**
- El profesor asigna **1 a 5 puntos** por participación.
- El profesor tiene el **control total**: crear, editar, anular y borrar puntuaciones.
- Los alumnos **solo ven su propia nota** y su historial de participaciones.

**Estructura de aulas**
- **4 salones** × **4 grupos** en cada salon = **16 grupos** totales.
- Cada alumno pertenece a un grupo dentro de un salon.

**Datos**
- Alumno: nombre, grupo, salon.
- Puntuación: alumno, fecha, puntos (1–5), nota opcional (comentario), quien la asignó.

**❓ Pendiente:** ¿el alumno solo ve la nota *total* o también el desglose de cada
participación? ¿Hay alguna nota que el profesor pueda marcar como "privada"?

---

## Módulo 2 — Puestos / Rankings

**Rankings a mostrar**
- **Mejor alumno en general** (agregado de toda la institución).
- **Mejor grupo**.
- **Mejor salon**.
- Probablemente también: mejor alumno por grupo, mejor alumno por salon, y top-N de cada categoría.

**❓ Pendiente:**
- ¿Ranking por acumulado de puntos o por promedio? ¿Empates, cómo se resuelven?
- ¿Ventana temporal (todo, mes, trimestre) o histórico completo?
- ¿Cuántos lugares se muestran (top 3, top 10, todos)?

---

## Módulo 3 — "Sobre mí" (espacio del profesor)

**Objetivo:** que los alumnos conozcan al profesor más allá de la clase.

**Contenido**
- Datos personales (lo que el profesor decida compartir).
- Qué le gusta, pasiones.
- Hobbies.
- Los juegos que le gustan.
- (Opcional) Galería / fotos.

**❓ Pendiente:** ¿solo lectura para alumnos? ¿Puede el profesor editarlo desde la propia
app o se edita por archivo/deployment?

---

## Módulo 4 — Catálogo / Tienda

**Productos (ejemplos dados)**
- **IA**: suscripciones a ChatGPT, Claude, Gemini, etc.
- **Streaming**: Netflix, Disney+, Spotify, etc.
- **Recargas**: diamantes de Free Fire, UC, etc.
- (Probablemente también: gift cards, servicios, Indirecta).

**Dos caminos posibles**
1. **Catálogo + solicitud** — el alumno elige y deja el pedido; el profesor lo gestiona
   y entrega. Sin pasarela de pago.
2. **Tienda real** — pasarela de pago (Mercado Pago / PayPal / Stripe) y entrega
   (automática de claves o manual).

**❓ Pendiente:** ver pregunta 3 de la questionnaire. Nota práctica: si hay pago real
con estudiantes menores de edad, hay políticas del colegio, impuestos y una
responsabilidad de entrega que conviene definir antes de construir.

---

## Decisiones de arquitectura (❓ por confirmar)

1. **Acceso de los alumnos** — cómo entra un alumno a ver su nota.
2. **Persistencia** — dónde viven los datos.
3. **Alcance de la tienda** — catálogo/solicitud vs. pago real.
4. **Despliegue** — dónde se usa y quién accede.
5. **Stack** — preferencia de tecnología.

---

## Fuera de alcance por ahora

- Pagos reales (decisión pendiente).
- App móvil nativa (la web puede servir; decidir con la questionnaire).
- Notificaciones push / email.
