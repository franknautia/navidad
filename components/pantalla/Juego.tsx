"use client";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { direccionCelular, enlaceCelular } from "@/lib/site";
import { MARCA, archivo } from "@/lib/marca";
import { Qr } from "@/components/Qr";
import { ConfirmarSalida } from "@/components/arcade/Extras";
import { Snow } from "@/components/Decor";
import { PineGarland, Pueblo } from "@/components/navidad/Decor2";
import { Elf } from "@/components/navidad/Elf";
import { Obj, cargarSprite } from "@/components/navidad/Obj";
import { POPPINS, STAGE_H, STAGE_W } from "@/components/navidad/Stage";
import { COLORES, JUEGO, TIPOS, type Tipo } from "@/lib/juego/config";
import { congelado, ganador, nuevaPartida, paso, restante, textoResumen, type Evento, type Partida } from "@/lib/juego/motor";
import { canalDe, limpiaNombre, nuevoCodigo, type Aviso, type Estado, type Fase, type JugadorEstado } from "@/lib/juego/protocolo";

interface Jug { id: string; nombre: string; listo: boolean; revancha: boolean; visto: number; boton: number }
interface Pop { k: number; jugador: 0 | 1; texto: string; color: string; hasta: number }
interface Sesion {
  codigo: string; fase: Fase; jug: [Jug | null, Jug | null]; espera: { id: string; visto: number }[];
  cuentaFin: number; partida: Partida | null; gana: 0 | 1 | null; finHasta: number; pops: Pop[]; emitido: number; cuidado: number;
}

const SIN_SENAL = 5000; // ms sin latido: el celular se considera desconectado
const FUERA = 10000; // ms para volver con el mismo enlace
const BOTON_VIEJO = 1500; // ms sin repetir el botón presionado: se suelta solo

const nombreDe = (j: Jug | null, i: number) => j?.nombre || `Jugador ${i + 1}`;
const reloj = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, "0")}`;

export function Juego({ scale, onSalir }: { scale: number; onSalir: () => void }) {
  const [codigo, setCodigo] = useState("");
  const [enLinea, setEnLinea] = useState(false);
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  const S = useRef<Sesion>({ codigo: "", fase: "sala", jug: [null, null], espera: [], cuentaFin: 0, partida: null, gana: null, finHasta: 0, pops: [], emitido: 0, cuidado: 0 });
  const canal = useRef<RealtimeChannel | null>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const duendes = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const sprites = useRef<Partial<Record<Tipo, HTMLImageElement>>>({});
  const popN = useRef(0);

  useEffect(() => { setCodigo(nuevoCodigo()); }, []);

  // Música del juego: suena mientras se está en el juego y se corta al volver al inicio.
  const musica = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const a = musica.current;
    if (!a) return;
    a.volume = 0.7;
    const alTocar = () => { a.play().catch(() => {}); };
    a.play().catch(() => window.addEventListener("pointerdown", alTocar, { once: true }));
    return () => { window.removeEventListener("pointerdown", alTocar); a.pause(); };
  }, []);
  // «Salir» en plena partida pregunta antes y, mientras pregunta, la partida queda en pausa.
  const [confirma, setConfirma] = useState(false);
  const emitirRef = useRef(() => {});
  const salida = useRef({ onSalir, confirma });
  salida.current = { onSalir, confirma };
  const pausa = useRef(false);
  const faseAhora = S.current.fase;
  useEffect(() => { if (faseAhora !== "partida" && faseAhora !== "cuenta") setConfirma(false); }, [faseAhora]);
  // Mientras pregunta, la partida queda en pausa y los celulares se enteran.
  const enPausa = confirma && (faseAhora === "partida" || faseAhora === "cuenta");
  useEffect(() => {
    pausa.current = enPausa;
    const p = S.current.partida;
    if (enPausa && p) for (const d of p.duendes) d.dir = 0;
    emitirRef.current();
  }, [enPausa]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const f = S.current.fase;
      if (salida.current.confirma) setConfirma(false);
      else if (f === "partida" || f === "cuenta") setConfirma(true);
      else salida.current.onSalir();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);
  useEffect(() => { TIPOS.forEach((t) => cargarSprite(t).then((img) => { sprites.current[t] = img; })); }, []);

  const estado = useCallback((): Estado => {
    const s = S.current, now = performance.now(), p = s.partida;
    const uno = (i: 0 | 1): JugadorEstado | null => {
      const j = s.jug[i];
      if (!j) return null;
      const d = p?.duendes[i];
      return {
        id: j.id, nombre: nombreDe(j, i), listo: j.listo, conectado: now - j.visto < SIN_SENAL, revancha: j.revancha,
        puntos: d?.puntos ?? 0, x: d ? (d.x - JUEGO.duende.minX) / (JUEGO.duende.maxX - JUEGO.duende.minX) : i ? 0.75 : 0.25,
        congelado: !!p && s.fase === "partida" && congelado(p, i),
        resumen: d?.resumen ?? { regalos: 0, esferas: 0, bastones: 0, estrellas: 0, carbones: 0, petardos: 0, carambanos: 0 },
      };
    };
    return {
      codigo: s.codigo, fase: s.fase,
      cuenta: s.fase === "cuenta" ? Math.max(1, Math.ceil((s.cuentaFin - now) / 1000)) : 0,
      queda: p ? restante(p) : JUEGO.duracion,
      jugadores: [uno(0), uno(1)], espera: s.espera.map((e) => e.id),
      ...(s.fase === "final" ? { ganador: s.gana } : {}),
      ...(pausa.current ? { pausa: true } : {}),
    };
  }, []);

  const emitir = useCallback(() => {
    S.current.emitido = performance.now();
    canal.current?.send({ type: "broadcast", event: "state", payload: estado() });
    pinta();
  }, [estado]);
  emitirRef.current = emitir;

  const subirEspera = useCallback(() => {
    const s = S.current;
    for (const i of [0, 1] as const) {
      if (!s.jug[i] && s.espera.length) {
        const e = s.espera.shift()!;
        s.jug[i] = { id: e.id, nombre: "", listo: false, revancha: false, visto: e.visto, boton: 0 };
      }
    }
  }, []);

  const empezar = useCallback(() => {
    const s = S.current;
    s.fase = "cuenta";
    s.cuentaFin = performance.now() + JUEGO.cuenta * 1000;
    s.partida = nuevaPartida();
    s.pops = [];
    for (const j of s.jug) if (j) { j.revancha = false; j.listo = true; }
    emitir();
  }, [emitir]);

  const aSala = useCallback((quedan: (Jug | null)[]) => {
    const s = S.current;
    s.fase = "sala";
    s.partida = null;
    s.pops = [];
    s.jug = [quedan[0] ?? null, quedan[1] ?? null];
    subirEspera();
    emitir();
  }, [emitir, subirEspera]);

  /** Código nuevo: nadie se cuela desde la sala anterior. */
  const nuevosJugadores = useCallback(() => {
    const s = S.current;
    s.fase = "sala"; s.partida = null; s.pops = []; s.jug = [null, null]; s.espera = [];
    setCodigo(nuevoCodigo());
  }, []);

  const revancha = useCallback(() => {
    const s = S.current;
    if (s.fase !== "final") return;
    if (s.jug[0] && s.jug[1]) empezar();
    else aSala(s.jug.map((j) => (j ? { ...j, listo: true, revancha: false } : null)));
  }, [aSala, empezar]);

  // Mensajes de los celulares. Se leen desde un ref para usar siempre el estado más reciente.
  type Mensaje = (p: unknown) => void;
  const recibir = useRef<Record<"join" | "ready" | "input" | "leave" | "rematch", Mensaje>>(null!);
  recibir.current = {
    join(p) {
      const id = idDe(p), s = S.current, now = performance.now();
      if (!id) return;
      const j = s.jug.find((x) => x?.id === id);
      const e = s.espera.find((x) => x.id === id);
      if (j) j.visto = now;
      else if (e) e.visto = now;
      else {
        const libre = s.fase === "sala" ? s.jug.findIndex((x) => !x) : -1;
        if (libre >= 0) s.jug[libre] = { id, nombre: "", listo: false, revancha: false, visto: now, boton: 0 };
        else s.espera.push({ id, visto: now });
        return emitir();
      }
      if (now - s.emitido > 400) emitir();
    },
    ready(p) {
      const id = idDe(p), s = S.current;
      const i = s.jug.findIndex((x) => x?.id === id);
      if (i < 0 || s.fase !== "sala") return;
      const j = s.jug[i]!;
      j.nombre = limpiaNombre((p as { nombre?: unknown }).nombre);
      j.listo = true;
      j.visto = performance.now();
      if (s.jug[0]?.listo && s.jug[1]?.listo) empezar();
      else emitir();
    },
    input(p) {
      const id = idDe(p), s = S.current;
      const n: number = s.jug.findIndex((x) => x?.id === id);
      if (n < 0 || !s.partida) return;
      if (pausa.current) { s.jug[n]!.visto = performance.now(); return; } // en pausa nadie se mueve
      const i = n as 0 | 1;
      const d = Number((p as { dir?: unknown }).dir);
      const dir = d < 0 ? -1 : d > 0 ? 1 : 0;
      const j = s.jug[i]!;
      j.boton = j.visto = performance.now();
      if (s.partida.duendes[i].dir !== dir) { s.partida.duendes[i].dir = dir; pinta(); }
    },
    leave(p) {
      const id = idDe(p), s = S.current;
      s.espera = s.espera.filter((e) => e.id !== id);
      const n: number = s.jug.findIndex((x) => x?.id === id);
      if (n < 0) return emitir();
      const i = n as 0 | 1, o = (1 - n) as 0 | 1;
      if (s.fase === "sala") { s.jug[i] = null; subirEspera(); emitir(); }
      else if (s.fase === "final") {
        const otro = s.jug[o];
        if (!otro) return nuevosJugadores();
        const queda: Jug = { ...otro, listo: otro.revancha, revancha: false };
        aSala(i === 0 ? [null, queda] : [queda, null]);
      } else { s.jug[i]!.visto = -1e9; if (s.partida) s.partida.duendes[i].dir = 0; emitir(); }
    },
    rematch(p) {
      const id = idDe(p), s = S.current;
      const j = s.jug.find((x) => x?.id === id);
      if (!j || s.fase !== "final") return;
      j.revancha = true;
      j.visto = performance.now();
      if (s.jug.every((x) => x?.revancha)) empezar();
      else emitir();
    },
  };

  // Canal de tiempo real de la sala.
  useEffect(() => {
    if (!codigo) return;
    S.current.codigo = codigo;
    const sb = supabaseBrowser();
    const ch = sb.channel(canalDe(codigo), { config: { broadcast: { self: false, ack: false } } });
    for (const ev of ["join", "ready", "input", "leave", "rematch"] as const) ch.on("broadcast", { event: ev }, (m) => recibir.current[ev](m.payload));
    ch.subscribe((st) => { setEnLinea(st === "SUBSCRIBED"); if (st === "SUBSCRIBED") emitir(); });
    canal.current = ch;
    pinta();
    return () => {
      canal.current = null;
      const adios: Estado = { codigo, fase: "cerrada", cuenta: 0, queda: 0, jugadores: [null, null], espera: [] };
      Promise.resolve(ch.send({ type: "broadcast", event: "state", payload: adios })).finally(() => sb.removeChannel(ch));
    };
  }, [codigo, emitir]);

  // Lienzo de los objetos: se dibuja a la resolución real de la pantalla.
  useEffect(() => {
    const c = lienzo.current;
    if (!c || !scale) return;
    const k = Math.min(2.5, scale * (window.devicePixelRatio || 1));
    c.width = Math.round(STAGE_W * k);
    c.height = Math.round(STAGE_H * k);
    c.getContext("2d")!.setTransform(k, 0, 0, k, 0, 0);
  }, [scale]);

  // Bucle del juego: la pantalla grande es la única que calcula.
  useEffect(() => {
    let raf = 0, antes = performance.now(), cuentaVista = 0;
    const avisar = (e: Evento) => {
      const s = S.current, j = s.jug[e.jugador];
      const bueno = e.clase === "atrapa";
      s.pops.push({
        k: ++popN.current, jugador: e.jugador, hasta: performance.now() + 900,
        texto: e.clase === "congela" ? "❄" : `${bueno ? "+" : "−"}${Math.abs(e.puntos)}`,
        color: e.clase === "congela" ? "#B3E1F5" : bueno ? "#F5D27A" : "#FF8A80",
      });
      if (j) canal.current?.send({ type: "broadcast", event: "event", payload: { id: j.id, clase: e.clase, puntos: e.puntos } satisfies Aviso });
    };
    const cuadro = () => {
      raf = requestAnimationFrame(cuadro);
      const s = S.current, now = performance.now();
      const dt = Math.min(2, (now - antes) / 1000);
      antes = now;
      let cambio = false;

      if (pausa.current) {
        if (s.fase === "cuenta") s.cuentaFin += dt * 1000; // la cuenta regresiva tampoco avanza
      } else if (s.fase === "cuenta") {
        if (now >= s.cuentaFin) { s.fase = "partida"; emitir(); }
        else { const n = Math.ceil((s.cuentaFin - now) / 1000); if (n !== cuentaVista) { cuentaVista = n; cambio = true; } }
      } else if (s.fase === "partida" && s.partida) {
        const p = s.partida;
        for (const i of [0, 1] as const) {
          const j = s.jug[i];
          if (p.duendes[i].dir && (!j || now - j.boton > BOTON_VIEJO)) { p.duendes[i].dir = 0; cambio = true; }
        }
        let falta = dt;
        while (falta > 1e-6 && !p.fin) {
          const h = Math.min(falta, 1 / 30);
          const evs = paso(p, h);
          if (evs.length) { evs.forEach(avisar); cambio = true; }
          falta -= h;
        }
        if (p.fin) {
          s.fase = "final";
          s.gana = ganador(p.duendes[0], p.duendes[1]);
          s.finHasta = now + JUEGO.esperaResultado * 1000;
          for (const j of s.jug) if (j) { j.revancha = false; j.listo = false; }
          emitir();
        }
      }
      if (s.pops.length && s.pops[0].hasta < now) { s.pops = s.pops.filter((x) => x.hasta >= now); cambio = true; }

      // dibujo: objetos en canvas y duendes movidos sin pasar por React
      const c = lienzo.current, p = s.partida;
      if (c) {
        const ctx = c.getContext("2d")!;
        ctx.clearRect(0, 0, STAGE_W, STAGE_H);
        if (p && s.fase === "partida") {
          for (const o of p.cosas) {
            const img = sprites.current[o.tipo];
            if (!img) continue;
            ctx.save();
            ctx.translate(o.x, o.y);
            ctx.rotate((o.rot * Math.PI) / 180);
            ctx.drawImage(img, -o.tam / 2, -o.tam / 2, o.tam, o.tam);
            ctx.restore();
          }
        }
      }
      if (p) for (const i of [0, 1] as const) { const el = duendes[i].current; if (el) el.style.transform = `translate3d(${(p.duendes[i].x - 150).toFixed(1)}px,0,0)`; }

      // estado a los celulares: 5 veces por segundo jugando, 1 vez por segundo en espera
      const cada = s.fase === "partida" || s.fase === "cuenta" ? 200 : 1000;
      if (now - s.emitido >= cada) { emitir(); cambio = false; }
      if (now - s.cuidado >= 1000) {
        s.cuidado = now;
        const n0 = s.espera.length;
        s.espera = s.espera.filter((e) => now - e.visto < FUERA);
        if (s.fase === "sala") {
          let fuera = false;
          for (const i of [0, 1] as const) if (s.jug[i] && now - s.jug[i]!.visto > FUERA) { s.jug[i] = null; fuera = true; }
          const libres = s.jug.some((x) => !x) && s.espera.length > 0;
          if (fuera || libres) { subirEspera(); emitir(); }
          else if (n0 !== s.espera.length) emitir();
        } else if (s.fase === "final" && now >= s.finHasta) {
          // Nadie eligió: vuelve a la sala. Se queda quien pidió revancha.
          const quedan = s.jug.map((j) => (j && j.revancha && now - j.visto < SIN_SENAL ? { ...j, listo: true, revancha: false } : null));
          if (quedan.some(Boolean)) aSala(quedan); else nuevosJugadores();
        }
      }
      if (cambio) pinta();
    };
    raf = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emitir, aSala, nuevosJugadores, subirEspera]);

  const s = S.current, p = s.partida, now = typeof performance === "undefined" ? 0 : performance.now();
  const link = codigo ? enlaceCelular("jugar", codigo) : "";
  const host = direccionCelular("jugar");
  const queda = p ? restante(p) : JUEGO.duracion;
  const apuro = s.fase === "partida" && queda <= JUEGO.tramoFinal;
  const jugando = s.fase === "partida" || s.fase === "cuenta";

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", color: "#FFFFFF" }} data-fase={s.fase} data-codigo={codigo}>
      <audio ref={musica} data-musica-juego src={archivo(MARCA.nautia ? "/arcade/musica-atrapa.m4a" : "/juego/musica.m4a")} loop preload="auto" />
      <Pueblo />
      {!jugando && <div style={{ position: "absolute", inset: 0, background: s.fase === "final" ? "rgba(8,21,64,0.5)" : "rgba(8,21,64,0.55)" }} />}
      {s.fase !== "final" && <Snow count={jugando ? 40 : 50} />}
      <canvas ref={lienzo} style={{ position: "absolute", inset: 0, width: STAGE_W, height: STAGE_H, display: jugando ? "block" : "none" }} />

      {/* ---------- Partida ---------- */}
      {jugando && p && ([0, 1] as const).map((i) => {
        const j = s.jug[i], d = p.duendes[i], col = COLORES[i];
        const helado = s.fase === "partida" && congelado(p, i);
        return (
          <div key={i} ref={duendes[i]} style={{ position: "absolute", left: 0, bottom: 34, width: 300, display: "flex", flexDirection: "column", alignItems: "center", transform: `translate3d(${d.x - 150}px,0,0)`, willChange: "transform" }}>
            {s.pops.filter((x) => x.jugador === i).map((x) => (
              <div key={x.k} className="nv-pop" style={{ position: "absolute", top: -46, left: 0, right: 0, textAlign: "center", fontFamily: POPPINS, fontSize: 44, fontWeight: 800, color: x.color, textShadow: "0 3px 0 #0D2160" }}>{x.texto}</div>
            ))}
            {helado && <div className="nv-ice" style={{ position: "absolute", top: -4, padding: "6px 14px", borderRadius: 999, background: "#B3E1F5", color: "#0D2160", fontFamily: POPPINS, fontSize: 20, fontWeight: 800, whiteSpace: "nowrap", zIndex: 1 }}>¡CONGELADO!</div>}
            <Elf size={170} move={d.dir && !helado ? "zapateo" : "balanceo"} bpm={120} suit={col.traje} hat={col.traje} skin={col.piel} frozen={helado} />
            <div style={{ marginTop: -6, minWidth: 120, maxWidth: 220, textAlign: "center", padding: "4px 14px", borderRadius: 999, background: col.traje, fontFamily: POPPINS, fontSize: 18, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nombreDe(j, i)}</div>
          </div>
        );
      })}
      {jugando && (
        <div style={{ position: "absolute", left: 32, right: 32, top: 24, display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 24 }}>
          {([0, 1] as const).map((i) => {
            const j = s.jug[i], col = COLORES[i], sinSenal = !!j && now - j.visto >= SIN_SENAL;
            const tarjeta = (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, padding: i ? "14px 14px 14px 24px" : "14px 24px 14px 14px", borderRadius: 20, background: i ? "rgba(42,112,72,0.95)" : "rgba(201,58,58,0.95)", border: "3px solid #F5D27A", minWidth: 300, flexDirection: i ? "row-reverse" : "row" }}>
                <div style={{ width: 60, height: 60, borderRadius: "50%", background: col.piel, border: "3px solid #FFFFFF", flexShrink: 0 }} />
                <div style={{ textAlign: i ? "right" : "left" }}>
                  <p style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: "0.08em" }}>JUGADOR {i + 1} · {nombreDe(j, i).toUpperCase()}{sinSenal ? " · SIN SEÑAL" : ""}</p>
                  <p data-puntos={i} style={{ margin: 0, fontFamily: POPPINS, fontSize: 44, lineHeight: 1, fontWeight: 800 }}>{p?.duendes[i].puntos ?? 0}</p>
                </div>
              </div>
            );
            return i === 0 ? [tarjeta, (
              <div key="reloj" style={{ textAlign: "center", padding: "10px 28px 14px", borderRadius: 20, background: apuro ? "rgba(143,42,42,0.92)" : "rgba(8,21,64,0.88)" }}>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 700, letterSpacing: "0.1em", color: "#F5D27A" }}>ATRAPA LA NAVIDAD</p>
                <p data-reloj style={{ margin: "2px 0 0", fontFamily: POPPINS, fontSize: 52, lineHeight: 1, fontWeight: 800, color: apuro ? "#FFD3CF" : "#FFFFFF" }}>{reloj(queda)}</p>
                <div style={{ marginTop: 8, width: 220, height: 8, borderRadius: 4, background: "#363C4E", overflow: "hidden" }}><div style={{ width: `${(queda / JUEGO.duracion) * 100}%`, height: 8, background: apuro ? "#FF8A80" : "#F5D27A" }} /></div>
              </div>
            )] : tarjeta;
          })}
        </div>
      )}
      {jugando && (
        <button data-salir onClick={() => setConfirma(true)} aria-label="Salir del juego" style={{ position: "absolute", left: 32, top: 146, minHeight: 44, padding: "0 18px", display: "flex", alignItems: "center", gap: 8, borderRadius: 999, border: "2px solid #FF8A80", background: "rgba(8,21,64,0.82)", color: "#FFFFFF", fontSize: 16, fontWeight: 700, cursor: "pointer", zIndex: 2 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          Salir
        </button>
      )}
      {jugando && confirma && <ConfirmarSalida texto="La partida está en pausa. Si sales, se corta para los dos jugadores." alSalir={onSalir} alSeguir={() => setConfirma(false)} />}
      {s.fase === "cuenta" && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(8,21,64,0.35)" }}>
          <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 30, fontWeight: 700, letterSpacing: "0.14em", color: "#F5D27A" }}>¡PREPÁRENSE!</p>
          <p key={Math.ceil((s.cuentaFin - now) / 1000)} className="nv-cuenta" style={{ margin: 0, fontFamily: POPPINS, fontSize: 280, lineHeight: 1, fontWeight: 800, textShadow: "0 10px 0 #C93A3A" }}>{Math.max(1, Math.ceil((s.cuentaFin - now) / 1000))}</p>
        </div>
      )}

      {/* ---------- Resultado ---------- */}
      {s.fase === "final" && p && <Final s={s} p={p} onRevancha={revancha} onNuevos={nuevosJugadores} onSalir={onSalir} />}

      {!jugando && <div style={{ position: "absolute", left: 0, top: 0 }}><PineGarland width={STAGE_W} /></div>}

      {/* ---------- Sala ---------- */}
      {s.fase === "sala" && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {MARCA.nautia && <img src={MARCA.logo.src} alt={MARCA.logo.alt} style={{ position: "absolute", right: 48, top: 92, height: 40 }} />}
          <button onClick={onSalir} style={{ position: "absolute", left: 40, top: 84, fontSize: 18, fontWeight: 600, color: "#F5D27A", background: "none", border: 0, cursor: "pointer", padding: "10px 4px" }}>‹ Volver al inicio</button>
          <div style={{ position: "absolute", left: 0, right: 0, top: 84, textAlign: "center", pointerEvents: "none" }}>
            <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 18, fontWeight: 600, letterSpacing: "0.14em", color: "#F5D27A" }}>JUEGO NAVIDEÑO · 2 JUGADORES</p>
            <h1 style={{ margin: "4px 0 0", fontFamily: POPPINS, fontSize: 72, lineHeight: 1, fontWeight: 800, textShadow: "0 5px 0 #C93A3A" }}>Atrapa la Navidad</h1>
          </div>
          <div style={{ position: "absolute", left: 80, right: 80, top: 250, display: "grid", gridTemplateColumns: "1fr 1.1fr 1fr", gap: 32, alignItems: "stretch" }}>
            <Puesto i={0} j={s.jug[0]} />
            <div style={{ borderRadius: 24, background: "#FFFFFF", color: "#0D2160", padding: "26px 28px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
              <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 24, fontWeight: 800 }}>Escanea y usa tu celular como control</p>
              {link ? <Qr text={link} size={208} className="mt-1" /> : <div style={{ width: 208, height: 208, marginTop: 4 }} />}
              <p style={{ margin: "2px 0 0", fontSize: 16, lineHeight: 1.3, color: "#4D5468" }}>o entra a <b style={{ color: "#0D2160" }}>{host}</b><br />y escribe el código</p>
              <p style={{ margin: "2px 0 0", fontFamily: POPPINS, fontSize: 40, lineHeight: 1.1, fontWeight: 800, letterSpacing: "0.08em", color: "#C93A3A" }}>{codigo || "···"}</p>
              {!enLinea && codigo && <p className="nv-pulse" style={{ margin: "4px 0 0", fontSize: 15, fontWeight: 700, color: "#8F6E42" }}>Conectando la sala…</p>}
            </div>
            <Puesto i={1} j={s.jug[1]} />
          </div>
          {s.espera.length > 0 && (
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 112, display: "flex", justifyContent: "center" }}>
              <p style={{ margin: 0, padding: "6px 18px", borderRadius: 999, background: "rgba(8,21,64,0.85)", fontSize: 18, fontWeight: 700, color: "#DCE6FC" }}>
                {s.espera.length === 1 ? "1 persona espera" : `${s.espera.length} personas esperan`} la siguiente partida
              </p>
            </div>
          )}
          <div style={{ position: "absolute", left: 80, right: 80, bottom: 30, display: "flex", alignItems: "center", justifyContent: "center", gap: 22, padding: "14px 24px", borderRadius: 20, background: "rgba(8,21,64,0.85)", fontSize: 18, fontWeight: 700 }}>
            <span style={{ fontFamily: POPPINS, color: "#F5D27A" }}>ATRAPA</span>
            {(["regalo", "esfera", "baston", "estrella"] as const).map((k) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Obj kind={k} size={40} />+{JUEGO.objetos[k].puntos}</span>)}
            <span style={{ width: 2, height: 36, background: "#4A73E6" }} />
            <span style={{ fontFamily: POPPINS, color: "#FF8A80" }}>ESQUIVA</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Obj kind="carbon" size={40} />−{-JUEGO.objetos.carbon.puntos}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Obj kind="carambano" size={40} />te congela {JUEGO.congelado} s</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Obj kind="petardo" size={40} />−{-JUEGO.objetos.petardo.puntos}</span>
          </div>
        </>
      )}
    </div>
  );
}

const idDe = (p: unknown) => {
  const id = (p as { id?: unknown } | null)?.id;
  return typeof id === "string" && id.length >= 6 && id.length <= 40 ? id : "";
};

function Puesto({ i, j }: { i: 0 | 1; j: Jug | null }) {
  const col = COLORES[i];
  const fondo = i ? "42,112,72" : "201,58,58";
  return (
    <div data-puesto={i} style={{ borderRadius: 24, background: `rgba(${fondo},${j ? 0.92 : 0.55})`, border: j ? "4px solid #F5D27A" : `4px dashed ${i ? "#B3E5C6" : "#F5B5B5"}`, padding: 22, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 18, fontWeight: 700, letterSpacing: "0.1em" }}>JUGADOR {i + 1}</p>
      {j ? (
        <>
          <div style={{ marginTop: 26 }}><Elf size={150} move="salto" bpm={100} suit={col.traje} hat={col.traje} skin={col.piel} /></div>
          <p style={{ margin: "6px 0 0", fontFamily: POPPINS, fontSize: 30, fontWeight: 800, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{j.listo ? nombreDe(j, i) : "¡Conectado!"}</p>
          {j.listo
            ? <p style={{ margin: "8px 0 0", padding: "6px 16px", borderRadius: 999, background: "#FFFFFF", color: "#1E8E4C", fontSize: 18, fontWeight: 700 }}>¡Listo!</p>
            : <p className="nv-pulse" style={{ margin: "8px 0 0", fontSize: 18, fontWeight: 600, color: "#DCE6FC" }}>Escribiendo su nombre…</p>}
        </>
      ) : (
        <>
          <div style={{ opacity: 0.55, marginTop: 26 }}><Elf size={150} dance={false} pose="saludo" face="marcador" suit={col.traje} hat={col.traje} /></div>
          <p style={{ margin: "6px 0 0", fontFamily: POPPINS, fontSize: 26, fontWeight: 800 }}>¿Quién se anima?</p>
          <p className="nv-pulse" style={{ margin: "8px 0 0", fontSize: 18, fontWeight: 600, color: "#DCE6FC" }}>Esperando jugador…</p>
        </>
      )}
    </div>
  );
}

const CONFETI = Array.from({ length: 34 }, (_, i) => {
  const dur = 3 + (i % 5) * 0.6;
  return { left: `${((i * 47.3) % 100).toFixed(1)}%`, background: ["#F5D27A", "#C93A3A", "#2A7048", "#FFFFFF", "#4A73E6"][i % 5], animationDuration: `${dur.toFixed(1)}s`, animationDelay: `-${((i * 0.9) % dur).toFixed(1)}s` };
});

function Final({ s, p, onRevancha, onNuevos, onSalir }: { s: Sesion; p: Partida; onRevancha: () => void; onNuevos: () => void; onSalir: () => void }) {
  const orden: (0 | 1)[] = s.gana === 1 ? [1, 0] : [0, 1];
  const empate = s.gana === null;
  const boton: React.CSSProperties = { display: "flex", alignItems: "center", minHeight: 60, padding: "0 34px", borderRadius: 16, fontFamily: POPPINS, fontSize: 22, fontWeight: 800, cursor: "pointer", border: 0 };
  const piden = s.jug.filter((j) => j?.revancha).map((j) => nombreDe(j, s.jug.indexOf(j)));
  return (
    <>
      {CONFETI.map((c, i) => <div key={i} className="nv-conf" style={c} />)}
      <div style={{ position: "absolute", left: 0, right: 0, top: 86, textAlign: "center" }}>
        <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 20, fontWeight: 600, letterSpacing: "0.14em", color: "#F5D27A" }}>¡TIEMPO!</p>
        <h1 data-titulo style={{ margin: "4px 0 0", fontFamily: POPPINS, fontSize: 84, lineHeight: 1, fontWeight: 800, textShadow: "0 5px 0 #C93A3A" }}>{empate ? "¡Empate!" : `¡${nombreDe(s.jug[s.gana!], s.gana!)} gana!`}</h1>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 120, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 120 }}>
        {orden.map((i, lugar) => {
          const col = COLORES[i], d = p.duendes[i], primero = lugar === 0 && !empate, grande = primero || empate;
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              {primero && <svg className="nv-crown" viewBox="0 0 100 60" width="110" height="66" aria-hidden="true"><polygon points="6,56 10,14 32,36 50,4 68,36 90,14 94,56" fill="#E2BC6F" stroke="#FFFFFF" strokeWidth="3" /><circle cx="50" cy="40" r="6" fill="#C93A3A" /></svg>}
              <Elf size={grande ? (empate ? 190 : 220) : 170} move={grande ? "salto" : "balanceo"} bpm={grande ? 120 : 90} suit={col.traje} hat={col.traje} skin={col.piel} />
              <div style={{ marginTop: -4, width: grande ? 300 : 260, padding: grande ? "16px 0" : "14px 0", borderRadius: "20px 20px 0 0", background: col.traje, border: `4px solid ${primero || empate ? "#F5D27A" : "#B3E5C6"}`, textAlign: "center" }}>
                <p style={{ margin: 0, fontFamily: POPPINS, fontSize: grande ? 26 : 22, fontWeight: 800, padding: "0 12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{empate ? "" : `${lugar + 1}° · `}{nombreDe(s.jug[i], i)}</p>
                <p style={{ margin: "2px 0 0", fontFamily: POPPINS, fontSize: grande ? 56 : 44, lineHeight: 1, fontWeight: 800 }}>{d.puntos}</p>
                <p style={{ margin: "4px 0 0", fontSize: 16, fontWeight: 600 }}>{textoResumen(d.resumen).join(" · ")}</p>
              </div>
            </div>
          );
        })}
      </div>
      {piden.length > 0 && <p className="nv-pulse" style={{ position: "absolute", left: 0, right: 0, bottom: 100, margin: 0, textAlign: "center", fontSize: 18, fontWeight: 700 }}>{piden.join(" y ")} {piden.length > 1 ? "piden" : "pide"} la revancha</p>}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 36, display: "flex", justifyContent: "center", gap: 20 }}>
        <button onClick={onRevancha} style={{ ...boton, background: "#C93A3A", color: "#FFFFFF", border: "3px solid #F5D27A" }}>¡Revancha!</button>
        <button onClick={onNuevos} style={{ ...boton, background: "#FFFFFF", color: "#0D2160" }}>Nuevos jugadores</button>
        <button onClick={onSalir} style={{ ...boton, background: "rgba(8,21,64,0.85)", color: "#FFFFFF", fontWeight: 700 }}>Volver al inicio</button>
      </div>
    </>
  );
}
