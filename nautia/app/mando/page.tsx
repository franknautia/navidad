"use client";
import { MandoCelular } from "@/components/celular/MandoCelular";
import { useCodigoDelEnlace } from "../codigo";

export default function Mando() {
  const codigo = useCodigoDelEnlace();
  return codigo === null ? null : <MandoCelular codigoInicial={codigo} />;
}
