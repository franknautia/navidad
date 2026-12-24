import { geomCasa, type Vuelo, type Casa } from "../vuelo";
import { F, rr, pildora, cuentaAtras, textosFlotantes, dibujarNieve, cuervo, sacudida, type Ctx, type Copo } from "./comun";
import { MARCA } from "@/lib/marca";

export function dibujarVuelo(c: Ctx, g: Vuelo, nieve: Copo[], ahora: number) {
  c.save();
  if (g.shake > 0) c.translate(sacudida(g.shake, 16), sacudida(g.shake, 16));
  const sky = c.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, "#081540"); sky.addColorStop(0.55, "#123086"); sky.addColorStop(1, "#3A63D8");
  c.fillStyle = sky; c.fillRect(-40, -40, 1680, 980);
  c.fillStyle = "#FFFFFF";
  for (let i = 0; i < 90; i++) { const x = (i * 197 + 40) % 1600, y = (i * 83) % 420; c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(ahora * 1.5 + i)); c.fillRect(x, y, 2.4, 2.4); }
  c.globalAlpha = 1;
  // luna
  c.fillStyle = "#FFF4D6"; c.beginPath(); c.arc(1180, 210, 70, 0, 7); c.fill();
  c.fillStyle = "rgba(255,244,214,0.12)"; c.beginPath(); c.arc(1180, 210, 120, 0, 7); c.fill();
  // colinas lejanas
  c.fillStyle = "#1A3FA8"; c.beginPath(); c.moveTo(0, 900);
  for (let x = 0; x <= 1600; x += 40) { const wx = x + g.scroll * 0.15; c.lineTo(x, 610 - Math.sin(wx / 260) * 60 - Math.sin(wx / 97) * 18); }
  c.lineTo(1600, 900); c.fill();
  for (const t of g.arboles) arbol(c, t.x, 760, t.h);
  for (const h of g.casas) if (h.x < 1640 && h.x + h.w > -40) casa(c, h, ahora);
  c.fillStyle = "#EAF1FF"; c.fillRect(-40, 880, 1680, 60);
  for (const it of g.items) {
    if (it.k === "dulce") dulce(c, it.x, it.y, it.a);
    else if (it.k === "reloj") reloj(c, it.x, it.y, ahora);
    else if (it.k === "nube") nube(c, it.x, it.y, ahora);
    else cuervo(c, it.x, it.y, ahora);
  }
  for (const d of g.drops) regalo(c, d.x, d.y, 30, d.color, d.rot);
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
  pildora(c, 600, 190, "TIEMPO", `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, rojo ? "#FF7A7A" : "#9FE0B8", rojo ? "#FF7A7A" : "#FFFFFF");
  pildora(c, 810, 190, "PUNTOS", String(g.score), "#F5D27A");
  pildora(c, 1330, 234, "REGALOS ENTREGADOS", String(g.gifts), "#FFFFFF");
  cuentaAtras(c, g.cuenta, 520);
}

function arbol(c: Ctx, x: number, base: number, h: number) {
  c.fillStyle = "#123F2B";
  for (let i = 0; i < 3; i++) { const w = h * (0.62 - i * 0.14), y = base - i * h * 0.28; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x, y - h * 0.48); c.fill(); }
  c.fillStyle = "rgba(234,241,255,0.75)";
  c.beginPath(); c.moveTo(x - 10, base - h * 0.62); c.lineTo(x + 10, base - h * 0.62); c.lineTo(x, base - h * 1.04); c.fill();
}

function casa(c: Ctx, h: Casa, ahora: number) {
  const G = geomCasa(h), x = h.x, w = h.w;
  // chimenea
  c.fillStyle = "#5B3A2E"; c.fillRect(G.cx, G.chimTop, 34, G.roofYAt(G.cx + 17) - G.chimTop + 20);
  c.fillStyle = "#7A4E3D"; c.fillRect(G.cx - 5, G.chimTop, 44, 12);
  c.fillStyle = "#FFFFFF"; rr(c, G.cx - 7, G.chimTop - 7, 48, 12, 6); c.fill();
  if (!h.done) {
    // pendiente: aro dorado que late
    const a = 0.45 + 0.4 * Math.sin(ahora * 5 + h.w);
    c.strokeStyle = `rgba(245,210,122,${a})`; c.lineWidth = 4;
    c.beginPath(); c.arc(G.cx + 17, G.chimTop - 20, 26, 0, 7); c.stroke();
    c.fillStyle = `rgba(245,210,122,${a})`;
    c.beginPath(); c.moveTo(G.cx + 7, G.chimTop - 32); c.lineTo(G.cx + 27, G.chimTop - 32); c.lineTo(G.cx + 17, G.chimTop - 16); c.fill();
  } else {
    // entregada: sale humo
    c.fillStyle = "rgba(234,241,255,0.55)";
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(G.cx + 17 + Math.sin(ahora * 2 + i) * 6 - i * 10, G.chimTop - 18 - i * 22, 10 + i * 4, 0, 7); c.fill(); }
  }
  c.fillStyle = h.body; c.fillRect(x, G.top, w, h.h);
  c.fillStyle = h.roof; c.beginPath(); c.moveTo(x - 18, G.top + 4); c.lineTo(x + w / 2, G.top - G.roofH); c.lineTo(x + w + 18, G.top + 4); c.fill();
  c.strokeStyle = "#FFFFFF"; c.lineWidth = 12; c.lineJoin = "round"; c.lineCap = "round";
  c.beginPath(); c.moveTo(x - 14, G.top + 2); c.lineTo(x + w / 2, G.top - G.roofH + 2); c.lineTo(x + w + 14, G.top + 2); c.stroke();
  c.fillStyle = "#FFFFFF";
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + w * (0.08 + i * 0.17), G.top + 8, 6, 0, Math.PI); c.fill(); }
  // ventanas
  const wy = G.top + h.h * 0.22, ww = Math.min(46, w * 0.18);
  [x + w * 0.16, x + w * 0.62].forEach((wx, i) => {
    c.fillStyle = h.win[i] ? "#F5D27A" : "#0D2160"; c.fillRect(wx, wy, ww, ww);
    c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(wx + ww / 2 - 2, wy, 4, ww); c.fillRect(wx, wy + ww / 2 - 2, ww, 4);
    if (h.win[i]) { c.fillStyle = "rgba(245,210,122,0.18)"; c.fillRect(wx - 10, wy - 10, ww + 20, ww + 20); }
  });
  // puerta con corona
  c.fillStyle = "#3B2418"; rr(c, x + w * 0.42, 900 - 78, 40, 78, 10); c.fill();
  c.fillStyle = "#2A7048"; c.beginPath(); c.arc(x + w * 0.42 + 20, 900 - 92, 12, 0, 7); c.fill();
  c.fillStyle = "#C93A3A"; c.beginPath(); c.arc(x + w * 0.42 + 20, 900 - 80, 4, 0, 7); c.fill();
  // luces
  const cols = ["#C93A3A", "#F5D27A", "#2A9D5C", "#4A73E6"];
  for (let i = 0; i < 9; i++) { c.fillStyle = cols[(i + Math.floor(ahora * 3)) % 4]; c.beginPath(); c.arc(x + 10 + (i * (w - 20)) / 8, G.top + 18 + Math.sin(i) * 3, 5, 0, 7); c.fill(); }
}

function dulce(c: Ctx, x: number, y: number, a: number) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(a) * 0.3);
  c.fillStyle = "#F06FA8";
  c.beginPath(); c.moveTo(-18, 0); c.lineTo(-36, -14); c.lineTo(-36, 14); c.fill();
  c.beginPath(); c.moveTo(18, 0); c.lineTo(36, -14); c.lineTo(36, 14); c.fill();
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill();
  c.strokeStyle = "#E2386F"; c.lineWidth = 5;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 6 + i * 6, i, i + 2.6); c.stroke(); }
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
function regalo(c: Ctx, x: number, y: number, s: number, color: string, rot: number) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = color; c.fillRect(-s / 2, -s / 2, s, s);
  c.fillStyle = "#F5D27A"; c.fillRect(-4, -s / 2, 8, s); c.fillRect(-s / 2, -4, s, 8);
  c.beginPath(); c.ellipse(-7, -s / 2 - 4, 8, 5, -0.5, 0, 7); c.ellipse(7, -s / 2 - 4, 8, 5, 0.5, 0, 7); c.fill();
  c.restore();
}
function renoTiro(c: Ctx, x: number, y: number, ahora: number, guia: boolean, fase: number) {
  const run = Math.sin(ahora * 10 + fase);
  c.strokeStyle = "#6E4428"; c.lineWidth = 6; c.lineCap = "round";
  c.beginPath();
  c.moveTo(x - 22, y + 10); c.lineTo(x - 30 - run * 10, y + 34);
  c.moveTo(x - 12, y + 10); c.lineTo(x - 18 + run * 10, y + 34);
  c.moveTo(x + 16, y + 10); c.lineTo(x + 28 + run * 12, y + 30);
  c.moveTo(x + 24, y + 8); c.lineTo(x + 36 - run * 8, y + 32);
  c.stroke();
  c.fillStyle = "#A0673E"; c.beginPath(); c.ellipse(x, y, 36, 17, -0.08, 0, 7); c.fill();
  c.fillStyle = "#F1DFC8"; c.beginPath(); c.ellipse(x + 4, y + 8, 22, 7, 0, 0, 7); c.fill();
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x - 36, y - 6, 7, 0, 7); c.fill();
  c.fillStyle = "#A0673E"; c.beginPath(); c.moveTo(x + 22, y - 8); c.lineTo(x + 38, y - 34); c.lineTo(x + 48, y - 28); c.lineTo(x + 34, y + 2); c.fill();
  c.beginPath(); c.ellipse(x + 50, y - 34, 16, 11, 0.25, 0, 7); c.fill();
  c.strokeStyle = "#E2BC6F"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(x + 44, y - 44); c.lineTo(x + 36, y - 64); c.lineTo(x + 26, y - 70); c.moveTo(x + 38, y - 58); c.lineTo(x + 46, y - 70);
  c.moveTo(x + 50, y - 44); c.lineTo(x + 56, y - 66); c.lineTo(x + 66, y - 72); c.stroke();
  c.fillStyle = "#081540"; c.beginPath(); c.arc(x + 52, y - 38, 3, 0, 7); c.fill();
  c.fillStyle = guia ? "#FF3B3B" : "#3B2418"; c.beginPath(); c.arc(x + 66, y - 30, guia ? 7 : 5, 0, 7); c.fill();
  if (guia) { c.fillStyle = `rgba(255,80,80,${0.25 + 0.2 * Math.sin(ahora * 8)})`; c.beginPath(); c.arc(x + 66, y - 30, 18, 0, 7); c.fill(); }
  c.fillStyle = "#C93A3A"; c.fillRect(x - 6, y - 16, 10, 32);
  c.fillStyle = "#F5D27A"; c.beginPath(); c.arc(x - 1, y - 18, 4, 0, 7); c.fill();
}
function trineo(c: Ctx, x: number, y0: number, ahora: number) {
  const y = y0 + Math.sin(ahora * 4) * 4;
  // riendas y renos
  c.strokeStyle = "#E2BC6F"; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(x + 40, y - 18); c.quadraticCurveTo(x + 90, y - 4, x + 118, y + Math.sin(ahora * 10) * 3); c.lineTo(x + 210, y - 6 + Math.sin(ahora * 10 + 1.2) * 3); c.stroke();
  renoTiro(c, x + 220, y - 6 + Math.sin(ahora * 10 + 1.2) * 3, ahora, true, 1.2);
  renoTiro(c, x + 128, y + Math.sin(ahora * 10) * 3, ahora, false, 0);
  // saco
  c.fillStyle = "#8D5A3B"; c.beginPath(); c.ellipse(x - 44, y - 34, 30, 34, -0.3, 0, 7); c.fill();
  regalo(c, x - 40, y - 64, 22, "#2A7048", -0.2); regalo(c, x - 62, y - 56, 18, "#1D50DB", 0.3);
  // Papá Noel
  c.fillStyle = "#C93A3A"; c.beginPath(); c.ellipse(x + 4, y - 30, 26, 30, 0, 0, 7); c.fill();
  c.fillStyle = "#F1C9A5"; c.beginPath(); c.arc(x + 12, y - 66, 16, 0, 7); c.fill();
  c.fillStyle = "#FFFFFF"; c.beginPath(); c.moveTo(x - 2, y - 64); c.quadraticCurveTo(x + 14, y - 26, x + 30, y - 62); c.quadraticCurveTo(x + 14, y - 56, x - 2, y - 64); c.fill();
  c.beginPath(); c.ellipse(x + 18, y - 62, 7, 4, 0, 0, 7); c.fill();
  c.fillStyle = "#C93A3A"; c.beginPath(); c.moveTo(x - 4, y - 74); c.quadraticCurveTo(x + 10, y - 110, x - 22, y - 96); c.lineTo(x + 28, y - 74); c.fill();
  c.fillStyle = "#FFFFFF"; rr(c, x - 6, y - 80, 36, 10, 5); c.fill();
  c.beginPath(); c.arc(x - 22, y - 96, 7, 0, 7); c.fill();
  c.fillStyle = "#081540"; c.beginPath(); c.arc(x + 18, y - 70, 2.5, 0, 7); c.fill();
  c.strokeStyle = "#C93A3A"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(x + 18, y - 36); c.lineTo(x + 40, y - 20); c.stroke();
  // trineo
  c.fillStyle = "#B32F2F";
  c.beginPath(); c.moveTo(x - 72, y - 34); c.quadraticCurveTo(x - 80, y + 14, x - 40, y + 18); c.lineTo(x + 60, y + 18); c.quadraticCurveTo(x + 84, y + 10, x + 76, y - 18);
  c.quadraticCurveTo(x + 64, y - 6, x + 50, y - 8); c.lineTo(x - 50, y - 8); c.quadraticCurveTo(x - 58, y - 30, x - 72, y - 34); c.fill();
  c.fillStyle = "#F5D27A"; c.font = `800 ${MARCA.nautia ? 14 : 16}px ${F.pop}`; c.textAlign = "center"; c.fillText(MARCA.nombre.toUpperCase(), x, y + 11);
  // patines
  c.strokeStyle = "#E2BC6F"; c.lineWidth = 5;
  c.beginPath(); c.moveTo(x - 50, y + 18); c.lineTo(x - 50, y + 30); c.moveTo(x + 44, y + 18); c.lineTo(x + 44, y + 30); c.stroke();
  c.beginPath(); c.moveTo(x - 78, y + 30); c.lineTo(x + 80, y + 30); c.quadraticCurveTo(x + 100, y + 28, x + 96, y + 12); c.stroke();
  // estela
  for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(245,210,122,${0.7 - i * 0.11})`; c.beginPath(); c.arc(x - 92 - i * 22, y + 26 + Math.sin(ahora * 8 + i) * 6, 4 - i * 0.5, 0, 7); c.fill(); }
}
