import type {
  Alumno,
  DemoState,
  Grupo,
  Pedido,
  PerfilProfesor,
  Producto,
  PuntosValor,
  Puntuacion,
  Salon,
} from "@/lib/types";

export const SEED_VERSION = 1;

/**
 * Fecha de referencia fija para garantizar que createSeedState()
 * sea 100% determinista en cada ejecución sin depender de Date.now().
 */
export const DEFAULT_SEED_REFERENCE_DATE = new Date("2026-10-15T12:00:00.000Z");

const NOMBRES_GRUPOS = [
  "Grupo Alfa",
  "Grupo Beta",
  "Grupo Gamma",
  "Grupo Delta",
] as const;

const NOMBRES_ALUMNOS: readonly string[] = [
  // Salón 1° A (16 alumnos: 4 por grupo)
  "Sofía Mendoza Ríos",
  "Mateo Vargas Quispe",
  "Valentina Torres León",
  "Sebastián Paredes Cruz",
  "Camila Rojas Herrera",
  "Diego Castillo Flores",
  "Lucía Morales Díaz",
  "Alejandro Navarro Silva",
  "Isabella Chávez Ortiz",
  "Santiago Reyes Medina",
  "Martina Guzmán Vega",
  "Nicolás Salazar Romero",
  "Valeria Aguilar Castro",
  "Joaquín Delgado Peña",
  "Paula Domínguez Ramos",
  "Emiliano Soto Cabrera",
  // Salón 1° B (16 alumnos: 4 por grupo)
  "Mariana León Córdoba",
  "Lucas Benítez Ibarra",
  "Antonella Campos Vera",
  "Tomás Ortega Fuentes",
  "Gabriela Núñez Paredes",
  "Daniel Serrano Molina",
  "Renata Espinosa Ponce",
  "Matías Cabrera Luna",
  "Ximena Peña Acosta",
  "Samuel Flores Guerrero",
  "Victoria Romero Méndez",
  "Benjamín Cortés Carrillo",
  "Fernanda Herrera Lozano",
  "Thiago Medina Bravo",
  "Elena Silva Pacheco",
  "Bruno Castro Miranda",
  // Salón 2° A (16 alumnos: 4 por grupo)
  "Abril Ortiz Navarro",
  "Gael Vega Morales",
  "Julieta Cruz Delgado",
  "Liam Ríos Mendoza",
  "Regina Flores Rojas",
  "Iker Díaz Torres",
  "Sara Guzmán Salazar",
  "Dylan Reyes Aguilar",
  "Catalina Molina Soto",
  "Hugo Ponce Benítez",
  "Mía Acosta Espinosa",
  "Leo Guerrero Núñez",
  "Zoe Méndez Ortega",
  "Noa Carrillo Campos",
  "Alma Lozano Serrano",
  "Ian Bravo Cabrera",
  // Salón 2° B (12 alumnos: 3 por grupo)
  "Aitana Miranda Cortés",
  "Elías Pacheco Herrera",
  "Olivia Navarro Medina",
  "Axel Morales Silva",
  "Clara Delgado Castro",
  "Simón Mendoza Ortiz",
  "Nora Rojas Vega",
  "Óscar Torres Cruz",
  "Irene Salazar Ríos",
  "Marco Aguilar Flores",
  "Lola Soto Díaz",
  "Raúl Benítez Guzmán",
];

const COMENTARIOS_CLASE: readonly string[] = [
  "Participación destacada en pizarra",
  "Excelente trabajo en equipo durante la práctica",
  "Resolvió el ejercicio reto antes del tiempo",
  "Aporte claro y ordenado en el debate",
  "Ayudó a sus compañeros a depurar la solución",
  "Entrega puntual de la actividad semanal",
  "Buena pregunta que enriqueció la clase",
  "Explicación precisa frente al salón",
  "Completó todos los ejercicios de repaso",
  "Iniciativa sobresaliente en el laboratorio",
];

const MOTIVOS_ANULACION: readonly string[] = [
  "Registro duplicado por error de clic",
  "Asignado al alumno equivocado durante el pase de lista",
  "Corrección tras revisión de la actividad",
  "Puntuación de prueba ingresada fuera de sesión",
  "Actividad reprogramada para la siguiente semana",
  "Error de lectura en el código del alumno",
];

function isoDaysBefore(baseMs: number, days: number, hourOffset: number): string {
  const ms = baseMs - days * 24 * 60 * 60 * 1000 - hourOffset * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

export function createSeedState(
  referenceDate: Date = DEFAULT_SEED_REFERENCE_DATE,
): DemoState {
  const baseMs = referenceDate.getTime();

  const salones: Salon[] = [
    { id: "salon-1", nombre: "Salón 1° A", orden: 1, notas_publicas: true },
    { id: "salon-2", nombre: "Salón 1° B", orden: 2, notas_publicas: true },
    { id: "salon-3", nombre: "Salón 2° A", orden: 3, notas_publicas: true },
    { id: "salon-4", nombre: "Salón 2° B", orden: 4, notas_publicas: true },
  ];

  const salonPrefijos = ["1A", "1B", "2A", "2B"] as const;

  const grupos: Grupo[] = [];
  for (let sIdx = 0; sIdx < salones.length; sIdx++) {
    const salon = salones[sIdx];
    for (let gIdx = 0; gIdx < NOMBRES_GRUPOS.length; gIdx++) {
      grupos.push({
        id: `grupo-${sIdx + 1}-${gIdx + 1}`,
        salon_id: salon.id,
        nombre: NOMBRES_GRUPOS[gIdx],
        orden: gIdx + 1,
      });
    }
  }

  const alumnos: Alumno[] = [];
  let nombreCursor = 0;
  for (let gIdx = 0; gIdx < grupos.length; gIdx++) {
    const grupo = grupos[gIdx];
    const salonIdx = Math.floor(gIdx / 4);
    const prefijo = salonPrefijos[salonIdx];
    const cantidadEnGrupo = salonIdx < 3 ? 4 : 3;

    for (let i = 0; i < cantidadEnGrupo; i++) {
      const numeroAlumno = nombreCursor + 1;
      const codigoNumero = String(
        (gIdx % 4) * 4 + i + 1,
      ).padStart(2, "0");
      alumnos.push({
        id: `alumno-${numeroAlumno}`,
        nombre: NOMBRES_ALUMNOS[nombreCursor],
        grupo_id: grupo.id,
        codigo: `${prefijo}-${codigoNumero}`,
        activo: true,
      });
      nombreCursor++;
    }
  }

  const puntuaciones: Puntuacion[] = [];
  let scoreCounter = 1;

  const pushScore = (
    alumnoId: string,
    puntos: PuntosValor,
    daysAgo: number,
    hourOffset: number,
    comentarioIdx: number,
    anulada = false,
    motivoAnulacion: string | null = null,
  ) => {
    puntuaciones.push({
      id: `punt-${scoreCounter++}`,
      alumno_id: alumnoId,
      puntos,
      comentario: COMENTARIOS_CLASE[comentarioIdx % COMENTARIOS_CLASE.length],
      fecha: isoDaysBefore(baseMs, daysAgo, hourOffset),
      autor: "Profesor",
      anulada,
      motivo_anulacion: motivoAnulacion,
    });
  };

  // Casos intencionados para evidenciar suma acumulada y desempates en alumnos 1..4
  // alumno-1: 15 pts en 5 participaciones (1 reciente)
  pushScore("alumno-1", 3, 5, 1, 0);
  pushScore("alumno-1", 3, 18, 2, 1);
  pushScore("alumno-1", 3, 35, 3, 2);
  pushScore("alumno-1", 3, 50, 1, 3);
  pushScore("alumno-1", 3, 70, 2, 4);

  // alumno-2: 15 pts en 3 participaciones (empate de puntos con alumno-1, menos participaciones)
  pushScore("alumno-2", 5, 3, 1, 5);
  pushScore("alumno-2", 5, 22, 2, 6);
  pushScore("alumno-2", 5, 48, 3, 7);

  // alumno-3: 15 pts en 5 participaciones, 2 recientes (gana desempate por recientes frente a alumno-1)
  pushScore("alumno-3", 4, 2, 1, 8);
  pushScore("alumno-3", 4, 9, 2, 9);
  pushScore("alumno-3", 3, 28, 3, 0);
  pushScore("alumno-3", 2, 45, 1, 1);
  pushScore("alumno-3", 2, 66, 2, 2);

  // alumno-4: 15 pts en 5 participaciones, 1 reciente pero más antigua que alumno-1
  pushScore("alumno-4", 3, 10, 4, 3);
  pushScore("alumno-4", 3, 25, 1, 4);
  pushScore("alumno-4", 3, 40, 2, 5);
  pushScore("alumno-4", 3, 60, 3, 6);
  pushScore("alumno-4", 3, 85, 1, 7);

  // Distribución determinista para los alumnos 5..60 (3 participaciones por alumno = 168 registros)
  for (let idx = 4; idx < alumnos.length; idx++) {
    const alumno = alumnos[idx];
    const baseSeed = idx * 7 + 3;
    const p1 = (((baseSeed % 5) + 1) as PuntosValor);
    const p2 = ((((baseSeed + 2) % 5) + 1) as PuntosValor);
    const p3 = ((((baseSeed + 4) % 5) + 1) as PuntosValor);

    const d1 = (idx * 3) % 13; // siempre reciente (0..12 días)
    const d2 = 16 + ((idx * 5) % 45); // entre 16 y 60 días
    const d3 = 62 + ((idx * 7) % 58); // entre 62 y 119 días

    pushScore(alumno.id, p1, d1, idx % 5, idx);
    pushScore(alumno.id, p2, d2, (idx + 2) % 5, idx + 3);
    pushScore(alumno.id, p3, d3, (idx + 4) % 5, idx + 6);
  }

  // 6 registros anulados realistas (no deben sumar puntos ni contar participaciones)
  const anuladasIndices = [5, 12, 21, 30, 41, 52];
  for (let i = 0; i < anuladasIndices.length; i++) {
    const alumno = alumnos[anuladasIndices[i]];
    pushScore(
      alumno.id,
      (((i % 5) + 1) as PuntosValor),
      4 + i * 7,
      1,
      i,
      true,
      MOTIVOS_ANULACION[i],
    );
  }

  const productos: Producto[] = [
    {
      id: "prod-1",
      nombre: "ChatGPT Plus (1 mes)",
      categoria: "ia",
      descripcion: "Acceso individual mensual con modelos avanzados y análisis de archivos.",
      precio: 20,
      activo: true,
      orden: 1,
      imagen_url: null,
    },
    {
      id: "prod-2",
      nombre: "Claude Pro (1 mes)",
      categoria: "ia",
      descripcion: "Suscripción mensual ideal para redacción, código y análisis extenso.",
      precio: 20,
      activo: true,
      orden: 2,
      imagen_url: null,
    },
    {
      id: "prod-3",
      nombre: "Gemini Advanced (1 mes)",
      categoria: "ia",
      descripcion: "Plan mensual con contexto amplio e integración con herramientas Google.",
      precio: 19,
      activo: true,
      orden: 3,
      imagen_url: null,
    },
    {
      id: "prod-4",
      nombre: "Perplexity Pro (1 mes)",
      categoria: "ia",
      descripcion: "Buscador conversacional con fuentes verificadas para trabajos de clase.",
      precio: 18,
      activo: true,
      orden: 4,
      imagen_url: null,
    },
    {
      id: "prod-5",
      nombre: "Netflix Estándar (1 mes)",
      categoria: "streaming",
      descripcion: "Perfil mensual en Full HD para series, documentales y películas.",
      precio: 12,
      activo: true,
      orden: 5,
      imagen_url: null,
    },
    {
      id: "prod-6",
      nombre: "Disney+ Premium (1 mes)",
      categoria: "streaming",
      descripcion: "Catálogo completo de Disney, Pixar, Marvel, Star Wars y deportes.",
      precio: 11,
      activo: true,
      orden: 6,
      imagen_url: null,
    },
    {
      id: "prod-7",
      nombre: "Spotify Individual (1 mes)",
      categoria: "streaming",
      descripcion: "Música y pódcasts sin anuncios con descargas offline.",
      precio: 6,
      activo: true,
      orden: 7,
      imagen_url: null,
    },
    {
      id: "prod-8",
      nombre: "YouTube Premium (1 mes)",
      categoria: "streaming",
      descripcion: "Videos sin anuncios, reproducción en segundo plano y YouTube Music.",
      precio: 8,
      activo: true,
      orden: 8,
      imagen_url: null,
    },
    {
      id: "prod-9",
      nombre: "Free Fire — 520 Diamantes",
      categoria: "recargas",
      descripcion: "Recarga directa por ID de jugador. Indica tu ID en la nota del pedido.",
      precio: 5,
      activo: true,
      orden: 9,
      imagen_url: null,
    },
    {
      id: "prod-10",
      nombre: "Free Fire — 1060 Diamantes",
      categoria: "recargas",
      descripcion: "Paquete de 1060 diamantes directo a tu cuenta por ID de jugador.",
      precio: 10,
      activo: true,
      orden: 10,
      imagen_url: null,
    },
    {
      id: "prod-11",
      nombre: "PUBG Mobile — 660 UC",
      categoria: "recargas",
      descripcion: "Recarga oficial de 660 Unknown Cash usando tu ID de personaje.",
      precio: 10,
      activo: true,
      orden: 11,
      imagen_url: null,
    },
    {
      id: "prod-12",
      nombre: "Roblox — 800 Robux",
      categoria: "recargas",
      descripcion: "Código o recarga de 800 Robux para experiencias y avatar.",
      precio: 10,
      activo: true,
      orden: 12,
      imagen_url: null,
    },
  ];

  const pedidos: Pedido[] = [
    {
      id: "pedido-1",
      producto_id: "prod-1",
      cantidad: 1,
      alias_alumno: "Sofía Mendoza",
      nota: "Para repasar ejercicios de programación",
      estado: "pendiente",
      creado_en: isoDaysBefore(baseMs, 1, 2),
      actualizado_en: isoDaysBefore(baseMs, 1, 2),
    },
    {
      id: "pedido-2",
      producto_id: "prod-9",
      cantidad: 1,
      alias_alumno: "Mateo Vargas",
      nota: "ID jugador: 284910374",
      estado: "en_preparacion",
      creado_en: isoDaysBefore(baseMs, 3, 4),
      actualizado_en: isoDaysBefore(baseMs, 2, 1),
    },
    {
      id: "pedido-3",
      producto_id: "prod-7",
      cantidad: 1,
      alias_alumno: "Camila Rojas",
      nota: "Renovación mensual",
      estado: "entregado",
      creado_en: isoDaysBefore(baseMs, 8, 3),
      actualizado_en: isoDaysBefore(baseMs, 7, 2),
    },
    {
      id: "pedido-4",
      producto_id: "prod-5",
      cantidad: 1,
      alias_alumno: "Diego Castillo",
      nota: "Cambio de plan solicitado por el alumno",
      estado: "cancelado",
      creado_en: isoDaysBefore(baseMs, 12, 5),
      actualizado_en: isoDaysBefore(baseMs, 11, 1),
    },
  ];

  const perfilProfesor: PerfilProfesor = {
    id: "profesor-1",
    nombre: "Prof. Andrés Rivera",
    bio: "Docente apasionado por la tecnología, las matemáticas aplicadas y el aprendizaje basado en retos. Creo en un aula participativa donde cada intervención suma, los errores son parte del proceso y siempre hay espacio para compartir intereses fuera de la pizarra.",
    pasiones: [
      "Enseñanza práctica",
      "Inteligencia artificial aplicada",
      "Desarrollo web",
      "Resolución de problemas",
    ],
    hobbies: [
      "Lectura de ciencia ficción",
      "Armar teclados mecánicos",
      "Fotografía urbana",
      "Ciclismo de fin de semana",
    ],
    juegos: [
      "The Legend of Zelda: Tears of the Kingdom",
      "Hades",
      "Ajedrez rápido",
      "Rocket League",
    ],
    foto_url: null,
    extra: {
      galeria: [],
    },
  };

  return {
    version: SEED_VERSION,
    salones,
    grupos,
    alumnos,
    puntuaciones,
    productos,
    pedidos,
    perfilProfesor,
  };
}
