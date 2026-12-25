"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { Stage, useStageScale, POPPINS, STAGE_W, STAGE_H } from "@/components/navidad/Stage";
import { useGameLoop } from "@/lib/arcade/useGameLoop";
import { usarFuentes, type Ctx } from "@/lib/arcade/draw/comun";
import { VistaCtx, dejarPantallaCompleta, useVistaCelular } from "@/lib/arcade/useCelular";
import { MARCA } from "@/lib/marca";

/**
 * Escenario de un juego arcade: lienzo lógico de 1600 × 900 que se escala completo a la ventana (16:9, sin deformar).
 * En un celular (`celular`) llena toda la pantalla, girado si está parado, y mientras haya `portada` la muestra encima.
 * `cuadro` se llama en cada cuadro con el contexto ya escalado. Los hijos son las capas HTML (intro, botones, resultado).
 */
export function GameStage({ cuadro, etiqueta, celular = false, portada, children }: { cuadro: (c: Ctx, dt: number, ahora: number) => void; etiqueta: string; celular?: boolean; portada?: React.ReactNode; children: React.ReactNode }) {
  const grande = useStageScale();
  const vista = useVistaCelular(celular, !!portada);
  const scale = celular ? vista.escala : grande, ancho = celular ? vista.ancho : STAGE_W;
  const cv = useRef<HTMLCanvasElement>(null);
  const k = useRef(1);

  useEffect(() => {
    const cs = getComputedStyle(document.body);
    usarFuentes(cs.getPropertyValue("--font-poppins").trim(), cs.getPropertyValue("--font-source").trim());
  }, []);

  // El lienzo se dibuja a la resolución real de la pantalla (con tope, para cuidar los 60 fps en 4K).
  useEffect(() => {
    const el = cv.current;
    if (!el || !scale) return;
    k.current = Math.max(0.5, Math.min(celular ? 1.25 : 2, scale * (window.devicePixelRatio || 1)));
    el.width = Math.round(ancho * k.current);
    el.height = Math.round(STAGE_H * k.current);
  }, [scale, ancho, celular]);

  useEffect(() => { if (celular) return dejarPantallaCompleta; }, [celular]); // al salir del juego

  useGameLoop((dt, ahora) => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    c.setTransform(k.current, 0, 0, k.current, 0, 0);
    cuadro(c, dt, ahora);
  });

  if (celular) {
    const foto = !!portada && vista.vertical; // portada con el celular parado: el juego arriba y el texto debajo
    return (
      <VistaCtx.Provider value={vista}>
        <main data-celular-juego data-girada={vista.girada ? "si" : "no"} style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#0D2160", userSelect: "none", WebkitUserSelect: "none" }}>
          <div style={{ position: "absolute", left: "50%", top: foto ? 0 : "50%", width: ancho, height: STAGE_H, overflow: "hidden", visibility: scale ? "visible" : "hidden", transformOrigin: foto ? "50% 0" : "50% 50%", transform: `translate(-50%, ${foto ? "0" : "-50%"}) rotate(${vista.girada ? 90 : 0}deg) scale(${scale || 1})`, color: "#FFFFFF", fontFamily: "var(--font-source), system-ui, sans-serif" }}>
            <canvas ref={cv} width={STAGE_W} height={STAGE_H} role="img" aria-label={etiqueta} style={{ position: "absolute", inset: 0, width: ancho, height: STAGE_H, display: "block" }} />
            {!portada && children}
          </div>
          {portada && scale > 0 && (
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: foto ? 900 * scale : 0, overflowY: "auto", display: "flex", padding: foto ? 0 : 8, background: foto ? "#0D2160" : "rgba(8,21,64,0.4)" }}>{portada}</div>
          )}
        </main>
      </VistaCtx.Provider>
    );
  }

  return (
    <Stage scale={scale}>
      <div style={{ position: "absolute", inset: 0, background: "#0D2160", color: "#FFFFFF", fontFamily: "var(--font-source), system-ui, sans-serif", userSelect: "none", WebkitUserSelect: "none", touchAction: "none" }}>
        <canvas ref={cv} width={STAGE_W} height={STAGE_H} role="img" aria-label={etiqueta} style={{ position: "absolute", inset: 0, width: STAGE_W, height: STAGE_H, display: "block" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MARCA.logo.src} alt={MARCA.logo.alt} style={{ position: "absolute", left: 30, top: MARCA.nautia ? 34 : 22, height: 64 * MARCA.logo.escala, pointerEvents: "none" }} />
        {children}
      </div>
    </Stage>
  );
}

/* ---------- piezas comunes de las capas HTML ---------- */

export function Velo({ fuerte, children }: { fuerte?: boolean; children: React.ReactNode }) {
  return <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: `rgba(8,21,64,${fuerte ? 0.62 : 0.52})` }}>{children}</div>;
}

export function Tarjeta({ ancho, children, style, ...rest }: { ancho: number; children: React.ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} style={{ width: ancho, boxSizing: "border-box", padding: "44px 52px", borderRadius: 32, background: "#0D2160", border: "3px solid #F5D27A", boxShadow: "0 30px 80px rgba(0,0,0,0.45)", textAlign: "center", ...style }}>{children}</div>;
}

export const Sobre = ({ children }: { children: React.ReactNode }) => <p style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: "0.14em", color: "#F5D27A" }}>{children}</p>;

export function Regla({ titulo, color, fondo = "#123086", children }: { titulo: string; color: string; fondo?: string; children: React.ReactNode }) {
  return (
    <div style={{ padding: 16, borderRadius: 18, background: fondo }}>
      <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 25, fontWeight: 800, color }}>{titulo}</p>
      <p style={{ margin: "4px 0 0", fontSize: 17, lineHeight: 1.3 }}>{children}</p>
    </div>
  );
}

export function Dato({ valor, etiqueta, oro, nombre }: { valor: string; etiqueta: string; oro?: boolean; nombre: string }) {
  return (
    <div style={{ padding: 16, borderRadius: 18, background: "#123086" }}>
      <p data-dato={nombre} style={{ margin: 0, fontFamily: POPPINS, fontSize: 36, fontWeight: 800, color: oro ? "#F5D27A" : "#FFFFFF" }}>{valor}</p>
      <p style={{ margin: 0, fontSize: 17, color: "#B3C8F8" }}>{etiqueta}</p>
    </div>
  );
}

export function BotonGrande({ color, sombra, children, ...rest }: { color: string; sombra: string; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="ar-btn" {...rest} style={{ marginTop: 26, minWidth: 320, minHeight: 72, padding: "0 40px", border: 0, borderRadius: 999, background: color, color: "#FFFFFF", fontFamily: POPPINS, fontSize: 28, fontWeight: 800, cursor: "pointer", boxShadow: `0 8px 0 ${sombra}` }}>
      {children}
    </button>
  );
}

export const VolverJuegos = () => (
  <p style={{ margin: "20px 0 0", fontSize: 18 }}>
    <Link href={MARCA.rutas.juegos} data-volver style={{ color: "#B3C8F8", padding: "8px 14px" }}>Volver a los juegos</Link>
  </p>
);

/** Botón táctil de la partida: actúa al tocar (no al soltar) y avisa cuando se suelta. */
export function Pad({ alTocar, alSoltar, children, style, ...rest }: { alTocar: () => void; alSoltar?: () => void; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button" className="ar-pad" tabIndex={-1} {...rest}
      onPointerDown={(e) => { e.preventDefault(); alTocar(); }}
      onPointerUp={alSoltar} onPointerLeave={alSoltar} onPointerCancel={alSoltar}
      onContextMenu={(e) => e.preventDefault()}
      style={{ color: "#FFFFFF", fontFamily: POPPINS, fontSize: 24, fontWeight: 800, cursor: "pointer", touchAction: "none", display: "flex", alignItems: "center", justifyContent: "center", ...style }}
    >
      {children}
    </button>
  );
}

/** En el resultado: vuelve a la intro si nadie toca nada durante `segundos`. */
export function useVolverSolo(activo: boolean, segundos: number, volver: () => void) {
  const ref = useRef(volver);
  ref.current = volver;
  useEffect(() => {
    if (!activo) return;
    let t = setTimeout(() => ref.current(), segundos * 1000);
    const toca = () => { clearTimeout(t); t = setTimeout(() => ref.current(), segundos * 1000); };
    const evs = ["pointerdown", "pointermove", "keydown"] as const;
    evs.forEach((e) => window.addEventListener(e, toca));
    return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, toca)); };
  }, [activo, segundos]);
}
