/** Guirnalda de pino con luces y lazos, árbol y pueblo nevado (maquetas del lienzo). */
export function PineGarland({ width = 1600 }: { width?: number }) {
  const W = width;
  const n = Math.max(2, Math.round(W / 80));
  const seg = W / n;
  const top = 8, dip = 30;
  let pine = `M0 ${top}`, tinsel = `M0 ${top + 6}`, bows = "", knots = "";
  const bulbs: React.CSSProperties[] = [];
  const colors = ["#F5D27A", "#E2493F", "#6E95F2", "#58C285", "#FFFFFF"];
  for (let i = 0; i < n; i++) {
    const x0 = i * seg;
    pine += ` Q${(x0 + seg / 2).toFixed(1)} ${top + 2 * dip} ${(x0 + seg).toFixed(1)} ${top}`;
    tinsel += ` Q${(x0 + seg / 2).toFixed(1)} ${top + 6 + 2 * dip - 10} ${(x0 + seg).toFixed(1)} ${top + 6}`;
    [0.25, 0.5, 0.75].forEach((t, k) => {
      const x = x0 + seg * t;
      const y = top + 2 * t * (1 - t) * 2 * dip;
      const c = colors[(i * 3 + k) % colors.length];
      bulbs.push({
        position: "absolute", left: +(x - 5).toFixed(1), top: +(y + 9).toFixed(1), width: 10, height: 14, borderRadius: "50% 50% 45% 45%",
        borderTop: "3px solid #4D5468", boxSizing: "border-box", background: c, boxShadow: `0 0 10px 3px ${c}`,
        animationDelay: `${(((i * 3 + k) * 0.37) % 1.6).toFixed(2)}s`,
      });
    });
    if (i > 0) {
      const x = +x0.toFixed(1), y = top;
      bows += ` M${x - 13} ${y - 7} L${x} ${y} L${x - 13} ${y + 7} Z M${x + 13} ${y - 7} L${x} ${y} L${x + 13} ${y + 7} Z`;
      bows += ` M${x - 2} ${y} L${x - 8} ${y + 18} L${x - 3} ${y + 15} Z M${x + 2} ${y} L${x + 8} ${y + 18} L${x + 3} ${y + 15} Z`;
      knots += ` M${x - 3} ${y} a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0`;
    }
  }
  return (
    <div aria-hidden="true" style={{ position: "relative", width: W, height: 64, pointerEvents: "none" }}>
      <svg width={W} height="64" viewBox={`0 0 ${W} 64`} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={pine} stroke="#143F27" strokeWidth="24" strokeLinecap="round" fill="none" strokeDasharray="1 7" />
        <path d={pine} stroke="#1E5A38" strokeWidth="18" strokeLinecap="round" fill="none" />
        <path d={pine} stroke="#2F7A4E" strokeWidth="14" strokeLinecap="round" fill="none" strokeDasharray="2 6" />
        <path d={pine} stroke="#4E9A6A" strokeWidth="8" strokeLinecap="round" fill="none" strokeDasharray="1 9" />
        <path d={tinsel} stroke="#E2BC6F" strokeWidth="2" fill="none" strokeDasharray="5 3" />
        <path d={bows || "M0 0"} fill="#C93A3A" />
        <path d={knots || "M0 0"} fill="#8F2A2A" />
      </svg>
      {bulbs.map((st, i) => <div key={i} className="nv-bulb" style={st} />)}
    </div>
  );
}

export function Tree({ size = 160 }: { size?: number }) {
  return (
    <div style={{ width: size, height: Math.round((size * 220) / 160) }}>
      <svg viewBox="0 0 160 220" width="100%" height="100%" aria-hidden="true">
        <rect x="70" y="188" width="20" height="26" rx="3" fill="#6B4226" />
        <polygon points="80,62 152,192 8,192" fill="#1E5A38" />
        <polygon points="80,62 152,192 80,192" fill="#143F27" opacity="0.45" />
        <path d="M8 192 Q44 182 80 190 Q116 182 152 192 L150 186 Q116 176 80 184 Q44 176 10 186 Z" fill="#FFFFFF" />
        <polygon points="80,40 136,142 24,142" fill="#2A7048" />
        <polygon points="80,40 136,142 80,142" fill="#143F27" opacity="0.4" />
        <path d="M24 142 Q52 134 80 140 Q108 134 136 142 L134 137 Q108 128 80 134 Q52 128 26 137 Z" fill="#FFFFFF" />
        <polygon points="80,18 118,96 42,96" fill="#33845A" />
        <polygon points="80,18 118,96 80,96" fill="#143F27" opacity="0.35" />
        <path d="M42 96 Q60 90 80 94 Q100 90 118 96 L116 92 Q100 84 80 88 Q60 84 44 92 Z" fill="#FFFFFF" />
        <path d="M28 172 Q80 150 138 176" stroke="#E2BC6F" strokeWidth="2.5" fill="none" />
        <path d="M38 124 Q80 106 126 128" stroke="#E2BC6F" strokeWidth="2.5" fill="none" />
        <path d="M54 80 Q80 68 108 84" stroke="#E2BC6F" strokeWidth="2.5" fill="none" />
        <g className="nv-tw">
          <circle cx="46" cy="168" r="6" fill="#C93A3A" /><circle cx="44" cy="166" r="1.8" fill="#FFFFFF" opacity="0.8" />
          <circle cx="80" cy="160" r="6" fill="#4A73E6" /><circle cx="78" cy="158" r="1.8" fill="#FFFFFF" opacity="0.8" />
          <circle cx="116" cy="170" r="6" fill="#E2BC6F" /><circle cx="114" cy="168" r="1.8" fill="#FFFFFF" opacity="0.8" />
          <circle cx="58" cy="120" r="5" fill="#E2BC6F" />
          <circle cx="102" cy="118" r="5" fill="#C93A3A" />
          <circle cx="80" cy="76" r="4.5" fill="#4A73E6" />
          <circle cx="66" cy="82" r="4" fill="#C93A3A" />
          <circle cx="96" cy="84" r="4" fill="#E2BC6F" />
        </g>
        <circle cx="80" cy="16" r="18" fill="#F5D27A" opacity="0.25" className="nv-tw" />
        <polygon points="80,2 84,12 95,12 86,19 89,30 80,23 71,30 74,19 65,12 76,12" fill="#E2BC6F" />
      </svg>
    </div>
  );
}

/** Pueblo nevado de noche: el escenario del juego. */
export function Pueblo() {
  return (
    <svg viewBox="0 0 1600 900" width="1600" height="900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
      <rect width="1600" height="900" fill="#0D2160" />
      <circle cx="1280" cy="150" r="70" fill="#F7EBD3" />
      <circle cx="1280" cy="150" r="110" fill="#F7EBD3" opacity="0.12" />
      <g className="nv-blink"><circle cx="200" cy="90" r="4" fill="#FFFFFF" /><circle cx="520" cy="160" r="3" fill="#FFFFFF" /><circle cx="860" cy="70" r="4" fill="#F5D27A" /><circle cx="1050" cy="220" r="3" fill="#FFFFFF" /><circle cx="360" cy="260" r="3" fill="#F5D27A" /></g>
      <path d="M0 520 Q300 440 640 500 Q980 560 1300 470 Q1480 430 1600 470 L1600 900 L0 900 Z" fill="#123086" />
      <g fill="#081540">
        <rect x="120" y="470" width="150" height="140" /><polygon points="100,475 195,400 290,475" />
        <rect x="320" y="500" width="120" height="110" /><polygon points="305,505 380,445 455,505" />
        <rect x="680" y="420" width="90" height="190" /><polygon points="680,420 725,300 770,420" /><rect x="600" y="480" width="250" height="130" /><polygon points="585,485 725,410 865,485" />
        <rect x="1100" y="490" width="140" height="120" /><polygon points="1080,495 1170,425 1260,495" />
        <rect x="1300" y="510" width="120" height="100" /><polygon points="1285,515 1360,460 1435,515" />
      </g>
      <g fill="#FFFFFF">
        <polygon points="100,475 195,400 290,475 270,470 195,412 120,470" /><polygon points="305,505 380,445 455,505 438,500 380,455 322,500" /><polygon points="585,485 725,410 865,485 845,480 725,422 605,480" /><polygon points="1080,495 1170,425 1260,495 1240,490 1170,437 1100,490" /><polygon points="1285,515 1360,460 1435,515 1418,510 1360,472 1302,510" />
      </g>
      <g fill="#F5D27A" className="nv-blink"><rect x="150" y="510" width="30" height="34" /><rect x="210" y="510" width="30" height="34" /><rect x="350" y="530" width="26" height="30" /><rect x="700" y="520" width="50" height="60" rx="25" /><rect x="1130" y="520" width="30" height="34" /><rect x="1330" y="540" width="26" height="30" /></g>
      <g fill="#F5D27A" className="nv-blink" style={{ animationDelay: ".6s" }}><rect x="390" y="530" width="26" height="30" /><rect x="630" y="510" width="30" height="34" /><rect x="790" y="510" width="30" height="34" /><rect x="1180" y="520" width="30" height="34" /><rect x="1370" y="540" width="26" height="30" /></g>
      <path d="M0 640 Q400 600 800 630 Q1200 660 1600 610 L1600 900 L0 900 Z" fill="#FFFFFF" />
      <path d="M0 640 Q400 600 800 630 Q1200 660 1600 610 L1600 625 Q1200 675 800 645 Q400 615 0 655 Z" fill="#B3C8F8" />
      <polygon points="40,640 100,470 160,640" fill="#1E5A38" /><polygon points="1460,630 1520,450 1580,630" fill="#1E5A38" />
      <path d="M60 600 Q100 585 140 600 M75 545 Q100 535 125 545 M1480 590 Q1520 575 1560 590 M1495 530 Q1520 520 1545 530" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}
