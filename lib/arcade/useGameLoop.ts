"use client";
import { useEffect, useRef } from "react";

/** Tope de un cuadro: 3 cuadros de 60 fps. Si la pestaña estuvo oculta, el juego no «salta». */
export const DT_MAX = 3 / 60;

/** Llama a cb(dt, ahora) en cada cuadro del navegador. dt y ahora van en segundos; dt queda entre 0 y 3 cuadros. */
export function useGameLoop(cb: (dt: number, ahora: number) => void) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    let raf = 0, antes = performance.now();
    const cuadro = (t: number) => {
      const dt = Math.max(0, Math.min(DT_MAX, (t - antes) / 1000));
      antes = t;
      ref.current(dt, t / 1000);
      raf = requestAnimationFrame(cuadro);
    };
    raf = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(raf);
  }, []);
}

/** Parte dt en pasos de a lo más 1/60 s, para que la física no dependa de los hercios de la pantalla. */
export function enPasos(dt: number, paso: (h: number) => void) {
  let resto = dt;
  while (resto > 1e-6) { const h = Math.min(1 / 60, resto); paso(h); resto -= h; }
}
