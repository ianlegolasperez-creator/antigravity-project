"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertIcon, CheckIcon } from "@/components/icons";
import { useDemoSnapshot } from "@/components/useDemoSnapshot";
import {
  actualizarAlumnoAction,
  actualizarGrupoAction,
  actualizarSalonAction,
  crearAlumnoAction,
  crearGrupoAction,
  eliminarAlumnoAction,
  eliminarGrupoAction,
} from "@/lib/actions/admin-actions";
import { getDataSource, isDemoMode } from "@/lib/data-source";
import { normalizarTexto } from "@/lib/format";
import type { Alumno, DemoState, Grupo, Salon } from "@/lib/types";
import { alumnoSchema, grupoSchema, updateSalonSchema } from "@/lib/validators";

export function AlumnosCrudClient({ initialData }: { initialData: DemoState }) {
  const router = useRouter();
  const state = useDemoSnapshot(initialData);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);

  const salonesOrdenados = useMemo(
    () => [...state.salones].sort((a, b) => a.orden - b.orden),
    [state.salones],
  );

  const gruposOrdenados = useMemo(() => {
    const salonOrden = new Map(salonesOrdenados.map((s) => [s.id, s.orden]));
    return [...state.grupos].sort((a, b) => {
      const sa = salonOrden.get(a.salon_id) ?? 99;
      const sb = salonOrden.get(b.salon_id) ?? 99;
      if (sa !== sb) return sa - sb;
      return a.orden - b.orden;
    });
  }, [state.grupos, salonesOrdenados]);

  const salonesMap = useMemo(
    () => new Map(state.salones.map((s) => [s.id, s])),
    [state.salones],
  );
  const gruposMap = useMemo(
    () => new Map(state.grupos.map((g) => [g.id, g])),
    [state.grupos],
  );

  // --- Estado Salones ---
  const [editSalonId, setEditSalonId] = useState<string | null>(null);
  const [salonNombre, setSalonNombre] = useState("");
  const [salonOrden, setSalonOrden] = useState("1");

  // --- Estado Grupos ---
  const [filtroGrupoSalonId, setFiltroGrupoSalonId] = useState<string>("todos");
  const [nuevoGrupoSalonId, setNuevoGrupoSalonId] = useState<string>(
    salonesOrdenados[0]?.id ?? "",
  );
  const [nuevoGrupoNombre, setNuevoGrupoNombre] = useState("");
  const [nuevoGrupoOrden, setNuevoGrupoOrden] = useState("5");

  const [editGrupoId, setEditGrupoId] = useState<string | null>(null);
  const [editGrupoSalonId, setEditGrupoSalonId] = useState("");
  const [editGrupoNombre, setEditGrupoNombre] = useState("");
  const [editGrupoOrden, setEditGrupoOrden] = useState("1");
  const [confirmDeleteGrupoId, setConfirmDeleteGrupoId] = useState<
    string | null
  >(null);

  // --- Estado Alumnos ---
  const [filtroAlumnoSalonId, setFiltroAlumnoSalonId] =
    useState<string>("todos");
  const [filtroAlumnoGrupoId, setFiltroAlumnoGrupoId] =
    useState<string>("todos");
  const [filtroAlumnoQuery, setFiltroAlumnoQuery] = useState("");

  const [nuevoAlumnoNombre, setNuevoAlumnoNombre] = useState("");
  const [nuevoAlumnoGrupoId, setNuevoAlumnoGrupoId] = useState<string>(
    gruposOrdenados[0]?.id ?? "",
  );
  const [nuevoAlumnoCodigo, setNuevoAlumnoCodigo] = useState("");
  const [nuevoAlumnoActivo, setNuevoAlumnoActivo] = useState(true);

  const [editAlumnoId, setEditAlumnoId] = useState<string | null>(null);
  const [editAlumnoNombre, setEditAlumnoNombre] = useState("");
  const [editAlumnoGrupoId, setEditAlumnoGrupoId] = useState("");
  const [editAlumnoCodigo, setEditAlumnoCodigo] = useState("");
  const [editAlumnoActivo, setEditAlumnoActivo] = useState(true);
  const [confirmDeleteAlumnoId, setConfirmDeleteAlumnoId] = useState<
    string | null
  >(null);

  function limpiarAvisos() {
    setErrorMsg(null);
    setFeedback(null);
  }

  // --- Acciones de Salones ---
  async function handleToggleNotasPublicas(salon: Salon) {
    limpiarAvisos();
    const nuevoValor = !salon.notas_publicas;
    const payload = {
      nombre: salon.nombre,
      orden: salon.orden,
      notas_publicas: nuevoValor,
    };

    setOcupadoId(salon.id);
    try {
      if (isDemoMode()) {
        await getDataSource().updateSalon(salon.id, payload);
      } else {
        const res = await actualizarSalonAction(salon.id, payload);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setFeedback(
        `${salon.nombre}: tablero público ${nuevoValor ? "activado" : "desactivado"}.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo actualizar el salón.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  async function handleGuardarSalon(salon: Salon) {
    limpiarAvisos();
    const parsed = updateSalonSchema.safeParse({
      nombre: salonNombre,
      orden: salonOrden,
      notas_publicas: salon.notas_publicas,
    });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Datos del salón inválidos.",
      );
      return;
    }

    setOcupadoId(salon.id);
    try {
      if (isDemoMode()) {
        await getDataSource().updateSalon(salon.id, parsed.data);
      } else {
        const res = await actualizarSalonAction(salon.id, parsed.data);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setEditSalonId(null);
      setFeedback(`Salón «${parsed.data.nombre}» actualizado.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo guardar el salón.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  // --- Acciones de Grupos ---
  const activeNuevoGrupoSalonId = salonesOrdenados.some(
    (s) => s.id === nuevoGrupoSalonId,
  )
    ? nuevoGrupoSalonId
    : (salonesOrdenados[0]?.id ?? "");

  async function handleCrearGrupo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    limpiarAvisos();

    const parsed = grupoSchema.safeParse({
      salon_id: activeNuevoGrupoSalonId,
      nombre: nuevoGrupoNombre,
      orden: nuevoGrupoOrden,
    });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Datos del grupo inválidos.",
      );
      return;
    }

    setOcupadoId("crear-grupo");
    try {
      if (isDemoMode()) {
        await getDataSource().createGrupo(parsed.data);
      } else {
        const res = await crearGrupoAction(parsed.data);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setNuevoGrupoNombre("");
      setFeedback(`Grupo «${parsed.data.nombre}» creado correctamente.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo crear el grupo.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  async function handleGuardarGrupo(id: string) {
    limpiarAvisos();
    const parsed = grupoSchema.safeParse({
      salon_id: editGrupoSalonId,
      nombre: editGrupoNombre,
      orden: editGrupoOrden,
    });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Datos del grupo inválidos.",
      );
      return;
    }

    setOcupadoId(id);
    try {
      if (isDemoMode()) {
        await getDataSource().updateGrupo(id, parsed.data);
      } else {
        const res = await actualizarGrupoAction(id, parsed.data);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setEditGrupoId(null);
      setFeedback(`Grupo «${parsed.data.nombre}» actualizado.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo actualizar el grupo.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  async function handleEliminarGrupo(grupo: Grupo) {
    limpiarAvisos();
    setOcupadoId(grupo.id);
    try {
      if (isDemoMode()) {
        await getDataSource().deleteGrupo(grupo.id);
      } else {
        const res = await eliminarGrupoAction(grupo.id);
        if (!res.ok) {
          setErrorMsg(res.error);
          setConfirmDeleteGrupoId(null);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setConfirmDeleteGrupoId(null);
      setFeedback(`Grupo «${grupo.nombre}» eliminado.`);
    } catch (err) {
      setConfirmDeleteGrupoId(null);
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo eliminar el grupo.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  // --- Acciones de Alumnos ---
  const activeNuevoAlumnoGrupoId = gruposOrdenados.some(
    (g) => g.id === nuevoAlumnoGrupoId,
  )
    ? nuevoAlumnoGrupoId
    : (gruposOrdenados[0]?.id ?? "");

  async function handleCrearAlumno(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    limpiarAvisos();

    const parsed = alumnoSchema.safeParse({
      nombre: nuevoAlumnoNombre,
      grupo_id: activeNuevoAlumnoGrupoId,
      codigo: nuevoAlumnoCodigo,
      activo: nuevoAlumnoActivo,
    });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Datos del alumno inválidos.",
      );
      return;
    }

    setOcupadoId("crear-alumno");
    try {
      if (isDemoMode()) {
        await getDataSource().createAlumno(parsed.data);
      } else {
        const res = await crearAlumnoAction(parsed.data);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setNuevoAlumnoNombre("");
      setNuevoAlumnoCodigo("");
      setNuevoAlumnoActivo(true);
      setFeedback(`Alumno «${parsed.data.nombre}» registrado correctamente.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo registrar el alumno.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  async function handleGuardarAlumno(id: string) {
    limpiarAvisos();
    const parsed = alumnoSchema.safeParse({
      nombre: editAlumnoNombre,
      grupo_id: editAlumnoGrupoId,
      codigo: editAlumnoCodigo,
      activo: editAlumnoActivo,
    });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Datos del alumno inválidos.",
      );
      return;
    }

    setOcupadoId(id);
    try {
      if (isDemoMode()) {
        await getDataSource().updateAlumno(id, parsed.data);
      } else {
        const res = await actualizarAlumnoAction(id, parsed.data);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setEditAlumnoId(null);
      setFeedback(`Alumno «${parsed.data.nombre}» actualizado.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo actualizar el alumno.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  async function handleToggleAlumnoActivo(alumno: Alumno) {
    limpiarAvisos();
    const payload = {
      nombre: alumno.nombre,
      grupo_id: alumno.grupo_id,
      codigo: alumno.codigo,
      activo: !alumno.activo,
    };

    setOcupadoId(alumno.id);
    try {
      if (isDemoMode()) {
        await getDataSource().updateAlumno(alumno.id, payload);
      } else {
        const res = await actualizarAlumnoAction(alumno.id, payload);
        if (!res.ok) {
          setErrorMsg(res.error);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setFeedback(
        `${alumno.nombre}: estado cambiado a ${payload.activo ? "activo" : "inactivo"}.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "No se pudo cambiar el estado del alumno.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  async function handleEliminarAlumno(alumno: Alumno) {
    limpiarAvisos();
    setOcupadoId(alumno.id);
    try {
      if (isDemoMode()) {
        await getDataSource().deleteAlumno(alumno.id);
      } else {
        const res = await eliminarAlumnoAction(alumno.id);
        if (!res.ok) {
          setErrorMsg(res.error);
          setConfirmDeleteAlumnoId(null);
          setOcupadoId(null);
          return;
        }
        router.refresh();
      }
      setConfirmDeleteAlumnoId(null);
      setFeedback(`Alumno «${alumno.nombre}» eliminado.`);
    } catch (err) {
      setConfirmDeleteAlumnoId(null);
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo eliminar el alumno.",
      );
    } finally {
      setOcupadoId(null);
    }
  }

  const gruposFiltrados = useMemo(
    () =>
      filtroGrupoSalonId === "todos"
        ? gruposOrdenados
        : gruposOrdenados.filter((g) => g.salon_id === filtroGrupoSalonId),
    [gruposOrdenados, filtroGrupoSalonId],
  );

  const opcionesGrupoParaFiltroAlumnos = useMemo(
    () =>
      filtroAlumnoSalonId === "todos"
        ? gruposOrdenados
        : gruposOrdenados.filter((g) => g.salon_id === filtroAlumnoSalonId),
    [gruposOrdenados, filtroAlumnoSalonId],
  );

  const alumnosFiltrados = useMemo(() => {
    const needle = normalizarTexto(filtroAlumnoQuery);
    return [...state.alumnos]
      .filter((a) => {
        const grupo = gruposMap.get(a.grupo_id);
        if (
          filtroAlumnoSalonId !== "todos" &&
          grupo?.salon_id !== filtroAlumnoSalonId
        ) {
          return false;
        }
        if (
          filtroAlumnoGrupoId !== "todos" &&
          a.grupo_id !== filtroAlumnoGrupoId
        ) {
          return false;
        }
        if (needle) {
          const nombre = normalizarTexto(a.nombre);
          const codigo = normalizarTexto(a.codigo ?? "");
          if (!nombre.includes(needle) && !codigo.includes(needle)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) =>
        a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
      );
  }, [
    state.alumnos,
    gruposMap,
    filtroAlumnoSalonId,
    filtroAlumnoGrupoId,
    filtroAlumnoQuery,
  ]);

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-fg">
          Salones, grupos y alumnos
        </h1>
        <p className="text-sm text-fg-muted">
          Configura la visibilidad pública de notas por salón, organiza los
          grupos y administra el listado de alumnos.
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

      {errorMsg ? (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-2 rounded-md bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {/* PANEL 1: SALONES */}
      <section
        aria-labelledby="panel-salones-heading"
        className="space-y-4 rounded-lg border border-border bg-surface p-5 sm:p-6"
      >
        <div className="space-y-1">
          <h2
            id="panel-salones-heading"
            className="text-lg font-semibold text-fg"
          >
            Salones e interruptor de notas públicas
          </h2>
          <p className="text-xs text-fg-muted">
            Si desactivas «Notas públicas» en un salón, su tablero grupal se
            oculta y cada alumno solo podrá consultar su propia ficha en{" "}
            <Link href="/alumnos" className="text-primary hover:underline">
              Mi nota
            </Link>
            .
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {salonesOrdenados.map((salon) => {
            const editando = editSalonId === salon.id;
            const ocupado = ocupadoId === salon.id;
            const totalGrupos = state.grupos.filter(
              (g) => g.salon_id === salon.id,
            ).length;

            return (
              <div
                key={salon.id}
                className="space-y-3 rounded-md border border-border bg-surface-muted/50 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-fg">{salon.nombre}</h3>
                    <p className="text-xs text-fg-muted">
                      Orden {salon.orden} · {totalGrupos} grupos ·{" "}
                      <Link
                        href={`/salones/${salon.id}`}
                        className="text-primary hover:underline"
                      >
                        Ver tablero
                      </Link>
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={salon.notas_publicas}
                    aria-label={`Notas públicas de ${salon.nombre}`}
                    disabled={ocupado}
                    onClick={() => handleToggleNotasPublicas(salon)}
                    className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      salon.notas_publicas
                        ? "border-success/40 bg-success/15 text-success"
                        : "border-border bg-surface text-fg-muted"
                    }`}
                  >
                    <span>
                      {salon.notas_publicas
                        ? "Notas públicas: Sí"
                        : "Notas públicas: No"}
                    </span>
                  </button>
                </div>

                {!editando ? (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        limpiarAvisos();
                        setEditSalonId(salon.id);
                        setSalonNombre(salon.nombre);
                        setSalonOrden(String(salon.orden));
                      }}
                      className="min-h-9 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-muted"
                    >
                      Editar nombre u orden
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 border-t border-border pt-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="space-y-1 sm:col-span-2">
                        <label
                          htmlFor={`salon-nombre-${salon.id}`}
                          className="block text-xs font-medium text-fg"
                        >
                          Nombre del salón
                        </label>
                        <input
                          id={`salon-nombre-${salon.id}`}
                          type="text"
                          value={salonNombre}
                          onChange={(e) => setSalonNombre(e.target.value)}
                          className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`salon-orden-${salon.id}`}
                          className="block text-xs font-medium text-fg"
                        >
                          Orden
                        </label>
                        <input
                          id={`salon-orden-${salon.id}`}
                          type="number"
                          min={1}
                          value={salonOrden}
                          onChange={(e) => setSalonOrden(e.target.value)}
                          className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditSalonId(null)}
                        className="min-h-9 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg-muted hover:bg-surface-muted"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => handleGuardarSalon(salon)}
                        className="min-h-9 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                      >
                        Guardar salón
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* PANEL 2: GRUPOS */}
      <section
        aria-labelledby="panel-grupos-heading"
        className="space-y-5 rounded-lg border border-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="panel-grupos-heading"
              className="text-lg font-semibold text-fg"
            >
              Grupos ({gruposFiltrados.length})
            </h2>
            <p className="text-xs text-fg-muted">
              Crea, renombra o reordena grupos. Un grupo con alumnos asignados
              no puede eliminarse hasta reasignarlos.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="filtro-grupos-salon"
              className="text-xs font-medium text-fg-muted"
            >
              Salón:
            </label>
            <select
              id="filtro-grupos-salon"
              value={filtroGrupoSalonId}
              onChange={(e) => setFiltroGrupoSalonId(e.target.value)}
              className="min-h-10 rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            >
              <option value="todos">Todos los salones</option>
              {salonesOrdenados.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <form
          onSubmit={handleCrearGrupo}
          className="grid gap-3 rounded-md border border-border bg-surface-muted/60 p-4 sm:grid-cols-4"
          noValidate
        >
          <div className="space-y-1">
            <label
              htmlFor="nuevo-grupo-salon"
              className="block text-xs font-medium text-fg"
            >
              Salón del nuevo grupo
            </label>
            <select
              id="nuevo-grupo-salon"
              value={activeNuevoGrupoSalonId}
              onChange={(e) => setNuevoGrupoSalonId(e.target.value)}
              className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            >
              {salonesOrdenados.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="nuevo-grupo-nombre"
              className="block text-xs font-medium text-fg"
            >
              Nombre del grupo
            </label>
            <input
              id="nuevo-grupo-nombre"
              type="text"
              required
              value={nuevoGrupoNombre}
              onChange={(e) => setNuevoGrupoNombre(e.target.value)}
              placeholder="Ej. Grupo Épsilon"
              className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="nuevo-grupo-orden"
              className="block text-xs font-medium text-fg"
            >
              Orden
            </label>
            <input
              id="nuevo-grupo-orden"
              type="number"
              min={1}
              value={nuevoGrupoOrden}
              onChange={(e) => setNuevoGrupoOrden(e.target.value)}
              className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={ocupadoId === "crear-grupo"}
              className="min-h-10 w-full rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
            >
              Crear grupo
            </button>
          </div>
        </form>

        <ul className="divide-y divide-border">
          {gruposFiltrados.map((grupo) => {
            const salon = salonesMap.get(grupo.salon_id);
            const totalAlumnos = state.alumnos.filter(
              (a) => a.grupo_id === grupo.id,
            ).length;
            const editando = editGrupoId === grupo.id;
            const confirmando = confirmDeleteGrupoId === grupo.id;
            const ocupado = ocupadoId === grupo.id;

            return (
              <li key={grupo.id} className="space-y-3 py-3 first:pt-1 last:pb-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="font-semibold text-fg">{grupo.nombre}</span>
                    <span className="ml-2 text-xs text-fg-muted">
                      {salon?.nombre ?? grupo.salon_id} · Orden {grupo.orden} ·{" "}
                      {totalAlumnos}{" "}
                      {totalAlumnos === 1 ? "alumno" : "alumnos"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        limpiarAvisos();
                        if (editando) {
                          setEditGrupoId(null);
                        } else {
                          setEditGrupoId(grupo.id);
                          setEditGrupoSalonId(grupo.salon_id);
                          setEditGrupoNombre(grupo.nombre);
                          setEditGrupoOrden(String(grupo.orden));
                        }
                      }}
                      className="min-h-9 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-muted"
                    >
                      {editando ? "Cerrar" : "Editar"}
                    </button>

                    {!confirmando ? (
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => {
                          limpiarAvisos();
                          setConfirmDeleteGrupoId(grupo.id);
                        }}
                        className="min-h-9 rounded-md border border-danger/30 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-60"
                      >
                        Eliminar
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => handleEliminarGrupo(grupo)}
                          className="min-h-9 rounded-md bg-danger px-3 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteGrupoId(null)}
                          className="min-h-9 rounded-md border border-border px-2.5 py-1.5 text-xs text-fg-muted hover:bg-surface-muted"
                        >
                          No
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {editando ? (
                  <div className="grid gap-3 rounded-md border border-border bg-surface-muted p-3 sm:grid-cols-4">
                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-grupo-salon-${grupo.id}`}
                        className="block text-xs font-medium text-fg"
                      >
                        Salón
                      </label>
                      <select
                        id={`edit-grupo-salon-${grupo.id}`}
                        value={editGrupoSalonId}
                        onChange={(e) => setEditGrupoSalonId(e.target.value)}
                        className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                      >
                        {salonesOrdenados.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-grupo-nombre-${grupo.id}`}
                        className="block text-xs font-medium text-fg"
                      >
                        Nombre
                      </label>
                      <input
                        id={`edit-grupo-nombre-${grupo.id}`}
                        type="text"
                        value={editGrupoNombre}
                        onChange={(e) => setEditGrupoNombre(e.target.value)}
                        className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-grupo-orden-${grupo.id}`}
                        className="block text-xs font-medium text-fg"
                      >
                        Orden
                      </label>
                      <input
                        id={`edit-grupo-orden-${grupo.id}`}
                        type="number"
                        min={1}
                        value={editGrupoOrden}
                        onChange={(e) => setEditGrupoOrden(e.target.value)}
                        className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                      />
                    </div>

                    <div className="flex items-end justify-end gap-2">
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => handleGuardarGrupo(grupo.id)}
                        className="min-h-10 w-full rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      {/* PANEL 3: ALUMNOS */}
      <section
        aria-labelledby="panel-alumnos-heading"
        className="space-y-5 rounded-lg border border-border bg-surface p-5 sm:p-6"
      >
        <div>
          <h2
            id="panel-alumnos-heading"
            className="text-lg font-semibold text-fg"
          >
            Alumnos ({alumnosFiltrados.length})
          </h2>
          <p className="text-xs text-fg-muted">
            Registra nuevos alumnos, asígnalos a un grupo, edita su código corto
            o activa/desactiva su participación en rankings.
          </p>
        </div>

        <form
          onSubmit={handleCrearAlumno}
          className="space-y-3 rounded-md border border-border bg-surface-muted/60 p-4"
          noValidate
        >
          <h3 className="text-sm font-semibold text-fg">
            Registrar nuevo alumno
          </h3>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1 sm:col-span-2">
              <label
                htmlFor="nuevo-alumno-nombre"
                className="block text-xs font-medium text-fg"
              >
                Nombre completo
              </label>
              <input
                id="nuevo-alumno-nombre"
                type="text"
                required
                value={nuevoAlumnoNombre}
                onChange={(e) => setNuevoAlumnoNombre(e.target.value)}
                placeholder="Ej. Camila Fernández"
                className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="nuevo-alumno-grupo"
                className="block text-xs font-medium text-fg"
              >
                Grupo asignado
              </label>
              <select
                id="nuevo-alumno-grupo"
                value={activeNuevoAlumnoGrupoId}
                onChange={(e) => setNuevoAlumnoGrupoId(e.target.value)}
                className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
              >
                {gruposOrdenados.map((g) => {
                  const salon = salonesMap.get(g.salon_id);
                  return (
                    <option key={g.id} value={g.id}>
                      {salon ? `${salon.nombre} — ` : ""}
                      {g.nombre}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="nuevo-alumno-codigo"
                className="block text-xs font-medium text-fg"
              >
                Código corto (opcional)
              </label>
              <input
                id="nuevo-alumno-codigo"
                type="text"
                maxLength={20}
                value={nuevoAlumnoCodigo}
                onChange={(e) => setNuevoAlumnoCodigo(e.target.value)}
                placeholder="Ej. 1A-17"
                className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label
              htmlFor="nuevo-alumno-activo"
              className="inline-flex items-center gap-2 text-sm text-fg"
            >
              <input
                id="nuevo-alumno-activo"
                type="checkbox"
                checked={nuevoAlumnoActivo}
                onChange={(e) => setNuevoAlumnoActivo(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              <span>Alumno activo en rankings</span>
            </label>

            <button
              type="submit"
              disabled={
                ocupadoId === "crear-alumno" || gruposOrdenados.length === 0
              }
              className="min-h-10 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
            >
              Crear alumno
            </button>
          </div>
        </form>

        {/* Filtros de alumnos */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor="filtro-alumno-salon"
              className="block text-xs font-medium text-fg-muted"
            >
              Filtrar por salón
            </label>
            <select
              id="filtro-alumno-salon"
              value={filtroAlumnoSalonId}
              onChange={(e) => {
                setFiltroAlumnoSalonId(e.target.value);
                setFiltroAlumnoGrupoId("todos");
              }}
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
              htmlFor="filtro-alumno-grupo"
              className="block text-xs font-medium text-fg-muted"
            >
              Filtrar por grupo
            </label>
            <select
              id="filtro-alumno-grupo"
              value={filtroAlumnoGrupoId}
              onChange={(e) => setFiltroAlumnoGrupoId(e.target.value)}
              className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            >
              <option value="todos">Todos los grupos</option>
              {opcionesGrupoParaFiltroAlumnos.map((g) => {
                const salon = salonesMap.get(g.salon_id);
                return (
                  <option key={g.id} value={g.id}>
                    {salon ? `${salon.nombre} — ` : ""}
                    {g.nombre}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="filtro-alumno-busqueda"
              className="block text-xs font-medium text-fg-muted"
            >
              Buscar por nombre o código
            </label>
            <input
              id="filtro-alumno-busqueda"
              type="search"
              value={filtroAlumnoQuery}
              onChange={(e) => setFiltroAlumnoQuery(e.target.value)}
              placeholder="Ej. Mateo o 1A-01…"
              className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
            />
          </div>
        </div>

        {alumnosFiltrados.length === 0 ? (
          <p className="rounded-md bg-surface-muted p-6 text-center text-sm text-fg-muted">
            No se encontraron alumnos con los filtros seleccionados.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {alumnosFiltrados.map((alumno) => {
              const grupo = gruposMap.get(alumno.grupo_id);
              const salon = grupo ? salonesMap.get(grupo.salon_id) : undefined;
              const editando = editAlumnoId === alumno.id;
              const confirmando = confirmDeleteAlumnoId === alumno.id;
              const ocupado = ocupadoId === alumno.id;

              return (
                <li
                  key={alumno.id}
                  className="space-y-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-fg">
                          {alumno.nombre}
                        </span>
                        {alumno.codigo ? (
                          <span className="rounded bg-surface-muted px-2 py-0.5 font-mono text-xs text-fg-muted">
                            {alumno.codigo}
                          </span>
                        ) : null}
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            alumno.activo
                              ? "bg-success/15 text-success"
                              : "bg-surface-muted text-fg-muted"
                          }`}
                        >
                          {alumno.activo ? "Activo" : "Inactivo"}
                        </span>
                      </div>
                      <p className="text-xs text-fg-muted">
                        {salon?.nombre ?? "Sin salón"} ·{" "}
                        {grupo?.nombre ?? "Sin grupo"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => handleToggleAlumnoActivo(alumno)}
                        className="min-h-9 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-muted disabled:opacity-60"
                      >
                        {alumno.activo ? "Desactivar" : "Activar"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          limpiarAvisos();
                          if (editando) {
                            setEditAlumnoId(null);
                          } else {
                            setEditAlumnoId(alumno.id);
                            setEditAlumnoNombre(alumno.nombre);
                            setEditAlumnoGrupoId(alumno.grupo_id);
                            setEditAlumnoCodigo(alumno.codigo ?? "");
                            setEditAlumnoActivo(alumno.activo);
                          }
                        }}
                        className="min-h-9 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-muted"
                      >
                        {editando ? "Cerrar" : "Editar"}
                      </button>

                      {!confirmando ? (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => {
                            limpiarAvisos();
                            setConfirmDeleteAlumnoId(alumno.id);
                          }}
                          className="min-h-9 rounded-md border border-danger/30 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-60"
                        >
                          Eliminar
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => handleEliminarAlumno(alumno)}
                            className="min-h-9 rounded-md bg-danger px-3 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAlumnoId(null)}
                            className="min-h-9 rounded-md border border-border px-2.5 py-1.5 text-xs text-fg-muted hover:bg-surface-muted"
                          >
                            No
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {editando ? (
                    <div className="space-y-3 rounded-md border border-border bg-surface-muted p-3">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="space-y-1">
                          <label
                            htmlFor={`edit-alumno-nombre-${alumno.id}`}
                            className="block text-xs font-medium text-fg"
                          >
                            Nombre
                          </label>
                          <input
                            id={`edit-alumno-nombre-${alumno.id}`}
                            type="text"
                            value={editAlumnoNombre}
                            onChange={(e) =>
                              setEditAlumnoNombre(e.target.value)
                            }
                            className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`edit-alumno-grupo-${alumno.id}`}
                            className="block text-xs font-medium text-fg"
                          >
                            Grupo
                          </label>
                          <select
                            id={`edit-alumno-grupo-${alumno.id}`}
                            value={editAlumnoGrupoId}
                            onChange={(e) =>
                              setEditAlumnoGrupoId(e.target.value)
                            }
                            className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                          >
                            {gruposOrdenados.map((g) => {
                              const s = salonesMap.get(g.salon_id);
                              return (
                                <option key={g.id} value={g.id}>
                                  {s ? `${s.nombre} — ` : ""}
                                  {g.nombre}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`edit-alumno-codigo-${alumno.id}`}
                            className="block text-xs font-medium text-fg"
                          >
                            Código
                          </label>
                          <input
                            id={`edit-alumno-codigo-${alumno.id}`}
                            type="text"
                            maxLength={20}
                            value={editAlumnoCodigo}
                            onChange={(e) =>
                              setEditAlumnoCodigo(e.target.value)
                            }
                            className="min-h-10 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`edit-alumno-activo-${alumno.id}`}
                          className="inline-flex items-center gap-2 text-xs font-medium text-fg"
                        >
                          <input
                            id={`edit-alumno-activo-${alumno.id}`}
                            type="checkbox"
                            checked={editAlumnoActivo}
                            onChange={(e) =>
                              setEditAlumnoActivo(e.target.checked)
                            }
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                          <span>Activo en rankings</span>
                        </label>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setEditAlumnoId(null)}
                            className="min-h-9 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg-muted hover:bg-surface-muted"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => handleGuardarAlumno(alumno.id)}
                            className="min-h-9 rounded-md bg-primary px-4 py-1.5 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-60"
                          >
                            Guardar cambios
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
