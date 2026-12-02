"use client";
import { useEffect, useState } from "react";

export function Snow({ count = 40 }: { count?: number }) {
  const [flakes, setFlakes] = useState<React.CSSProperties[]>([]);
  useEffect(() => {
    setFlakes(
      Array.from({ length: count }, () => {
        const s = 2 + Math.random() * 5;
        return {
          left: `${Math.random() * 100}%`, width: s, height: s,
          animationDuration: `${6 + Math.random() * 10}s`, animationDelay: `${-Math.random() * 16}s`,
          ["--dx" as string]: `${(Math.random() - 0.5) * 80}px`,
        } as React.CSSProperties;
      }),
    );
  }, [count]);
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((st, i) => <i key={i} style={st} />)}
    </div>
  );
}

const LIGHTS = ["#f5d27a", "#c93a3a", "#58c285", "#5b8cff"];
export function Garland({ n = 12 }: { n?: number }) {
  return (
    <div className="garland" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <b key={i} style={{ background: LIGHTS[i % 4], animationDelay: `${(i % 5) * 0.3}s`, boxShadow: `0 0 10px ${LIGHTS[i % 4]}` }} />
      ))}
    </div>
  );
}

/** Duende con la cara de la persona (o Nachito si el puesto está libre). */
export function ElfAvatar({ face, size = 96, dim = false, dance = true, label }: { face: string; size?: number; dim?: boolean; dance?: boolean; label?: string }) {
  const w = size, h = size * 1.5;
  return (
    <div className="flex flex-col items-center" style={{ opacity: dim ? 0.5 : 1 }}>
      <div className={dance ? "bob" : ""} style={{ width: w, height: h, position: "relative" }}>
        <svg viewBox="0 0 100 150" width={w} height={h} aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
          <defs>
            <clipPath id="elf-face"><ellipse cx="50" cy="58" rx="27" ry="32" /></clipPath>
          </defs>
          {/* cuerpo */}
          <path d="M28 92 Q50 84 72 92 L78 128 Q50 136 22 128 Z" fill="#2a7048" />
          <rect x="24" y="118" width="52" height="7" fill="#e2bc6f" />
          <path d="M28 96 L14 112" stroke="#2a7048" strokeWidth="9" strokeLinecap="round" />
          <path d="M72 96 L86 112" stroke="#2a7048" strokeWidth="9" strokeLinecap="round" />
          <circle cx="13" cy="114" r="6" fill="#f2c7a5" /><circle cx="87" cy="114" r="6" fill="#f2c7a5" />
          <path d="M34 128 L32 144 L22 146" stroke="#c93a3a" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M66 128 L68 144 L78 146" stroke="#c93a3a" strokeWidth="8" strokeLinecap="round" fill="none" />
          {/* cara */}
          <image href={face} x="20" y="22" width="60" height="72" preserveAspectRatio="xMidYMid slice" clipPath="url(#elf-face)" />
          {/* gorro */}
          <path d="M20 36 Q50 22 80 36 L86 40 Q50 30 14 40 Z" fill="#c93a3a" />
          <path d="M24 36 Q38 0 72 6 Q84 10 90 22 Q70 14 62 30 Z" fill="#c93a3a" />
          <rect x="16" y="32" width="68" height="9" rx="4" fill="#fff" />
          <circle cx="92" cy="24" r="6" fill="#fff" />
        </svg>
      </div>
      {label != null && (
        <span className="mt-1 rounded-full bg-noche px-3 py-0.5 text-sm font-bold text-white ring-1 ring-white/20">{label}</span>
      )}
    </div>
  );
}

export function UsilLogo({ className = "h-8" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-usil-white.png" alt="USIL" width={1000} height={650} className={`${className} w-auto max-w-none shrink-0 object-contain`} />;
}
