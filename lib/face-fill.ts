"use client";
import type { ImageSegmenter } from "@mediapipe/tasks-vision";
import type { FaceSource } from "./face-draw";

/**
 * Prepara cada cara para la pantalla con una sola segmentación:
 *
 * 1. Color: la luz de cada foto es distinta (una sale rosada, otra fría, otra amarillenta). Se mide
 *    el tono de la piel de la cara y se acerca un 40 % a un tono de piel neutro, sin cambiar qué tan
 *    clara u oscura es la piel (la luminosidad se conserva). Si la foto está muy oscura, se aclara
 *    un poco (máx. 25 %).
 *
 * 2. Relleno de costados: el fondo de la foto que cae dentro de la forma del duende (una pared
 * blanca, una ventana) se reemplaza por los colores de la propia persona extendidos hacia afuera
 * y oscurecidos lejos de ella, como la sombra del gorro sobre la cara.
 *
 * Usa el segmentador de MediaPipe de varias clases (pelo, piel, accesorios como lentes o aretes);
 * todo lo que no es persona se rellena. Se aplica en /pantalla al cargar cada cara (no toca la
 * foto guardada). Si el modelo no carga, la cara queda como estaba.
 */

let segPromise: Promise<ImageSegmenter> | null = null;

function getSegmenter() {
  if (!segPromise) {
    segPromise = (async () => {
      const { ImageSegmenter, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const fs = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
      return ImageSegmenter.createFromOptions(fs, {
        baseOptions: { modelAssetPath: "/mediapipe/selfie_multiclass_256x256.tflite", delegate: "CPU" },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      });
    })();
    segPromise.catch(() => (segPromise = null));
  }
  return segPromise;
}

// clases del modelo: 0 fondo, 1 pelo, 2 piel del cuerpo, 3 piel de la cara, 4 ropa, 5 accesorios
const PERSON = [1, 2, 3, 5];
const FACE_SKIN = 3;
// tono de piel neutro (proporciones R/G y B/G de la piel bajo luz blanca)
const SKIN_RG = 1.33, SKIN_BG = 0.8;
const BALANCE = 0.4; // cuánto se acerca cada foto a ese tono

/** Ganancias R, G, B para corregir el tono de la luz de la foto, medidas en la piel de la cara. */
function colorGains(d: Uint8ClampedArray, skin: Float32Array, mw: number, mh: number, W: number, H: number): [number, number, number] {
  let R = 0, G = 0, B = 0, n = 0;
  const Y: number[] = [];
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) {
      if (skin[Math.floor((y * mh) / H) * mw + Math.floor((x * mw) / W)] < 0.8) continue;
      const i = (y * W + x) * 4;
      R += d[i];
      G += d[i + 1];
      B += d[i + 2];
      n++;
      Y.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    }
  if (n < 500 || G <= 0) return [1, 1, 1]; // poca piel visible: no se toca
  const rg = R / G, bg = B / G;
  const clampG = (v: number) => Math.min(1.12, Math.max(0.88, v));
  let gr = clampG(Math.pow(SKIN_RG / rg, BALANCE)), gb = clampG(Math.pow(SKIN_BG / bg, BALANCE)), gg = 1;
  // misma luminosidad de la piel que antes
  const mR = R / n, mG = G / n, mB = B / n;
  const y0 = 0.2126 * mR + 0.7152 * mG + 0.0722 * mB;
  const y1 = 0.2126 * mR * gr + 0.7152 * mG * gg + 0.0722 * mB * gb;
  let k = y0 / y1;
  // foto oscura (las luces de la piel no llegan a 140): se aclara un poco
  Y.sort((a, b) => a - b);
  const p95 = Y[Math.floor(Y.length * 0.95)];
  if (p95 < 140) k *= Math.min(1.25, 140 / Math.max(1, p95));
  gr *= k;
  gg *= k;
  gb *= k;
  return [gr, gg, gb];
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** Push–pull: los colores con alfa 1 se extienden suavemente a los píxeles con alfa 0. */
function pushPull(rgb: Float32Array, a: Float32Array, w: number, h: number) {
  type L = { rgb: Float32Array; a: Float32Array; w: number; h: number };
  const levels: L[] = [{ rgb, a, w, h }];
  while (levels[levels.length - 1].w > 4) {
    const F = levels[levels.length - 1];
    const nw = Math.ceil(F.w / 2), nh = Math.ceil(F.h / 2);
    const nr = new Float32Array(nw * nh * 3), na = new Float32Array(nw * nh);
    for (let y = 0; y < F.h; y++)
      for (let x = 0; x < F.w; x++) {
        const i = y * F.w + x, j = (y >> 1) * nw + (x >> 1), al = F.a[i] / 4;
        na[j] += al;
        nr[j * 3] += F.rgb[i * 3] * al;
        nr[j * 3 + 1] += F.rgb[i * 3 + 1] * al;
        nr[j * 3 + 2] += F.rgb[i * 3 + 2] * al;
      }
    for (let j = 0; j < nw * nh; j++) {
      if (na[j] > 0) for (let k = 0; k < 3; k++) nr[j * 3 + k] /= na[j];
      na[j] = Math.min(1, na[j] * 2.2);
    }
    levels.push({ rgb: nr, a: na, w: nw, h: nh });
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const F = levels[l], C = levels[l + 1];
    for (let y = 0; y < F.h; y++)
      for (let x = 0; x < F.w; x++) {
        const i = y * F.w + x, al = F.a[i];
        if (al >= 1) continue;
        const fx = Math.min(C.w - 1, Math.max(0, (x - 0.5) / 2)), fy = Math.min(C.h - 1, Math.max(0, (y - 0.5) / 2));
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const x1 = Math.min(C.w - 1, x0 + 1), y1 = Math.min(C.h - 1, y0 + 1);
        const tx = fx - x0, ty = fy - y0;
        for (let k = 0; k < 3; k++) {
          const c =
            (C.rgb[(y0 * C.w + x0) * 3 + k] * (1 - tx) + C.rgb[(y0 * C.w + x1) * 3 + k] * tx) * (1 - ty) +
            (C.rgb[(y1 * C.w + x0) * 3 + k] * (1 - tx) + C.rgb[(y1 * C.w + x1) * 3 + k] * tx) * ty;
          F.rgb[i * 3 + k] = F.rgb[i * 3 + k] * al + c * (1 - al);
        }
        F.a[i] = 1;
      }
  }
  return levels[0].rgb;
}

export async function prepareFace(src: FaceSource): Promise<FaceSource> {
  try {
    const seg = await getSegmenter();
    const W = src.width, H = src.height;
    const c = canvas(W, H);
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(src, 0, 0, W, H);
    const res = seg.segment(c);
    const masks = res.confidenceMasks ?? [];
    if (masks.length < 6) {
      masks.forEach((m) => m.close());
      return src;
    }
    const mw = masks[0].width, mh = masks[0].height;
    const arr = PERSON.map((k) => masks[k].getAsFloat32Array());
    const skin = masks[FACE_SKIN].getAsFloat32Array();
    const small = canvas(mw, mh);
    const sctx = small.getContext("2d")!;
    const si = sctx.createImageData(mw, mh);
    let person = 0;
    for (let i = 0; i < mw * mh; i++) {
      let p = 0;
      for (const a of arr) p += a[i];
      p = Math.max(0, Math.min(1, p));
      person += p;
      si.data[i * 4] = si.data[i * 4 + 1] = si.data[i * 4 + 2] = p * 255;
      si.data[i * 4 + 3] = 255;
    }
    if (person < mw * mh * 0.15) {
      masks.forEach((m) => m.close());
      return src; // el modelo no ve a nadie: mejor no tocar
    }
    sctx.putImageData(si, 0, 0);
    // máscara al tamaño de la cara: suave para mezclar y muy suave para la sombra
    const read = (blur: number) => {
      const b = canvas(W, H);
      const bx = b.getContext("2d", { willReadFrequently: true })!;
      bx.filter = `blur(${blur}px)`;
      bx.drawImage(small, 0, 0, W, H);
      return bx.getImageData(0, 0, W, H).data;
    };
    const md = read(Math.max(1, Math.round(W / 170)));
    const fd = read(Math.round(W / 28));
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    const [gr, gg, gb] = colorGains(d, skin, mw, mh, W, H);
    masks.forEach((m) => m.close());
    console.info("cara color", [gr, gg, gb].map((g) => g.toFixed(3)).join(" "));
    const a = new Float32Array(W * H), rgb = new Float32Array(W * H * 3);
    for (let i = 0; i < W * H; i++) {
      a[i] = md[i * 4] > 153 ? 1 : 0; // solo lo que es claramente persona alimenta el relleno
      rgb[i * 3] = d[i * 4];
      rgb[i * 3 + 1] = d[i * 4 + 1];
      rgb[i * 3 + 2] = d[i * 4 + 2];
    }
    const fill = pushPull(rgb, a, W, H);
    for (let i = 0; i < W * H; i++) {
      const m = Math.min(1, Math.max(0, (md[i * 4] / 255 - 0.15) / 0.6));
      if (m < 1) {
        const shade = 0.55 + 0.45 * (fd[i * 4] / 255); // más oscuro lejos de la persona
        for (let k = 0; k < 3; k++) d[i * 4 + k] = d[i * 4 + k] * m + fill[i * 3 + k] * shade * (1 - m);
      }
      d[i * 4] *= gr; // Uint8ClampedArray: se recorta solo a 0–255
      d[i * 4 + 1] *= gg;
      d[i * 4 + 2] *= gb;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  } catch (e) {
    console.warn("preparar cara", e);
    return src;
  }
}
