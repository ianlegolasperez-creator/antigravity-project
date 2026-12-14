import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getDataSource,
  getDataSourceMode,
  isDemoMode,
  isFileMode,
} from "@/lib/data-source";
import { demoDataSource } from "@/lib/demo/demo-data-source";
import { createFileDataSource, fileDataSource } from "@/lib/file-data-source";

const ORIGINAL_ENV = { ...process.env };

describe("fileDataSource (data/aula.json) y selector data-source", () => {
  let tempDir: string;
  let tempFile: string;

  beforeEach(async () => {
    process.env = { ...ORIGINAL_ENV };
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "aula-json-test-"));
    tempFile = path.join(tempDir, "aula.json");
  });

  afterEach(async () => {
    process.env = { ...ORIGINAL_ENV };
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("inicializa data/aula.json automáticamente con el seed si no existe", async () => {
    const ds = createFileDataSource(tempFile);
    const snapshot = await ds.getSnapshot();

    expect(snapshot.salones).toHaveLength(4);
    expect(snapshot.grupos).toHaveLength(16);
    expect(snapshot.alumnos).toHaveLength(60);
    expect(snapshot.productos.length).toBeGreaterThanOrEqual(12);

    const rawOnDisk = await fs.readFile(tempFile, "utf8");
    const parsedOnDisk = JSON.parse(rawOnDisk);
    expect(parsedOnDisk.salones).toHaveLength(4);
  });

  it("ejecuta operaciones CRUD completas y respeta reglas de integridad", async () => {
    const ds = createFileDataSource(tempFile);

    // Salones
    const salonActualizado = await ds.updateSalon("salon-1", {
      nombre: "Salón 1° A Renovado",
      orden: 1,
      notas_publicas: false,
    });
    expect(salonActualizado.nombre).toBe("Salón 1° A Renovado");
    expect(salonActualizado.notas_publicas).toBe(false);

    // Grupos e integridad al borrar con alumnos
    await expect(ds.deleteGrupo("grupo-1-1")).rejects.toThrow(
      /alumnos asignados/i,
    );
    const nuevoGrupo = await ds.createGrupo({
      salon_id: "salon-1",
      nombre: "Grupo Épsilon",
      orden: 5,
    });
    const grupoEditado = await ds.updateGrupo(nuevoGrupo.id, {
      salon_id: "salon-1",
      nombre: "Grupo Épsilon Plus",
      orden: 5,
    });
    expect(grupoEditado.nombre).toBe("Grupo Épsilon Plus");

    // Alumnos y puntuaciones
    const alumno = await ds.createAlumno({
      nombre: "Luciana Prueba",
      grupo_id: nuevoGrupo.id,
      codigo: "1A-99",
    });
    const punt = await ds.createPuntuacion({
      alumno_id: alumno.id,
      puntos: 5,
      comentario: "Gran aporte",
    });
    const puntEditada = await ds.updatePuntuacion(punt.id, {
      puntos: 4,
      comentario: "Ajuste de nota",
    });
    expect(puntEditada.puntos).toBe(4);

    const anulada = await ds.anularPuntuacion(punt.id, "Duplicada por error");
    expect(anulada.anulada).toBe(true);

    const reactivada = await ds.reactivarPuntuacion(punt.id);
    expect(reactivada.anulada).toBe(false);

    await ds.deleteAlumno(alumno.id);
    expect(await ds.getAlumnoById(alumno.id)).toBeNull();
    expect(
      await ds.listPuntuaciones({ alumnoId: alumno.id, incluirAnuladas: true }),
    ).toHaveLength(0);

    // Ahora el grupo quedó sin alumnos y puede borrarse
    await ds.deleteGrupo(nuevoGrupo.id);
    const gruposSalon1 = await ds.listGrupos("salon-1");
    expect(gruposSalon1.some((g) => g.id === nuevoGrupo.id)).toBe(false);

    // Productos y pedidos
    const prod = await ds.createProducto({
      nombre: "Curso IA Escolar",
      categoria: "ia",
      precio: 12.5,
      descripcion: "Acceso mensual",
    });
    const pedido = await ds.createPedido({
      producto_id: prod.id,
      cantidad: 2,
      alias_alumno: "luciana_99",
      nota: "Turno mañana",
    });

    // No permite borrar producto con pedidos asociados
    await expect(ds.deleteProducto(prod.id)).rejects.toThrow(
      /pedidos asociados/i,
    );

    const pedidoPreparando = await ds.updatePedidoEstado(
      pedido.id,
      "en_preparacion",
    );
    expect(pedidoPreparando.estado).toBe("en_preparacion");

    await ds.deletePedido(pedido.id);
    await ds.deleteProducto(prod.id);

    // Perfil del profesor
    const perfil = await ds.updatePerfilProfesor({
      nombre: "Prof. Carlos",
      bio: "Docente apasionado por la tecnología educativa y el pensamiento crítico.",
      pasiones: ["Educación", "IA"],
      hobbies: ["Ciclismo"],
      juegos: ["Portal 2"],
    });
    expect(perfil.nombre).toBe("Prof. Carlos");
  });

  it("serializa escrituras concurrentes con bloqueo sin corromper ni perder registros", async () => {
    const ds = createFileDataSource(tempFile);
    await ds.getSnapshot();

    const totalConcurrentes = 20;
    await Promise.all(
      Array.from({ length: totalConcurrentes }, (_, idx) =>
        ds.createPuntuacion({
          alumno_id: "alumno-1",
          puntos: ((idx % 5) + 1) as 1 | 2 | 3 | 4 | 5,
          comentario: `Concurrente #${idx + 1}`,
        }),
      ),
    );

    const raw = await fs.readFile(tempFile, "utf8");
    const parsed = JSON.parse(raw);
    const creadas = parsed.puntuaciones.filter((p: { comentario?: string }) =>
      p.comentario?.startsWith("Concurrente #"),
    );

    expect(creadas).toHaveLength(totalConcurrentes);
  });

  it("protege contra sobrescritura silenciosa cuando el JSON está corrupto", async () => {
    await fs.writeFile(tempFile, "{ json-invalido :::", "utf8");
    const ds = createFileDataSource(tempFile);

    await expect(ds.getSnapshot()).rejects.toThrow(/JSON inválido/i);
  });

  it("selecciona correctamente entre modo 'demo' y modo 'archivo'", async () => {
    process.env.NEXT_PUBLIC_DEMO = "1";
    delete process.env.NEXT_PUBLIC_DATA_MODE;
    expect(getDataSourceMode()).toBe("demo");
    expect(isDemoMode()).toBe(true);
    expect(isFileMode()).toBe(false);
    expect(getDataSource()).toBe(demoDataSource);

    delete process.env.NEXT_PUBLIC_DEMO;
    process.env.NEXT_PUBLIC_DATA_MODE = "archivo";
    process.env.AULA_DATA_FILE = tempFile;
    expect(getDataSourceMode()).toBe("archivo");
    expect(isDemoMode()).toBe(false);
    expect(isFileMode()).toBe(true);
    expect(getDataSource()).toBe(fileDataSource);

    const snapshot = await getDataSource().getSnapshot();
    expect(snapshot.salones).toHaveLength(4);
  });
});
