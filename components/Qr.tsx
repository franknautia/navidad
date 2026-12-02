"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function Qr({ text, size = 260, className = "" }: { text: string; size?: number; className?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(text, { type: "svg", margin: 1, color: { dark: "#0d2160", light: "#ffffff" }, errorCorrectionLevel: "M" }).then(setSvg);
  }, [text]);
  return <div className={className} style={{ width: size, height: size }} role="img" aria-label={`Código QR: ${text}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
