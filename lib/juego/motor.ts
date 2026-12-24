import { JUEGO, TIPOS, type Tipo } from "./config";

/** El juego se calcula solo en la pantalla grande. Este archivo no toca el navegador. */
export interface Cosa { id: number; tipo: Tipo; x: number; y: number; vy: number; tam: number; rot: number; vr: number }
export interface Resumen { regalos: number; esferas: number; bastones: number; estrellas: number; carbones: number; petardos: number; carambanos: number }
export interface Duende { x: number; dir: -1 | 0 | 1; puntos: number; congeladoHasta: number; protegidoHasta: number; resumen: Resumen }
export interface Partida { t: number; cosas: Cosa[]; duendes: [Duende, Duende]; proxima: number; n: number; fin: boolean; /** A quién le toca el próximo objeto disputado. */ turno: 0 | 1 }
export interface Evento { jugador: 0 | 1; clase: "atrapa" | "golpe" | "congela"; tipo: Tipo; puntos: number }

const CAMPO: Record<Tipo, keyof Resumen> = {
  regalo: "regalos", esfera: "esferas", baston: "bastones", estrella: "estrellas",
  carbon: "carbones", petardo: "petardos", carambano: "carambanos",
};

const duende = (x: number): Duende => ({
  x, dir: 0, puntos: 0, congeladoHasta: -1, protegidoHasta: -1,
  resumen: { regalos: 0, esferas: 0, bastones: 0, estrellas: 0, carbones: 0, petardos: 0, carambanos: 0 },
});

/** El primer objeto disputado se sortea; después se turnan. */
export function nuevaPartida(rnd: () => number = Math.random): Partida {
  return { turno: rnd() < 0.5 ? 0 : 1, t: 0, cosas: [], duendes: [duende(JUEGO.duende.inicio[0]), duende(JUEGO.duende.inicio[1])], proxima: 0.4, n: 0, fin: false };
}

export function sortear(rnd: () => number): Tipo {
  const total = TIPOS.reduce((s, k) => s + JUEGO.objetos[k].frecuencia, 0);
  let r = rnd() * total;
  for (const k of TIPOS) {
    r -= JUEGO.objetos[k].frecuencia;
    if (r < 0) return k;
  }
  return "regalo";
}

export const congelado = (p: Partida, i: 0 | 1) => p.t < p.duendes[i].congeladoHasta;
export const restante = (p: Partida) => Math.max(0, JUEGO.duracion - p.t);

/** Avanza la partida dt segundos y devuelve lo que pasó (atrapó, golpe, congelado). */
export function paso(p: Partida, dt: number, rnd: () => number = Math.random): Evento[] {
  const ev: Evento[] = [];
  if (p.fin) return ev;
  dt = Math.min(dt, JUEGO.duracion - p.t);
  p.t += dt;

  // duendes
  const vel = (JUEGO.duende.maxX - JUEGO.duende.minX) / JUEGO.cruce;
  for (const i of [0, 1] as const) {
    const d = p.duendes[i];
    if (d.dir && !congelado(p, i)) d.x = Math.max(JUEGO.duende.minX, Math.min(JUEGO.duende.maxX, d.x + d.dir * vel * dt));
  }

  // objetos nuevos
  const cada = restante(p) <= JUEGO.tramoFinal ? JUEGO.cadaFinal : JUEGO.cadaInicio;
  p.proxima -= dt;
  while (p.proxima <= 0) {
    p.proxima += cada;
    const tipo = sortear(rnd);
    const tam = tipo === "estrella" ? JUEGO.objeto.tamEstrella : JUEGO.objeto.tam;
    const caida = JUEGO.caidaMin + rnd() * (JUEGO.caidaMax - JUEGO.caidaMin);
    p.cosas.push({
      id: ++p.n, tipo, tam,
      x: JUEGO.objeto.margen + rnd() * (JUEGO.ancho - 2 * JUEGO.objeto.margen),
      y: -tam, vy: (JUEGO.alto + tam) / caida,
      rot: -10 + rnd() * 20, vr: -40 + rnd() * 80,
    });
  }

  // caída y atrapadas
  const z = JUEGO.atrapar;
  const quedan: Cosa[] = [];
  for (const c of p.cosas) {
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    let quien: 0 | 1 | null = null;
    if (c.y >= z.arriba && c.y <= z.abajo) {
      const alcance = z.medioAncho + c.tam * 0.25;
      const dx = [Math.abs(c.x - p.duendes[0].x), Math.abs(c.x - p.duendes[1].x)];
      const llega = [dx[0] < alcance, dx[1] < alcance];
      if (llega[0] && llega[1]) {
        // Los dos lo alcanzan: es del más cercano. Si están casi igual de cerca (por ejemplo, pegados al mismo borde)
        // se turnan: si no, uno de los dos se lo llevaría siempre.
        if (Math.abs(dx[0] - dx[1]) <= z.disputa) { quien = p.turno; p.turno = quien === 0 ? 1 : 0; }
        else quien = dx[0] < dx[1] ? 0 : 1;
      } else if (llega[0]) quien = 0;
      else if (llega[1]) quien = 1;
    }
    if (quien === null) {
      if (c.y < JUEGO.alto - 20) quedan.push(c);
      continue;
    }
    const d = p.duendes[quien];
    if (c.tipo === "carambano") {
      if (p.t < d.protegidoHasta) { quedan.push(c); continue; } // protegido: el carámbano sigue de largo
      d.congeladoHasta = p.t + JUEGO.congelado;
      d.protegidoHasta = d.congeladoHasta + JUEGO.proteccion;
      d.resumen.carambanos++;
      ev.push({ jugador: quien, clase: "congela", tipo: c.tipo, puntos: 0 });
      continue;
    }
    const pts = JUEGO.objetos[c.tipo].puntos;
    d.puntos = Math.max(0, d.puntos + pts);
    d.resumen[CAMPO[c.tipo]]++;
    ev.push({ jugador: quien, clase: pts > 0 ? "atrapa" : "golpe", tipo: c.tipo, puntos: pts });
  }
  p.cosas = quedan;

  if (p.t >= JUEGO.duracion - 1e-9) p.fin = true;
  return ev;
}

/** Gana quien tiene más puntos; en empate, quien atrapó más estrellas; si no, empate (null). */
export function ganador(a: { puntos: number; resumen: Resumen }, b: { puntos: number; resumen: Resumen }): 0 | 1 | null {
  if (a.puntos !== b.puntos) return a.puntos > b.puntos ? 0 : 1;
  if (a.resumen.estrellas !== b.resumen.estrellas) return a.resumen.estrellas > b.resumen.estrellas ? 0 : 1;
  return null;
}

export function textoResumen(r: Resumen): string[] {
  const s = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
  return [s(r.regalos, "regalo", "regalos"), s(r.estrellas, "estrella", "estrellas"), s(r.carbones, "carbón", "carbones")];
}
