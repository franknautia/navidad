/** Récord del día, guardado en el navegador. El día cambia a medianoche de Lima (UTC−5, sin horario de verano). */
export type JuegoArcade = "vuelo" | "reno";

export function diaLima(ahora: number = Date.now()): string {
  return new Date(ahora - 5 * 3600 * 1000).toISOString().slice(0, 10);
}
export function claveRecord(juego: JuegoArcade, ahora: number = Date.now()): string {
  return `arcade:${juego}:${diaLima(ahora)}`;
}
export function leerRecord(juego: JuegoArcade): number {
  try {
    const n = Number(window.localStorage.getItem(claveRecord(juego)));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch { return 0; }
}
/** Guarda el puntaje si supera el récord de hoy y devuelve el récord vigente. */
export function guardarRecord(juego: JuegoArcade, puntos: number): number {
  const mejor = Math.max(leerRecord(juego), Math.floor(puntos));
  try { window.localStorage.setItem(claveRecord(juego), String(mejor)); } catch {}
  return mejor;
}
