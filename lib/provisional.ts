"use client";
import { detectFace } from "./face-detect";
import { cropFace } from "./face-crop";
import { prepareFace } from "./face-fill";
import { bakeFilter, type FaceSource } from "./face-draw";

/**
 * Caras provisionales: fotos completas (no recortes) que ocupan los puestos libres del video.
 * A cada una se le busca la cara, se encuadra con la forma del duende y pasa por el mismo
 * arreglo de color que las caras de los participantes. La foto sin cara detectable se descarta.
 */
export async function cargarProvisionales(): Promise<FaceSource[]> {
  const r = await fetch("/api/provisional", { cache: "no-store" });
  const { caras } = (r.ok ? await r.json() : { caras: [] }) as { caras: string[] };
  const listas: FaceSource[] = [];
  for (const url of caras ?? []) {
    try {
      const bmp = await createImageBitmap(await (await fetch(url)).blob());
      const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k);
      c.height = Math.round(bmp.height * k);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      const oval = await detectFace(c);
      if (!oval) continue;
      const lista = bakeFilter(await prepareFace(cropFace(c, oval).canvas));
      listas.push(await createImageBitmap(lista as HTMLCanvasElement).catch(() => lista));
    } catch (e) {
      console.warn("cara provisional", e);
    }
  }
  return listas;
}
