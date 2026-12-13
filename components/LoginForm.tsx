"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";

export function LoginForm({ kind, title }: { kind: "demo" | "admin"; title: string }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const next = useSearchParams().get("next") || (kind === "admin" ? "/admin" : "/pantalla");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw, kind }) });
    setBusy(false);
    if (!r.ok) return setErr("Contraseña incorrecta");
    // Carga completa: así no se reutiliza la redirección al acceso que el navegador ya tenía guardada.
    window.location.assign(next.startsWith("/") && !next.startsWith("//") ? next : "/");
  }
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white p-8 text-noche shadow-2xl">
        <p className="font-display text-xs font-semibold tracking-widest text-rojo">DUENDES USIL · DEMO INTERNA</p>
        <h1 className="font-display mt-2 text-2xl font-bold">{title}</h1>
        <label className="mt-6 block text-sm font-semibold" htmlFor="pw">Contraseña</label>
        <input id="pw" type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)}
          className="mt-1 w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-lg outline-none focus:border-usil" />
        {err && <p className="mt-2 text-sm font-semibold text-rojo" role="alert">{err}</p>}
        <button disabled={busy || !pw} className="mt-6 w-full rounded-xl bg-usil py-3 font-display text-lg font-semibold text-white disabled:opacity-50">
          {busy ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
