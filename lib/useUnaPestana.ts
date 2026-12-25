"use client";
import { useEffect } from "react";
import { MARCA } from "./marca";

/**
 * Identidad del celular. En Nautia se guarda en el equipo: cada escaneo del QR abre una pestaña nueva
 * y debe seguir siendo la misma persona, no una rival. En USIL dura lo que la pestaña, como siempre.
 */
export function idDelCelular(clave: string, letra: string): string {
  try {
    const caja = MARCA.nautia ? localStorage : sessionStorage;
    let id = caja.getItem(clave);
    if (!id) { id = crypto.randomUUID(); caja.setItem(clave, id); }
    return id;
  } catch {
    return `${letra}-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  }
}

/** Solo la última pestaña abierta maneja el juego: al activarse avisa a las anteriores, que se retiran. */
export function useUnaPestana(clave: string, activa: boolean, alCeder: () => void) {
  useEffect(() => {
    if (!MARCA.nautia || !activa || typeof BroadcastChannel === "undefined") return;
    const bc = new BroadcastChannel(clave);
    bc.onmessage = alCeder;
    bc.postMessage(1);
    return () => bc.close();
  }, [clave, activa, alCeder]);
}
