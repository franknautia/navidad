"use client";
import { useParams } from "next/navigation";
import { MandoCelular } from "@/components/celular/MandoCelular";

export default function MandoPage() {
  const params = useParams<{ codigo?: string[] }>();
  return <MandoCelular codigoInicial={decodeURIComponent(params.codigo?.[0] ?? "")} />;
}
