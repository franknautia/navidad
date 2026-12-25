"use client";
import Link from "next/link";
import { Stage, useStageScale, POPPINS } from "@/components/navidad/Stage";
import { Elf } from "@/components/navidad/Elf";
import { MARCA, paginaCelular } from "@/lib/marca";
import { VISTA } from "@/lib/arcade/config";
import { useCelular } from "@/lib/arcade/useCelular";
import { useTopHoy } from "@/lib/arcade/useRanking";
import { TablaRanking } from "./Ranking";
import { useEffect, useRef } from "react";
import { Pueblo } from "@/components/navidad/Decor2";
import { Obj } from "@/components/navidad/Obj";
import { STAGE_W, STAGE_H } from "@/components/navidad/Stage";
import { useGameLoop, enPasos } from "@/lib/arcade/useGameLoop";
import { nuevoVuelo, stepVuelo, type Vuelo } from "@/lib/arcade/vuelo";
import { nuevoReno, stepReno, type Reno } from "@/lib/arcade/reno";
import { dibujarVuelo } from "@/lib/arcade/draw/vuelo";
import { dibujarReno } from "@/lib/arcade/draw/reno";
import { crearNieve, moverNieve, dibujarNieve, estrellas, luna, montanas, aldea, bosque, usarFuentes, type Copo } from "@/lib/arcade/draw/comun";

const ALTO_VISTA = 236;
const QUIETO = { arriba: false, abajo: false, izq: false, der: false, soltar: false };

/** Vista en vivo de un juego dentro de su tarjeta: el mismo dibujo de la partida, jugando solo. */
function VistaJuego({ juego }: { juego: "vuelo" | "reno" }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const est = useRef<{ v: Vuelo | null; r: Reno | null; nieve: Copo[] } | null>(null);
  useGameLoop((dt, ahora) => {
    const el = cv.current, c = el?.getContext("2d");
    if (!el || !c) return;
    const e = (est.current ??= { v: juego === "vuelo" ? nuevoVuelo(false) : null, r: juego === "reno" ? nuevoReno(false) : null, nieve: crearNieve(70) });
    // qué franja del escenario se ve: en el vuelo, del trineo a los techos; en el reno, el suelo y los saltos
    const k = el.height / (juego === "vuelo" ? 700 : 550);
    c.setTransform(k, 0, 0, k, 0, -(juego === "vuelo" ? 110 : 335) * k);
    enPasos(dt, (h) => {
      if (e.v) stepVuelo(e.v, QUIETO, h);
      if (e.r) stepReno(e.r, { saltar: false, agachar: false }, h);
      moverNieve(e.nieve, h * 60, 1);
    });
    if (e.v) dibujarVuelo(c, e.v, e.nieve, ahora);
    else if (e.r) dibujarReno(c, e.r, e.nieve, ahora);
  });
  // el lienzo guarda la proporción de la tarjeta más ancha; `cover` recorta lo que sobra
  return <canvas ref={cv} width={1264} height={472} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "left bottom" }} />;
}

/** Fondo de la portada: el paisaje de los juegos, que avanza despacio. */
function Paisaje({ scale }: { scale: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const k = useRef(1);
  const nieve = useRef<Copo[] | null>(null);
  useEffect(() => {
    const el = cv.current;
    if (!el || !scale) return;
    k.current = Math.max(0.5, Math.min(2, scale * (window.devicePixelRatio || 1)));
    el.width = Math.round(STAGE_W * k.current); el.height = Math.round(STAGE_H * k.current);
    const cs = getComputedStyle(document.body);
    usarFuentes(cs.getPropertyValue("--font-poppins").trim(), cs.getPropertyValue("--font-source").trim());
  }, [scale]);
  useGameLoop((dt, ahora) => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    const copos = (nieve.current ??= crearNieve(110));
    moverNieve(copos, dt * 60, 0.6);
    const D = ahora * 30;
    c.setTransform(k.current, 0, 0, k.current, 0, 0);
    const sk = c.createLinearGradient(0, 0, 0, 900);
    sk.addColorStop(0, "#081540"); sk.addColorStop(1, "#1D50DB");
    c.fillStyle = sk; c.fillRect(0, 0, 1600, 900);
    estrellas(c, 80, D * 0.02, ahora, 300);
    luna(c, 1420, 120, 54);
    montanas(c, D * 0.08, 800, 300, "#203C8F", 340);
    aldea(c, D * 0.2, 810, ahora, "#081540");
    bosque(c, D * 0.35, 846, 170, 110, 180, "#143F27");
    c.fillStyle = "#EAF1FF"; c.beginPath(); c.moveTo(0, 900);
    for (let x = 0; x <= 1600; x += 40) c.lineTo(x, 836 - Math.sin((x + D * 0.5) / 210) * 14 - Math.sin((x + D * 0.5) / 83) * 5);
    c.lineTo(1600, 900); c.fill();
    dibujarNieve(c, copos);
  });
  return <canvas ref={cv} width={STAGE_W} height={STAGE_H} aria-hidden="true" style={{ position: "absolute", inset: 0, width: STAGE_W, height: STAGE_H }} />;
}

/** Los 3 primeros de hoy. En el celular no aparece mientras nadie haya jugado. */
function Podio({ juego, celular }: { juego: "vuelo" | "reno"; celular?: boolean }) {
  const top = useTopHoy(juego);
  if (celular) return top.length ? <div data-podio={juego} style={{ marginTop: 12 }}><p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 700, color: "#F5D27A" }}>Ranking de hoy</p><TablaRanking top={top} filas={top.length} alto={28} letra={15} /></div> : null;
  return <div data-podio={juego} style={{ padding: 8, borderRadius: 18, background: "#0D2160" }}><TablaRanking top={top} filas={3} alto={26} letra={17} /></div>;
}

const TARJETA: React.CSSProperties = { display: "block", textDecoration: "none", color: "#FFFFFF", borderRadius: 32, overflow: "hidden", background: "#0D2160", boxShadow: "0 18px 44px rgba(0,0,0,0.38)" };

function Pie({ sobre, color, titulo, texto, boton }: { sobre: string; color: string; titulo: string; texto: string; boton: string }) {
  const chico = MARCA.nautia; // tres tarjetas: letra un poco menor
  return (
    <div style={{ padding: chico ? "18px 26px 24px" : "20px 34px 26px" }}>
      <p style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: "0.12em", color }}>{sobre}</p>
      <h2 style={{ margin: "6px 0 0", fontFamily: POPPINS, fontSize: chico ? 31 : 38, lineHeight: 1.15, fontWeight: 800 }}>{titulo}</h2>
      <p style={{ margin: "8px 0 0", fontSize: chico ? 18 : 20, lineHeight: 1.35, minHeight: chico ? 49 : undefined, color: "#DCE6FC" }}>{texto}</p>
      <span style={{ display: "inline-flex", alignItems: "center", marginTop: 16, minHeight: 54, padding: "0 30px", borderRadius: 999, background: boton, fontFamily: POPPINS, fontSize: 22, fontWeight: 800 }}>Jugar</span>
    </div>
  );
}

/** Portada en un celular: los dos juegos de una persona se juegan ahí mismo; el de dos necesita una pantalla grande. */
function MenuCelular() {
  // la vista del vuelo es más ancha que el escenario normal
  useEffect(() => { VISTA.ancho = 1920; return () => { VISTA.ancho = 1600; }; }, []);
  const juegos = [
    { id: "vuelo", href: MARCA.rutas.vuelo, titulo: "Vuelo de Papá Noel", texto: "Arrastra el dedo y suelta regalos en las chimeneas.", borde: "#F5D27A", boton: "#C93A3A" },
    { id: "reno", href: MARCA.rutas.reno, titulo: "Reno saltarín", texto: "Toca para saltar y llega lo más lejos que puedas.", borde: "#9FE0B8", boton: "#2A7048" },
  ] as const;
  return (
    <main data-vista="arcade" data-celular style={{ minHeight: "100dvh", boxSizing: "border-box", padding: "22px 18px 34px", background: "linear-gradient(#081540, #1A3FA8)", color: "#FFFFFF", fontFamily: "var(--font-source), system-ui, sans-serif" }}>
      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MARCA.logo.src} alt={MARCA.logo.alt} style={{ height: 28, display: "block" }} />
        <h1 style={{ margin: "18px 0 0", fontFamily: POPPINS, fontSize: 32, lineHeight: 1.1, fontWeight: 800, textShadow: "0 3px 0 #C93A3A" }}>¿A qué jugamos hoy?</h1>
        <div style={{ display: "grid", gap: 18, marginTop: 20 }}>
          {juegos.map((j) => (
            <Link key={j.id} href={j.href} data-juego={j.id} style={{ ...TARJETA, borderRadius: 24, border: `3px solid ${j.borde}` }}>
              <div style={{ position: "relative", height: 132, background: "#1A3FA8", overflow: "hidden" }}><VistaJuego juego={j.id} /></div>
              <div style={{ padding: "14px 18px 18px" }}>
                <h2 style={{ margin: 0, fontFamily: POPPINS, fontSize: 23, lineHeight: 1.15, fontWeight: 800 }}>{j.titulo}</h2>
                <p style={{ margin: "4px 0 0", fontSize: 16, lineHeight: 1.35, color: "#DCE6FC" }}>{j.texto}</p>
                <Podio juego={j.id} celular />
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: 12, minHeight: 50, borderRadius: 999, background: j.boton, fontFamily: POPPINS, fontSize: 19, fontWeight: 800 }}>Jugar aquí</span>
              </div>
            </Link>
          ))}
          <div data-juego="atrapa" style={{ padding: "16px 18px 18px", borderRadius: 24, border: "3px solid #FF8A80", background: "#0D2160" }}>
            <h2 style={{ margin: 0, fontFamily: POPPINS, fontSize: 23, lineHeight: 1.15, fontWeight: 800 }}>Atrapa la Navidad</h2>
            <p style={{ margin: "4px 0 0", fontSize: 16, lineHeight: 1.35, color: "#DCE6FC" }}>Para 2 jugadores con una laptop o pantalla grande. Ábrela ahí en <b>nautia.space/feliznavidad</b> y escaneen el QR.</p>
            {/* página aparte: se entra igual que al escanear el QR */}
            <a href={paginaCelular("jugar")} data-codigo-atrapa style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: 12, minHeight: 50, borderRadius: 999, border: "2px solid #FF8A80", color: "#FFFFFF", textDecoration: "none", fontFamily: POPPINS, fontSize: 17, fontWeight: 700 }}>Ya tengo un código</a>
          </div>
        </div>
      </div>
    </main>
  );
}

/** Menú de los juegos arcade: «¿A qué jugamos hoy?» con una tarjeta por juego. */
export function ArcadeMenu() {
  const scale = useStageScale();
  const celular = useCelular();
  if (celular) return <MenuCelular />;
  return (
    <Stage scale={scale}>
      <div data-vista="arcade" style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#0D2160", color: "#FFFFFF", fontFamily: "var(--font-source), system-ui, sans-serif" }}>
        <Paisaje scale={scale} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MARCA.logo.src} alt={MARCA.logo.alt} style={{ position: "absolute", left: 60, top: 46, height: 56 * MARCA.logo.escala }} />

        <div style={{ position: "absolute", left: 0, right: 0, top: 96, textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: "0.16em", color: "#F5D27A" }}>{MARCA.nautia ? "FELIZ NAVIDAD DE NAUTIA" : "JUEGOS ARCADE DE NAVIDAD"}</p>
          <h1 style={{ margin: "10px 0 0", fontFamily: POPPINS, fontSize: 68, lineHeight: 1.05, fontWeight: 800, textShadow: "0 5px 0 #C93A3A" }}>¿A qué jugamos hoy?</h1>
          <p style={{ margin: "12px 0 0", fontSize: 24, color: "#DCE6FC" }}>{MARCA.nautia ? "Elige un juego en esta pantalla y usa tu celular como control." : "Un jugador: con el teclado, la pantalla o tu celular como control."}</p>
        </div>

        <div style={{ position: "absolute", left: MARCA.nautia ? 64 : 140, right: MARCA.nautia ? 64 : 140, top: 286, display: "grid", gridTemplateColumns: `repeat(${MARCA.nautia ? 3 : 2}, minmax(0, 1fr))`, gap: MARCA.nautia ? 34 : 56 }}>
          {MARCA.nautia && (
            <Link href={MARCA.rutas.atrapa} className="ar-card" data-juego="atrapa" aria-label="Jugar Atrapa la Navidad" style={{ ...TARJETA, border: "3px solid #FF8A80" }}>
              <div style={{ position: "relative", height: ALTO_VISTA, background: "#081540", overflow: "hidden" }}>
                <div style={{ position: "absolute", left: 0, top: -62, width: 1600, height: 900, transform: "scale(0.36)", transformOrigin: "0 0" }}><Pueblo /></div>
                {([["regalo", 60, 0], ["estrella", 190, 1.1], ["baston", 300, 2.0], ["esfera", 400, 0.5]] as const).map(([k, x, d]) => (
                  <div key={k} className="ar-cae" style={{ position: "absolute", left: x, top: 0, animationDelay: `-${d}s` }}><Obj kind={k} size={46} /></div>
                ))}
                <div style={{ position: "absolute", left: 84, bottom: 16 }}><Elf size={96} move="salto" bpm={110} suit="#C93A3A" hat="#C93A3A" skin="#E9B48F" /></div>
                <div style={{ position: "absolute", right: 84, bottom: 16 }}><Elf size={96} move="robot" bpm={110} suit="#2A7048" hat="#2A7048" skin="#8D5A3B" /></div>
              </div>
              <Pie sobre="2 JUGADORES · CON CELULAR" color="#FF8A80" titulo="Atrapa la Navidad" texto="Escanea, mueve a tu duende y atrapa más regalos que tu rival." boton="#C93A3A" />
            </Link>
          )}
          <Link href={MARCA.rutas.vuelo} className="ar-card" data-juego="vuelo" aria-label="Jugar Vuelo de Papá Noel" style={{ ...TARJETA, border: "3px solid #F5D27A" }}>
            <div style={{ position: "relative", height: ALTO_VISTA, background: "#1A3FA8", overflow: "hidden" }}><VistaJuego juego="vuelo" /></div>
            <Pie sobre="CONTRA RELOJ" color="#F5D27A" titulo="Vuelo de Papá Noel" texto="Vuela sobre los techos, junta dulces y relojes, y suelta regalos en las chimeneas." boton="#C93A3A" />
          </Link>

          <Link href={MARCA.rutas.reno} className="ar-card" data-juego="reno" aria-label="Jugar Reno saltarín" style={{ ...TARJETA, border: "3px solid #9FE0B8" }}>
            <div style={{ position: "relative", height: ALTO_VISTA, background: "#1A3FA8", overflow: "hidden" }}><VistaJuego juego="reno" /></div>
            <Pie sobre="CARRERA SIN FIN" color="#9FE0B8" titulo="Reno saltarín" texto="Salta dos veces, agáchate a tiempo y llega lo más lejos que puedas." boton="#2A7048" />
          </Link>
        </div>

        {MARCA.nautia && (
          <div style={{ position: "absolute", left: 64, right: 64, bottom: 12, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 34, alignItems: "center" }}>
            <p style={{ margin: 0, padding: "14px 20px", borderRadius: 18, background: "#0D2160", fontSize: 18, lineHeight: 1.3, textAlign: "right" }}><b style={{ display: "block", fontFamily: POPPINS, fontSize: 25, fontWeight: 800, color: "#F5D27A" }}>Ranking de hoy</b>Supera a los tres primeros.</p>
            <Podio juego="vuelo" />
            <Podio juego="reno" />
          </div>
        )}
        {!MARCA.nautia && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 28, display: "flex", justifyContent: "center" }}>
          <Link href="/pantalla" className="ar-btn" data-volver-inicio aria-label="Volver al inicio" style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 56, padding: "0 30px", borderRadius: 999, background: "#0D2160", color: "#FFFFFF", border: "3px solid #E2BC6F", textDecoration: "none", fontFamily: POPPINS, fontSize: 22, fontWeight: 700 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            Volver al inicio
          </Link>
        </div>
        )}
      </div>
    </Stage>
  );
}
