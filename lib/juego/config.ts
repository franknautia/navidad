/**
 * «Atrapa la Navidad»: todo lo que se puede ajustar en el ensayo está aquí.
 * Las medidas son del escenario de 1600 × 900 de la pantalla grande.
 */
export type Tipo = "regalo" | "esfera" | "baston" | "estrella" | "carbon" | "petardo" | "carambano";

export const JUEGO = {
  ancho: 1600,
  alto: 900,

  /** Duración de la partida y tramo final con más objetos (segundos). */
  duracion: 60,
  tramoFinal: 10,
  /** Cuenta regresiva antes de empezar y espera en el resultado antes de volver a la sala. */
  cuenta: 3,
  esperaResultado: 30,
  /** Sin tocar el inicio durante este tiempo, pasa solo al collage. */
  inicioSinUso: 90,

  /** Un objeto nuevo cada tantos segundos: al inicio y en el tramo final. */
  cadaInicio: 0.7,
  cadaFinal: 0.4,
  /** Cuánto tarda un objeto en caer de arriba a abajo. */
  caidaMin: 2.5,
  caidaMax: 4,

  /** Segundos que tarda el duende en cruzar la pantalla con el botón presionado. */
  cruce: 2,
  /** Carámbano: tiempo congelado y protección posterior contra otro carámbano. */
  congelado: 2,
  proteccion: 1,

  /** Puntos y frecuencia (se reparte en proporción; no hace falta que sumen 100). */
  objetos: {
    regalo: { puntos: 10, frecuencia: 30 },
    esfera: { puntos: 5, frecuencia: 22 },
    baston: { puntos: 5, frecuencia: 18 },
    estrella: { puntos: 25, frecuencia: 5 },
    carbon: { puntos: -15, frecuencia: 13 },
    petardo: { puntos: -25, frecuencia: 6 },
    carambano: { puntos: 0, frecuencia: 6 },
  } satisfies Record<Tipo, { puntos: number; frecuencia: number }>,

  /** Duende: tamaño, distancia de sus pies al borde inferior y hasta dónde llega su centro. */
  duende: { ancho: 170, alto: 255, suelo: 64, minX: 95, maxX: 1505, inicio: [400, 1200] as const },
  /** Zona de manos y cabeza: mitad del ancho y altura (desde arriba de la pantalla).
   *  `disputa`: si la diferencia de distancia al objeto es menor a esto, se lo llevan por turnos. */
  atrapar: { medioAncho: 82, arriba: 612, abajo: 800, disputa: 20 },
  /** Tamaño de los objetos y márgenes donde aparecen. */
  objeto: { tam: 66, tamEstrella: 80, margen: 90 },
} as const;

export const TIPOS = Object.keys(JUEGO.objetos) as Tipo[];
export const ES_BUENO = (t: Tipo) => JUEGO.objetos[t].puntos > 0;

/** Jugador 1 rojo, Jugador 2 verde. */
export const COLORES = [
  { nombre: "rojo", traje: "#C93A3A", piel: "#E9B48F", claro: "#FBEAEA", texto: "#A82E2E" },
  { nombre: "verde", traje: "#2A7048", piel: "#8D5A3B", claro: "#E7F5EC", texto: "#1E8E4C" },
] as const;
