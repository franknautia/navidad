"use client";
import { useEffect, useRef, useState } from "react";
import { Snow } from "@/components/Decor";
import { PineGarland } from "@/components/navidad/Decor2";
import { POPPINS, STAGE_W } from "@/components/navidad/Stage";

interface Pieza { archivo: string; tipo: "foto" | "video"; titulo: string; etapa: string }

const COLORES = ["#123086", "#2A7048", "#8F2A2A", "#8F6E42", "#2A5CE0", "#1E5A38", "#A82E2E", "#4D5468"];
const LUGARES = [[40, 190], [300, 150], [560, 120], [880, 140], [1160, 170], [1400, 220], [60, 470], [330, 420], [1180, 450], [1420, 520], [120, 700], [420, 680], [720, 690], [1000, 680], [1290, 700], [620, 330], [900, 400], [1440, 60]];
const EJEMPLO: Pieza[] = [{ archivo: "", tipo: "foto", titulo: "Así nació nuestra decoración", etapa: "Muy pronto" }];
const ruta = (p: Pieza) => `/decoracion/${encodeURIComponent(p.archivo)}`;

function Icono({ tipo, grande = false }: { tipo: Pieza["tipo"]; grande?: boolean }) {
  const s = grande ? 110 : 48, i = grande ? 52 : 24;
  return (
    <div style={{ width: s, height: s, borderRadius: "50%", background: "rgba(255,255,255,0.9)", display: "flex", alignItems: "center", justifyContent: "center", color: "#0D2160" }}>
      {tipo === "video"
        ? <svg width={i} height={i} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
        : <svg width={i} height={i} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m4 18 5-5 4 4 3-3 4 4" /></svg>}
    </div>
  );
}

/** «Así nació nuestra decoración»: polaroids que flotan y, cada 5 s, una pieza destacada al centro. */
export function Collage({ onSalir, fondo = false }: { onSalir: () => void; fondo?: boolean }) {
  const [piezas, setPiezas] = useState<Pieza[]>([]);
  const [musica, setMusica] = useState(""); // archivo de audio de esta carpeta, o id de un video de YouTube que solo se escucha
  const [i, setI] = useState(0);
  const [dur, setDur] = useState(5);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let vivo = true;
    fetch("/decoracion/decoracion.json", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const l = (Array.isArray(j?.piezas) ? j.piezas : []).filter((p: Pieza) => p && typeof p.titulo === "string")
          .map((p: Pieza) => ({ archivo: String(p.archivo ?? ""), tipo: p.tipo === "video" ? "video" : "foto", titulo: p.titulo, etapa: String(p.etapa ?? "") }) as Pieza);
        if (vivo) setPiezas(l.length ? l : EJEMPLO);
        if (vivo && typeof j?.musica === "string" && /^[\w.-]{4,60}$/.test(j.musica)) setMusica(j.musica);
      })
      .catch(() => vivo && setPiezas(EJEMPLO));
    return () => { vivo = false; };
  }, []);

  // Música desde un archivo: empieza sola; si el navegador aún no deja sonar (nadie tocó la pantalla), arranca con el primer toque.
  const audio = useRef<HTMLAudioElement | null>(null);
  const esArchivo = /\.(m4a|mp3|ogg|weba)$/i.test(musica);
  useEffect(() => {
    const a = audio.current;
    if (!a || !esArchivo) return;
    a.volume = 0.8;
    const toca = () => { a.play().catch(() => {}); };
    a.play().catch(() => window.addEventListener("pointerdown", toca, { once: true }));
    return () => { window.removeEventListener("pointerdown", toca); a.pause(); };
  }, [musica, esArchivo]);

  const n = piezas.length;
  const actual = n ? piezas[i % n] : null;
  // Fotos: 5 s. Videos destacados: hasta 8 s (o lo que dure el video, si es más corto).
  const programa = (s: number) => {
    if (reloj.current) clearTimeout(reloj.current);
    setDur(s);
    reloj.current = setTimeout(() => setI((x) => x + 1), s * 1000);
  };
  useEffect(() => {
    if (!actual) return;
    programa(actual.tipo === "video" && actual.archivo ? 8 : 5);
    return () => { if (reloj.current) clearTimeout(reloj.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, n]);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#0D2160", color: "#FFFFFF" }} data-vista="collage" onClick={fondo ? onSalir : undefined}>
      {/* Música de fondo: suena pero no se ve. */}
      {musica && esArchivo && <audio ref={audio} data-musica={musica} src={`/decoracion/${encodeURIComponent(musica)}`} loop preload="auto" />}
      {musica && !esArchivo && (
        <iframe
          title="Música de fondo" data-musica={musica} tabIndex={-1} aria-hidden="true" allow="autoplay; encrypted-media"
          src={`https://www.youtube-nocookie.com/embed/${musica}?autoplay=1&loop=1&playlist=${musica}&controls=0&playsinline=1&rel=0`}
          style={{ position: "absolute", left: 0, top: 0, width: 200, height: 200, opacity: 0, pointerEvents: "none", border: 0 }}
        />
      )}
      {n > 0 && LUGARES.map((s, k) => {
        const p = piezas[k % n];
        const w = 150 + ((k * 37) % 4) * 22, h = Math.round(w * (k % 3 === 0 ? 1.25 : 0.75));
        const d = 9 + (k % 4) * 1.5, rot = ((k * 13) % 15) - 7;
        return (
          <div key={k} className="nv-tile" style={{ left: s[0], top: s[1], ["--r" as string]: `${rot}deg`, animationDuration: `${d}s`, animationDelay: `-${((k * 2.3) % d).toFixed(1)}s` }}>
            <div style={{ padding: "10px 10px 34px", background: "#FFFFFF", boxShadow: "0 12px 28px rgba(0,0,0,.45)" }}>
              <div style={{ position: "relative", width: w, height: h, background: COLORES[k % COLORES.length], display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                {!p.archivo ? <Icono tipo={p.tipo} />
                  : p.tipo === "video" ? <video src={ruta(p)} muted loop autoPlay playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img src={ruta(p)} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
              </div>
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", inset: 0, background: "rgba(8,21,64,0.35)", pointerEvents: "none" }} />
      <Snow count={45} />
      {actual && (
        <div key={i} style={{ position: "absolute", left: "50%", top: 150, marginLeft: -390 }}>
          <div className="nv-feat" style={{ width: 780, padding: "16px 16px 20px", background: "#FFFFFF", boxShadow: "0 30px 70px rgba(0,0,0,.6)", ["--dur" as string]: `${dur}s` }}>
            <div style={{ position: "relative", height: 470, background: actual.archivo ? "#0D2160" : COLORES[(i % n) % COLORES.length], display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, overflow: "hidden" }}>
              {!actual.archivo ? <Icono tipo={actual.tipo} grande />
                : actual.tipo === "video"
                  ? <video src={ruta(actual)} muted autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      onLoadedMetadata={(e) => { const t = e.currentTarget.duration; if (isFinite(t) && t < 8) programa(Math.max(3, t)); }} />
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img src={ruta(actual)} alt={actual.titulo} style={{ width: "100%", height: "100%", objectFit: "contain" }} />}
              {actual.tipo === "video" && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 8, background: "rgba(0,0,0,.35)" }}><div className="nv-play" style={{ height: 8, background: "#F5D27A", ["--dur" as string]: `${dur}s` }} /></div>}
            </div>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, marginTop: 14, color: "#0D2160" }}>
              <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 28, fontWeight: 800 }}>{actual.titulo}</p>
              <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#C93A3A", whiteSpace: "nowrap" }}>{actual.etapa}</p>
            </div>
          </div>
        </div>
      )}
      <div style={{ position: "absolute", left: 0, top: 0 }}><PineGarland width={STAGE_W} /></div>
      <div style={{ position: "absolute", left: 36, top: 78, padding: "14px 22px", borderRadius: 18, background: "rgba(8,21,64,0.85)" }}>
        <p style={{ margin: 0, fontFamily: POPPINS, fontSize: 14, fontWeight: 700, letterSpacing: "0.12em", color: "#F5D27A" }}>DETRÁS DE CÁMARAS</p>
        <p style={{ margin: "2px 0 0", fontFamily: POPPINS, fontSize: 30, fontWeight: 800 }}>Así nació nuestra decoración</p>
      </div>
      <button onClick={(e) => { e.stopPropagation(); onSalir(); }} style={{ position: "absolute", right: 36, top: 86, display: "flex", alignItems: "center", minHeight: 48, padding: "0 22px", borderRadius: 999, background: "rgba(8,21,64,0.85)", color: "#F5D27A", fontSize: 18, fontWeight: 700, border: 0, cursor: "pointer" }}>‹ Volver al inicio</button>
    </div>
  );
}
