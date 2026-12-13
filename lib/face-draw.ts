import { FACE_H, FACE_MARGIN, FACE_W } from "./types";

export const FACE_ZOOM = 1.06; // se respeta el óvalo que la persona eligió en su celular
export const FACE_FILTER = "brightness(1.08) contrast(1.12) saturate(1.18) sepia(0.06)";

export type FaceSource = CanvasImageSource & { width: number; height: number };
export type Placement = { x: number; y: number; w: number; h: number; rot: number };

/**
 * Dibuja una cara recortada (FACE_W×FACE_H) sobre el óvalo (x, y, w, h, rot en px del canvas).
 * - clip: polígono del óvalo blanco del video (la cara solo se pinta ahí, así queda bajo el gorro).
 * - mouth: línea de boca relativa (0–1) dentro del recorte; jaw: apertura 0–1.
 */
export function drawFace(
  ctx: CanvasRenderingContext2D,
  img: FaceSource,
  mouth: number | null,
  p: Placement,
  jaw: number,
  extraRotDeg = 0,
  clip?: number[][] | null,
) {
  // El óvalo que la persona ajustó en su celular ocupa el óvalo blanco del video.
  const DW = p.w * FACE_MARGIN * FACE_ZOOM;
  const DH = p.h * FACE_MARGIN * FACE_ZOOM;
  const sw = img.width || FACE_W;
  const sh = img.height || FACE_H;
  ctx.save();
  if (clip && clip.length > 2) {
    ctx.beginPath();
    ctx.moveTo(clip[0][0], clip[0][1]);
    for (let i = 1; i < clip.length; i++) ctx.lineTo(clip[i][0], clip[i][1]);
    ctx.closePath();
    ctx.clip();
  }
  ctx.translate(p.x, p.y);
  ctx.rotate(((p.rot + extraRotDeg) * Math.PI) / 180);
  const top = -DH / 2, left = -DW / 2;
  if (mouth == null || jaw <= 0.01) {
    ctx.drawImage(img, 0, 0, sw, sh, left, top, DW, DH);
    ctx.restore();
    return;
  }
  const mySrc = mouth * sh;
  const myDst = mouth * DH;
  const gap = Math.min(1, jaw) * DH * 0.06;
  // mandíbula (baja)
  ctx.drawImage(img, 0, mySrc, sw, sh - mySrc, left, top + myDst + gap, DW, DH - myDst);
  // relleno de piel: la franja de la línea de boca estirada sobre el hueco
  ctx.drawImage(img, 0, Math.max(0, mySrc - 1), sw, 2, left, top + myDst - 1, DW, gap + 2);
  // parte de arriba (frente, ojos, nariz)
  ctx.drawImage(img, 0, 0, sw, mySrc, left, top, DW, myDst);
  ctx.restore();
}

/**
 * Igual que drawFace, pero con el borde difuminado y opacidad: la cara se pinta en una capa
 * aparte, se le borra suavemente el borde (feather px) y la capa se pega sobre el video.
 * El borde se borra con trazos sobre el contorno (funciona en todos los navegadores, sin ctx.filter).
 * light < 1 oscurece la cara (luz de la toma).
 */
export function drawSoftFace(
  ctx: CanvasRenderingContext2D,
  layer: HTMLCanvasElement,
  img: FaceSource,
  p: Placement,
  clip: number[][],
  feather: number,
  alpha = 1,
  light = 1,
) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of clip) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  x0 = Math.max(0, Math.floor(x0) - 2);
  y0 = Math.max(0, Math.floor(y0) - 2);
  x1 = Math.min(ctx.canvas.width, Math.ceil(x1) + 2);
  y1 = Math.min(ctx.canvas.height, Math.ceil(y1) + 2);
  const w = x1 - x0, h = y1 - y0;
  if (w < 2 || h < 2 || alpha <= 0) return;
  if (layer.width < w) layer.width = w;
  if (layer.height < h) layer.height = h;
  const l = layer.getContext("2d")!;
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.globalCompositeOperation = "source-over";
  l.clearRect(0, 0, w, h);
  l.setTransform(1, 0, 0, 1, -x0, -y0);
  drawFace(l, img, null, p, 0, 0, clip);
  if (light < 0.995) {
    // la cara toma la luz de la escena: en las tomas oscuras se oscurece un poco
    const v = Math.round(255 * light);
    l.globalCompositeOperation = "multiply";
    l.fillStyle = `rgb(${v},${v},${v})`;
    l.beginPath();
    l.moveTo(clip[0][0], clip[0][1]);
    for (let i = 1; i < clip.length; i++) l.lineTo(clip[i][0], clip[i][1]);
    l.closePath();
    l.fill();
    l.globalCompositeOperation = "source-over";
  }
  if (feather > 0.5) {
    l.globalCompositeOperation = "destination-out";
    l.lineJoin = "round";
    l.beginPath();
    l.moveTo(clip[0][0], clip[0][1]);
    for (let i = 1; i < clip.length; i++) l.lineTo(clip[i][0], clip[i][1]);
    l.closePath();
    // 4 trazos de ancho creciente: el borde queda en 18 %, 27 %, 42 %, 65 % y luego 100 % de opacidad
    const STEPS = 4;
    l.strokeStyle = "rgba(0,0,0,0.35)";
    for (let i = 1; i <= STEPS; i++) {
      l.lineWidth = (2 * feather * i) / STEPS;
      l.stroke();
    }
    l.globalCompositeOperation = "source-over";
  }
  l.setTransform(1, 0, 0, 1, 0, 0);
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha;
  ctx.drawImage(layer, 0, 0, w, h, x0, y0, w, h);
  ctx.globalAlpha = prev;
}

/** Carga una imagen y la deja pre-escalada y decodificada para dibujar rápido. */
export async function loadFaceBitmap(url: string, filter = false): Promise<FaceSource> {
  const res = await fetch(url);
  const blob = await res.blob();
  let src: ImageBitmap | HTMLImageElement;
  try {
    src = await createImageBitmap(blob, { resizeWidth: FACE_W, resizeHeight: FACE_H, resizeQuality: "high" });
  } catch {
    const img = new Image();
    img.src = URL.createObjectURL(blob);
    await img.decode();
    src = img;
  }
  return filter ? bakeFilter(src) : src;
}

/** El filtro se aplica una sola vez al cargar (aplicarlo en cada cuadro retrasaba el dibujo). */
export function bakeFilter(src: CanvasImageSource): FaceSource {
  const c = document.createElement("canvas");
  c.width = FACE_W;
  c.height = FACE_H;
  const ctx = c.getContext("2d")!;
  ctx.filter = FACE_FILTER;
  ctx.drawImage(src, 0, 0, FACE_W, FACE_H);
  return c;
}
