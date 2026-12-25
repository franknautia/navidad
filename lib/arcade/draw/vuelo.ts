import { geomCasa, type Vuelo, type Casa } from "../vuelo";
import { VISTA } from "../config";
import { F, rr, conMarcador, pildora, cuentaAtras, textosFlotantes, dibujarNieve, cuervo, sacudida, estrellas, luna, montanas, pino, regalo, destello, renoPersonaje, azar, type Ctx, type Copo } from "./comun";
import { MARCA } from "@/lib/marca";

/** Cielo. En la versión verde es azul noche, para separarse de los cerros y las casas. */
const CIELO = MARCA.nautia ? ["#030C1D", "#08284A", "#155A86"] : ["#081540", "#123086", "#3A63D8"];

export function dibujarVuelo(c: Ctx, g: Vuelo, nieve: Copo[], ahora: number) {
  c.save();
  if (g.shake > 0) c.translate(sacudida(g.shake, 16), sacudida(g.shake, 16));
  const sky = c.createLinearGradient(0, 0, 0, 900);
  CIELO.forEach((col, i) => sky.addColorStop([0, 0.55, 1][i], col));
  c.fillStyle = sky; c.fillRect(-40, -40, VISTA.ancho + 80, 980);
  estrellas(c, 100, g.scroll * 0.01, ahora, 430);
  luna(c, VISTA.ancho - 420, 200, 70);
  // nubes lejanas
  const L = (Math.ceil(VISTA.ancho / 330) + 1) * 330;
  for (let k = 0; k < Math.ceil(VISTA.ancho / 330) + 1; k++) {
    const x = (((k * 330 - g.scroll * 0.06) % L) + L) % L - 190, y = 120 + azar(k + 5) * 260, e = 0.7 + azar(k + 2) * 0.7;
    c.fillStyle = "rgba(255,255,255,0.07)"; c.beginPath(); // un solo trazo: los círculos no se marcan entre sí
    for (const [dx, dy, r] of [[-60, 10, 34], [-20, -8, 46], [34, 0, 40], [78, 12, 28]]) { c.moveTo(x + dx * e + r * e, y + dy * e); c.arc(x + dx * e, y + dy * e, r * e, 0, 7); }
    c.fill();
  }
  montanas(c, g.scroll * 0.08, 700, 260, "#1A3FA8", 340);
  if (MARCA.nautia) { c.fillStyle = "#1A3FA8"; c.fillRect(-20, 699, VISTA.ancho + 40, 80); } // pie de los cerros: que no asome el cielo
  // colinas lejanas
  c.fillStyle = "#123086"; c.beginPath(); c.moveTo(0, 900);
  for (let x = 0; x <= VISTA.ancho; x += 40) { const wx = x + g.scroll * 0.15; c.lineTo(x, 660 - Math.sin(wx / 260) * 46 - Math.sin(wx / 97) * 14); }
  c.lineTo(VISTA.ancho, 900); c.fill();
  for (const t of g.arboles) pino(c, t.x, 770, t.h, "#143F27");
  for (const h of g.casas) if (h.x < VISTA.ancho + 40 && h.x + h.w > -40) casa(c, h, ahora);
  // nieve del suelo, con montículos que avanzan
  c.fillStyle = "#EAF1FF"; c.beginPath(); c.moveTo(-40, 940);
  for (let x = -40; x <= VISTA.ancho + 40; x += 40) c.lineTo(x, 874 - Math.sin((x + g.scroll) / 130) * 7 - Math.sin((x + g.scroll) / 47) * 3);
  c.lineTo(VISTA.ancho + 40, 940); c.fill();
  for (const it of g.items) {
    if (it.k === "dulce") dulce(c, it.x, it.y, it.a);
    else if (it.k === "reloj") reloj(c, it.x, it.y, ahora);
    else if (it.k === "nube") nube(c, it.x, it.y, ahora);
    else cuervo(c, it.x, it.y, ahora);
  }
  for (const d of g.drops) regalo(c, d.x, d.y + 15, 30, 30, d.color, d.rot);
  const parpadea = g.hurt > 0 && Math.floor(ahora * 12) % 2 === 0;
  if (!parpadea) trineo(c, g.px, g.py, ahora);
  dibujarNieve(c, nieve);
  textosFlotantes(c, g.pops);
  c.restore();
  if (g.jugando) marcador(c, g);
}

function marcador(c: Ctx, g: Vuelo) {
  const t = Math.ceil(g.time);
  const rojo = g.time < 10; // últimos 10 segundos en rojo
  conMarcador(c, (m, w) => {
    pildora(c, m - 200, 190, "TIEMPO", `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, rojo ? "#FF7A7A" : "#9FE0B8", rojo ? "#FF7A7A" : "#FFFFFF");
    pildora(c, m + 10, 190, "PUNTOS", String(g.score), "#F5D27A");
    pildora(c, w - 270, 234, "REGALOS ENTREGADOS", String(g.gifts), "#FFFFFF");
  });
  cuentaAtras(c, g.cuenta, 520);
}

function casa(c: Ctx, h: Casa, ahora: number) {
  const G = geomCasa(h), x = h.x, w = h.w;
  // chimenea de ladrillo
  const chB = G.roofYAt(G.cx + 17) + 20;
  c.fillStyle = "#6B4032"; c.fillRect(G.cx, G.chimTop, 34, chB - G.chimTop);
  c.fillStyle = "rgba(0,0,0,0.2)"; c.fillRect(G.cx + 22, G.chimTop, 12, chB - G.chimTop);
  c.strokeStyle = "rgba(0,0,0,0.22)"; c.lineWidth = 2; c.beginPath();
  for (let y = G.chimTop + 22; y < chB - 14; y += 11) { c.moveTo(G.cx, y); c.lineTo(G.cx + 34, y); }
  c.stroke();
  c.fillStyle = "#8A5646"; rr(c, G.cx - 5, G.chimTop, 44, 13, 3); c.fill();
  c.fillStyle = "#FFFFFF"; rr(c, G.cx - 8, G.chimTop - 8, 50, 13, 6.5); c.fill();
  if (!h.done) {
    // pendiente: aro dorado que late y flecha que baja
    const a = 0.5 + 0.4 * Math.sin(ahora * 5 + h.w), sube = Math.sin(ahora * 5 + h.w) * 4;
    c.fillStyle = `rgba(245,210,122,${a * 0.2})`; c.beginPath(); c.arc(G.cx + 17, G.chimTop - 30, 34, 0, 7); c.fill();
    c.strokeStyle = `rgba(245,210,122,${a})`; c.lineWidth = 4;
    c.beginPath(); c.arc(G.cx + 17, G.chimTop - 30, 27, 0, 7); c.stroke();
    c.fillStyle = `rgba(245,210,122,${Math.min(1, a + 0.2)})`;
    c.beginPath(); c.moveTo(G.cx + 6, G.chimTop - 40 + sube); c.lineTo(G.cx + 28, G.chimTop - 40 + sube); c.lineTo(G.cx + 17, G.chimTop - 22 + sube); c.fill();
  } else {
    // entregada: sale humo y un corazón
    for (let i = 0; i < 4; i++) { const t = (ahora * 0.5 + i / 4) % 1; c.fillStyle = `rgba(234,241,255,${0.6 * (1 - t)})`; c.beginPath(); c.arc(G.cx + 17 + Math.sin(ahora * 2 + i * 2) * 8 - t * 26, G.chimTop - 14 - t * 80, 9 + t * 14, 0, 7); c.fill(); }
  }
  // pared
  c.fillStyle = h.body; c.fillRect(x, G.top, w, h.h);
  c.fillStyle = "rgba(0,0,0,0.13)"; c.fillRect(x + w * 0.8, G.top, w * 0.2, h.h);
  c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(x, G.top, w, 16);
  c.strokeStyle = "rgba(0,0,0,0.08)"; c.lineWidth = 2; c.beginPath();
  for (let y = G.top + 34; y < 880; y += 22) { c.moveTo(x, y); c.lineTo(x + w, y); }
  c.stroke();
  // techo con nieve y gotas
  c.fillStyle = h.roof; c.beginPath(); c.moveTo(x - 18, G.top + 4); c.lineTo(x + w / 2, G.top - G.roofH); c.lineTo(x + w + 18, G.top + 4); c.fill();
  c.fillStyle = "rgba(255,255,255,0.08)"; c.beginPath(); c.moveTo(x - 18, G.top + 4); c.lineTo(x + w / 2, G.top - G.roofH); c.lineTo(x + w / 2, G.top + 4); c.fill();
  // ventanita del desván
  c.fillStyle = "#F5D27A"; c.beginPath(); c.arc(x + w / 2, G.top - G.roofH * 0.38, 13, 0, 7); c.fill();
  c.strokeStyle = h.roof; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w / 2 - 13, G.top - G.roofH * 0.38); c.lineTo(x + w / 2 + 13, G.top - G.roofH * 0.38); c.moveTo(x + w / 2, G.top - G.roofH * 0.38 - 13); c.lineTo(x + w / 2, G.top - G.roofH * 0.38 + 13); c.stroke();
  c.strokeStyle = "#FFFFFF"; c.lineWidth = 15; c.lineJoin = "round"; c.lineCap = "round";
  c.beginPath(); c.moveTo(x - 14, G.top + 1); c.lineTo(x + w / 2, G.top - G.roofH + 1); c.lineTo(x + w + 14, G.top + 1); c.stroke();
  c.strokeStyle = "#C9D8F5"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x - 12, G.top + 8); c.lineTo(x + w / 2, G.top - G.roofH + 9); c.lineTo(x + w + 12, G.top + 8); c.stroke();
  c.fillStyle = "#FFFFFF";
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + w * (0.08 + i * 0.17), G.top + 9, 5 + (i % 2) * 3, 0, Math.PI); c.fill(); }
  // ventanas con marco y nieve en el alféizar
  const wy = G.top + h.h * 0.24, ww = Math.min(48, w * 0.19);
  [x + w * 0.14, x + w * 0.64].forEach((wx, i) => {
    if (h.win[i]) { const gl = c.createRadialGradient(wx + ww / 2, wy + ww / 2, ww * 0.3, wx + ww / 2, wy + ww / 2, ww * 1.5); gl.addColorStop(0, "rgba(245,210,122,0.38)"); gl.addColorStop(1, "rgba(245,210,122,0)"); c.fillStyle = gl; c.fillRect(wx - ww, wy - ww, ww * 3, ww * 3); }
    c.fillStyle = "#FFFFFF"; rr(c, wx - 5, wy - 5, ww + 10, ww + 10, 5); c.fill();
    c.fillStyle = h.win[i] ? "#F5D27A" : "#0D2160"; c.fillRect(wx, wy, ww, ww);
    if (h.win[i]) { c.fillStyle = "#FFE9A8"; c.fillRect(wx, wy, ww, ww * 0.4); }
    c.fillStyle = "#FFFFFF"; c.fillRect(wx + ww / 2 - 2, wy, 4, ww); c.fillRect(wx, wy + ww / 2 - 2, ww, 4);
    rr(c, wx - 9, wy + ww + 2, ww + 18, 9, 4.5); c.fill();
  });
  // puerta con corona
  const dx = x + w * 0.41;
  c.fillStyle = "#FFFFFF"; rr(c, dx - 5, 900 - 85, 52, 85, 12); c.fill();
  c.fillStyle = "#4A2C1E"; rr(c, dx, 900 - 80, 42, 80, 9); c.fill();
  c.fillStyle = "rgba(255,255,255,0.1)"; rr(c, dx + 6, 900 - 72, 30, 28, 5); c.fill(); rr(c, dx + 6, 900 - 38, 30, 16, 5); c.fill();
  c.fillStyle = "#F5D27A"; c.beginPath(); c.arc(dx + 34, 900 - 46, 3.5, 0, 7); c.fill();
  c.strokeStyle = "#2A7048"; c.lineWidth = 7; c.beginPath(); c.arc(dx + 21, 900 - 60, 10, 0, 7); c.stroke();
  c.fillStyle = "#C93A3A"; c.beginPath(); c.arc(dx + 21, 900 - 50, 4.5, 0, 7); c.fill();
  // luces colgadas
  const cols = ["#C93A3A", "#F5D27A", "#2A9D5C", "#4A73E6"], ly = G.top + 20;
  c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 4, ly);
  for (let i = 0; i < 4; i++) c.quadraticCurveTo(x + 4 + (i + 0.5) * (w - 8) / 4, ly + 16, x + 4 + (i + 1) * (w - 8) / 4, ly);
  c.stroke();
  for (let i = 0; i < 9; i++) {
    const t = i / 8, yy = ly + 8 * Math.abs(Math.sin(t * 4 * Math.PI)) + 2, xx = x + 6 + t * (w - 12), on = (i + Math.floor(ahora * 3)) % 2 === 0;
    c.fillStyle = cols[i % 4];
    if (on) { c.globalAlpha = 0.3; c.beginPath(); c.arc(xx, yy, 11, 0, 7); c.fill(); c.globalAlpha = 1; }
    c.beginPath(); c.arc(xx, yy, 5, 0, 7); c.fill();
  }
}

function dulce(c: Ctx, x: number, y: number, a: number) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(a) * 0.3);
  c.fillStyle = "#F06FA8";
  c.beginPath(); c.moveTo(-18, 0); c.lineTo(-36, -14); c.lineTo(-36, 14); c.fill();
  c.beginPath(); c.moveTo(18, 0); c.lineTo(36, -14); c.lineTo(36, 14); c.fill();
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill();
  c.strokeStyle = "#E2386F"; c.lineWidth = 5;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 6 + i * 6, i, i + 2.6); c.stroke(); }
  c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.ellipse(-8, -9, 6, 3.5, -0.6, 0, 7); c.fill();
  c.restore();
}
function reloj(c: Ctx, x: number, y: number, ahora: number) {
  const s = 1 + Math.sin(ahora * 6) * 0.06;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = "rgba(159,224,184,0.25)"; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill();
  c.fillStyle = "#E2BC6F"; c.beginPath(); c.arc(0, 0, 28, 0, 7); c.fill();
  c.fillRect(-6, -38, 12, 10);
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill();
  c.strokeStyle = "#0D2160"; c.lineWidth = 4; c.lineCap = "round";
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -14); c.moveTo(0, 0); c.lineTo(Math.cos(ahora * 3) * 12, Math.sin(ahora * 3) * 12); c.stroke();
  c.restore();
}
function nube(c: Ctx, x: number, y: number, ahora: number) {
  c.fillStyle = "#4B5672";
  for (const b of [[-40, 8, 34], [0, -12, 44], [42, 6, 34], [10, 18, 36]]) { c.beginPath(); c.arc(x + b[0], y + b[1], b[2], 0, 7); c.fill(); }
  c.fillStyle = "#5E6A88"; c.beginPath(); c.arc(x - 6, y - 18, 30, 0, 7); c.fill();
  if (Math.floor(ahora * 4 + x / 200) % 3 === 0) {
    c.fillStyle = "#FFE066";
    c.beginPath(); c.moveTo(x + 4, y + 30); c.lineTo(x - 14, y + 66); c.lineTo(x, y + 64); c.lineTo(x - 10, y + 96); c.lineTo(x + 18, y + 54); c.lineTo(x + 4, y + 56); c.closePath(); c.fill();
  }
}
function trineo(c: Ctx, x: number, y0: number, ahora: number) {
  const y = y0 + Math.sin(ahora * 4) * 4;
  const y1 = y + Math.sin(ahora * 10) * 3, y2 = y - 6 + Math.sin(ahora * 10 + 1.2) * 3;
  // estela de destellos
  for (let i = 0; i < 9; i++) {
    const t = (ahora * 1.6 + i / 9) % 1;
    c.fillStyle = i % 3 ? "#F5D27A" : "#FFFFFF"; c.globalAlpha = (1 - t) * 0.9;
    destello(c, x - 84 - t * 170, y + 24 + Math.sin(i * 2.4 + ahora * 3) * 14 - t * 10, 9 * (1 - t) + 2);
  }
  c.globalAlpha = 1;
  // riendas y renos
  c.strokeStyle = "#E2BC6F"; c.lineWidth = 3; c.lineCap = "round";
  c.beginPath(); c.moveTo(x + 44, y - 22); c.quadraticCurveTo(x + 90, y - 6, x + 132, y1 - 12); c.lineTo(x + 224, y2 - 12); c.stroke();
  renoPersonaje(c, x + 216, y2 + 38, 0.6, { fase: ahora * 9 + 1.2, ahora, nariz: true });
  renoPersonaje(c, x + 124, y1 + 38, 0.6, { fase: ahora * 9, ahora, nariz: false, bufanda: "#2A7048" });
  // saco con regalos
  regalo(c, x - 34, y - 52, 24, 22, "#2A7048", -0.25); regalo(c, x - 60, y - 44, 20, 18, "#1D50DB", 0.3); regalo(c, x - 16, y - 46, 18, 16, "#E2BC6F", 0.2);
  c.fillStyle = "#8D5A3B"; c.beginPath(); c.ellipse(x - 44, y - 28, 34, 30, -0.25, 0, 7); c.fill();
  c.fillStyle = "rgba(0,0,0,0.16)"; c.beginPath(); c.ellipse(x - 34, y - 20, 22, 22, -0.25, 0, 7); c.fill();
  c.strokeStyle = "#E2BC6F"; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 66, y - 48); c.quadraticCurveTo(x - 44, y - 40, x - 20, y - 50); c.stroke();
  // Papá Noel: cuerpo, cinturón y brazo
  c.fillStyle = "#C93A3A"; c.beginPath(); c.ellipse(x + 6, y - 30, 29, 32, 0, 0, 7); c.fill();
  c.fillStyle = "#FFFFFF"; c.fillRect(x + 1, y - 60, 10, 54);
  c.fillStyle = "#1B1B2E"; c.fillRect(x - 22, y - 28, 57, 9);
  c.fillStyle = "#F5D27A"; rr(c, x - 1, y - 31, 14, 15, 3); c.fill();
  c.strokeStyle = "#C93A3A"; c.lineWidth = 12; c.beginPath(); c.moveTo(x + 20, y - 42); c.lineTo(x + 42, y - 24); c.stroke();
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x + 39, y - 27, 7.5, 0, 7); c.fill();
  c.fillStyle = "#1B1B2E"; c.beginPath(); c.arc(x + 46, y - 21, 7, 0, 7); c.fill();
  // cabeza, barba y gorro
  const cx = x + 12, cy = y - 72;
  c.fillStyle = "#F1C9A5"; c.beginPath(); c.arc(cx, cy, 19, 0, 7); c.fill();
  c.fillStyle = "#FFFFFF";
  c.beginPath(); c.moveTo(cx - 19, cy - 2); c.quadraticCurveTo(cx - 20, cy + 30, cx + 4, cy + 34); c.quadraticCurveTo(cx + 26, cy + 30, cx + 21, cy + 2); c.quadraticCurveTo(cx + 6, cy + 12, cx - 19, cy - 2); c.fill();
  c.beginPath(); c.ellipse(cx + 5, cy + 8, 9, 5, 0.3, 0, 7); c.ellipse(cx + 17, cy + 7, 8, 5, -0.3, 0, 7); c.fill();
  c.fillStyle = "#F0A08C"; c.beginPath(); c.arc(cx + 12, cy + 3, 4.5, 0, 7); c.fill();
  c.fillStyle = "rgba(255,110,110,0.45)"; c.beginPath(); c.arc(cx + 1, cy + 3, 4.5, 0, 7); c.fill();
  c.fillStyle = "#081540"; c.beginPath(); c.arc(cx + 6, cy - 4, 2.8, 0, 7); c.arc(cx + 16, cy - 4, 2.6, 0, 7); c.fill();
  const cae = Math.sin(ahora * 7) * 4;
  c.fillStyle = "#C93A3A"; c.beginPath(); c.moveTo(cx - 19, cy - 10); c.quadraticCurveTo(cx - 6, cy - 44, cx - 40, cy - 30 + cae); c.quadraticCurveTo(cx - 10, cy - 22, cx + 20, cy - 10); c.fill();
  c.fillStyle = "#FFFFFF"; rr(c, cx - 22, cy - 17, 45, 12, 6); c.fill();
  c.beginPath(); c.arc(cx - 41, cy - 30 + cae, 8.5, 0, 7); c.fill();
  // trineo
  c.fillStyle = "#B32F2F";
  c.beginPath(); c.moveTo(x - 76, y - 38); c.quadraticCurveTo(x - 84, y + 14, x - 40, y + 18); c.lineTo(x + 60, y + 18); c.quadraticCurveTo(x + 88, y + 10, x + 80, y - 22);
  c.quadraticCurveTo(x + 66, y - 6, x + 50, y - 8); c.lineTo(x - 50, y - 8); c.quadraticCurveTo(x - 58, y - 32, x - 76, y - 38); c.fill();
  c.fillStyle = "rgba(0,0,0,0.18)"; c.beginPath(); c.moveTo(x - 72, y + 8); c.quadraticCurveTo(x - 60, y + 18, x - 40, y + 18); c.lineTo(x + 60, y + 18); c.quadraticCurveTo(x + 78, y + 14, x + 82, y + 2); c.quadraticCurveTo(x, y + 14, x - 72, y + 8); c.fill();
  c.strokeStyle = "#F5D27A"; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(x - 76, y - 38); c.quadraticCurveTo(x - 58, y - 32, x - 50, y - 8); c.lineTo(x + 50, y - 8); c.quadraticCurveTo(x + 66, y - 6, x + 80, y - 22); c.stroke();
  c.fillStyle = "#F5D27A"; c.font = `800 ${MARCA.nautia ? 14 : 16}px ${F.pop}`; c.textAlign = "center"; c.fillText(MARCA.nombre.toUpperCase(), x, y + 10);
  // patines
  c.strokeStyle = "#E2BC6F"; c.lineWidth = 5;
  c.beginPath(); c.moveTo(x - 50, y + 18); c.lineTo(x - 50, y + 31); c.moveTo(x + 44, y + 18); c.lineTo(x + 44, y + 31); c.stroke();
  c.beginPath(); c.moveTo(x - 80, y + 31); c.lineTo(x + 82, y + 31); c.quadraticCurveTo(x + 106, y + 28, x + 100, y + 8); c.quadraticCurveTo(x + 98, y + 2, x + 92, y + 6); c.stroke();
}
