import type { Metadata, Viewport } from "next";
import { Poppins, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const source = Source_Sans_3({ variable: "--font-source", subsets: ["latin"], weight: ["400", "600", "700"] });
const BASE = process.env.NEXT_PUBLIC_BASE ?? "";

const TITULO = "Feliz Navidad de Nautia · Juegos";
const TEXTO = "Juegos navideños de Nautia: juega en la pantalla y usa tu celular como control.";
const SITIO = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}${BASE}`;
/** Vista previa al compartir el enlace. La imagen lleva el logo y se arma en el servidor (ver README). */
const IMAGEN = { url: `${SITIO}/compartir.jpg`, width: 1200, height: 630, type: "image/jpeg", alt: "¡Feliz Navidad! Papá Noel en su trineo y dos duendes en un pueblo nevado" };

export const metadata: Metadata = {
  title: TITULO,
  description: TEXTO,
  openGraph: { type: "website", siteName: "Nautia", locale: "es_PE", url: `${SITIO}/`, title: TITULO, description: TEXTO, images: [IMAGEN] },
  twitter: { card: "summary_large_image", title: TITULO, description: TEXTO, images: [IMAGEN.url] },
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
