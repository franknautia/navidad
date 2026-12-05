"use client";
import type { FaceDetector } from "@mediapipe/tasks-vision";
import { ELF_BOTTOM, ELF_RATIO, ELF_TOP } from "./elf-shape";

let detectorPromise: Promise<FaceDetector> | null = null;

/** Carga MediaPipe Face Detector (WASM y modelo servidos desde este mismo sitio). */
export function getFaceDetector() {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const { FaceDetector, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
      const opts = (delegate: "GPU" | "CPU") => ({
        baseOptions: { modelAssetPath: "/mediapipe/blaze_face_short_range.tflite", delegate },
        runningMode: "IMAGE" as const,
        minDetectionConfidence: 0.5,
      });
      try {
        return await FaceDetector.createFromOptions(fileset, opts("GPU"));
      } catch {
        return await FaceDetector.createFromOptions(fileset, opts("CPU"));
      }
    })();
    detectorPromise.catch(() => (detectorPromise = null));
  }
  return detectorPromise;
}

export type Oval = { cx: number; cy: number; w: number; rot: number; mouth: number }; // caja de la cara (forma del duende); mouth ya no se usa
export const OVAL_RATIO = ELF_RATIO; // alto = ancho × ELF_RATIO (la forma de la cara del duende)

/**
 * Propone el encuadre con la forma de la cara del duende: el ala del gorro a media frente,
 * la barbilla en el borde de abajo y las mejillas llenan el ancho. null si no hay cara.
 */
export async function detectFace(canvas: HTMLCanvasElement): Promise<Oval | null> {
  const det = await getFaceDetector();
  const res = det.detect(canvas);
  const best = res.detections
    .filter((d) => d.boundingBox)
    .sort((a, b) => b.boundingBox!.width * b.boundingBox!.height - a.boundingBox!.width * a.boundingBox!.height)[0];
  if (!best) return null;
  const bb = best.boundingBox!;
  if (bb.width < canvas.width * 0.06) return null; // cara demasiado pequeña
  const kp = best.keypoints ?? [];
  const W = canvas.width, H = canvas.height;
  const bottomY = bb.originY + bb.height * 0.98; // barbilla
  if (kp.length < 6) {
    const w = bb.width * 1.0;
    const h = w * OVAL_RATIO;
    return { cx: bb.originX + bb.width / 2, cy: bottomY - ELF_BOTTOM * h, w, rot: 0, mouth: 0.74 };
  }
  // keypoints: 0 ojo der., 1 ojo izq., 2 nariz, 3 boca, 4 oreja der., 5 oreja izq. (normalizados)
  const P = kp.map((k) => ({ x: k.x * W, y: k.y * H }));
  let rot = (Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x) * 180) / Math.PI;
  if (Math.abs(rot) > 90) rot = rot - Math.sign(rot) * 180;
  const r = (rot * Math.PI) / 180;
  const down = { x: -Math.sin(r), y: Math.cos(r) }; // eje vertical de la cara
  const eyes = { x: (P[0].x + P[1].x) / 2, y: (P[0].y + P[1].y) / 2 };
  const mouth = P[3];
  const d = Math.max(1, (mouth.x - eyes.x) * down.x + (mouth.y - eyes.y) * down.y); // ojos → boca
  const ears = Math.hypot(P[5].x - P[4].x, P[5].y - P[4].y);
  // el ala del gorro va a media frente (se ven frente y ojos) y la barbilla en el borde de abajo,
  // medidos sobre el eje de la cara desde los ojos
  const top = -0.75 * d;
  const chin = Math.min(d * 1.75, Math.max(d * 1.3, (bottomY - eyes.y) / Math.max(0.5, Math.cos(r))));
  const span = chin - top;
  const w = Math.min(ears * 1.35, Math.max(ears * 0.95, span / (ELF_BOTTOM - ELF_TOP) / OVAL_RATIO));
  const h = w * OVAL_RATIO;
  // centro de la caja: la barbilla queda en el borde de abajo de la forma
  const along = chin - ELF_BOTTOM * h;
  const cx = eyes.x + down.x * along;
  const cy = eyes.y + down.y * along;
  return { cx, cy, w, rot, mouth: 0.74 };
}
