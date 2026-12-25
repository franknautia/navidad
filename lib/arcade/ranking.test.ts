import test from "node:test";
import assert from "node:assert/strict";
import { avisoGuardado, entraAlRanking, faltaron, limpiaNombreRanking, limpiaTop, type Fila } from "./ranking";

const lleno: Fila[] = Array.from({ length: 10 }, (_, i) => ({ nombre: `n${i}`, puntos: 1000 - i * 50 })); // el último tiene 550

test("entra si hay lugar o si supera al último", () => {
  assert.equal(entraAlRanking([], 10), true);
  assert.equal(entraAlRanking([], 0), false);
  assert.equal(entraAlRanking(lleno, 550), false);
  assert.equal(entraAlRanking(lleno, 551), true);
});
test("dice cuánto faltó", () => {
  assert.equal(faltaron(lleno, 500), 51);
  assert.equal(faltaron(lleno.slice(0, 3), 1), 0);
});
test("limpia el nombre", () => {
  assert.equal(limpiaNombreRanking("  María <b>José😀 de la Cruz"), "María bJosé ");
  assert.equal(limpiaNombreRanking("Nico  2"), "Nico 2");
  assert.equal(limpiaNombreRanking(null), "");
});
test("lo que llega del servidor se revisa", () => {
  assert.deepEqual(limpiaTop([{ nombre: "Ana", puntos: 5, x: 1 }, null, { nombre: 3, puntos: 4 }]), [{ nombre: "Ana", puntos: 5 }]);
  assert.deepEqual(limpiaTop("no"), []);
});
test("avisa si ya había un puntaje mejor", () => {
  assert.match(avisoGuardado(2, 900, 900), /puesto 2/);
  assert.match(avisoGuardado(1, 900, 300), /mejor hoy: 900/);
});
