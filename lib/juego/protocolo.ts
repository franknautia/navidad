import type { Resumen } from "./motor";
import { arreglaCodigoDe, nuevoCodigoDe, patronDe } from "../codigo";

/** Mensajes por el canal de tiempo real `sala:[codigo]` (Supabase Realtime, sin base de datos). */
export const canalDe = (codigo: string) => `sala:${codigo}`;
export const CODIGO = patronDe("NAV");
export const nuevoCodigo = (rnd?: () => number) => nuevoCodigoDe("NAV", rnd);
export const arreglaCodigo = (v: string) => arreglaCodigoDe("NAV", v);

export const limpiaNombre = (s: unknown) =>
  String(s ?? "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 12);

export type Fase = "sala" | "cuenta" | "partida" | "final" | "cerrada";

export interface JugadorEstado {
  id: string;
  nombre: string;
  listo: boolean;
  conectado: boolean;
  revancha: boolean;
  puntos: number;
  /** Posición del duende de 0 (izquierda) a 1 (derecha). */
  x: number;
  congelado: boolean;
  resumen: Resumen;
}

/** Pantalla → celulares, 5 veces por segundo y en cada cambio. */
export interface Estado {
  codigo: string;
  fase: Fase;
  /** Segundos de cuenta regresiva (3, 2, 1) o segundos que quedan de partida. */
  cuenta: number;
  queda: number;
  jugadores: [JugadorEstado | null, JugadorEstado | null];
  /** Celulares en espera porque la sala está llena. */
  espera: string[];
  /** La pantalla grande está preguntando «¿Salir del juego?»: la partida no avanza. */
  pausa?: boolean;
  /** Solo en el resultado: 0, 1 o null si es empate. */
  ganador?: 0 | 1 | null;
}

/** Pantalla → celular: atrapó (+n), golpe (−n) o congelado. */
export interface Aviso { id: string; clase: "atrapa" | "golpe" | "congela"; puntos: number }

/** Celular → pantalla. `join` también sirve de latido cada 2 s. */
export interface Entrar { id: string }
export interface Listo { id: string; nombre: string }
export interface Boton { id: string; dir: -1 | 0 | 1 }
