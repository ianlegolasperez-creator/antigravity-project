import type {
  Alumno,
  AlumnoFicha,
  AlumnoRankingEntry,
  DateRangeFilter,
  DemoState,
  Grupo,
  GrupoRankingEntry,
  Puntuacion,
  RankingsResult,
  Salon,
  SalonRankingEntry,
} from "@/lib/types";

export const RECENT_WINDOW_DAYS = 14;
export const DEFAULT_TOP_LIMIT = 10;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface ComparableRankingMetrics {
  totalPuntos: number;
  participaciones: number;
  participacionesRecientes: number;
  ultimaParticipacion: string | null;
}

function parseTimestamp(iso: string | null): number {
  if (!iso) return Number.NEGATIVE_INFINITY;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? Number.NEGATIVE_INFINITY : ms;
}

function compareRankingEntries(
  a: ComparableRankingMetrics,
  b: ComparableRankingMetrics,
  nombreA: string,
  nombreB: string,
): number {
  if (b.totalPuntos !== a.totalPuntos) {
    return b.totalPuntos - a.totalPuntos;
  }
  if (b.participaciones !== a.participaciones) {
    return b.participaciones - a.participaciones;
  }
  if (b.participacionesRecientes !== a.participacionesRecientes) {
    return b.participacionesRecientes - a.participacionesRecientes;
  }

  const timeDiff =
    parseTimestamp(b.ultimaParticipacion) - parseTimestamp(a.ultimaParticipacion);
  if (timeDiff !== 0) {
    return timeDiff;
  }

  return nombreA.localeCompare(nombreB, "es", { sensitivity: "base" });
}

function maxIsoDate(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return parseTimestamp(a) >= parseTimestamp(b) ? a : b;
}

export function filtrarPuntuacionesPorFecha(
  puntuaciones: Puntuacion[],
  filtro?: DateRangeFilter,
  now: Date = new Date(),
): Puntuacion[] {
  const validas = puntuaciones.filter((p) => !p.anulada);

  if (!filtro || filtro.preset === "todo") {
    return validas;
  }

  const nowMs = now.getTime();

  if (filtro.preset === "mes") {
    const minMs = nowMs - 30 * MS_PER_DAY;
    return validas.filter((p) => {
      const ms = Date.parse(p.fecha);
      return !Number.isNaN(ms) && ms >= minMs && ms <= nowMs;
    });
  }

  if (filtro.preset === "trimestre") {
    const minMs = nowMs - 90 * MS_PER_DAY;
    return validas.filter((p) => {
      const ms = Date.parse(p.fecha);
      return !Number.isNaN(ms) && ms >= minMs && ms <= nowMs;
    });
  }

  // personalizado
  const desdeMs =
    filtro.desde && filtro.desde.trim() !== ""
      ? Date.parse(`${filtro.desde.trim()}T00:00:00.000Z`)
      : null;
  const hastaMs =
    filtro.hasta && filtro.hasta.trim() !== ""
      ? Date.parse(`${filtro.hasta.trim()}T23:59:59.999Z`)
      : null;

  return validas.filter((p) => {
    const ms = Date.parse(p.fecha);
    if (Number.isNaN(ms)) return false;
    if (desdeMs !== null && !Number.isNaN(desdeMs) && ms < desdeMs) {
      return false;
    }
    if (hastaMs !== null && !Number.isNaN(hastaMs) && ms > hastaMs) {
      return false;
    }
    return true;
  });
}

export interface CalcularRankingsParams {
  salones: Salon[];
  grupos: Grupo[];
  alumnos: Alumno[];
  puntuaciones: Puntuacion[];
  filtroFecha?: DateRangeFilter;
  now?: Date;
  limite?: number;
}

export function calcularRankings({
  salones,
  grupos,
  alumnos,
  puntuaciones,
  filtroFecha,
  now = new Date(),
  limite = DEFAULT_TOP_LIMIT,
}: CalcularRankingsParams): RankingsResult {
  const safeLimit = Math.max(0, Math.floor(limite));
  const nowMs = now.getTime();
  const recentThresholdMs = nowMs - RECENT_WINDOW_DAYS * MS_PER_DAY;

  const salonById = new Map<string, Salon>();
  for (const salon of salones) {
    salonById.set(salon.id, salon);
  }

  const grupoById = new Map<string, Grupo>();
  for (const grupo of grupos) {
    grupoById.set(grupo.id, grupo);
  }

  const activeAlumnos = alumnos.filter((a) => a.activo);
  const activeAlumnoIds = new Set(activeAlumnos.map((a) => a.id));

  const puntuacionesFiltradas = filtrarPuntuacionesPorFecha(
    puntuaciones,
    filtroFecha,
    now,
  );

  // Acumular métricas por alumno activo
  const statsByAlumno = new Map<string, ComparableRankingMetrics>();
  for (const alumno of activeAlumnos) {
    statsByAlumno.set(alumno.id, {
      totalPuntos: 0,
      participaciones: 0,
      participacionesRecientes: 0,
      ultimaParticipacion: null,
    });
  }

  for (const p of puntuacionesFiltradas) {
    if (!activeAlumnoIds.has(p.alumno_id)) continue;
    const stats = statsByAlumno.get(p.alumno_id);
    if (!stats) continue;

    stats.totalPuntos += p.puntos;
    stats.participaciones += 1;

    const fechaMs = Date.parse(p.fecha);
    if (!Number.isNaN(fechaMs)) {
      if (fechaMs >= recentThresholdMs && fechaMs <= nowMs) {
        stats.participacionesRecientes += 1;
      }
      stats.ultimaParticipacion = maxIsoDate(
        stats.ultimaParticipacion,
        p.fecha,
      );
    }
  }

  const alumnoEntries: AlumnoRankingEntry[] = [];
  for (const alumno of activeAlumnos) {
    const grupo = grupoById.get(alumno.grupo_id);
    if (!grupo) continue;
    const salon = salonById.get(grupo.salon_id);
    if (!salon) continue;
    const stats = statsByAlumno.get(alumno.id)!;

    alumnoEntries.push({
      alumno,
      grupoNombre: grupo.nombre,
      salonId: salon.id,
      salonNombre: salon.nombre,
      totalPuntos: stats.totalPuntos,
      participaciones: stats.participaciones,
      participacionesRecientes: stats.participacionesRecientes,
      ultimaParticipacion: stats.ultimaParticipacion,
    });
  }

  const sortAlumnos = (entries: AlumnoRankingEntry[]) =>
    [...entries].sort((a, b) =>
      compareRankingEntries(a, b, a.alumno.nombre, b.alumno.nombre),
    );

  const mejoresAlumnosGeneral = sortAlumnos(alumnoEntries).slice(0, safeLimit);

  // Acumular métricas por grupo
  const alumnosByGrupoId = new Map<string, AlumnoRankingEntry[]>();
  for (const grupo of grupos) {
    alumnosByGrupoId.set(grupo.id, []);
  }
  for (const entry of alumnoEntries) {
    const list = alumnosByGrupoId.get(entry.alumno.grupo_id);
    if (list) list.push(entry);
  }

  const grupoEntries: GrupoRankingEntry[] = [];
  for (const grupo of grupos) {
    const salon = salonById.get(grupo.salon_id);
    if (!salon) continue;
    const members = alumnosByGrupoId.get(grupo.id) ?? [];

    let totalPuntos = 0;
    let participaciones = 0;
    let participacionesRecientes = 0;
    let ultimaParticipacion: string | null = null;

    for (const m of members) {
      totalPuntos += m.totalPuntos;
      participaciones += m.participaciones;
      participacionesRecientes += m.participacionesRecientes;
      ultimaParticipacion = maxIsoDate(
        ultimaParticipacion,
        m.ultimaParticipacion,
      );
    }

    grupoEntries.push({
      grupo,
      salonNombre: salon.nombre,
      totalPuntos,
      participaciones,
      participacionesRecientes,
      ultimaParticipacion,
      totalAlumnos: members.length,
    });
  }

  const mejoresGrupos = [...grupoEntries]
    .sort((a, b) =>
      compareRankingEntries(a, b, a.grupo.nombre, b.grupo.nombre),
    )
    .slice(0, safeLimit);

  // Acumular métricas por salón (a partir de sus grupos)
  const gruposBySalonId = new Map<string, GrupoRankingEntry[]>();
  for (const salon of salones) {
    gruposBySalonId.set(salon.id, []);
  }
  for (const gEntry of grupoEntries) {
    const list = gruposBySalonId.get(gEntry.grupo.salon_id);
    if (list) list.push(gEntry);
  }

  const salonEntries: SalonRankingEntry[] = [];
  for (const salon of salones) {
    const salonGrupos = gruposBySalonId.get(salon.id) ?? [];

    let totalPuntos = 0;
    let participaciones = 0;
    let participacionesRecientes = 0;
    let totalAlumnos = 0;
    let ultimaParticipacion: string | null = null;

    for (const g of salonGrupos) {
      totalPuntos += g.totalPuntos;
      participaciones += g.participaciones;
      participacionesRecientes += g.participacionesRecientes;
      totalAlumnos += g.totalAlumnos;
      ultimaParticipacion = maxIsoDate(
        ultimaParticipacion,
        g.ultimaParticipacion,
      );
    }

    salonEntries.push({
      salon,
      totalPuntos,
      participaciones,
      participacionesRecientes,
      ultimaParticipacion,
      totalGrupos: salonGrupos.length,
      totalAlumnos,
    });
  }

  const mejoresSalones = [...salonEntries]
    .sort((a, b) =>
      compareRankingEntries(a, b, a.salon.nombre, b.salon.nombre),
    )
    .slice(0, safeLimit);

  const mejoresAlumnosPorSalon: Record<string, AlumnoRankingEntry[]> = {};
  for (const salon of salones) {
    const delSalon = alumnoEntries.filter((e) => e.salonId === salon.id);
    mejoresAlumnosPorSalon[salon.id] = sortAlumnos(delSalon).slice(
      0,
      safeLimit,
    );
  }

  const mejoresAlumnosPorGrupo: Record<string, AlumnoRankingEntry[]> = {};
  for (const grupo of grupos) {
    const delGrupo = alumnosByGrupoId.get(grupo.id) ?? [];
    mejoresAlumnosPorGrupo[grupo.id] = sortAlumnos(delGrupo).slice(
      0,
      safeLimit,
    );
  }

  return {
    mejoresAlumnosGeneral,
    mejoresGrupos,
    mejoresSalones,
    mejoresAlumnosPorSalon,
    mejoresAlumnosPorGrupo,
  };
}

export function calcularFichaAlumno(
  alumnoId: string,
  data: Pick<DemoState, "salones" | "grupos" | "alumnos" | "puntuaciones">,
): AlumnoFicha | null {
  const alumno = data.alumnos.find((a) => a.id === alumnoId);
  if (!alumno) return null;

  const grupo = data.grupos.find((g) => g.id === alumno.grupo_id);
  if (!grupo) return null;

  const salon = data.salones.find((s) => s.id === grupo.salon_id);
  if (!salon) return null;

  const historial = data.puntuaciones
    .filter((p) => p.alumno_id === alumno.id)
    .sort((a, b) => parseTimestamp(b.fecha) - parseTimestamp(a.fecha));

  const validas = historial.filter((p) => !p.anulada);
  const participaciones = validas.length;
  const totalPuntos = validas.reduce((acc, p) => acc + p.puntos, 0);
  const promedio =
    participaciones === 0
      ? 0
      : Math.round((totalPuntos / participaciones) * 100) / 100;
  const ultimaParticipacion =
    validas.length > 0 ? validas[0].fecha : null;

  return {
    alumno,
    grupo,
    salon,
    totalPuntos,
    promedio,
    participaciones,
    ultimaParticipacion,
    historial,
  };
}
