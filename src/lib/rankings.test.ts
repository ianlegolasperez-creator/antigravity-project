import { describe, expect, it } from "vitest";
import { createSeedState } from "@/data/seed";
import {
  calcularFichaAlumno,
  calcularRankings,
  filtrarPuntuacionesPorFecha,
} from "@/lib/rankings";
import type { Alumno, Grupo, Puntuacion, Salon } from "@/lib/types";

const NOW = new Date("2026-10-15T12:00:00.000Z");

function daysAgo(days: number): string {
  return new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

function buildFixture(alumnosList: Alumno[], puntuaciones: Puntuacion[]) {
  const salones: Salon[] = [
    { id: "s1", nombre: "Salón A", orden: 1, notas_publicas: true },
    { id: "s2", nombre: "Salón B", orden: 2, notas_publicas: true },
  ];
  const grupos: Grupo[] = [
    { id: "g1", salon_id: "s1", nombre: "Grupo 1", orden: 1 },
    { id: "g2", salon_id: "s1", nombre: "Grupo 2", orden: 2 },
    { id: "g3", salon_id: "s2", nombre: "Grupo 3", orden: 1 },
  ];
  return { salones, grupos, alumnos: alumnosList, puntuaciones };
}

describe("calcularRankings y funciones asociadas", () => {
  it("1. prioriza suma acumulada por encima de un promedio mayor", () => {
    const alumnos: Alumno[] = [
      { id: "a1", nombre: "Ana", grupo_id: "g1", codigo: null, activo: true },
      { id: "a2", nombre: "Beto", grupo_id: "g1", codigo: null, activo: true },
    ];
    const puntuaciones: Puntuacion[] = [
      // Ana: 3 participaciones de 2 pts = 6 pts (promedio 2)
      {
        id: "p1",
        alumno_id: "a1",
        puntos: 2,
        comentario: null,
        fecha: daysAgo(1),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p2",
        alumno_id: "a1",
        puntos: 2,
        comentario: null,
        fecha: daysAgo(2),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p3",
        alumno_id: "a1",
        puntos: 2,
        comentario: null,
        fecha: daysAgo(3),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      // Beto: 1 participación de 5 pts = 5 pts (promedio 5)
      {
        id: "p4",
        alumno_id: "a2",
        puntos: 5,
        comentario: null,
        fecha: daysAgo(1),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
    ];

    const res = calcularRankings({
      ...buildFixture(alumnos, puntuaciones),
      now: NOW,
    });

    expect(res.mejoresAlumnosGeneral.map((e) => e.alumno.id)).toEqual([
      "a1",
      "a2",
    ]);
    expect(res.mejoresAlumnosGeneral[0].totalPuntos).toBe(6);
    expect(res.mejoresAlumnosGeneral[1].totalPuntos).toBe(5);
  });

  it("2. ignora puntuaciones con anulada=true en suma y participaciones", () => {
    const alumnos: Alumno[] = [
      { id: "a1", nombre: "Ana", grupo_id: "g1", codigo: null, activo: true },
      { id: "a2", nombre: "Beto", grupo_id: "g1", codigo: null, activo: true },
    ];
    const puntuaciones: Puntuacion[] = [
      {
        id: "p1",
        alumno_id: "a1",
        puntos: 5,
        comentario: null,
        fecha: daysAgo(1),
        autor: "Profesor",
        anulada: true,
        motivo_anulacion: "Error de registro",
      },
      {
        id: "p2",
        alumno_id: "a1",
        puntos: 2,
        comentario: null,
        fecha: daysAgo(2),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p3",
        alumno_id: "a2",
        puntos: 4,
        comentario: null,
        fecha: daysAgo(1),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
    ];

    const res = calcularRankings({
      ...buildFixture(alumnos, puntuaciones),
      now: NOW,
    });

    expect(res.mejoresAlumnosGeneral[0].alumno.id).toBe("a2");
    const ana = res.mejoresAlumnosGeneral.find((e) => e.alumno.id === "a1");
    expect(ana?.totalPuntos).toBe(2);
    expect(ana?.participaciones).toBe(1);
  });

  it("3. desempata por mayor número de participaciones ante igual suma", () => {
    const alumnos: Alumno[] = [
      { id: "a1", nombre: "Ana", grupo_id: "g1", codigo: null, activo: true },
      { id: "a2", nombre: "Beto", grupo_id: "g1", codigo: null, activo: true },
    ];
    const puntuaciones: Puntuacion[] = [
      // Ana: 6 pts en 2 participaciones
      {
        id: "p1",
        alumno_id: "a1",
        puntos: 3,
        comentario: null,
        fecha: daysAgo(20),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p2",
        alumno_id: "a1",
        puntos: 3,
        comentario: null,
        fecha: daysAgo(25),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      // Beto: 6 pts en 3 participaciones
      {
        id: "p3",
        alumno_id: "a2",
        puntos: 2,
        comentario: null,
        fecha: daysAgo(20),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p4",
        alumno_id: "a2",
        puntos: 2,
        comentario: null,
        fecha: daysAgo(25),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p5",
        alumno_id: "a2",
        puntos: 2,
        comentario: null,
        fecha: daysAgo(30),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
    ];

    const res = calcularRankings({
      ...buildFixture(alumnos, puntuaciones),
      now: NOW,
    });

    expect(res.mejoresAlumnosGeneral.map((e) => e.alumno.id)).toEqual([
      "a2",
      "a1",
    ]);
  });

  it("4. desempata por más participaciones recientes (últimos 14 días) ante igual suma y participaciones", () => {
    const alumnos: Alumno[] = [
      { id: "a1", nombre: "Ana", grupo_id: "g1", codigo: null, activo: true },
      { id: "a2", nombre: "Beto", grupo_id: "g1", codigo: null, activo: true },
    ];
    const puntuaciones: Puntuacion[] = [
      // Ana: 6 pts, 2 participaciones, 0 recientes (20d y 30d)
      {
        id: "p1",
        alumno_id: "a1",
        puntos: 3,
        comentario: null,
        fecha: daysAgo(20),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p2",
        alumno_id: "a1",
        puntos: 3,
        comentario: null,
        fecha: daysAgo(30),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      // Beto: 6 pts, 2 participaciones, 1 reciente (5d y 30d)
      {
        id: "p3",
        alumno_id: "a2",
        puntos: 3,
        comentario: null,
        fecha: daysAgo(5),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p4",
        alumno_id: "a2",
        puntos: 3,
        comentario: null,
        fecha: daysAgo(30),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
    ];

    const res = calcularRankings({
      ...buildFixture(alumnos, puntuaciones),
      now: NOW,
    });

    expect(res.mejoresAlumnosGeneral.map((e) => e.alumno.id)).toEqual([
      "a2",
      "a1",
    ]);
  });

  it("5. desempata alfabéticamente en español cuando hay empate total", () => {
    const alumnos: Alumno[] = [
      { id: "a1", nombre: "Zoe", grupo_id: "g1", codigo: null, activo: true },
      { id: "a2", nombre: "Ángel", grupo_id: "g1", codigo: null, activo: true },
      { id: "a3", nombre: "Carlos", grupo_id: "g1", codigo: null, activo: true },
    ];
    const fechaComun = daysAgo(5);
    const puntuaciones: Puntuacion[] = [
      {
        id: "p1",
        alumno_id: "a1",
        puntos: 4,
        comentario: null,
        fecha: fechaComun,
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p2",
        alumno_id: "a2",
        puntos: 4,
        comentario: null,
        fecha: fechaComun,
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p3",
        alumno_id: "a3",
        puntos: 4,
        comentario: null,
        fecha: fechaComun,
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
    ];

    const res = calcularRankings({
      ...buildFixture(alumnos, puntuaciones),
      now: NOW,
    });

    expect(res.mejoresAlumnosGeneral.map((e) => e.alumno.nombre)).toEqual([
      "Ángel",
      "Carlos",
      "Zoe",
    ]);
  });

  it("6. agrega correctamente mejoresGrupos, mejoresSalones, mejoresAlumnosPorSalon y mejoresAlumnosPorGrupo", () => {
    const alumnos: Alumno[] = [
      { id: "a1", nombre: "Ana", grupo_id: "g1", codigo: null, activo: true },
      { id: "a2", nombre: "Beto", grupo_id: "g2", codigo: null, activo: true },
      { id: "a3", nombre: "Carla", grupo_id: "g3", codigo: null, activo: true },
      { id: "a4", nombre: "Inactivo", grupo_id: "g3", codigo: null, activo: false },
    ];
    const puntuaciones: Puntuacion[] = [
      {
        id: "p1",
        alumno_id: "a1",
        puntos: 5,
        comentario: null,
        fecha: daysAgo(2),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p2",
        alumno_id: "a2",
        puntos: 3,
        comentario: null,
        fecha: daysAgo(2),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p3",
        alumno_id: "a3",
        puntos: 4,
        comentario: null,
        fecha: daysAgo(2),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      // Puntos de alumno inactivo no deben contar
      {
        id: "p4",
        alumno_id: "a4",
        puntos: 5,
        comentario: null,
        fecha: daysAgo(1),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
    ];

    const res = calcularRankings({
      ...buildFixture(alumnos, puntuaciones),
      now: NOW,
    });

    expect(res.mejoresGrupos.map((g) => [g.grupo.id, g.totalPuntos])).toEqual([
      ["g1", 5],
      ["g3", 4],
      ["g2", 3],
    ]);

    expect(res.mejoresSalones.map((s) => [s.salon.id, s.totalPuntos])).toEqual([
      ["s1", 8],
      ["s2", 4],
    ]);

    expect(res.mejoresAlumnosPorSalon["s1"].map((e) => e.alumno.id)).toEqual([
      "a1",
      "a2",
    ]);
    expect(res.mejoresAlumnosPorSalon["s2"].map((e) => e.alumno.id)).toEqual([
      "a3",
    ]);
    expect(res.mejoresAlumnosPorGrupo["g1"].map((e) => e.alumno.id)).toEqual([
      "a1",
    ]);
    expect(res.mejoresAlumnosPorGrupo["g3"].map((e) => e.alumno.id)).toEqual([
      "a3",
    ]);
  });

  it("7. aplica el tope limite=10 por defecto cuando hay más de 10 alumnos", () => {
    const alumnos: Alumno[] = Array.from({ length: 15 }, (_, i) => ({
      id: `a${i + 1}`,
      nombre: `Alumno ${String(i + 1).padStart(2, "0")}`,
      grupo_id: "g1",
      codigo: null,
      activo: true,
    }));
    const puntuaciones: Puntuacion[] = alumnos.map((a, i) => ({
      id: `p${i + 1}`,
      alumno_id: a.id,
      puntos: ((i % 5) + 1) as 1 | 2 | 3 | 4 | 5,
      comentario: null,
      fecha: daysAgo(1),
      autor: "Profesor",
      anulada: false,
      motivo_anulacion: null,
    }));

    const res = calcularRankings({
      ...buildFixture(alumnos, puntuaciones),
      now: NOW,
    });

    expect(res.mejoresAlumnosGeneral).toHaveLength(10);
    expect(res.mejoresAlumnosPorSalon["s1"]).toHaveLength(10);
    expect(res.mejoresAlumnosPorGrupo["g1"]).toHaveLength(10);
  });

  it("8. filtra correctamente por todo, mes (30d), trimestre (90d) y personalizado", () => {
    const puntuaciones: Puntuacion[] = [
      {
        id: "p-hoy",
        alumno_id: "a1",
        puntos: 5,
        comentario: null,
        fecha: "2026-10-14T12:00:00.000Z", // 1 día atrás
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p-45d",
        alumno_id: "a1",
        puntos: 4,
        comentario: null,
        fecha: "2026-08-31T12:00:00.000Z", // 45 días atrás
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p-110d",
        alumno_id: "a1",
        puntos: 3,
        comentario: null,
        fecha: "2026-06-27T12:00:00.000Z", // 110 días atrás
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p-anulada",
        alumno_id: "a1",
        puntos: 5,
        comentario: null,
        fecha: "2026-10-14T12:00:00.000Z",
        autor: "Profesor",
        anulada: true,
        motivo_anulacion: "Duplicada",
      },
    ];

    expect(
      filtrarPuntuacionesPorFecha(puntuaciones, { preset: "todo" }, NOW).map(
        (p) => p.id,
      ),
    ).toEqual(["p-hoy", "p-45d", "p-110d"]);

    expect(
      filtrarPuntuacionesPorFecha(puntuaciones, { preset: "mes" }, NOW).map(
        (p) => p.id,
      ),
    ).toEqual(["p-hoy"]);

    expect(
      filtrarPuntuacionesPorFecha(
        puntuaciones,
        { preset: "trimestre" },
        NOW,
      ).map((p) => p.id),
    ).toEqual(["p-hoy", "p-45d"]);

    expect(
      filtrarPuntuacionesPorFecha(
        puntuaciones,
        { preset: "personalizado", desde: "2026-08-01", hasta: "2026-09-30" },
        NOW,
      ).map((p) => p.id),
    ).toEqual(["p-45d"]);
  });

  it("9. calcularFichaAlumno calcula total, promedio exacto, participaciones sin anuladas y ordena historial", () => {
    const alumnos: Alumno[] = [
      { id: "a1", nombre: "Ana", grupo_id: "g1", codigo: "1A-01", activo: true },
    ];
    const puntuaciones: Puntuacion[] = [
      {
        id: "p1",
        alumno_id: "a1",
        puntos: 4,
        comentario: "Antigua",
        fecha: daysAgo(15),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p2",
        alumno_id: "a1",
        puntos: 5,
        comentario: "Reciente",
        fecha: daysAgo(1),
        autor: "Profesor",
        anulada: false,
        motivo_anulacion: null,
      },
      {
        id: "p3",
        alumno_id: "a1",
        puntos: 1,
        comentario: "Anulada",
        fecha: daysAgo(5),
        autor: "Profesor",
        anulada: true,
        motivo_anulacion: "Error de carga",
      },
    ];

    const ficha = calcularFichaAlumno("a1", buildFixture(alumnos, puntuaciones));
    expect(ficha).not.toBeNull();
    expect(ficha?.totalPuntos).toBe(9);
    expect(ficha?.participaciones).toBe(2);
    expect(ficha?.promedio).toBe(4.5);
    expect(ficha?.ultimaParticipacion).toBe(daysAgo(1));
    expect(ficha?.historial.map((h) => h.id)).toEqual(["p2", "p3", "p1"]);
  });

  it("10. createSeedState() es determinista y genera 4 salones, 16 grupos, 60 alumnos y catálogo por categoría", () => {
    const seedA = createSeedState();
    const seedB = createSeedState();

    expect(seedA).toEqual(seedB);
    expect(seedA.salones).toHaveLength(4);
    expect(seedA.grupos).toHaveLength(16);
    expect(seedA.alumnos).toHaveLength(60);
    expect(seedA.puntuaciones.some((p) => p.anulada)).toBe(true);

    const categorias = new Set(seedA.productos.map((p) => p.categoria));
    expect(categorias.has("ia")).toBe(true);
    expect(categorias.has("streaming")).toBe(true);
    expect(categorias.has("recargas")).toBe(true);
    expect(seedA.productos.length).toBeGreaterThanOrEqual(12);
    expect(seedA.pedidos).toHaveLength(4);
  });
});
