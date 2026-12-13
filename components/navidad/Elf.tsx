type Move = "balanceo" | "salto" | "giro" | "zapateo" | "brazos" | "robot";

/** Duende ilustrado de las maquetas (cara dibujada; no usa fotos). */
export function Elf({
  size = 200, move = "balanceo", bpm = 100, dance = true, suit = "#1D50DB", hat = "#C93A3A", skin = "#E9B48F",
  face = "foto", pose = "arriba", frozen = false,
}: {
  size?: number; move?: Move; bpm?: number; dance?: boolean; suit?: string; hat?: string; skin?: string;
  face?: "foto" | "marcador"; pose?: "arriba" | "abajo" | "saludo"; frozen?: boolean;
}) {
  const beat = 60 / bpm;
  const up = { l: "M70 186 Q46 170 40 142", r: "M130 186 Q154 170 160 142", hl: [40, 136], hr: [160, 136] };
  const down = { l: "M70 186 Q50 205 46 232", r: "M130 186 Q150 205 154 232", hl: [46, 237], hr: [154, 237] };
  const L = dance ? down : pose === "arriba" ? up : down;
  const R = dance ? down : pose === "abajo" ? down : up;
  const M = ({
    balanceo: { d: beat, a: "s", sync: false }, salto: { d: beat, a: "b", sync: true },
    giro: { d: beat * 4, a: "s", sync: true }, zapateo: { d: beat * 2, a: "s", sync: false },
    brazos: { d: beat, a: "b", sync: false }, robot: { d: beat * 2, a: "r", sync: false },
  } as const)[move];
  const arm = (side: "l" | "r", delay: number): React.SVGProps<SVGGElement> =>
    dance ? { className: `nv-arm nv-arm${side.toUpperCase()} nv-a-${M.a}${side}`, style: { animationDuration: `${beat}s`, animationDelay: `${delay}s` } } : {};
  return (
    <div
      className={`${dance ? `nv-mv nv-m-${move}` : ""} ${frozen ? "nv-hielo" : ""}`}
      style={{ width: size, height: Math.round(size * 1.5), animationDuration: `${M.d}s` }}
    >
      <svg viewBox="0 0 200 300" width="100%" height="100%" aria-hidden="true">
        <ellipse cx="100" cy="292" rx="56" ry="6" fill="#081540" opacity="0.25" />
        <path d="M88 246 L82 278" stroke="#FFFFFF" strokeWidth="13" strokeLinecap="round" />
        <path d="M88 246 L82 278" stroke="#C93A3A" strokeWidth="13" strokeDasharray="5 5" />
        <path d="M112 246 L119 278" stroke="#FFFFFF" strokeWidth="13" strokeLinecap="round" />
        <path d="M112 246 L119 278" stroke="#C93A3A" strokeWidth="13" strokeDasharray="5 5" />
        <path d="M92 280 L72 278 Q58 278 54 268 Q62 274 68 270 Q78 290 92 290 Z" fill={hat} />
        <circle cx="54" cy="267" r="4.5" fill="#E2BC6F" />
        <path d="M110 280 L130 278 Q144 278 148 268 Q140 274 134 270 Q124 290 110 290 Z" fill={hat} />
        <circle cx="148" cy="267" r="4.5" fill="#E2BC6F" />
        <g {...arm("l", 0)}>
          <path d={L.l} stroke={suit} strokeWidth="15" strokeLinecap="round" fill="none" />
          <circle cx={L.hl[0]} cy={L.hl[1]} r="10" fill="#FFFFFF" />
          <circle cx={L.hl[0]} cy={L.hl[1]} r="6.5" fill={skin} />
        </g>
        <g {...arm("r", M.sync ? 0 : -beat)}>
          <path d={R.r} stroke={suit} strokeWidth="15" strokeLinecap="round" fill="none" />
          <circle cx={R.hr[0]} cy={R.hr[1]} r="10" fill="#FFFFFF" />
          <circle cx={R.hr[0]} cy={R.hr[1]} r="6.5" fill={skin} />
        </g>
        <rect x="66" y="172" width="68" height="78" rx="22" fill={suit} />
        <path d="M118 176 Q134 182 134 200 L134 228 Q134 248 112 250 Q126 228 118 176 Z" fill="#081540" opacity="0.2" />
        <path d="M66 238 Q100 252 134 238 L134 244 Q134 252 120 252 L80 252 Q66 252 66 244 Z" fill="#FFFFFF" />
        <circle cx="100" cy="198" r="3.5" fill="#E2BC6F" />
        <circle cx="100" cy="210" r="3.5" fill="#E2BC6F" />
        <rect x="66" y="220" width="68" height="11" fill="#0D2160" />
        <rect x="91" y="218" width="18" height="15" rx="3" fill="#E2BC6F" />
        <rect x="96" y="222" width="8" height="7" rx="1.5" fill="#0D2160" />
        <path d="M62 171 L76 188 L88 172 L100 190 L112 172 L124 188 L138 171 Z" fill="#C93A3A" />
        <circle cx="76" cy="190" r="4" fill="#E2BC6F" />
        <circle cx="100" cy="192" r="4" fill="#E2BC6F" />
        <circle cx="124" cy="190" r="4" fill="#E2BC6F" />
        <path d="M64 128 L32 108 L62 152 Z" fill={skin} />
        <path d="M60 130 L42 118 L59 142 Z" fill="#E8A08A" opacity="0.6" />
        <path d="M136 128 L168 108 L138 152 Z" fill={skin} />
        <path d="M140 130 L158 118 L141 142 Z" fill="#E8A08A" opacity="0.6" />
        <circle cx="100" cy="132" r="40" fill={skin} />
        {face === "foto" ? (
          <g>
            <path d="M62 122 Q68 90 100 88 Q132 90 138 122 Q122 106 100 108 Q78 106 62 122 Z" fill="#3B2A22" />
            <path d="M80 118 Q86 114 92 117" stroke="#3B2A22" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M108 117 Q114 114 120 118" stroke="#3B2A22" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <circle cx="86" cy="128" r="4.5" fill="#232838" />
            <circle cx="114" cy="128" r="4.5" fill="#232838" />
            <circle cx="87.5" cy="126.5" r="1.4" fill="#FFFFFF" />
            <circle cx="115.5" cy="126.5" r="1.4" fill="#FFFFFF" />
            <circle cx="100" cy="138" r="3.5" fill="#E8A08A" />
            <circle cx="78" cy="145" r="7" fill="#E8A08A" opacity="0.55" />
            <circle cx="122" cy="145" r="7" fill="#E8A08A" opacity="0.55" />
            <path d="M86 149 Q100 162 114 149" stroke="#232838" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <circle cx="100" cy="132" r="39" fill="#EEF3FE" stroke="#4A73E6" strokeWidth="3" strokeDasharray="7 6" />
            <text x="100" y="140" textAnchor="middle" fontSize="40" fontWeight="800" fill="#1D50DB" style={{ fontFamily: "var(--font-poppins), sans-serif" }}>?</text>
          </g>
        )}
        <path d="M58 100 Q70 40 120 22 Q150 14 170 30 Q140 36 136 62 L142 100 Z" fill={hat} />
        <path d="M120 22 Q150 14 170 30 Q140 36 136 62 L142 100 L118 100 Q124 60 120 22 Z" fill="#081540" opacity="0.22" />
        <path d="M86 66 Q104 46 132 40" stroke="#E2BC6F" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="170" cy="30" r="11" fill="#FFFFFF" />
        <circle cx="167" cy="27" r="4" fill="#EEF3FE" />
        <rect x="54" y="92" width="92" height="17" rx="8.5" fill="#FFFFFF" />
        <path d="M66 96 Q58 86 70 84 Q74 92 66 96 Z" fill="#2A7048" />
        <path d="M66 96 Q76 90 82 98 Q72 102 66 96 Z" fill="#2A7048" />
        <circle cx="64" cy="98" r="3.5" fill="#C93A3A" />
        <circle cx="70" cy="101" r="3.5" fill="#C93A3A" />
      </svg>
    </div>
  );
}
