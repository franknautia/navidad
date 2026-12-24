"use client";
import { JugarCelular } from "@/components/celular/JugarCelular";
import { useCodigoDelEnlace } from "../codigo";

export default function Jugar() {
  const codigo = useCodigoDelEnlace();
  return codigo === null ? null : <JugarCelular codigoInicial={codigo} />;
}
