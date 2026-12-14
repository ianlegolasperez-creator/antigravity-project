"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ScoreSelector } from "@/components/admin/ScoreSelector";
import { AlertIcon, CheckIcon, StarIcon } from "@/components/icons";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import {
  anularPuntuacionAction,
  borrarPuntuacionAction,
  crearPuntuacionAction,
  editarPuntuacionAction,
  reactivarPuntuacionAction,
} from "@/lib/actions/admin-actions";
import { getDataSource, isDemoMode } from "@/lib/data-source";
import { formatFechaHora, normalizarTexto } from "@/lib/format";
import type { DemoState, PuntosValor, Puntuacion } from "@/lib/types";
import {
  anularPuntuacionSchema,
  createPuntuacionSchema,
  updatePuntuacionSchema,
} from "@/lib/validators";

export function CalificarClient({ initialData }: { initialData: DemoState }) {
  const router = useRouter();
  const state = useDemoSnapshot(initialData);

  const salonesOrdenados = useMemo(
    () => [...state.salones].sort((a, b) => a.orden - b.orden),
    [state.salones],
  );

  // Estado del formulario guiado Salón -> Grupo -> Alumno -> Puntos
  const [selectedSalonId, setSelectedSalonId] = useState<string>(
    salonesOrdenados[0]?.id ?? "",
  );
  const [selectedGrupoId, setSelectedGrupoId] = useState<string>("");
  const [selectedAlumnoId, setSelectedAlumnoId] = useState<string>("");
  const [puntos, setPuntos] = useState<PuntosValor>(5);
  const [comentario, setComentario] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filtros del historial inferior
  const [filtroSalonId, setFiltroSalonId] = useState<string>("todos");
  const [filtroBusqueda, setFiltroBusqueda] = useState<string>("");
  const [filtroEstado, setFiltroEstado] = useState<
    "todas" | "validas" | "anuladas"
  >("todas");
  const [limiteHistorial, setLimiteHistorial] = useState(25);

  // Acciones por fila en el historial
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editPuntos, setEditPuntos] = useState<PuntosValor>(3);
  const [editComentario, setEditComentario] = useState("");

  const [anulandoId, setAnulandoId] = useState<string | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState("");

  const [confirmandoBorrarId, setConfirmandoBorrarId] = useState<string | null>(
    null,
  );
  const [rowError, setRowError] = useState<string | null>(null);
  const [procesandoId, setProcesandoId] = useState<string | null>(null);

  // Derivación consistente sin efectos secundarios
  const activeSalonId = salonesOrdenados.some((s) => s.id === selectedSalonId)
    ? selectedSalonId
    : (salonesOrdenados[0]?.id ?? "");

  const gruposDelSalon = useMemo(
    () =>
      state.grupos
        .filter((g) => g.salon_id === activeSalonId)
        .sort((a, b) => a.orden - b.orden),
    [state.grupos, activeSalonId],
  );

  const activeGrupoId = gruposDelSalon.some((g) => g.id === selectedGrupoId)
    ? selectedGrupoId
    : (gruposDelSalon[0]?.id ?? "");

  const alumnosDelGrupo = useMemo(
    () =>
      state.alumnos
        .filter((a) => a.grupo_id === activeGrupoId && a.activo)
        .sort((a, b) =>
          a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
        ),
    [state.alumnos, activeGrupoId],
  );

  const activeAlumnoId = alumnosDelGrupo.some((a) => a.id === selectedAlumnoId)
    ? selectedAlumnoId
    : (alumnosDelGrupo[0]?.id ?? "");

  const alumnoSeleccionado = useMemo(
    () => alumnosDelGrupo.find((a) => a.id === activeAlumnoId) ?? null,
    [alumnosDelGrupo, activeAlumnoId],
  );

  // Mapas de consulta rápida para el historial
  const gruposMap = useMemo(
    () => new Map(state.grupos.map((g) => [g.id, g])),
    [state.grupos],
  );
  const salonesMap = useMemo(
    () => new Map(state.salones.map((s) => [s.id, s])),
    [state.salones],
  );
  const alumnosMap = useMemo(
    () => new Map(state.alumnos.map((a) => [a.id, a])),
    [state.alumnos],
  );

  const resumenAlumnoSeleccionado = useMemo(() => {
    if (!alumnoSeleccionado) return null;
    const validas = state.puntuaciones.filter(
      (p) => p.alumno_id === alumnoSeleccionado.id && !p.anulada,
    );
    const total = validas.reduce((acc, p) => acc + p.puntos, 0);
    return {
      totalPuntos: total,
      participaciones: validas.length,
    };
  }, [alumnoSeleccionado, state.puntuaciones]);

  const historialFiltrado = useMemo(() => {
    const query = normalizarTexto(filtroBusqueda);
    return [...state.puntuaciones]
      .filter((p) => {
        if (filtroEstado === "validas" && p.anulada) return false;
        if (filtroEstado === "anuladas" && !p.anulada) return false;

        const alumno = alumnosMap.get(p.alumno_id);
        const grupo = alumno ? gruposMap.get(alumno.grupo_id) : undefined;

        if (filtroSalonId !== "todos" && grupo?.salon_id !== filtroSalonId) {
          return false;
        }

        if (query) {
          const nombreAlumno = normalizarTexto(alumno?.nombre ?? "");
          const codigoAlumno = normalizarTexto(alumno?.codigo ?? "");
          const textoComentario = normalizarTexto(p.comentario ?? "");
          if (
            !nombreAlumno.includes(query) &&
            !codigoAlumno.includes(query) &&
            !textoComentario.includes(query)
          ) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
  }, [
    state.puntuaciones,
    filtroEstado,
    filtroSalonId,
    filtroBusqueda,
    alumnosMap,
    gruposMap,
  ]);

  async function handleCrearPuntuacion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);

    const parsed = createPuntuacionSchema.safeParse({
      alumno_id: activeAlumnoId,
      puntos,
      comentario,
      autor: "Profesor",
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Revisa los datos de calificación.",
      );
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        alumno_id: parsed.data.alumno_id,
        puntos: parsed.data.puntos as PuntosValor,
        comentario: parsed.data.comentario,
        autor: parsed.data.autor,
      };

      if (isDemoMode()) {
        await getDataSource().createPuntuacion(payload);
      } else {
        const res = await crearPuntuacionAction(payload);
        if (!res.ok) {
          setFormError(res.error);
          setGuardando(false);
          return;
        }
        router.refresh();
      }

      const nombreAlumno = alumnoSeleccionado?.nombre ?? "el alumno";
      setComentario("");
      setFeedback(
        `Puntuación registrada: +${payload.puntos} ${payload.puntos === 1 ? "punto" : "puntos"} para ${nombreAlumno}.`,
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la puntuación.",
      );
    } finally {
      setGuardando(false);
    }
  }

  function abrirEdicion(p: Puntuacion) {
    setRowError(null);
    setAnulandoId(null);
    setConfirmandoBorrarId(null);
    setEditandoId(p.id);
    setEditPuntos(p.puntos);
    setEditComentario(p.comentario ?? "");
  }

  function abrirAnulacion(p: Puntuacion) {
    setRowError(null);
    setEditandoId(null);
    setConfirmandoBorrarId(null);
    setAnulandoId(p.id);
    setMotivoAnulacion("");
  }

  async function handleGuardarEdicion(id: string) {
    setRowError(null);
    setFeedback(null);

    const parsed = updatePuntuacionSchema.safeParse({
      puntos: editPuntos,
      comentario: editComentario,
    });
    if (!parsed.success) {
      setRowError(
        parsed.error.issues[0]?.message ?? "Datos de edición inválidos.",
      );
      return;
    }

    setProcesandoId(id);
    try {
      const payload = {
        puntos: parsed.data.puntos as PuntosValor,
        comentario: parsed.data.comentario,
      };

      if (isDemoMode()) {
        await getDataSource().updatePuntuacion(id, payload);
      } else {
        const res = await editarPuntuacionAction(id, payload);
        if (!res.ok) {
          setRowError(res.error);
          setProcesandoId(null);
          return;
        }
        router.refresh();
      }

      setEditandoId(null);
      setFeedback("Puntuación actualizada correctamente.");
    } catch (err) {
      setRowError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar la puntuación.",
      );
    } finally {
      setProcesandoId(null);
    }
  }

  async function handleConfirmarAnulacion(id: string) {
    setRowError(null);
    setFeedback(null);

    const parsed = anularPuntuacionSchema.safeParse({
      motivo_anulacion: motivoAnulacion,
    });
    if (!parsed.success) {
      setRowError(
        parsed.error.issues[0]?.message ??
          "Ingresa un motivo de anulación válido.",
      );
      return;
    }

    setProcesandoId(id);
    try {
      if (isDemoMode()) {
        await getDataSource().anularPuntuacion(
          id,
          parsed.data.motivo_anulacion,
        );
      } else {
        const res = await anularPuntuacionAction(
          id,
          parsed.data.motivo_anulacion,
        );
        if (!res.ok) {
          setRowError(res.error);
          setProcesandoId(null);
          return;
        }
        router.refresh();
      }

      setAnulandoId(null);
      setMotivoAnulacion("");
      setFeedback("Puntuación anulada. Ya no suma en rankings ni promedios.");
    } catch (err) {
      setRowError(
        err instanceof Error
          ? err.message
          : "No se pudo anular la puntuación.",
      );
    } finally {
      setProcesandoId(null);
    }
  }

  async function handleReactivar(id: string) {
    setRowError(null);
    setFeedback(null);
    setProcesandoId(id);
    try {
      if (isDemoMode()) {
        await getDataSource().reactivarPuntuacion(id);
      } else {
        const res = await reactivarPuntuacionAction(id);
        if (!res.ok) {
          setRowError(res.error);
          setProcesandoId(null);
          return;
        }
        router.refresh();
      }
      setFeedback("Puntuación reactivada correctamente.");
    } catch (err) {
      setRowError(
        err instanceof Error
          ? err.message
          : "No se pudo reactivar la puntuación.",
      );
    } finally {
      setProcesandoId(null);
    }
  }

  async function handleBorrar(id: string) {
    setRowError(null);
    setFeedback(null);
    setProcesandoId(id);
    try {
      if (isDemoMode()) {
        await getDataSource().deletePuntuacion(id);
      } else {
        const res = await borrarPuntuacionAction(id);
        if (!res.ok) {
          setRowError(res.error);
          setProcesandoId(null);
          return;
        }
        router.refresh();
      }
      setConfirmandoBorrarId(null);
      setFeedback("Puntuación eliminada permanentemente.");
    } catch (err) {
      setRowError(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar la puntuación.",
      );
    } finally {
      setProcesandoId(null);
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-fg">
          Calificar participaciones
        </h1>
        <p className="text-sm text-fg-muted">
          Selecciona salón, grupo y alumno para asignar de 1 a 5 puntos, o
          gestiona las puntuaciones existentes debajo.
        </p>
      </header>

      {feedback ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
        >
          <CheckIcon className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      <section
        aria-labelledby="nueva-calificacion-heading"
        className="rounded-lg border border-border bg-surface p-5 sm:p-6"
      >
        <h2
          id="nueva-calificacion-heading"
          className="mb-4 text-lg font-semibold text-fg"
        >
          Asignar nueva puntuación
        </h2>

        <form onSubmit={handleCrearPuntuacion} className="space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="calificar-salon"
                className="block text-sm font-medium text-fg"
              >
                1. Salón
              </label>
              <select
                id="calificar-salon"
                value={activeSalonId}
                onChange={(e) => {
                  setSelectedSalonId(e.target.value);
                  setSelectedGrupoId("");
                  setSelectedAlumnoId("");
                }}
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
              >
                {salonesOrdenados.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="calificar-grupo"
                className="block text-sm font-medium text-fg"
              >
                2. Grupo
              </label>
              <select
                id="calificar-grupo"
                value={activeGrupoId}
                onChange={(e) => {
                  setSelectedGrupoId(e.target.value);
                  setSelectedAlumnoId("");
                }}
                disabled={gruposDelSalon.length === 0}
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg disabled:opacity-60"
              >
                {gruposDelSalon.length === 0 ? (
                  <option value="">Sin grupos en este salón</option>
                ) : (
                  gruposDelSalon.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nombre}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="calificar-alumno"
                className="block text-sm font-medium text-fg"
              >
                3. Alumno
              </label>
              <select
                id="calificar-alumno"
                value={activeAlumnoId}
                onChange={(e) => setSelectedAlumnoId(e.target.value)}
                disabled={alumnosDelGrupo.length === 0}
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg disabled:opacity-60"
              >
                {alumnosDelGrupo.length === 0 ? (
                  <option value="">Sin alumnos activos en este grupo</option>
                ) : (
                  alumnosDelGrupo.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nombre}
                      {a.codigo ? ` (${a.codigo})` : ""}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {alumnosDelGrupo.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-fg-muted">
                Selección rápida en este grupo:
              </p>
              <div
                role="group"
                aria-label="Selección rápida de alumno"
                className="flex flex-wrap gap-2"
              >
                {alumnosDelGrupo.map((a) => {
                  const activo = a.id === activeAlumnoId;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      aria-pressed={activo}
                      onClick={() => setSelectedAlumnoId(a.id)}
                      className={`min-h-10 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                        activo
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-surface-muted text-fg hover:bg-border/50"
                      }`}
                    >
                      {a.nombre}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {alumnoSeleccionado && resumenAlumnoSeleccionado ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-muted px-4 py-3 text-sm">
              <div>
                <span className="font-semibold text-fg">
                  {alumnoSeleccionado.nombre}
                </span>
                {alumnoSeleccionado.codigo ? (
                  <span className="ml-2 font-mono text-xs text-fg-muted">
                    {alumnoSeleccionado.codigo}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-fg-muted">
                <span>
                  Acumulado:{" "}
                  <strong className="font-semibold text-fg">
                    {resumenAlumnoSeleccionado.totalPuntos} pts
                  </strong>
                </span>
                <span>
                  Participaciones:{" "}
                  <strong className="font-semibold text-fg">
                    {resumenAlumnoSeleccionado.participaciones}
                  </strong>
                </span>
                <Link
                  href={`/alumnos?id=${encodeURIComponent(alumnoSeleccionado.id)}`}
                  className="font-medium text-primary hover:underline"
                >
                  Ver ficha pública
                </Link>
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <span
              id="calificar-puntos-label"
              className="block text-sm font-medium text-fg"
            >
              4. Puntos por participación (1 a 5)
            </span>
            <ScoreSelector
              value={puntos}
              onChange={setPuntos}
              labelId="calificar-puntos-label"
              disabled={guardando || !activeAlumnoId}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="calificar-comentario"
              className="block text-sm font-medium text-fg"
            >
              5. Comentario (opcional)
            </label>
            <input
              id="calificar-comentario"
              type="text"
              maxLength={300}
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              placeholder="Ej. Resolvió el ejercicio en pizarra, aporte destacado en debate…"
              className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
            />
          </div>

          {formError ? (
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-2 rounded-md bg-danger/10 px-3 py-2.5 text-sm font-medium text-danger"
            >
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={guardando || !activeAlumnoId}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-fg transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <StarIcon className="h-4 w-4" />
              {guardando ? "Guardando…" : "Guardar puntos"}
            </button>
          </div>
        </form>
      </section>

      <section
        aria-labelledby="historial-puntuaciones-heading"
        className="space-y-4 rounded-lg border border-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="historial-puntuaciones-heading"
              className="text-lg font-semibold text-fg"
            >
              Historial reciente de puntuaciones
            </h2>
            <p className="text-xs text-fg-muted">
              {historialFiltrado.length}{" "}
              {historialFiltrado.length === 1
                ? "puntuación encontrada"
                : "puntuaciones encontradas"}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor="historial-filtro-salon"
              className="block text-xs font-medium text-fg-muted"
            >
              Filtrar por salón
            </label>
            <select
              id="historial-filtro-salon"
              value={filtroSalonId}
              onChange={(e) => setFiltroSalonId(e.target.value)}
              className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            >
              <option value="todos">Todos los salones</option>
              {salonesOrdenados.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="historial-filtro-alumno"
              className="block text-xs font-medium text-fg-muted"
            >
              Buscar alumno o comentario
            </label>
            <input
              id="historial-filtro-alumno"
              type="search"
              value={filtroBusqueda}
              onChange={(e) => setFiltroBusqueda(e.target.value)}
              placeholder="Nombre, código o texto…"
              className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="historial-filtro-estado"
              className="block text-xs font-medium text-fg-muted"
            >
              Estado de puntuación
            </label>
            <select
              id="historial-filtro-estado"
              value={filtroEstado}
              onChange={(e) =>
                setFiltroEstado(
                  e.target.value as "todas" | "validas" | "anuladas",
                )
              }
              className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            >
              <option value="todas">Todas (válidas y anuladas)</option>
              <option value="validas">Solo válidas</option>
              <option value="anuladas">Solo anuladas</option>
            </select>
          </div>
        </div>

        {rowError ? (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2 rounded-md bg-danger/10 px-3 py-2.5 text-sm font-medium text-danger"
          >
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{rowError}</span>
          </div>
        ) : null}

        {historialFiltrado.length === 0 ? (
          <p className="rounded-md bg-surface-muted p-6 text-center text-sm text-fg-muted">
            No hay puntuaciones que coincidan con los filtros seleccionados.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {historialFiltrado.slice(0, limiteHistorial).map((p) => {
              const alumno = alumnosMap.get(p.alumno_id);
              const grupo = alumno ? gruposMap.get(alumno.grupo_id) : undefined;
              const salon = grupo ? salonesMap.get(grupo.salon_id) : undefined;
              const enEdicion = editandoId === p.id;
              const enAnulacion = anulandoId === p.id;
              const enConfirmarBorrado = confirmandoBorrarId === p.id;
              const ocupado = procesandoId === p.id;

              return (
                <li key={p.id} className="space-y-3 py-4 first:pt-1 last:pb-1">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-bold ${
                            p.anulada
                              ? "bg-surface-muted text-fg-muted line-through"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          +{p.puntos} {p.puntos === 1 ? "pt" : "pts"}
                        </span>
                        <span className="font-semibold text-fg">
                          {alumno?.nombre ?? "Alumno eliminado"}
                        </span>
                        {salon && grupo ? (
                          <span className="text-xs text-fg-muted">
                            {salon.nombre} · {grupo.nombre}
                          </span>
                        ) : null}
                        {p.anulada ? (
                          <span className="rounded-full bg-danger/15 px-2.5 py-0.5 text-xs font-semibold text-danger">
                            Anulada
                          </span>
                        ) : null}
                      </div>

                      {p.comentario ? (
                        <p className="break-words text-sm text-fg">
                          {p.comentario}
                        </p>
                      ) : null}

                      {p.anulada && p.motivo_anulacion ? (
                        <p className="break-words text-xs font-medium text-danger">
                          Motivo de anulación: {p.motivo_anulacion}
                        </p>
                      ) : null}

                      <p className="text-xs text-fg-muted">
                        {formatFechaHora(p.fecha)} · Por {p.autor}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() =>
                          enEdicion ? setEditandoId(null) : abrirEdicion(p)
                        }
                        className="min-h-9 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-muted disabled:opacity-60"
                      >
                        {enEdicion ? "Cerrar edición" : "Editar"}
                      </button>

                      {!p.anulada ? (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() =>
                            enAnulacion
                              ? setAnulandoId(null)
                              : abrirAnulacion(p)
                          }
                          className="min-h-9 rounded-md border border-warning/40 bg-warning/10 px-3 py-1.5 text-xs font-semibold text-warning hover:opacity-90 disabled:opacity-60"
                        >
                          {enAnulacion ? "Cancelar" : "Anular"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => handleReactivar(p.id)}
                          className="min-h-9 rounded-md border border-success/40 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success hover:opacity-90 disabled:opacity-60"
                        >
                          Reactivar
                        </button>
                      )}

                      {!enConfirmarBorrado ? (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => {
                            setRowError(null);
                            setEditandoId(null);
                            setAnulandoId(null);
                            setConfirmandoBorrarId(p.id);
                          }}
                          className="min-h-9 rounded-md border border-danger/30 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-60"
                        >
                          Borrar
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => handleBorrar(p.id)}
                            className="min-h-9 rounded-md bg-danger px-3 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                          >
                            Confirmar borrado
                          </button>
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => setConfirmandoBorrarId(null)}
                            className="min-h-9 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-fg-muted hover:bg-surface-muted"
                          >
                            No
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {enEdicion ? (
                    <div className="space-y-3 rounded-md border border-border bg-surface-muted p-4">
                      <div className="space-y-1.5">
                        <span
                          id={`editar-puntos-label-${p.id}`}
                          className="block text-xs font-semibold text-fg"
                        >
                          Modificar puntos
                        </span>
                        <ScoreSelector
                          value={editPuntos}
                          onChange={setEditPuntos}
                          labelId={`editar-puntos-label-${p.id}`}
                          disabled={ocupado}
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`editar-comentario-${p.id}`}
                          className="block text-xs font-semibold text-fg"
                        >
                          Comentario
                        </label>
                        <input
                          id={`editar-comentario-${p.id}`}
                          type="text"
                          maxLength={300}
                          value={editComentario}
                          onChange={(e) => setEditComentario(e.target.value)}
                          className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditandoId(null)}
                          className="min-h-9 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg-muted hover:bg-surface-muted"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => handleGuardarEdicion(p.id)}
                          className="min-h-9 rounded-md bg-primary px-4 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                        >
                          {ocupado ? "Guardando…" : "Guardar cambios"}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {enAnulacion ? (
                    <div className="space-y-3 rounded-md border border-warning/40 bg-warning/5 p-4">
                      <div className="space-y-1">
                        <label
                          htmlFor={`motivo-anulacion-${p.id}`}
                          className="block text-xs font-semibold text-fg"
                        >
                          Motivo de anulación (obligatorio, visible en el
                          historial del alumno)
                        </label>
                        <input
                          id={`motivo-anulacion-${p.id}`}
                          type="text"
                          required
                          minLength={3}
                          maxLength={240}
                          value={motivoAnulacion}
                          onChange={(e) => setMotivoAnulacion(e.target.value)}
                          placeholder="Ej. Registro duplicado por error de clic…"
                          className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setAnulandoId(null)}
                          className="min-h-9 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg-muted hover:bg-surface-muted"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => handleConfirmarAnulacion(p.id)}
                          className="min-h-9 rounded-md bg-warning px-4 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                        >
                          {ocupado ? "Anulando…" : "Confirmar anulación"}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {historialFiltrado.length > limiteHistorial ? (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setLimiteHistorial((prev) => prev + 25)}
              className="min-h-10 rounded-md border border-border px-4 py-2 text-xs font-medium text-fg hover:bg-surface-muted"
            >
              Mostrar más puntuaciones (
              {historialFiltrado.length - limiteHistorial} restantes)
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
