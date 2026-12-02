import type { Det, Detections, Marks, Positions, SlotPos } from "./types";

export const MIN_TRACK_FRAMES = 6;

/**
 * Asignación inicial:
 * 1. Tramos largos en orden de aparición; los que aparecen juntos se ordenan de izquierda a derecha.
 *    Cada tramo toma un puesto libre empezando por uno que rota, para repartir los solos.
 * 2. Fragmentos cortos pegados (en tiempo y espacio) a un tramo asignado heredan su puesto.
 * 3. Lo demás queda oculto (probables falsos positivos: guantes, letras).
 */
export function autoAssign(det: Detections): Marks {
  type T = { id: number; start: number; end: number; count: number; w: number; first: Det; last: Det };
  const info = new Map<number, T>();
  det.frames.forEach((dets, fi) =>
    dets.forEach((d) => {
      const t = info.get(d.track!) ?? { id: d.track!, start: fi, end: fi, count: 0, w: 0, first: d, last: d };
      t.end = fi;
      t.count++;
      t.w += d.w;
      t.last = d;
      info.set(d.track!, t);
    }),
  );
  const isLong = (t: T) => t.count >= MIN_TRACK_FRAMES && t.w / t.count >= det.width * 0.03;
  const long = [...info.values()].filter(isLong).sort((a, b) => a.start - b.start || a.first.x - b.first.x);

  const slots: Record<string, number> = {};
  const busyUntil: number[] = []; // último cuadro ocupado por puesto
  let next = 0;
  for (let i = 0; i < long.length; i++) {
    const t = long[i];
    // grupo: tramos que empiezan casi a la vez (fila de duendes) → de izquierda a derecha desde el puesto 1
    const group = long.filter((u) => Math.abs(u.start - t.start) <= 3);
    const base = group.length >= 3 ? 0 : next;
    let s = -1;
    for (let k = 0; k < 5; k++) {
      const c = (base + k) % 5;
      if ((busyUntil[c] ?? -1) < t.start) {
        s = c;
        break;
      }
    }
    slots[t.id] = s;
    if (s >= 0) {
      busyUntil[s] = t.end;
      if (group.length < 3) next = (s + 1) % 5;
    }
  }

  // Fragmentos cortos: heredan el puesto del tramo asignado más cercano (antes o después).
  const assigned = long.filter((t) => slots[t.id] >= 0);
  for (const t of info.values()) {
    if (t.id in slots) continue;
    let best: { s: number; score: number } | null = null;
    for (const a of assigned) {
      const pairs: [number, Det, Det][] = [];
      if (a.end < t.start) pairs.push([t.start - a.end, a.last, t.first]);
      if (t.end < a.start) pairs.push([a.start - t.end, t.last, a.first]);
      for (const [gap, p, q] of pairs) {
        if (gap > 8) continue;
        const dist = Math.hypot(p.x - q.x, p.y - q.y) / Math.max(p.w, q.w);
        const sizeOk = q.w / p.w > 0.6 && q.w / p.w < 1.6;
        if (dist < 0.8 + 0.15 * gap && sizeOk && (!best || dist + gap * 0.1 < best.score)) best = { s: slots[a.id], score: dist + gap * 0.1 };
      }
    }
    slots[t.id] = best && t.w / t.count >= det.width * 0.03 ? best.s : -1;
  }
  return { slots, maxGap: 8 };
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function movePoly(poly: number[][], from: Det | SlotPos, to: { x: number; y: number; w: number; h: number }) {
  const sx = to.w / from.w, sy = to.h / from.h;
  return poly.map(([px, py]) => [Math.round(to.x + (px - from.x) * sx), Math.round(to.y + (py - from.y) * sy)]);
}

/** Construye positions.json a partir de las detecciones y el marcado (puesto por tramo). */
export function buildPositions(det: Detections, marks: Marks): Positions {
  const maxGap = marks.maxGap ?? 8;
  const cuts = marks.cuts ?? [];
  const HOLD = 6;
  const frames: SlotPos[][] = det.frames.map(() => []);
  const perSlot = new Map<number, { fi: number; d: Det }[]>();
  det.frames.forEach((dets, fi) =>
    dets.forEach((d) => {
      const s = marks.slots[String(d.track)];
      if (s === undefined || s < 0) return;
      const list = perSlot.get(s) ?? [];
      // si dos detecciones del mismo puesto caen en el mismo cuadro, gana la más grande
      const prev = list[list.length - 1];
      if (prev && prev.fi === fi) {
        if (d.w * d.h > prev.d.w * prev.d.h) prev.d = d;
        return;
      }
      list.push({ fi, d });
      perSlot.set(s, list);
    }),
  );
  let slots = 0;
  for (const [s, list] of perSlot) {
    slots = Math.max(slots, s + 1);
    list.forEach(({ fi, d }, i) => {
      frames[fi].push({ slot: s, x: d.x, y: d.y, w: d.w, h: d.h, rot: d.rot, poly: d.poly });
      const next = list[i + 1];
      // al empezar/terminar un tramo cerca del corte de toma, la cara se mantiene hasta el corte
      const shotStart = cuts.filter((c) => c <= fi).pop() ?? 0;
      const shotEnd = (cuts.find((c) => c > fi) ?? frames.length) - 1;
      const prev = list[i - 1];
      if ((!prev || prev.fi < shotStart) && fi - shotStart > 0 && fi - shotStart <= HOLD)
        for (let k = shotStart; k < fi; k++) frames[k].push({ slot: s, x: d.x, y: d.y, w: d.w, h: d.h, rot: d.rot, poly: d.poly, interp: true });
      if ((!next || next.fi > shotEnd) && shotEnd - fi > 0 && shotEnd - fi <= HOLD)
        for (let k = fi + 1; k <= shotEnd; k++) frames[k].push({ slot: s, x: d.x, y: d.y, w: d.w, h: d.h, rot: d.rot, poly: d.poly, interp: true });
      if (!next) return;
      const gap = next.fi - fi;
      if (gap <= 1 || gap > maxGap) return;
      if (cuts.some((c) => c > fi && c <= next.fi)) return; // no se interpola entre tomas distintas
      const jump = Math.hypot(next.d.x - d.x, next.d.y - d.y);
      if (jump > Math.max(d.w, next.d.w) * 1.5) return; // es un corte de escena, no un hueco
      for (let k = 1; k < gap; k++) {
        const t = k / gap;
        const src = t < 0.5 ? d : next.d;
        const p = { x: lerp(d.x, next.d.x, t), y: lerp(d.y, next.d.y, t), w: lerp(d.w, next.d.w, t), h: lerp(d.h, next.d.h, t) };
        frames[fi + k].push({ slot: s, ...p, rot: lerp(d.rot, next.d.rot, t), poly: movePoly(src.poly, src, p), interp: true });
      }
    });
  }
  return { fps: det.fps, width: det.width, height: det.height, slots, frameCount: det.frameCount, frames };
}

export function maxSimultaneous(pos: Positions) {
  return pos.frames.reduce((m, f) => Math.max(m, f.length), 0);
}
