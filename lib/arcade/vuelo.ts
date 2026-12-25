import { ARCADE, VISTA, type Pop, type Rnd } from "./config";

/**
 * Vuelo de Papá Noel: reglas puras, sin canvas ni DOM.
 * Velocidades en unidades «por cuadro a 60 fps», como la maqueta: f = dt × 60.
 */
export const VUELO = {
  xMin: 60, xMax: 1180, yMin: 150, yMax: 600,
  velInicial: 4.2, velPorSegundo: 0.05, velMax: 9, velDemo: 2.2, velDedo: 20,
  dulce: 100, reloj: 5, tiempoMax: 99, chimenea: 300, chimeneaRepetida: 50, techo: 20,
  nube: 5, cuervo: 150, esperaRegalo: 0.45, invulnerable: 1.2,
};

export type Casa = { x: number; w: number; h: number; body: string; roof: string; chim: number; done: boolean; win: boolean[] };
export type Item = { k: "dulce" | "reloj" | "nube" | "cuervo"; x: number; y: number; r: number; a: number; base?: number; gone?: boolean; tocada?: boolean };
export type Caida = { x: number; y: number; vy: number; rot: number; color: string; gone?: boolean };
export type EntradaVuelo = { arriba: boolean; abajo: boolean; izq: boolean; der: boolean; soltar: boolean; /** Sitio al que va el trineo cuando se maneja con el dedo. */ meta?: { x: number; y: number } | null };
export type Vuelo = {
  jugando: boolean; cuenta: number; t: number; time: number; score: number; gifts: number; candy: number;
  speed: number; scroll: number; px: number; py: number; vx: number; vy: number; hurt: number; shake: number;
  casas: Casa[]; arboles: { x: number; h: number }[]; items: Item[]; drops: Caida[]; pops: Pop[];
  spawn: { dulce: number; reloj: number; nube: number; cuervo: number }; dropCd: number;
  /** Se llena al terminar la partida. */
  final: { puntos: number; regalos: number; dulces: number } | null;
};

const PALETA = [["#C93A3A", "#7E1F1F"], ["#1D50DB", "#0D2160"], ["#2A7048", "#174A2D"], ["#E2BC6F", "#9C6B2E"], ["#7A4FC9", "#43277E"], ["#E07B39", "#8A4214"]];
const COLORES_REGALO = ["#C93A3A", "#2A7048", "#1D50DB", "#E2BC6F"];
const entre = (rnd: Rnd, a: number, b: number) => a + rnd() * (b - a);

export function nuevaCasa(x: number, rnd: Rnd): Casa {
  const c = PALETA[Math.floor(rnd() * PALETA.length) % PALETA.length];
  return { x, w: entre(rnd, 190, 290), h: entre(rnd, 130, 220), body: c[0], roof: c[1], chim: entre(rnd, 0.18, 0.62), done: false, win: [rnd() > 0.25, rnd() > 0.35] };
}

export function geomCasa(hs: Casa) {
  const base = ARCADE.alto, top = base - hs.h, roofH = hs.w * 0.36;
  const cx = hs.x + hs.w * hs.chim + 20;
  const roofYAt = (x: number) => top - roofH * (1 - Math.abs(x - (hs.x + hs.w / 2)) / (hs.w / 2 + 18));
  return { base, top, roofH, cx, chimTop: roofYAt(cx + 17) - 46, roofYAt };
}

export function nuevoVuelo(jugando: boolean, rnd: Rnd = Math.random, segundos: number = ARCADE.vueloSegundos): Vuelo {
  const g: Vuelo = {
    jugando, cuenta: jugando ? ARCADE.cuenta : 0, t: 0, time: segundos, score: 0, gifts: 0, candy: 0,
    speed: VUELO.velInicial, scroll: 0, px: 330, py: 300, vx: 0, vy: 0, hurt: 0, shake: 0,
    casas: [], arboles: [], items: [], drops: [], pops: [], spawn: { dulce: 0, reloj: 4, nube: 2.5, cuervo: 5 }, dropCd: 0, final: null,
  };
  let x = -40;
  while (x < VISTA.ancho + 400) { const h = nuevaCasa(x, rnd); g.casas.push(h); x += h.w + entre(rnd, 60, 150); }
  for (let i = 0; i < 26; i++) g.arboles.push({ x: i * 90 + entre(rnd, -20, 20), h: entre(rnd, 90, 170) });
  return g;
}

/** Caja del trineo con sus renos, para los choques. */
export const cajaTrineo = (g: Vuelo) => ({ x1: g.px - 60, x2: g.px + 200, y1: g.py - 40, y2: g.py + 34 });

function pop(g: Vuelo, x: number, y: number, text: string, color: string) { g.pops.push({ x, y, text, color, life: 1.1 }); }

function soltar(g: Vuelo, rnd: Rnd) {
  if (g.dropCd > 0) return;
  g.dropCd = VUELO.esperaRegalo;
  g.drops.push({ x: g.px + 40, y: g.py + 10, vy: 1.5, rot: 0, color: COLORES_REGALO[Math.floor(rnd() * 4) % 4] });
}

function terminar(g: Vuelo) {
  g.time = 0;
  g.final = { puntos: g.score, regalos: g.gifts, dulces: g.candy };
  g.jugando = false; g.hurt = 0;
}

function moverMundo(g: Vuelo, sp: number, f: number, rnd: Rnd) {
  g.scroll += sp * f;
  for (const h of g.casas) h.x -= sp * f;
  for (const t of g.arboles) { t.x -= sp * 0.55 * f; if (t.x < -80) t.x += 26 * 90; }
  while (g.casas.length > 1 && g.casas[0].x + g.casas[0].w < -60) g.casas.shift();
  let ult = g.casas[g.casas.length - 1];
  while (ult.x + ult.w < VISTA.ancho + 300) { const h = nuevaCasa(ult.x + ult.w + entre(rnd, 60, 160), rnd); g.casas.push(h); ult = h; }
}

function moverRegalos(g: Vuelo, f: number, puntua: boolean) {
  for (const d of g.drops) {
    d.vy += 0.42 * f; d.y += d.vy * f; d.x -= g.speed * 0.35 * f; d.rot += 0.08 * f;
    for (const h of g.casas) {
      if (d.x < h.x - 20 || d.x > h.x + h.w + 20) continue;
      const G = geomCasa(h);
      if (Math.abs(d.x - (G.cx + 17)) < 34 && d.y > G.chimTop - 10 && d.y < G.chimTop + 30) {
        d.gone = true;
        if (!puntua) break;
        if (!h.done) { h.done = true; g.gifts++; g.score += VUELO.chimenea; pop(g, G.cx + 17, G.chimTop - 30, "¡Entregado! +300", "#FFFFFF"); }
        else { g.score += VUELO.chimeneaRepetida; pop(g, G.cx + 17, G.chimTop - 30, "+50", "#FFFFFF"); }
        break;
      }
      if (d.y > G.roofYAt(d.x) + 6) {
        d.gone = true;
        if (puntua) { g.score += VUELO.techo; pop(g, d.x, d.y - 24, "Casi +20", "#DCE6FC"); }
        break;
      }
    }
    if (d.y > ARCADE.alto) d.gone = true;
  }
  g.drops = g.drops.filter((d) => !d.gone);
}

/** Avanza el juego dt segundos (dt ≤ 1/60 para que la física sea estable). */
export function stepVuelo(g: Vuelo, ent: EntradaVuelo, dt: number, rnd: Rnd = Math.random): void {
  const f = dt * 60;
  for (const p of g.pops) { p.y -= 1.2 * f; p.life -= dt; }
  if (g.pops.length) g.pops = g.pops.filter((p) => p.life > 0);
  g.shake = Math.max(0, g.shake - dt);

  if (!g.jugando) {
    // demostración de fondo: el trineo pasea solo y lo que quedó en el aire sale de la pantalla
    g.t += dt;
    moverMundo(g, VUELO.velDemo, f, rnd);
    const k = Math.min(1, 0.04 * f);
    g.px += (560 + Math.sin(g.t * 0.6) * 240 - g.px) * k;
    g.py += (300 + Math.sin(g.t * 1.3) * 70 - g.py) * k;
    for (const it of g.items) { it.x -= VUELO.velMax * f; it.a += dt * 3; }
    g.items = g.items.filter((it) => it.x > -140);
    if (g.drops.length) moverRegalos(g, f, false);
    return;
  }
  if (g.cuenta > 0) { g.cuenta -= dt; return; } // durante el 3-2-1 el mundo no avanza

  g.t += dt; g.time -= dt;
  g.speed = Math.min(VUELO.velMax, VUELO.velInicial + g.t * VUELO.velPorSegundo);
  g.dropCd = Math.max(0, g.dropCd - dt); g.hurt = Math.max(0, g.hurt - dt);
  if (g.time <= 0) { terminar(g); return; }
  moverMundo(g, g.speed, f, rnd);

  // trineo con inercia
  const acc = 1.15 * f;
  if (ent.arriba) g.vy -= acc;
  if (ent.abajo) g.vy += acc;
  if (ent.izq) g.vx -= acc;
  if (ent.der) g.vx += acc;
  if (ent.meta) { // con el dedo: va hacia donde se lo lleva, con tope de velocidad
    const tope = (v: number) => Math.max(-VUELO.velDedo, Math.min(VUELO.velDedo, v));
    g.vx = tope((ent.meta.x - g.px) * 0.28); g.vy = tope((ent.meta.y - g.py) * 0.28);
  }
  const roce = ent.meta ? 1 : Math.pow(0.86, f);
  g.vx *= roce; g.vy *= roce;
  g.px = Math.max(VUELO.xMin, Math.min(VUELO.xMax, g.px + g.vx * f));
  g.py = Math.max(VUELO.yMin, Math.min(VUELO.yMax, g.py + g.vy * f));
  if (ent.soltar) soltar(g, rnd);

  // lo que aparece por la derecha
  const S = g.spawn;
  S.dulce -= dt; S.reloj -= dt; S.nube -= dt; S.cuervo -= dt;
  if (S.dulce <= 0) { S.dulce = entre(rnd, 0.45, 0.9); g.items.push({ k: "dulce", x: VISTA.ancho + 80, y: entre(rnd, 170, 590), r: 24, a: entre(rnd, 0, 6) }); }
  if (S.reloj <= 0) { S.reloj = entre(rnd, 5, 8); g.items.push({ k: "reloj", x: VISTA.ancho + 80, y: entre(rnd, 180, 560), r: 28, a: 0 }); }
  if (S.nube <= 0) { S.nube = Math.max(1.4, entre(rnd, 2.6, 4) - g.t * 0.02); g.items.push({ k: "nube", x: VISTA.ancho + 120, y: entre(rnd, 170, 520), r: 62, a: 0 }); }
  if (S.cuervo <= 0) { S.cuervo = Math.max(1.6, entre(rnd, 3.5, 5.5) - g.t * 0.03); const y = entre(rnd, 190, 580); g.items.push({ k: "cuervo", x: VISTA.ancho + 100, y, r: 30, a: entre(rnd, 0, 6), base: y }); }

  const hb = cajaTrineo(g);
  for (const it of g.items) {
    const mul = it.k === "cuervo" ? 1.6 : it.k === "nube" ? 0.85 : 1;
    it.x -= g.speed * mul * f; it.a += dt * 3;
    if (it.k === "cuervo") it.y = (it.base ?? it.y) + Math.sin(it.a * 1.4) * 34;
    if (it.k === "dulce") it.y += Math.sin(it.a) * 0.5 * f;
    const cx = Math.max(hb.x1, Math.min(hb.x2, it.x)), cy = Math.max(hb.y1, Math.min(hb.y2, it.y));
    const r = it.k === "nube" ? it.r * 0.7 : it.r;
    if (it.gone || (it.x - cx) ** 2 + (it.y - cy) ** 2 >= r * r) continue;
    if (it.k === "dulce") { it.gone = true; g.score += VUELO.dulce; g.candy++; pop(g, it.x, it.y - 20, "+100", "#F5D27A"); }
    else if (it.k === "reloj") { it.gone = true; g.time = Math.min(VUELO.tiempoMax, g.time + VUELO.reloj); pop(g, it.x, it.y - 20, "+5 s", "#9FE0B8"); }
    else if (g.hurt <= 0 && it.k === "nube" && !it.tocada) { it.tocada = true; /* cada nube quita tiempo una sola vez */ g.hurt = VUELO.invulnerable; g.shake = 0.4; g.time = Math.max(0, g.time - VUELO.nube); pop(g, g.px + 60, g.py - 60, "−5 s", "#FFB4B4"); }
    else if (g.hurt <= 0 && it.k === "cuervo") { it.gone = true; g.hurt = VUELO.invulnerable; g.shake = 0.35; g.score = Math.max(0, g.score - VUELO.cuervo); pop(g, g.px + 60, g.py - 60, "−150", "#FFB4B4"); }
  }
  g.items = g.items.filter((it) => !it.gone && it.x > -140);
  moverRegalos(g, f, true);
  if (g.time <= 0) terminar(g);
}
