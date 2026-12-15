"use client";
import { detectFace } from "./face-detect";
import { cropFace } from "./face-crop";
import { prepareFace } from "./face-fill";
import { useEffect, useState } from "react";
import { bakeFilter, type FaceSource } from "./face-draw";

/** Cara provisional lista: `img` para el video y `url` (el recorte) para los duendes de la sala y del panel. */
export type CaraProvisional = { img: FaceSource; url: string };

/**
 * Caras provisionales: fotos completas (no recortes) que ocupan los puestos libres del video.
 * A cada una se le busca la cara, se encuadra con la forma del duende y pasa por el mismo
 * arreglo de color que las caras de los participantes. La foto sin cara detectable se descarta.
 */
export async function cargarProvisionales(): Promise<CaraProvisional[]> {
  const r = await fetch("/api/provisional", { cache: "no-store" });
  const { caras } = (r.ok ? await r.json() : { caras: [] }) as { caras: string[] };
  const listas: CaraProvisional[] = [];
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
      const recorte = cropFace(c, oval).canvas;
      const blob = await new Promise<Blob | null>((ok) => recorte.toBlob(ok, "image/jpeg", 0.9));
      const lista = bakeFilter(await prepareFace(recorte));
      listas.push({ img: await createImageBitmap(lista as HTMLCanvasElement).catch(() => lista), url: blob ? URL.createObjectURL(blob) : "" });
    } catch (e) {
      console.warn("cara provisional", e);
    }
  }
  return listas;
}

let unaVez: Promise<CaraProvisional[]> | null = null;
/** Las caras provisionales, preparadas una sola vez por página. Lista vacía mientras cargan o si no hay. */
export function useProvisionales(): CaraProvisional[] {
  const [caras, setCaras] = useState<CaraProvisional[]>([]);
  useEffect(() => {
    let vivo = true;
    (unaVez ??= cargarProvisionales().catch(() => [])).then((l) => { if (vivo) setCaras(l); });
    return () => { vivo = false; };
  }, []);
  return caras;
}
/** Cara para un puesto libre: la provisional que le toca, o Nachito si no hay. */
export const caraLibre = (caras: CaraProvisional[], puesto: number) => (caras.length && caras[puesto % caras.length].url) || "/nachito_cara.png";
