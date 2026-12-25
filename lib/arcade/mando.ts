/**
 * Control desde el celular para los juegos arcade.
 * Canal de tiempo real `mando:[codigo]` (Supabase Realtime, sin base de datos): la pantalla grande calcula
 * todo el juego; el celular solo manda qué botones están apretados y recibe un resumen para mostrarlo.
 */
import type { RankingMando } from "./ranking";
import { arreglaCodigoDe, nuevoCodigoDe, patronDe } from "../codigo";

export type JuegoArcade = "vuelo" | "reno";
export type FaseMando = "intro" | "juego" | "fin" | "cerrada";
export type Botones = { arriba: boolean; abajo: boolean; izq: boolean; der: boolean };
export type Pulso = "saltar" | "soltar" | "empezar";

/** Pantalla → celulares, 2 veces por segundo y en cada cambio. */
export interface EstadoMando {
  codigo: string;
  juego: JuegoArcade;
  fase: FaseMando;
  /** Id del celular que tiene el control, o null si está libre. */
  jugador: string | null;
  puntos: number;
  /** Dato corto del juego: «3 vidas» o «45 s». */
  dato: string;
  /** Ranking al terminar (versión Nautia): si toca pedir el nombre, el celular lo muestra. */
  ranking?: RankingMando;
}

export const canalMando = (codigo: string) => `mando:${codigo}`;
export const CODIGO_MANDO = patronDe("ARC");
export const nuevoCodigoMando = (rnd?: () => number) => nuevoCodigoDe("ARC", rnd);
export const arreglaCodigoMando = (v: string) => arreglaCodigoDe("ARC", v);

export const MANDO = {
  /** El celular avisa que sigue ahí cada tantos ms. */
  latido: 2000,
  /** Sin latido durante este tiempo, el puesto queda libre para otro celular. */
  sinSenal: 7000,
  /** Mientras se mantiene un botón, el celular lo repite cada tantos ms… */
  repite: 350,
  /** …y si la pantalla no recibe nada en este tiempo, suelta los botones (por si se perdió el «soltar»). */
  sueltaSolo: 1200,
} as const;

export const sinBotones = (): Botones => ({ arriba: false, abajo: false, izq: false, der: false });
export const limpiaBotones = (b: unknown): Botones => {
  const o = (b && typeof b === "object" ? b : {}) as Record<string, unknown>;
  return { arriba: o.arriba === true, abajo: o.abajo === true, izq: o.izq === true, der: o.der === true };
};
export const esPulso = (k: unknown): k is Pulso => k === "saltar" || k === "soltar" || k === "empezar";

export type Puesto = { id: string; visto: number } | null;

/** Un solo celular controla a la vez: entra el primero; otro entra solo si el puesto está libre o sin señal. */
export function ocupar(puesto: Puesto, id: string, ahora: number): Puesto {
  if (!id) return puesto;
  if (!puesto || puesto.id === id || ahora - puesto.visto > MANDO.sinSenal) return { id, visto: ahora };
  return puesto;
}
/** El puesto se libera si su celular se fue o dejó de dar señal. */
export const vigente = (puesto: Puesto, ahora: number): Puesto => (puesto && ahora - puesto.visto <= MANDO.sinSenal ? puesto : null);
