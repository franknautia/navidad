import { ARCADE, VISTA, type Pop, type Rnd } from "./config";

/**
 * Reno saltarín: reglas puras, sin canvas ni DOM.
 * La física usa unidades «por cuadro a 60 fps», como la maqueta: f = dt × 60.
 */
export const SUELO = 760;
export const RX = 280;
export const RENO = {
  salto1: -20, salto2: -17, gravedad: 1.05, gravedadAgachado: 2.4,
  altoDePie: 118, altoAgachado: 62,
  /** Medio ancho de la caja de choque: cubre el cuerpo, no las astas ni la nariz, para que saltar a tiempo sea justo. */
  medioAncho: 54,
  velInicial: 9, velPorSegundo: 0.12, velMax: 21, velDemo: 6,
  pxPorPunto: 10, pxPorMetro: 40, baston: 50, invulnerable: 1.3,
};

export type Obst = { k: "muneco" | "regalos" | "esfera" | "cuervo"; x: number; w: number; h: number; y: number; hit?: boolean };
export type Baston = { x: number; y: number; got?: boolean };
export type EntradaReno = { saltar: boolean; agachar: boolean };
export type Reno = {
  jugando: boolean; cuenta: number; t: number; dist: number; bonus: number; bastones: number;
  vidas: number; vidasTotal: number; speed: number; y: number; vy: number; saltos: number; agachado: boolean;
  hurt: number; shake: number; obs: Obst[]; canes: Baston[]; pops: Pop[]; nextObs: number; nextCane: number;
  /** Se llena al terminar la partida. */
  final: { puntos: number; metros: number; bastones: number } | null;
};

export function nuevoReno(jugando: boolean, vidas: number = ARCADE.renoVidas): Reno {
  return {
    jugando, cuenta: jugando ? ARCADE.cuenta : 0, t: 0, dist: 0, bonus: 0, bastones: 0, vidas, vidasTotal: vidas,
    speed: jugando ? RENO.velInicial : RENO.velDemo, y: 0, vy: 0, saltos: 0, agachado: false, hurt: 0, shake: 0,
    obs: [], canes: [], pops: [], nextObs: 1.2, nextCane: 0.8, final: null,
  };
}

export const puntosReno = (g: Reno) => Math.floor(g.dist / RENO.pxPorPunto) + g.bonus;
export const metrosReno = (g: Reno) => Math.floor(g.dist / RENO.pxPorMetro);
/** Solo se agacha de verdad con las patas en el suelo; en el aire «agacharse» es caer más rápido. */
export const agachadoEnSuelo = (g: Reno) => g.agachado && g.y >= -1;

export function cajaReno(g: Reno) {
  const h = agachadoEnSuelo(g) ? RENO.altoAgachado : RENO.altoDePie;
  return { x1: RX - RENO.medioAncho, x2: RX + RENO.medioAncho, y1: SUELO + g.y - h, y2: SUELO + g.y };
}

function pop(g: Reno, x: number, y: number, text: string, color: string) { g.pops.push({ x, y, text, color, life: 1 }); }

function saltar(g: Reno) {
  if (g.saltos >= 2) return;
  g.vy = g.saltos === 0 ? RENO.salto1 : RENO.salto2;
  g.saltos++;
  if (g.saltos === 2) pop(g, RX + 40, SUELO + g.y - 150, "¡Doble!", "#9FE0B8");
}

function nuevoObstaculo(g: Reno, rnd: Rnd) {
  const r = rnd(), nivel = Math.min(1, g.t / 60);
  let o: Obst;
  if (r < 0.34) o = { k: "muneco", w: 70, h: 120, y: 0, x: VISTA.ancho + 100 };
  else if (r < 0.62) o = { k: "regalos", w: 110, h: 70, y: 0, x: VISTA.ancho + 100 };
  else if (r < 0.85) o = { k: "esfera", w: 70, h: 70, y: -82, x: VISTA.ancho + 100 }; // cuelga: su borde inferior queda a 82 px del suelo
  else o = { k: "cuervo", w: 80, h: 44, y: -96 - rnd() * 40, x: VISTA.ancho + 100 };
  g.obs.push(o);
  if (r < 0.62 && rnd() < 0.25 + nivel * 0.3) g.obs.push({ k: "regalos", w: 90, h: 56, y: 0, x: VISTA.ancho + 230 });
  g.nextObs = Math.max(0.55, 1.1 + rnd() * 0.8 - nivel * 0.6) * (RENO.velInicial / g.speed) * 1.25;
}

function terminar(g: Reno) {
  g.final = { puntos: puntosReno(g), metros: metrosReno(g), bastones: g.bastones };
  g.jugando = false; g.agachado = false; g.speed = RENO.velDemo; g.hurt = 0;
  g.canes = [];
}

/** Avanza el juego dt segundos (dt ≤ 1/60 para que la física sea estable). */
export function stepReno(g: Reno, ent: EntradaReno, dt: number, rnd: Rnd = Math.random): void {
  const f = dt * 60;
  for (const p of g.pops) { p.y -= 1.3 * f; p.life -= dt; }
  if (g.pops.length) g.pops = g.pops.filter((p) => p.life > 0);
  g.shake = Math.max(0, g.shake - dt);

  const enCuenta = g.jugando && g.cuenta > 0;
  if (g.jugando) {
    g.agachado = ent.agachar;
    if (!enCuenta && ent.saltar) saltar(g);
  }
  if (!enCuenta) g.dist += g.speed * f;

  // física del salto
  g.vy += (g.agachado && g.y < 0 ? RENO.gravedadAgachado : RENO.gravedad) * f;
  g.y += g.vy * f;
  if (g.y >= 0) { g.y = 0; g.vy = 0; g.saltos = 0; }

  if (!g.jugando) {
    // demostración de fondo: el reno salta y se agacha solo, sin choques
    g.nextObs -= dt; if (g.nextObs <= 0) nuevoObstaculo(g, rnd);
    let agachar = false;
    for (const o of g.obs) {
      o.x -= g.speed * f;
      const d = o.x - RX;
      if (o.y === 0 && d < 190 && d > 150 && g.y === 0) { g.vy = RENO.salto1; g.saltos = 1; }
      if (o.y < 0 && d < 170 && d > -70) agachar = true;
    }
    g.agachado = agachar && g.y === 0;
    g.obs = g.obs.filter((o) => o.x > -200);
    return;
  }
  if (enCuenta) { g.cuenta -= dt; return; } // durante el 3-2-1 nada avanza hacia el reno

  g.t += dt;
  g.speed = Math.min(RENO.velMax, RENO.velInicial + g.t * RENO.velPorSegundo);
  g.hurt = Math.max(0, g.hurt - dt);

  g.nextObs -= dt; if (g.nextObs <= 0) nuevoObstaculo(g, rnd);
  g.nextCane -= dt;
  if (g.nextCane <= 0) {
    g.nextCane = 0.8 + rnd() * 0.8;
    const alto = [0, 110, 220, 330][Math.floor(rnd() * 4) % 4];
    const n = rnd() < 0.4 ? 3 : 1;
    for (let i = 0; i < n; i++) g.canes.push({ x: VISTA.ancho + 100 + i * 70, y: SUELO - 60 - alto });
  }

  const hb = cajaReno(g), margen = 14;
  for (const o of g.obs) {
    o.x -= g.speed * (o.k === "cuervo" ? 1.25 : 1) * f;
    const top = SUELO + o.y - o.h, bot = SUELO + o.y;
    if (!o.hit && g.hurt <= 0 && o.x - o.w / 2 + margen < hb.x2 && o.x + o.w / 2 - margen > hb.x1 && top + margen < hb.y2 && bot - 6 > hb.y1) {
      o.hit = true; g.vidas--; g.hurt = RENO.invulnerable; g.shake = 0.4;
      pop(g, RX, hb.y1 - 30, g.vidas > 0 ? "¡Auch! −1 vida" : "¡Uy!", "#FFB4B4");
      if (g.vidas <= 0) { terminar(g); return; }
    }
  }
  g.obs = g.obs.filter((o) => o.x > -200);
  for (const cn of g.canes) {
    cn.x -= g.speed * f;
    if (!cn.got && cn.x > hb.x1 - 20 && cn.x < hb.x2 + 20 && cn.y + 26 > hb.y1 && cn.y - 26 < hb.y2) {
      cn.got = true; g.bastones++; g.bonus += RENO.baston; pop(g, cn.x, cn.y - 30, "+50", "#F5D27A");
    }
  }
  g.canes = g.canes.filter((c) => !c.got && c.x > -60);
}
