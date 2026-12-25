"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { POPPINS } from "@/components/navidad/Stage";
import { useVista } from "@/lib/arcade/useCelular";
import { MARCA } from "@/lib/marca";
import type { Ranking } from "@/lib/arcade/useRanking";
import { PasoNombre, TablaRanking } from "./Ranking";

/* Piezas para jugar en el propio celular, sin pantalla grande ni QR. */

const FUENTE = "var(--font-source), system-ui, sans-serif";
const ICONO = { width: 34, height: 34, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export const ICONOS = {
  toca: <svg {...ICONO}><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="8" strokeDasharray="3 3.3" /></svg>,
  baja: <svg {...ICONO}><path d="M12 4v15M6 13l6 6 6-6" /></svg>,
  arrastra: <svg {...ICONO}><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" /></svg>,
};

export type Paso = { icono: keyof typeof ICONOS; titulo: string; texto: string };

/** Inicio del juego en el celular, en letra normal y derecho, esté como esté el celular. */
export function PortadaCelular({ titulo, texto, pasos, boton, color, sombra, alEmpezar }: { titulo: string; texto: string; pasos: Paso[]; boton: string; color: string; sombra: string; alEmpezar: () => void }) {
  const { vertical } = useVista();
  return (
    <div data-fase="intro" data-celular style={{ boxSizing: "border-box", width: "100%", maxWidth: vertical ? 480 : 640, margin: "auto", padding: vertical ? "20px 22px 28px" : "14px 22px", textAlign: "center", color: "#FFFFFF", fontFamily: FUENTE, ...(vertical ? {} : { borderRadius: 24, border: "2px solid #F5D27A", background: "#0D2160" }) }}>
      <h1 style={{ margin: 0, fontFamily: POPPINS, fontSize: vertical ? 32 : 26, lineHeight: 1.1, fontWeight: 800 }}>{titulo}</h1>
      <p style={{ margin: "8px 0 0", fontSize: vertical ? 17 : 15, lineHeight: 1.35, color: "#DCE6FC" }}>{texto}</p>
      <div style={{ display: "grid", gridTemplateColumns: vertical ? "1fr" : `repeat(${pasos.length}, minmax(0, 1fr))`, gap: 10, marginTop: vertical ? 18 : 12, textAlign: "left" }}>
        {pasos.map((p) => (
          <div key={p.titulo} style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 14px", borderRadius: 16, background: "#123086" }}>
            <span style={{ flex: "none", color: "#F5D27A", display: "flex" }}>{ICONOS[p.icono]}</span>
            <span style={{ fontSize: 15, lineHeight: 1.3 }}><b style={{ display: "block", fontFamily: POPPINS, fontSize: 16 }}>{p.titulo}</b>{p.texto}</span>
          </div>
        ))}
      </div>
      <button type="button" className="ar-btn" data-empezar onClick={alEmpezar} style={{ marginTop: vertical ? 22 : 14, width: vertical ? "100%" : 300, minHeight: vertical ? 62 : 52, border: 0, borderRadius: 999, background: color, color: "#FFFFFF", fontFamily: POPPINS, fontSize: 22, fontWeight: 800, boxShadow: `0 6px 0 ${sombra}` }}>{boton}</button>
      {vertical && <p style={{ margin: "18px 0 0", fontSize: 15, color: "#B3C8F8" }}>Se juega con el celular echado.</p>}
      <p style={{ margin: vertical ? "6px 0 0" : "10px 0 0", fontSize: 15 }}><Link href={MARCA.rutas.juegos} data-volver style={{ display: "inline-block", padding: "10px 14px", color: "#B3C8F8" }}>Volver a los juegos</Link></p>
    </div>
  );
}

/** Resultado en el celular, en letra normal y derecho, para poder escribir el nombre con el teclado. */
export function FinCelular({ sobre, puntos, datos, color, sombra, rk, alEmpezar }: { sobre: string; puntos: number; datos: { nombre: string; valor: string; etiqueta: string }[]; color: string; sombra: string; rk: Ranking; alEmpezar: () => void }) {
  const { vertical } = useVista();
  const [listo, setListo] = useState(false); // un momento sin aceptar toques: quien venía jugando no aprieta nada sin querer
  useEffect(() => { const t = setTimeout(() => setListo(true), 600); return () => clearTimeout(t); }, []);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { if (rk.paso === "listo") caja.current?.parentElement?.scrollTo({ top: 0 }); }, [rk.paso]);
  const pide = rk.paso === "pide" || rk.paso === "guardando";
  return (
    <div ref={caja} data-fase="fin" data-celular style={{ pointerEvents: listo ? "auto" : "none", boxSizing: "border-box", width: "100%", maxWidth: vertical ? 480 : 760, margin: vertical ? "0 auto" : "auto", padding: vertical ? "14px 18px 24px" : "12px 18px", color: "#FFFFFF", fontFamily: FUENTE, textAlign: "center", ...(vertical ? {} : { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, borderRadius: 24, border: "2px solid #F5D27A", background: "#0D2160" }) }}>
      <div>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 700, letterSpacing: "0.08em", color: "#F5D27A" }}>{sobre}</p>
        <p style={{ margin: "2px 0 0", fontFamily: POPPINS, lineHeight: 1.05, fontWeight: 800 }}><span data-dato="puntos" style={{ fontSize: 50 }}>{puntos}</span> <span style={{ fontSize: 18, color: "#DCE6FC" }}>puntos</span></p>
        <p style={{ margin: "4px 0 0", fontSize: 16, color: "#DCE6FC" }}>{datos.map((d, i) => <span key={d.nombre}>{i > 0 && " · "}<b data-dato={d.nombre}>{d.valor}</b> {d.etiqueta}</span>)}</p>
        <PasoNombre rk={rk} grande={false} />
        {!pide && <button type="button" className="ar-btn" data-empezar onClick={alEmpezar} style={{ marginTop: 14, width: "100%", minHeight: 56, border: 0, borderRadius: 999, background: color, color: "#FFFFFF", fontFamily: POPPINS, fontSize: 20, fontWeight: 800, boxShadow: `0 6px 0 ${sombra}` }}>Jugar otra vez</button>}
        {!vertical && <VolverCelular />}
      </div>
      {rk.paso !== "falla" && <section style={{ marginTop: vertical ? 22 : 0, textAlign: "left" }}>
        <h2 style={{ margin: "0 0 8px", fontFamily: POPPINS, fontSize: 18, lineHeight: 1.1, fontWeight: 800 }}>Ranking de hoy</h2>
        <TablaRanking top={rk.top} puesto={rk.puesto} alto={vertical ? 34 : 28} letra={16} carga={rk.paso === "cargando"} />
      </section>}
      {vertical && <VolverCelular />}
    </div>
  );
}
const VolverCelular = () => <p style={{ margin: "8px 0 0", fontSize: 15 }}><Link href={MARCA.rutas.juegos} data-volver style={{ display: "inline-block", padding: "10px 14px", color: "#B3C8F8" }}>Volver a los juegos</Link></p>;

/** Capa que recoge los dedos en toda la pantalla y los entrega en medidas del escenario, también cuando va girado. */
export function CapaGestos({ baja, mueve, sube, pista }: { baja: (id: number, x: number, y: number) => void; mueve: (id: number, x: number, y: number) => void; sube: (id: number, cancelado: boolean) => void; pista: string }) {
  const { escala, girada } = useVista();
  const el = useRef<HTMLDivElement>(null);
  const donde = (e: React.PointerEvent): [number, number] => (girada ? [e.clientY / escala, -e.clientX / escala] : [e.clientX / escala, e.clientY / escala]);
  return (
    <div
      ref={el} data-gestos className="ar-pad"
      onPointerDown={(e) => { try { el.current?.setPointerCapture(e.pointerId); } catch {} baja(e.pointerId, ...donde(e)); }}
      onPointerMove={(e) => mueve(e.pointerId, ...donde(e))}
      onPointerUp={(e) => sube(e.pointerId, false)} onPointerCancel={(e) => sube(e.pointerId, true)}
      onContextMenu={(e) => e.preventDefault()}
      style={{ position: "absolute", inset: 0, touchAction: "none", background: "transparent" }}
    >
      <p className="ar-pista" style={{ position: "absolute", left: 0, right: 0, bottom: 44, margin: 0, textAlign: "center", pointerEvents: "none" }}>
        <span style={{ display: "inline-block", padding: "14px 40px", borderRadius: 999, background: "rgba(8,21,64,0.86)", fontSize: 40, fontWeight: 700 }}>{pista}</span>
      </p>
    </div>
  );
}
