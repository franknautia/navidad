"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRoom } from "@/lib/useRoom";
import { getFaceDetector } from "@/lib/face-detect";
import { ElfAvatar, Garland, Snow, UsilLogo } from "@/components/Decor";
import { PhotoStep, type LoadedPhoto } from "./PhotoStep";
import { AdjustStep } from "./AdjustStep";

type Session = { participantId: string; token: string };
type Step = "welcome" | "photo" | "adjust" | "waiting";

const key = (code: string) => `duendes:${code}`;
function loadSession(code: string): Session | null {
  try {
    return JSON.parse(localStorage.getItem(key(code)) ?? "null");
  } catch {
    return null;
  }
}
function saveSession(code: string, s: Session | null) {
  try {
    if (s) localStorage.setItem(key(code), JSON.stringify(s));
    else localStorage.removeItem(key(code));
  } catch {}
}

export function Participant({ code }: { code: string }) {
  const { state, error, refresh } = useRoom(code);
  const [session, setSession] = useState<Session | null>(null);
  const [step, setStep] = useState<Step>("welcome");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [myFace, setMyFace] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);

  const room = state?.room ?? null;
  const me = useMemo(() => state?.participants.find((p) => p.id === session?.participantId) ?? null, [state, session]);

  // Recuperar la sesión guardada en el navegador.
  useEffect(() => {
    setSession(loadSession(code));
  }, [code]);
  useEffect(() => {
    if (restored || !state || !session) return;
    setRestored(true);
    if (me) {
      setConsent(true);
      setStep(me.status === "ready" ? "waiting" : "photo");
    }
  }, [restored, state, session, me]);

  // Precargar el detector mientras la persona lee la bienvenida.
  useEffect(() => {
    getFaceDetector().catch(() => {});
  }, []);

  const reserve = useCallback(async () => {
    setBusy(true);
    setMsg(null);
    const r = await fetch(`/api/rooms/${encodeURIComponent(code)}/reserve`, { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.error ?? "No pudimos entrar a la sala");
    const s = { participantId: j.participant.id, token: j.token };
    saveSession(code, s);
    setSession(s);
    setRestored(true);
    refresh();
    setStep("photo");
  }, [code, refresh]);

  const onStart = () => {
    if (me) setStep(me.status === "ready" ? "waiting" : "photo");
    else reserve();
  };

  const submitFace = useCallback(
    async (blob: Blob, mouthLine: number, name: string) => {
      if (!session) return "Tu sesión se perdió, vuelve a entrar";
      const fd = new FormData();
      fd.set("face", blob, "face.png");
      fd.set("mouth_line", String(mouthLine));
      fd.set("name", name);
      const r = await fetch(`/api/participants/${session.participantId}`, { method: "POST", body: fd, headers: { "x-participant-token": session.token } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return (j.error as string) ?? "No se pudo guardar tu foto";
      setMyFace(URL.createObjectURL(blob));
      refresh();
      setStep("waiting");
      return null;
    },
    [session, refresh],
  );

  const leave = async () => {
    if (session) await fetch(`/api/participants/${session.participantId}`, { method: "DELETE", headers: { "x-participant-token": session.token } }).catch(() => {});
    saveSession(code, null);
    setSession(null);
    setStep("welcome");
    refresh();
  };

  // Si el anfitrión sacó a la persona (o empezó una nueva ronda), se limpia la sesión.
  const kicked = restored && !!session && !!state && !me && step !== "welcome";

  if (state && !room) {
    return (
      <Shell>
        <h1 className="font-display mt-10 text-2xl font-bold text-oro">No encontramos la sala {code}</h1>
        <p className="mt-2 text-hielo">{error ?? "Revisa el código en la pantalla grande."}</p>
        <Link href="/" className="mt-6 block rounded-xl bg-white py-4 text-center font-display font-semibold text-noche">Escribir otro código</Link>
      </Shell>
    );
  }

  if (kicked) {
    return (
      <Shell>
        <h1 className="font-display mt-10 text-2xl font-bold text-oro">Tu puesto se liberó</h1>
        <p className="mt-2 text-hielo">El anfitrión empezó una nueva ronda o te sacó de la sala. Puedes volver a entrar si hay lugar.</p>
        <button onClick={() => { saveSession(code, null); setSession(null); setStep("welcome"); }} className="mt-6 w-full rounded-xl bg-white py-4 font-display font-semibold text-noche">
          Volver a entrar
        </button>
      </Shell>
    );
  }

  if (step === "photo") {
    return (
      <Shell step={2}>
        <PhotoStep onLoaded={(p) => { setPhoto(p); setStep("adjust"); }} />
      </Shell>
    );
  }

  if (step === "adjust" && photo) {
    return (
      <Shell step={3}>
        <AdjustStep photo={photo} initialName={me?.status === "ready" ? me.name : ""} onBack={() => setStep("photo")} onSubmit={submitFace} />
      </Shell>
    );
  }

  if (step === "waiting" && room) {
    const ready = state!.participants.filter((p) => p.status === "ready").length;
    const face = myFace ?? me?.face_url ?? "/nachito_cara.png";
    return (
      <Shell step={4}>
        {room.status === "playing" ? (
          <>
            <p className="font-display mt-6 text-xs font-semibold tracking-widest text-oro">¡YA EMPEZÓ!</p>
            <h1 className="font-display mt-2 text-3xl font-bold text-oro">Mira la pantalla grande: estás bailando 🎄</h1>
          </>
        ) : (
          <>
            <p className="font-display mt-6 text-xs font-semibold tracking-widest text-oro">SALA DE ESPERA · {room.code}</p>
            <h1 className="font-display mt-2 text-3xl font-bold text-oro">¡Listo, {me?.name ?? ""}! Ya eres duende</h1>
            <p className="mt-2 text-hielo">El baile empieza cuando el anfitrión lo lance. Mantén esta pantalla abierta.</p>
          </>
        )}
        <div className="mt-6 flex justify-center">
          <ElfAvatar face={face} size={150} label={me ? `Puesto ${me.slot + 1}` : undefined} />
        </div>
        <div className="mt-6 rounded-2xl bg-white/10 p-4">
          <p className="text-sm font-semibold text-hielo2">Escenografía</p>
          <p className="font-display text-lg font-semibold">Árbol de Navidad</p>
          <p className="mt-3 text-sm font-semibold text-hielo2">Lugares ocupados</p>
          <p className="font-display text-lg font-semibold">{ready} de {room.size}</p>
          <div className="mt-2 flex gap-2">
            {Array.from({ length: room.size }, (_, i) => {
              const p = state!.participants.find((x) => x.slot === i);
              return (
                <div key={i} className={`flex-1 rounded-lg px-1 py-2 text-center text-xs font-semibold ${p?.status === "ready" ? "bg-oro text-noche" : p ? "bg-white/30" : "bg-white/10 text-hielo2"}`}>
                  {p?.status === "ready" ? p.name : p ? "Ajustando…" : "Libre"}
                </div>
              );
            })}
          </div>
        </div>
        {room.status !== "playing" && (
          <div className="mt-4 flex gap-3">
            <button onClick={() => setStep("photo")} className="flex-1 rounded-xl border-2 border-white/40 py-3 font-semibold">Cambiar mi foto</button>
            <button onClick={leave} className="flex-1 rounded-xl border-2 border-white/20 py-3 font-semibold text-hielo2">Salir de la sala</button>
          </div>
        )}
      </Shell>
    );
  }

  // Bienvenida
  return (
    <Shell step={1}>
      <div className="mt-4 flex justify-center gap-1">
        <ElfAvatar face="/nachito_cara.png" size={84} />
        <ElfAvatar face="/nachito_cara.png" size={110} />
        <ElfAvatar face="/nachito_cara.png" size={84} />
      </div>
      <p className="font-display mt-4 text-xs font-semibold tracking-widest text-oro">DUENDES USIL · SALA {code}</p>
      <h1 className="font-display mt-2 text-3xl font-bold leading-tight text-oro">¡Conviértete en duende y baila esta Navidad!</h1>
      <p className="mt-3 text-hielo">Sube tu selfie, ajusta tu cara y aparece bailando en la pantalla grande.</p>
      <label className="mt-6 flex items-start gap-3 rounded-2xl bg-white/10 p-4">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-oro" />
        <span className="text-sm leading-snug text-hielo">
          Acepto que mi foto se use en esta actividad y se borre en 7 días. Solo guardamos el nombre que escribas y tu cara; nada más.
        </span>
      </label>
      {msg && <p className="mt-3 rounded-xl bg-rojo/90 p-3 text-sm font-semibold" role="alert">{msg}</p>}
      <button disabled={!consent || busy || !state} onClick={onStart} className="mt-5 w-full rounded-xl bg-white py-4 font-display text-lg font-semibold text-noche disabled:opacity-40">
        {busy ? "Entrando…" : me ? "Continuar" : "Entrar a la sala"}
      </button>
    </Shell>
  );
}

function Shell({ children, step }: { children: React.ReactNode; step?: number }) {
  return (
    <main className="relative min-h-dvh overflow-hidden">
      <Snow count={30} />
      <Garland n={10} />
      <div className="relative mx-auto flex w-full max-w-md flex-col px-5 pb-10 pt-4">
        <div className="flex items-center justify-between">
          <UsilLogo className="h-7" />
          {step && (
            <div className="flex gap-1.5" aria-label={`Paso ${step} de 4`}>
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className={`h-2 w-6 rounded-full ${i <= step ? "bg-oro" : "bg-white/20"}`} />
              ))}
            </div>
          )}
        </div>
        {children}
      </div>
    </main>
  );
}
