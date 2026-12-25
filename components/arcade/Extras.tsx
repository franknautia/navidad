"use client";
import { MARCA } from "@/lib/marca";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Qr } from "@/components/Qr";
import { POPPINS } from "@/components/navidad/Stage";
import type { Mando } from "@/lib/arcade/useMando";

/** Panel con el QR para jugar desde el celular. Va al costado de la tarjeta de inicio o de resultado. */
export function MandoQr({ mando }: { mando: Mando }) {
  if (!mando.codigo) return null;
  return (
    <aside data-mando-qr data-codigo={mando.codigo} style={{ position: "absolute", right: 36, top: 250, width: 316, boxSizing: "border-box", padding: "22px 20px 20px", borderRadius: 28, background: "#FFFFFF", color: "#0D2160", textAlign: "center", boxShadow: "0 24px 60px rgba(0,0,0,0.4)" }}>
      <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 24, lineHeight: 1.15, fontWeight: 800 }}>Juega con tu celular</p>
      {mando.conectado ? (
        <div data-mando-conectado style={{ margin: "16px 0 4px", padding: "34px 14px", borderRadius: 18, background: "#E7F6EC", border: "3px solid #2A7048" }}>
          <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 24, fontWeight: 800, color: "#1E6B3C" }}>¡Celular conectado!</p>
          <p style={{ margin: "8px 0 0", fontSize: 18, lineHeight: 1.3, color: "#363C4E" }}>Empieza la partida desde tu celular.</p>
        </div>
      ) : (
        <>
          <p style={{ margin: "4px 0 0", fontSize: 17, lineHeight: 1.3, color: "#4D5468" }}>Escanea el código y tu celular será el control.</p>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}><Qr text={mando.link} size={232} /></div>
        </>
      )}
      <p style={{ margin: "6px 0 0", fontSize: 15, color: "#4D5468" }}>o entra a <b style={{ color: "#0D2160" }}>{mando.host}</b></p>
      <p data-mando-codigo style={{ margin: "2px 0 0", fontFamily: POPPINS, fontSize: 34, lineHeight: 1.1, fontWeight: 800, letterSpacing: "0.08em", color: "#C93A3A" }}>{mando.codigo}</p>
    </aside>
  );
}

/** Durante la partida: aviso chico de si hay un celular con el control. */
export function MandoAviso({ mando }: { mando: Mando }) {
  if (!mando.codigo) return null;
  return (
    <p data-mando-aviso style={{ position: "absolute", left: 30, top: 100, margin: 0, padding: "6px 14px", borderRadius: 999, background: "rgba(8,21,64,0.78)", border: `2px solid ${mando.conectado ? "#9FE0B8" : "#4A73E6"}`, fontSize: 16, fontWeight: 700, color: mando.conectado ? "#9FE0B8" : "#DCE6FC" }}>
      {mando.conectado ? "Celular conectado" : `Celular: ${mando.host} · ${mando.codigo}`}
    </p>
  );
}

/**
 * Música del juego: suena en bucle mientras `sonando` es verdadero. El botón la apaga o la prende
 * y la elección se recuerda en esta pantalla.
 */
export function useMusicaArcade(src: string, sonando: boolean, celular = false) {
  const [activa, setActiva] = useState(true);
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => { try { setActiva(localStorage.getItem("arcade:musica") !== "no"); } catch {} }, []);
  useEffect(() => {
    const a = new Audio(src);
    a.loop = true; a.preload = "auto"; a.volume = 0.5;
    a.dataset.musicaArcade = "1";
    a.style.display = "none";
    document.body.appendChild(a);
    audio.current = a;
    return () => { a.pause(); a.remove(); audio.current = null; };
  }, [src]);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (sonando && activa) { a.play().catch(() => {}); }
    else { a.pause(); if (!sonando) a.currentTime = 0; }
  }, [sonando, activa, src]);
  // en el celular la música se calla al pasar a otra aplicación o al bloquear la pantalla
  useEffect(() => {
    if (!celular) return;
    const f = () => { const a = audio.current; if (!a) return; if (document.hidden) a.pause(); else if (sonando && activa) a.play().catch(() => {}); };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [celular, sonando, activa]);
  const cambiar = () => setActiva((v) => { try { localStorage.setItem("arcade:musica", v ? "no" : "si"); } catch {} return !v; });
  return { activa, cambiar };
}

const BOTON_BARRA: React.CSSProperties = { minHeight: 44, padding: "0 16px", display: "flex", alignItems: "center", gap: 8, borderRadius: 999, border: "2px solid #4A73E6", background: "rgba(8,21,64,0.78)", color: "#FFFFFF", fontSize: 16, fontWeight: 700, cursor: "pointer", textDecoration: "none" };

const BOTON_CELULAR: React.CSSProperties = { ...BOTON_BARRA, width: 112, minHeight: 112, padding: 0, justifyContent: "center", borderWidth: 4 };

/** Pregunta antes de cortar una partida. La usan los tres juegos. */
export function ConfirmarSalida({ titulo = "¿Salir del juego?", texto, grande = false, alSalir, alSeguir }: { titulo?: string; texto: string; grande?: boolean; alSalir: () => void; alSeguir: () => void }) {
  const boton: React.CSSProperties = { minHeight: 64, padding: "0 34px", borderRadius: 999, fontFamily: POPPINS, fontSize: 22, fontWeight: 800, cursor: "pointer" };
  return (
    <div data-confirmar-salida role="dialog" aria-modal="true" aria-labelledby="salida-titulo" style={{ position: "absolute", inset: 0, zIndex: 20, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(8,21,64,0.72)" }}>
      <div style={{ transform: grande ? "scale(1.65)" : undefined, width: 640, boxSizing: "border-box", padding: "40px 44px", borderRadius: 32, background: "#0D2160", border: "3px solid #F5D27A", boxShadow: "0 30px 80px rgba(0,0,0,0.45)", textAlign: "center", color: "#FFFFFF" }}>
        <h2 id="salida-titulo" style={{ margin: 0, fontFamily: POPPINS, fontSize: 44, lineHeight: 1.1, fontWeight: 800 }}>{titulo}</h2>
        <p style={{ margin: "12px 0 0", fontSize: 21, lineHeight: 1.35, color: "#DCE6FC" }}>{texto}</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 28 }}>
          <button type="button" autoFocus className="ar-btn" data-seguir onClick={alSeguir} style={{ ...boton, border: 0, background: "#2A7048", color: "#FFFFFF" }}>Seguir jugando</button>
          <button type="button" className="ar-btn" data-salir-si onClick={alSalir} style={{ ...boton, border: "3px solid #FF8A80", background: "transparent", color: "#FFFFFF" }}>Sí, salir</button>
        </div>
      </div>
    </div>
  );
}

/**
 * Barra de arriba del juego: música y «Salir». Siempre a la vista, también durante la partida. La tecla Esc hace lo mismo.
 * En un celular son dos botones grandes sin texto, y el juego se pausa solo si se pasa a otra aplicación.
 * En plena partida «Salir» pregunta antes y, mientras pregunta, avisa con `alPausar` para detener el juego.
 */
export function BarraJuego({ musica, enPartida, celular = false, alPausar }: { musica: { activa: boolean; cambiar: () => void }; enPartida: boolean; celular?: boolean; alPausar: (pausa: boolean) => void }) {
  const router = useRouter();
  const [pregunta, setPregunta] = useState(false);
  const [sola, setSola] = useState(false); // la pausa la puso el celular, no la persona
  const abierta = pregunta && enPartida;
  const pausar = useRef(alPausar);
  pausar.current = alPausar;
  useEffect(() => { pausar.current(abierta); }, [abierta]);
  useEffect(() => { if (!enPartida) setPregunta(false); }, [enPartida]);
  useEffect(() => {
    if (!celular || !enPartida) return;
    const f = () => { if (document.hidden && !ref.current.abierta) { setSola(true); setPregunta(true); } };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [celular, enPartida]);
  const salir = () => router.push(MARCA.rutas.juegos);
  const pedir = () => { if (enPartida) { setSola(false); setPregunta(true); } else salir(); };
  const ref = useRef({ pedir, abierta });
  ref.current = { pedir, abierta };
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key !== "Escape") return; if (ref.current.abierta) setPregunta(false); else ref.current.pedir(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);
  return (
    <>
    <div style={{ position: "absolute", left: celular ? 34 : MARCA.nautia ? 226 : 150, top: celular ? 34 : 32, display: "flex", gap: celular ? 18 : 10 }}>
      <button
        type="button" className="ar-btn" data-musica={musica.activa ? "si" : "no"} aria-pressed={musica.activa} onClick={musica.cambiar}
        aria-label={musica.activa ? "Apagar la música" : "Prender la música"} style={celular ? BOTON_CELULAR : BOTON_BARRA}
      >
        <svg width={celular ? 54 : 20} height={celular ? 54 : 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" />
          {!musica.activa && <path d="M3 3l18 18" stroke="#FF8A80" />}
        </svg>
        {!celular && (musica.activa ? "Música" : "Sin música")}
      </button>
      <button type="button" className="ar-btn" data-salir onClick={pedir} aria-label="Salir del juego y volver a los juegos" style={{ ...(celular ? BOTON_CELULAR : BOTON_BARRA), borderColor: "#FF8A80" }}>
        <svg width={celular ? 50 : 18} height={celular ? 50 : 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        {!celular && "Salir"}
      </button>
    </div>
    {abierta && <ConfirmarSalida grande={celular} titulo={sola ? "Juego en pausa" : undefined} texto="La partida está en pausa. Si sales, se pierde el puntaje de esta partida." alSalir={salir} alSeguir={() => setPregunta(false)} />}
    </>
  );
}
