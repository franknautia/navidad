import { test } from "node:test";
import assert from "node:assert/strict";
import { CODIGO_MANDO, MANDO, arreglaCodigoMando, canalMando, esPulso, limpiaBotones, nuevoCodigoMando, ocupar, vigente } from "./mando";

test("código de sesión: ARC- y 5 caracteres que no se confunden", () => {
  for (const r of [0, 0.5, 0.999999]) assert.match(nuevoCodigoMando(() => r), CODIGO_MANDO);
  assert.equal(nuevoCodigoMando(() => 0), "ARC-22222");
  assert.equal(nuevoCodigoMando(() => 0.999999), "ARC-ZZZZZ");
  assert.equal(canalMando("ARC-7K3M9"), "mando:ARC-7K3M9");
  assert.doesNotMatch("ARC-123", CODIGO_MANDO);
  assert.doesNotMatch("ARC-7K3M0", CODIGO_MANDO);
});

test("cada pantalla recibe su propia sesión", () => {
  const vistos = new Set<string>();
  for (let i = 0; i < 2000; i++) vistos.add(nuevoCodigoMando());
  // al azar entre 28 millones: una coincidencia suelta es normal (sale 7 de cada 100 veces); varias, no
  assert.ok(vistos.size >= 1997);
});

test("el código escrito a mano se ordena solo", () => {
  assert.equal(arreglaCodigoMando("arc-7k 3m9"), "ARC-7K3M9");
  assert.equal(arreglaCodigoMando("7k3m9xx"), "ARC-7K3M9");
  assert.equal(arreglaCodigoMando("arc7k3"), "ARC-7K3");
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
