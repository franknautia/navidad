"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "./supabase-browser";
import type { RoomState } from "./types";

/** Estado de una sala (por código, o la sala actual) que se actualiza en tiempo real. */
export function useRoom(code: string | null) {
  const [state, setState] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const roomId = state?.room?.id ?? null;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    let r: Response;
    try {
      r = await fetch(code ? `/api/rooms/${encodeURIComponent(code)}` : "/api/rooms/current", { cache: "no-store" });
    } catch {
      setError("Sin conexión"); // se conserva lo último que se sabía; el respaldo de 15 s vuelve a intentar
      return;
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      setError(j.error ?? "Error");
      // «Sala actual» (pantalla y panel): un fallo pasajero no es «no hay sala»; se conserva el último estado bueno.
      if (code) setState({ room: null, participants: [] });
      return;
    }
    setError(null);
    setState(j);
  }, [code]);

  const soon = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(refresh, 150);
  }, [refresh]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const sb = supabaseBrowser();
    const ch = sb.channel(`room-${roomId ?? "any"}-${Math.random().toString(36).slice(2)}`);
    ch.on("postgres_changes", { event: "*", schema: "public", table: "rooms" }, soon);
    if (roomId) ch.on("postgres_changes", { event: "*", schema: "public", table: "participants", filter: `room_id=eq.${roomId}` }, soon);
    ch.subscribe();
    // respaldo por si Realtime se corta
    const iv = setInterval(refresh, 15000);
    return () => {
      clearInterval(iv);
      sb.removeChannel(ch);
    };
  }, [roomId, soon, refresh]);

  return { state, error, refresh };
}
