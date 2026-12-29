"use client";

export default function GameArtwork({ gameId }: { gameId: string }) {
  switch (gameId) {
    case "chess":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 8 }).map((__, c) => (
              <rect
                key={`${r}-${c}`}
                x={c * 30}
                y={r * 30}
                width="30"
                height="30"
                fill={(r + c) % 2 === 0 ? "#182030" : "#101520"}
              />
            ))
          )}
          <circle cx="105" cy="45" r="10" fill="rgba(255,92,40,0.22)" />
          <text x="105" y="53" textAnchor="middle" fontSize="22" fill="#ff5c28">♞</text>
          <text x="135" y="83" textAnchor="middle" fontSize="22" fill="#f6f7fb">♛</text>
          <text x="75" y="83" textAnchor="middle" fontSize="20" fill="#64748b">♜</text>
          <text x="165" y="53" textAnchor="middle" fontSize="20" fill="#64748b">♚</text>
        </svg>
      );

    case "connect4":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <rect x="44" y="14" width="152" height="92" rx="14" fill="#141c2b" stroke="rgba(255,255,255,0.08)" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4, 5].map((c) => {
              const cx = 62 + c * 23;
              const cy = 30 + r * 20;
              const isCoral = (r === 3 && c >= 1 && c <= 4) || (r === 2 && c === 3);
              const isLight = (r === 3 && c === 0) || (r === 2 && (c === 1 || c === 2)) || (r === 1 && c === 3);
              return (
                <circle
                  key={`${r}-${c}`}
                  cx={cx}
                  cy={cy}
                  r="7.5"
                  fill={isCoral ? "#ff5c28" : isLight ? "#e2e8f0" : "#0a0e16"}
                />
              );
            })
          )}
          <line x1="85" y1="90" x2="154" y2="90" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        </svg>
      );

    case "checkers":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 8 }).map((__, c) => (
              <rect
                key={`${r}-${c}`}
                x={c * 30}
                y={r * 30}
                width="30"
                height="30"
                fill={(r + c) % 2 === 0 ? "#182030" : "#0d111a"}
              />
            ))
          )}
          <circle cx="75" cy="45" r="10" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="135" cy="45" r="10" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="105" cy="75" r="10" fill="#ff5c28" stroke="#ff9673" strokeWidth="2" />
          <circle cx="165" cy="75" r="10" fill="#ff5c28" stroke="#ff9673" strokeWidth="2" />
          <path d="M105 75 L155 25" stroke="rgba(255,92,40,0.5)" strokeWidth="2" strokeDasharray="4 4" />
        </svg>
      );

    case "scribble":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <rect x="24" y="16" width="192" height="88" rx="12" fill="#131926" stroke="rgba(255,255,255,0.08)" />
          <path
            d="M48 76 C 72 28, 108 28, 124 62 S 168 88, 192 44"
            fill="none"
            stroke="#ff5c28"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <circle cx="192" cy="44" r="5" fill="#f6f7fb" />
          <rect x="44" y="84" width="16" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
          <rect x="66" y="84" width="16" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
          <rect x="88" y="84" width="16" height="4" rx="2" fill="#ff5c28" />
          <rect x="110" y="84" width="16" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
        </svg>
      );

    case "brain":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <rect x="34" y="22" width="172" height="24" rx="7" fill="#161d2c" stroke="rgba(255,255,255,0.08)" />
          <rect x="34" y="54" width="82" height="20" rx="6" fill="#ff5c28" />
          <rect x="124" y="54" width="82" height="20" rx="6" fill="#161d2c" />
          <rect x="34" y="80" width="82" height="20" rx="6" fill="#161d2c" />
          <rect x="124" y="80" width="82" height="20" rx="6" fill="#161d2c" />
          <rect x="48" y="32" width="90" height="4" rx="2" fill="rgba(255,255,255,0.65)" />
        </svg>
      );

    case "2048":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <rect x="64" y="14" width="112" height="92" rx="12" fill="#141a26" stroke="rgba(255,255,255,0.08)" />
          {[
            { x: 72, y: 22, v: "2", bg: "#1c2434", fg: "#cbd5e1" },
            { x: 106, y: 22, v: "16", bg: "#29354d", fg: "#f8fafc" },
            { x: 140, y: 22, v: "64", bg: "#7a301e", fg: "#fff" },
            { x: 72, y: 50, v: "8", bg: "#202a3d", fg: "#e2e8f0" },
            { x: 106, y: 50, v: "256", bg: "#c24420", fg: "#fff" },
            { x: 140, y: 50, v: "2048", bg: "#ff5c28", fg: "#0b0d12" },
            { x: 72, y: 78, v: "4", bg: "#1c2434", fg: "#cbd5e1" },
            { x: 106, y: 78, v: "32", bg: "#37445f", fg: "#fff" },
            { x: 140, y: 78, v: "128", bg: "#a4391c", fg: "#fff" },
          ].map((t) => (
            <g key={`${t.x}-${t.y}`}>
              <rect x={t.x} y={t.y} width="28" height="22" rx="5" fill={t.bg} />
              <text x={t.x + 14} y={t.y + 14.5} textAnchor="middle" fontSize={t.v.length > 3 ? "7.5" : "9"} fontWeight="800" fill={t.fg} fontFamily="monospace">
                {t.v}
              </text>
            </g>
          ))}
        </svg>
      );

    case "snake":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <path
            d="M46 84 L96 84 L96 42 L152 42 L152 68 L178 68"
            fill="none"
            stroke="#18d88b"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="178" cy="68" r="6" fill="#0b0f17" />
          <circle cx="202" cy="42" r="7" fill="#ff5c28" />
        </svg>
      );

    case "skyflap":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <rect x="130" y="0" width="24" height="42" rx="4" fill="#1b2333" stroke="rgba(255,255,255,0.08)" />
          <rect x="130" y="78" width="24" height="42" rx="4" fill="#1b2333" stroke="rgba(255,255,255,0.08)" />
          <rect x="186" y="0" width="24" height="58" rx="4" fill="#1b2333" stroke="rgba(255,255,255,0.08)" />
          <rect x="186" y="94" width="24" height="26" rx="4" fill="#1b2333" stroke="rgba(255,255,255,0.08)" />
          <path d="M24 72 Q 56 44, 86 58" fill="none" stroke="rgba(255,92,40,0.35)" strokeWidth="2.5" strokeDasharray="4 4" />
          <circle cx="88" cy="58" r="10" fill="#ff5c28" />
          <circle cx="92" cy="55" r="2.2" fill="#0b0d12" />
        </svg>
      );

    case "minesweeper":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4].map((c) => {
              const x = 58 + c * 26;
              const y = 20 + r * 26;
              const isOpen = (r === 0 && c < 3) || (r === 1 && c < 2);
              const isFlag = r === 1 && c === 2;
              return (
                <g key={`${r}-${c}`}>
                  <rect x={x} y={y} width="22" height="22" rx="5" fill={isOpen ? "#111622" : "#1c2434"} stroke="rgba(255,255,255,0.06)" />
                  {isOpen && r === 0 && c === 2 && <text x={x + 11} y={y + 15} textAnchor="middle" fontSize="11" fontWeight="800" fill="#18d88b" fontFamily="monospace">1</text>}
                  {isOpen && r === 1 && c === 1 && <text x={x + 11} y={y + 15} textAnchor="middle" fontSize="11" fontWeight="800" fill="#ff5c28" fontFamily="monospace">2</text>}
                  {isFlag && <polygon points={`${x + 8},${y + 5} ${x + 17},${y + 9} ${x + 8},${y + 13}`} fill="#ff5c28" />}
                  {isFlag && <rect x={x + 7} y={y + 5} width="2" height="12" rx="1" fill="#e2e8f0" />}
                </g>
              );
            })
          )}
        </svg>
      );

    case "wordguess":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          {["F", "U", "M", "I", "K"].map((ch, i) => (
            <g key={i}>
              <rect
                x={42 + i * 32}
                y="28"
                width="27"
                height="27"
                rx="6"
                fill={i === 0 || i === 4 ? "#18d88b" : i === 2 ? "#ff5c28" : "#1c2434"}
              />
              <text
                x={55.5 + i * 32}
                y="46"
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill={i === 0 || i === 4 || i === 2 ? "#0b0d12" : "#f8fafc"}
                fontFamily="monospace"
              >
                {ch}
              </text>
            </g>
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={42 + i * 32} y="64" width="27" height="27" rx="6" fill="#131926" stroke="rgba(255,255,255,0.08)" />
          ))}
        </svg>
      );

    case "memory":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          {[0, 1].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const x = 52 + c * 35;
              const y = 20 + r * 44;
              const match = (r === 0 && c === 1) || (r === 1 && c === 2);
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={x}
                    y={y}
                    width="28"
                    height="36"
                    rx="7"
                    fill={match ? "#ff5c28" : "#172030"}
                    stroke="rgba(255,255,255,0.08)"
                  />
                  {match && <circle cx={x + 14} cy={y + 18} r="6" fill="#0b0d12" />}
                  {!match && <circle cx={x + 14} cy={y + 18} r="4" fill="rgba(255,255,255,0.12)" />}
                </g>
              );
            })
          )}
        </svg>
      );

    case "tetris":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <rect x="74" y="10" width="92" height="100" rx="10" fill="#111622" stroke="rgba(255,255,255,0.08)" />
          {/* T piece falling */}
          <rect x="108" y="24" width="16" height="16" rx="4" fill="#ff5c28" />
          <rect x="92" y="40" width="16" height="16" rx="4" fill="#ff5c28" />
          <rect x="108" y="40" width="16" height="16" rx="4" fill="#ff5c28" />
          <rect x="124" y="40" width="16" height="16" rx="4" fill="#ff5c28" />
          {/* Bottom stack */}
          <rect x="82" y="88" width="16" height="16" rx="4" fill="#18d88b" />
          <rect x="98" y="88" width="16" height="16" rx="4" fill="#18d88b" />
          <rect x="114" y="88" width="16" height="16" rx="4" fill="#334155" />
          <rect x="130" y="88" width="16" height="16" rx="4" fill="#334155" />
          <rect x="146" y="88" width="16" height="16" rx="4" fill="#334155" />
        </svg>
      );

    case "hotwire":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <circle cx="120" cy="66" r="30" fill="#172030" stroke="#ff5c28" strokeWidth="3" />
          <circle cx="120" cy="66" r="14" fill="#ff5c28" opacity="0.25" />
          <path d="M120 36 C120 20, 146 16, 152 28" fill="none" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
          <circle cx="152" cy="28" r="6" fill="#ff5c28" />
          <circle cx="152" cy="28" r="11" fill="none" stroke="#facc15" strokeWidth="2" opacity="0.6" />
          <rect x="108" y="61" width="24" height="10" rx="4" fill="#ff5c28" />
        </svg>
      );

    case "liarsvault":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <rect x="52" y="28" width="42" height="62" rx="8" fill="#172030" stroke="rgba(255,255,255,0.14)" transform="rotate(-10 73 59)" />
          <rect x="99" y="24" width="42" height="66" rx="8" fill="#1d2638" stroke="#ff5c28" strokeWidth="2.5" />
          <rect x="146" y="28" width="42" height="62" rx="8" fill="#172030" stroke="rgba(255,255,255,0.14)" transform="rotate(10 167 59)" />
          <polygon points="120,42 132,57 120,72 108,57" fill="#ff5c28" />
        </svg>
      );

    case "hexcollapse":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          {[
            { x: 64, y: 24, c: "#182132" },
            { x: 96, y: 24, c: "#ff5c28" },
            { x: 128, y: 24, c: "#182132" },
            { x: 160, y: 24, c: "#0e131e" },
            { x: 64, y: 54, c: "#182132" },
            { x: 96, y: 54, c: "#0d111a" },
            { x: 128, y: 54, c: "#18d88b" },
            { x: 160, y: 54, c: "#182132" },
            { x: 64, y: 84, c: "#0d111a" },
            { x: 96, y: 84, c: "#182132" },
            { x: 128, y: 84, c: "#182132" },
            { x: 160, y: 84, c: "#182132" },
          ].map((t, i) => (
            <rect key={i} x={t.x} y={t.y} width="26" height="24" rx="6" fill={t.c} stroke="rgba(255,255,255,0.06)" />
          ))}
        </svg>
      );

    case "sabotage99":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <rect x="30" y="30" width="180" height="14" rx="7" fill="#172030" />
          <rect x="30" y="30" width="142" height="14" rx="7" fill="#ff5c28" />
          <rect x="30" y="56" width="180" height="14" rx="7" fill="#172030" />
          <rect x="30" y="56" width="110" height="14" rx="7" fill="#18d88b" />
          <rect x="30" y="82" width="180" height="14" rx="7" fill="#172030" />
          <rect x="30" y="82" width="76" height="14" rx="7" fill="#e2e8f0" />
          <polygon points="184,22 198,28 184,34" fill="#facc15" />
        </svg>
      );

    case "suspension":
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="#0b0f17" />
          <circle cx="120" cy="60" r="36" fill="none" stroke="#18d88b" strokeWidth="4" strokeDasharray="18 10" opacity="0.5" />
          <circle cx="120" cy="60" r="18" fill="#172030" stroke="#ff5c28" strokeWidth="3" />
          <circle cx="120" cy="60" r="6" fill="#ff5c28" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 120 + Math.cos(rad) * 36;
            const cy = 60 + Math.sin(rad) * 36;
            return <circle key={deg} cx={cx} cy={cy} r="5" fill={deg === 120 ? "#ff5c28" : "#18d88b"} />;
          })}
        </svg>
      );

    default:
      return <div className="w-full h-full bg-[#0b0f17]" />;
  }
}
