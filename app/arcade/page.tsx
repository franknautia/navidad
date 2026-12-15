import type { Metadata } from "next";
import { ArcadeMenu } from "@/components/arcade/ArcadeMenu";

export const metadata: Metadata = { title: "Juegos arcade · Navidad USIL" };

export default function Page() {
  return <ArcadeMenu />;
}
