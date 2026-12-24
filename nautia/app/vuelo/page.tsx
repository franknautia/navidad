import type { Metadata } from "next";
import { VueloJuego } from "@/components/arcade/VueloJuego";

export const metadata: Metadata = { title: "Vuelo de Papá Noel · Navidad Nautia" };

export default function Page() {
  return <VueloJuego />;
}
