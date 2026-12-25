/**
 * Gestos para jugar tocando la pantalla del celular. Reglas puras: reciben posiciones en unidades del escenario
 * (900 de alto, «abajo» es abajo del juego aunque el celular esté parado) y tiempos en segundos.
 */
export const GESTO = {
  /** Un toque salta al soltarlo o al pasar este tiempo; el rato sirve para distinguirlo de deslizar. */
  esperaToque: 0.08,
  /** Cuánto hay que bajar el dedo para agacharse. */
  deslizar: 34,
  /** Al deslizar rápido y soltar, el reno sigue agachado este tiempo. */
  agachadoMin: 0.6,
  /** El trineo se mueve un poco más que el dedo, para llegar a todos lados sin estirar la mano. */
  ganancia: 1.35,
  /** Un toque corto y quieto suelta el regalo. */
  toqueCorto: 0.22, toqueQuieto: 26,
};

/** Reno: tocar salta, deslizar hacia abajo agacha mientras el dedo siga puesto. */
export function gestoReno() {
  const dedos = new Map<number, { y0: number; t0: number; hecho: boolean; baja: boolean }>();
  let saltos = 0, hasta = -1;
  return {
    baja(id: number, y: number, t: number) { dedos.set(id, { y0: y, t0: t, hecho: false, baja: false }); },
    mueve(id: number, y: number, t: number) {
      const d = dedos.get(id);
      if (!d) return;
      if (y < d.y0 && !d.baja) d.y0 = y; // cuenta desde el punto más alto
      if (!d.baja && y - d.y0 >= GESTO.deslizar) { d.baja = true; d.hecho = true; hasta = t + GESTO.agachadoMin; }
    },
    sube(id: number, cancelado = false) {
      const d = dedos.get(id);
      if (d && !d.hecho && !cancelado) saltos++;
      dedos.delete(id);
    },
    /** Lo que hay que hacer ahora. `saltar` se entrega una vez por toque. */
    lee(t: number) {
      let abajo = t < hasta;
      for (const d of dedos.values()) {
        if (d.baja) abajo = true;
        else if (!d.hecho && t - d.t0 >= GESTO.esperaToque) { d.hecho = true; saltos++; }
      }
      const saltar = saltos > 0;
      if (saltar) { saltos--; hasta = -1; }
      return { saltar, agachar: abajo && !saltar };
    },
    limpia() { dedos.clear(); saltos = 0; hasta = -1; },
  };
}

type Limites = { xMin: number; xMax: number; yMin: number; yMax: number };

/** Vuelo: el primer dedo lleva el trineo (relativo, no salta hacia el dedo); un toque corto u otro dedo suelta el regalo. */
export function gestoVuelo(lim: Limites) {
  let guia: { id: number; x: number; y: number; x0: number; y0: number; t0: number; quieto: boolean } | null = null;
  let meta: { x: number; y: number } | null = null, regalos = 0;
  const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  return {
    baja(id: number, x: number, y: number, t: number, trineo: { x: number; y: number }) {
      if (guia) { regalos++; return; }
      guia = { id, x, y, x0: x, y0: y, t0: t, quieto: true };
      meta = { x: trineo.x, y: trineo.y };
    },
    mueve(id: number, x: number, y: number) {
      if (!guia || guia.id !== id || !meta) return;
      // se recorta en cada paso: al volver atrás desde un borde el trineo responde enseguida
      meta = { x: entre(meta.x + (x - guia.x) * GESTO.ganancia, lim.xMin, lim.xMax), y: entre(meta.y + (y - guia.y) * GESTO.ganancia, lim.yMin, lim.yMax) };
      guia.x = x; guia.y = y;
      if (Math.hypot(x - guia.x0, y - guia.y0) > GESTO.toqueQuieto) guia.quieto = false;
    },
    sube(id: number, t: number, cancelado = false) {
      if (!guia || guia.id !== id) return;
      if (!cancelado && guia.quieto && t - guia.t0 <= GESTO.toqueCorto) regalos++;
      guia = null; meta = null;
    },
    lee() {
      const soltar = regalos > 0;
      if (soltar) regalos--;
      return { soltar, meta };
    },
    limpia() { guia = null; meta = null; regalos = 0; },
  };
}
