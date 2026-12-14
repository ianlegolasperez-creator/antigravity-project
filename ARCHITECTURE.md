# ARCHITECTURE.md — Plan de construcción

## Stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS**
- **Supabase** (Postgres + Auth + RLS) con cliente `@supabase/supabase-js`
- **Zod** para validar entradas, **React Server Components** para las vistas públicas
  (cacheables) y Server Actions para las escrituras.
- Despliegue: **Vercel** (plan gratuito) + proyecto Supabase.

## Estructura de rutas

```
/                     → Inicio: resumen, rankings(top 3 de cada categoría), accesos rápidos
/rankings             → Rankings completos con filtros (salón, grupo, rango de fechas)
/salones/[id]         → Tablero de un salón: grupos y alumnos con sus notas
/alumnos              → Buscador: escribir nombre → ficha del alumno (historial)
/sobre-mi             → Perfil del profesor
/catalogo             → Catálogo de productos por categoría
/pedido/[id]          → Estado de una solicitud (por alias)
/admin                → Zona del profe (PIN)
  /admin/calificar    → Dar puntos: elegir salón → grupo → alumno → 1-5
  /admin/alumnos      → CRUD alumnos y grupos
  /admin/productos    → CRUD catálogo
  /admin/pedidos      → Bandeja de solicitudes + cambiar estado
  /admin/perfil       → Editar "Sobre mí"
```

## Capas

```
src/
  app/                 rutas (RSC por defecto)
  components/          UI compartida (RankingsTable, ScoreSelector, ProductCard, ...)
  lib/
    supabase/          cliente browser + server, y queries tipadas
    demo/              datasource en memoria/localStorage para modo demo
    rankings.ts        cálculo de rankings (una sola función, testeable)
    auth.ts            verificación del PIN admin
    types.ts           tipos TS del dominio
  data/
    seed.ts            datos semilla (4 salones × 4 grupos, alumnos, puntos, catálogo)
supabase/
  migrations/001_init.sql   esquema + RLS + seed
```

## Modelo de datos (Supabase)

Ver `REQUIREMENTS.md` § Esquema Supabase. Tablas: `salones`, `grupos`, `alumnos`,
`puntuaciones`, `productos`, `pedidos`, `perfil_profesor`.

**RLS**
- `select` público para todo lo de lectura.
- `insert/update/delete` solo para el admin (verificado con un claim `is_admin`).
- En modo demo no hay Supabase: todo vive en el cliente y se guarda en `localStorage`.

## Cálculo de rankings (reglas cerradas)

1. Suma de puntos **no anulados** por alumno, dentro del rango de fechas activo.
2. Desempate: más participaciones → más participaciones recientes → alfabético.
3. Agregados:
   - Alumno: sus propios puntos.
   - Grupo: suma de puntos de sus alumnos.
   - Salón: suma de puntos de sus grupos.
4. Top 10 por categoría; el filtro de fechas es global y se aplica a todos los rankings.

## Modo demo

`NEXT_PUBLIC_DEMO=1` (o ausencia de credenciales de Supabase) → se usa el datasource de
demo con `localStorage`, de modo que la app es navegable sin backend. El selector de
origen de datos es un único módulo (`lib/data-source.ts`) para que cambiar a Supabase
real no toque las páginas.

## Plan de trabajo

1. **Scaffold** — Next.js + TS + Tailwind, estructura de carpetas, lint y typecheck limpios.
2. **Dominio** — tipos, datasource de demo, seed, y `rankings.ts` con sus tests.
3. **Vista pública** — inicio, rankings, salón, buscador de alumnos, sobre mí, catálogo, pedido.
4. **Zona admin** — PIN, calificar, CRUDs, bandeja de pedidos.
5. **Supabase** — migración SQL con esquema + RLS, y cliente real (swap del datasource).
6. **Pulido** — accesibilidad, responsive, estados vacíos, Loading/Error boundaries.

## Criterios de aceptación

- `npm run build` pasa sin errores de tipos.
- La app arranca y se navega completa en modo demo sin credenciales.
- Un alumno puede buscar su nombre y ver su historial de puntos.
- Los rankings respetan suma acumulada y los desempates definidos.
- Desde `/admin` se puede poner una puntuación de 1 a 5 y el ranking se actualiza al
  instante.
- Desde el catálogo se puede dejar una solicitud y el pedido aparece en la bandeja admin.
- Works en viewport de celular (360 px) sin scroll horizontal.
