"use client";
import { useRouter } from "next/navigation";
import { Stage, useStageScale } from "@/components/navidad/Stage";
import { Juego } from "@/components/pantalla/Juego";

/** «Atrapa la Navidad» en la pantalla: cada vez que se abre crea una sesión nueva con su propio código. */
export default function Atrapa() {
  const scale = useStageScale();
  const router = useRouter();
  return (
    <Stage scale={scale}>
      <Juego scale={scale} onSalir={() => router.push("/")} />
    </Stage>
  );
}
