import type { Metadata } from "next";
import { RenoJuego } from "@/components/arcade/RenoJuego";

export const metadata: Metadata = { title: "Reno saltarín · Navidad Nautia" };

export default function Page() {
  return <RenoJuego />;
}
