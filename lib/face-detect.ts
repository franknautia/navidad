"use client";
import type { FaceDetector } from "@mediapipe/tasks-vision";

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

export type Oval = { cx: number; cy: number; w: number; rot: number; mouth: number }; // mouth: 0–1 dentro del óvalo
export const OVAL_RATIO = 1.25; // alto = ancho × 1.25

/** Detecta la cara principal y propone el óvalo y la línea de boca. null si no hay cara. */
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
  // keypoints: 0 ojo der., 1 ojo izq., 2 nariz, 3 boca, 4 oreja der., 5 oreja izq. (normalizados)
  let rot = 0;
  let cx = bb.originX + bb.width / 2;
  let cy = bb.originY + bb.height * 0.47;
  let mouthY: number | null = null;
  if (kp.length >= 4) {
    const re = { x: kp[0].x * W, y: kp[0].y * H }, le = { x: kp[1].x * W, y: kp[1].y * H };
    rot = (Math.atan2(le.y - re.y, le.x - re.x) * 180) / Math.PI;
    if (Math.abs(rot) > 90) rot = rot - Math.sign(rot) * 180;
    const nose = { x: kp[2].x * W, y: kp[2].y * H };
    cx = nose.x;
    cy = nose.y - bb.height * 0.05;
    mouthY = kp[3].y * H;
  }
  const w = bb.width * 1.08;
  const h = w * OVAL_RATIO;
  let mouth = 0.74;
  if (mouthY != null) {
    // distancia de la boca al centro, medida a lo largo del eje del óvalo
    const local = (mouthY - cy) * Math.cos((rot * Math.PI) / 180);
    mouth = Math.min(0.9, Math.max(0.55, 0.5 + local / h + 0.01));
  }
  return { cx, cy, w, rot, mouth };
}
