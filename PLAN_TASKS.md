# PLAN_TASKS.md — Plan de implementación autocontenido

> Desglose secuencial de la implementación completa del sistema de evaluación, perfil del profesor ("Sobre mí") y catálogo de solicitudes (`REQUIREMENTS.md` + `ARCHITECTURE.md`).
> Cada tarea está redactada para ejecutarse en una **única invocación de `agy -p`** sin contexto previo de conversaciones anteriores.

## Resumen de tareas y modelos

| # | Tarea | Enfoque principal | Dependencias | Modelo (`AGENTS.md`) |
|---|-------|-------------------|--------------|----------------------|
| 1 | Completar el scaffold, sistema de diseño y configuración base | `layout.tsx`, `globals.css` (Tailwind v4 `@theme`), `page.tsx`, `icon.svg`, shell común y Vitest | Ninguna | `hydrogen` (`gemini-4-hydrogen-medium`) |
| 2 | Dominio, datos semilla, cálculo de rankings, data-source y tests | Tipos, validadores Zod v4, `seed.ts` (16 grupos, ~60 alumnos, catálogo), `rankings.ts`, `data-source.ts`, `rankings.test.ts` | Tarea 1 | `hydrogen` (`gemini-4-hydrogen-medium`) |
| 3 | Vista pública completa | `/`, `/rankings`, `/salones/[id]`, `/alumnos`, `/sobre-mi`, `/catalogo`, `/pedido/[id]` | Tareas 1 y 2 | `sonnet` (`claude-sonnet-5-5-medium`) |
| 4 | Zona del profesor (`/admin`) — PIN, calificar, CRUDs, bandeja y perfil | Auth por PIN/cookie HMAC, `/admin`, `/admin/calificar`, `/admin/alumnos`, `/admin/productos`, `/admin/pedidos`, `/admin/perfil` | Tareas 1, 2 y 3 | `carbon` (`gemini-4-carbon-medium`) |
| 5 | Supabase real — migración SQL + RLS, clientes tipados y swap del datasource | `supabase/migrations/001_init.sql`, `client.ts`, `server.ts`, `supabase-data-source.ts` | Tareas 2, 3 y 4 | `carbon` (`gemini-4-carbon-medium`) |
| 6 | Pulido — accesibilidad WCAG, responsive 360px, estados vacíos y boundaries | `EmptyState`, `loading.tsx`, `error.tsx`, `not-found.tsx`, auditoría WCAG 2.1 AA y 360px | Tareas 1 a 5 | `hydrogen` (`gemini-4-hydrogen-medium`) |

---

## Tarea 1: Completar el scaffold, sistema de diseño y configuración base

### Objetivo
Reemplazar la plantilla por defecto de Next.js con el shell de la aplicación en español, el sistema de diseño en Tailwind CSS v4 (`@theme`), un icono propio (`icon.svg`), la configuración de `vitest` y una página de inicio limpia lista para conectar el dominio en las tareas posteriores.

### Archivos a crear o modificar
- Modificar: `src/app/layout.tsx`
- Modificar: `src/app/page.tsx`
- Modificar: `src/app/globals.css`
- Modificar: `package.json`
- Eliminar o reemplazar: `src/app/favicon.ico` (eliminarlo si estorba la resolución de `src/app/icon.svg` como icono principal)
- Crear: `src/app/icon.svg`
- Crear: `vitest.config.ts`
- Crear: `src/components/icons.tsx`
- Crear: `src/components/DemoBadge.tsx`
- Crear: `src/components/Navbar.tsx`
- Crear: `src/components/Footer.tsx`

### Detalles de implementación

1. **Contexto técnico obligatorio del repositorio**:
   - Stack instalado en `package.json`: `next` `16.5.1` (App Router), `react` `19.3.1`, `react-dom` `19.3.1`, `tailwindcss` `4.3.3`, `@tailwindcss/turbopack` `4.3.3`, `zod` `^4.6.7`, `@supabase/supabase-js` `^2.120.0`, `vitest` `^5.1.2`, `typescript` `^5` (`strict: true`, alias `@/*` → `./src/*`).
   - `next.config.ts` tiene `cacheComponents: true` y `partialPrefetching: true`. En Next.js 16 con `cacheComponents: true`, cualquier acceso dinámico en Server Components debe ir envuelto en `<Suspense>` cuando corresponda.
   - No hay librería externa de iconos instalada (`lucide-react` no está en `package.json`): crear SVG inline limpios en `src/components/icons.tsx` sin instalar paquetes adicionales.
   - `AGENTS.md`: commits en español, imperativo y corto; un commit por cambio lógico.
   - **Fuera de alcance** (`REQUIREMENTS.md`): sin pasarela de pago, sin app nativa, sin push/email, sin multi-profesor/multi-colegio, sin registro ni login de alumnos.

2. **Sistema de diseño en `src/app/globals.css` (Tailwind v4)**:
   - Usar `@import "tailwindcss";` (sin `tailwind.config.*`).
   - Definir `:root` (modo claro), `@media (prefers-color-scheme: dark)` (modo oscuro) y `@theme inline` con los siguientes tokens semánticos:
     - Superficies y texto: `--color-bg`, `--color-surface`, `--color-surface-muted`, `--color-border`, `--color-fg`, `--color-fg-muted`.
     - Marca y semánticos: `--color-primary`, `--color-primary-fg`, `--color-accent`, `--color-success`, `--color-warning`, `--color-danger`.
     - Podio/rankings: `--color-gold`, `--color-silver`, `--color-bronze`.
     - Tipografía y radios: `--font-sans: var(--font-geist-sans)`, `--font-mono: var(--font-geist-mono)`, `--radius-sm`, `--radius-md`, `--radius-lg`.
   - Corregir el `body` actual (que tiene `font-family: Arial, Helvetica, sans-serif;`) para usar `font-family: var(--font-sans), system-ui, -apple-system, sans-serif;`.
   - Añadir en `html, body`: `overflow-x: clip;` para prevenir scroll horizontal accidental en viewports de 360px.
   - Definir estilo accesible de foco visible (`:focus-visible`) con alto contraste (`outline: 2px solid var(--color-primary); outline-offset: 2px;`).

3. **Iconos SVG propios (`src/components/icons.tsx`) e icono de la app (`src/app/icon.svg`)**:
   - `src/app/icon.svg`: SVG `viewBox="0 0 32 32"` minimalista propio de la app (emblema académico/estrella de puntuación con paleta del sistema de diseño). Eliminar `src/app/favicon.ico` para que Next.js App Router sirva `src/app/icon.svg` automáticamente.
   - `src/components/icons.tsx`: exportar componentes SVG ligeros (`width={20} height={20}`, `aria-hidden="true"`, props opcionales `className?: string`):
     - `TrophyIcon`, `UsersIcon`, `SearchIcon`, `ShoppingBagIcon`, `UserIcon`, `ShieldIcon`, `MenuIcon`, `CloseIcon`, `StarIcon`, `CheckIcon`, `AlertIcon`, `ArrowRightIcon`.

4. **Navegación, badge demo y footer**:
   - `src/components/DemoBadge.tsx`: badge compacto `"Modo demo"` (enlace o tooltip informativo) visible únicamente cuando `(process.env.NEXT_PUBLIC_DEMO === "1" || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)`.
   - `src/components/Navbar.tsx` (`"use client"`):
     - Barra superior con marca `"Aula"` enlazando a `/` y enlaces a las rutas del dominio:
       - `Inicio` (`/`)
       - `Rankings` (`/rankings`)
       - `Mi nota` (`/alumnos`)
       - `Sobre mí` (`/sobre-mi`)
       - `Catálogo` (`/catalogo`)
       - `Profe` (`/admin`)
     - Resaltar ruta activa usando `usePathname()` y `aria-current="page"`.
     - Menú móvil colapsable para pantallas estrechas (`360px`) con botón hamburguesa (`aria-expanded`, `aria-controls="menu-movil"`, `aria-label`).
   - `src/components/Footer.tsx`: pie de página sobrio en español con accesos rápidos a `/rankings`, `/alumnos`, `/catalogo`, `/sobre-mi` y `/admin`.

5. **Layout raíz (`src/app/layout.tsx`) y página inicial de scaffold (`src/app/page.tsx`)**:
   - `src/app/layout.tsx`:
     - Mantener `Geist` y `Geist_Mono` de `next/font/google` y la firma `LayoutProps<"/">` de Next 16.
     - Cambiar `lang="en"` a `lang="es"`.
     - Actualizar `metadata: Metadata` con `title: { default: "Aula — Evaluación, Rankings y Catálogo", template: "%s | Aula" }` y `description` en español acorde a `REQUIREMENTS.md`.
     - Incluir enlace "Saltar al contenido principal" (`href="#contenido-principal"`, `sr-only focus:not-sr-only`), `<Navbar />`, `<main id="contenido-principal" className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 sm:px-6">{children}</main>`, y `<Footer />`.
   - `src/app/page.tsx`:
     - Reemplazar por completo la plantilla de Next.js/Vercel (sin textos "Create Next App", "page.tsx", `/next.svg`, `/vercel.svg`).
     - Mostrar una portada limpia de scaffold en español con el título del proyecto, una breve explicación de los 3 pilares (Evaluación y Rankings, Sobre mí, Catálogo de solicitudes) y tarjetas de acceso directo a `/rankings`, `/alumnos`, `/sobre-mi`, `/catalogo` y `/admin`. (La Tarea 3 enriquecerá esta página con métricas reales y Top 3 desde el datasource).

6. **Scripts y configuración de testing**:
   - `package.json`: añadir en `"scripts"`:
     - `"test": "vitest run"`
     - `"test:watch": "vitest"`
     - `"typecheck": "tsc --noEmit"`
   - `vitest.config.ts`:
     ```ts
     import { defineConfig } from "vitest/config";
     import path from "node:path";

     export default defineConfig({
       resolve: {
         alias: {
           "@": path.resolve(__dirname, "./src"),
         },
       },
       test: {
         environment: "node",
       },
     });
     ```

### Criterios de aceptación verificables
- `npm run typecheck` termina con código 0.
- `npm run lint` termina con código 0.
- `npm run build` termina con código 0.
- `npx vitest --version` responde sin error y `vitest.config.ts` existe con alias `@/`.
- `src/app/layout.tsx` usa `lang="es"` y metadata propia.
- `src/app/page.tsx` no contiene referencias a `Create Next App`, `vercel.svg` ni `next.svg`.
- `src/app/icon.svg` existe, `src/app/favicon.ico` fue eliminado y `src/app/globals.css` define tokens `@theme inline` sin `Arial`.

### Dependencias de tareas anteriores
- Ninguna. Parte del estado actual del repositorio.

### Modelo recomendado
- **Modelo**: `hydrogen` (`gemini-4-hydrogen-medium`)
- Ejemplo:
  ```bash
  agy -p "Ejecuta la Tarea 1 de PLAN_TASKS.md siguiendo exactamente sus especificaciones y criterios de aceptación." --model "gemini-4-hydrogen-medium" --effort medium --print-timeout 20m
  ```

---

## Tarea 2: Dominio, datos semilla, cálculo de rankings, data-source y tests

### Objetivo
Implementar el núcleo de dominio completo: tipos extendidos, esquemas de validación Zod v4, `src/data/seed.ts` (4 salones, 16 grupos, ~60 alumnos, puntuaciones y catálogo poblado), función pura `calcularRankings` en `src/lib/rankings.ts`, selector `src/lib/data-source.ts` (demo/`localStorage` vs Supabase) y tests unitarios en Vitest.

### Archivos a crear o modificar
- Modificar: `src/lib/types.ts`
- Modificar: `src/data/seed.ts`
- Modificar: `src/lib/rankings.ts`
- Crear: `src/lib/validators.ts`
- Crear: `src/lib/demo/demo-data-source.ts`
- Crear: `src/lib/supabase/supabase-data-source.ts` (stub tipado para completar en Tarea 5)
- Crear: `src/lib/data-source.ts`
- Crear: `src/lib/rankings.test.ts`

### Detalles de implementación

1. **Contexto técnico obligatorio**:
   - `src/lib/types.ts` ya define las entidades base que **deben mantenerse intactas**:
     - `Salon`: `{ id: string; nombre: string; orden: number; notas_publicas: boolean }`
     - `Grupo`: `{ id: string; salon_id: string; nombre: string; orden: number }`
     - `Alumno`: `{ id: string; nombre: string; grupo_id: string; codigo: string | null; activo: boolean }` (nota: el `salon_id` del alumno se deriva siempre de su `Grupo`).
     - `PuntosValor`: `1 | 2 | 3 | 4 | 5`
     - `Puntuacion`: `{ id: string; alumno_id: string; puntos: PuntosValor; comentario: string | null; fecha: string; autor: string; anulada: boolean; motivo_anulacion: string | null }`
     - `ProductoCategoria`: `"ia" | "streaming" | "recargas" | (string & {})`
     - `Producto`: `{ id: string; nombre: string; categoria: ProductoCategoria; descripcion: string | null; precio: number; activo: boolean; orden: number; imagen_url: string | null }`
     - `PedidoEstado`: `"pendiente" | "en_preparacion" | "entregado" | "cancelado"`
     - `Pedido`: `{ id: string; producto_id: string; cantidad: number; alias_alumno: string; nota: string | null; estado: PedidoEstado; creado_en: string; actualizado_en: string }`
     - `PerfilProfesor`: `{ id: string; nombre: string; bio: string; pasiones: string[]; hobbies: string[]; juegos: string[]; foto_url: string | null; extra: Record<string, unknown> | null }`
   - Stack: TypeScript `strict: true`, Zod `^4.6.7` (en Zod v4 usar `error.issues` en lugar de `error.errors`), Vitest `^5.1.2` (`npm test` configurado en Tarea 1).

2. **Extensiones en `src/lib/types.ts`**:
   - Añadir tipos de filtros, resultados de rankings, ficha de alumno, snapshot completo y DTOs de entrada:
     ```ts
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
     ```
   - Añadir DTOs exportados (`CreatePuntuacionInput`, `UpdatePuntuacionInput`, `UpdateSalonInput`, `CreateGrupoInput`, `UpdateGrupoInput`, `CreateAlumnoInput`, `UpdateAlumnoInput`, `CreateProductoInput`, `UpdateProductoInput`, `CreatePedidoInput`, `UpdatePerfilInput`).

3. **Validadores Zod v4 (`src/lib/validators.ts`)**:
   - Definir y exportar esquemas con mensajes claros en español:
     - `createPuntuacionSchema`: `alumno_id` (string min 1), `puntos` (`z.coerce.number().int().min(1).max(5)`), `comentario` (string trim max 300 opcional/nullable), `autor` (string trim min 1 max 80 default `"Profesor"`), `fecha` (ISO string opcional).
     - `updatePuntuacionSchema`: `puntos` (1..5), `comentario` (nullable).
     - `anularPuntuacionSchema`: `motivo_anulacion` (string trim min 3 max 240).
     - `updateSalonSchema`: `nombre` (trim min 2 max 60), `orden` (`z.coerce.number().int().min(1)`), `notas_publicas` (`z.boolean()`).
     - `grupoSchema`: `salon_id` (min 1), `nombre` (trim min 1 max 60), `orden` (`z.coerce.number().int().min(1)`).
     - `alumnoSchema`: `nombre` (trim min 2 max 80), `grupo_id` (min 1), `codigo` (trim max 20 opcional/nullable), `activo` (`z.boolean().default(true)`).
     - `productoSchema`: `nombre` (trim min 2 max 80), `categoria` (trim min 1 max 40), `descripcion` (trim max 400 opcional/nullable), `precio` (`z.coerce.number().min(0)`), `activo` (`z.boolean().default(true)`), `orden` (`z.coerce.number().int().min(0).default(0)`), `imagen_url` (URL `http://` o `https://` o `""`/`null`).
     - `createPedidoSchema`: `producto_id` (min 1), `cantidad` (`z.coerce.number().int().min(1).max(99)`), `alias_alumno` (trim min 2 max 60), `nota` (trim max 300 opcional/nullable).
     - `pedidoEstadoSchema`: `z.enum(["pendiente", "en_preparacion", "entregado", "cancelado"])`.
     - `perfilProfesorSchema`: `nombre` (trim min 2 max 80), `bio` (trim min 10 max 2000), `pasiones` (`z.array(z.string().trim().min(1)).max(20)`), `hobbies` (`z.array(...)`), `juegos` (`z.array(...)`), `foto_url` (URL `http/https` o `""`/`null`), `extra` (`z.record(z.string(), z.unknown()).nullable().optional()`).

4. **Datos semilla (`src/data/seed.ts`)**:
   - Exportar `SEED_VERSION = 1` y `createSeedState(referenceDate: Date = new Date()): DemoState` (determinista, genera fechas relativas a `referenceDate` y devuelve objetos nuevos en cada llamada):
     - **4 salones**: `salon-1` ("Salón 1° A"), `salon-2` ("Salón 1° B"), `salon-3` ("Salón 2° A"), `salon-4` ("Salón 2° B"), todos con `notas_publicas: true` y `orden: 1..4`.
     - **16 grupos**: 4 por salón (`grupo-1-1`..`grupo-4-4`, ej. "Grupo Alfa", "Grupo Beta", "Grupo Gamma", "Grupo Delta"), `orden: 1..4`.
     - **~60 alumnos**: exactamente 60 alumnos activos repartidos entre los 16 grupos (3 o 4 alumnos por grupo), nombres completos realistas en español y códigos cortos opcionales (`"1A-01"`, etc.).
     - **Puntuaciones realistas (~180-220 registros)**: distribuidas entre 0 y 120 días atrás respecto a `referenceDate`, con valores `1..5`, comentarios variados de clase, al menos 6 registros con `anulada: true` y `motivo_anulacion` realista, y casos intencionados con igual suma de puntos pero distinto número de participaciones o fecha reciente para evidenciar las reglas de desempate.
     - **Catálogo poblado (>= 12 productos)**:
       - `ia`: `"ChatGPT Plus (1 mes)"`, `"Claude Pro (1 mes)"`, `"Gemini Advanced (1 mes)"`, `"Perplexity Pro (1 mes)"`.
       - `streaming`: `"Netflix Estándar (1 mes)"`, `"Disney+ Premium (1 mes)"`, `"Spotify Individual (1 mes)"`, `"YouTube Premium (1 mes)"`.
       - `recargas`: `"Free Fire — 520 Diamantes"`, `"Free Fire — 1060 Diamantes"`, `"PUBG Mobile — 660 UC"`, `"Roblox — 800 Robux"`.
       - Todos con `descripcion`, `precio` realista, `activo: true`, `orden: 1..12`, `imagen_url: null`.
     - **Pedidos semilla (4 registros)**: uno en cada estado (`pendiente`, `en_preparacion`, `entregado`, `cancelado`).
     - **`perfilProfesor` singleton (`id: "profesor-1"`)**: nombre, bio cercana del profesor, listas pobladas en `pasiones`, `hobbies`, `juegos`, `foto_url: null`, `extra: { galeria: [] }`.

5. **Cálculo de rankings (`src/lib/rankings.ts`)**:
   - Exportar constantes y funciones puras:
     - `RECENT_WINDOW_DAYS = 14` y `DEFAULT_TOP_LIMIT = 10`.
     - `filtrarPuntuacionesPorFecha(puntuaciones: Puntuacion[], filtro?: DateRangeFilter, now: Date = new Date()): Puntuacion[]`:
       - Excluye **siempre** las puntuaciones con `anulada === true`.
       - `todo` (o sin filtro): devuelve todas las no anuladas.
       - `mes`: últimas 30 días (`fecha >= now - 30 días` y `fecha <= now`).
       - `trimestre`: últimos 90 días (`fecha >= now - 90 días` y `fecha <= now`).
       - `personalizado`: `desde` inclusive (`${desde}T00:00:00.000Z`) y `hasta` inclusive (`${hasta}T23:59:59.999Z`); si falta alguno de los extremos, aplica solo el extremo presente.
     - `calcularRankings(params: { salones: Salon[]; grupos: Grupo[]; alumnos: Alumno[]; puntuaciones: Puntuacion[]; filtroFecha?: DateRangeFilter; now?: Date; limite?: number }): RankingsResult`:
       - Reglas cerradas (`REQUIREMENTS.md` & `ARCHITECTURE.md`):
         - Considerar solo alumnos con `activo === true`.
         - Métrica principal: **suma acumulada de puntos** no anulados (NO promedio).
         - Comparador determinista de desempate:
           1. `totalPuntos` descendente.
           2. `participaciones` descendente.
           3. `participacionesRecientes` (participaciones no anuladas dentro de los últimos 14 días respecto a `now`) descendente; si aún empatan, `ultimaParticipacion` más reciente (timestamp descendente).
           4. Alfabético ascendente por `nombre` usando `localeCompare(..., "es", { sensitivity: "base" })`.
         - Agregados:
           - Alumno: suma de sus propios puntos no anulados en el rango.
           - Grupo: suma de puntos de sus alumnos activos (incluye grupos con 0 puntos para no perder filas del salón, ordenados por el mismo comparador).
           - Salón: suma de puntos de sus grupos.
         - Recortar a `limite` (default `10`) cada categoría: `mejoresAlumnosGeneral`, `mejoresGrupos`, `mejoresSalones`, y cada entrada de `mejoresAlumnosPorSalon[salon.id]` y `mejoresAlumnosPorGrupo[grupo.id]`.
     - `calcularFichaAlumno(alumnoId: string, data: Pick<DemoState, "salones" | "grupos" | "alumnos" | "puntuaciones">): AlumnoFicha | null`:
       - Devuelve `null` si no existe el alumno, su grupo o su salón.
       - Calcula `totalPuntos`, `participaciones` y `promedio` (redondeado a 2 decimales, `0` si `participaciones === 0`) contando **únicamente puntuaciones no anuladas**.
       - Devuelve `historial` completo (incluidas anuladas para que el alumno vea el motivo) ordenado por `fecha` descendente.

6. **Selector `DataSource` y datasource demo**:
   - `src/lib/data-source.ts`:
     - Definir y exportar la interfaz `DataSource`:
       - Lecturas: `getSnapshot(): Promise<DemoState>`, `listSalones(): Promise<Salon[]>`, `getSalonById(id: string): Promise<Salon | null>`, `listGrupos(salonId?: string): Promise<Grupo[]>`, `listAlumnos(filters?: { grupoId?: string; salonId?: string; soloActivos?: boolean }): Promise<Alumno[]>`, `getAlumnoById(id: string): Promise<Alumno | null>`, `listPuntuaciones(filters?: { alumnoId?: string; incluirAnuladas?: boolean }): Promise<Puntuacion[]>`, `listProductos(filters?: { soloActivos?: boolean; categoria?: string }): Promise<Producto[]>`, `listPedidos(filters?: { estado?: PedidoEstado; alias?: string }): Promise<Pedido[]>`, `getPedidoById(id: string): Promise<Pedido | null>`, `getPerfilProfesor(): Promise<PerfilProfesor>`.
       - Escritura pública: `createPedido(input: CreatePedidoInput): Promise<Pedido>`.
       - Escrituras admin: `updateSalon(id: string, input: UpdateSalonInput): Promise<Salon>`, `createGrupo(input: CreateGrupoInput): Promise<Grupo>`, `updateGrupo(id: string, input: UpdateGrupoInput): Promise<Grupo>`, `deleteGrupo(id: string): Promise<void>`, `createAlumno(input: CreateAlumnoInput): Promise<Alumno>`, `updateAlumno(id: string, input: UpdateAlumnoInput): Promise<Alumno>`, `deleteAlumno(id: string): Promise<void>`, `createPuntuacion(input: CreatePuntuacionInput): Promise<Puntuacion>`, `updatePuntuacion(id: string, input: UpdatePuntuacionInput): Promise<Puntuacion>`, `anularPuntuacion(id: string, motivo: string): Promise<Puntuacion>`, `reactivarPuntuacion(id: string): Promise<Puntuacion>`, `deletePuntuacion(id: string): Promise<void>`, `createProducto(input: CreateProductoInput): Promise<Producto>`, `updateProducto(id: string, input: UpdateProductoInput): Promise<Producto>`, `deleteProducto(id: string): Promise<void>`, `updatePedidoEstado(id: string, estado: PedidoEstado): Promise<Pedido>`, `deletePedido(id: string): Promise<void>`, `updatePerfilProfesor(input: UpdatePerfilInput): Promise<PerfilProfesor>`.
     - Exportar `isDemoMode(): boolean`: devuelve `true` si `process.env.NEXT_PUBLIC_DEMO === "1"` o si faltan `process.env.NEXT_PUBLIC_SUPABASE_URL` o `process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY`.
     - Exportar `getDataSource(): DataSource`: devuelve `demoDataSource` si `isDemoMode()`, si no `supabaseDataSource`.
   - `src/lib/demo/demo-data-source.ts`:
     - Exportar `DEMO_STORAGE_KEY = "aula_demo_state_v1"`, `DEMO_DATA_UPDATED_EVENT = "aula:data-updated"`, `resetDemoState(): DemoState`, y `demoDataSource: DataSource`.
     - En navegador (`typeof window !== "undefined"`): lee/escribe JSON en `localStorage` bajo `DEMO_STORAGE_KEY` (validando `version === SEED_VERSION`), inicializando desde `createSeedState()` si falta, y emite `window.dispatchEvent(new Event(DEMO_DATA_UPDATED_EVENT))` en cada mutación.
     - En servidor (`typeof window === "undefined"`): usa caché en `globalThis.__aulaDemoState` inicializado con `createSeedState()` para que los Server Components lean datos consistentes sin acceder a `localStorage`.
     - Regla de integridad al borrar grupo: `deleteGrupo(id)` lanza error descriptivo si existen alumnos con `grupo_id === id`.
     - Regla de integridad al borrar producto: `deleteProducto(id)` lanza error descriptivo si existen pedidos asociados (sugiriendo desactivar `activo: false`).
   - `src/lib/supabase/supabase-data-source.ts`:
     - Crear stub tipado `export const supabaseDataSource: DataSource` cuyos métodos lancen `new Error("SupabaseDataSource pendiente de implementar en Tarea 5")` para garantizar compilación estricta desde ya.

7. **Tests unitarios (`src/lib/rankings.test.ts`)**:
   - Probar con Vitest al menos estos casos:
     1. Suma acumulada supera a promedio mayor (ej. 3 participaciones de 2 pts = 6 supera a 1 participación de 5 pts = 5).
     2. Puntuaciones con `anulada: true` no suman puntos ni cuentan como participaciones.
     3. Desempate 1: ante igual suma, gana quien tiene más participaciones.
     4. Desempate 2: ante igual suma y participaciones, gana quien tiene más participaciones recientes (últimos 14 días).
     5. Desempate 3: ante empate total en suma, participaciones y recientes/última fecha, ordena alfabéticamente en español (`localeCompare("es")`).
     6. Agregados correctos para `mejoresGrupos`, `mejoresSalones`, `mejoresAlumnosPorSalon` y `mejoresAlumnosPorGrupo`.
     7. Tope `limite: 10` por defecto cuando hay > 10 elementos.
     8. Filtros temporales: `todo`, `mes` (30d), `trimestre` (90d) y `personalizado` (`desde`/`hasta`).
     9. `calcularFichaAlumno` calcula total, promedio exacto, participaciones sin anuladas y conserva el historial ordenado.
     10. `createSeedState()` genera exactamente 4 salones, 16 grupos, 60 alumnos y productos en `ia`, `streaming` y `recargas`.

### Criterios de aceptación verificables
- `npm test` ejecuta `src/lib/rankings.test.ts` y todos los tests pasan en verde.
- `npm run typecheck` pasa con código 0.
- `npm run lint` pasa con código 0.
- `npm run build` pasa con código 0.

### Dependencias de tareas anteriores
- Tarea 1 (`vitest.config.ts` y scripts `"test"` / `"typecheck"` en `package.json`).

### Modelo recomendado
- **Modelo**: `hydrogen` (`gemini-4-hydrogen-medium`)
- Ejemplo:
  ```bash
  agy -p "Ejecuta la Tarea 2 de PLAN_TASKS.md siguiendo exactamente sus especificaciones y criterios de aceptación." --model "gemini-4-hydrogen-medium" --effort medium --print-timeout 20m
  ```

---

## Tarea 3: Vista pública completa

### Objetivo
Implementar todas las rutas públicas navegables sin autenticación (`/`, `/rankings`, `/salones/[id]`, `/alumnos`, `/sobre-mi`, `/catalogo`, `/pedido/[id]`), reactivas en modo demo con `localStorage` y preparadas para Supabase vía `getDataSource()`.

### Archivos a crear o modificar
- Modificar: `src/app/page.tsx`
- Crear rutas App Router:
  - `src/app/rankings/page.tsx`
  - `src/app/salones/[id]/page.tsx`
  - `src/app/alumnos/page.tsx`
  - `src/app/sobre-mi/page.tsx`
  - `src/app/catalogo/page.tsx`
  - `src/app/pedido/[id]/page.tsx`
- Crear Server Action pública:
  - `src/lib/actions/pedido-public-actions.ts`
- Crear componentes compartidos en `src/components/`:
  - `src/components/useDemoSnapshot.ts`
  - `src/components/HomeClient.tsx`
  - `src/components/DateRangeFilterBar.tsx`
  - `src/components/RankingsTable.tsx`
  - `src/components/RankingsClient.tsx`
  - `src/components/SalonBoardClient.tsx`
  - `src/components/AlumnosSearchClient.tsx`
  - `src/components/SobreMiClient.tsx`
  - `src/components/ProductCard.tsx`
  - `src/components/OrderRequestModal.tsx`
  - `src/components/CatalogoClient.tsx`
  - `src/components/OrderStatusTimeline.tsx`
  - `src/components/PedidoStatusClient.tsx`

### Detalles de implementación

1. **Contexto técnico obligatorio**:
   - Stack: Next.js `16.5.1` (`cacheComponents: true`), React `19.3.1`, Tailwind CSS v4 (`@theme` tokens en `src/app/globals.css`), Zod `^4.6.7`.
   - **Caveat crítico de Next.js 16 (`cacheComponents: true`)**:
     - `params` y `searchParams` en `page.tsx` son `Promise<...>` y deben resolverse con `await`.
     - Las lecturas dinámicas de datos y acceso a `searchParams`/`params` dentro de Server Components deben estar dentro de un subcomponente envuelto en `<Suspense fallback={...}>` en `page.tsx`, de lo contrario `next build` falla en el prerenderizado.
   - **Imágenes externas editables** (`foto_url`, `imagen_url`, galería): usar `<img>` estándar con `loading="lazy"` y `decoding="async"` (con fallback visual si `foto_url` es `null`) para no depender de `remotePatterns` fijos en `next.config.ts`.
   - **Regla de modo demo (`ARCHITECTURE.md`)**: en modo demo los cambios se guardan en `localStorage` en el navegador (`aula_demo_state_v1`), mientras que el Server Component lee `createSeedState()` en el primer render. Para que las vistas públicas reflejen al instante los pedidos creados en `/catalogo` y las calificaciones/ediciones hechas en `/admin`, crear `useDemoSnapshot(initialData: DemoState): DemoState` (`"use client"`):
     - Inicializa `state` con `initialData`.
     - Si `isDemoMode()` es `true`: en `useEffect`, lee `await getDataSource().getSnapshot()` al montar y se suscribe a `window` events `"aula:data-updated"` (`DEMO_DATA_UPDATED_EVENT`) y `"storage"` para refrescar el estado en vivo.

2. **Detalle de cada ruta pública**:
   - **`/` (`src/app/page.tsx` + `HomeClient.tsx`)**:
     - Cargar `initialData = await getDataSource().getSnapshot()`.
     - Mostrar cabecera de bienvenida, resumen numérico (salones, grupos, alumnos activos, participaciones válidas), **Top 3** de cada categoría principal usando `calcularRankings(..., { limite: 3 })` (Mejor alumno general, Mejor grupo, Mejor salón) y accesos rápidos a: los 4 salones (`/salones/[id]`), buscador "Mi nota" (`/alumnos`), `/rankings`, `/sobre-mi`, `/catalogo` y `/admin`.
   - **`/rankings` (`src/app/rankings/page.tsx` + `RankingsClient.tsx`, `RankingsTable.tsx`, `DateRangeFilterBar.tsx`)**:
     - Filtro temporal global `DateRangeFilterBar` con presets `todo`, `mes`, `trimestre` y `personalizado` (`desde` / `hasta`).
     - Tabs/secciones para las 5 categorías de `REQUIREMENTS.md` (Top 10 cada una):
       1. Mejor alumno general
       2. Mejor grupo
       3. Mejor salón
       4. Mejor alumno por salón (selector de salón)
       5. Mejor alumno por grupo (selector de grupo filtrado o agrupado por salón)
     - Mostrar medallas/distintivos para posiciones 1, 2, 3 (`--color-gold`, `--color-silver`, `--color-bronze`), puntos acumulados como métrica principal y número de participaciones.
   - **`/salones/[id]` (`src/app/salones/[id]/page.tsx` + `SalonBoardClient.tsx`)**:
     - Si el `id` de salón no existe en `salones`, llamar `notFound()`.
     - Respetar el interruptor `salon.notas_publicas` (`REQUIREMENTS.md`):
       - Si `notas_publicas === true`: mostrar los 4 grupos del salón en tarjetas/tablas con sus alumnos activos, total acumulado, participaciones y enlace a `/alumnos?id=<alumno.id>`.
       - Si `notas_publicas === false`: ocultar todas las notas del salón y mostrar un aviso claro indicando que el tablero público de este salón está desactivado temporalmente y que cada alumno puede ver su propia ficha en `/alumnos`.
   - **`/alumnos` (`src/app/alumnos/page.tsx` + `AlumnosSearchClient.tsx`)**:
     - Soporta `?q=` y `?id=` en `searchParams`.
     - Buscador instantáneo sin login por nombre o código corto (`normalizarTexto` quitando diacríticos con `.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()`).
     - Al seleccionar un alumno, calcula `calcularFichaAlumno(alumno.id, state)` y muestra:
       - Nombre, código (si tiene), salón y grupo.
       - Tarjetas KPI: **Total de puntos**, **Promedio**, **Nº de participaciones** y última participación.
       - **Historial completo** de puntuaciones ordenado del más reciente al más antiguo: cada registro muestra puntos (`1..5`), fecha formateada en `es`, autor, comentario y, si `anulada === true`, badge `"Anulada"` + `motivo_anulacion` aclarando que no suma en el total ni en el promedio.
   - **`/sobre-mi` (`src/app/sobre-mi/page.tsx` + `SobreMiClient.tsx`)**:
     - Muestra el perfil singleton del profesor (`perfilProfesor`): avatar/foto (o iniciales si `foto_url` es `null`), nombre, biografía, tarjetas/chips para **Pasiones**, **Hobbies** y **Juegos que le gustan**, y sección opcional de **Galería** si `perfilProfesor.extra?.galeria` es un array no vacío de URLs válidas.
   - **`/catalogo` (`src/app/catalogo/page.tsx` + `CatalogoClient.tsx`, `ProductCard.tsx`, `OrderRequestModal.tsx`)**:
     - Lista solo productos con `activo === true` ordenados por `orden` ascendente.
     - Filtros por categoría (`Todos`, `IA`, `Streaming`, `Recargas`, más cualquier categoría personalizada existente en productos activos) y buscador por nombre/descripción.
     - Cada `ProductCard` muestra categoría, nombre, descripción, precio formateado, imagen opcional y botón `"Solicitar"`.
     - `OrderRequestModal`: formulario con `cantidad` (entero >= 1), `alias_alumno` (obligatorio, min 2 caracteres) y `nota` opcional. Valida con `createPedidoSchema` (`src/lib/validators.ts`).
     - Envío del pedido:
       - Si `isDemoMode()` es `true`: llama directamente a `await getDataSource().createPedido(payload)` en cliente y navega a `/pedido/${pedido.id}`.
       - Si `isDemoMode()` es `false`: llama a `crearPedidoPublicoAction(payload)` (`src/lib/actions/pedido-public-actions.ts`) y navega a `/pedido/${res.data.id}`.
     - Incluir un bloque compacto `"Consultar mis solicitudes"` donde el alumno escribe su alias para listar sus pedidos recientes y abrir `/pedido/[id]`.
   - **`/pedido/[id]` (`src/app/pedido/[id]/page.tsx` + `PedidoStatusClient.tsx`, `OrderStatusTimeline.tsx`)**:
     - Muestra el pedido solicitado (producto, categoría, cantidad, alias del alumno, nota, fecha de creación y actualización) y su progreso visual: `pendiente` → `en_preparacion` → `entregado` (o estado `cancelado` destacado).
     - En modo demo, si el pedido fue recién creado en `localStorage`, `useDemoSnapshot` lo resuelve correctamente en cliente aunque el Server Component inicial no lo tuviera en memoria; si tampoco existe en el snapshot cliente tras hidratar, mostrar estado "Pedido no encontrado" con buscador por alias de alumno y enlace a `/catalogo`.

3. **Server Action pública (`src/lib/actions/pedido-public-actions.ts`)**:
   - `"use server"`
   - Exportar:
     ```ts
     export async function crearPedidoPublicoAction(
       input: CreatePedidoInput
     ): Promise<{ ok: true; data: Pedido } | { ok: false; error: string }>
     ```
   - Valida con `createPedidoSchema.safeParse(input)` (usando `parsed.error.issues[0]?.message`), llama a `getDataSource().createPedido(parsed.data)`, revalida `/catalogo`, `/admin/pedidos` y `/pedido/${pedido.id}`, y devuelve `{ ok: true, data: pedido }`.

### Criterios de aceptación verificables
- `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` pasan con código 0.
- Las 7 rutas públicas (`/`, `/rankings`, `/salones/salon-1`, `/alumnos`, `/sobre-mi`, `/catalogo`, `/pedido/pedido-1`) renderizan sin errores en modo demo sin variables de entorno.
- En `/alumnos`, buscar un alumno existente muestra total, promedio, participaciones e historial.
- En `/rankings`, cambiar entre `todo`, `mes`, `trimestre` y `personalizado` actualiza las listas respetando suma acumulada y desempates.
- En `/catalogo`, enviar una solicitud crea un pedido `pendiente`, redirige a `/pedido/[id]` y permanece tras recargar en modo demo.

### Dependencias de tareas anteriores
- Tarea 1 (layout, tokens CSS, `Navbar`, `icons`).
- Tarea 2 (tipos, `seed.ts`, `rankings.ts`, `validators.ts`, `data-source.ts`, `demo-data-source.ts`).

### Modelo recomendado
- **Modelo**: `sonnet` (`claude-sonnet-5-5-medium`) — alternativa válida: `hydrogen` (`gemini-4-hydrogen-medium`)
- Ejemplo:
  ```bash
  agy -p "Ejecuta la Tarea 3 de PLAN_TASKS.md siguiendo exactamente sus especificaciones y criterios de aceptación." --model "claude-sonnet-5-5-medium" --effort medium --print-timeout 20m
  ```

---

## Tarea 4: Zona del profesor (`/admin`) — PIN, calificar, CRUDs, bandeja y perfil

### Objetivo
Implementar la protección por PIN de administrador con cookie firmada HMAC y las 6 vistas de administración (`/admin`, `/admin/calificar`, `/admin/alumnos`, `/admin/productos`, `/admin/pedidos`, `/admin/perfil`) con control total sobre puntuaciones, salones/grupos/alumnos, catálogo, pedidos y perfil del profesor.

### Archivos a crear o modificar
- Modificar: `src/lib/auth.ts`
- Crear Server Actions:
  - `src/lib/actions/auth-actions.ts`
  - `src/lib/actions/admin-actions.ts`
- Crear rutas App Router:
  - `src/app/admin/layout.tsx`
  - `src/app/admin/page.tsx`
  - `src/app/admin/calificar/page.tsx`
  - `src/app/admin/alumnos/page.tsx`
  - `src/app/admin/productos/page.tsx`
  - `src/app/admin/pedidos/page.tsx`
  - `src/app/admin/perfil/page.tsx`
- Crear componentes en `src/components/admin/`:
  - `src/components/admin/AdminPinGate.tsx`
  - `src/components/admin/AdminNav.tsx`
  - `src/components/admin/AdminDashboardClient.tsx`
  - `src/components/admin/ScoreSelector.tsx`
  - `src/components/admin/CalificarClient.tsx`
  - `src/components/admin/AlumnosCrudClient.tsx`
  - `src/components/admin/ProductosCrudClient.tsx`
  - `src/components/admin/PedidosInboxClient.tsx`
  - `src/components/admin/PerfilEditorClient.tsx`

### Detalles de implementación

1. **Contexto técnico obligatorio**:
   - Stack: Next.js `16.5.1` (`cacheComponents: true`), React `19.3.1`, Zod `^4.6.7`, Tailwind CSS v4.
   - `cookies()` de `next/headers` en Next.js 16 es asíncrono (`const cookieStore = await cookies()`) y su lectura en Server Components debe ejecutarse dentro de `<Suspense>` en `src/app/admin/layout.tsx` para cumplir con `cacheComponents: true`.
   - `src/lib/auth.ts` actualmente solo contiene `export {};`.
   - En `REQUIREMENTS.md`:
     - El profesor tiene control total de puntuaciones: **crear (1–5)**, **editar**, **anular (con motivo)**, reactivar y **borrar** (borrado duro opcional).
     - Puede activar/desactivar el interruptor **`notas_publicas`** por salón.
     - Puede gestionar alumnos, grupos, productos, estados de pedidos (`pendiente` → `en_preparacion` → `entregado` o `cancelado`) y editar "Sobre mí" sin redeploy.
     - **Nunca exponer el PIN real en código cliente** (solo en modo demo se permite el fallback `"1234"` en el servidor y una indicación visual opcional de ayuda cuando `isDemoMode()` es `true`).

2. **Autenticación PIN y cookie HMAC (`src/lib/auth.ts` + `src/lib/actions/auth-actions.ts`)**:
   - En `src/lib/auth.ts` (solo servidor, importar `"node:crypto"` y `cookies` de `"next/headers"`):
     - `export const ADMIN_COOKIE_NAME = "aula_admin_session";`
     - `verifyAdminPin(pin: string): boolean`:
       - Lee `process.env.ADMIN_PIN`; solo si `isDemoMode()` es `true` y falta `ADMIN_PIN`, usa `"1234"`. Si no es demo y no hay `ADMIN_PIN`, devuelve `false`.
       - Hashea ambos valores (`expected` y `pin.trim()`) con SHA-256 antes de comparar con `crypto.timingSafeEqual` (evita errores por distinta longitud y timing leaks).
     - `createAdminSessionToken(nowMs = Date.now()): string`: firma `base64url({ role: "admin", exp: nowMs + 8 * 60 * 60 * 1000 })` con HMAC-SHA256 usando `process.env.ADMIN_SESSION_SECRET` (fallback de desarrollo solo cuando `isDemoMode()`).
     - `verifyAdminSessionToken(token: string | undefined, nowMs = Date.now()): boolean`: valida formato, firma HMAC con `timingSafeEqual` y `exp > nowMs`.
     - `export async function isAdminAuthenticated(): Promise<boolean>`
     - `export async function requireAdminSession(): Promise<void>` (lanza `Error("No autorizado: sesión de profesor requerida")` si no está autenticado).
   - En `src/lib/actions/auth-actions.ts` (`"use server"`):
     - `loginAdminAction(pin: string): Promise<{ ok: true } | { ok: false; error: string }>`: valida `pin` no vacío, verifica con `verifyAdminPin(pin)`, guarda cookie `ADMIN_COOKIE_NAME` (`httpOnly: true`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`, `path: "/"`, `maxAge: 60 * 60 * 8`).
     - `logoutAdminAction(): Promise<{ ok: true }>`: elimina la cookie `ADMIN_COOKIE_NAME`.

3. **Server Actions de administración (`src/lib/actions/admin-actions.ts`)**:
   - `"use server"`
   - Tipo estándar: `export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };`
   - Todas las funciones verifican primero `await requireAdminSession()`, validan la entrada con Zod v4 (`src/lib/validators.ts`), delegan en `getDataSource()`, ejecutan `revalidatePath` en las rutas afectadas (`/`, `/rankings`, `/alumnos`, `/catalogo`, `/sobre-mi`, `/salones/[id]`, `/admin`, etc.) y capturan errores devolviendo `{ ok: false, error }`:
     - `crearPuntuacionAction(input: CreatePuntuacionInput): Promise<ActionResult<Puntuacion>>`
     - `editarPuntuacionAction(id: string, input: UpdatePuntuacionInput): Promise<ActionResult<Puntuacion>>`
     - `anularPuntuacionAction(id: string, motivo: string): Promise<ActionResult<Puntuacion>>`
     - `reactivarPuntuacionAction(id: string): Promise<ActionResult<Puntuacion>>`
     - `borrarPuntuacionAction(id: string): Promise<ActionResult<null>>`
     - `actualizarSalonAction(id: string, input: UpdateSalonInput): Promise<ActionResult<Salon>>`
     - `crearGrupoAction(input: CreateGrupoInput): Promise<ActionResult<Grupo>>`
     - `actualizarGrupoAction(id: string, input: UpdateGrupoInput): Promise<ActionResult<Grupo>>`
     - `eliminarGrupoAction(id: string): Promise<ActionResult<null>>`
     - `crearAlumnoAction(input: CreateAlumnoInput): Promise<ActionResult<Alumno>>`
     - `actualizarAlumnoAction(id: string, input: UpdateAlumnoInput): Promise<ActionResult<Alumno>>`
     - `eliminarAlumnoAction(id: string): Promise<ActionResult<null>>`
     - `crearProductoAction(input: CreateProductoInput): Promise<ActionResult<Producto>>`
     - `actualizarProductoAction(id: string, input: UpdateProductoInput): Promise<ActionResult<Producto>>`
     - `eliminarProductoAction(id: string): Promise<ActionResult<null>>`
     - `cambiarEstadoPedidoAction(id: string, estado: PedidoEstado): Promise<ActionResult<Pedido>>`
     - `eliminarPedidoAction(id: string): Promise<ActionResult<null>>`
     - `actualizarPerfilProfesorAction(input: UpdatePerfilInput): Promise<ActionResult<PerfilProfesor>>`

4. **Comportamiento dual Demo vs Supabase en los componentes cliente admin**:
   - Cada componente `*Client.tsx` usa `useDemoSnapshot(initialData)` para leer el estado actualizado.
   - Al ejecutar una escritura:
     - Si `isDemoMode()` es `true`: valida con Zod en cliente, ejecuta el método correspondiente en `getDataSource()` (persistiendo en `localStorage` y disparando `"aula:data-updated"`) para que la UI y los rankings en el mismo navegador se actualicen al instante.
     - Si `isDemoMode()` es `false`: invoca la Server Action correspondiente de `admin-actions.ts` y llama `router.refresh()`.

5. **Especificación de rutas y componentes `/admin/*`**:
   - **`src/app/admin/layout.tsx`**:
     - Envuelve la comprobación `await isAdminAuthenticated()` dentro de `<Suspense>`.
     - Si no está autenticado: renderiza únicamente `<AdminPinGate isDemo={isDemoMode()} />` (NO renderiza `{children}` para no filtrar datos al cliente).
     - Si está autenticado: renderiza `<AdminNav />` (enlaces a `/admin`, `/admin/calificar`, `/admin/alumnos`, `/admin/productos`, `/admin/pedidos`, `/admin/perfil`, enlace `"Ver sitio público"` a `/` y botón `"Cerrar sesión"`).
   - **`/admin` (`AdminDashboardClient.tsx`)**: resumen rápido con contadores (pedidos pendientes, participaciones hoy, alumnos activos, salones con notas públicas), tarjetas de acceso a las 5 subsecciones y botón `"Restaurar datos demo"` visible solo en modo demo (`resetDemoState()`).
   - **`/admin/calificar` (`CalificarClient.tsx` + `ScoreSelector.tsx`)**:
     - Flujo guiado en pocos toques (apto para portátil en clase y móvil): elegir Salón → elegir Grupo → elegir Alumno → seleccionar **1, 2, 3, 4 o 5 puntos** (`ScoreSelector` con botones grandes táctiles y `aria-pressed`) + comentario opcional → `"Guardar puntos"`.
     - Lista inferior con historial reciente filtrable por salón/alumno y acciones por puntuación: **Editar** (puntos y comentario), **Anular** (pide `motivo_anulacion` obligatorio) / **Reactivar**, y **Borrar permanentemente** (con confirmación).
   - **`/admin/alumnos` (`AlumnosCrudClient.tsx`)**:
     - Panel de **Salones**: editar nombre/orden y conmutar el **interruptor `notas_publicas`** por salón con feedback inmediato.
     - Panel de **Grupos**: crear, renombrar, reordenar y eliminar grupo (bloqueando con mensaje claro si tiene alumnos asignados).
     - Panel de **Alumnos**: buscador/filtro por salón y grupo, crear alumno (nombre, grupo, código corto opcional, activo), editar, activar/desactivar y eliminar.
   - **`/admin/productos` (`ProductosCrudClient.tsx`)**:
     - Formulario de creación/edición (`nombre`, `categoria` con sugerencias `ia` / `streaming` / `recargas` + texto libre, `descripcion`, `precio`, `orden`, `imagen_url`, `activo`).
     - Listado con filtro por categoría, switch rápido `activo` y eliminación controlada.
   - **`/admin/pedidos` (`PedidosInboxClient.tsx`)**:
     - Bandeja de solicitudes filtrable por estado (`todos`, `pendiente`, `en_preparacion`, `entregado`, `cancelado`) y búsqueda por alias.
     - Muestra producto, cantidad, alias del alumno, nota, fecha y botones/selector para avanzar o cambiar estado (`pendiente` → `en_preparacion` → `entregado`, o `cancelado`) + eliminar pedido.
   - **`/admin/perfil` (`PerfilEditorClient.tsx`)**:
     - Edición del perfil singleton del profesor: `nombre`, `bio`, editor de etiquetas/ítems para `pasiones`, `hobbies` y `juegos` (añadir/quitar), `foto_url` y URLs opcionales de galería en `extra.galeria`.

### Criterios de aceptación verificables
- `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` pasan con código 0.
- Sin cookie válida, `/admin` y cualquier subruta `/admin/*` muestran únicamente el formulario de PIN.
- Un PIN incorrecto muestra mensaje de error y mantiene bloqueado el acceso; el PIN válido (`1234` en demo o `ADMIN_PIN`) da acceso a todas las subrutas.
- Desde `/admin/calificar` se puede puntuar 1–5, editar, anular (con motivo) y borrar, actualizando al instante los totales en `/` y `/rankings`.
- Apagar `notas_publicas` de un salón en `/admin/alumnos` oculta sus notas públicas en `/salones/[id]`.
- Los pedidos creados en `/catalogo` aparecen en `/admin/pedidos`, y el cambio de estado se refleja en `/pedido/[id]`.
- Editar `/admin/perfil` actualiza `/sobre-mi` sin redeploy.

### Dependencias de tareas anteriores
- Tareas 1, 2 y 3.

### Modelo recomendado
- **Modelo**: `carbon` (`gemini-4-carbon-medium`)
- Ejemplo:
  ```bash
  agy -p "Ejecuta la Tarea 4 de PLAN_TASKS.md siguiendo exactamente sus especificaciones y criterios de aceptación." --model "gemini-4-carbon-medium" --effort medium --print-timeout 20m
  ```

---

## Tarea 5: Supabase real — migración SQL + RLS, clientes tipados y swap del datasource

### Objetivo
Crear la migración SQL completa (`supabase/migrations/001_init.sql`) con el esquema, políticas RLS y seed idempotente, implementar los clientes browser y server tipados de `@supabase/supabase-js` y reemplazar el stub de `supabaseDataSource` en `src/lib/data-source.ts` sin modificar ninguna página.

### Archivos a crear o modificar
- Crear: `supabase/migrations/001_init.sql`
- Crear: `src/lib/supabase/database.types.ts`
- Crear: `src/lib/supabase/client.ts`
- Crear: `src/lib/supabase/server.ts`
- Crear: `.env.example`
- Crear: `src/lib/data-source.test.ts`
- Modificar: `src/lib/supabase/supabase-data-source.ts`
- Modificar (solo si requiere ajuste menor de exportación): `src/lib/data-source.ts`

### Detalles de implementación

1. **Contexto técnico obligatorio**:
   - Dependencia instalada: `@supabase/supabase-js` `^2.120.0`.
   - Tablas requeridas por `REQUIREMENTS.md`: `salones`, `grupos`, `alumnos`, `puntuaciones`, `productos`, `pedidos`, `perfil_profesor`, más tabla `administradores` para soportar `is_admin` junto con custom claim JWT `is_admin`.
   - `src/lib/data-source.ts` ya define la interfaz `DataSource` y `isDemoMode()` (`NEXT_PUBLIC_DEMO === "1"` o ausencia de `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`). **No se deben modificar las páginas de `src/app/`** al conectar Supabase.
   - Seguridad estricta: `SUPABASE_SERVICE_ROLE_KEY` solo puede leerse en el servidor (`src/lib/supabase/server.ts`), nunca en archivos `"use client"` ni con prefijo `NEXT_PUBLIC_`.

2. **Migración SQL (`supabase/migrations/001_init.sql`)**:
   - Extensión `pgcrypto` (si no está activa) para `gen_random_uuid()`.
   - Definir las tablas con IDs `text primary key default gen_random_uuid()::text` (admite tanto los IDs legibles del seed inicial como nuevos UUIDs):
     - `public.salones`: `id`, `nombre text not null`, `orden int not null default 1`, `notas_publicas boolean not null default true`.
     - `public.grupos`: `id`, `salon_id text not null references public.salones(id) on delete cascade`, `nombre text not null`, `orden int not null default 1`.
     - `public.alumnos`: `id`, `nombre text not null`, `grupo_id text not null references public.grupos(id) on delete restrict`, `codigo text`, `activo boolean not null default true`.
     - `public.puntuaciones`: `id`, `alumno_id text not null references public.alumnos(id) on delete cascade`, `puntos int not null check (puntos between 1 and 5)`, `comentario text`, `fecha timestamptz not null default now()`, `autor text not null default 'Profesor'`, `anulada boolean not null default false`, `motivo_anulacion text`.
     - `public.productos`: `id`, `nombre text not null`, `categoria text not null`, `descripcion text`, `precio numeric(10,2) not null check (precio >= 0)`, `activo boolean not null default true`, `orden int not null default 0`, `imagen_url text`.
     - `public.pedidos`: `id`, `producto_id text not null references public.productos(id) on delete restrict`, `cantidad int not null check (cantidad > 0)`, `alias_alumno text not null`, `nota text`, `estado text not null default 'pendiente' check (estado in ('pendiente', 'en_preparacion', 'entregado', 'cancelado'))`, `creado_en timestamptz not null default now()`, `actualizado_en timestamptz not null default now()`.
     - `public.perfil_profesor`: `id text primary key default 'profesor-1'`, `nombre text not null`, `bio text not null`, `pasiones text[] not null default '{}'`, `hobbies text[] not null default '{}'`, `juegos text[] not null default '{}'`, `foto_url text`, `extra jsonb`.
     - `public.administradores`: `user_id uuid primary key references auth.users(id) on delete cascade`, `creado_en timestamptz not null default now()`.
   - Índices en `grupos(salon_id)`, `alumnos(grupo_id)`, `puntuaciones(alumno_id, fecha desc)`, `puntuaciones(anulada)`, `productos(activo, orden)`, `pedidos(estado, creado_en desc)` y `pedidos(alias_alumno)`.
   - Trigger `set_pedidos_actualizado_en` (`BEFORE UPDATE ON public.pedidos`) que actualiza `new.actualizado_en = now()`.
   - Función `public.is_admin() returns boolean language sql stable security definer set search_path = public`:
     - Devuelve `true` si `coalesce((auth.jwt() -> 'app_metadata' ->> 'is_admin')::boolean, false)` o `coalesce((auth.jwt() ->> 'is_admin')::boolean, false)` o existe fila en `public.administradores where user_id = auth.uid()`.
   - **Row Level Security (`ENABLE ROW LEVEL SECURITY` en todas las tablas)**:
     - `SELECT` público (`for select using (true)`) en `salones`, `grupos`, `alumnos`, `puntuaciones`, `productos`, `pedidos` y `perfil_profesor`.
     - `SELECT` restringido (`for select using (public.is_admin())`) en `administradores`.
     - `INSERT` público solo en `pedidos` (`for insert with check (estado = 'pendiente' and cantidad > 0)`), permitiendo solicitudes sin cuenta desde `/catalogo`.
     - Todas las operaciones de escritura (`INSERT`, `UPDATE`, `DELETE`) en `salones`, `grupos`, `alumnos`, `puntuaciones`, `productos`, `perfil_profesor`, `administradores`, y `UPDATE`/`DELETE` en `pedidos`, restringidas a `public.is_admin()` (`using (public.is_admin()) with check (public.is_admin())`).
   - **Seed idempotente dentro de `001_init.sql`**:
     - `INSERT INTO ... VALUES ... ON CONFLICT (id) DO NOTHING;` replicando los mismos 4 salones, 16 grupos, 60 alumnos, puntuaciones iniciales, 12 productos (`ia`, `streaming`, `recargas`) y `perfil_profesor` (`profesor-1`) de `src/data/seed.ts`, para que al ejecutar la migración en un proyecto Supabase nuevo quede listo de inmediato y sea seguro re-ejecutar.

3. **Tipos y clientes Supabase**:
   - `src/lib/supabase/database.types.ts`: interfaz `Database` compatible con `@supabase/supabase-js` v2 (`public.Tables` con `Row`, `Insert`, `Update`, `Relationships` para cada tabla).
   - `src/lib/supabase/client.ts`:
     - Exportar `createBrowserSupabaseClient(): SupabaseClient<Database>` usando `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, con memoización singleton en el navegador y error explícito si faltan credenciales.
   - `src/lib/supabase/server.ts`:
     - `createServerReadClient(): SupabaseClient<Database>` usando `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (`auth: { persistSession: false, autoRefreshToken: false }`).
     - `createServerAdminClient(): SupabaseClient<Database>` usando `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (comprueba `typeof window === "undefined"` y lanza error si falta `SUPABASE_SERVICE_ROLE_KEY`).

4. **Implementación real de `src/lib/supabase/supabase-data-source.ts`**:
   - Implementar todos los métodos de `DataSource`:
     - En navegador (`typeof window !== "undefined"`): usar `createBrowserSupabaseClient()` para lecturas públicas y `createPedido`. (Las mutaciones admin desde el navegador en modo Supabase pasan por las Server Actions de `admin-actions.ts`, pero si algún método admin se invoca desde servidor usa `createServerAdminClient()`).
     - En servidor (`typeof window === "undefined"`): lecturas usan `createServerReadClient()`; escrituras admin usan `createServerAdminClient()`; `createPedido` usa `createServerReadClient()` (respetando la política RLS de `INSERT` público en `pedidos`).
     - Normalizar `precio: Number(row.precio)` (Postgres `numeric` puede serializarse como string o número).
     - En `deleteGrupo(id)`: comprobar si existen alumnos asignados antes de borrar y lanzar error legible en español.
     - En `getPerfilProfesor()`: si no existiera fila, devolver error claro o fallback controlado.

5. **Variables de entorno y pruebas (`src/lib/data-source.test.ts` + `.env.example`)**:
   - `.env.example`: documentar todas las variables necesarias:
     - `NEXT_PUBLIC_DEMO=1`
     - `NEXT_PUBLIC_SUPABASE_URL=`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY=`
     - `SUPABASE_SERVICE_ROLE_KEY=`
     - `ADMIN_PIN=`
     - `ADMIN_SESSION_SECRET=`
   - `src/lib/data-source.test.ts`: probar con Vitest:
     - `isDemoMode()` devuelve `true` cuando `NEXT_PUBLIC_DEMO="1"` incluso si hay credenciales de Supabase.
     - `isDemoMode()` devuelve `true` cuando faltan `NEXT_PUBLIC_SUPABASE_URL` o `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
     - `isDemoMode()` devuelve `false` solo cuando `NEXT_PUBLIC_DEMO !== "1"` y ambas variables públicas de Supabase están presentes.
     - `getDataSource()` selecciona `demoDataSource` o `supabaseDataSource` según `isDemoMode()`.

### Criterios de aceptación verificables
- `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` pasan con código 0.
- `supabase/migrations/001_init.sql` define las 7 tablas de dominio + `administradores`, función `public.is_admin()`, políticas RLS en todas las tablas y seed idempotente (`ON CONFLICT (id) DO NOTHING`).
- `SUPABASE_SERVICE_ROLE_KEY` nunca se referencia en componentes `"use client"` ni en `client.ts`.
- Ningún archivo de `src/app/` requiere modificaciones para alternar entre modo demo y Supabase.
- `.env.example` documenta todas las variables de entorno del proyecto.

### Dependencias de tareas anteriores
- Tareas 2, 3 y 4.

### Modelo recomendado
- **Modelo**: `carbon` (`gemini-4-carbon-medium`)
- Ejemplo:
  ```bash
  agy -p "Ejecuta la Tarea 5 de PLAN_TASKS.md siguiendo exactamente sus especificaciones y criterios de aceptación." --model "gemini-4-carbon-medium" --effort medium --print-timeout 20m
  ```

---

## Tarea 6: Pulido — accesibilidad WCAG, responsive 360px, estados vacíos y boundaries

### Objetivo
Realizar el endurecimiento final de UX y producción: componente reutilizable de estados vacíos en todas las vistas, boundaries `loading.tsx` / `error.tsx` / `not-found.tsx`, auditoría de accesibilidad WCAG 2.1 AA y verificación responsive en viewport de 360px sin scroll horizontal.

### Archivos a crear o modificar
- Crear:
  - `src/components/EmptyState.tsx`
  - `src/app/loading.tsx`
  - `src/app/error.tsx`
  - `src/app/not-found.tsx`
  - `src/app/rankings/loading.tsx`
  - `src/app/salones/[id]/loading.tsx`
  - `src/app/catalogo/loading.tsx`
  - `src/app/admin/loading.tsx`
  - `src/app/admin/error.tsx`
- Modificar (según auditoría de accesibilidad y responsive 360px):
  - `src/app/globals.css`
  - `src/components/Navbar.tsx`
  - `src/components/RankingsTable.tsx`
  - `src/components/DateRangeFilterBar.tsx`
  - `src/components/AlumnosSearchClient.tsx`
  - `src/components/SalonBoardClient.tsx`
  - `src/components/CatalogoClient.tsx`
  - `src/components/OrderRequestModal.tsx`
  - `src/components/admin/ScoreSelector.tsx`
  - `src/components/admin/CalificarClient.tsx`
  - `src/components/admin/AlumnosCrudClient.tsx`
  - `src/components/admin/ProductosCrudClient.tsx`
  - `src/components/admin/PedidosInboxClient.tsx`

### Detalles de implementación

1. **Contexto técnico obligatorio**:
   - Stack: Next.js `16.5.1` (`cacheComponents: true`), React `19.3.1`, Tailwind CSS v4 (`@theme`), Vitest `^5.1.2`.
   - `ARCHITECTURE.md` § Criterios de aceptación exige explícitamente:
     - `npm run build` sin errores de tipos.
     - Navegación completa en modo demo sin credenciales.
     - Funciona en viewport de celular (`360 px`) sin scroll horizontal.
     - Estados vacíos, Loading/Error boundaries y accesibilidad.

2. **Estados vacíos consistentes (`src/components/EmptyState.tsx`)**:
   - Props: `{ title: string; description: string; icon?: React.ReactNode; action?: { label: string; href: string } | { label: string; onClick: () => void } }`.
   - Integrar `EmptyState` en todos los casos vacíos reales:
     - `/rankings`: rango de fechas personalizado sin participaciones.
     - `/salones/[id]`: salón sin alumnos activos o con `notas_publicas === false`.
     - `/alumnos`: búsqueda sin coincidencias o alumno sin participaciones registradas aún.
     - `/catalogo`: categoría o búsqueda sin productos activos.
     - `/admin/pedidos`: filtro por estado o alias sin pedidos.
     - `/admin/calificar`: grupo sin alumnos activos o alumno sin historial.

3. **Loading, Error y Not Found boundaries**:
   - `loading.tsx` (global y de `/rankings`, `/salones/[id]`, `/catalogo`, `/admin`): skeletons accesibles (`aria-busy="true"`, `aria-label="Cargando contenido"`) respetando `@media (prefers-reduced-motion: reduce)`.
   - `src/app/error.tsx` y `src/app/admin/error.tsx` (`"use client"`): reciben `{ error, reset }`, muestran mensaje comprensible en español sin exponer trazas sensibles, botón `"Reintentar"` (`onClick={reset}`) y enlace de escape (`/` o `/admin`).
   - `src/app/not-found.tsx`: página 404 amigable en español con enlaces a `/` y `/rankings`.

4. **Auditoría WCAG 2.1 AA**:
   - **Jerarquía semántica**: verificar exactamente un `<h1>` por ruta y encabezados consecutivos (`h1 → h2 → h3`).
   - **Contraste de color**: revisar pares `--color-fg` / `--color-fg-muted` sobre `--color-bg` y `--color-surface`, más badges de estado y podio en claro y oscuro dentro de `src/app/globals.css`, garantizando >= 4.5:1 en texto normal y >= 3:1 en bordes/iconos funcionales.
   - **Modales y teclado**: en `OrderRequestModal.tsx` y cualquier confirmación en `admin/*`, asegurar `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, cierre con tecla `Escape`, bloqueo de scroll de fondo mientras está abierto y restauración del foco al botón que abrió el modal.
   - **Formularios y regiones vivas**: `<label htmlFor>` asociado a cada `<input>`/`<select>`/`<textarea>`, `aria-pressed` en botones de filtro y en `ScoreSelector` (1..5), `aria-live="polite"` para conteo de resultados y mensajes de éxito/error.
   - **Preferencias de movimiento**: añadir regla global `@media (prefers-reduced-motion: reduce)` en `src/app/globals.css` reduciendo transiciones/animaciones.

5. **Auditoría responsive en `360px` (sin scroll horizontal)**:
   - Revisar las 13 rutas (7 públicas + 6 admin) simulando ancho `360px`:
     - Asegurar `min-w-0` en hijos de `flex` y `grid` y `break-words` en comentarios largos, notas de pedidos o nombres extensos.
     - Envolver cualquier `<table>` ancha en `overflow-x-auto` con vista compacta o tarjetas apiladas en pantallas `< sm`.
     - Asegurar que barras de filtros, pestañas de rankings y botones de acción (`ScoreSelector`, `AdminNav`, `DateRangeFilterBar`) hagan `flex-wrap` limpio con objetivos táctiles de al menos `44×44px` en móvil.

### Criterios de aceptación verificables
- `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` pasan con código 0.
- Existen `src/components/EmptyState.tsx`, `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/admin/loading.tsx` y `src/app/admin/error.tsx` (además de `loading.tsx` en `/rankings`, `/salones/[id]` y `/catalogo`).
- Todos los modales cierran con `Escape`, tienen `role="dialog"` y `aria-modal="true"`.
- Verificado en navegador o inspección headless a `360px` de ancho que `document.documentElement.scrollWidth <= window.innerWidth` en las rutas públicas y admin.
- Todos los criterios globales de `ARCHITECTURE.md` se cumplen de extremo a extremo.

### Dependencias de tareas anteriores
- Tareas 1, 2, 3, 4 y 5.

### Modelo recomendado
- **Modelo**: `hydrogen` (`gemini-4-hydrogen-medium`) — alternativa: `sonnet` (`claude-sonnet-5-5-medium`) para revisión fina de accesibilidad/UI
- Ejemplo:
  ```bash
  agy -p "Ejecuta la Tarea 6 de PLAN_TASKS.md siguiendo exactamente sus especificaciones y criterios de aceptación." --model "gemini-4-hydrogen-medium" --effort medium --print-timeout 20m
  ```
