import { FACE_H, FACE_MARGIN, FACE_W } from "./types";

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
  const DW = p.w * FACE_MARGIN * 1.04;
  const DH = p.h * FACE_MARGIN * 1.04;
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
  const gap = Math.min(1, jaw) * DH * 0.11;
  // mandíbula (baja)
  ctx.drawImage(img, 0, mySrc, sw, sh - mySrc, left, top + myDst + gap, DW, DH - myDst);
  // relleno de piel: la franja de la línea de boca estirada sobre el hueco
  ctx.drawImage(img, 0, Math.max(0, mySrc - 1), sw, 2, left, top + myDst - 1, DW, gap + 2);
  // interior de la boca
  ctx.fillStyle = "#3a0c10";
  ctx.beginPath();
  ctx.ellipse(0, top + myDst + gap / 2, DW * 0.15, gap / 2 + 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillRect(-DW * 0.08, top + myDst, DW * 0.16, Math.min(gap * 0.18, DH * 0.015));
  // parte de arriba (frente, ojos, nariz)
  ctx.drawImage(img, 0, 0, sw, mySrc, left, top, DW, myDst);
  ctx.restore();
}

/** Carga una imagen y la deja pre-escalada y decodificada para dibujar rápido. */
export async function loadFaceBitmap(url: string): Promise<ImageBitmap | HTMLImageElement> {
  const res = await fetch(url);
  const blob = await res.blob();
  try {
    return await createImageBitmap(blob, { resizeWidth: FACE_W, resizeHeight: FACE_H, resizeQuality: "high" });
  } catch {
    const img = new Image();
    img.src = URL.createObjectURL(blob);
    await img.decode();
    return img;
  }
}
