"use client";
import { publicOrigin } from "@/lib/site";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRoom } from "@/lib/useRoom";
import { Qr } from "@/components/Qr";
import { ElfAvatar, Garland, Snow, UsilLogo } from "@/components/Decor";
import { bakeFilter, drawSoftFace, loadFaceBitmap, type FaceSource } from "@/lib/face-draw";
import { prepareFace } from "@/lib/face-fill";
import { fitFace, type ManualFit } from "@/lib/face-fit";
import { AudioLevel } from "@/lib/audio-level";
import type { Participant, Positions } from "@/lib/types";
import { cargarProvisionales } from "@/lib/provisional";

const STAGE_W = 1920, STAGE_H = 1080;

/** Escala un escenario fijo de 1920×1080 a la ventana. */
function useStageScale() {
  const [s, setS] = useState(1);
  useEffect(() => {
    const f = () => setS(Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H));
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return s;
}

export default function Pantalla() {
  const { state } = useRoom(null);
  const scale = useStageScale();
  const room = state?.room ?? null;
  const participants = state?.participants ?? [];
  const ready = participants.filter((p) => p.status === "ready");

  const [activated, setActivated] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [positions, setPositions] = useState<Positions | null>(null);
  const [loadPct, setLoadPct] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [desdePanel, setDesdePanel] = useState(false); // se llegó desde el panel del anfitrión en esta misma pantalla
  useEffect(() => setDesdePanel(!!(window as Window & { __nvDesdePanel?: boolean }).__nvDesdePanel), []);
  const [origin, setOrigin] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<HTMLCanvasElement | null>(null); // capa para difuminar el borde de cada cara
  const audioRef = useRef<AudioLevel | null>(null);
  const facesRef = useRef(new Map<string, FaceSource>()); // face_path -> imagen decodificada
  const fixesRef = useRef<Promise<Record<string, ManualFit>> | null>(null); // reencuadres a mano (demo)
  const nachitoRef = useRef<FaceSource | null>(null);
  const provRef = useRef<FaceSource[]>([]); // caras provisionales para los puestos libres
  const [prov, setProv] = useState(0);
  const partsRef = useRef<Participant[]>([]);
  const lastPlayKey = useRef<string | null>(null);
  partsRef.current = ready;

  useEffect(() => setOrigin(publicOrigin()), []);

  // Precarga: video completo como blob (no depende del internet durante el baile), posiciones y Nachito.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const pos = (await (await fetch("/demo/positions.json")).json()) as Positions;
      if (cancelled) return;
      setPositions(pos);
      nachitoRef.current = await loadFaceBitmap("/nachito_cara.png");
      // versión para pantalla: el blanco de las caras ya viene como sombra (tools/bake_video.py)
      const res = await fetch("/demo/arbol_pantalla.mp4");
      const total = Number(res.headers.get("content-length")) || 0;
      const reader = res.body!.getReader();
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value as Uint8Array<ArrayBuffer>);
        got += value.length;
        if (total) setLoadPct(Math.round((got / total) * 100));
      }
      if (cancelled) return;
      setLoadPct(100);
      setVideoUrl(URL.createObjectURL(new Blob(chunks, { type: "video/mp4" })));
    })().catch((e) => console.error("precarga", e));
    return () => {
      cancelled = true;
    };
  }, []);

  // Caras provisionales: se preparan una vez, al abrir la pantalla.
  useEffect(() => {
    let vivo = true;
    cargarProvisionales().then((l) => { if (vivo) { provRef.current = l; setProv(l.length); } }).catch(() => {});
    return () => { vivo = false; };
  }, []);

  // Precarga de caras: cada vez que alguien entra, se descarga y decodifica su cara.
  const [facesReady, setFacesReady] = useState(0);
  const pendingRef = useRef(new Set<string>());
  const failRef = useRef(new Map<string, number>()); // intentos fallidos por cara (máx. 2; luego baila Nachito en su lugar)
  useEffect(() => {
    if (playing) return; // durante el baile no se prepara nada: el trabajo pesado frenaría el video
    let changed = false;
    Promise.all(
      ready.map(async (p) => {
        if (!p.face_path || !p.face_url || facesRef.current.has(p.face_path) || pendingRef.current.has(p.face_path)) return;
        if ((failRef.current.get(p.face_path) ?? 0) >= 2) return;
        pendingRef.current.add(p.face_path); // una sola preparación por cara aunque el estado se actualice mientras tanto
        try {
          const fixes = await (fixesRef.current ??= fetch("/demo/face-fixes.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})) as Promise<Record<string, ManualFit>>);
          // encuadre → color y relleno de costados (el fondo de la foto pasa a sombra) → filtro
          const img = await prepareFace(await fitFace(await loadFaceBitmap(p.face_url), fixes[p.face_path.split("/").pop()!]));
          const lista = bakeFilter(img);
          // como mapa de bits queda lista en la tarjeta de video y se dibuja más rápido en cada cuadro
          facesRef.current.set(p.face_path, await createImageBitmap(lista as HTMLCanvasElement).catch(() => lista));
          changed = true;
        } catch (e) {
          console.warn("cara", e);
          failRef.current.set(p.face_path, (failRef.current.get(p.face_path) ?? 0) + 1);
          changed = true;
        } finally {
          pendingRef.current.delete(p.face_path);
        }
      }),
    ).then(() => changed && setFacesReady((n) => n + 1));
  }, [ready, playing]);

  // Caras que todavía se están preparando: el baile no arranca hasta que estén todas (o pasen 25 s).
  const conCara = ready.filter((p) => p.face_path && p.face_url);
  const pend = conCara.filter((p) => !facesRef.current.has(p.face_path!) && (failRef.current.get(p.face_path!) ?? 0) < 2).length;
  const playKey = room?.status === "playing" ? `${room.id}:${room.play_started_at}` : null;
  const [forzar, setForzar] = useState<string | null>(null);
  const hayPend = pend > 0;
  useEffect(() => {
    if (!playKey || !hayPend) return;
    const t = setTimeout(() => setForzar(playKey), 25000);
    return () => clearTimeout(t);
  }, [playKey, hayPend]);

  const draw = useCallback(
    (mediaTime: number) => {
      const cv = canvasRef.current, pos = positions;
      if (!cv || !pos) return;
      const ctx = cv.getContext("2d")!;
      // El cuadro del video y las caras se pintan juntos en el mismo lienzo: así la cara nunca
      // llega tarde al espacio blanco (antes iban en capas separadas y la cara "perseguía" al dibujo).
      const v = videoRef.current;
      if (v && v.readyState >= 2) ctx.drawImage(v, 0, 0, cv.width, cv.height);
      else ctx.clearRect(0, 0, cv.width, cv.height);
      const fi = Math.min(pos.frameCount - 1, Math.max(0, Math.round(mediaTime * pos.fps)));
      const entries = pos.frames[fi] ?? [];
      const sx = cv.width / pos.width, sy = cv.height / pos.height;
      // primero los duendes de atrás, al final los de adelante (uno no tapa al otro)
      const layer = (layerRef.current ??= document.createElement("canvas"));
      const ordered = entries.filter((e) => !e.hidden).sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
      for (const e of ordered) {
        const p = partsRef.current.find((x) => x.slot === e.slot);
        // puesto libre: cara provisional si hay; si no, Nachito
        const libre = !p && provRef.current.length ? provRef.current[e.slot % provRef.current.length] : null;
        const img = libre || (p?.face_path && facesRef.current.get(p.face_path)) || nachitoRef.current;
        if (!img) continue;
        // la cara sigue el gorro solo cuando el duende inclina la cabeza de verdad (> 10°);
        // los vaivenes chicos se ignoran y el giro entra de a poco, sin quiebre
        const rot = softDeadband(e.hat ?? 0, 10, 6);
        const cx = e.x * sx, cy = e.y * sy;
        // borde difuminado: el recorte se agranda un poco para que la transición quede sobre el
        // borde del gorro/cabeza y no deje ver el blanco del video
        const fw = e.w * sx;
        const feather = Math.min(8, Math.max(2, fw * 0.025));
        const k = 1.02 + (feather * 0.8) / (fw / 2);
        const clip = e.poly.map(([px, py]) => [cx + (px * sx - cx) * k, cy + (py * sy - cy) * k]);
        // la cara se dibuja entera, sin cortes en la boca; "a" < 1 = está apareciendo u ocultándose
        drawSoftFace(ctx, layer, img, { x: cx, y: cy, w: fw, h: e.h * sy, rot }, clip, feather, e.a ?? 1, e.k ?? 1);
      }
    },
    [positions],
  );

  // Bucle sincronizado con los cuadros del video.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !playing) return;
    let handle = 0;
    let stop = false;
    if ("requestVideoFrameCallback" in v) {
      const cb = (_now: number, meta: VideoFrameCallbackMetadata) => {
        if (stop) return;
        draw(meta.mediaTime);
        handle = v.requestVideoFrameCallback(cb);
      };
      handle = v.requestVideoFrameCallback(cb);
      return () => {
        stop = true;
        v.cancelVideoFrameCallback(handle);
      };
    }
    const loop = () => {
      if (stop) return;
      draw((v as HTMLVideoElement).currentTime);
      handle = requestAnimationFrame(loop);
    };
    handle = requestAnimationFrame(loop);
    return () => {
      stop = true;
      cancelAnimationFrame(handle);
    };
  }, [playing, draw]);

  // Reaccionar a las órdenes del admin.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !room) return;
    if (room.status === "playing" && activated && videoUrl && positions) {
      const key = `${room.id}:${room.play_started_at}`;
      if (lastPlayKey.current !== key && (pend === 0 || forzar === key)) {
        lastPlayKey.current = key;
        setFinished(false);
        // Arranque sin apuro: primer cuadro decodificado, caras ya dibujadas una vez y un respiro antes de sonar.
        (async () => {
          v.currentTime = 0;
          await new Promise<void>((ok) => {
            const t = setTimeout(ok, 4000);
            const listo = () => { if (v.readyState >= 3 && !v.seeking) { clearTimeout(t); ok(); } else setTimeout(listo, 50); };
            listo();
          });
          draw(0);
          await new Promise((ok) => setTimeout(ok, 800));
          draw(0);
          if (lastPlayKey.current !== key) return; // el anfitrión lo detuvo mientras tanto
          audioRef.current?.ctx.resume();
          await v.play();
          setPlaying(true);
        })().catch((e) => console.error("play", e));
      }
    } else if (room.status !== "playing") {
      lastPlayKey.current = null;
      if (!v.paused) v.pause();
      setPlaying(false);
      setFinished(false);
    }
  }, [room, activated, videoUrl, positions, pend, forzar, draw]);

  function activate() {
    const v = videoRef.current!;
    try {
      const ctx = new AudioContext();
      audioRef.current = new AudioLevel(ctx, v);
      ctx.resume();
    } catch (e) {
      console.warn("audio", e);
    }
    setActivated(true);
  }

  // Si se llega desde el inicio (ya hubo un toque en esta página), no hace falta volver a pulsar «Activar».
  useEffect(() => {
    const desdeInicio = (window as Window & { __nvDesdeInicio?: boolean }).__nvDesdeInicio;
    if (!activated && videoUrl && videoRef.current && desdeInicio && navigator.userActivation?.hasBeenActive) activate();
  }, [activated, videoUrl]);

  const showVideo = playing && !finished;
  const preparando = !!playKey && activated && !playing && !finished;
  const size = room?.size ?? 5;
  const link = room ? `${origin}/s/${room.code}` : "";

  return (
    <main className="fixed inset-0 overflow-hidden bg-black">
      <div
        style={{ width: STAGE_W, height: STAGE_H, transform: `translate(-50%,-50%) scale(${scale})`, left: "50%", top: "50%", position: "absolute" }}
        data-faces={facesReady}
        data-prov={prov}
      >
        {/* Video + caras */}
        <div className="absolute inset-0" style={{ visibility: showVideo ? "visible" : "hidden" }}>
          <video
            ref={videoRef}
            src={videoUrl ?? undefined}
            playsInline
            preload="auto"
            className="absolute inset-0 h-full w-full bg-black"
            onEnded={() => { setFinished(true); setPlaying(false); }}
          />
          <canvas ref={canvasRef} width={STAGE_W} height={STAGE_H} className="absolute inset-0 h-full w-full" />
        </div>

        {/* Portada */}
        {!showVideo && (
          <div className="absolute inset-0 overflow-hidden bg-noche text-white">
            <Snow count={90} />
            <div className="absolute inset-x-0 top-0"><Garland n={28} /></div>
            <div className="absolute left-[110px] top-[52px] z-20 flex gap-3">
              <Link href="/pantalla" className="rounded-full bg-noche2/90 px-5 py-2 text-xl font-semibold text-oro ring-1 ring-white/20">‹ Volver al inicio</Link>
              {desdePanel && <Link href="/admin" className="rounded-full bg-noche2/90 px-5 py-2 text-xl font-semibold text-hielo ring-1 ring-white/20">Panel del anfitrión</Link>}
            </div>
            <svg width={STAGE_W} height="260" viewBox="0 0 1920 260" preserveAspectRatio="none" aria-hidden="true" className="absolute bottom-0 left-0">
              <path d="M0 90 Q320 20 680 80 Q1040 140 1400 70 Q1680 20 1920 80 L1920 260 L0 260 Z" fill="#B3C8F8" />
              <path d="M0 140 Q360 80 770 130 Q1150 175 1510 115 Q1750 85 1920 120 L1920 260 L0 260 Z" fill="#FFFFFF" />
            </svg>
            <div className="absolute left-[110px] top-[120px] w-[960px]">
              <UsilLogo className="h-16" />
              <p className="font-display mt-10 text-2xl font-semibold tracking-[0.12em] text-oro">NAVIDAD USIL 2026</p>
              <h1 className="font-display mt-2 text-[128px] font-extrabold leading-none text-oro" style={{ textShadow: "0 6px 0 #C93A3A" }}>
                Duendes USIL
              </h1>
              {finished ? (
                <p className="mt-6 max-w-[820px] text-4xl font-semibold leading-snug text-hielo">¡Feliz Navidad! Gracias por bailar con nosotros 🎄</p>
              ) : (
                <p className="mt-6 max-w-[820px] text-3xl leading-snug text-hielo">Escanea el QR, sube tu selfie y conviértete en duende para bailar en esta pantalla.</p>
              )}
              <div className="mt-8 flex flex-wrap gap-4">
                <div className="flex items-center gap-3 rounded-full bg-rojo px-6 py-3 text-2xl font-semibold">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
                  Escenografía: Árbol de Navidad
                </div>
                {room && (
                  <div className="flex items-center gap-3 rounded-full border border-usil bg-noche2 px-6 py-3 text-2xl font-semibold">
                    <span className="h-3 w-3 rounded-full bg-emerald-400" />
                    {ready.length} de {size} lugares
                  </div>
                )}
              </div>
            </div>

            <div className="absolute right-[110px] top-[120px] w-[480px] overflow-hidden rounded-[28px] bg-white text-noche shadow-2xl">
              <div className="bg-noche"><Garland n={10} /></div>
              <div className="flex flex-col items-center px-10 pb-9 pt-5 text-center">
                <p className="font-display text-4xl font-bold">Escanea y únete</p>
                {room ? (
                  <>
                    <Qr text={link} size={320} className="mt-5" />
                    <p className="mt-4 text-xl text-slate-600">o entra y escribe el código</p>
                    <p className="font-display text-5xl font-extrabold tracking-wider text-rojo">{room.code}</p>
                  </>
                ) : (
                  <p className="mt-6 text-2xl text-slate-600">Esperando que el anfitrión abra la sala…</p>
                )}
              </div>
            </div>

            <div className="absolute bottom-[70px] left-0 right-0 flex items-end justify-center gap-6">
              {Array.from({ length: size }, (_, i) => {
                const p = ready.find((x) => x.slot === i);
                return <ElfAvatar key={i} face={p?.face_url ?? "/nachito_cara.png"} size={150} dim={!p} label={p ? p.name : "Libre"} />;
              })}
            </div>
            <p className="font-display absolute bottom-[22px] left-0 right-0 text-center text-xl font-semibold tracking-[0.1em] text-noche">
              {room && ready.length < size ? `QUEDAN ${size - ready.length} LUGARES · ` : ""}EL BAILE EMPIEZA CUANDO EL ANFITRIÓN LO LANCE
            </p>
          </div>
        )}

        {/* Antes de bailar: se espera a que todas las caras estén listas */}
        {preparando && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-noche/85" data-preparando>
            <div className="rounded-3xl bg-white px-16 py-12 text-center text-noche shadow-2xl">
              <p className="font-display text-5xl font-bold">Preparando el baile…</p>
              <p className="mt-4 text-3xl text-slate-600">
                {conCara.length ? `Caras listas: ${conCara.length - pend} de ${conCara.length}` : "Un momento"}
              </p>
            </div>
          </div>
        )}

        {/* Activación (necesaria para el audio) */}
        {!activated && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-noche/80">
            <div className="rounded-3xl bg-white p-12 text-center text-noche shadow-2xl">
              <p className="font-display text-4xl font-bold">Pantalla grande</p>
              <p className="mt-3 text-2xl text-slate-600">
                {videoUrl ? "Video, música y caras precargados." : `Precargando video… ${loadPct}%`}
              </p>
              <button onClick={activate} disabled={!videoUrl} className="font-display mt-8 rounded-2xl bg-usil px-12 py-5 text-3xl font-semibold text-white disabled:opacity-40">
                Activar el video con sonido
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}


/** Zona muerta de d grados; pasado el umbral el giro crece suave (curva en los primeros `knee` grados). */
function softDeadband(v: number, d: number, knee: number) {
  const t = Math.abs(v) - d;
  if (t <= 0) return 0;
  return Math.sign(v) * (t < knee ? (t * t) / (2 * knee) : t - knee / 2);
}
