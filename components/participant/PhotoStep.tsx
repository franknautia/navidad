"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { detectFace, getFaceLandmarker, type Oval } from "@/lib/face-detect";

export type LoadedPhoto = { canvas: HTMLCanvasElement; url: string; oval: Oval; detected: boolean };

const MAX_SIDE = 1280;

/**
 * Cuidado de memoria. En celulares antiguos (por ejemplo, iPhone 8) el navegador cierra y recarga
 * la página si buscar la cara gasta demasiada memoria, y la persona vuelve al paso 1 sin aviso.
 * Antes de buscar se deja una marca; si al volver a cargar la marca sigue ahí, el intento anterior
 * tumbó la página y se baja un nivel: 1 = detector simple, 2 = sin detector (encuadre a mano).
 */
const MARCA = "duendes:buscando";
function nivelLiviano(): number {
  let n = 0;
  try {
    const m = JSON.parse(localStorage.getItem(MARCA) ?? "null") as { n: number; t: number } | null;
    if (m && Date.now() - m.t < 15 * 60 * 1000) n = m.n;
  } catch {}
  // iPhone/iPod de pantalla chica (6, 7, 8, SE): poca memoria, empiezan en el detector simple
  const chico = /iPhone|iPod/.test(navigator.userAgent) && Math.min(screen.width, screen.height) <= 375 && Math.max(screen.width, screen.height) <= 667;
  return Math.max(n, chico ? 1 : 0);
}
function marcar(n: number | null) {
  try {
    if (n == null) localStorage.removeItem(MARCA);
    else localStorage.setItem(MARCA, JSON.stringify({ n, t: Date.now() }));
  } catch {}
}
const conLimite = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("tiempo")), ms))]);
const MAX_BYTES = 10 * 1024 * 1024;

async function decode(file: File): Promise<HTMLCanvasElement> {
  let blob: Blob = file;
  const isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
  if (isHeic) {
    try {
      // Safari ya decodifica HEIC; en otros navegadores se convierte a JPEG.
      await createImageBitmap(file);
    } catch {
      const heic2any = (await import("heic2any")).default;
      const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.9 });
      blob = Array.isArray(out) ? out[0] : out;
    }
  }
  let bmp: ImageBitmap | HTMLImageElement;
  try {
    bmp = await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    const img = new Image();
    img.src = URL.createObjectURL(blob);
    await img.decode();
    bmp = img;
  }
  const s = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  if ("close" in bmp) bmp.close(); // libera la foto completa (una selfie de 12 MP ocupa ~48 MB)
  return c;
}

export function PhotoStep({
  onLoaded,
  locked = false,
  title = "Sube tu foto",
  kicker = "PASO 1",
  children,
}: {
  onLoaded: (p: LoadedPhoto) => Promise<string | null> | void;
  locked?: boolean;
  title?: string;
  kicker?: string;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  // el modelo de 478 puntos (3,7 MB) se descarga mientras la persona elige su foto
  const nivel = useRef(0);
  useEffect(() => {
    nivel.current = nivelLiviano();
    if (nivel.current === 0) getFaceLandmarker().catch(() => {});
  }, []);

  async function handle(file: File | undefined) {
    if (!file) return;
    setMsg(null);
    if (file.size > MAX_BYTES) return setMsg("La foto pesa más de 10 MB. Prueba con otra.");
    if (!/^image\//.test(file.type) && !/\.(heic|heif|jpe?g|png)$/i.test(file.name)) return setMsg("Usa una foto JPG, PNG o HEIC.");
    setBusy(true);
    try {
      const canvas = await decode(file);
      let oval: Oval | null = null;
      let detectorOk = true;
      const n = nivel.current;
      if (n >= 2) detectorOk = false; // ya falló dos veces en este celular: encuadre a mano
      else {
        marcar(n + 1); // si la página se cae buscando la cara, el próximo intento baja un nivel
        await new Promise((ok) => setTimeout(ok, 50)); // que la marca y el «Buscando…» queden antes del trabajo pesado
        try {
          oval = await conLimite(detectFace(canvas, n >= 1), 20000);
        } catch {
          detectorOk = false;
        }
        marcar(null);
      }
      if (detectorOk && !oval) {
        setBusy(false);
        return setMsg("¡Ups! No encontramos una cara en esa foto. Prueba con una selfie de frente, con buena luz y sin lentes oscuros.");
      }
      const fallback: Oval = { cx: canvas.width / 2, cy: canvas.height * 0.45, w: Math.min(canvas.width, canvas.height) * 0.45, rot: 0, mouth: 0.74 };
      const err = await onLoaded({ canvas, url: canvas.toDataURL("image/jpeg", 0.9), oval: oval ?? fallback, detected: !!oval });
      if (err) setMsg(err);
    } catch {
      setMsg("No pudimos abrir esa foto. Prueba con otra.");
    }
    setBusy(false);
  }

  return (
    <div className="mt-6">
      <p className="font-display text-xs font-semibold tracking-widest text-oro">{kicker}</p>
      <h1 className="font-display mt-1 text-3xl font-bold leading-tight text-oro">{title}</h1>
      <p className="mt-2 text-hielo">Sube tu selfie o una foto: de frente, con buena luz y la boca cerrada funciona mejor.</p>
      <div className="mt-5 flex aspect-[5/4] w-full items-center justify-center rounded-3xl border-2 border-dashed border-white/30 bg-white/5">
        <svg width="96" height="120" viewBox="0 0 120 150" aria-hidden="true">
          <ellipse cx="60" cy="75" rx="48" ry="60" fill="none" stroke="#f5d27a" strokeWidth="3" strokeDasharray="8 6" />
          <circle cx="44" cy="62" r="5" fill="#dce6fc" /><circle cx="76" cy="62" r="5" fill="#dce6fc" />
          <path d="M42 96 Q60 108 78 96" stroke="#dce6fc" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
      </div>
      {children}
      {msg && <p className="mt-4 rounded-xl bg-rojo/90 p-3 text-sm font-semibold" role="alert">{msg}</p>}
      <input ref={camRef} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => { handle(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={galRef} type="file" accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif" className="hidden" onChange={(e) => { handle(e.target.files?.[0]); e.target.value = ""; }} />
      <button disabled={busy || locked} onClick={() => camRef.current?.click()} className="mt-5 w-full rounded-xl bg-white py-4 font-display text-lg font-semibold text-noche disabled:opacity-50">
        {busy ? "Buscando tu cara…" : "Tomar selfie"}
      </button>
      <button disabled={busy || locked} onClick={() => galRef.current?.click()} className="mt-3 w-full rounded-xl border-2 border-white/40 py-4 font-display text-lg font-semibold disabled:opacity-50">
        Elegir de la galería
      </button>
    </div>
  );
}
