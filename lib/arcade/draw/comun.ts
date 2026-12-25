import { MARCA } from "@/lib/marca";
import { VISTA, type Pop } from "../config";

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

/** Dibuja el marcador a su tamaño; `ancho` es el ancho disponible a esa escala. */
export function conMarcador(c: Ctx, dibuja: (centro: number, ancho: number) => void) {
  const k = VISTA.marcador, ancho = VISTA.ancho / k;
  c.save(); c.scale(k, k); dibuja(ancho / 2, ancho); c.restore();
}

/** Casilla del marcador: fondo, borde y, si hay valor, etiqueta arriba y número abajo. */
export function pildora(c: Ctx, x: number, w: number, etiqueta: string, valor: string | null, borde: string, colorValor = "#FFFFFF") {
  c.fillStyle = "rgba(0,0,0,0.28)"; rr(c, x, 32, w, 84, 22); c.fill();
  c.fillStyle = "rgba(8,21,64,0.9)"; rr(c, x, 26, w, 84, 22); c.fill();
  c.fillStyle = "rgba(255,255,255,0.07)"; rr(c, x + 5, 30, w - 10, 34, 17); c.fill();
  c.strokeStyle = borde; c.lineWidth = 3; rr(c, x, 26, w, 84, 22); c.stroke();
  c.textAlign = "center"; c.fillStyle = "#B3C8F8"; c.font = `700 16px ${F.src}`; c.fillText(etiqueta, x + w / 2, 54);
  if (valor !== null) { c.fillStyle = colorValor; c.font = `800 38px ${F.pop}`; c.fillText(valor, x + w / 2, 96); }
}

export function cuentaAtras(c: Ctx, cuenta: number, y: number) {
  if (cuenta <= 0) return;
  const n = String(Math.ceil(cuenta));
  c.textAlign = "center"; c.font = `800 220px ${F.pop}`;
  c.lineWidth = 14; c.lineJoin = "round"; c.strokeStyle = "#081540"; c.strokeText(n, VISTA.ancho / 2, y);
  c.fillStyle = "#F5D27A"; c.fillText(n, VISTA.ancho / 2, y);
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
  return Array.from({ length: n }, () => ({ x: r(0, VISTA.ancho), y: r(0, 900), r: r(1, 3.3), s: r(0.4, 1.4) }));
}
export function moverNieve(copos: Copo[], f: number, viento: number) {
  for (const s of copos) {
    s.y += s.s * f * 1.35; s.x -= viento * f;
    if (s.y > 905) { s.y = -5; s.x = Math.random() * (VISTA.ancho + 50); }
    if (s.x < -5) s.x = VISTA.ancho + 5;
  }
}
export function dibujarNieve(c: Ctx, copos: Copo[]) {
  c.fillStyle = "#FFFFFF";
  // los copos chicos quedan lejos y más tenues; los grandes, cerca
  for (const cerca of [false, true]) {
    c.globalAlpha = cerca ? 0.9 : 0.5;
    c.beginPath();
    for (const s of copos) if (s.r > 2.4 === cerca) { const r = cerca ? s.r * 1.5 : s.r; c.moveTo(s.x + r, s.y); c.arc(s.x, s.y, r, 0, 7); }
    c.fill();
  }
  c.globalAlpha = 1;
}

/** Número fijo entre 0 y 1 para cada n: el paisaje sale «al azar» pero siempre igual. */
export const azar = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export function estrellas(c: Ctx, n: number, off: number, ahora: number, alto: number) {
  for (let i = 0; i < n; i++) {
    const x = (((i * 211.7 - off) % VISTA.ancho) + VISTA.ancho) % VISTA.ancho, y = azar(i) * alto;
    const b = 0.35 + 0.6 * Math.abs(Math.sin(ahora * (0.8 + azar(i + 9) * 1.6) + i));
    const r = 1 + azar(i + 3) * 1.6;
    c.globalAlpha = b; c.fillStyle = i % 7 === 0 ? "#F5D27A" : "#FFFFFF";
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    if (i % 11 === 0) { c.fillRect(x - r * 3.2, y - 0.6, r * 6.4, 1.2); c.fillRect(x - 0.6, y - r * 3.2, 1.2, r * 6.4); }
  }
  c.globalAlpha = 1;
}

export function luna(c: Ctx, x: number, y: number, r: number) {
  const g = c.createRadialGradient(x, y, r * 0.9, x, y, r * 2.8);
  g.addColorStop(0, "rgba(255,244,214,0.30)"); g.addColorStop(1, "rgba(255,244,214,0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.8, 0, 7); c.fill();
  c.fillStyle = "#FFF4D6"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = "rgba(226,188,111,0.38)";
  for (const [dx, dy, k] of [[-0.32, -0.26, 0.2], [0.3, 0.12, 0.15], [-0.08, 0.46, 0.1], [0.34, -0.44, 0.08]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, k * r, 0, 7); c.fill(); }
}

/** Cordillera con cumbres nevadas que se desplaza `off` píxeles. */
export function montanas(c: Ctx, off: number, base: number, alto: number, col: string, sep = 300) {
  const k0 = Math.floor(off / sep) - 1;
  for (let k = k0; k < k0 + VISTA.ancho / sep + 3; k++) {
    const x = k * sep - off + azar(k) * sep * 0.4, h = alto * (0.55 + 0.45 * azar(k + 0.37)), w = h * 1.25;
    c.fillStyle = col; c.beginPath(); c.moveTo(x - w, base); c.lineTo(x, base - h); c.lineTo(x + w, base); c.fill();
    c.fillStyle = "rgba(0,0,0,0.16)"; c.beginPath(); c.moveTo(x, base - h); c.lineTo(x + w, base); c.lineTo(x + w * 0.2, base); c.fill();
    const t = 0.3; // parte nevada
    c.fillStyle = "#EAF1FF"; c.beginPath(); c.moveTo(x, base - h);
    c.lineTo(x + w * t, base - h * (1 - t)); c.lineTo(x + w * t * 0.45, base - h * (1 - t * 0.78)); c.lineTo(x + w * t * 0.1, base - h * (1 - t * 1.12));
    c.lineTo(x - w * t * 0.4, base - h * (1 - t * 0.8)); c.lineTo(x - w * t, base - h * (1 - t)); c.fill();
  }
}

/** Pueblo lejano: casitas oscuras con techo nevado y ventanas encendidas. */
export function aldea(c: Ctx, off: number, base: number, ahora: number, col: string, sep = 250) {
  const k0 = Math.floor(off / sep) - 1;
  for (let k = k0; k < k0 + VISTA.ancho / sep + 3; k++) {
    if (azar(k + 0.71) < 0.22) continue; // algún hueco entre casas
    const w = 84 + azar(k) * 56, h = 58 + azar(k + 0.5) * 44, x = k * sep - off + azar(k + 0.2) * 70, top = base - h, alt = w * 0.42;
    c.fillStyle = col;
    if (azar(k + 0.9) > 0.72) { c.fillRect(x + w * 0.38, top - alt - 46, w * 0.24, alt + 50); c.beginPath(); c.moveTo(x + w * 0.34, top - alt - 44); c.lineTo(x + w * 0.5, top - alt - 92); c.lineTo(x + w * 0.66, top - alt - 44); c.fill(); }
    c.fillRect(x, top, w, h + 40);
    c.beginPath(); c.moveTo(x - 10, top + 2); c.lineTo(x + w / 2, top - alt); c.lineTo(x + w + 10, top + 2); c.fill();
    c.strokeStyle = "#FFFFFF"; c.lineWidth = 7; c.lineJoin = "round"; c.lineCap = "round";
    c.beginPath(); c.moveTo(x - 8, top + 1); c.lineTo(x + w / 2, top - alt + 1); c.lineTo(x + w + 8, top + 1); c.stroke();
    for (let v = 0; v < 2; v++) {
      const on = azar(k * 3 + v) > 0.25, wx = x + w * (0.18 + v * 0.44), ww = w * 0.2;
      c.fillStyle = on ? "#F5D27A" : "rgba(0,0,0,0.25)"; c.globalAlpha = on ? 0.75 + 0.25 * Math.sin(ahora * 1.3 + k * 2 + v) : 1;
      c.fillRect(wx, top + h * 0.3, ww, ww * 1.15); c.globalAlpha = 1;
    }
  }
}

/** Pino con sus capas de nieve. */
export function pino(c: Ctx, x: number, base: number, h: number, col: string, nieve = "#FFFFFF") {
  c.fillStyle = "#3B2418"; c.fillRect(x - h * 0.035, base - h * 0.1, h * 0.07, h * 0.1);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.64 - i * 0.14), y = base - h * 0.06 - i * h * 0.26, top = y - h * 0.46;
    c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x, top); c.fill();
    c.fillStyle = "rgba(0,0,0,0.14)"; c.beginPath(); c.moveTo(x, top); c.lineTo(x + w / 2, y); c.lineTo(x + w * 0.08, y); c.fill();
    c.strokeStyle = nieve; c.lineWidth = Math.max(3, h * 0.045); c.lineCap = "round";
    c.beginPath(); c.moveTo(x - w * 0.3, y - h * 0.1); c.quadraticCurveTo(x, y - h * 0.16, x + w * 0.3, y - h * 0.1); c.stroke();
  }
  c.fillStyle = nieve; c.beginPath(); c.moveTo(x - h * 0.06, base - h * 0.88); c.lineTo(x + h * 0.06, base - h * 0.88); c.lineTo(x, base - h * 1.04); c.fill();
}

/** Fila de pinos que se desplaza con el paisaje. */
export function bosque(c: Ctx, off: number, base: number, sep: number, hMin: number, hMax: number, col: string, nieve?: string) {
  const k0 = Math.floor(off / sep) - 1;
  for (let k = k0; k < k0 + VISTA.ancho / sep + 3; k++) pino(c, k * sep - off + azar(k + 0.13) * sep * 0.5, base, hMin + azar(k + 0.61) * (hMax - hMin), col, nieve);
}

/** Regalo con tapa, cinta y moño. (x, y) es el centro de la base. */
export function regalo(c: Ctx, x: number, y: number, w: number, h: number, col: string, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = col; rr(c, -w / 2, -h, w, h, Math.min(6, w * 0.12)); c.fill();
  c.fillStyle = "rgba(0,0,0,0.16)"; c.fillRect(w * 0.18, -h, w * 0.32 - 1, h);
  c.fillStyle = "#F5D27A"; c.fillRect(-w * 0.09, -h, w * 0.18, h);
  c.fillStyle = col; rr(c, -w / 2 - 3, -h - 2, w + 6, h * 0.24, 4); c.fill();
  c.fillStyle = "rgba(255,255,255,0.2)"; rr(c, -w / 2 - 3, -h - 2, w + 6, h * 0.1, 4); c.fill();
  c.fillStyle = "#F5D27A"; c.fillRect(-w * 0.09, -h - 2, w * 0.18, h * 0.24);
  const m = Math.max(5, w * 0.17);
  c.beginPath(); c.ellipse(-m * 0.9, -h - m * 0.7, m, m * 0.6, -0.5, 0, 7); c.ellipse(m * 0.9, -h - m * 0.7, m, m * 0.6, 0.5, 0, 7); c.fill();
  c.fillStyle = "#E2BC6F"; c.beginPath(); c.arc(0, -h - m * 0.35, m * 0.42, 0, 7); c.fill();
  c.restore();
}

/** Destello de cuatro puntas. */
export function destello(c: Ctx, x: number, y: number, r: number) {
  c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
}

/** Cuervo: lo usan los dos juegos. */
export function cuervo(c: Ctx, x: number, y: number, ahora: number, aleteo = 18) {
  const flap = Math.sin(ahora * 14 + x) * aleteo, vivo = MARCA.nautia; // versión verde: borde claro y pico amarillo, para que resalte
  const cola = () => { c.beginPath(); c.moveTo(x + 22, y - 2); c.lineTo(x + 52, y - 12); c.lineTo(x + 48, y); c.lineTo(x + 52, y + 10); c.lineTo(x + 22, y + 6); c.closePath(); };
  const alaAtras = () => { c.beginPath(); c.moveTo(x - 2, y - 4); c.quadraticCurveTo(x + 18, y - 30 - flap, x + 40, y - 34 - flap * 1.2); c.quadraticCurveTo(x + 30, y - 10, x + 24, y); c.closePath(); };
  const cuerpo = () => { c.beginPath(); c.ellipse(x, y, 31, 16, 0, 0, 7); };
  const cabeza = () => { c.beginPath(); c.arc(x - 26, y - 7, 14, 0, 7); };
  const alaDelante = () => { c.beginPath(); c.moveTo(x - 10, y - 2); c.quadraticCurveTo(x + 6, y - 28 - flap, x + 30, y - 28 - flap); c.quadraticCurveTo(x + 22, y - 6, x + 16, y + 2); c.closePath(); };
  if (vivo) {
    c.strokeStyle = "#BFD8F2"; c.lineWidth = 6; c.lineJoin = "round";
    for (const f of [cola, alaAtras, cuerpo, cabeza, alaDelante]) { f(); c.stroke(); }
  }
  c.fillStyle = "#11111F"; cola(); c.fill(); alaAtras(); c.fill();
  c.fillStyle = "#1B1B2E"; cuerpo(); c.fill();
  c.fillStyle = "#2B2B45"; c.beginPath(); c.ellipse(x - 2, y + 6, 22, 8, 0, 0, 7); c.fill();
  c.fillStyle = "#1B1B2E"; cabeza(); c.fill();
  c.fillStyle = vivo ? "#3A3A62" : "#2B2B45"; alaDelante(); c.fill();
  // pico y ojo enojado
  if (vivo) {
    c.fillStyle = "#FFC928"; c.beginPath(); c.moveTo(x - 35, y - 16); c.lineTo(x - 65, y - 4); c.lineTo(x - 36, y - 4); c.fill();
    c.fillStyle = "#FF8A1F"; c.beginPath(); c.moveTo(x - 36, y - 4); c.lineTo(x - 59, y - 3); c.lineTo(x - 35, y + 3); c.fill();
  } else { c.fillStyle = "#E07B39"; c.beginPath(); c.moveTo(x - 37, y - 12); c.lineTo(x - 56, y - 4); c.lineTo(x - 37, y - 1); c.fill(); }
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x - 30, y - 10, 5, 0, 7); c.fill();
  c.fillStyle = "#11111F"; c.beginPath(); c.arc(x - 31.5, y - 9.5, 2.4, 0, 7); c.fill();
  c.strokeStyle = "#11111F"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(x - 37, y - 15); c.lineTo(x - 25, y - 17); c.stroke();
}

/**
 * Reno de los juegos, visto de lado y mirando a la derecha. (x, y) es el punto del suelo bajo el cuerpo.
 * `fase` mueve las patas; `aire` las estira en el salto; `agachado` baja el cuerpo y la cabeza.
 */
export function renoPersonaje(c: Ctx, x: number, y: number, esc: number, o: { fase: number; ahora: number; aire?: boolean; agachado?: boolean; nariz?: boolean; bufanda?: string }) {
  const ag = !!o.agachado, bob = o.aire ? 0 : Math.abs(Math.sin(o.fase)) * 3;
  const by = (ag ? -42 : -72) - bob;
  const hx = ag ? 88 : 62, hy = ag ? by - 14 : by - 58;
  const PIEL = "#B5763F", OSCURO = "#8A5632", CLARO = "#F1DFC8";
  c.save(); c.translate(x, y); c.scale(esc, esc); c.lineCap = "round"; c.lineJoin = "round";

  const pata = (px: number, desfase: number, col: string, delante: boolean) => {
    const py = by + 14;
    const a = o.aire ? (delante ? 1.05 : -1.05) : Math.sin(o.fase + desfase) * 0.95;
    const sube = o.aire ? 14 : Math.max(0, Math.cos(o.fase + desfase)) * 13;
    const fx = px + Math.sin(a) * 26, fy = o.aire ? py + (ag ? 20 : 34) : -sube - 3;
    const kx = (px + fx) / 2 + (delante ? 6 : -7), ky = (py + fy) / 2 + 2;
    c.strokeStyle = col; c.lineWidth = 12;
    c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(kx, ky, fx, fy); c.stroke();
    c.fillStyle = "#3B2418"; c.beginPath(); c.ellipse(fx + 2, fy, 9, 6.5, 0, 0, 7); c.fill();
  };
  // patas del otro lado, cola
  pata(-30, 0, OSCURO, false); pata(34, Math.PI, OSCURO, true);
  c.fillStyle = CLARO; c.beginPath(); c.arc(-56, by - 10, 12, 0, 7); c.fill();
  // cuello y cuerpo
  c.strokeStyle = PIEL; c.lineWidth = 32; c.beginPath(); c.moveTo(38, by - 6); c.lineTo(hx - 6, hy + 12); c.stroke();
  c.fillStyle = PIEL; c.beginPath(); c.ellipse(0, by, 57, 30, -0.04, 0, 7); c.fill();
  c.fillStyle = CLARO; c.beginPath(); c.ellipse(4, by + 15, 38, 12, 0, 0, 7); c.fill();
  c.fillStyle = "rgba(255,255,255,0.55)";
  for (const [dx, dy, r] of [[-34, -12, 5], [-20, -19, 4], [-42, -1, 3.5]]) { c.beginPath(); c.arc(dx, by + dy, r, 0, 7); c.fill(); }
  // patas de este lado
  pata(-40, Math.PI, PIEL, false); pata(24, 0, PIEL, true);
  // bufanda
  const col = o.bufanda ?? "#C93A3A";
  const mx = 38 + (hx - 44) * 0.42, my = by - 6 + (hy + 18 - by) * 0.42;
  const ondea = Math.sin(o.ahora * 9 + x * 0.01) * 6;
  c.strokeStyle = col; c.lineWidth = 12;
  c.beginPath(); c.moveTo(mx - 10, my - 4); c.quadraticCurveTo(mx - 34, my + 4 + ondea, mx - 54, my - 2 + ondea * 1.4); c.stroke();
  c.lineWidth = 14; c.beginPath(); c.moveTo(mx - 14, my - 13); c.lineTo(mx + 15, my + 13); c.stroke();
  c.fillStyle = "#F5D27A"; c.beginPath(); c.arc(mx + 12, my + 19, 6.5, 0, 7); c.fill();
  c.fillStyle = "#9C6B2E"; c.beginPath(); c.arc(mx + 12, my + 21, 2, 0, 7); c.fill();

  // cabeza
  c.translate(hx, hy);
  const asta = (dx: number, tono: string) => {
    c.save(); c.translate(dx - 6, -22); c.rotate(ag ? -1.25 : -0.08);
    c.strokeStyle = tono; c.lineWidth = 7;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-8, -22, -6, -40); c.lineTo(-18, -52);
    c.moveTo(-6, -40); c.lineTo(6, -54); c.moveTo(-6, -20); c.lineTo(10, -30); c.stroke();
    c.restore();
  };
  asta(14, "#C9A257");
  c.fillStyle = OSCURO; c.beginPath(); c.ellipse(-12, -20, 8, 15, -0.5, 0, 7); c.fill();
  c.fillStyle = PIEL; c.beginPath(); c.arc(0, 0, 27, 0, 7); c.fill();
  c.fillStyle = "#D9A06B"; c.beginPath(); c.ellipse(24, 9, 20, 15, 0.1, 0, 7); c.fill();
  asta(0, "#E2BC6F");
  c.fillStyle = PIEL; c.beginPath(); c.ellipse(-22, -14, 9, 16, -1.0, 0, 7); c.fill();
  c.fillStyle = "#F0B7A0"; c.beginPath(); c.ellipse(-23, -14, 4.5, 10, -1.0, 0, 7); c.fill();
  // ojo (parpadea), mejilla y sonrisa
  if (o.ahora % 3.6 < 0.13) { c.strokeStyle = "#3B2418"; c.lineWidth = 3; c.beginPath(); c.moveTo(1, -6); c.lineTo(15, -6); c.stroke(); }
  else {
    c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(8, -7, 8.5, 0, 7); c.fill();
    c.fillStyle = "#081540"; c.beginPath(); c.arc(10, -6.5, 5.2, 0, 7); c.fill();
    c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(12, -8.5, 1.9, 0, 7); c.fill();
  }
  c.fillStyle = "rgba(255,110,110,0.45)"; c.beginPath(); c.arc(0, 9, 6, 0, 7); c.fill();
  c.strokeStyle = "#3B2418"; c.lineWidth = 2.6; c.beginPath(); c.arc(22, 10, 9, 0.5, 1.9); c.stroke();
  // nariz
  if (o.nariz !== false) {
    c.fillStyle = `rgba(255,80,80,${0.22 + 0.16 * Math.sin(o.ahora * 8)})`; c.beginPath(); c.arc(41, 3, 21, 0, 7); c.fill();
    c.fillStyle = "#FF3B3B"; c.beginPath(); c.arc(41, 3, 9.5, 0, 7); c.fill();
    c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.arc(38, 0, 3, 0, 7); c.fill();
  } else { c.fillStyle = "#3B2418"; c.beginPath(); c.arc(40, 3, 7, 0, 7); c.fill(); }
  c.restore();
}

export const sacudida = (shake: number, fuerza: number) => (Math.random() * 2 - 1) * fuerza * shake;
