import { test } from "node:test";
import assert from "node:assert/strict";
import { nuevaPartida, paso, type Cosa } from "./motor";
import { JUEGO } from "./config";

const regalo = (id: number, x: number): Cosa => ({ id, tipo: "regalo", x, y: 700, vy: 1, tam: JUEGO.objeto.tam, rot: 0, vr: 0 });
const lista = (azar: number, x0: number, x1: number) => {
  const p = nuevaPartida(() => azar);
  p.proxima = 1e9; // sin objetos al azar
  p.duendes[0].x = x0; p.duendes[1].x = x1;
  return p;
};

test("en el mismo sitio los objetos se reparten por turnos: ningún jugador tiene ventaja", () => {
  for (const azar of [0, 0.9]) {
    const p = lista(azar, JUEGO.duende.maxX, JUEGO.duende.maxX);
    for (let k = 0; k < 10; k++) { p.cosas = [regalo(k, 1480)]; paso(p, 1 / 60); }
    assert.equal(p.duendes[0].puntos, 50);
    assert.equal(p.duendes[1].puntos, 50);
  }
});

test("el primer objeto disputado se sortea", () => {
  for (const [azar, quien] of [[0, 0], [0.9, 1]]) {
    const p = lista(azar, 800, 800);
    p.cosas = [regalo(1, 800)];
    assert.equal(paso(p, 1 / 60)[0].jugador, quien);
  }
});

test("si uno está claramente más cerca, el objeto es suyo", () => {
  for (const [x0, x1, quien] of [[800, 850, 0], [850, 800, 1]]) {
    const p = lista(quien ? 0 : 0.9, x0, x1);
    p.cosas = [regalo(1, 800)];
    assert.equal(paso(p, 1 / 60)[0].jugador, quien);
  }
});
