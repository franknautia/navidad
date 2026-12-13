"use client";
import { FACE_H, FACE_MARGIN, FACE_W } from "./types";
import { detectFace, OVAL_RATIO, type Oval } from "./face-detect";
import { cropFace } from "./face-crop";
import type { FaceSource } from "./face-draw";

const PAD = 0.35; // margen extra alrededor del recorte (rellenado con desenfoque)

/**
 * Lienzo más grande que el recorte, con la foto en (px, py) a tamaño w×h.
 * Los huecos transparentes se rellenan con la misma foto desenfocada (nunca queda blanco).
 */
function padded(src: FaceSource, w: number, h: number) {
  const c = document.createElement("canvas");
  const px = Math.round(w * PAD), py = Math.round(h * PAD);
  c.width = w + 2 * px;
  c.height = h + 2 * py;
  const ctx = c.getContext("2d")!;
  const one = document.createElement("canvas");
  one.width = one.height = 1;
  const o1 = one.getContext("2d")!;
  o1.drawImage(src, 0, 0, 1, 1);
  const [r, g, b, a] = o1.getImageData(0, 0, 1, 1).data;
  const k = a ? 255 / a : 0; // compensa los bordes transparentes en el promedio
  ctx.fillStyle = `rgb(${Math.min(255, r * k)},${Math.min(255, g * k)},${Math.min(255, b * k)})`;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.filter = `blur(${Math.round((14 * w) / 256)}px)`;
  ctx.drawImage(src, -px * 0.6, -py * 0.6, c.width + px * 1.2, c.height + py * 1.2);
  ctx.filter = "none"; // encima, la foto nítida (sus bordes transparentes dejan ver el relleno)
  ctx.drawImage(src, px, py, w, h);
  return { c, px, py };
}

/** Reencuadre hecho a mano para fotos de la demo (px de una foto de 256×320): centro x, barbilla y ancho. */
export type ManualFit = { cx: number; chin: number; w: number };

/**
 * Deja la cara lista para la pantalla, encuadrada con la forma de la cara del duende.
 * - Con ajuste manual: se usa ese encuadre.
 * - Si no: se mira el recorte con el detector y, solo si quedó mal (mucho fondo o la cara corrida),
 *   se vuelve a encuadrar; si está bien, se deja como lo hizo la persona.
 */
export async function fitFace(src: FaceSource, manual?: ManualFit | null): Promise<FaceSource> {
  if (manual) {
    const { c, px, py } = padded(src, FACE_W, FACE_H);
    const k = FACE_W / 256; // los reencuadres están medidos en 256×320
    const mw = manual.w * k;
    const h = mw * OVAL_RATIO;
    const o: Oval = { cx: px + manual.cx * k, cy: py + manual.chin * k - h / 2, w: mw, rot: 0, mouth: 0.74 };
    return cropFace(c, o).canvas;
  }
  // La foto guardada está estirada a lo alto (FACE_W×FACE_H); se mira sin estirar.
  const w0 = FACE_W, h0 = Math.round(FACE_W * OVAL_RATIO);
  const { c, px, py } = padded(src, w0, h0);
  const boxW = w0 / FACE_MARGIN;
  const ucx = px + w0 / 2, ucy = py + h0 / 2;
  let o: Oval = { cx: ucx, cy: ucy, w: boxW, rot: 0, mouth: 0.74 };
  let det: Oval | null = null;
  try {
    det = await detectFace(c);
  } catch {
    det = null;
  }
  if (det) {
    const loose = det.w < boxW * 0.8; // mucho fondo alrededor
    const shifted = Math.hypot(det.cx - ucx, det.cy - ucy) > boxW * 0.12; // cara corrida
    if (loose || shifted) o = { ...det, w: Math.min(det.w, boxW * 1.1), rot: Math.abs(det.rot) > 10 ? det.rot : 0 };
  }
  return cropFace(c, o).canvas;
}
