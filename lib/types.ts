export type RoomStatus = "setup" | "open" | "playing" | "done";
export type Room = {
  id: string;
  code: string;
  size: number;
  scene: string;
  variant: number;
  status: RoomStatus;
  play_started_at: string | null;
  created_at: string;
};
export type ParticipantStatus = "joined" | "ready";
export type Participant = {
  id: string;
  room_id: string;
  slot: number;
  name: string;
  face_path: string | null;
  mouth_line: number | null;
  status: ParticipantStatus;
  created_at: string;
  face_url?: string | null; // URL firmada (la agrega el servidor)
};
export type RoomState = { room: Room | null; participants: Participant[] };

// Recorte de la cara: rectángulo con margen alrededor del óvalo que marcó la persona.
// 512×640 para que los primeros planos no se vean borrosos (las fotos viejas de 256×320 se amplían al cargar).
export const FACE_W = 512;
export const FACE_H = 640;
export const FACE_MARGIN = 1.18; // el óvalo ocupa 1/FACE_MARGIN del recorte

export type Det = { x: number; y: number; w: number; h: number; rot: number; poly: number[][]; track?: number; score?: number };
export type Detections = {
  fps: number;
  width: number;
  height: number;
  frameCount: number;
  frames: Det[][];
  tracks: { id: number; start: number; end: number; count: number }[];
};
export type Marks = { slots: Record<string, number>; maxGap?: number; cuts?: number[] /* inicio de cada toma */ };
export type SlotPos = { slot: number; x: number; y: number; w: number; h: number; rot: number; poly: number[][]; interp?: boolean; hat?: number /* inclinación del gorro (grados) */; z?: number /* orden: más alto = adelante */; hidden?: boolean /* tapado por otro duende */; a?: number /* opacidad (< 1 al aparecer u ocultarse dentro de una toma) */; k?: number /* luz de la toma (< 1 = escena más oscura) */ };
export type Positions = { fps: number; width: number; height: number; slots: number; frameCount: number; frames: SlotPos[][] };
