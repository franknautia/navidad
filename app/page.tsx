"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ElfAvatar, Garland, Snow, UsilLogo } from "@/components/Decor";

export default function Home() {
  const [code, setCode] = useState("USIL-");
  const router = useRouter();
  const valid = /^USIL-\d{4}$/i.test(code.trim());
  const [checking, setChecking] = useState(true);
  // Si hay una sala abierta, se entra directo (sin escribir el código).
  useEffect(() => {
    fetch("/api/rooms/active", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => (j.code ? router.replace(`/s/${j.code}`) : setChecking(false)))
      .catch(() => setChecking(false));
  }, [router]);
  if (checking) return <main className="flex min-h-dvh items-center justify-center text-hielo">Entrando a la sala…</main>;
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <Snow count={40} />
      <Garland n={10} />
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-8 pt-6">
        <UsilLogo className="h-8" />
        <div className="mt-6 flex justify-center gap-1">
          <ElfAvatar face="/nachito_cara.png" size={80} />
          <ElfAvatar face="/nachito_cara.png" size={104} />
          <ElfAvatar face="/nachito_cara.png" size={80} />
        </div>
        <p className="font-display mt-6 text-xs font-semibold tracking-widest text-oro">DUENDES USIL · NAVIDAD 2026</p>
        <h1 className="font-display mt-2 text-3xl font-bold leading-tight text-oro">¡Conviértete en duende y baila esta Navidad!</h1>
        <p className="mt-3 text-hielo">Escanea el QR de la pantalla grande o escribe el código de la sala.</p>
        <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (valid) router.push(`/s/${code.trim().toUpperCase()}`); }}>
          <label htmlFor="code" className="text-sm font-semibold text-hielo2">Código de la sala</label>
          <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} inputMode="text" autoCapitalize="characters"
            className="mt-1 w-full rounded-xl border-2 border-white/30 bg-white/10 px-4 py-3 text-center font-display text-2xl font-bold tracking-widest text-white outline-none focus:border-oro" />
          <button disabled={!valid} className="mt-4 w-full rounded-xl bg-white py-4 font-display text-lg font-semibold text-noche disabled:opacity-40">
            Entrar a la sala
          </button>
        </form>
      </div>
    </main>
  );
}
