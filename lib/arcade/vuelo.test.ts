import { test } from "node:test";
import assert from "node:assert/strict";
import { nuevoVuelo, stepVuelo, geomCasa, VUELO, type Vuelo, type EntradaVuelo } from "./vuelo";
import { ARCADE } from "./config";
import { claveRecord, diaLima } from "./record";

const DT = 1 / 60;
const nada: EntradaVuelo = { arriba: false, abajo: false, izq: false, der: false, soltar: false };
const medio = () => 0.5;
/** Partida ya pasada la cuenta regresiva y sin apariciones al azar. */
function enJuego(): Vuelo {
  const g = nuevoVuelo(true, medio);
  g.cuenta = 0; g.spawn = { dulce: 1e9, reloj: 1e9, nube: 1e9, cuervo: 1e9 };
  return g;
}
function avanzar(g: Vuelo, seg: number, ent = nada) { for (let i = 0; i < Math.round(seg * 60); i++) stepVuelo(g, ent, DT, medio); }

test("la configuración queda dentro de los rangos del PRD", () => {
  assert.ok(ARCADE.vueloSegundos >= 30 && ARCADE.vueloSegundos <= 120);
  assert.ok(ARCADE.renoVidas >= 1 && ARCADE.renoVidas <= 5);
  assert.equal(ARCADE.volverIntro, 45);
});

test("durante el 3-2-1 el tiempo no corre y el mundo no avanza", () => {
  const g = nuevoVuelo(true, medio);
  const x0 = g.casas.map((h) => h.x);
  avanzar(g, 2, { ...nada, der: true, soltar: true });
  assert.equal(g.time, 60);
  assert.deepEqual(g.casas.map((h) => h.x), x0);
  assert.equal(g.items.length, 0);
  assert.equal(g.drops.length, 0);
  assert.equal(g.px, 330);
});

test("el tiempo baja de 60 a 0 y la partida termina", () => {
  const g = enJuego();
  avanzar(g, 30);
  assert.ok(Math.abs(g.time - 30) < 0.05);
  assert.equal(g.final, null);
  avanzar(g, 30.1);
  assert.equal(g.time, 0);
  assert.equal(g.jugando, false);
  assert.deepEqual(g.final, { puntos: 0, regalos: 0, dulces: 0 });
});

test("la velocidad sube 0.05 por segundo desde 4.2 y se detiene en 9", () => {
  const g = enJuego();
  avanzar(g, 10);
  assert.ok(Math.abs(g.speed - 4.7) < 0.01);
  g.t = 500; g.time = 50; stepVuelo(g, nada, DT, medio);
  assert.equal(g.speed, 9);
});

test("el trineo tiene inercia y no sale de sus límites", () => {
  const g = enJuego();
  avanzar(g, 0.5, { ...nada, der: true });
  const x1 = g.px; assert.ok(x1 > 330);
  stepVuelo(g, nada, DT, medio);
  assert.ok(g.px > x1, "sigue deslizándose al soltar la tecla");
  avanzar(g, 8, { ...nada, der: true, abajo: true });
  assert.equal(g.px, VUELO.xMax); assert.equal(g.py, VUELO.yMax);
  avanzar(g, 12, { ...nada, izq: true, arriba: true });
  assert.equal(g.px, VUELO.xMin); assert.equal(g.py, VUELO.yMin);
});

test("dulce +100", () => {
  const g = enJuego();
  g.items.push({ k: "dulce", x: g.px, y: g.py, r: 24, a: 0 });
  stepVuelo(g, nada, DT, medio);
  assert.equal(g.score, 100); assert.equal(g.candy, 1); assert.equal(g.items.length, 0);
});

test("reloj +5 s, con tope de 99 s", () => {
  const g = enJuego();
  g.time = 40;
  g.items.push({ k: "reloj", x: g.px, y: g.py, r: 28, a: 0 });
  stepVuelo(g, nada, DT, medio);
  assert.ok(Math.abs(g.time - 45) < 0.05);
  g.time = 97;
  g.items.push({ k: "reloj", x: g.px, y: g.py, r: 28, a: 0 });
  stepVuelo(g, nada, DT, medio);
  assert.equal(g.time, 99);
});

test("nube de tormenta −5 s y 1.2 s sin otro golpe", () => {
  const g = enJuego();
  g.items.push({ k: "nube", x: g.px + 50, y: g.py, r: 62, a: 0 }, { k: "nube", x: g.px + 80, y: g.py, r: 62, a: 0 });
  avanzar(g, 0.2);
  assert.ok(Math.abs(g.time - (60 - 5 - 0.2)) < 0.05, "dos nubes a la vez quitan una sola vez");
  assert.ok(g.hurt > 0.9 && g.shake > 0);
});

test("una misma nube no quita tiempo dos veces aunque siga encima", () => {
  const g = enJuego();
  g.items.push({ k: "nube", x: g.px + 50, y: g.py, r: 62, a: 0 });
  stepVuelo(g, nada, DT, medio);
  g.hurt = 0; g.items[0].x = g.px + 50;
  stepVuelo(g, nada, DT, medio);
  assert.ok(Math.abs(g.time - (60 - 5 - 2 * DT)) < 0.01);
});

test("cuervo −150 puntos, nunca bajo cero", () => {
  const g = enJuego();
  g.score = 400;
  g.items.push({ k: "cuervo", x: g.px + 20, y: g.py, r: 30, a: 0, base: g.py });
  stepVuelo(g, nada, DT, medio);
  assert.equal(g.score, 250);
  g.hurt = 0; g.score = 100;
  g.items.push({ k: "cuervo", x: g.px + 20, y: g.py, r: 30, a: 0, base: g.py });
  stepVuelo(g, nada, DT, medio);
  assert.equal(g.score, 0);
});

test("mientras parpadea, el cuervo no quita puntos pero el dulce sí suma", () => {
  const g = enJuego();
  g.score = 500; g.hurt = 1;
  g.items.push({ k: "cuervo", x: g.px + 20, y: g.py, r: 30, a: 0, base: g.py }, { k: "dulce", x: g.px, y: g.py, r: 24, a: 0 });
  stepVuelo(g, nada, DT, medio);
  assert.equal(g.score, 600);
});

test("soltar regalo tiene 0.45 s de espera", () => {
  const g = enJuego();
  avanzar(g, 0.4, { ...nada, soltar: true });
  assert.equal(g.drops.length, 1);
  avanzar(g, 0.1, { ...nada, soltar: true });
  assert.equal(g.drops.length, 2);
});

/** Deja una sola casa quieta bajo el trineo y un regalo justo sobre el punto pedido. */
function sobreCasa(dx: number) {
  const g = enJuego();
  g.t = -84; // velocidad del mundo ≈ 0 para apuntar con exactitud
  g.casas = [{ x: 400, w: 240, h: 160, body: "#C93A3A", roof: "#7E1F1F", chim: 0.4, done: false, win: [true, true] }, { x: 2500, w: 200, h: 150, body: "#C93A3A", roof: "#7E1F1F", chim: 0.4, done: false, win: [true, true] }];
  const G = geomCasa(g.casas[0]);
  const tirar = () => g.drops.push({ x: G.cx + 17 + dx, y: G.chimTop - 120, vy: 1.5, rot: 0, color: "#C93A3A" });
  return { g, tirar };
}
function caer(g: Vuelo) { for (let i = 0; i < 240 && g.drops.length; i++) { g.t = -84; stepVuelo(g, nada, DT, medio); } }

test("regalo en la chimenea: +300 la primera vez, +50 después", () => {
  const { g, tirar } = sobreCasa(0);
  tirar(); caer(g);
  assert.equal(g.score, 300); assert.equal(g.gifts, 1); assert.equal(g.casas[0].done, true);
  tirar(); caer(g);
  assert.equal(g.score, 350); assert.equal(g.gifts, 1, "la casa no se cuenta dos veces");
});

test("regalo en el techo: +20 y la casa sigue pendiente", () => {
  const { g, tirar } = sobreCasa(-70);
  tirar(); caer(g);
  assert.equal(g.score, 20); assert.equal(g.gifts, 0); assert.equal(g.casas[0].done, false);
  assert.ok(g.pops.some((p) => p.text.startsWith("Casi")));
});

test("regalo que cae entre casas no suma", () => {
  const { g } = sobreCasa(0);
  g.drops.push({ x: 1200, y: 300, vy: 1.5, rot: 0, color: "#C93A3A" });
  caer(g);
  assert.equal(g.score, 0); assert.equal(g.drops.length, 0);
});

test("siempre hay casas por delante", () => {
  const g = enJuego();
  avanzar(g, 40);
  const ult = g.casas[g.casas.length - 1];
  assert.ok(ult.x + ult.w >= 1900);
  assert.ok(g.casas[0].x + g.casas[0].w >= -60 - 10);
});

test("la clave del récord usa la fecha de Lima", () => {
  assert.equal(diaLima(Date.UTC(2026, 11, 15, 4, 59)), "2026-12-14");
  assert.equal(diaLima(Date.UTC(2026, 11, 15, 5, 0)), "2026-12-15");
  assert.equal(claveRecord("vuelo", Date.UTC(2026, 11, 14, 20, 0)), "arcade:vuelo:2026-12-14");
  assert.equal(claveRecord("reno", Date.UTC(2026, 11, 14, 20, 0)), "arcade:reno:2026-12-14");
});
