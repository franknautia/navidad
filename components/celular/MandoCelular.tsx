"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { idDelCelular, useUnaPestana } from "@/lib/useUnaPestana";
import { Snow } from "@/components/Decor";
import { PineGarland } from "@/components/navidad/Decor2";
import { POPPINS } from "@/components/navidad/Stage";
import { MARCA } from "@/lib/marca";
import { FormNombre } from "@/components/arcade/Ranking";
import { CODIGO_MANDO, MANDO, arreglaCodigoMando, canalMando, sinBotones, type Botones, type EstadoMando, type Pulso } from "@/lib/arcade/mando";

/* El ranking con nombre solo existe en la versión Nautia; en USIL `est.ranking` nunca llega. */
const NOMBRE = { vuelo: "Vuelo de Papá Noel", reno: "Reno saltarín" } as const;

const miId = () => idDelCelular("ar-mando-id", "m");

/** Control de los juegos arcade desde el celular: se entra con el QR de la pantalla grande, sin clave. */
export function MandoCelular({ codigoInicial }: { codigoInicial: string }) {
  const delEnlace = arreglaCodigoMando(codigoInicial);
  const [codigo, setCodigo] = useState(CODIGO_MANDO.test(delEnlace) ? delEnlace : "ARC-");
  const [est, setEst] = useState<EstadoMando | null>(null);
  const [sinSala, setSinSala] = useState(false);
  const [fuera, setFuera] = useState(false);
  const [cedio, setCedio] = useState(false);
  const id = useRef("");
  const canal = useRef<RealtimeChannel | null>(null);
  const valido = CODIGO_MANDO.test(codigo);

  const ceder = useCallback(() => { setCedio(true); setFuera(true); }, []);
  useUnaPestana("ar-mando-id", valido && !fuera, ceder);

  const enviar = useCallback((event: string, payload: Record<string, unknown> = {}) => {
    canal.current?.send({ type: "broadcast", event, payload: { id: id.current, ...payload } });
  }, []);

  // Canal de la pantalla: pide el control, avisa cada 2 s que sigue aquí y escucha el resumen del juego.
  useEffect(() => {
    if (!valido || fuera) return;
    setEst(null);
    setSinSala(false);
    if (!id.current) id.current = miId();
    const sb = supabaseBrowser();
    const ch = sb.channel(canalMando(codigo), { config: { broadcast: { self: false, ack: false } } });
    let visto = 0, desde = Date.now();
    ch.on("broadcast", { event: "state" }, (m) => {
      const e = m.payload as EstadoMando;
      if (e?.codigo !== codigo) return;
      visto = Date.now();
      setSinSala(false);
      setEst(e);
    });
    canal.current = ch;
    const latido = () => {
      ch.send({ type: "broadcast", event: "join", payload: { id: id.current } });
      if (Date.now() - Math.max(visto, desde) > 6000) { setSinSala(true); if (visto) setEst(null); }
    };
    ch.subscribe((st) => { if (st === "SUBSCRIBED") { desde = Date.now(); ch.send({ type: "broadcast", event: "join", payload: { id: id.current } }); } });
    const iv = setInterval(latido, MANDO.latido);
    return () => { clearInterval(iv); canal.current = null; sb.removeChannel(ch); };
  }, [codigo, valido, fuera]);

  // La pantalla del celular no se apaga mientras se tiene el control.
  const tengo = !!est && est.fase !== "cerrada" && est.jugador === id.current;
  useEffect(() => {
    if (!tengo) return;
    let lock: { release?: () => Promise<void> } | null = null, vivo = true;
    const pedir = async () => {
      try {
        const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
        if (wl && document.visibilityState === "visible") { const l = await wl.request("screen"); if (vivo) lock = l; else l.release(); }
      } catch {}
    };
    pedir();
    document.addEventListener("visibilitychange", pedir);
    return () => { vivo = false; document.removeEventListener("visibilitychange", pedir); lock?.release?.().catch(() => {}); };
  }, [tengo]);

  if (fuera) {
    return (
      <Marco>
        <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "76px 24px 28px", color: "#FFFFFF" }}>
          <h1 style={{ margin: 0, fontFamily: POPPINS, fontSize: 30, lineHeight: 1.15, fontWeight: 800 }}>{cedio ? "Sigue en tu otra pestaña" : "¡Gracias por jugar!"}</h1>
          <p style={{ margin: "8px 0 0", fontSize: 16, color: "#DCE6FC" }}>{cedio ? "Abriste el juego de nuevo en este celular. Usa la pestaña más reciente." : "Dejaste el control. Si quieres jugar otra vez, entra de nuevo."}</p>
          <button onClick={() => { setCedio(false); setFuera(false); }} style={{ ...BOTON, marginTop: 24, width: "100%", background: "#C93A3A", border: "2px solid #F5D27A" }}>{cedio ? "Usar esta pestaña" : "Jugar otra vez"}</button>
        </div>
      </Marco>
    );
  }

  if (tengo && est) return <Control est={est} enviar={enviar} dejar={() => { enviar("leave"); setFuera(true); }} />;

  const ocupado = !!est && est.fase !== "cerrada" && !!est.jugador && est.jugador !== id.current;
  return (
    <Marco>
      <div style={{ position: "relative", height: 168, flexShrink: 0 }}>
        <Snow count={18} />
        <div style={{ position: "absolute", left: 24, right: 24, top: 76 }}>
          <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", color: "#F5D27A" }}>JUEGOS ARCADE · TU CELULAR ES EL CONTROL</p>
          <h1 style={{ margin: "2px 0 0", fontFamily: POPPINS, fontSize: 28, lineHeight: 1.15, fontWeight: 800, color: "#FFFFFF" }}>{est && est.fase !== "cerrada" ? NOMBRE[est.juego] : "Juega en la pantalla grande"}</h1>
        </div>
      </div>
      <div style={{ position: "relative", flex: 1, marginTop: -20, borderRadius: "24px 24px 0 0", background: "#FFFFFF", color: "#363C4E", display: "flex", flexDirection: "column", padding: "20px 24px 28px" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontWeight: 700, color: "#0D2160", fontSize: 15 }}>Código del juego
          <input value={codigo} onChange={(e) => setCodigo(arreglaCodigoMando(e.target.value))} inputMode="text" autoCapitalize="characters" autoCorrect="off" spellCheck={false} autoComplete="off"
            style={{ height: 48, borderRadius: 8, border: "1px solid #C8CDD8", padding: "0 14px", fontFamily: POPPINS, fontSize: 20, fontWeight: 700, letterSpacing: "0.08em", color: "#C93A3A", background: "#FFFFFF" }} />
        </label>
        <div data-aviso role="status" style={{ marginTop: 16, padding: "14px 16px", borderRadius: 16, background: ocupado ? "#FFF6DD" : "#F7F8FA", border: `2px solid ${ocupado ? "#E2BC6F" : "#DFE3EB"}`, fontSize: 15, lineHeight: 1.4, color: "#363C4E" }}>
          {!valido ? "Escribe el código que ves en la pantalla grande: 5 letras y números."
            : est?.fase === "cerrada" ? "Ese juego se cerró. Escanea el QR de la pantalla grande o escribe el código nuevo."
            : ocupado ? <><b style={{ color: "#0D2160" }}>Otra persona tiene el control.</b> No cierres esta página: entras apenas lo deje.</>
            : sinSala ? "No encontramos ese juego. Revisa el código en la pantalla grande."
            : "Buscando el juego…"}
        </div>
        <p style={{ margin: "18px 0 0", fontWeight: 700, color: "#0D2160", fontSize: 15 }}>Cómo funciona</p>
        <p style={{ margin: "6px 0 0", fontSize: 15, lineHeight: 1.45, color: "#4D5468" }}>El juego se ve en la pantalla grande. Aquí aparecen los botones para jugar: mira la pantalla y usa el celular como control.</p>
        <p style={{ margin: "10px 0 0", fontSize: 14, lineHeight: 1.4, color: "#4D5468" }}>Juega una persona a la vez. {MARCA.nautia ? "Si entras al ranking del día, puedes dejar tu nombre o un apodo." : "No se pide tu nombre ni se guarda nada."}</p>
      </div>
    </Marco>
  );
}

const BOTON: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", height: 54, borderRadius: 12, border: 0, color: "#FFFFFF", fontFamily: POPPINS, fontWeight: 800, fontSize: 18, cursor: "pointer" };

function Marco({ children }: { children: React.ReactNode }) {
  return (
    <main style={{ minHeight: "100dvh", background: "#081540", display: "flex", justifyContent: "center" }}>
      <div style={{ position: "relative", width: "100%", maxWidth: 480, minHeight: "100dvh", background: "#0D2160", overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, overflow: "hidden" }}><PineGarland width={480} /></div>
        {children}
      </div>
    </main>
  );
}

const FLECHAS: { dir: keyof Botones; nombre: string; d: string; col: number; fila: number }[] = [
  { dir: "arriba", nombre: "Subir", d: "m18 15-6-6-6 6", col: 2, fila: 1 },
  { dir: "izq", nombre: "Izquierda", d: "m15 18-6-6 6-6", col: 1, fila: 2 },
  { dir: "abajo", nombre: "Bajar", d: "m6 9 6 6 6-6", col: 2, fila: 2 },
  { dir: "der", nombre: "Derecha", d: "m9 18 6-6-6-6", col: 3, fila: 2 },
];
const TECLAS: Record<string, keyof Botones> = { ArrowUp: "arriba", ArrowDown: "abajo", ArrowLeft: "izq", ArrowRight: "der" };

/** Botones del juego. Lo que se mantiene apretado se envía al cambiar y se repite mientras dure; los toques sueltos van aparte. */
function Control({ est, enviar, dejar }: { est: EstadoMando; enviar: (e: string, p?: Record<string, unknown>) => void; dejar: () => void }) {
  const [b, setB] = useState<Botones>(sinBotones());
  const jugando = est.fase === "juego";
  const reno = est.juego === "reno";
  const rk = est.fase === "fin" ? est.ranking : undefined;
  const pide = rk?.paso === "pide" || rk?.paso === "guardando";

  const cambia = useCallback((dir: keyof Botones, abajo: boolean) => setB((v) => (v[dir] === abajo ? v : { ...v, [dir]: abajo })), []);
  const pulso = useCallback((k: Pulso) => { enviar("pulse", { k }); try { navigator.vibrate?.(15); } catch {} }, [enviar]);

  const alguno = b.arriba || b.abajo || b.izq || b.der;
  useEffect(() => {
    enviar("input", { b });
    if (!alguno) return;
    const iv = setInterval(() => enviar("input", { b }), MANDO.repite);
    return () => clearInterval(iv);
  }, [b, alguno, enviar]);
  useEffect(() => { if (!jugando) setB(sinBotones()); }, [jugando]);

  useEffect(() => {
    const suelta = () => setB(sinBotones());
    const oculta = () => { if (document.hidden) suelta(); };
    const kd = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const d = TECLAS[e.key];
      if (d) { e.preventDefault(); if (reno && d === "arriba") pulso("saltar"); else cambia(d, true); }
      else if (!pide && (e.key === " " || e.key === "Enter")) { e.preventDefault(); pulso(jugando ? (reno ? "saltar" : "soltar") : "empezar"); }
    };
    const ku = (e: KeyboardEvent) => { const d = TECLAS[e.key]; if (d) cambia(d, false); };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("blur", suelta);
    document.addEventListener("visibilitychange", oculta);
    return () => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); window.removeEventListener("blur", suelta); document.removeEventListener("visibilitychange", oculta); };
  }, [cambia, pulso, jugando, reno, pide]);

  const mantener = (dir: keyof Botones) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} cambia(dir, true); },
    onPointerUp: () => cambia(dir, false),
    onPointerCancel: () => cambia(dir, false),
    onLostPointerCapture: () => cambia(dir, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const tocar = (k: Pulso) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.preventDefault(); pulso(k); },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const pad = (on: boolean, rojo = false): React.CSSProperties => ({
    display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 26, cursor: "pointer", color: "#FFFFFF", fontFamily: POPPINS, fontSize: 24, fontWeight: 800, padding: 0,
    ...(on ? { background: "#2A7048", border: "4px solid #F5D27A", transform: "scale(0.97)" } : rojo ? { background: "#C93A3A", border: "4px solid #F5D27A" } : { background: "#123086", border: "4px solid #2A5CE0" }),
  });

  return (
    <main data-vista="mando" data-juego={est.juego} data-fase={est.fase} style={{ minHeight: "100dvh", background: "#081540", display: "flex", justifyContent: "center", touchAction: "manipulation" }}>
      <div style={{ width: "100%", maxWidth: 480, minHeight: "100dvh", boxSizing: "border-box", color: "#FFFFFF", display: "flex", flexDirection: "column", padding: "20px 20px 24px", userSelect: "none", WebkitUserSelect: "none" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <span style={{ padding: "8px 14px", borderRadius: 999, background: reno ? "#2A7048" : "#C93A3A", fontWeight: 700, fontSize: 15 }}>{NOMBRE[est.juego]}</span>
          <span data-dato style={{ fontFamily: POPPINS, fontSize: 20, fontWeight: 800 }}>{est.dato}</span>
        </div>
        <div style={{ marginTop: 14, textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: "0.1em", color: "#B3C8F8" }}>{est.fase === "fin" ? "TU RESULTADO" : "TUS PUNTOS"}</p>
          <p data-puntos style={{ margin: 0, fontFamily: POPPINS, fontSize: 60, lineHeight: 1, fontWeight: 800 }}>{est.puntos}</p>
        </div>

        {pide && rk ? (
          <div style={{ flex: 1, marginTop: 10 }}><FormNombre paso={rk.paso} error={rk.error} recuerda guardar={(nombre) => enviar("name", { nombre })} omitir={() => enviar("name")} /></div>
        ) : !jugando ? (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14, marginTop: 16 }}>
            <p style={{ margin: 0, textAlign: "center", fontSize: 17, lineHeight: 1.4, color: "#DCE6FC" }}>
              {rk?.aviso ? rk.aviso : est.fase === "fin" ? "¡Buen juego! Mira tu resultado en la pantalla grande." : reno ? "Salta los obstáculos, agáchate ante los adornos y junta bastones." : "Vuela sobre los techos y suelta cada regalo en su chimenea."}
            </p>
            <button type="button" className="nv-pad" data-empezar style={{ ...pad(false, true), minHeight: 150, fontSize: 30 }} {...tocar("empezar")}>{est.fase === "fin" ? "Jugar otra vez" : reno ? "¡A correr!" : "¡A volar!"}</button>
          </div>
        ) : reno ? (
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14, marginTop: 16 }}>
            <button type="button" className="nv-pad" data-pad="agachar" aria-label="Agacharse" style={{ ...pad(b.abajo), minHeight: 220 }} {...mantener("abajo")}>Agacharse</button>
            <button type="button" className="nv-pad" data-pad="saltar" aria-label="Saltar" style={{ ...pad(false, true), minHeight: 220 }} {...tocar("saltar")}>Saltar</button>
          </div>
        ) : (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
            <button type="button" className="nv-pad" data-pad="soltar" aria-label="Soltar regalo" style={{ ...pad(false, true), minHeight: 110 }} {...tocar("soltar")}>Soltar regalo</button>
            <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gridTemplateRows: "repeat(2, minmax(96px, 1fr))", gap: 12 }}>
              {FLECHAS.map((f) => (
                <button key={f.dir} type="button" className="nv-pad" data-pad={f.dir} aria-label={f.nombre} style={{ ...pad(b[f.dir]), gridColumn: f.col, gridRow: f.fila }} {...mantener(f.dir)}>
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={f.d} /></svg>
                </button>
              ))}
            </div>
          </div>
        )}

        <p style={{ margin: "12px 0 0", textAlign: "center", fontSize: 13, color: "#7FA0F0" }}>
          {jugando ? (reno ? "Toca «Saltar» dos veces para el doble salto. Mantén «Agacharse» para pasar por debajo." : "Mantén las flechas para volar. Toca «Soltar regalo» sobre cada chimenea.") : "Mira la pantalla grande mientras juegas."}
        </p>
        <button type="button" onClick={dejar} data-dejar style={{ marginTop: 6, minHeight: 44, background: "none", border: 0, color: "#B3C8F8", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>Dejar el control a otra persona</button>
      </div>
    </main>
  );
}
