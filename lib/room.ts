import "server-only";
import { supabaseAdmin } from "./supabase-server";
import type { Participant, Room, RoomState } from "./types";

export async function getRoomState(where: { code?: string; current?: boolean }): Promise<RoomState> {
  const sb = supabaseAdmin();
  let q = sb.from("rooms").select("*");
  if (where.code) q = q.eq("code", where.code.toUpperCase());
  else q = q.neq("status", "done");
  const { data: rooms, error } = await q.order("created_at", { ascending: false }).limit(1);
  if (error) throw error;
  const room = (rooms?.[0] as Room) ?? null;
  if (!room) return { room: null, participants: [] };
  const { data: parts, error: e2 } = await sb.from("participants").select("*").eq("room_id", room.id).order("slot");
  if (e2) throw e2;
  const participants = (parts ?? []) as Participant[];
  const paths = participants.map((p) => p.face_path).filter(Boolean) as string[];
  if (paths.length) {
    const { data: signed } = await sb.storage.from("faces").createSignedUrls(paths, 60 * 60 * 6);
    const map = new Map(signed?.map((s) => [s.path, s.signedUrl]) ?? []);
    for (const p of participants) p.face_url = p.face_path ? map.get(p.face_path) ?? null : null;
  }
  return { room, participants };
}

export async function removeParticipants(ids: string[]) {
  if (!ids.length) return;
  const sb = supabaseAdmin();
  const { data } = await sb.from("participants").select("face_path").in("id", ids);
  const paths = (data ?? []).map((d) => d.face_path).filter(Boolean) as string[];
  if (paths.length) await sb.storage.from("faces").remove(paths);
  await sb.from("participants").delete().in("id", ids);
}

export function newRoomCode() {
  return `USIL-${Math.floor(1000 + Math.random() * 9000)}`;
}
