"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { MARCA } from "@/lib/marca";
import { idDelCelular, useUnaPestana } from "@/lib/useUnaPestana";
import { Snow } from "@/components/Decor";
import { PineGarland } from "@/components/navidad/Decor2";
import { Elf } from "@/components/navidad/Elf";
import { Obj } from "@/components/navidad/Obj";
import { POPPINS } from "@/components/navidad/Stage";
import { COLORES, JUEGO } from "@/lib/juego/config";
import { textoResumen } from "@/lib/juego/motor";
import { CODIGO, arreglaCodigo, canalDe, limpiaNombre, type Aviso, type Estado } from "@/lib/juego/protocolo";

const reloj = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, "0")}`;
const miId = () => idDelCelular("nv-jugador", "j");

/** Celular de «Atrapa la Navidad»: se entra con el QR de la pantalla (o escribiendo el código de la sesión). */
export function JugarCelular({ codigoInicial }: { codigoInicial: string }) {
  const delEnlace = arreglaCodigo(codigoInicial);
  const [codigo, setCodigo] = useState(CODIGO.test(delEnlace) ? delEnlace : "NAV-");
  const [nombre, setNombre] = useState("");
  const [est, setEst] = useState<Estado | null>(null);
  const [sinSala, setSinSala] = useState(false);
  const [callada, setCallada] = useState(false);
  const [fuera, setFuera] = useState(false);
  const [cedio, setCedio] = useState(false);
  const [aviso, setAviso] = useState<(Aviso & { k: number }) | null>(null);
  const [pidio, setPidio] = useState(false);
  const id = useRef("");
  const canal = useRef<RealtimeChannel | null>(null);
  const valido = CODIGO.test(codigo);

  useEffect(() => {
    id.current = miId();
    try { setNombre(localStorage.getItem("nv-nombre") ?? ""); } catch {}
  }, []);

  const ceder = useCallback(() => { setCedio(true); setFuera(true); }, []);
  useUnaPestana("nv-jugador", valido && !fuera, ceder);

  const enviar = useCallback((event: string, payload: Record<string, unknown> = {}) => {
    canal.current?.send({ type: "broadcast", event, payload: { id: id.current, ...payload } });
  }, []);

  // Canal de la sala: entra, manda un latido cada 2 s y escucha el estado que publica la pantalla.
  useEffect(() => {
    if (!valido || fuera) return;
    setEst(null);
    setSinSala(false);
    setCallada(false);
    setPidio(false);
    if (!id.current) id.current = miId();
    const sb = supabaseBrowser();
    const ch = sb.channel(canalDe(codigo), { config: { broadcast: { self: false, ack: false } } });
    let visto = 0, desde = Date.now(), k = 0;
    ch.on("broadcast", { event: "state" }, (m) => {
      const e = m.payload as Estado;
      if (e?.codigo !== codigo) return;
      visto = Date.now();
      setSinSala(false);
      setEst(e);
    });
    ch.on("broadcast", { event: "event" }, (m) => {
      const a = m.payload as Aviso;
      if (a?.id !== id.current) return;
      setAviso({ ...a, k: ++k });
      if (a.clase !== "atrapa") try { navigator.vibrate?.(a.clase === "congela" ? [70, 50, 70] : 90); } catch {}
    });
    canal.current = ch;
    const latido = () => {
      ch.send({ type: "broadcast", event: "join", payload: { id: id.current } });
      // La pantalla se cerró o se recargó sin despedirse: no dejar al celular esperando en una sala que ya no existe.
      if (MARCA.nautia && visto && Date.now() - Math.max(visto, desde) > 6000) { setCallada(true); setSinSala(true); setEst(null); }
    };
    ch.subscribe((st) => { if (st === "SUBSCRIBED") { desde = Date.now(); latido(); } });
    const iv = setInterval(latido, 2000);
    const sin = setTimeout(() => { if (!visto) setSinSala(true); }, 6000);
    return () => { clearInterval(iv); clearTimeout(sin); canal.current = null; sb.removeChannel(ch); };
  }, [codigo, valido, fuera]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), aviso.clase === "congela" ? JUEGO.congelado * 1000 : 1100);
    return () => clearTimeout(t);
  }, [aviso]);

  const yo: number = est ? est.jugadores.findIndex((j) => j?.id === id.current) : -1;
  const mio = yo >= 0 ? est!.jugadores[yo as 0 | 1]! : null;
  const rival = yo >= 0 ? est!.jugadores[(1 - yo) as 0 | 1] : null;
  const fase = est?.fase;
  useEffect(() => { if (fase !== "final") setPidio(false); }, [fase]);

  if (fuera) {
    return (
      <Marco>
        <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "76px 24px 28px", color: "#FFFFFF" }}>
          <Elf size={150} move="balanceo" bpm={90} />
          <h1 style={{ margin: "12px 0 0", fontFamily: POPPINS, fontSize: 30, lineHeight: 1.15, fontWeight: 800 }}>{cedio ? "Sigue en tu otra pestaña" : "¡Gracias por jugar!"}</h1>
          <p style={{ margin: "8px 0 0", fontSize: 16, color: "#DCE6FC" }}>{cedio ? "Abriste el juego de nuevo en este celular. Usa la pestaña más reciente." : "Dejaste tu puesto. Si quieres jugar otra vez, entra de nuevo."}</p>
          <button onClick={() => { setCedio(false); setFuera(false); }} style={{ ...BOTON, marginTop: 24, width: "100%", background: "#C93A3A", border: "2px solid #F5D27A" }}>{cedio ? "Usar esta pestaña" : "Jugar otra vez"}</button>
        </div>
      </Marco>
    );
  }

  if (mio && (fase === "cuenta" || fase === "partida")) return <Control est={est!} yo={yo as 0 | 1} aviso={aviso} enviar={enviar} />;

  if (mio && fase === "final") {
    const gane = est!.ganador === yo, empate = est!.ganador == null;
    const dif = Math.abs(mio.puntos - (rival?.puntos ?? 0));
    const col = COLORES[yo as 0 | 1];
    return (
      <Marco nieve>
        <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", padding: "76px 24px 28px", color: "#FFFFFF" }}>
          <div style={{ textAlign: "center" }}>
            <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 13, fontWeight: 600, letterSpacing: "0.12em", color: "#F5D27A" }}>¡TIEMPO!</p>
            <h1 style={{ margin: "4px 0 0", fontFamily: POPPINS, fontSize: 32, lineHeight: 1.15, fontWeight: 800 }}>{empate ? `¡Empate, ${mio.nombre}!` : gane ? `¡Ganaste, ${mio.nombre}!` : `¡Buen juego, ${mio.nombre}!`}</h1>
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 12 }}>
            <Elf size={150} move={gane ? "salto" : "balanceo"} bpm={gane ? 120 : 90} suit={col.traje} hat={col.traje} skin={col.piel} />
          </div>
          <div style={{ marginTop: 8, padding: 18, borderRadius: 20, background: "#FFFFFF", color: "#0D2160", textAlign: "center" }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, letterSpacing: "0.08em", color: col.texto }}>{empate ? "EMPATE" : gane ? "1° LUGAR" : "2° LUGAR"}</p>
            <p style={{ margin: "2px 0 0", fontFamily: POPPINS, fontSize: 52, lineHeight: 1, fontWeight: 800 }}>{mio.puntos} pts</p>
            <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "4px 18px", marginTop: 12, fontSize: 15, fontWeight: 600, color: "#363C4E" }}>
              {textoResumen(mio.resumen).map((t) => <span key={t}>{t}</span>)}
            </div>
            {rival && (
              <p style={{ margin: "12px 0 0", fontSize: 15, color: "#4D5468" }}>
                {empate ? `${rival.nombre} también hizo ${rival.puntos}.`
                  : gane ? (dif ? `Le ganaste a ${rival.nombre} por ${dif}.` : `Empataron en puntos: ganaste por estrellas.`)
                  : dif ? `${rival.nombre} ganó con ${rival.puntos}. ¡Te faltaron ${dif}!` : `Empataron en puntos: ${rival.nombre} ganó por estrellas.`}
              </p>
            )}
          </div>
          <div style={{ flexGrow: 1, minHeight: 16 }} />
          {pidio || mio.revancha ? (
            <p className="nv-pulse" style={{ margin: 0, textAlign: "center", fontFamily: POPPINS, fontSize: 17, fontWeight: 700, color: "#F5D27A" }}>Revancha pedida. {rival ? `Esperando a ${rival.nombre}…` : "Esperando rival…"}</p>
          ) : (
            <button onClick={() => { setPidio(true); enviar("rematch"); }} style={{ ...BOTON, background: "#C93A3A", border: "2px solid #F5D27A" }}>¡Pedir revancha!</button>
          )}
          <button onClick={() => { enviar("leave"); setFuera(true); }} style={{ marginTop: 12, minHeight: 44, background: "none", border: 0, color: "#B3C8F8", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>Dejar el puesto a otra persona</button>
        </div>
      </Marco>
    );
  }

  // ---------- Unirse ----------
  const enEspera = !!est && yo < 0 && (est.espera.includes(id.current) || est.fase !== "sala");
  const cerrada = fase === "cerrada";
  const col = yo >= 0 ? COLORES[yo as 0 | 1] : null;
  const puedeListo = !!mio && !mio.listo && limpiaNombre(nombre).length > 0;
  return (
    <Marco>
      <div style={{ position: "relative", height: 168, flexShrink: 0 }}>
        <Snow count={18} />
        <div style={{ position: "absolute", left: 24, right: 24, top: 76 }}>
          <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", color: "#F5D27A" }}>JUEGO NAVIDEÑO · 2 JUGADORES</p>
          <h1 style={{ margin: "2px 0 0", fontFamily: POPPINS, fontSize: 28, lineHeight: 1.15, fontWeight: 800, color: "#FFFFFF" }}>Atrapa la Navidad</h1>
        </div>
      </div>
      <div style={{ position: "relative", flex: 1, marginTop: -20, borderRadius: "24px 24px 0 0", background: "#FFFFFF", color: "#363C4E", display: "flex", flexDirection: "column", padding: "20px 24px 28px" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontWeight: 700, color: "#0D2160", fontSize: 15 }}>Código del juego
          <input value={codigo} onChange={(e) => setCodigo(arreglaCodigo(e.target.value))} inputMode="text" autoCapitalize="characters" autoCorrect="off" spellCheck={false} autoComplete="off" disabled={!!mio?.listo}
            style={{ height: 48, borderRadius: 8, border: "1px solid #C8CDD8", padding: "0 14px", fontFamily: POPPINS, fontSize: 20, fontWeight: 700, letterSpacing: "0.08em", color: "#C93A3A", background: "#FFFFFF" }} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 14, fontWeight: 700, color: "#0D2160", fontSize: 15 }}>Tu nombre
          <input value={nombre} maxLength={12} placeholder="Cómo te verán en la pantalla" autoComplete="off" disabled={!!mio?.listo}
            onChange={(e) => { setNombre(e.target.value.slice(0, 12)); try { localStorage.setItem("nv-nombre", e.target.value.slice(0, 12)); } catch {} }}
            style={{ height: 48, borderRadius: 8, border: "1px solid #C8CDD8", padding: "0 14px", fontWeight: 400, fontSize: 16, color: "#363C4E", background: "#FFFFFF" }} />
        </label>

        {mio && col ? (
          <div data-puesto={yo} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 16, padding: "22px 14px 10px", borderRadius: 16, background: col.claro, border: `2px solid ${col.traje}` }}>
            <Elf size={74} move="salto" bpm={100} suit={col.traje} hat={col.traje} skin={col.piel} />
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: col.texto, letterSpacing: "0.06em" }}>ERES EL JUGADOR {yo + 1}</p>
              <p style={{ margin: "2px 0 0", fontFamily: POPPINS, fontSize: 19, fontWeight: 800, color: "#0D2160" }}>Duende {col.nombre}</p>
              <p style={{ margin: "2px 0 0", fontSize: 14, color: "#4D5468" }}>{rival ? `Contra ${rival.nombre}, duende ${COLORES[(1 - yo) as 0 | 1].nombre}` : "Esperando a tu rival…"}</p>
            </div>
          </div>
        ) : (
          <div data-aviso style={{ marginTop: 16, padding: "14px 16px", borderRadius: 16, background: enEspera ? "#FFF6DD" : "#F7F8FA", border: `2px solid ${enEspera ? "#E2BC6F" : "#DFE3EB"}`, fontSize: 15, lineHeight: 1.4, color: "#363C4E" }}>
            {!valido ? "Escribe el código que ves en la pantalla grande: 5 letras y números."
              : cerrada ? "Esta sala ya terminó. Escanea el QR de la pantalla grande o escribe el código nuevo."
              : enEspera ? <><b style={{ color: "#0D2160" }}>Ya hay 2 jugadores.</b> Espera la siguiente partida: no cierres esta página, entras apenas se libere un puesto.</>
              : sinSala && callada ? "La pantalla grande dejó de responder. Si se recargó o se cerró, escanea de nuevo su QR."
              : sinSala ? "No encontramos esa sala. Revisa el código en la pantalla grande."
              : "Buscando la sala…"}
          </div>
        )}

        <p style={{ margin: "16px 0 0", fontWeight: 700, color: "#0D2160", fontSize: 15 }}>Cómo se juega</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: 10, background: "#F7F8FA" }}><Obj kind="regalo" size={32} /><span style={{ fontSize: 14, fontWeight: 600 }}>Atrapa: suma</span></div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: 10, background: "#FBEAEA" }}><Obj kind="carbon" size={32} /><span style={{ fontSize: 14, fontWeight: 600 }}>Esquiva: resta</span></div>
        </div>
        <p style={{ margin: "10px 0 0", fontSize: 14, lineHeight: 1.4, color: "#4D5468" }}>Mueve a tu duende con las flechas. La partida dura {JUEGO.duracion} segundos.</p>
        <div style={{ flexGrow: 1, minHeight: 16 }} />
        {mio?.listo ? (
          <div style={{ textAlign: "center" }}>
            <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 18, fontWeight: 800, color: "#1E8E4C" }}>¡Listo! Mira la pantalla grande</p>
            <p className="nv-pulse" style={{ margin: "4px 0 0", fontSize: 15, color: "#4D5468" }}>{rival?.listo ? "Empieza la cuenta…" : "Esperando al otro jugador…"}</p>
          </div>
        ) : (
          <button disabled={!puedeListo} onClick={() => enviar("ready", { nombre: limpiaNombre(nombre) })}
            style={{ ...BOTON, background: col?.traje ?? "#2A7048", opacity: puedeListo ? 1 : 0.45 }}>
            {mio && !limpiaNombre(nombre) ? "Escribe tu nombre" : "¡Estoy listo!"}
          </button>
        )}
      </div>
    </Marco>
  );
}

const BOTON: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", height: 54, borderRadius: 12, border: 0, color: "#FFFFFF", fontFamily: POPPINS, fontWeight: 800, fontSize: 18, cursor: "pointer" };

function Marco({ children, nieve = false }: { children: React.ReactNode; nieve?: boolean }) {
  return (
    <main style={{ minHeight: "100dvh", background: "#081540", display: "flex", justifyContent: "center" }}>
      <div style={{ position: "relative", width: "100%", maxWidth: 480, minHeight: "100dvh", background: "#0D2160", overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {nieve && <Snow count={40} />}
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, overflow: "hidden" }}><PineGarland width={480} /></div>
        {children}
      </div>
    </main>
  );
}

/** Control: dos botones gigantes. Solo se envía al presionar y al soltar (y un recordatorio mientras se mantiene). */
function Control({ est, yo, aviso, enviar }: { est: Estado; yo: 0 | 1; aviso: (Aviso & { k: number }) | null; enviar: (e: string, p?: Record<string, unknown>) => void }) {
  const mio = est.jugadores[yo]!, rival = est.jugadores[(1 - yo) as 0 | 1], col = COLORES[yo];
  const [dir, setDir] = useState<-1 | 0 | 1>(0);
  const apretados = useRef({ izq: false, der: false, ultimo: 0 as -1 | 0 | 1 });
  const jugando = est.fase === "partida";
  const helado = mio.congelado;

  const cambia = useCallback((lado: "izq" | "der", abajo: boolean) => {
    const a = apretados.current;
    a[lado] = abajo;
    if (abajo) a.ultimo = lado === "izq" ? -1 : 1;
    const d: -1 | 0 | 1 = a.izq && a.der ? a.ultimo : a.izq ? -1 : a.der ? 1 : 0;
    setDir(d);
  }, []);

  useEffect(() => {
    enviar("input", { dir });
    if (!dir) return;
    const iv = setInterval(() => enviar("input", { dir }), 400);
    return () => clearInterval(iv);
  }, [dir, enviar]);

  useEffect(() => {
    const suelta = () => { apretados.current.izq = apretados.current.der = false; setDir(0); };
    const tecla = (abajo: boolean) => (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") cambia("izq", abajo);
      else if (e.key === "ArrowRight") cambia("der", abajo);
    };
    const kd = tecla(true), ku = tecla(false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("blur", suelta);
    document.addEventListener("visibilitychange", suelta);
    return () => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); window.removeEventListener("blur", suelta); document.removeEventListener("visibilitychange", suelta); };
  }, [cambia]);

  // La pantalla del celular no se apaga durante la partida.
  useEffect(() => {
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
  }, []);

  const pad = (on: boolean): React.CSSProperties => ({
    display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 28, cursor: "pointer", color: "#FFFFFF", minHeight: 180,
    ...(on ? { background: col.traje, border: "4px solid #F5D27A", transform: "scale(0.97)" } : { background: "#123086", border: "4px solid #2A5CE0" }),
    opacity: helado || !jugando ? 0.45 : 1,
  });
  const boton = (lado: "izq" | "der") => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} cambia(lado, true); },
    onPointerUp: () => cambia(lado, false),
    onPointerCancel: () => cambia(lado, false),
    onLostPointerCapture: () => cambia(lado, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  let msg = "¡Atrapa los regalos y esquiva el carbón!", msgBg = "#123086", msgInk = "#F5D27A";
  if (est.pausa) { msg = "Partida en pausa…"; msgBg = "#FFFFFF"; msgInk = "#0D2160"; }
  else if (!jugando) msg = `¡Prepárate! Empieza en ${est.cuenta || 1}…`;
  else if (helado) { msg = `¡Te congelaron! Espera ${JUEGO.congelado} segundos`; msgBg = "#B3E1F5"; msgInk = "#0D2160"; }
  else if (aviso?.clase === "atrapa") { msg = `+${aviso.puntos}`; msgBg = "#F5D27A"; msgInk = "#0D2160"; }
  else if (aviso?.clase === "golpe") { msg = `−${Math.abs(aviso.puntos)}`; msgBg = "#C93A3A"; msgInk = "#FFFFFF"; }
  const apuro = jugando && est.queda <= JUEGO.tramoFinal;

  return (
    <main style={{ minHeight: "100dvh", background: "#081540", display: "flex", justifyContent: "center", touchAction: "manipulation" }} data-vista="control">
      <div style={{ width: "100%", maxWidth: 480, minHeight: "100dvh", boxSizing: "border-box", color: "#FFFFFF", display: "flex", flexDirection: "column", padding: "20px 20px 24px", userSelect: "none", WebkitUserSelect: "none" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 14px 6px 6px", borderRadius: 999, background: col.traje, minWidth: 0 }}>
            <span style={{ width: 34, height: 34, borderRadius: "50%", background: col.piel, border: "2px solid #FFFFFF", flexShrink: 0 }} />
            <span style={{ fontWeight: 700, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{mio.nombre} · J{yo + 1}</span>
          </div>
          <span style={{ fontFamily: POPPINS, fontSize: 22, fontWeight: 800, color: apuro ? "#FF8A80" : "#FFFFFF" }}>{reloj(est.queda)}</span>
        </div>
        <div style={{ marginTop: 16, textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: "0.1em", color: "#B3C8F8" }}>TUS PUNTOS</p>
          <p data-puntos style={{ margin: 0, fontFamily: POPPINS, fontSize: 64, lineHeight: 1, fontWeight: 800 }}>{mio.puntos}</p>
          <p style={{ margin: "4px 0 0", fontSize: 15, color: "#DCE6FC" }}>{rival ? `${rival.nombre} va con ${rival.puntos}` : " "}</p>
        </div>
        <div data-aviso className={helado ? "nv-ice" : ""} style={{ marginTop: 14, padding: "10px 14px", borderRadius: 14, background: msgBg, color: msgInk, textAlign: "center", fontFamily: POPPINS, fontSize: 16, fontWeight: 800 }}>{msg}</div>
        <div style={{ position: "relative", marginTop: 14, height: 46, borderRadius: 23, background: "#123086" }}>
          <div style={{ position: "absolute", top: 5, left: `${6 + mio.x * 88}%`, marginLeft: -18, width: 36, height: 36, borderRadius: "50%", background: col.traje, border: "3px solid #FFFFFF", boxSizing: "border-box", transition: "left .2s linear" }} />
          <span style={{ position: "absolute", left: 14, top: 13, fontSize: 13, color: "#7FA0F0" }}>izq.</span>
          <span style={{ position: "absolute", right: 14, top: 13, fontSize: 13, color: "#7FA0F0" }}>der.</span>
        </div>
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14, marginTop: 16 }}>
          <button type="button" className="nv-pad" aria-label="Mover a la izquierda" style={pad(dir === -1)} {...boton("izq")}>
            <svg width="90" height="90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <button type="button" className="nv-pad" aria-label="Mover a la derecha" style={pad(dir === 1)} {...boton("der")}>
            <svg width="90" height="90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </div>
        <p style={{ margin: "12px 0 0", textAlign: "center", fontSize: 13, color: "#7FA0F0" }}>Mantén presionado para moverte. El celular vibra si te golpea algo.</p>
      </div>
    </main>
  );
}
