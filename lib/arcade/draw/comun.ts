import type { Pop } from "../config";

export type Ctx = CanvasRenderingContext2D;

/** Familias para el canvas. Se rellenan con las de next/font al montar el juego. */
export const F = { pop: "Poppins, system-ui, sans-serif", src: '"Source Sans 3", system-ui, sans-serif' };
export function usarFuentes(poppins: string, source: string) {
  if (poppins) F.pop = `${poppins}, system-ui, sans-serif`;
  if (source) F.src = `${source}, system-ui, sans-serif`;
}

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Casilla del marcador: fondo, borde y, si hay valor, etiqueta arriba y número abajo. */
export function pildora(c: Ctx, x: number, w: number, etiqueta: string, valor: string | null, borde: string, colorValor = "#FFFFFF") {
  c.fillStyle = "rgba(8,21,64,0.82)"; rr(c, x, 26, w, 84, 22); c.fill();
  c.strokeStyle = borde; c.lineWidth = 3; c.stroke();
  c.textAlign = "center"; c.fillStyle = "#B3C8F8"; c.font = `700 16px ${F.src}`; c.fillText(etiqueta, x + w / 2, 54);
  if (valor !== null) { c.fillStyle = colorValor; c.font = `800 38px ${F.pop}`; c.fillText(valor, x + w / 2, 96); }
}

export function cuentaAtras(c: Ctx, cuenta: number, y: number) {
  if (cuenta <= 0) return;
  const n = String(Math.ceil(cuenta));
  c.textAlign = "center"; c.font = `800 220px ${F.pop}`;
  c.lineWidth = 14; c.lineJoin = "round"; c.strokeStyle = "#081540"; c.strokeText(n, 800, y);
  c.fillStyle = "#F5D27A"; c.fillText(n, 800, y);
}

export function textosFlotantes(c: Ctx, pops: Pop[]) {
  c.textAlign = "center"; c.font = `800 34px ${F.pop}`; c.lineJoin = "round";
  for (const p of pops) {
    c.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    c.lineWidth = 6; c.strokeStyle = "#081540"; c.strokeText(p.text, p.x, p.y);
    c.fillStyle = p.color; c.fillText(p.text, p.x, p.y);
  }
  c.globalAlpha = 1;
}

/** Nieve: solo adorno, por eso vive fuera de las reglas del juego. */
export type Copo = { x: number; y: number; r: number; s: number };
export function crearNieve(n: number): Copo[] {
  const r = (a: number, b: number) => a + Math.random() * (b - a);
  return Array.from({ length: n }, () => ({ x: r(0, 1600), y: r(0, 900), r: r(1, 3.3), s: r(0.4, 1.4) }));
}
export function moverNieve(copos: Copo[], f: number, viento: number) {
  for (const s of copos) {
    s.y += s.s * f * 1.35; s.x -= viento * f;
    if (s.y > 905) { s.y = -5; s.x = Math.random() * 1650; }
    if (s.x < -5) s.x = 1605;
  }
}
export function dibujarNieve(c: Ctx, copos: Copo[]) {
  c.fillStyle = "#FFFFFF"; c.globalAlpha = 0.72;
  c.beginPath();
  for (const s of copos) { c.moveTo(s.x + s.r, s.y); c.arc(s.x, s.y, s.r, 0, 7); }
  c.fill();
  c.globalAlpha = 1;
}

/** Cuervo: lo usan los dos juegos. */
export function cuervo(c: Ctx, x: number, y: number, ahora: number, aleteo = 18) {
  const flap = Math.sin(ahora * 14 + x) * aleteo;
  c.fillStyle = "#1B1B2E";
  c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + 22, y - 26 - flap); c.lineTo(x + 30, y); c.fill();
  c.beginPath(); c.ellipse(x, y, 30, 15, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(x - 26, y - 6, 12, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x + 26, y); c.lineTo(x + 46, y - 8); c.lineTo(x + 44, y + 8); c.fill();
  c.fillStyle = "#E07B39"; c.beginPath(); c.moveTo(x - 36, y - 8); c.lineTo(x - 50, y - 3); c.lineTo(x - 36, y); c.fill();
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x - 29, y - 9, 3, 0, 7); c.fill();
}

export const sacudida = (shake: number, fuerza: number) => (Math.random() * 2 - 1) * fuerza * shake;
