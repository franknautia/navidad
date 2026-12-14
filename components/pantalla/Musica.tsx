"use client";
import { useEffect, useRef, useState } from "react";
import { Snow } from "@/components/Decor";
import { PineGarland } from "@/components/navidad/Decor2";
import { Elf } from "@/components/navidad/Elf";
import { POPPINS, STAGE_W } from "@/components/navidad/Stage";

const CANCIONES = [
  { titulo: "Canción 1", archivo: "cancion-1.mp3", color: "#C93A3A" },
  { titulo: "Canción 2", archivo: "cancion-2.mp3", color: "#2A7048" },
  { titulo: "Canción 3", archivo: "cancion-3.mp3", color: "#2A5CE0" },
  { titulo: "Canción 4", archivo: "cancion-4.mp3", color: "#8F6E42" },
];
const reloj = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

const PASOS = ["zapateo", "brazos", "salto", "robot", "balanceo"] as const;
const DUENDES = [
  { suit: "#C93A3A", hat: "#C93A3A", skin: "#E9B48F", size: 190 },
  { suit: "#2A7048", hat: "#2A7048", skin: "#8D5A3B", size: 215 },
  { suit: "#2A5CE0", hat: "#C93A3A", skin: "#F2C7A5", size: 240 },
  { suit: "#8F6E42", hat: "#2A7048", skin: "#C98E66", size: 215 },
  { suit: "#C93A3A", hat: "#2A7048", skin: "#E9B48F", size: 190 },
];

/**
 * Música para el baile: los botones van en una columna a la izquierda y al centro bailan los duendes.
 * Tocar una canción siempre la arranca desde el inicio; solo se para con «Detener». Una a la vez.
 */
export function Musica({ onSalir }: { onSalir: () => void }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [cual, setCual] = useState<number | null>(null); // canción cargada
  const [suena, setSuena] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [turno, setTurno] = useState(0); // cada cierto tiempo los duendes intercambian pasos

  useEffect(() => {
    const a = audio.current;
    return () => { a?.pause(); };
  }, []);
  useEffect(() => {
    if (!suena) return;
    const id = setInterval(() => setTurno((n) => n + 1), 8000);
    return () => clearInterval(id);
  }, [suena]);

  const tocar = (i: number) => {
    const a = audio.current;
    if (!a) return;
    if (cual !== i) {
      setCual(i);
      setDur(0);
      a.src = `/baile/${CANCIONES[i].archivo}`;
    }
    setT(0);
    try { a.currentTime = 0; } catch {}
    a.play().catch(() => {});
  };
  const parar = () => {
    const a = audio.current;
    if (!a) return;
    a.pause();
    a.currentTime = 0;
    setT(0);
  };
  const nada = cual === null || (!suena && t === 0);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#0D2160", color: "#FFFFFF" }} data-vista="musica">
      <Snow count={60} />
      <svg width={STAGE_W} height="150" viewBox="0 0 1600 150" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", left: 0, bottom: 0 }}>
        <path d="M0 60 Q300 10 640 50 Q960 90 1260 40 Q1460 12 1600 46 L1600 150 L0 150 Z" fill="#B3C8F8" />
        <path d="M0 96 Q320 54 660 86 Q980 118 1280 80 Q1470 58 1600 84 L1600 150 L0 150 Z" fill="#FFFFFF" />
      </svg>
      <div style={{ position: "absolute", left: 0, top: 0 }}><PineGarland width={STAGE_W} /></div>
      <audio
        ref={audio}
        preload="auto"
        data-baile
        onPlay={() => setSuena(true)}
        onPause={() => setSuena(false)}
        onEnded={() => { setSuena(false); setT(0); }}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
      />
      <button
        onClick={onSalir}
        style={{ position: "absolute", left: 40, top: 84, fontSize: 18, fontWeight: 600, color: "#F5D27A", background: "none", border: 0, cursor: "pointer", padding: "10px 4px", zIndex: 2 }}
      >
        ‹ Volver al inicio
      </button>
      <div style={{ position: "absolute", left: 0, right: 0, top: 84, textAlign: "center", pointerEvents: "none" }}>
        <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 18, fontWeight: 600, letterSpacing: "0.14em", color: "#F5D27A" }}>NAVIDAD USIL 2026</p>
        <h1 style={{ margin: "4px 0 0", fontFamily: POPPINS, fontSize: 68, lineHeight: 1, fontWeight: 800, textShadow: "0 5px 0 #C93A3A" }}>Música para el Baile</h1>
      </div>

      {/* Columna de botones */}
      <div style={{ position: "absolute", left: 56, top: 236, width: 400, display: "flex", flexDirection: "column", gap: 16 }}>
        {CANCIONES.map((c, i) => {
          const activa = cual === i;
          const sonando = activa && suena;
          return (
            <button
              key={c.archivo}
              onClick={() => tocar(i)}
              data-cancion={i}
              data-sonando={sonando}
              aria-label={`Reproducir ${c.titulo} desde el inicio`}
              style={{
                position: "relative", display: "flex", alignItems: "center", gap: 18, height: 104, padding: "0 22px", borderRadius: 22, cursor: "pointer",
                background: c.color, color: "#FFFFFF", border: `4px solid ${activa ? "#F5D27A" : "rgba(255,255,255,0.35)"}`, textAlign: "left", font: "inherit", overflow: "hidden",
                boxShadow: activa ? "0 0 36px rgba(245,210,122,0.5)" : "0 10px 22px rgba(0,0,0,.35)",
              }}
            >
              <span style={{ width: 64, height: 64, borderRadius: "50%", background: "#FFFFFF", color: c.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontFamily: POPPINS, fontSize: 30, lineHeight: 1.1, fontWeight: 800 }}>{c.titulo}</span>
                <span className={sonando ? "nv-pulse" : undefined} style={{ display: "block", marginTop: 4, fontSize: 17, fontWeight: 600 }}>
                  {sonando ? `Sonando · ${reloj(t)} / ${reloj(dur)}` : "Toca para reproducir"}
                </span>
              </span>
              {activa && (
                <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 8, background: "rgba(0,0,0,.3)" }}>
                  <span style={{ display: "block", height: 8, width: `${dur ? (t / dur) * 100 : 0}%`, background: "#F5D27A" }} />
                </span>
              )}
            </button>
          );
        })}
        <button
          onClick={parar}
          disabled={nada}
          data-parar
          style={{ marginTop: 4, height: 64, borderRadius: 16, border: "3px solid #F5D27A", background: "rgba(8,21,64,0.9)", color: "#FFFFFF", fontFamily: POPPINS, fontSize: 22, fontWeight: 800, cursor: "pointer", opacity: nada ? 0.45 : 1 }}
        >
          ■ Detener la música
        </button>
      </div>

      {/* Duendes al centro */}
      <div style={{ position: "absolute", left: 500, right: 40, top: 250, textAlign: "center" }}>
        <p data-estado style={{ margin: 0, display: "inline-block", padding: "10px 26px", borderRadius: 999, background: "rgba(8,21,64,0.85)", fontFamily: POPPINS, fontSize: 26, fontWeight: 700, color: suena ? "#F5D27A" : "#DCE6FC" }}>
          {suena && cual !== null ? `♪ Sonando: ${CANCIONES[cual].titulo}` : "Elige una canción y ¡a bailar!"}
        </p>
      </div>
      <div style={{ position: "absolute", left: 500, right: 40, bottom: 56, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }} data-bailando={suena}>
        {DUENDES.map((d, i) =>
          suena ? (
            <Elf key={i} size={d.size} move={PASOS[(i + turno) % PASOS.length]} bpm={112} suit={d.suit} hat={d.hat} skin={d.skin} />
          ) : (
            <Elf key={i} size={d.size} dance={false} pose="saludo" suit={d.suit} hat={d.hat} skin={d.skin} />
          ),
        )}
      </div>
    </div>
  );
}
