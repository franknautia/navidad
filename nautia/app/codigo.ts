"use client";
import { useEffect, useState } from "react";

/** Código de la sesión que trae el enlace del QR (`?c=NAV-7K3M9`). `null` hasta leerlo en el navegador. */
export function useCodigoDelEnlace(): string | null {
  const [codigo, setCodigo] = useState<string | null>(null);
  useEffect(() => { setCodigo(new URLSearchParams(window.location.search).get("c") ?? ""); }, []);
  return codigo;
}
