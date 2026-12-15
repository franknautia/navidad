"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useRoom } from "@/lib/useRoom";
import { Stage, useStageScale } from "@/components/navidad/Stage";
import { Inicio } from "@/components/pantalla/Inicio";
import { Collage } from "@/components/pantalla/Collage";
import { Juego } from "@/components/pantalla/Juego";
import { Musica } from "@/components/pantalla/Musica";

type Vista = "inicio" | "collage" | "juego" | "musica";

/**
 * Pantalla grande: una sola página con el inicio (4 opciones), el collage de la decoración y el juego.
 * La tarjeta del video lleva al panel del anfitrión (/admin); el video se ve en /pantalla/video.
 */
export default function Pantalla() {
  const scale = useStageScale();
  const router = useRouter();
  const [vista, setVista] = useState<Vista>("inicio");
  const [fondo, setFondo] = useState(false); // el collage entró solo, como fondo

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("ver");
    if (v === "collage" || v === "juego" || v === "musica") setVista(v);
  }, []);

  const ir = useCallback((v: Vista, comoFondo = false) => { setFondo(comoFondo); setVista(v); }, []);
  const alInicio = useCallback(() => ir("inicio"), [ir]);
  const sinUso = useCallback(() => ir("collage", true), [ir]);
  const alVideo = useCallback(() => {
    (window as Window & { __nvDesdeInicio?: boolean }).__nvDesdeInicio = true; // el video no vuelve a pedir «Activar»
    router.push("/pantalla/video");
  }, [router]);
  // La tarjeta del video abre el panel del anfitrión: ahí se ve quién se conectó, se elige el video y se lanza.
  const alPanel = useCallback(() => {
    (window as Window & { __nvDesdeInicio?: boolean }).__nvDesdeInicio = true;
    try { sessionStorage.setItem("nv-desde-inicio", "1"); } catch {} // sobrevive al ingreso con clave
    router.push("/admin");
  }, [router]);
  useEffect(() => { router.prefetch("/pantalla/video"); router.prefetch("/admin"); router.prefetch("/arcade"); }, [router]);

  // Si el anfitrión lanza el video de los duendes mientras se ve el inicio o el collage, la pantalla va sola al video.
  const { state, error } = useRoom(null);
  const room = state?.room ?? null;
  const lanzado = room?.status === "playing" ? `${room.id}:${room.play_started_at}` : "";
  const antes = useRef<string | null>(null);
  useEffect(() => {
    if (!state || error) return; // un fallo de lectura no cuenta como «se lanzó»
    if (antes.current !== null && lanzado && lanzado !== antes.current && vista !== "juego") alVideo();
    antes.current = lanzado;
  }, [state, error, lanzado, vista, alVideo]);

  return (
    <div>
      <Stage scale={scale}>
        {vista === "inicio" && <Inicio onCollage={() => ir("collage")} onVideo={alPanel} onJuego={() => ir("juego")} onArcade={() => router.push("/arcade")} onMusica={() => ir("musica")} onSinUso={sinUso} />}
        {vista === "collage" && <Collage onSalir={alInicio} fondo={fondo} />}
        {vista === "musica" && <Musica onSalir={alInicio} />}
        {vista === "juego" && <Juego scale={scale} onSalir={alInicio} />}
      </Stage>
    </div>
  );
}
