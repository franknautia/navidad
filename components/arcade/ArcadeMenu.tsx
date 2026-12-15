"use client";
import Link from "next/link";
import { Stage, useStageScale, POPPINS } from "@/components/navidad/Stage";

const TARJETA: React.CSSProperties = { display: "block", textDecoration: "none", color: "#FFFFFF", borderRadius: 32, overflow: "hidden", background: "#123086" };

function Pie({ sobre, color, titulo, texto, boton }: { sobre: string; color: string; titulo: string; texto: string; boton: string }) {
  return (
    <div style={{ padding: "20px 34px 26px" }}>
      <p style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: "0.12em", color }}>{sobre}</p>
      <h2 style={{ margin: "6px 0 0", fontFamily: POPPINS, fontSize: 38, lineHeight: 1.15, fontWeight: 800 }}>{titulo}</h2>
      <p style={{ margin: "8px 0 0", fontSize: 20, color: "#DCE6FC" }}>{texto}</p>
      <span style={{ display: "inline-flex", alignItems: "center", marginTop: 16, minHeight: 54, padding: "0 30px", borderRadius: 999, background: boton, fontFamily: POPPINS, fontSize: 22, fontWeight: 800 }}>Jugar</span>
    </div>
  );
}

/** Menú de los juegos arcade: «¿A qué jugamos hoy?» con una tarjeta por juego. */
export function ArcadeMenu() {
  const scale = useStageScale();
  return (
    <Stage scale={scale}>
      <div data-vista="arcade" style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#0D2160", color: "#FFFFFF", fontFamily: "var(--font-source), system-ui, sans-serif" }}>
        <svg width="1600" height="900" viewBox="0 0 1600 900" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
          <defs><linearGradient id="ar-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081540" /><stop offset="1" stopColor="#1D50DB" /></linearGradient></defs>
          <rect width="1600" height="900" fill="url(#ar-cielo)" />
          <g fill="#FFFFFF" className="ar-tw"><circle cx="120" cy="140" r="2" /><circle cx="340" cy="90" r="2.5" /><circle cx="610" cy="60" r="2" /><circle cx="980" cy="110" r="2" /><circle cx="1240" cy="70" r="2.5" /><circle cx="1480" cy="200" r="2" /><circle cx="820" cy="40" r="1.8" /><circle cx="1300" cy="180" r="2" /></g>
          <circle cx="1420" cy="120" r="54" fill="#FFF4D6" />
          <path d="M0 780 Q 200 720 400 770 T 800 760 T 1200 770 T 1600 750 V 900 H 0 Z" fill="#EAF1FF" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-usil.png" alt="USIL" style={{ position: "absolute", left: 60, top: 46, height: 56 }} />

        <div style={{ position: "absolute", left: 0, right: 0, top: 96, textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: "0.16em", color: "#F5D27A" }}>JUEGOS ARCADE DE NAVIDAD</p>
          <h1 style={{ margin: "10px 0 0", fontFamily: POPPINS, fontSize: 68, lineHeight: 1.05, fontWeight: 800 }}>¿A qué jugamos hoy?</h1>
          <p style={{ margin: "12px 0 0", fontSize: 24, color: "#DCE6FC" }}>Un jugador: con el teclado, la pantalla o tu celular como control.</p>
        </div>

        <div style={{ position: "absolute", left: 140, right: 140, top: 292, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 56 }}>
          <Link href="/arcade/vuelo" className="ar-card" data-juego="vuelo" aria-label="Jugar Vuelo de Papá Noel" style={{ ...TARJETA, border: "3px solid #F5D27A" }}>
            <div style={{ position: "relative", height: 200, background: "#1A3FA8", overflow: "hidden" }}>
              <svg width="100%" height="200" viewBox="0 0 640 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
                <rect x="20" y="170" width="130" height="90" fill="#C93A3A" /><path d="M8 172 L85 120 L162 172 Z" fill="#7E1F1F" /><rect x="110" y="122" width="22" height="40" fill="#5B3A2E" />
                <rect x="200" y="150" width="160" height="110" fill="#2A7048" /><path d="M186 152 L280 92 L374 152 Z" fill="#174A2D" /><rect x="300" y="96" width="22" height="44" fill="#5B3A2E" /><circle className="nv-pulse" cx="311" cy="78" r="14" fill="none" stroke="#F5D27A" strokeWidth="4" />
                <rect x="420" y="176" width="190" height="90" fill="#E2BC6F" /><path d="M404 178 L515 124 L626 178 Z" fill="#9C6B2E" />
                <rect x="44" y="196" width="26" height="26" fill="#F5D27A" /><rect x="236" y="180" width="28" height="28" fill="#F5D27A" /><rect x="458" y="200" width="28" height="28" fill="#F5D27A" />
                <g className="ar-fly">
                  <circle cx="470" cy="76" r="14" fill="#FFFFFF" /><path d="M456 76 l-12 -9 v18 Z M484 76 l12 -9 v18 Z" fill="#F06FA8" />
                  <g transform="translate(130 96)">
                    <path d="M0 10 Q -6 40 24 42 L120 42 Q 138 38 132 18 Q 124 28 110 26 L20 26 Q 14 12 0 10 Z" fill="#B32F2F" />
                    <path d="M-6 52 L140 52 Q 156 50 152 36" fill="none" stroke="#E2BC6F" strokeWidth="5" strokeLinecap="round" />
                    <ellipse cx="62" cy="6" rx="22" ry="24" fill="#C93A3A" /><circle cx="70" cy="-24" r="13" fill="#F1C9A5" /><path d="M58 -24 Q 70 6 84 -22 Z" fill="#FFFFFF" /><path d="M56 -32 Q 66 -60 40 -50 L82 -32 Z" fill="#C93A3A" /><circle cx="40" cy="-50" r="6" fill="#FFFFFF" />
                    <path d="M98 10 Q 150 20 190 18" fill="none" stroke="#E2BC6F" strokeWidth="2.5" />
                    <ellipse cx="200" cy="18" rx="30" ry="14" fill="#A0673E" /><path d="M218 10 L232 -14 L242 -8 L228 20 Z" fill="#A0673E" /><ellipse cx="244" cy="-14" rx="13" ry="9" fill="#A0673E" /><circle cx="256" cy="-10" r="5" fill="#FF3B3B" />
                    <path d="M238 -22 L232 -40 M244 -22 L250 -42" stroke="#E2BC6F" strokeWidth="4" strokeLinecap="round" />
                  </g>
                </g>
              </svg>
            </div>
            <Pie sobre="CONTRA RELOJ" color="#F5D27A" titulo="Vuelo de Papá Noel" texto="Vuela sobre los techos, junta dulces y relojes, y suelta regalos en las chimeneas." boton="#C93A3A" />
          </Link>

          <Link href="/arcade/reno" className="ar-card" data-juego="reno" aria-label="Jugar Reno saltarín" style={{ ...TARJETA, border: "3px solid #9FE0B8" }}>
            <div style={{ position: "relative", height: 200, background: "#1A3FA8", overflow: "hidden" }}>
              <svg width="100%" height="200" viewBox="0 0 640 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
                <path d="M0 160 L90 90 L170 150 L260 70 L360 150 L450 96 L560 150 L640 110 V 250 H 0 Z" fill="#2B4FB0" />
                <rect x="0" y="210" width="640" height="40" fill="#EAF1FF" />
                <g transform="translate(470 210)"><circle cx="0" cy="-26" r="26" fill="#FFFFFF" /><circle cx="0" cy="-66" r="19" fill="#FFFFFF" /><rect x="-14" y="-104" width="28" height="22" fill="#0D2160" /><rect x="-20" y="-86" width="40" height="6" fill="#0D2160" /><path d="M0 -64 L-16 -60 L0 -58 Z" fill="#E07B39" /></g>
                <g transform="translate(590 0)"><line x1="0" y1="0" x2="0" y2="80" stroke="#E2BC6F" strokeWidth="3" /><circle cx="0" cy="104" r="24" fill="#C93A3A" /></g>
                <g transform="translate(320 70) rotate(12)" fill="none" strokeWidth="10" strokeLinecap="round"><path d="M0 30 V 0 a10 10 0 0 0 -20 0" stroke="#FFFFFF" /><path d="M0 30 V 0 a10 10 0 0 0 -20 0" stroke="#E23B3B" strokeDasharray="7 8" /></g>
                <g className="ar-jump">
                  <g transform="translate(170 210)">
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
            <Pie sobre="CARRERA SIN FIN" color="#9FE0B8" titulo="Reno saltarín" texto="Salta dos veces, agáchate a tiempo y llega lo más lejos que puedas." boton="#2A7048" />
          </Link>
        </div>

        <div style={{ position: "absolute", left: 0, right: 0, bottom: 28, display: "flex", justifyContent: "center" }}>
          <Link href="/pantalla" className="ar-btn" data-volver-inicio aria-label="Volver al inicio" style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 56, padding: "0 30px", borderRadius: 999, background: "#0D2160", color: "#FFFFFF", border: "3px solid #E2BC6F", textDecoration: "none", fontFamily: POPPINS, fontSize: 22, fontWeight: 700 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            Volver al inicio
          </Link>
        </div>
      </div>
    </Stage>
  );
}
