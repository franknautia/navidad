"use client";
import { publicOrigin } from "@/lib/site";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRoom } from "@/lib/useRoom";
import { Qr } from "@/components/Qr";
import { ElfAvatar, UsilLogo } from "@/components/Decor";
import { caraLibre, useProvisionales } from "@/lib/provisional";

export default function AdminPage() {
  const { state, error, refresh } = useRoom(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [slots, setSlots] = useState(5);
  const [origin, setOrigin] = useState("");
  const [video, setVideo] = useState<string | null>(null);
  const [aqui, setAqui] = useState(false); // al lanzar, ver el video en esta misma pantalla
  const autoOpened = useRef(false);
  const router = useRouter();
  useEffect(() => {
    setOrigin(publicOrigin());
    // Si se llegó desde el inicio (tarjeta del video), lo normal es ver el video en esta misma pantalla.
    let guardado = false;
    try { guardado = sessionStorage.getItem("nv-desde-inicio") === "1"; } catch {}
    setAqui(guardado || !!(window as Window & { __nvDesdeInicio?: boolean }).__nvDesdeInicio);
    router.prefetch("/pantalla/video");
    fetch("/demo/positions.json").then((r) => r.json()).then((p) => p.slots && setSlots(p.slots)).catch(() => {});
  }, [router]);

  const provisionales = useProvisionales(); // fotos provisionales: ocupan los puestos libres en el video
  const room = state?.room ?? null;
  const parts = state?.participants ?? [];
  const ready = parts.filter((p) => p.status === "ready").length;

  async function call(label: string, url: string, init?: RequestInit) {
    setBusy(label);
    setMsg(null);
    const r = await fetch(url, { headers: { "content-type": "application/json" }, ...init });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) setMsg(j.error ?? "Algo falló");
    refresh();
    return r.ok;
  }
  const verAqui = () => {
    const w = window as Window & { __nvDesdeInicio?: boolean; __nvDesdePanel?: boolean };
    w.__nvDesdeInicio = true; // la pantalla del video no vuelve a pedir «Activar»
    w.__nvDesdePanel = true; // y muestra el enlace para volver a este panel
    router.push("/pantalla/video");
  };
  const lanzar = async () => {
    if (!room) return;
    const ok = await call("play", `/api/admin/rooms/${room.id}`, { method: "POST", body: JSON.stringify({ action: "play" }) });
    if (ok && aqui) verAqui();
  };
  const act = (action: string) => room && call(action, `/api/admin/rooms/${room.id}`, { method: "POST", body: JSON.stringify({ action }) });
  const open = () => call("open", "/api/admin/rooms", { method: "POST", body: JSON.stringify({ size: slots }) });

  // La sala se abre sola al entrar: el anfitrión ve de inmediato quién se conecta.
  useEffect(() => {
    // Solo si se leyó bien y de verdad no hay sala: abrir una nueva cierra la anterior (con sus fotos).
    if (!state || error || state.room || autoOpened.current) return;
    autoOpened.current = true;
    call("open", "/api/admin/rooms", { method: "POST", body: JSON.stringify({ size: slots }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, error]);

  const link = room ? `${origin}/s/${room.code}` : "";
  const launchLabel = room
    ? ready === room.size
      ? "Lanzar baile"
      : `Lanzar con ${ready} de ${room.size} (${room.size - ready} Nachito)`
    : "";

  return (
    <main className="min-h-dvh bg-[#f3f5fa] text-noche">
      <header className="flex items-center justify-between bg-noche px-6 py-4 text-white">
        <div className="flex items-center gap-4">
          <UsilLogo className="h-8" />
          <span className="font-display text-lg font-semibold">Panel del anfitrión</span>
        </div>
        <nav className="flex gap-4 text-sm font-semibold">
          <Link href="/pantalla" className="underline">‹ Volver al inicio</Link>
          <a href="/pantalla/video" target="_blank" rel="noreferrer" className="underline">Abrir pantalla del video ↗</a>
          <Link href="/admin/marcar" className="underline">Marcado del video</Link>
        </nav>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="font-display text-xs font-semibold tracking-widest text-rojo">1 · QUIÉNES SE CONECTARON</p>
            {!room ? (
              autoOpened.current && !busy ? (
                <button onClick={open} className="mt-4 rounded-xl bg-usil px-8 py-4 font-display text-lg font-semibold text-white">Abrir sala</button>
              ) : (
                <p className="mt-3 text-slate-600">{error && !state ? "No se pudo leer la sala. Reintentando…" : "Preparando la sala…"}</p>
              )
            ) : (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="font-display text-3xl font-bold">{room.code}</span>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${room.status === "playing" ? "bg-rojo text-white" : "bg-emerald-100 text-emerald-800"}`}>
                    {room.status === "playing" ? "Bailando en la pantalla" : "Sala abierta · portada"}
                  </span>
                  <span className="text-slate-600">{ready} de {room.size} listos</span>
                </div>
                <ul className="mt-4 divide-y rounded-xl border">
                  {Array.from({ length: room.size }, (_, i) => {
                    const p = parts.find((x) => x.slot === i);
                    return (
                      <li key={i} className="flex items-center gap-4 px-4 py-3">
                        <span className="w-16 text-sm font-semibold text-slate-500">Puesto {i + 1}</span>
                        <div className="h-12 w-10 overflow-hidden rounded-[50%] bg-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p?.face_url ?? caraLibre(provisionales, i)} alt="" className={`h-full w-full object-cover ${p || provisionales.length ? "" : "opacity-40"}`} />
                        </div>
                        <span className="flex-1 font-semibold">{p ? (p.status === "ready" ? p.name : "—") : provisionales.length ? "Foto provisional" : "Nachito"}</span>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${p?.status === "ready" ? "bg-emerald-100 text-emerald-800" : p ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-500"}`}>
                          {p?.status === "ready" ? "Conectado" : p ? "Ajustando foto" : "Libre"}
                        </span>
                        {p && (
                          <button onClick={() => call("kick", `/api/admin/participants/${p.id}`, { method: "DELETE" })} className="text-sm font-semibold text-rojo underline">
                            Sacar
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="font-display mt-6 text-xs font-semibold tracking-widest text-rojo">2 · ELIGE EL VIDEO</p>
                <button
                  onClick={() => setVideo("arbol")}
                  aria-pressed={video === "arbol"}
                  className={`mt-2 flex w-full items-center gap-4 rounded-xl border-2 p-3 text-left ${video === "arbol" ? "border-usil bg-usil/5" : "border-slate-200 hover:border-slate-400"}`}
                >
                  <video src="/demo/arbol_christmas.mp4#t=12" muted preload="metadata" className="h-20 w-36 rounded-lg bg-black object-cover" />
                  <div className="flex-1">
                    <p className="font-display font-semibold">Árbol de Navidad</p>
                    <p className="text-sm text-slate-600">43 s · música incluida · hasta {slots} duendes (los libres usan las fotos provisionales o Nachito)</p>
                  </div>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-sm font-bold ${video === "arbol" ? "border-usil bg-usil text-white" : "border-slate-300"}`}>
                    {video === "arbol" ? "✓" : ""}
                  </span>
                </button>
                <p className="font-display mt-6 text-xs font-semibold tracking-widest text-rojo">3 · LANZA EL VIDEO</p>
                <label className="mt-3 flex cursor-pointer items-center gap-3 text-slate-700">
                  <input type="checkbox" checked={aqui} onChange={(e) => setAqui(e.target.checked)} className="h-5 w-5 accent-[#1D50DB]" />
                  <span>Ver el video en esta misma pantalla al lanzar <span className="text-slate-500">(desmárcalo si la pantalla grande es otro equipo)</span></span>
                </label>
                <div className="mt-3 flex flex-wrap gap-3">
                  {room.status !== "playing" ? (
                    <button onClick={lanzar} disabled={!!busy || ready === 0 || !video} className="rounded-xl bg-rojo px-8 py-4 font-display text-lg font-semibold text-white disabled:opacity-40">
                      {ready === 0 ? "Esperando a la primera persona…" : !video ? "Elige el video para lanzar" : launchLabel}
                    </button>
                  ) : (
                    <>
                      <button onClick={() => act("cover")} disabled={!!busy} className="rounded-xl bg-noche px-6 py-4 font-display font-semibold text-white">Volver a la portada</button>
                      <button onClick={lanzar} disabled={!!busy} className="rounded-xl border-2 border-noche px-6 py-4 font-display font-semibold">Repetir video</button>
                      <button onClick={verAqui} className="rounded-xl bg-usil px-6 py-4 font-display font-semibold text-white">Ver el video en esta pantalla</button>
                    </>
                  )}
                  <button
                    onClick={() => confirm("¿Vaciar los puestos y empezar una nueva ronda?") && act("reset")}
                    disabled={!!busy}
                    className="rounded-xl border-2 border-slate-300 px-6 py-4 font-display font-semibold text-slate-700"
                  >
                    Nueva ronda
                  </button>
                  <button
                    onClick={() => confirm("¿Cerrar esta sala? Los celulares ya no podrán entrar.") && act("close")}
                    disabled={!!busy}
                    className="px-4 py-4 text-sm font-semibold text-slate-500 underline"
                  >
                    Cerrar sala
                  </button>
                </div>
              </>
            )}
            {msg && <p className="mt-3 font-semibold text-rojo" role="alert">{msg}</p>}
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl bg-noche p-6 text-center text-white shadow-sm">
            <p className="font-display text-sm font-semibold text-oro">Vista previa de la portada</p>
            {room ? (
              <>
                <div className="mx-auto mt-3 w-fit rounded-xl bg-white p-2"><Qr text={link} size={200} /></div>
                <p className="mt-2 font-display text-2xl font-bold">{room.code}</p>
                <p className="break-all text-xs text-hielo2">{link}</p>
                <div className="mt-4 flex justify-center gap-1">
                  {Array.from({ length: room.size }, (_, i) => {
                    const p = parts.find((x) => x.slot === i && x.status === "ready");
                    return <ElfAvatar key={i} face={p?.face_url ?? caraLibre(provisionales, i)} size={52} dim={!p && !provisionales.length} dance={false} />;
                  })}
                </div>
              </>
            ) : (
              <p className="mt-3 text-hielo2">Preparando el QR…</p>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
