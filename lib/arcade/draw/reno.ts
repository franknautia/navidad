import { SUELO, RX, puntosReno, metrosReno, agachadoEnSuelo, type Reno, type Obst } from "../reno";
import { VISTA } from "../config";
import { MARCA } from "@/lib/marca";
import { conMarcador, pildora, cuentaAtras, textosFlotantes, dibujarNieve, cuervo, sacudida, estrellas, luna, montanas, aldea, bosque, regalo, destello, renoPersonaje, rr, type Ctx, type Copo } from "./comun";

/** Cielo por nivel. En la versión verde tira a azul, para separarse de los cerros y los pinos. */
const CIELOS = MARCA.nautia
  ? [["#03252C", "#107580"], ["#051C36", "#1C6090"], ["#1E0F3D", "#7A4FC9"]]
  : [["#081540", "#1D50DB"], ["#0B1E3F", "#2A7048"], ["#1E0F3D", "#7A4FC9"]];
/** Pinos: lejos y cerca. En la versión verde van oscuros y con la nieve apagada, para que el reno resalte. */
const PINOS = MARCA.nautia ? { lejos: "#04382E", cerca: "#02251D", nieve: "#437D6F" } : { lejos: "#143F27", cerca: "#1E5A38", nieve: "#FFFFFF" };
const AURORA = ["#7CF0B0", "#5FD6E8", "#9FE0B8"];

export function dibujarReno(c: Ctx, g: Reno, nieve: Copo[], ahora: number) {
  const D = g.dist;
  c.save();
  if (g.shake > 0) c.translate(sacudida(g.shake, 10), sacudida(g.shake, 10));
  // el cielo cambia cada 1000 puntos: azul, verde, morado
  const nivel = Math.floor((g.jugando ? puntosReno(g) : g.final?.puntos ?? 0) / 1000) % 3;
  const sk = c.createLinearGradient(0, 0, 0, SUELO);
  sk.addColorStop(0, CIELOS[nivel][0]); sk.addColorStop(1, CIELOS[nivel][1]);
  c.fillStyle = sk; c.fillRect(-20, -20, VISTA.ancho + 40, 940);
  estrellas(c, 90, D * 0.015, ahora, 400);
  // aurora: cortinas de luz que se desvanecen hacia abajo
  for (let k = 0; k < 3; k++) {
    const y0 = 70 + k * 46, gr = c.createLinearGradient(0, y0 - 40, 0, y0 + 210);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.25, AURORA[k]); gr.addColorStop(1, "rgba(255,255,255,0)");
    c.globalAlpha = 0.16; c.fillStyle = gr;
    c.beginPath(); c.moveTo(0, y0 + 220);
    for (let x = 0; x <= VISTA.ancho; x += 40) c.lineTo(x, y0 + Math.sin(x / 230 + ahora * 0.35 + k * 2) * 38 + Math.sin(x / 90 + ahora * 0.6) * 10);
    c.lineTo(VISTA.ancho, y0 + 220); c.fill();
  }
  c.globalAlpha = 1;
  luna(c, VISTA.ancho - 300, 180 * VISTA.marcador, 62);
  montanas(c, D * 0.05, 640, 250, "#203C8F");
  if (MARCA.nautia) { c.fillStyle = "#203C8F"; c.fillRect(-20, 639, VISTA.ancho + 40, 70); } // pie de los cerros: que no asome el cielo
  capa(c, D * 0.12, 640, 46, 260, "#2B4FB0");
  aldea(c, D * 0.2, 672, ahora, "#081540");
  capa(c, D * 0.3, 706, 30, 190, "#1A3FA8");
  bosque(c, D * 0.42, SUELO + 4, 150, 90, 150, PINOS.lejos, PINOS.nieve);
  bosque(c, D * 0.7, SUELO + 6, 260, 150, 230, PINOS.cerca, PINOS.nieve);
  // suelo nevado
  c.fillStyle = "#EAF1FF"; c.fillRect(-20, SUELO, VISTA.ancho + 40, 160);
  c.fillStyle = "#DCE6FC";
  for (let i = 0; i < Math.ceil(VISTA.ancho / 230) + 2; i++) { const L = (Math.ceil(VISTA.ancho / 230) + 2) * 230, x = (((i * 230 - D) % L) + L) % L - 230; c.beginPath(); c.ellipse(x, SUELO + 62 + ((i * 37) % 50), 120, 14, 0, 0, 7); c.fill(); }
  c.fillStyle = "#C9D8F5";
  for (let i = 0; i < 26; i++) { const x = (((i * 97 - D) % VISTA.ancho) + VISTA.ancho) % VISTA.ancho; rr(c, x, SUELO + 20 + ((i * 13) % 90), 26, 4, 2); c.fill(); }
  c.fillStyle = "#FFFFFF"; c.fillRect(-20, SUELO, VISTA.ancho + 40, 9);
  c.fillStyle = "#B3C8F8"; c.fillRect(-20, SUELO + 9, VISTA.ancho + 40, 3);
  c.fillStyle = "#FFFFFF";
  for (let i = 0; i < 14; i++) { const x = (((i * 173 - D) % VISTA.ancho) + VISTA.ancho) % VISTA.ancho; c.globalAlpha = 0.5 + 0.5 * Math.sin(ahora * 3 + i); destello(c, x, SUELO + 34 + ((i * 29) % 70), 5); }
  c.globalAlpha = 1;

  for (const cn of g.canes) baston(c, cn.x, cn.y, ahora);
  for (const o of g.obs) obstaculo(c, o, ahora);
  // sombra, polvo de nieve y reno
  const aire = g.y < 0, agachado = agachadoEnSuelo(g);
  const alto = Math.min(1, -g.y / 260);
  c.fillStyle = `rgba(8,21,64,${0.2 - alto * 0.1})`; c.beginPath(); c.ellipse(RX + 8, SUELO + 6, 66 - alto * 22, 10 - alto * 3, 0, 0, 7); c.fill();
  if (!aire) {
    c.fillStyle = "#FFFFFF";
    for (let k = 0; k < 5; k++) { const t = (((D / 110 + k / 5) % 1) + 1) % 1; c.globalAlpha = (1 - t) * 0.75; c.beginPath(); c.arc(RX - 56 - t * 96, SUELO - 4 - t * 22, 5 + t * 10, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  const parpadea = g.hurt > 0 && Math.floor(ahora * 12) % 2 === 0;
  if (!parpadea) renoPersonaje(c, RX, SUELO + g.y, 1, { fase: D / 40, ahora, aire, agachado });
  dibujarNieve(c, nieve);
  textosFlotantes(c, g.pops);
  c.restore();
  if (g.jugando) marcador(c, g);
}

function marcador(c: Ctx, g: Reno) {
  conMarcador(c, (m, w) => {
    pildora(c, m - 200, 190, "PUNTOS", String(puntosReno(g)), "#F5D27A");
    pildora(c, m + 10, 190, "DISTANCIA", metrosReno(g) + " m", "#9FE0B8");
    pildora(c, w - 270, 234, "VIDAS", null, "#FFFFFF");
    for (let i = 0; i < g.vidasTotal; i++) {
      const hx = w - 153 + (i - (g.vidasTotal - 1) / 2) * 38, hy = 82;
      c.fillStyle = i < g.vidas ? "#FF5A5A" : "rgba(179,200,248,0.3)";
      c.beginPath(); c.moveTo(hx, hy + 12);
      c.bezierCurveTo(hx - 22, hy - 4, hx - 10, hy - 18, hx, hy - 7);
      c.bezierCurveTo(hx + 10, hy - 18, hx + 22, hy - 4, hx, hy + 12); c.fill();
    }
  });
  cuentaAtras(c, g.cuenta, 500);
}

function capa(c: Ctx, off: number, base: number, amp: number, per: number, col: string) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, SUELO);
  for (let x = 0; x <= VISTA.ancho; x += 20) c.lineTo(x, base - Math.sin((x + off) / per) * amp - Math.sin((x + off) / 71) * 6);
  c.lineTo(VISTA.ancho, SUELO); c.fill();
}
function baston(c: Ctx, x: number, y0: number, ahora: number) {
  const y = y0 + Math.sin(ahora * 5 + x / 50) * 5;
  c.save(); c.translate(x, y); c.rotate(0.15);
  const trazo = () => { c.beginPath(); c.moveTo(0, 28); c.lineTo(0, -10); c.arc(-11, -10, 11, 0, Math.PI, true); c.stroke(); };
  c.lineCap = "round";
  c.lineWidth = 17; c.strokeStyle = "rgba(8,21,64,0.25)"; trazo();
  c.lineWidth = 13; c.strokeStyle = "#FFFFFF"; trazo();
  c.strokeStyle = "#E23B3B"; c.setLineDash([7, 8]); c.lineCap = "butt"; trazo(); c.setLineDash([]);
  c.restore();
  c.fillStyle = "#FFFFFF"; c.globalAlpha = 0.5 + 0.5 * Math.sin(ahora * 6 + x / 30); destello(c, x + 16, y - 22, 7); c.globalAlpha = 1;
}
function obstaculo(c: Ctx, o: Obst, ahora: number) {
  const x = o.x, b = SUELO + o.y;
  if (o.k === "muneco" || o.k === "regalos") { c.fillStyle = "rgba(8,21,64,0.16)"; c.beginPath(); c.ellipse(x, b + 5, o.w * 0.62, 8, 0, 0, 7); c.fill(); }
  if (o.k === "muneco") {
    // brazos de rama
    c.strokeStyle = "#6E4428"; c.lineWidth = 5; c.lineCap = "round";
    c.beginPath(); c.moveTo(x - 26, b - 56); c.lineTo(x - 54, b - 78); c.moveTo(x - 44, b - 70); c.lineTo(x - 50, b - 88);
    c.moveTo(x + 26, b - 56); c.lineTo(x + 54, b - 76); c.moveTo(x + 44, b - 68); c.lineTo(x + 56, b - 66); c.stroke();
    // cuerpo y cabeza con sombra
    for (const [cy, r] of [[b - 34, 36], [b - 88, 26]]) {
      c.fillStyle = "#DCE6FC"; c.beginPath(); c.arc(x, cy, r, 0, 7); c.fill();
      c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x - r * 0.12, cy - r * 0.12, r * 0.86, 0, 7); c.fill();
    }
    // bufanda
    c.fillStyle = "#2A7048"; rr(c, x - 27, b - 70, 54, 12, 6); c.fill();
    rr(c, x + 8, b - 66, 12, 30, 5); c.fill();
    c.fillStyle = "#F5D27A"; c.fillRect(x + 8, b - 44, 12, 4);
    // sombrero
    c.fillStyle = "#0D2160"; rr(c, x - 26, b - 122, 52, 9, 4); c.fill(); rr(c, x - 16, b - 152, 32, 34, 5); c.fill();
    c.fillStyle = "#C93A3A"; c.fillRect(x - 16, b - 130, 32, 7);
    // cara
    c.fillStyle = "#081540"; c.beginPath(); c.arc(x - 9, b - 94, 3.6, 0, 7); c.arc(x + 9, b - 94, 3.6, 0, 7); c.fill();
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x - 10 + i * 5, b - 77 + Math.sin((i / 4) * Math.PI) * 4, 1.8, 0, 7); c.fill(); }
    c.fillStyle = "rgba(255,110,110,0.4)"; c.beginPath(); c.arc(x - 16, b - 85, 4.5, 0, 7); c.arc(x + 16, b - 85, 4.5, 0, 7); c.fill();
    c.fillStyle = "#E07B39"; c.beginPath(); c.moveTo(x, b - 90); c.lineTo(x - 24, b - 84); c.lineTo(x, b - 82); c.fill();
    c.fillStyle = "#081540"; for (const yy of [b - 44, b - 28]) { c.beginPath(); c.arc(x - 2, yy, 4, 0, 7); c.fill(); }
  } else if (o.k === "regalos") {
    const cols = ["#C93A3A", "#1D50DB", "#2A7048", "#E2BC6F"], i0 = o.w > 100 ? 0 : 2;
    regalo(c, x - o.w / 4, b, o.w / 2, o.h * 0.62, cols[i0]);
    regalo(c, x + o.w / 4, b, o.w / 2 - 6, o.h * 0.5, cols[(i0 + 1) & 3]);
    regalo(c, x, b - o.h * 0.6, o.w * 0.42, o.h * 0.36, cols[(i0 + 2) & 3]);
  } else if (o.k === "esfera") {
    const top = b - o.h, r = o.h / 2 - 2;
    c.strokeStyle = "#E2BC6F"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, -30); c.lineTo(x, top); c.stroke();
    c.save(); c.translate(x, top + 2); c.rotate(Math.sin(ahora * 3 + x / 90) * 0.12);
    c.fillStyle = "#E2BC6F"; rr(c, -9, -6, 18, 14, 3); c.fill();
    const cy = o.h / 2 - 2;
    c.fillStyle = "rgba(201,58,58,0.22)"; c.beginPath(); c.arc(0, cy, r + 9, 0, 7); c.fill();
    c.fillStyle = "#C93A3A"; c.beginPath(); c.arc(0, cy, r, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(0, cy, r, 0, 7); c.clip();
    c.fillStyle = "rgba(0,0,0,0.18)"; c.beginPath(); c.arc(10, cy + 10, r, 0, 7); c.fill();
    c.fillStyle = "#F5D27A"; c.fillRect(-r, cy - 5, r * 2, 10);
    c.fillStyle = "#FFFFFF"; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * 13, cy, 2.6, 0, 7); c.fill(); }
    c.restore();
    c.fillStyle = "rgba(255,255,255,0.6)"; c.beginPath(); c.ellipse(-r * 0.4, cy - r * 0.45, 8, 5, -0.6, 0, 7); c.fill();
    c.restore();
  } else cuervo(c, x, b - o.h / 2, ahora, 16);
}
