"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { autoAssign, buildPositions, maxSimultaneous, MIN_TRACK_FRAMES } from "@/lib/positions";
import type { Detections, Marks } from "@/lib/types";

const COLORS = ["#ff4d4d", "#ffb020", "#3ddc84", "#4da3ff", "#c77dff"];
const SCALE = 1.5;

export default function Marcar() {
  const [det, setDet] = useState<Detections | null>(null);
  const [marks, setMarks] = useState<Marks | null>(null);
  const [frame, setFrame] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [preview, setPreview] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playRaf = useRef(0);

  useEffect(() => {
    (async () => {
      const d = (await (await fetch("/demo/detections.json")).json()) as Detections;
      setDet(d);
      const r = await fetch("/demo/marks.json");
      setMarks(r.ok ? await r.json() : autoAssign(d));
    })();
  }, []);

  const positions = useMemo(() => (det && marks ? buildPositions(det, marks) : null), [det, marks]);

  const trackInfo = useMemo(() => {
    const m = new Map<number, { id: number; start: number; end: number; count: number; w: number }>();
    det?.frames.forEach((f, fi) =>
      f.forEach((d) => {
        const t = m.get(d.track!) ?? { id: d.track!, start: fi, end: fi, count: 0, w: 0 };
        t.end = fi;
        t.count++;
        t.w += d.w;
        m.set(d.track!, t);
      }),
    );
    return [...m.values()].sort((a, b) => a.start - b.start);
  }, [det]);

  const render = useCallback(() => {
    const cv = canvasRef.current, v = videoRef.current;
    if (!cv || !v || !det || !marks || !positions) return;
    const ctx = cv.getContext("2d")!;
    ctx.drawImage(v, 0, 0, cv.width, cv.height);
    const s = cv.width / det.width;
    ctx.lineWidth = 2;
    ctx.font = "bold 14px sans-serif";
    if (preview) {
      for (const e of positions.frames[frame] ?? []) {
        ctx.strokeStyle = COLORS[e.slot % 5];
        ctx.setLineDash(e.interp ? [5, 4] : []);
        ctx.beginPath();
        e.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)));
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = COLORS[e.slot % 5];
        ctx.fillText(`P${e.slot + 1}${e.interp ? " (interp.)" : ""}`, e.x * s - 14, e.y * s);
      }
      ctx.setLineDash([]);
      return;
    }
    for (const d of det.frames[frame] ?? []) {
      const slot = marks.slots[String(d.track)] ?? -1;
      if (slot < 0 && !showAll && d.track !== sel) continue;
      ctx.strokeStyle = slot >= 0 ? COLORS[slot % 5] : "#ffffff";
      ctx.setLineDash(slot >= 0 ? [] : [4, 4]);
      ctx.lineWidth = d.track === sel ? 4 : 2;
      ctx.beginPath();
      d.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)));
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fillText(`${slot >= 0 ? "P" + (slot + 1) : "—"} #${d.track}`, d.x * s - 20, d.y * s);
    }
    ctx.setLineDash([]);
  }, [det, marks, positions, frame, sel, showAll, preview]);

  // Ir a un cuadro exacto.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !det || !v.paused) return;
    const t = (frame + 0.5) / det.fps;
    if (Math.abs(v.currentTime - t) < 0.5 / det.fps) return render();
    v.currentTime = t;
  }, [frame, det, render]);

  function play() {
    const v = videoRef.current!;
    if (!v.paused) {
      v.pause();
      cancelAnimationFrame(playRaf.current);
      return;
    }
    v.play();
    const loop = () => {
      if (v.paused) return;
      setFrame(Math.min(det!.frameCount - 1, Math.floor(v.currentTime * det!.fps)));
      playRaf.current = requestAnimationFrame(loop);
    };
    loop();
  }

  function clickCanvas(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!det) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * det.width, y = ((e.clientY - r.top) / r.height) * det.height;
    const hit = (det.frames[frame] ?? [])
      .map((d) => ({ d, dist: Math.hypot((d.x - x) / d.w, (d.y - y) / d.h) }))
      .filter((h) => h.dist < 0.7)
      .sort((a, b) => a.dist - b.dist)[0];
    setSel(hit ? hit.d.track! : null);
  }

  function assign(track: number, slot: number) {
    setMarks((m) => (m ? { ...m, slots: { ...m.slots, [track]: slot } } : m));
    setDirty(true);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === "ArrowRight") setFrame((f) => Math.min((det?.frameCount ?? 1) - 1, f + (e.shiftKey ? 10 : 1)));
      if (e.key === "ArrowLeft") setFrame((f) => Math.max(0, f - (e.shiftKey ? 10 : 1)));
      if (sel != null && /^[1-5]$/.test(e.key)) assign(sel, Number(e.key) - 1);
      if (sel != null && (e.key === "0" || e.key === "x")) assign(sel, -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [det, sel]);

  async function save() {
    if (!marks || !positions) return;
    const r = await fetch("/api/admin/marcar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ marks, positions }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      setDirty(false);
      setMsg("Guardado en public/demo/positions.json y marks.json");
    } else {
      setMsg(j.error ?? "No se pudo guardar");
    }
  }
  function download() {
    for (const [name, data] of [["positions.json", positions], ["marks.json", marks]] as const) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
      a.download = name;
      a.click();
    }
  }

  if (!det || !marks || !positions) return <main className="p-10 text-white">Cargando detecciones…</main>;
  const selInfo = trackInfo.find((t) => t.id === sel);
  const visibleTracks = trackInfo.filter((t) => showAll || t.count >= MIN_TRACK_FRAMES || (marks.slots[t.id] ?? -1) >= 0);

  return (
    <main className="min-h-dvh bg-slate-900 p-4 text-slate-100">
      <div className="mb-3 flex items-center gap-4">
        <Link href="/admin" className="text-sm underline">← Panel</Link>
        <h1 className="font-display text-xl font-bold">Marcado del video · arbol_christmas.mp4</h1>
        <span className="text-sm text-slate-400">
          {positions.slots} puestos · máx. {maxSimultaneous(positions)} a la vez · {positions.frames.filter((f) => f.length).length}/{det.frameCount} cuadros con caras
        </span>
      </div>
      <div className="flex flex-wrap gap-4">
        <div>
          <video ref={videoRef} src="/demo/arbol_christmas.mp4" muted preload="auto" className="hidden" onSeeked={render} onLoadedData={render} onTimeUpdate={render} />
          <canvas ref={canvasRef} width={det.width * SCALE} height={det.height * SCALE} onClick={clickCanvas} className="cursor-crosshair rounded-lg bg-black" />
          <div className="mt-2 flex items-center gap-2">
            <button onClick={() => setFrame((f) => Math.max(0, f - 1))} className="rounded bg-slate-700 px-3 py-1">◀</button>
            <button onClick={play} className="rounded bg-slate-700 px-3 py-1">▶ / ❚❚</button>
            <button onClick={() => setFrame((f) => Math.min(det.frameCount - 1, f + 1))} className="rounded bg-slate-700 px-3 py-1">▶</button>
            <input type="range" min={0} max={det.frameCount - 1} value={frame} onChange={(e) => setFrame(Number(e.target.value))} className="flex-1" />
            <span className="w-28 text-right font-mono text-sm">#{frame} · {(frame / det.fps).toFixed(2)}s</span>
          </div>
          {/* línea de tiempo por puesto */}
          <div className="mt-2 space-y-1">
            {Array.from({ length: 5 }, (_, s) => (
              <div key={s} className="relative h-3 rounded bg-slate-800" title={`Puesto ${s + 1}`}>
                {positions.frames.map((f, fi) =>
                  f.some((e) => e.slot === s) ? (
                    <span key={fi} className="absolute top-0 h-3" style={{ left: `${(fi / det.frameCount) * 100}%`, width: `${100 / det.frameCount + 0.05}%`, background: COLORS[s] }} />
                  ) : null,
                )}
                <span className="absolute top-0 h-3 w-0.5 bg-white" style={{ left: `${(frame / det.frameCount) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-1"><input type="checkbox" checked={preview} onChange={(e) => setPreview(e.target.checked)} /> Ver resultado (con interpolación)</label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Mostrar tramos cortos / ocultos</label>
            <button onClick={() => { setMarks(autoAssign(det)); setDirty(true); }} className="rounded bg-slate-700 px-3 py-1">Rehacer auto-asignación</button>
            <button onClick={save} className={`rounded px-3 py-1 font-semibold ${dirty ? "bg-amber-500 text-black" : "bg-emerald-600"}`}>Guardar</button>
            <button onClick={download} className="rounded bg-slate-700 px-3 py-1">Descargar JSON</button>
            {msg && <span className="text-emerald-300">{msg}</span>}
          </div>
          <p className="mt-2 max-w-[960px] text-xs text-slate-400">
            Clic en un óvalo para elegir su tramo · teclas 1–5 asignan el puesto · 0 o X lo marca como falso positivo · ←/→ cuadro a cuadro (Shift: 10).
            Los huecos de hasta {marks.maxGap ?? 8} cuadros dentro de un mismo puesto se rellenan por interpolación.
          </p>
        </div>

        <aside className="w-[340px] space-y-3">
          <div className="rounded-lg bg-slate-800 p-3">
            <p className="text-sm font-semibold">Tramo seleccionado</p>
            {selInfo ? (
              <>
                <p className="mt-1 text-sm text-slate-300">
                  #{selInfo.id} · cuadros {selInfo.start}–{selInfo.end} ({selInfo.count}) · ancho medio {Math.round(selInfo.w / selInfo.count)} px
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {[0, 1, 2, 3, 4].map((s) => (
                    <button key={s} onClick={() => assign(selInfo.id, s)} className="rounded px-3 py-1 font-semibold text-black"
                      style={{ background: COLORS[s], outline: marks.slots[selInfo.id] === s ? "3px solid white" : "none" }}>
                      P{s + 1}
                    </button>
                  ))}
                  <button onClick={() => assign(selInfo.id, -1)} className="rounded bg-slate-600 px-3 py-1">Falso positivo</button>
                </div>
                <button onClick={() => setFrame(selInfo.start)} className="mt-2 text-xs underline">Ir al inicio del tramo</button>
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-400">Haz clic en un óvalo del video.</p>
            )}
          </div>
          <div className="max-h-[560px] overflow-auto rounded-lg bg-slate-800 p-2 text-sm">
            <table className="w-full">
              <thead className="text-left text-xs text-slate-400">
                <tr><th>Tramo</th><th>Cuadros</th><th>Puesto</th></tr>
              </thead>
              <tbody>
                {visibleTracks.map((t) => {
                  const s = marks.slots[t.id] ?? -1;
                  return (
                    <tr key={t.id} onClick={() => { setSel(t.id); setFrame(t.start + Math.floor((t.end - t.start) / 2)); }}
                      className={`cursor-pointer ${sel === t.id ? "bg-slate-600" : "hover:bg-slate-700"}`}>
                      <td>#{t.id}</td>
                      <td>{t.start}–{t.end} <span className="text-slate-500">({t.count})</span></td>
                      <td style={{ color: s >= 0 ? COLORS[s] : undefined }}>{s >= 0 ? `P${s + 1}` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </aside>
      </div>
    </main>
  );
}
