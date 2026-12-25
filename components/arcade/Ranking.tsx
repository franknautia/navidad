"use client";
import { useEffect, useRef, useState } from "react";
import { POPPINS } from "@/components/navidad/Stage";
import { RANKING, limpiaNombreRanking, type Fila, type PasoRanking } from "@/lib/arcade/ranking";
import { nombreGuardado, recordarNombre, type Ranking } from "@/lib/arcade/useRanking";

const MEDALLA = ["#F5D27A", "#DCE6FC", "#E0A878"];

/** Puestos del día. `alto` es la altura de cada fila; `puesto` resalta la fila de quien acaba de jugar. */
export function TablaRanking({ top, puesto = 0, alto = 36, letra = 20, filas = RANKING.puestos, carga = false }: { carga?: boolean; top: Fila[]; puesto?: number; alto?: number; letra?: number; filas?: number }) {
  return (
    <ol data-ranking style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: alto > 30 ? 5 : 3, textAlign: "left" }}>
      {Array.from({ length: filas }, (_, i) => {
        const f = top[i], mio = puesto === i + 1;
        return (
          <li key={i} data-puesto={i + 1} data-mio={mio || undefined} style={{ display: "flex", alignItems: "center", gap: letra * 0.6, height: alto, padding: `0 ${letra * 0.7}px`, borderRadius: alto / 3, background: mio ? "#F5D27A" : "#123086", color: mio ? "#0D2160" : f ? "#FFFFFF" : "#7FA0F0", fontSize: letra, fontWeight: 700 }}>
            <span style={{ width: letra * 1.3, flex: "none", fontFamily: POPPINS, fontWeight: 800, color: mio ? "#0D2160" : f ? MEDALLA[i] ?? "#B3C8F8" : "#7FA0F0" }}>{i + 1}</span>
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f ? f.nombre : carga ? "" : "Libre"}</span>
            {f && <span style={{ flex: "none", fontFamily: POPPINS, fontWeight: 800 }}>{f.puntos}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Pide el nombre para el ranking. `enfoca` pone el cursor solo (pantalla grande con teclado); en un celular no, para no
 * abrir el teclado de golpe. `recuerda` propone el último nombre usado en ese celular.
 */
export function FormNombre({ paso, error, guardar, omitir, grande = false, enfoca = false, recuerda = false, nota }: { paso: PasoRanking; error: string; guardar: (n: string) => void; omitir: () => void; grande?: boolean; enfoca?: boolean; recuerda?: boolean; nota?: string }) {
  const [nombre, setNombre] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { if (recuerda) setNombre(nombreGuardado()); }, [recuerda]);
  useEffect(() => {
    if (!enfoca) return;
    const t = setTimeout(() => campo.current?.focus({ preventScroll: true }), 700); // que no entren las teclas con las que se jugaba
    return () => clearTimeout(t);
  }, [enfoca]);
  const espera = paso === "guardando", h = grande ? 60 : 52;
  return (
    <form
      data-form-nombre noValidate
      onSubmit={(e) => { e.preventDefault(); if (espera) return; if (recuerda && nombre.trim()) recordarNombre(nombre); campo.current?.blur(); guardar(nombre); }}
      style={{ marginTop: grande ? 20 : 14, padding: grande ? "18px 20px" : "14px 14px 10px", borderRadius: grande ? 22 : 18, background: "#123086", border: "2px solid #F5D27A", textAlign: "left" }}
    >
      <p style={{ margin: 0, fontFamily: POPPINS, fontSize: grande ? 24 : 18, lineHeight: 1.2, fontWeight: 800, color: "#F5D27A" }}>¡Entraste al ranking!</p>
      <label style={{ display: "block", marginTop: 4, fontSize: grande ? 18 : 15, color: "#FFFFFF" }}>Escribe tu nombre o apodo
        <input
          ref={campo} data-nombre value={nombre} onChange={(e) => setNombre(limpiaNombreRanking(e.target.value))}
          // las teclas son para escribir: que no lleguen al juego
          onKeyDown={(e) => e.stopPropagation()}
          maxLength={RANKING.letras} enterKeyHint="done" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} disabled={espera} aria-invalid={!!error}
          style={{ display: "block", boxSizing: "border-box", width: "100%", height: h, marginTop: 8, padding: "0 16px", borderRadius: 14, border: `3px solid ${error ? "#FF8A80" : "#B3C8F8"}`, background: "#FFFFFF", color: "#0D2160", fontFamily: POPPINS, fontSize: grande ? 26 : 20, fontWeight: 700, userSelect: "text", WebkitUserSelect: "text", touchAction: "manipulation" }}
        />
      </label>
      <p role="status" data-error-nombre style={{ margin: "6px 0 0", minHeight: grande ? 22 : 19, fontSize: grande ? 16 : 14, lineHeight: 1.35, color: error ? "#FFB4B4" : "#DCE6FC" }}>{error || nota || "Lo verán todas las personas que jueguen hoy."}</p>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <button type="submit" className="ar-btn" data-guardar disabled={espera} style={{ flex: 1, minHeight: h, border: 0, borderRadius: 999, background: "#2A7048", color: "#FFFFFF", fontFamily: POPPINS, fontSize: grande ? 22 : 18, fontWeight: 800, cursor: "pointer", opacity: espera ? 0.7 : 1 }}>{espera ? "Guardando…" : "Guardar"}</button>
        <button type="button" data-omitir onClick={omitir} disabled={espera} style={{ minHeight: h, padding: "0 18px", border: 0, borderRadius: 999, background: "transparent", color: "#B3C8F8", fontSize: grande ? 18 : 16, fontWeight: 700, cursor: "pointer" }}>Omitir</button>
      </div>
    </form>
  );
}

/** Lo que va junto al puntaje: pedir el nombre, o decir cómo quedó. */
export function PasoNombre({ rk, grande, conectado }: { rk: Ranking; grande: boolean; conectado?: boolean }) {
  if (rk.paso === "pide" || rk.paso === "guardando") {
    return <FormNombre paso={rk.paso} error={rk.error} guardar={rk.guardar} omitir={rk.omitir} grande={grande} enfoca={grande} recuerda={!grande} nota={conectado ? "Escríbelo aquí o en el celular que hace de control." : undefined} />;
  }
  const t = rk.paso === "cargando" ? "Revisando el ranking…" : rk.paso === "falla" ? "No pudimos cargar el ranking. Puedes seguir jugando." : rk.aviso;
  if (!t) return null;
  const logro = rk.puesto > 0;
  return <p data-aviso-ranking role="status" style={{ margin: grande ? "22px 0 0" : "12px 0 0", padding: grande ? "14px 18px" : "10px 14px", borderRadius: 16, background: "#123086", border: `2px solid ${logro ? "#F5D27A" : "#123086"}`, fontSize: grande ? 20 : 16, lineHeight: 1.3, fontWeight: 700, color: logro ? "#F5D27A" : "#DCE6FC" }}>{t}</p>;
}

/** Columna del ranking en el resultado de la pantalla grande. */
export function ColumnaRanking({ rk }: { rk: Ranking }) {
  if (rk.paso === "falla") return <span />;
  return (
    <section style={{ textAlign: "left" }}>
      <h2 style={{ margin: "0 0 12px", fontFamily: POPPINS, fontSize: 28, lineHeight: 1.1, fontWeight: 800 }}>Ranking de hoy</h2>
      <TablaRanking top={rk.top} puesto={rk.puesto} alto={44} letra={21} carga={rk.paso === "cargando"} />
    </section>
  );
}
