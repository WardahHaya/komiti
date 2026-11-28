// Hand-drawn vector botanicals (no photos, no generated images). Palette follows the design reference.

const PETAL = "M0 0 C 17 -24 21 -64 0 -96 C -21 -64 -17 -24 0 0 Z";

export function Bloom({ className = "", style }) {
  const heads = [
    { x: 150, y: 128, s: 1, rot: 0 },
    { x: 78, y: 214, s: 0.62, rot: 18 },
  ];
  return (
    <svg className={className} style={style} viewBox="0 0 280 420" role="img" aria-label="Illustration of blooming flowers" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="petalA" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#d9a29d" />
          <stop offset="1" stopColor="#f8e4df" />
        </linearGradient>
        <linearGradient id="petalB" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#c58e8a" />
          <stop offset="1" stopColor="#f2cfc9" />
        </linearGradient>
        <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9bb83a" />
          <stop offset="1" stopColor="#4b6d1b" />
        </linearGradient>
      </defs>

      {/* stems */}
      <path d="M150 130 C 140 220 168 300 138 412" fill="none" stroke="#587a14" strokeWidth="5" strokeLinecap="round" />
      <path d="M78 214 C 82 290 60 340 74 412" fill="none" stroke="#6f9a1a" strokeWidth="4" strokeLinecap="round" />
      {/* leaves */}
      <path d="M146 290 C 100 270 70 290 58 326 C 100 332 130 316 146 290 Z" fill="url(#leaf)" />
      <path d="M152 340 C 190 318 228 326 244 360 C 204 372 172 364 152 340 Z" fill="url(#leaf)" opacity="0.95" />
      <path d="M76 330 C 100 312 124 318 132 344 C 108 350 88 346 76 330 Z" fill="url(#leaf)" opacity="0.8" />

      {/* flower heads */}
      {heads.map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${h.y}) scale(${h.s}) rotate(${h.rot})`}>
          {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a, k) => (
            <path key={a} d={PETAL} transform={`rotate(${a})`} fill={k % 2 ? "url(#petalA)" : "url(#petalB)"} opacity={k % 2 ? 0.92 : 0.98} stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          ))}
          <circle r="15" fill="#d9b25a" />
          <circle r="9" fill="#b98a2e" />
          {[[-5, -3], [4, -5], [-2, 5], [6, 3], [0, 0]].map(([dx, dy], d) => (
            <circle key={d} cx={dx} cy={dy} r="1.7" fill="#f6e3a6" />
          ))}
        </g>
      ))}

      {/* bud */}
      <path d="M210 214 C 222 190 240 192 244 214 C 240 236 220 240 210 214 Z" fill="url(#petalB)" />
      <path d="M226 236 C 222 290 236 330 226 412" fill="none" stroke="#587a14" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function Hills({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfdc8c" />
          <stop offset="1" stopColor="#a9c04e" />
        </linearGradient>
        <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fb02a" />
          <stop offset="1" stopColor="#456a1a" />
        </linearGradient>
      </defs>
      <path d="M0 90 C 140 30 260 60 400 80 C 540 100 660 40 800 70 L800 160 L0 160 Z" fill="url(#hillBack)" opacity="0.9" />
      <path d="M0 120 C 120 80 240 130 380 112 C 520 94 640 70 800 110 L800 160 L0 160 Z" fill="url(#hillFront)" />
      {[[110, 112], [210, 118], [470, 104], [610, 94], [720, 106]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${y} L${x} ${y + 16}`} stroke="#33521a" strokeWidth="2" />
          <circle cx={x} cy={y} r="4.5" fill={i % 2 ? "#f3dfdc" : "#e6b85c"} />
        </g>
      ))}
    </svg>
  );
}
