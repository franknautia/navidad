"use client";
import { useEffect } from "react";
import { Snow } from "@/components/Decor";
import { PineGarland, Tree } from "@/components/navidad/Decor2";
import { Elf } from "@/components/navidad/Elf";
import { POPPINS, STAGE_W } from "@/components/navidad/Stage";
import { JUEGO } from "@/lib/juego/config";

const TARJETA: React.CSSProperties = { display: "flex", flexDirection: "column", borderRadius: 28, background: "#FFFFFF", color: "#0D2160", overflow: "hidden", border: "4px solid #E2BC6F", textAlign: "left", padding: 0, font: "inherit" };

function Texto({ arriba, titulo, abajo }: { arriba: string; titulo: string; abajo: string }) {
  return (
    <div style={{ padding: "18px 22px 22px" }}>
      <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 13, fontWeight: 700, letterSpacing: "0.08em", color: "#C93A3A" }}>{arriba}</p>
      <p style={{ margin: "5px 0 0", fontFamily: POPPINS, fontSize: 26, lineHeight: 1.12, fontWeight: 800 }}>{titulo}</p>
      <p style={{ margin: "8px 0 0", fontSize: 17, lineHeight: 1.35, color: "#363C4E" }}>{abajo}</p>
    </div>
  );
}

/** Carátula: «¿Qué quieres vivir hoy?» con las 4 opciones. Sin uso, pasa sola al collage. */
export function Inicio({ onCollage, onVideo, onJuego, onArcade, onMusica, onSinUso }: { onCollage: () => void; onVideo: () => void; onJuego: () => void; onArcade: () => void; onMusica: () => void; onSinUso: () => void }) {
  useEffect(() => {
    let t = setTimeout(onSinUso, JUEGO.inicioSinUso * 1000);
    const toca = () => { clearTimeout(t); t = setTimeout(onSinUso, JUEGO.inicioSinUso * 1000); };
    const evs = ["pointerdown", "pointermove", "keydown"] as const;
    evs.forEach((e) => window.addEventListener(e, toca));
    return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, toca)); };
  }, [onSinUso]);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#0D2160", color: "#FFFFFF" }} data-vista="inicio">
      <Snow count={70} />
      <div style={{ position: "absolute", top: 96, right: 120, width: 70, height: 70, borderRadius: "50%", background: "#F7EBD3", boxShadow: "0 0 70px 20px rgba(247,235,211,0.18)" }} />
      <svg width="1600" height="160" viewBox="0 0 1600 160" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", left: 0, bottom: 0 }}>
        <path d="M0 60 Q300 10 640 50 Q960 90 1260 40 Q1460 12 1600 46 L1600 160 L0 160 Z" fill="#B3C8F8" />
        <path d="M0 96 Q320 54 660 86 Q980 118 1280 80 Q1470 58 1600 84 L1600 160 L0 160 Z" fill="#FFFFFF" />
      </svg>
      <div style={{ position: "absolute", left: 0, top: 0 }}><PineGarland width={STAGE_W} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 70, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-30-usil-white.png" alt="USIL 30 años" style={{ height: 96, width: "auto" }} />
        <p data-gerencia style={{ margin: "-4px 0 0", fontFamily: POPPINS, fontSize: 22, fontWeight: 600, color: "#FFFFFF" }}>Gerencia de Educación Virtual y Tecnología Educativa</p>
        <p style={{ margin: "4px 0 0", fontFamily: POPPINS, fontSize: 18, fontWeight: 600, letterSpacing: "0.14em", color: "#F5D27A" }}>NAVIDAD USIL 2026</p>
        <h1 style={{ margin: "4px 0 0", fontFamily: POPPINS, fontSize: 64, lineHeight: 1.05, fontWeight: 800, textShadow: "0 4px 0 #C93A3A" }}>¿Qué quieres vivir hoy?</h1>
      </div>
      <div style={{ position: "absolute", left: 48, right: 48, top: 318, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 24 }}>
        <button className="nv-opt" style={TARJETA} onClick={onCollage} data-opcion="collage">
          <div style={{ position: "relative", height: 240, background: "#123086", overflow: "hidden" }}>
            <div style={{ position: "absolute", left: "50%", bottom: -6, marginLeft: -75 }}><Tree size={150} /></div>
            <div style={{ position: "absolute", left: 28, top: 34, width: 92, height: 72, borderRadius: 6, background: "#F7F8FA", transform: "rotate(-8deg)", boxShadow: "0 6px 16px rgba(0,0,0,.3)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POPPINS, fontSize: 13, fontWeight: 700, color: "#4D5468" }}>ANTES</div>
            <div style={{ position: "absolute", right: 26, top: 44, width: 92, height: 72, borderRadius: 6, background: "#F5D27A", transform: "rotate(7deg)", boxShadow: "0 6px 16px rgba(0,0,0,.3)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POPPINS, fontSize: 13, fontWeight: 700, color: "#0D2160" }}>DESPUÉS</div>
            <div className="nv-glow" style={{ position: "absolute", left: "50%", top: 50, width: 8, height: 8, marginLeft: 80, borderRadius: "50%", background: "#F5D27A" }} />
          </div>
          <Texto arriba="DETRÁS DE CÁMARAS" titulo="Así nació nuestra decoración" abajo="Conoce al equipo, las ideas y el antes y después de cada rincón." />
        </button>

        <button className="nv-opt" style={TARJETA} onClick={onVideo} data-opcion="video">
          <div style={{ position: "relative", height: 240, background: "#3A0F2E", overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 34, background: "#6B3420" }} />
            <div className="nv-glow" style={{ position: "absolute", left: "50%", top: 18, width: 54, height: 54, marginLeft: -27, borderRadius: "50%", background: "#C8CDD8", boxShadow: "0 0 30px 6px rgba(245,210,122,.4)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 14, display: "flex", justifyContent: "center", alignItems: "flex-end" }}>
              <Elf size={96} move="zapateo" bpm={100} suit="#2A7048" skin="#F2C7A5" />
              <Elf size={120} move="brazos" bpm={100} />
              <Elf size={96} move="balanceo" bpm={100} suit="#C93A3A" hat="#2A7048" skin="#C98E66" />
            </div>
          </div>
          <Texto arriba="CON TU CELULAR" titulo="Creemos el video navideño" abajo="Pon tu cara en un duende y baila con tus amigos en esta pantalla." />
        </button>

        <button className="nv-opt" style={TARJETA} onClick={onJuego} data-opcion="juego">
          <div style={{ position: "relative", height: 240, background: "#081540", overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 40, background: "#FFFFFF", borderRadius: "50% 50% 0 0" }} />
            <div style={{ position: "absolute", left: 40, bottom: 22 }}><Elf size={100} move="salto" bpm={110} suit="#C93A3A" hat="#C93A3A" skin="#E9B48F" /></div>
            <div style={{ position: "absolute", right: 40, bottom: 22 }}><Elf size={100} move="robot" bpm={110} suit="#2A7048" hat="#2A7048" skin="#8D5A3B" /></div>
            <div className="nv-glow" style={{ position: "absolute", left: 160, top: 92, width: 18, height: 18, borderRadius: "50%", background: "#FFFFFF" }} />
            <div style={{ position: "absolute", left: 186, top: 72, width: 12, height: 12, borderRadius: "50%", background: "#FFFFFF", opacity: 0.7 }} />
            <div style={{ position: "absolute", left: "50%", top: 24, marginLeft: -46, display: "flex", gap: 10 }}>
              <div style={{ width: 40, height: 64, borderRadius: 8, background: "#C93A3A", border: "3px solid #FFFFFF" }} />
              <div style={{ width: 40, height: 64, borderRadius: 8, background: "#2A7048", border: "3px solid #FFFFFF" }} />
            </div>
          </div>
          <Texto arriba="2 JUGADORES · CON TU CELULAR" titulo="Juego navideño" abajo="Escanea, mueve a tu duende y atrapa más regalos que tu rival." />
        </button>

        <button className="nv-opt" style={TARJETA} onClick={onArcade} data-opcion="arcade">
          <div style={{ position: "relative", height: 240, background: "#1A3FA8", overflow: "hidden" }}>
            <svg width="100%" height="240" viewBox="0 0 360 226" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
              <circle cx="304" cy="44" r="22" fill="#FFF4D6" />
              <path d="M0 150 L60 96 L120 140 L190 84 L260 142 L320 104 L360 130 V226 H0 Z" fill="#2B4FB0" />
              <rect x="0" y="186" width="360" height="40" fill="#EAF1FF" />
              <g transform="translate(276 186)"><circle cx="0" cy="-22" r="22" fill="#FFFFFF" /><circle cx="0" cy="-56" r="16" fill="#FFFFFF" /><rect x="-12" y="-88" width="24" height="18" fill="#0D2160" /><rect x="-17" y="-73" width="34" height="5" fill="#0D2160" /><path d="M0 -54 L-14 -51 L0 -49 Z" fill="#E07B39" /></g>
              <g transform="translate(196 70) rotate(12)" fill="none" strokeWidth="9" strokeLinecap="round"><path d="M0 28 V0 a9 9 0 0 0 -18 0" stroke="#FFFFFF" /><path d="M0 28 V0 a9 9 0 0 0 -18 0" stroke="#E23B3B" strokeDasharray="6 7" /></g>
              <g className="ar-jump">
                <g transform="translate(96 186) scale(.82)">
                  <path d="M-34 -48 L-44 -10 M-20 -48 L-14 -6 M24 -48 L18 -6 M38 -48 L52 -12" stroke="#6E4428" strokeWidth="8" strokeLinecap="round" />
                  <ellipse cx="0" cy="-62" rx="54" ry="26" fill="#A0673E" /><circle cx="-54" cy="-72" r="9" fill="#FFFFFF" />
                  <rect x="28" y="-86" width="14" height="36" fill="#1D50DB" />
                  <path d="M32 -76 L50 -114 L66 -108 L52 -62 Z" fill="#A0673E" /><ellipse cx="70" cy="-116" rx="22" ry="15" fill="#A0673E" />
                  <path d="M62 -128 L52 -156 L40 -162 M70 -128 L78 -158 L90 -164" stroke="#E2BC6F" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <circle cx="92" cy="-110" r="8" fill="#FF3B3B" /><circle cx="74" cy="-122" r="3.5" fill="#081540" />
                </g>
              </g>
            </svg>
          </div>
          <Texto arriba="1 JUGADOR · FLECHAS O PANTALLA" titulo="Juegos arcade" abajo="Vuela con Papá Noel o corre con el reno saltarín." />
        </button>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 794, display: "flex", justifyContent: "center" }}>
        <button
          className="nv-opt"
          onClick={onMusica}
          data-opcion="musica"
          style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 58, padding: "0 36px", borderRadius: 999, background: "#C93A3A", color: "#FFFFFF", border: "4px solid #E2BC6F", fontFamily: POPPINS, fontSize: 24, fontWeight: 800, cursor: "pointer", boxShadow: "0 8px 20px rgba(0,0,0,.35)" }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
          Música para el Baile
        </button>
      </div>
      <p style={{ position: "absolute", left: 0, right: 0, bottom: 22, margin: 0, textAlign: "center", fontFamily: POPPINS, fontSize: 18, fontWeight: 600, color: "#0D2160" }}>Toca una opción para empezar</p>
    </div>
  );
}
