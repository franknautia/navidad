"use client";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { direccionCelular, enlaceCelular } from "@/lib/site";
import { CODIGO_MANDO, MANDO, canalMando, esPulso, limpiaBotones, nuevoCodigoMando, ocupar, sinBotones, vigente, type Botones, type EstadoMando, type JuegoArcade, type Pulso, type Puesto } from "./mando";

type Resumen = Pick<EstadoMando, "fase" | "puntos" | "dato" | "ranking">;

function codigoDeLaPantalla() {
  try {
    const c = sessionStorage.getItem("arcade-mando");
    if (c && CODIGO_MANDO.test(c)) return c;
    const n = nuevoCodigoMando();
    sessionStorage.setItem("arcade-mando", n);
    return n;
  } catch {
    return nuevoCodigoMando();
  }
}

/**
 * Lado de la pantalla grande: abre la sala del control, reparte el puesto (un celular a la vez)
 * y deja en `botones` lo que ese celular tiene apretado. Las pulsaciones sueltas llegan por `alPulso`.
 * Con `activo` en falso no abre sala ni código (el juego ya está abierto en un celular).
 * `alNombre` recibe el nombre para el ranking escrito en el celular (null = omitir).
 * El código se conserva al pasar de un juego al otro, así el mismo celular sigue conectado.
 */
export function useMando(juego: JuegoArcade, alPulso: (k: Pulso) => void, resumen: () => Resumen, activo = true, alNombre?: (nombre: string | null) => void) {
  const [codigo, setCodigo] = useState("");
  const [conectado, setConectado] = useState(false);
  const botones = useRef<Botones>(sinBotones());
  const cb = useRef({ alPulso, resumen, alNombre });
  cb.current = { alPulso, resumen, alNombre };

  useEffect(() => { setCodigo(activo ? codigoDeLaPantalla() : ""); }, [activo]);

  useEffect(() => {
    if (!codigo) return;
    const sb = supabaseBrowser();
    const ch = sb.channel(canalMando(codigo), { config: { broadcast: { self: false, ack: false } } });
    let puesto: Puesto = null, ultimaEntrada = 0, ultimo = "";
    const estado = (): EstadoMando => ({ codigo, juego, jugador: puesto?.id ?? null, ...cb.current.resumen() });
    const emitir = () => { ch.send({ type: "broadcast", event: "state", payload: estado() }); };
    const fijar = (p: Puesto) => {
      const cambia = (p?.id ?? null) !== (puesto?.id ?? null);
      puesto = p;
      if (cambia) { botones.current = sinBotones(); setConectado(!!p); emitir(); }
    };
    const suyo = (m: { [k: string]: unknown }) => !!puesto && (m.payload as { id?: unknown } | undefined)?.id === puesto.id;

    ch.on("broadcast", { event: "join" }, (m) => { fijar(ocupar(puesto, String(m.payload?.id ?? ""), Date.now())); emitir(); });
    ch.on("broadcast", { event: "input" }, (m) => {
      if (!suyo(m)) return;
      puesto!.visto = ultimaEntrada = Date.now();
      botones.current = limpiaBotones(m.payload?.b);
    });
    ch.on("broadcast", { event: "pulse" }, (m) => {
      if (!suyo(m) || !esPulso(m.payload?.k)) return;
      puesto!.visto = Date.now();
      cb.current.alPulso(m.payload.k);
    });
    ch.on("broadcast", { event: "name" }, (m) => {
      if (!suyo(m)) return;
      puesto!.visto = Date.now();
      cb.current.alNombre?.(typeof m.payload?.nombre === "string" ? m.payload.nombre.slice(0, 40) : null);
    });
    ch.on("broadcast", { event: "leave" }, (m) => { if (suyo(m)) fijar(null); });
    ch.subscribe((st) => { if (st === "SUBSCRIBED") emitir(); });

    let n = 0;
    const iv = setInterval(() => {
      const ahora = Date.now();
      fijar(vigente(puesto, ahora));
      if (ahora - ultimaEntrada > MANDO.sueltaSolo) botones.current = sinBotones();
      const e = estado(), firma = `${e.fase}|${e.puntos}|${e.dato}|${JSON.stringify(e.ranking ?? "")}`;
      if (firma !== ultimo || ++n % 2 === 0) { ultimo = firma; emitir(); }
    }, 250);

    return () => {
      clearInterval(iv);
      botones.current = sinBotones();
      setConectado(false);
      Promise.resolve(ch.send({ type: "broadcast", event: "state", payload: { ...estado(), fase: "cerrada", jugador: null } })).finally(() => sb.removeChannel(ch));
    };
  }, [codigo, juego]);

  return { codigo, conectado, botones, link: codigo ? enlaceCelular("mando", codigo) : "", host: direccionCelular("mando") };
}
export type Mando = ReturnType<typeof useMando>;
