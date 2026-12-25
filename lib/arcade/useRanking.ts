"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { MARCA } from "@/lib/marca";
import type { JuegoArcade } from "./mando";
import { MOTIVOS, avisoGuardado, entraAlRanking, faltaron, limpiaNombreRanking, limpiaTop, type Fila, type Partida, type PasoRanking } from "./ranking";

const ESPERA = 8000;
/** Tras terminar, un momento sin aceptar «empezar»: quien venía saltando no se salta el resultado. */
const RESPIRO = 1200;

async function llamar(fn: string, args: Record<string, unknown>): Promise<unknown> {
  const reloj = new Promise<never>((_, no) => setTimeout(() => no(new Error("sin respuesta")), ESPERA));
  const { data, error } = await Promise.race([supabaseBrowser().rpc(fn, args), reloj]);
  if (error) throw new Error(error.message);
  return data;
}
const pedirTop = async (juego: JuegoArcade) => limpiaTop(await llamar("arcade_ranking", { p_juego: juego }));

type Estado = { paso: PasoRanking; top: Fila[]; puesto: number; aviso: string; error: string };
const NADA: Estado = { paso: "nada", top: [], puesto: 0, aviso: "", error: "" };

/** Ranking al terminar una partida: mira si el puntaje entra, pide el nombre y lo guarda. */
export function useRanking(juego: JuegoArcade) {
  const [est, setEst] = useState<Estado>(NADA);
  const ref = useRef({ est: NADA, partida: null as Partida | null, vez: 0, desde: 0 });
  const poner = useCallback((e: Estado) => { ref.current.est = e; setEst(e); }, []);

  const abrir = useCallback((partida: Partida) => {
    if (!MARCA.nautia) return;
    const vez = ++ref.current.vez;
    ref.current.partida = partida; ref.current.desde = Date.now();
    poner({ ...NADA, paso: "cargando" });
    pedirTop(juego).then((top) => {
      if (vez !== ref.current.vez) return;
      const entra = entraAlRanking(top, partida.puntos), n = faltaron(top, partida.puntos);
      poner({ ...NADA, top, paso: entra ? "pide" : "listo", aviso: entra ? "" : partida.puntos <= 0 ? "Suma puntos para entrar al ranking." : `Te ${n === 1 ? "faltó 1 punto" : `faltaron ${n} puntos`} para entrar al ranking.` });
    }).catch(() => { if (vez === ref.current.vez) poner({ ...NADA, paso: "falla" }); });
  }, [juego, poner]);

  const cerrar = useCallback(() => { ref.current.vez++; ref.current.partida = null; poner(NADA); }, [poner]);

  const guardar = useCallback((texto: string) => {
    const { est: e, partida: p, vez } = ref.current;
    if (e.paso !== "pide" || !p) return;
    const nombre = limpiaNombreRanking(texto).trim();
    if (!nombre) { poner({ ...e, error: MOTIVOS.vacio }); return; }
    poner({ ...e, paso: "guardando", error: "" });
    llamar("arcade_guardar", { p_juego: juego, p_nombre: nombre, p_puntos: p.puntos, p_a: p.a, p_b: p.b, p_segundos: p.segundos }).then((v) => {
      if (vez !== ref.current.vez) return;
      const r = (v ?? {}) as { ok?: boolean; motivo?: string; puesto?: number; mejor?: number; top?: unknown };
      if (r.ok) poner({ paso: "listo", top: limpiaTop(r.top), puesto: Number(r.puesto), aviso: avisoGuardado(Number(r.puesto), Number(r.mejor), p.puntos), error: "" });
      else if (r.motivo === "datos") poner({ ...e, paso: "listo", aviso: MOTIVOS.datos, error: "" });
      else poner({ ...e, error: MOTIVOS[r.motivo ?? ""] ?? MOTIVOS.red });
    }).catch(() => { if (vez === ref.current.vez) poner({ ...e, error: MOTIVOS.red }); });
  }, [juego, poner]);

  const omitir = useCallback(() => { const e = ref.current.est; if (e.paso === "pide") poner({ ...e, paso: "listo", error: "" }); }, [poner]);

  /** Mientras se pide el nombre (y justo al terminar), el teclado y el control no empiezan otra partida. */
  const ocupado = useCallback(() => { const { est: e, desde } = ref.current; return e.paso === "pide" || e.paso === "guardando" || (e.paso !== "nada" && Date.now() - desde < RESPIRO); }, []);
  const resumen = useCallback(() => { const e = ref.current.est; return e.paso === "nada" ? undefined : { paso: e.paso, error: e.error, aviso: e.aviso }; }, []);

  return { ...est, activo: MARCA.nautia, abrir, cerrar, guardar, omitir, ocupado, resumen };
}
export type Ranking = ReturnType<typeof useRanking>;

/** Primeros puestos de hoy para la portada; se renueva cada 30 s mientras la página está a la vista. */
export function useTopHoy(juego: JuegoArcade, cuantos = 3): Fila[] {
  const [top, setTop] = useState<Fila[]>([]);
  useEffect(() => {
    if (!MARCA.nautia) return;
    let vivo = true;
    const f = () => { if (!document.hidden) pedirTop(juego).then((t) => { if (vivo) setTop(t.slice(0, cuantos)); }).catch(() => {}); };
    f();
    const iv = setInterval(f, 30000);
    document.addEventListener("visibilitychange", f);
    return () => { vivo = false; clearInterval(iv); document.removeEventListener("visibilitychange", f); };
  }, [juego, cuantos]);
  return top;
}

/** Último nombre usado en este celular. En la pantalla grande no se recuerda: ahí juega gente distinta. */
export const nombreGuardado = () => { try { return limpiaNombreRanking(localStorage.getItem("arcade:nombre")); } catch { return ""; } };
export const recordarNombre = (n: string) => { try { localStorage.setItem("arcade:nombre", limpiaNombreRanking(n).trim()); } catch {} };
