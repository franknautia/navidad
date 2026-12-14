"use client";
import type { FaceDetector, FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { ELF_BOTTOM, ELF_RATIO, ELF_TOP } from "./elf-shape";

let detectorPromise: Promise<FaceDetector> | null = null;
let landmarkerPromise: Promise<FaceLandmarker> | null = null;
let filesetPromise: ReturnType<typeof loadFileset> | null = null;

async function loadFileset() {
  const { FilesetResolver } = await import("@mediapipe/tasks-vision");
  return FilesetResolver.forVisionTasks("/mediapipe/wasm");
}
function fileset() {
  if (!filesetPromise) {
    filesetPromise = loadFileset();
    filesetPromise.catch(() => (filesetPromise = null));
  }
  return filesetPromise;
}

/** MediaPipe Face Landmarker: 478 puntos de la cara (barbilla, frente, mejillas e iris exactos). */
export function getFaceLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
      const fs = await fileset();
      const opts = (delegate: "GPU" | "CPU") => ({
        baseOptions: { modelAssetPath: "/mediapipe/face_landmarker.task", delegate },
        runningMode: "IMAGE" as const,
        numFaces: 3,
        minFaceDetectionConfidence: 0.5,
      });
      try {
        return await FaceLandmarker.createFromOptions(fs, opts("GPU"));
      } catch {
        return await FaceLandmarker.createFromOptions(fs, opts("CPU"));
      }
    })();
    landmarkerPromise.catch(() => (landmarkerPromise = null));
  }
  return landmarkerPromise;
}

/** Carga MediaPipe Face Detector (WASM y modelo servidos desde este mismo sitio). */
export function getFaceDetector(soloCpu = false) {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const { FaceDetector } = await import("@mediapipe/tasks-vision");
      const fs = await fileset();
      const opts = (delegate: "GPU" | "CPU") => ({
        baseOptions: { modelAssetPath: "/mediapipe/blaze_face_short_range.tflite", delegate },
        runningMode: "IMAGE" as const,
        minDetectionConfidence: 0.5,
      });
      if (soloCpu) return await FaceDetector.createFromOptions(fs, opts("CPU")); // celulares con poca memoria
      try {
        return await FaceDetector.createFromOptions(fs, opts("GPU"));
      } catch {
        return await FaceDetector.createFromOptions(fs, opts("CPU"));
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
 * Primero con los 478 puntos de la cara; si ese modelo no carga o no ve la cara (por ejemplo,
 * una cara muy chica), con el detector simple de 6 puntos.
 */
export async function detectFace(canvas: HTMLCanvasElement, liviano = false): Promise<Oval | null> {
  // modo liviano (celulares con poca memoria): solo el detector simple, sin el modelo de 478 puntos
  if (liviano) return detectFaceBlaze(canvas, true);
  try {
    const lm = await getFaceLandmarker();
    const res = lm.detect(canvas);
    const faces = res.faceLandmarks.filter((f) => f.length >= 468);
    if (faces.length) {
      const span = (f: NormalizedLandmark[]) => Math.hypot((f[454].x - f[234].x) * canvas.width, (f[454].y - f[234].y) * canvas.height);
      const best = faces.sort((a, b) => span(b) - span(a))[0];
      const o = ovalFromLandmarks(best, canvas.width, canvas.height);
      if (o) return o;
    }
  } catch (e) {
    console.warn("face landmarker", e);
  }
  return detectFaceBlaze(canvas);
}

/**
 * Encuadre con los 478 puntos: eje de la cara por los iris, boca (13/14), barbilla (152) y
 * mejillas (234/454). Mismas reglas que con el detector simple, pero con la barbilla real.
 */
function ovalFromLandmarks(f: NormalizedLandmark[], W: number, H: number): Oval | null {
  const P = (i: number) => ({ x: f[i].x * W, y: f[i].y * H });
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  // ojo derecho de la persona (a la izquierda en la foto) e izquierdo: iris si están, si no las comisuras
  const eyeR = f.length >= 478 ? P(468) : mid(P(33), P(133));
  const eyeL = f.length >= 478 ? P(473) : mid(P(362), P(263));
  const cheeks = Math.hypot(P(454).x - P(234).x, P(454).y - P(234).y);
  if (cheeks < W * 0.06) return null; // cara demasiado pequeña
  let rot = (Math.atan2(eyeL.y - eyeR.y, eyeL.x - eyeR.x) * 180) / Math.PI;
  if (Math.abs(rot) > 90) rot = rot - Math.sign(rot) * 180;
  const r = (rot * Math.PI) / 180;
  const down = { x: -Math.sin(r), y: Math.cos(r) };
  const eyes = mid(eyeR, eyeL);
  const along = (p: { x: number; y: number }) => (p.x - eyes.x) * down.x + (p.y - eyes.y) * down.y;
  const d = Math.max(1, along(mid(P(13), P(14)))); // ojos → boca
  const top = -0.75 * d; // ala del gorro a media frente
  const chin = Math.min(d * 1.9, Math.max(d * 1.2, along(P(152)))); // barbilla real
  const span = chin - top;
  const w = Math.min(cheeks * 1.3, Math.max(cheeks * 0.9, span / (ELF_BOTTOM - ELF_TOP) / OVAL_RATIO));
  const h = w * OVAL_RATIO;
  const c = chin - ELF_BOTTOM * h;
  return { cx: eyes.x + down.x * c, cy: eyes.y + down.y * c, w, rot, mouth: 0.74 };
}

/** Encuadre con el detector simple (6 puntos). */
async function detectFaceBlaze(canvas: HTMLCanvasElement, soloCpu = false): Promise<Oval | null> {
  const det = await getFaceDetector(soloCpu);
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
