"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { MARCA } from "@/lib/marca";
import { VISTA } from "./config";

/**
 * ¿El juego está abierto en un celular? `null` mientras no se sabe (primer dibujo). Las tabletas y las laptops con
 * pantalla táctil cuentan como pantalla grande: conservan el QR y los botones. Solo en la versión Nautia.
 */
export function useCelular(): boolean | null {
  const [es, setEs] = useState<boolean | null>(null);
  useEffect(() => {
    setEs(MARCA.nautia && window.matchMedia("(pointer: coarse)").matches && Math.min(window.screen.width, window.screen.height) < 600);
  }, []);
  return es;
}

/** Cómo está puesto el escenario: escala y si va girado un cuarto de vuelta (celular parado). */
export type Vista = { ancho: number; escala: number; girada: boolean; vertical: boolean };
export const VistaCtx = createContext<Vista>({ ancho: 1600, escala: 0, girada: false, vertical: false });
export const useVista = () => useContext(VistaCtx);

/** Calcula la vista para un celular. En la portada con el celular parado no se gira: el juego se ve arriba, como una foto. */
export function useVistaCelular(activo: boolean, portada: boolean): Vista {
  const [t, setT] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!activo) return;
    // al abrir el teclado algunos navegadores achican la ventana: eso no es girar el celular
    const f = () => setT((v) => (document.activeElement instanceof HTMLInputElement && v.w === window.innerWidth ? v : { w: window.innerWidth, h: window.innerHeight }));
    const cierra = () => setTimeout(f, 350);
    f();
    window.addEventListener("resize", f);
    document.addEventListener("focusout", cierra);
    return () => { window.removeEventListener("resize", f); document.removeEventListener("focusout", cierra); };
  }, [activo]);
  const vertical = t.h > t.w, girada = vertical && !portada;
  const largo = Math.max(t.w, t.h), corto = Math.min(t.w, t.h);
  const deFoto = vertical && portada;
  // múltiplo de 40 para que los cerros terminen justo en el borde
  const ancho = !activo || !corto || deFoto ? 1600 : Math.max(1600, Math.min(2200, Math.ceil((900 * largo) / corto / 40) * 40));
  const escala = deFoto ? t.w / 1600 : ancho === 1600 || ancho === 2200 ? Math.min(largo / ancho, corto / 900) : corto / 900;
  useEffect(() => {
    if (!activo) return;
    VISTA.ancho = ancho; VISTA.marcador = 1.35;
    return () => { VISTA.ancho = 1600; VISTA.marcador = 1; };
  }, [activo, ancho]);
  return { ancho, escala, girada, vertical };
}

/** Pantalla completa y horizontal donde el navegador lo permite (Android). En iPhone no existe: el juego se gira solo. */
export async function pantallaCompleta() {
  try {
    if (!document.fullscreenElement && document.fullscreenEnabled) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape");
  } catch {}
}
export function dejarPantallaCompleta() {
  try { screen.orientation?.unlock?.(); } catch {}
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
