"use client";
import { FACE_H, FACE_MARGIN, FACE_W } from "./types";
import { detectFace, OVAL_RATIO, type Oval } from "./face-detect";
import { cropFace } from "./face-crop";
import type { FaceSource } from "./face-draw";

const PAD = 0.35;
const GOOD_FIT = 0.92; // ancho detectado / ancho del óvalo en un recorte bien hecho
const NOSE_BIAS = 0.2; // el detector centra en la nariz: 0.2 × ancho por debajo del centro del óvalo // margen extra alrededor del recorte (rellenado con desenfoque)

/** Lienzo más grande que el recorte: los huecos transparentes se rellenan con la misma foto desenfocada. */
function padded(src: FaceSource) {
  const c = document.createElement("canvas");
  const px = Math.round(FACE_W * PAD), py = Math.round(FACE_H * PAD);
  c.width = FACE_W + 2 * px;
  c.height = FACE_H + 2 * py;
  const ctx = c.getContext("2d")!;
  // base: el color promedio de la foto (para que nunca quede un hueco blanco o transparente)
  const one = document.createElement("canvas");
  one.width = one.height = 1;
  const o1 = one.getContext("2d")!;
  o1.drawImage(src, 0, 0, 1, 1);
  const [r, g, b, a] = o1.getImageData(0, 0, 1, 1).data;
  const k = a ? 255 / a : 0; // compensa los bordes transparentes en el promedio
  ctx.fillStyle = `rgb(${Math.min(255, r * k)},${Math.min(255, g * k)},${Math.min(255, b * k)})`;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.filter = "blur(14px)";
  ctx.drawImage(src, -px * 0.6, -py * 0.6, c.width + px * 1.2, c.height + py * 1.2);
  ctx.filter = "none"; // encima, la foto nítida (sus bordes transparentes dejan ver el relleno)
  ctx.drawImage(src, px, py, FACE_W, FACE_H);
  return { c, px, py };
}

/**
 * Si la persona recortó mal (mucho fondo alrededor o la cara corrida), vuelve a encuadrar
 * la cara usando el detector; si el recorte ya está bien, lo deja tal cual.
 * También rellena los bordes vacíos (óvalo que se salió de la foto) para que no se vea blanco.
 */
/** Reencuadre hecho a mano (px del recorte FACE_W×FACE_H): centro x, mentón y ancho de la cara. */
export type ManualFit = { cx: number; chin: number; w: number };

export async function fitFace(src: FaceSource, mouth: number, manual?: ManualFit | null): Promise<{ img: FaceSource; mouth: number }> {
  const { c, px, py } = padded(src);
  if (manual) {
    const h = manual.w * OVAL_RATIO;
    const top = manual.chin - h;
    const o: Oval = { cx: px + manual.cx, cy: py + top + h / 2, w: manual.w, rot: 0, mouth: (mouth * FACE_H - top) / h }; // la boca que marcó la persona, sin cambiarla
    const { canvas, mouthLine } = cropFace(c, o);
    return { img: canvas, mouth: Math.min(0.92, Math.max(0.5, mouthLine)) };
  }
  const ovalW = FACE_W / FACE_MARGIN; // ancho del óvalo que marcó la persona, dentro del recorte
  const ucx = px + FACE_W / 2, ucy = py + FACE_H / 2;
  let det: Oval | null = null;
  try {
    det = await detectFace(c);
  } catch {
    det = null;
  }
  let o: Oval = { cx: ucx, cy: ucy, w: ovalW, rot: 0, mouth: 0.5 + (mouth - 0.5) * FACE_MARGIN };
  if (det) {
    // En un recorte bien hecho el detector ve la cara a ~0.92 del óvalo y centrada en la nariz
    // (un poco más abajo que el centro del óvalo, que incluye la frente).
    const cy = det.cy - NOSE_BIAS * det.w;
    const off = Math.hypot(det.cx - ucx, cy - ucy);
    const loose = det.w < ovalW * GOOD_FIT * 0.85; // mucho fondo alrededor
    const shifted = off > ovalW * 0.12; // cara corrida
    if (loose || shifted) {
      const w = loose ? Math.min(ovalW, Math.max(ovalW * 0.5, det.w / GOOD_FIT)) : ovalW;
      o = { cx: det.cx, cy, w, rot: Math.abs(det.rot) > 10 ? det.rot : 0, mouth };
      // la línea de boca que marcó la persona, llevada al nuevo encuadre
      const h = w * OVAL_RATIO;
      const m = 0.5 + (py + mouth * FACE_H - cy) / h;
      o.mouth = m > 0.52 && m < 0.95 ? m : det.mouth;
    }
  }
  const { canvas, mouthLine } = cropFace(c, o);
  return { img: canvas, mouth: Math.min(0.92, Math.max(0.5, mouthLine)) };
}
