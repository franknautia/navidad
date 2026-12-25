import { test } from "node:test";
import assert from "node:assert/strict";
import { GESTO, gestoReno, gestoVuelo } from "./gestos";
import { VUELO, nuevoVuelo, stepVuelo } from "./vuelo";

test("reno: un toque corto salta una sola vez, al soltarlo", () => {
  const g = gestoReno();
  g.baja(1, 400, 0);
  assert.equal(g.lee(0.03).saltar, false);
  g.sube(1);
  assert.equal(g.lee(0.04).saltar, true);
  assert.equal(g.lee(0.06).saltar, false);
});

test("reno: con el dedo puesto salta sin esperar a soltarlo, y soltarlo no repite el salto", () => {
  const g = gestoReno();
  g.baja(1, 400, 0);
  assert.equal(g.lee(GESTO.esperaToque).saltar, true);
  g.sube(1);
  assert.equal(g.lee(0.2).saltar, false);
});

test("reno: dos toques seguidos son dos saltos", () => {
  const g = gestoReno();
  g.baja(1, 400, 0); g.sube(1); g.baja(2, 410, 0.05); g.sube(2);
  assert.equal(g.lee(0.06).saltar, true);
  assert.equal(g.lee(0.08).saltar, true);
  assert.equal(g.lee(0.1).saltar, false);
});

test("reno: deslizar hacia abajo agacha sin saltar, dura mientras el dedo siga y un rato si se suelta", () => {
  const g = gestoReno();
  g.baja(1, 400, 0); g.mueve(1, 400 + GESTO.deslizar, 0.04);
  assert.deepEqual(g.lee(0.05), { saltar: false, agachar: true });
  assert.equal(g.lee(3).agachar, true);
  g.sube(1);
  assert.deepEqual(g.lee(3), { saltar: false, agachar: false });
  g.baja(2, 400, 5); g.mueve(2, 480, 5.03); g.sube(2);
  assert.deepEqual(g.lee(5.1), { saltar: false, agachar: true });
  assert.equal(g.lee(5.03 + GESTO.agachadoMin + 0.01).agachar, false);
});

test("vuelo: el trineo sigue el recorrido del dedo desde donde está y respeta los bordes", () => {
  const g = gestoVuelo(VUELO);
  g.baja(1, 1000, 700, 0, { x: 330, y: 300 });
  assert.deepEqual(g.lee().meta, { x: 330, y: 300 });
  g.mueve(1, 1100, 700);
  assert.equal(g.lee().meta?.x, 330 + 100 * GESTO.ganancia);
  g.mueve(1, 1100, 9000);
  assert.equal(g.lee().meta?.y, VUELO.yMax);
  g.mueve(1, 1100, 8990);
  assert.equal(g.lee().meta?.y, VUELO.yMax - 10 * GESTO.ganancia);
  g.sube(1, 1);
  assert.deepEqual(g.lee(), { soltar: false, meta: null });
});

test("vuelo: un toque corto o un segundo dedo suelta el regalo", () => {
  const g = gestoVuelo(VUELO), s = { x: 330, y: 300 };
  g.baja(1, 500, 500, 0, s); g.sube(1, 0.1);
  assert.equal(g.lee().soltar, true);
  assert.equal(g.lee().soltar, false);
  g.baja(1, 500, 500, 1, s); g.mueve(1, 600, 500); g.baja(2, 200, 200, 1.1, s);
  assert.equal(g.lee().soltar, true);
  g.sube(1, 1.15);
  assert.equal(g.lee().soltar, false);
});

test("vuelo: con el dedo, el trineo llega a su meta y se queda ahí", () => {
  const v = nuevoVuelo(true, () => 0.5);
  v.cuenta = 0;
  for (let i = 0; i < 90; i++) stepVuelo(v, { arriba: false, abajo: false, izq: false, der: false, soltar: false, meta: { x: 900, y: 500 } }, 1 / 60, () => 0.5);
  assert.ok(Math.abs(v.px - 900) < 2 && Math.abs(v.py - 500) < 2);
});
