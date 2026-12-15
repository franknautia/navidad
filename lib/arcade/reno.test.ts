import { test } from "node:test";
import assert from "node:assert/strict";
import { nuevoReno, stepReno, puntosReno, metrosReno, cajaReno, RENO, RX, SUELO, type Reno, type Obst } from "./reno";

const DT = 1 / 60;
const nada = { saltar: false, agachar: false };
/** Partida ya pasada la cuenta regresiva y sin apariciones al azar. */
function enJuego(vidas = 3): Reno {
  const g = nuevoReno(true, vidas);
  g.cuenta = 0; g.nextObs = 1e9; g.nextCane = 1e9;
  return g;
}
function avanzar(g: Reno, seg: number, ent = nada) { for (let i = 0; i < Math.round(seg * 60); i++) stepReno(g, ent, DT, () => 0.5); }
const frente = (o: Partial<Obst> & Pick<Obst, "k" | "w" | "h" | "y">): Obst => ({ x: RX + 160, ...o });

test("durante el 3-2-1 nada avanza y no se puede saltar", () => {
  const g = nuevoReno(true);
  g.obs.push({ k: "muneco", w: 70, h: 120, y: 0, x: 900 });
  stepReno(g, { saltar: true, agachar: false }, DT);
  for (let i = 0; i < 100; i++) stepReno(g, nada, DT);
  assert.equal(g.dist, 0);
  assert.equal(g.obs[0].x, 900);
  assert.equal(g.y, 0);
  assert.equal(g.obs.length, 1);
  assert.ok(g.cuenta > 0 && g.cuenta < 3);
});

test("la cuenta dura 3 segundos y luego corre", () => {
  const g = nuevoReno(true);
  for (let i = 0; i < 185; i++) stepReno(g, nada, DT, () => 0.99);
  assert.ok(g.cuenta <= 0);
  assert.ok(g.dist > 0);
});

test("1 punto cada 10 px y 1 metro cada 40 px", () => {
  const g = enJuego();
  g.dist = 405;
  assert.equal(puntosReno(g), 40);
  assert.equal(metrosReno(g), 10);
});

test("la velocidad sube 0.12 por segundo desde 9 y se detiene en 21", () => {
  const g = enJuego();
  avanzar(g, 10);
  assert.ok(Math.abs(g.speed - (9 + 10 * 0.12)) < 0.01);
  g.t = 500; stepReno(g, nada, DT);
  assert.equal(g.speed, 21);
});

test("primer salto −20, segundo −17 y no hay tercero", () => {
  const g = enJuego();
  stepReno(g, { saltar: true, agachar: false }, DT);
  assert.ok(Math.abs(g.vy - (RENO.salto1 + RENO.gravedad)) < 1e-9);
  avanzar(g, 0.1);
  stepReno(g, { saltar: true, agachar: false }, DT);
  assert.ok(Math.abs(g.vy - (RENO.salto2 + RENO.gravedad)) < 1e-9);
  assert.ok(g.pops.some((p) => p.text === "¡Doble!"));
  const antes = g.vy;
  stepReno(g, { saltar: true, agachar: false }, DT);
  assert.ok(Math.abs(g.vy - (antes + RENO.gravedad)) < 1e-9, "el tercer salto no cambia la velocidad");
  assert.equal(g.saltos, 2);
});

test("al tocar el suelo se recupera el doble salto", () => {
  const g = enJuego();
  stepReno(g, { saltar: true, agachar: false }, DT);
  stepReno(g, { saltar: true, agachar: false }, DT);
  avanzar(g, 2);
  assert.equal(g.y, 0);
  assert.equal(g.saltos, 0);
  stepReno(g, { saltar: true, agachar: false }, DT);
  assert.equal(g.saltos, 1);
});

test("agacharse en el aire hace caer más rápido", () => {
  const a = enJuego(), b = enJuego();
  stepReno(a, { saltar: true, agachar: false }, DT);
  stepReno(b, { saltar: true, agachar: false }, DT);
  let fa = 0, fb = 0;
  while (a.y < 0) { stepReno(a, nada, DT); fa++; }
  while (b.y < 0) { stepReno(b, { saltar: false, agachar: true }, DT); fb++; }
  assert.ok(fb < fa);
});

test("el reno mide 118 px de pie y 62 agachado", () => {
  const g = enJuego();
  assert.equal(cajaReno(g).y2 - cajaReno(g).y1, 118);
  stepReno(g, { saltar: false, agachar: true }, DT);
  assert.equal(cajaReno(g).y2 - cajaReno(g).y1, 62);
});

for (const [nombre, o] of [
  ["esfera colgante", { k: "esfera", w: 70, h: 70, y: -82 }],
  ["cuervo bajo", { k: "cuervo", w: 80, h: 44, y: -96 }],
] as const) {
  test(`${nombre}: de pie choca, agachado pasa`, () => {
    const pie = enJuego(); pie.obs.push(frente(o));
    avanzar(pie, 1);
    assert.equal(pie.vidas, 2);
    const ag = enJuego(); ag.obs.push(frente(o));
    avanzar(ag, 1, { saltar: false, agachar: true });
    assert.equal(ag.vidas, 3);
  });
}

test("cuervo alto: se pasa corriendo de pie", () => {
  const g = enJuego(); g.obs.push(frente({ k: "cuervo", w: 80, h: 44, y: -136 }));
  avanzar(g, 1);
  assert.equal(g.vidas, 3);
});

test("muñeco de nieve: corriendo choca, saltando pasa", () => {
  const a = enJuego(); a.obs.push(frente({ k: "muneco", w: 70, h: 120, y: 0 }));
  avanzar(a, 1);
  assert.equal(a.vidas, 2);
  const b = enJuego(); b.obs.push({ k: "muneco", w: 70, h: 120, y: 0, x: RX + 200 });
  avanzar(b, 4 / 60);
  stepReno(b, { saltar: true, agachar: false }, DT);
  avanzar(b, 1);
  assert.equal(b.vidas, 3);
});

test("mientras parpadea no pierde otra vida", () => {
  const g = enJuego();
  g.obs.push(frente({ k: "muneco", w: 70, h: 120, y: 0 }), { k: "regalos", w: 110, h: 70, y: 0, x: RX + 260 });
  avanzar(g, 0.8);
  assert.equal(g.vidas, 2);
  assert.ok(g.hurt > 0);
});

test("tres choques terminan la partida y guardan el resultado", () => {
  const g = enJuego();
  for (let i = 0; i < 3; i++) {
    assert.equal(g.final, null);
    g.hurt = 0;
    g.obs.push(frente({ k: "muneco", w: 70, h: 120, y: 0 }));
    avanzar(g, 0.5);
  }
  assert.equal(g.vidas, 0);
  assert.equal(g.jugando, false);
  assert.ok(g.final);
  assert.equal(g.final!.bastones, 0);
  const puntos = g.final!.puntos;
  avanzar(g, 1);
  assert.equal(g.final!.puntos, puntos, "el resultado no cambia con la demostración de fondo");
});

test("con 1 vida, un choque basta", () => {
  const g = enJuego(1);
  g.obs.push(frente({ k: "regalos", w: 110, h: 70, y: 0 }));
  avanzar(g, 0.5);
  assert.ok(g.final);
});

test("cada bastón suma 50 puntos", () => {
  const g = enJuego();
  g.canes.push({ x: RX + 100, y: SUELO - 60 });
  const antes = puntosReno(g);
  avanzar(g, 0.5);
  assert.equal(g.bastones, 1);
  assert.equal(g.bonus, 50);
  assert.ok(puntosReno(g) >= antes + 50);
  assert.equal(g.canes.length, 0);
});

test("en la demostración de fondo no hay choques ni puntos guardados", () => {
  const g = nuevoReno(false);
  avanzar(g, 30);
  assert.equal(g.vidas, 3);
  assert.equal(g.final, null);
});
