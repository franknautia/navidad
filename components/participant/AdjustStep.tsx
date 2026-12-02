"use client";
import { useEffect, useRef, useState } from "react";
import { OVAL_RATIO, type Oval } from "@/lib/face-detect";
import { cropFace, ellipsePoly } from "@/lib/face-crop";
import { drawFace } from "@/lib/face-draw";
import { beatPulse } from "@/lib/audio-level";
import type { LoadedPhoto } from "./PhotoStep";

type Drag =
  | { mode: "move"; id: number; sx: number; sy: number; o: Oval }
  | { mode: "mouth"; id: number }
  | { mode: "pinch"; ids: number[]; d0: number; a0: number; o: Oval };

export function AdjustStep({
  photo,
  initialName,
  onBack,
  onSubmit,
}: {
  photo: LoadedPhoto;
  initialName: string;
  onBack: () => void;
  onSubmit: (face: Blob, mouthLine: number, name: string) => Promise<string | null>;
}) {
  const W = photo.canvas.width, H = photo.canvas.height;
  const [o, setO] = useState<Oval>(photo.oval);
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<Drag | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const oRef = useRef(o);
  oRef.current = o;

  const h = o.w * OVAL_RATIO;
  const minW = Math.min(W, H) * 0.12, maxW = Math.min(W, H) * 1.2;

  function toImg(e: { clientX: number; clientY: number }) {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }

  function mouthFromPoint(p: { x: number; y: number }, ov: Oval) {
    const r = (-ov.rot * Math.PI) / 180;
    const dx = p.x - ov.cx, dy = p.y - ov.cy;
    const ly = dx * Math.sin(r) + dy * Math.cos(r);
    const hh = ov.w * OVAL_RATIO;
    return Math.min(0.92, Math.max(0.5, (ly + hh / 2) / hh));
  }

  function onDown(e: React.PointerEvent, mode: "move" | "mouth") {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const p = toImg(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      drag.current = { mode: "pinch", ids: [...pointers.current.keys()], d0: Math.hypot(b.x - a.x, b.y - a.y), a0: Math.atan2(b.y - a.y, b.x - a.x), o: oRef.current };
    } else if (mode === "mouth") {
      drag.current = { mode: "mouth", id: e.pointerId };
    } else {
      drag.current = { mode: "move", id: e.pointerId, sx: p.x, sy: p.y, o: oRef.current };
    }
  }
  function onMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return;
    const p = toImg(e);
    pointers.current.set(e.pointerId, p);
    const d = drag.current;
    if (!d) return;
    if (d.mode === "move" && d.id === e.pointerId) {
      setO({ ...d.o, cx: d.o.cx + p.x - d.sx, cy: d.o.cy + p.y - d.sy });
    } else if (d.mode === "mouth" && d.id === e.pointerId) {
      setO((cur) => ({ ...cur, mouth: mouthFromPoint(p, cur) }));
    } else if (d.mode === "pinch") {
      const a = pointers.current.get(d.ids[0]), b = pointers.current.get(d.ids[1]);
      if (!a || !b) return;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      setO({
        ...d.o,
        w: Math.min(maxW, Math.max(minW, d.o.w * (dist / d.d0))),
        rot: Math.max(-45, Math.min(45, d.o.rot + ((ang - d.a0) * 180) / Math.PI)),
      });
    }
  }
  function onUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) drag.current = null;
    else if (drag.current?.mode === "pinch") {
      const [id] = [...pointers.current.keys()];
      const p = pointers.current.get(id)!;
      drag.current = { mode: "move", id, sx: p.x, sy: p.y, o: oRef.current };
    }
  }

  // Vista previa: la cara recortada con la boca abriéndose y cerrándose.
  useEffect(() => {
    let raf = 0;
    const cv = preview.current!;
    const ctx = cv.getContext("2d")!;
    const t0 = performance.now();
    let cropped = cropFace(photo.canvas, oRef.current);
    let last = oRef.current;
    const loop = () => {
      if (last !== oRef.current) {
        last = oRef.current;
        cropped = cropFace(photo.canvas, last);
      }
      const t = (performance.now() - t0) / 1000;
      ctx.clearRect(0, 0, cv.width, cv.height);
      const pw = cv.width * 0.74, ph = pw * OVAL_RATIO;
      const cx = cv.width / 2, cy = cv.height * 0.56;
      ctx.fillStyle = "#f4f4f4";
      const clip = ellipsePoly(cx, cy, pw / 2, ph / 2, 0);
      drawFace(ctx, cropped.canvas, cropped.mouthLine, { x: cx, y: cy, w: pw, h: ph, rot: 0 }, 0.7 * beatPulse(t, 112), 1.5 * Math.sin(t * 2.8), clip);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [photo]);

  async function submit() {
    const n = name.trim();
    if (!n) return setMsg("Escribe tu nombre");
    setBusy(true);
    setMsg(null);
    const { canvas, mouthLine } = cropFace(photo.canvas, o);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) {
      setBusy(false);
      return setMsg("No pudimos preparar tu foto");
    }
    const err = await onSubmit(blob, mouthLine, n);
    setBusy(false);
    if (err) setMsg(err);
  }

  const mouthY = o.cy - h / 2 + o.mouth * h;
  const stroke = Math.max(2, W / 260);

  return (
    <div className="mt-5">
      <p className="font-display text-xs font-semibold tracking-widest text-oro">PASO 2</p>
      <h1 className="font-display mt-1 text-2xl font-bold text-oro">Ajusta tu cara y marca la boca</h1>
      <p className="mt-1 text-sm text-hielo">
        Arrastra el óvalo para moverlo; con dos dedos lo agrandas y lo giras. Luego mueve la <b className="text-oro">línea dorada</b> justo entre tus labios.
      </p>
      {!photo.detected && <p className="mt-2 rounded-lg bg-white/10 p-2 text-xs text-hielo">No pudimos usar el detector automático: coloca el óvalo a mano.</p>}

      <div className="relative mt-3 w-full touch-none select-none overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: `${W}/${H}`, maxHeight: "58vh", marginInline: "auto" }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="absolute inset-0 h-full w-full"
          onPointerDown={(e) => onDown(e, "move")}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <image href={photo.url} x="0" y="0" width={W} height={H} />
          <path
            fillRule="evenodd"
            fill="rgba(13,33,96,0.6)"
            d={`M0 0H${W}V${H}H0Z ${ellipsePoly(o.cx, o.cy, o.w / 2, h / 2, o.rot, 48).map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join("")}Z`}
          />
          <g transform={`rotate(${o.rot} ${o.cx} ${o.cy})`}>
            <ellipse cx={o.cx} cy={o.cy} rx={o.w / 2} ry={h / 2} fill="transparent" stroke="#fff" strokeWidth={stroke} strokeDasharray={`${stroke * 4} ${stroke * 3}`} />
            {/* línea de boca: zona táctil ancha + línea visible */}
            <g onPointerDown={(e) => onDown(e, "mouth")} style={{ cursor: "ns-resize" }}>
              <rect x={o.cx - o.w * 0.45} y={mouthY - h * 0.07} width={o.w * 0.9} height={h * 0.14} fill="transparent" />
              <line x1={o.cx - o.w * 0.3} x2={o.cx + o.w * 0.3} y1={mouthY} y2={mouthY} stroke="#f5d27a" strokeWidth={stroke * 2} strokeLinecap="round" />
              <circle cx={o.cx + o.w * 0.36} cy={mouthY} r={stroke * 5} fill="#f5d27a" stroke="#0d2160" strokeWidth={stroke} />
              <path d={`M${o.cx + o.w * 0.36} ${mouthY - stroke * 2.6}v${stroke * 5.2}`} stroke="#0d2160" strokeWidth={stroke} />
            </g>
          </g>
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-hielo2">
        <label className="flex flex-col gap-1">
          Tamaño
          <input type="range" min={minW} max={maxW} step={1} value={o.w} onChange={(e) => setO({ ...o, w: Number(e.target.value) })} className="accent-oro" />
        </label>
        <label className="flex flex-col gap-1">
          Giro
          <input type="range" min={-45} max={45} step={1} value={o.rot} onChange={(e) => setO({ ...o, rot: Number(e.target.value) })} className="accent-oro" />
        </label>
      </div>

      <div className="mt-4 flex items-center gap-4 rounded-2xl bg-white/10 p-3">
        <canvas ref={preview} width={140} height={170} className="h-[120px] w-[99px] shrink-0 rounded-xl bg-noche2" aria-label="Vista previa de tu cara en el duende" />
        <div className="flex-1">
          <label htmlFor="name" className="text-sm font-semibold text-hielo2">Tu nombre (como quieres que aparezca)</label>
          <input id="name" value={name} maxLength={14} onChange={(e) => setName(e.target.value)} placeholder="Ej. Lucía"
            className="mt-1 w-full rounded-xl border-2 border-white/30 bg-white/10 px-3 py-2.5 text-lg font-semibold text-white outline-none focus:border-oro" />
          <p className="mt-1 text-right text-xs text-hielo2">{name.length}/14</p>
        </div>
      </div>

      {msg && <p className="mt-3 rounded-xl bg-rojo/90 p-3 text-sm font-semibold" role="alert">{msg}</p>}
      <button disabled={busy || !name.trim()} onClick={submit} className="mt-4 w-full rounded-xl bg-white py-4 font-display text-lg font-semibold text-noche disabled:opacity-40">
        {busy ? "Guardando…" : "¡Listo! Entrar a la sala"}
      </button>
      <button onClick={onBack} className="mt-3 w-full py-2 text-sm font-semibold text-hielo2 underline">Usar otra foto</button>
    </div>
  );
}
