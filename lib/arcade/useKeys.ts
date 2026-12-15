"use client";
import { useEffect, useRef } from "react";

export type Tecla = "arriba" | "abajo" | "izq" | "der" | "espacio" | "enter";
const MAPA: Record<string, Tecla> = {
  ArrowUp: "arriba", ArrowDown: "abajo", ArrowLeft: "izq", ArrowRight: "der",
  w: "arriba", s: "abajo", a: "izq", d: "der", W: "arriba", S: "abajo", A: "izq", D: "der",
  " ": "espacio", Spacebar: "espacio", Enter: "enter",
};
const nuevas = (): Record<Tecla, boolean> => ({ arriba: false, abajo: false, izq: false, der: false, espacio: false, enter: false });

/**
 * Teclado del juego. Devuelve qué teclas están apretadas ahora y avisa de cada pulsación nueva
 * (sin la repetición automática de mantener la tecla). Las flechas y el espacio no mueven la página.
 * Si la ventana pierde el foco, todas las teclas se sueltan.
 * `enPartida` dice si se está jugando: fuera de la partida, Enter y espacio sobre un botón o enlace
 * con foco siguen activando ese botón.
 */
export function useKeys(alPulsar: (t: Tecla, letra: string) => void, enPartida: () => boolean) {
  const teclas = useRef(nuevas());
  const cb = useRef({ alPulsar, enPartida });
  cb.current = { alPulsar, enPartida };
  useEffect(() => {
    const baja = (e: KeyboardEvent) => {
      const t = MAPA[e.key];
      if (!t || e.ctrlKey || e.metaKey || e.altKey) return;
      const enControl = e.target instanceof Element && !!e.target.closest("a,button");
      if ((t === "enter" || t === "espacio") && enControl && !cb.current.enPartida()) return;
      e.preventDefault();
      if (e.repeat) return;
      teclas.current[t] = true;
      cb.current.alPulsar(t, e.key);
    };
    const sube = (e: KeyboardEvent) => { const t = MAPA[e.key]; if (t) teclas.current[t] = false; };
    const soltar = () => { teclas.current = nuevas(); };
    const oculta = () => { if (document.hidden) soltar(); };
    window.addEventListener("keydown", baja);
    window.addEventListener("keyup", sube);
    window.addEventListener("blur", soltar);
    document.addEventListener("visibilitychange", oculta);
    return () => {
      window.removeEventListener("keydown", baja);
      window.removeEventListener("keyup", sube);
      window.removeEventListener("blur", soltar);
      document.removeEventListener("visibilitychange", oculta);
    };
  }, []);
  return teclas;
}
