"use client";
import { useEffect, useState } from "react";

export const STAGE_W = 1600, STAGE_H = 900;
export const POPPINS = "var(--font-poppins), system-ui, sans-serif";

/** Escala del escenario fijo de 1600 × 900 (el de las maquetas) a la ventana. */
export function useStageScale(w = STAGE_W, h = STAGE_H) {
  const [s, setS] = useState(0);
  useEffect(() => {
    const f = () => setS(Math.min(window.innerWidth / w, window.innerHeight / h));
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, [w, h]);
  return s;
}

export function Stage({ scale, children }: { scale: number; children: React.ReactNode }) {
  return (
    <main className="fixed inset-0 overflow-hidden" style={{ background: "#081540" }}>
      <div
        style={{
          width: STAGE_W, height: STAGE_H, position: "absolute", left: "50%", top: "50%", overflow: "hidden",
          transform: `translate(-50%,-50%) scale(${scale || 1})`, visibility: scale ? "visible" : "hidden",
          ["--caida" as string]: `${STAGE_H + 40}px`,
        }}
      >
        {children}
      </div>
    </main>
  );
}
