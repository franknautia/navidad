import type { Metadata, Viewport } from "next";
import { Poppins, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const source = Source_Sans_3({ variable: "--font-source", subsets: ["latin"], weight: ["400", "600", "700"] });
const BASE = process.env.NEXT_PUBLIC_BASE ?? "";

export const metadata: Metadata = {
  title: "Feliz Navidad de Nautia · Juegos",
  description: "Juegos navideños de Nautia: juega en la pantalla y usa tu celular como control.",
  icons: { icon: `${BASE}/favicon.ico` },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#00382E" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${poppins.variable} ${source.variable} antialiased`}>{children}</body>
    </html>
  );
}
