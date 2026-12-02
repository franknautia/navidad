import { FACE_H, FACE_MARGIN, FACE_W } from "./types";
import { OVAL_RATIO, type Oval } from "./face-detect";

/** Recorta la cara (con margen) en un lienzo FACE_W×FACE_H, enderezada según el giro del óvalo. */
export function cropFace(src: HTMLCanvasElement, o: Oval) {
  const c = document.createElement("canvas");
  c.width = FACE_W;
  c.height = FACE_H;
  const ctx = c.getContext("2d")!;
  const h = o.w * OVAL_RATIO;
  ctx.translate(FACE_W / 2, FACE_H / 2);
  ctx.scale(FACE_W / (o.w * FACE_MARGIN), FACE_H / (h * FACE_MARGIN));
  ctx.rotate((-o.rot * Math.PI) / 180);
  ctx.drawImage(src, -o.cx, -o.cy);
  // línea de boca relativa al recorte completo
  const mouthLine = 0.5 + (o.mouth - 0.5) / FACE_MARGIN;
  return { canvas: c, mouthLine };
}

/** Polígono de una elipse (para recortar con canvas.clip). */
export function ellipsePoly(cx: number, cy: number, rx: number, ry: number, rotDeg = 0, n = 40) {
  const r = (rotDeg * Math.PI) / 180, cs = Math.cos(r), sn = Math.sin(r);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [cx + x * cs - y * sn, cy + x * sn + y * cs];
  });
}
