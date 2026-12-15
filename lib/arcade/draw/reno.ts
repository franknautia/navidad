import { SUELO, RX, puntosReno, metrosReno, agachadoEnSuelo, type Reno, type Obst } from "../reno";
import { pildora, cuentaAtras, textosFlotantes, dibujarNieve, cuervo, sacudida, type Ctx, type Copo } from "./comun";

const CIELOS = [["#081540", "#1D50DB"], ["#0B1E3F", "#2A7048"], ["#1E0F3D", "#7A4FC9"]];

export function dibujarReno(c: Ctx, g: Reno, nieve: Copo[], ahora: number) {
  const D = g.dist;
  c.save();
  if (g.shake > 0) c.translate(sacudida(g.shake, 10), sacudida(g.shake, 10));
  // el cielo cambia cada 1000 puntos: azul, verde, morado
  const nivel = Math.floor((g.jugando ? puntosReno(g) : g.final?.puntos ?? 0) / 1000) % 3;
  const sk = c.createLinearGradient(0, 0, 0, SUELO);
  sk.addColorStop(0, CIELOS[nivel][0]); sk.addColorStop(1, CIELOS[nivel][1]);
  c.fillStyle = sk; c.fillRect(-20, -20, 1640, 940);
  // aurora
  c.globalAlpha = 0.13;
  for (let k = 0; k < 3; k++) {
    c.fillStyle = ["#7CF0B0", "#5FD6E8", "#9FE0B8"][k];
    c.beginPath(); c.moveTo(0, 200 + k * 50);
    for (let x = 0; x <= 1600; x += 40) c.lineTo(x, 180 + k * 50 + Math.sin(x / 210 + ahora * 0.4 + k) * 40);
    for (let x = 1600; x >= 0; x -= 40) c.lineTo(x, 230 + k * 50 + Math.sin(x / 190 + ahora * 0.5 + k) * 30);
    c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = "#FFFFFF";
  for (let i = 0; i < 80; i++) {
    const x = (((i * 211 - D * 0.02) % 1600) + 1600) % 1600, y = (i * 71) % 380;
    c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(ahora + i)); c.fillRect(x, y, 2.4, 2.4);
  }
  c.globalAlpha = 1;
  c.fillStyle = "#FFF4D6"; c.beginPath(); c.arc(1300, 190, 60, 0, 7); c.fill();
  capa(c, D * 0.1, 560, 120, 300, "#203C8F", true);
  capa(c, D * 0.25, 640, 70, 180, "#2B4FB0", false);
  for (let i = 0; i < 20; i++) {
    const x = (((i * 140 - D * 0.5) % 2800) + 2800) % 2800 - 100;
    pino(c, x, SUELO, 120 + ((i * 37) % 80), "#174A2D");
  }
  // suelo nevado
  c.fillStyle = "#EAF1FF"; c.fillRect(-20, SUELO, 1640, 160);
  c.fillStyle = "#C9D8F5";
  for (let i = 0; i < 40; i++) { const x = (((i * 97 - D) % 1600) + 1600) % 1600; c.fillRect(x, SUELO + 20 + ((i * 13) % 90), 26, 4); }
  c.fillStyle = "#B3C8F8"; c.fillRect(-20, SUELO, 1640, 6);

  for (const cn of g.canes) baston(c, cn.x, cn.y, ahora);
  for (const o of g.obs) obstaculo(c, o, ahora);
  const parpadea = g.hurt > 0 && Math.floor(ahora * 12) % 2 === 0;
  if (!parpadea) reno(c, RX, SUELO + g.y, ahora, agachadoEnSuelo(g), g.y < 0, g.speed);
  dibujarNieve(c, nieve);
  textosFlotantes(c, g.pops);
  c.restore();
  if (g.jugando) marcador(c, g);
}

function marcador(c: Ctx, g: Reno) {
  pildora(c, 600, 190, "PUNTOS", String(puntosReno(g)), "#F5D27A");
  pildora(c, 810, 190, "DISTANCIA", metrosReno(g) + " m", "#9FE0B8");
  pildora(c, 1330, 234, "VIDAS", null, "#FFFFFF");
  for (let i = 0; i < g.vidasTotal; i++) {
    const hx = 1447 + (i - (g.vidasTotal - 1) / 2) * 38, hy = 82;
    c.fillStyle = i < g.vidas ? "#FF5A5A" : "rgba(179,200,248,0.3)";
    c.beginPath(); c.moveTo(hx, hy + 12);
    c.bezierCurveTo(hx - 22, hy - 4, hx - 10, hy - 18, hx, hy - 7);
    c.bezierCurveTo(hx + 10, hy - 18, hx + 22, hy - 4, hx, hy + 12); c.fill();
  }
  cuentaAtras(c, g.cuenta, 500);
}

function capa(c: Ctx, off: number, base: number, amp: number, per: number, col: string, picos: boolean) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, SUELO);
  for (let x = 0; x <= 1600; x += 20) {
    const w = x + off;
    c.lineTo(x, picos ? base - Math.abs(Math.sin(w / per)) * amp - Math.sin(w / 61) * 10 : base - Math.sin(w / per) * amp);
  }
  c.lineTo(1600, SUELO); c.fill();
}
function pino(c: Ctx, x: number, base: number, h: number, col: string) {
  c.fillStyle = col;
  for (let i = 0; i < 3; i++) { const w = h * (0.66 - i * 0.15), y = base - i * h * 0.27; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x, y - h * 0.5); c.fill(); }
  c.fillStyle = "rgba(234,241,255,0.8)"; c.beginPath(); c.moveTo(x - 9, base - h * 0.66); c.lineTo(x + 9, base - h * 0.66); c.lineTo(x, base - h * 1.04); c.fill();
}
function baston(c: Ctx, x: number, y: number, ahora: number) {
  c.save(); c.translate(x, y + Math.sin(ahora * 5 + x / 50) * 5); c.rotate(0.15);
  c.lineCap = "round"; c.lineWidth = 12; c.strokeStyle = "#FFFFFF";
  c.beginPath(); c.moveTo(0, 26); c.lineTo(0, -10); c.arc(-11, -10, 11, 0, Math.PI, true); c.stroke();
  c.strokeStyle = "#E23B3B"; c.setLineDash([7, 7]);
  c.beginPath(); c.moveTo(0, 26); c.lineTo(0, -10); c.arc(-11, -10, 11, 0, Math.PI, true); c.stroke();
  c.setLineDash([]);
  c.restore();
}
function caja(c: Ctx, cx: number, bottom: number, w: number, h: number, col: string) {
  c.fillStyle = col; c.fillRect(cx - w / 2, bottom - h, w, h);
  c.fillStyle = "#F5D27A"; c.fillRect(cx - 4, bottom - h, 8, h); c.fillRect(cx - w / 2, bottom - h / 2 - 4, w, 8);
  c.beginPath(); c.ellipse(cx - 8, bottom - h - 5, 9, 5, -0.5, 0, 7); c.ellipse(cx + 8, bottom - h - 5, 9, 5, 0.5, 0, 7); c.fill();
}
function obstaculo(c: Ctx, o: Obst, ahora: number) {
  const x = o.x, b = SUELO + o.y;
  if (o.k === "muneco") {
    c.fillStyle = "#FFFFFF";
    c.beginPath(); c.arc(x, b - 34, 36, 0, 7); c.fill();
    c.beginPath(); c.arc(x, b - 88, 26, 0, 7); c.fill();
    c.strokeStyle = "#C9D8F5"; c.lineWidth = 3;
    c.beginPath(); c.arc(x, b - 34, 36, 0, 7); c.stroke(); c.beginPath(); c.arc(x, b - 88, 26, 0, 7); c.stroke();
    c.fillStyle = "#0D2160"; c.fillRect(x - 22, b - 122, 44, 8); c.fillRect(x - 15, b - 150, 30, 30);
    c.fillStyle = "#C93A3A"; c.fillRect(x - 15, b - 128, 30, 6);
    c.fillStyle = "#081540"; c.beginPath(); c.arc(x - 9, b - 94, 3.5, 0, 7); c.arc(x + 9, b - 94, 3.5, 0, 7); c.fill();
    c.fillStyle = "#E07B39"; c.beginPath(); c.moveTo(x, b - 86); c.lineTo(x - 22, b - 82); c.lineTo(x, b - 80); c.fill();
    c.fillStyle = "#2A7048"; c.fillRect(x - 26, b - 66, 52, 10);
    c.fillStyle = "#081540"; for (const yy of [b - 44, b - 28]) { c.beginPath(); c.arc(x, yy, 4, 0, 7); c.fill(); }
    c.strokeStyle = "#6E4428"; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 26, b - 56); c.lineTo(x - 52, b - 76); c.moveTo(x + 26, b - 56); c.lineTo(x + 52, b - 74); c.stroke();
  } else if (o.k === "regalos") {
    const cols = ["#C93A3A", "#1D50DB", "#2A7048", "#E2BC6F"], i0 = o.w > 100 ? 0 : 2;
    caja(c, x - o.w / 4, b, o.w / 2, o.h * 0.62, cols[i0]);
    caja(c, x + o.w / 4, b, o.w / 2 - 6, o.h * 0.5, cols[(i0 + 1) & 3]);
    caja(c, x, b - o.h * 0.6, o.w * 0.42, o.h * 0.4, cols[(i0 + 2) & 3]);
  } else if (o.k === "esfera") {
    const top = b - o.h;
    c.strokeStyle = "#E2BC6F"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, -30); c.lineTo(x, top); c.stroke();
    c.fillStyle = "#E2BC6F"; c.fillRect(x - 9, top - 4, 18, 12);
    c.save(); c.translate(x, top + 8); c.rotate(Math.sin(ahora * 3 + x / 90) * 0.12);
    c.fillStyle = "#C93A3A"; c.beginPath(); c.arc(0, o.h / 2 - 8, o.h / 2 - 2, 0, 7); c.fill();
    c.strokeStyle = "#F5D27A"; c.lineWidth = 5; c.beginPath(); c.arc(0, o.h / 2 - 8, o.h / 2 - 2, 2.6, 0.55, true); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.5)"; c.beginPath(); c.arc(-11, o.h / 2 - 20, 7, 0, 7); c.fill();
    c.restore();
  } else cuervo(c, x, b - o.h / 2, ahora, 16);
}

function reno(c: Ctx, x: number, suelo: number, ahora: number, agachado: boolean, aire: boolean, vel: number) {
  const run = aire ? 0.6 : Math.sin(ahora * (6 + vel * 0.6));
  c.fillStyle = "rgba(8,21,64,0.18)"; c.beginPath(); c.ellipse(x, SUELO + 4, 60, 9, 0, 0, 7); c.fill();
  c.save(); c.translate(x, suelo);
  if (agachado) c.scale(1.12, 0.5);
  // patas
  c.strokeStyle = "#6E4428"; c.lineWidth = 9; c.lineCap = "round";
  const pata = (hx: number, a: number) => { c.beginPath(); c.moveTo(hx, -52); c.lineTo(hx + Math.sin(a) * 22, -24); c.lineTo(hx + Math.sin(a) * 16, 0); c.stroke(); };
  pata(-36, run * 0.9); pata(-22, -run * 0.9); pata(28, -run * 0.9); pata(42, run * 0.9);
  c.fillStyle = "#3B2418";
  [-36, -22, 28, 42].forEach((hx, i) => { const a = (i === 0 || i === 3 ? run : -run) * 0.9; c.fillRect(hx + Math.sin(a) * 16 - 6, -6, 12, 6); });
  // cuerpo
  c.fillStyle = "#A0673E"; c.beginPath(); c.ellipse(0, -66, 58, 28, -0.05, 0, 7); c.fill();
  c.fillStyle = "#F1DFC8"; c.beginPath(); c.ellipse(6, -52, 36, 10, 0, 0, 7); c.fill();
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(-58, -76, 10, 0, 7); c.fill();
  // arnés y bufanda
  c.fillStyle = "#1D50DB"; c.fillRect(30, -92, 16, 40);
  c.fillStyle = "#C93A3A"; c.beginPath(); c.moveTo(34, -60); c.lineTo(20 - run * 6, -36); c.lineTo(34, -40); c.fill();
  // cuello y cabeza
  c.fillStyle = "#A0673E"; c.beginPath(); c.moveTo(34, -80); c.lineTo(54, -122); c.lineTo(72, -116); c.lineTo(56, -66); c.fill();
  c.beginPath(); c.ellipse(76, -124, 24, 16, 0.25, 0, 7); c.fill();
  c.fillStyle = "#8A5632"; c.beginPath(); c.ellipse(58, -134, 7, 13, -0.6, 0, 7); c.fill();
  c.strokeStyle = "#E2BC6F"; c.lineWidth = 5; c.lineCap = "round";
  c.beginPath(); c.moveTo(68, -138); c.lineTo(58, -168); c.lineTo(44, -176); c.moveTo(60, -160); c.lineTo(70, -178);
  c.moveTo(78, -138); c.lineTo(86, -170); c.lineTo(100, -178); c.moveTo(85, -162); c.lineTo(76, -180); c.stroke();
  c.fillStyle = "#081540"; c.beginPath(); c.arc(80, -130, 4, 0, 7); c.fill();
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(81, -131, 1.4, 0, 7); c.fill();
  c.fillStyle = "#FF3B3B"; c.beginPath(); c.arc(100, -118, 9, 0, 7); c.fill();
  c.fillStyle = `rgba(255,80,80,${0.25 + 0.2 * Math.sin(ahora * 8)})`; c.beginPath(); c.arc(100, -118, 22, 0, 7); c.fill();
  c.fillStyle = "#F5D27A"; c.beginPath(); c.arc(46, -50, 7, 0, 7); c.fill();
  c.restore();
}
