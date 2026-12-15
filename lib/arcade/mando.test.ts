import { test } from "node:test";
import assert from "node:assert/strict";
import { CODIGO_MANDO, MANDO, arreglaCodigoMando, canalMando, esPulso, limpiaBotones, nuevoCodigoMando, ocupar, vigente } from "./mando";

test("código del control: ARC- y 3 números", () => {
  for (const r of [0, 0.5, 0.999999]) assert.match(nuevoCodigoMando(() => r), CODIGO_MANDO);
  assert.equal(nuevoCodigoMando(() => 0), "ARC-100");
  assert.equal(canalMando("ARC-123"), "mando:ARC-123");
});

test("el código escrito a mano se ordena solo", () => {
  assert.equal(arreglaCodigoMando("arc-4 5 6"), "ARC-456");
  assert.equal(arreglaCodigoMando("7891"), "ARC-789");
  assert.equal(arreglaCodigoMando(""), "ARC-");
});

test("el primer celular toma el control y el segundo espera", () => {
  let p = ocupar(null, "a", 1000);
  assert.deepEqual(p, { id: "a", visto: 1000 });
  p = ocupar(p, "b", 2000);
  assert.equal(p?.id, "a");
  p = ocupar(p, "a", 3000);
  assert.deepEqual(p, { id: "a", visto: 3000 });
});

test("si el celular con el control pierde la señal, entra el que espera", () => {
  const p = ocupar({ id: "a", visto: 0 }, "b", MANDO.sinSenal + 1);
  assert.equal(p?.id, "b");
  assert.equal(vigente({ id: "a", visto: 0 }, MANDO.sinSenal + 1), null);
  assert.equal(vigente({ id: "a", visto: 0 }, MANDO.sinSenal)?.id, "a");
  assert.equal(ocupar(null, "", 5), null);
});

test("lo que llega del celular se limpia", () => {
  assert.deepEqual(limpiaBotones({ arriba: true, abajo: 1, izq: "si", otro: true }), { arriba: true, abajo: false, izq: false, der: false });
  assert.deepEqual(limpiaBotones(null), { arriba: false, abajo: false, izq: false, der: false });
  assert.ok(esPulso("saltar") && esPulso("soltar") && esPulso("empezar"));
  assert.ok(!esPulso("otra") && !esPulso(undefined));
});
