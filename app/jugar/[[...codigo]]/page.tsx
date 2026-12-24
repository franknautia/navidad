"use client";
import { useParams } from "next/navigation";
import { JugarCelular } from "@/components/celular/JugarCelular";

export default function Jugar() {
  const params = useParams<{ codigo?: string[] }>();
  return <JugarCelular codigoInicial={decodeURIComponent(params.codigo?.[0] ?? "")} />;
}
