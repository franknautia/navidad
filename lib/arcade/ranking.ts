import type { JuegoArcade } from "./mando";

/** Ranking del día (versión Nautia): reglas puras. Los nombres y puntajes se guardan con las funciones de Supabase. */
export type Fila = { nombre: string; puntos: number };
/** Datos de la partida: metros y bastones (reno) o regalos y dulces (vuelo). Sirven para descartar puntajes imposibles. */
export type Partida = { puntos: number; a: number; b: number; segundos: number };
export type PasoRanking = "nada" | "cargando" | "pide" | "guardando" | "listo" | "falla";
/** Lo que el celular que hace de control necesita saber. */
export type RankingMando = { paso: PasoRanking; error: string; aviso: string };

export const RANKING = { puestos: 10, letras: 12 } as const;

export const esJuego = (j: unknown): j is JuegoArcade => j === "vuelo" || j === "reno";

/** Un puntaje entra si hay lugar o si supera al último. */
export function entraAlRanking(top: Fila[], puntos: number) {
  return puntos > 0 && (top.length < RANKING.puestos || puntos > top[RANKING.puestos - 1].puntos);
}
/** Cuántos puntos faltaron para entrar. */
export const faltaron = (top: Fila[], puntos: number) => (top.length < RANKING.puestos ? 0 : Math.max(0, top[RANKING.puestos - 1].puntos + 1 - puntos));

/** Solo letras, números, espacio y . _ - ; sin espacios al inicio. */
export const limpiaNombreRanking = (s: unknown) =>
  (typeof s === "string" ? s : "").normalize("NFC").replace(/[^\p{L}\p{N} ._-]/gu, "").replace(/\s+/g, " ").trimStart().slice(0, RANKING.letras);

export function limpiaTop(v: unknown): Fila[] {
  if (!Array.isArray(v)) return [];
  return v.filter((f) => f && typeof f.nombre === "string" && Number.isFinite(f.puntos)).map((f) => ({ nombre: f.nombre, puntos: f.puntos })).slice(0, RANKING.puestos);
}

export const MOTIVOS: Record<string, string> = {
  vacio: "Escribe al menos una letra.",
  nombre: "Ese nombre no se puede usar. Prueba con otro.",
  lleno: "Hay muchas personas guardando a la vez. Espera un minuto y vuelve a intentar.",
  datos: "No se pudo registrar este puntaje.",
  red: "No se pudo guardar. Revisa la conexión y vuelve a intentar.",
};

export const avisoGuardado = (puesto: number, mejor: number, puntos: number) =>
  mejor > puntos ? `Ya tenías un puntaje mejor hoy: ${mejor}. Sigues en el puesto ${puesto}.` : `¡Quedaste en el puesto ${puesto} de hoy!`;
