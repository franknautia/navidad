/**
 * Juegos arcade (un jugador, pantalla grande): lo que se puede ajustar está aquí.
 * Las medidas son del lienzo lógico de 1600 × 900.
 */
const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(v)));

/** Cambia estos tres valores; se recortan solos a los rangos permitidos. */
const AJUSTES = {
  /** Vuelo de Papá Noel: duración de la partida en segundos (30 a 120). */
  vueloSegundos: 60,
  /** Reno saltarín: vidas al empezar (1 a 5). */
  renoVidas: 3,
  /** Segundos sin uso en el resultado antes de volver a la intro. */
  volverIntro: 45,
};

export const ARCADE = {
  ancho: 1600,
  alto: 900,
  vueloSegundos: entre(AJUSTES.vueloSegundos, 30, 120),
  renoVidas: entre(AJUSTES.renoVidas, 1, 5),
  volverIntro: Math.max(5, AJUSTES.volverIntro),
  cuenta: 3,
};

/**
 * Lo que se ve del escenario. En la pantalla grande siempre es 1600 de ancho. En un celular echado el escenario se
 * alarga hacia la derecha para llenar la pantalla (GameStage pone el valor) y el marcador se dibuja más grande.
 */
export const VISTA = { ancho: 1600, marcador: 1 };

export type Pop = { x: number; y: number; text: string; color: string; life: number };
export type Rnd = () => number;
