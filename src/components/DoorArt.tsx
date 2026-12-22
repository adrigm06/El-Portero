import type { Nivel } from "@/lib/schemas";

type Punto = readonly [number, number];

function Tornillos({
  puntos,
  radio = 2.2,
  luz = "#eef5f1",
  sombra = "#1d2523",
}: {
  puntos: readonly Punto[];
  radio?: number;
  luz?: string;
  sombra?: string;
}) {
  return (
    <>
      {puntos.map(([x, y], indice) => (
        <g key={`${x}-${y}-${indice}`}>
          <circle cx={x} cy={y} r={radio} fill={luz} opacity="0.92" />
          <circle cx={x - radio * 0.3} cy={y - radio * 0.32} r={radio * 0.42} fill="#ffffff" opacity="0.75" />
          <circle cx={x} cy={y} r={radio * 0.34} fill={sombra} opacity="0.8" />
        </g>
      ))}
    </>
  );
}

/** Nivel 2 · El Desconfiado: puerta de madera reforzada con hierro, cadena y candado. */
function ArteNivel2() {
  const cadena = Array.from({ length: 17 }, (_, indice) => {
    const t = indice / 16;
    const x = (1 - t) ** 2 * 204 + 2 * (1 - t) * t * 110 + t ** 2 * 16;
    const y = (1 - t) ** 2 * 262 + 2 * (1 - t) * t * 300 + t ** 2 * 262;
    return { x, y, giro: indice % 2 === 0 ? 24 : -24 };
  });

  return (
    <svg className="door-art" viewBox="0 0 220 420" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="d2-iron" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4b535e" />
          <stop offset="0.45" stopColor="#2b3038" />
          <stop offset="1" stopColor="#161a1f" />
        </linearGradient>
        <linearGradient id="d2-iron-v" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3d444e" />
          <stop offset="0.5" stopColor="#232830" />
          <stop offset="1" stopColor="#12151a" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="10" height="420" fill="url(#d2-iron-v)" />
      <rect x="210" y="0" width="10" height="420" fill="url(#d2-iron-v)" />
      <Tornillos
        puntos={[36, 84, 132, 180, 228, 276, 324, 372].flatMap((y) => [
          [5, y] as const,
          [215, y] as const,
        ])}
        radio={2}
        luz="#9ca3af"
        sombra="#11151a"
      />

      <path d="M0 0 H58 V15 H15 V58 H0 Z" fill="url(#d2-iron)" />
      <path d="M220 0 H162 V15 H205 V58 H220 Z" fill="url(#d2-iron)" />
      <path d="M0 420 H58 V405 H15 V362 H0 Z" fill="url(#d2-iron)" />
      <path d="M220 420 H162 V405 H205 V362 H220 Z" fill="url(#d2-iron)" />

      <rect x="10" y="80" width="200" height="14" fill="url(#d2-iron)" />
      <rect x="10" y="80" width="200" height="2" fill="#6b7280" opacity="0.6" />
      <Tornillos puntos={[24, 52, 80, 108, 136, 164, 192, 206].map((x) => [x, 87] as const)} radio={2.2} luz="#9ca3af" sombra="#11151a" />

      <rect x="10" y="336" width="200" height="14" fill="url(#d2-iron)" />
      <rect x="10" y="336" width="200" height="2" fill="#6b7280" opacity="0.6" />
      <Tornillos puntos={[24, 52, 80, 108, 136, 164, 192, 206].map((x) => [x, 343] as const)} radio={2.2} luz="#9ca3af" sombra="#11151a" />

      <circle cx="110" cy="162" r="55" fill="none" stroke="#20252c" strokeWidth="7" />
      <circle cx="110" cy="162" r="55" fill="none" stroke="#59616c" strokeWidth="1.4" strokeDasharray="2 9" opacity="0.8" />
      {[0, 60, 120, 180, 240, 300].map((angulo) => {
        const rad = (angulo * Math.PI) / 180;
        return (
          <circle
            key={angulo}
            cx={110 + Math.cos(rad) * 55}
            cy={162 + Math.sin(rad) * 55}
            r="3"
            fill="#9ca3af"
            stroke="#15191e"
            strokeWidth="0.8"
          />
        );
      })}

      {cadena.map((punto, indice) => (
        <ellipse
          key={indice}
          cx={punto.x}
          cy={punto.y}
          rx="4.6"
          ry="2.8"
          fill="none"
          stroke="#6b7280"
          strokeWidth="2.2"
          transform={`rotate(${punto.giro} ${punto.x} ${punto.y})`}
        />
      ))}
      <path d="M100 306 v-7 a10 10 0 0 1 20 0 v7" fill="none" stroke="#9ca3af" strokeWidth="3.6" strokeLinecap="round" />
      <rect x="96" y="305" width="28" height="21" rx="3.5" fill="url(#d2-iron)" stroke="#0f1216" strokeWidth="1.2" />
      <circle cx="110" cy="313" r="2.6" fill="#0b0d10" />
      <rect x="108.6" y="313" width="2.8" height="8" rx="1.4" fill="#0b0d10" />
    </svg>
  );
}

/** Nivel 3 · El Burócrata: puerta de acero institucional con ventana enrejada y buzón. */
function ArteNivel3() {
  return (
    <svg className="door-art" viewBox="0 0 220 420" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="d3-plate" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b9992" />
          <stop offset="0.5" stopColor="#55635e" />
          <stop offset="1" stopColor="#2c3733" />
        </linearGradient>
        <linearGradient id="d3-slot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#111614" />
          <stop offset="1" stopColor="#28332f" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="220" height="420" fill="none" stroke="#232d2a" strokeWidth="10" />
      <rect x="5" y="5" width="210" height="410" fill="none" stroke="#5d6c66" strokeWidth="1.2" opacity="0.7" />
      <Tornillos
        puntos={[
          [14, 20], [14, 70], [14, 120], [14, 210], [14, 280], [14, 350], [14, 400],
          [206, 20], [206, 70], [206, 120], [206, 210], [206, 280], [206, 350], [206, 400],
          [60, 12], [110, 12], [160, 12], [60, 408], [110, 408], [160, 408],
        ]}
        radio={2.2}
        luz="#b7c5be"
        sombra="#18211e"
      />

      <rect x="10" y="236" width="200" height="3" fill="#1b2321" opacity="0.8" />
      <rect x="10" y="239" width="200" height="1" fill="#93a39c" opacity="0.35" />

      <rect x="46" y="82" width="128" height="104" rx="4" fill="none" stroke="#1a2220" strokeWidth="10" />
      <rect x="46" y="82" width="128" height="104" rx="4" fill="none" stroke="#697873" strokeWidth="1.4" />
      <Tornillos
        puntos={[[50, 86], [170, 86], [50, 182], [170, 182]]}
        radio={3}
        luz="#c3d1ca"
        sombra="#141c19"
      />

      <text x="110" y="257" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="8.2" letterSpacing="1.4" fill="#dbe6e0" opacity="0.75">
        BUZÓN DE SOLICITUDES
      </text>
      <rect x="52" y="263" width="116" height="34" rx="3" fill="#18201e" stroke="#55645f" strokeWidth="1.2" />
      <rect x="60" y="269" width="100" height="9" rx="2" fill="url(#d3-slot)" />
      <rect x="60" y="279" width="100" height="2.5" fill="#93a39c" opacity="0.35" />
      <rect x="98" y="285" width="24" height="4" rx="2" fill="#c9a24a" opacity="0.55" />

      <rect x="174" y="286" width="34" height="58" rx="4" fill="url(#d3-plate)" stroke="#1a2220" strokeWidth="1.2" />
      <path d="M181 300 H203" stroke="#e5ede9" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="181" cy="300" r="4" fill="#f0f5f2" />
      <circle cx="191" cy="323" r="4.5" fill="#131a18" />
      <rect x="189.6" y="323" width="2.8" height="12" rx="1.4" fill="#131a18" />
      <Tornillos
        puntos={[[180, 290], [202, 290], [180, 340], [202, 340]]}
        radio={1.6}
        luz="#d5dfda"
        sombra="#141c19"
      />

      {[88, 192, 296].map((y) => (
        <g key={y}>
          <rect x="0" y={y} width="16" height="34" rx="2" fill="url(#d3-plate)" stroke="#161d1b" strokeWidth="1" />
          <Tornillos
            puntos={[[8, y + 8], [8, y + 26]]}
            radio={2}
            luz="#d5dfda"
            sombra="#141c19"
          />
        </g>
      ))}

      {Array.from({ length: 5 }).flatMap((_, col) =>
        Array.from({ length: 4 }).map((__, row) => (
          <circle
            key={`altavoz-${col}-${row}`}
            cx={36 + col * 5}
            cy={332 + row * 5}
            r="1.2"
            fill="#0f1513"
            opacity="0.85"
          />
        )),
      )}

      <g opacity="0.5">
        <circle cx="170" cy="376" r="19" fill="none" stroke="#c9a24a" strokeWidth="1.6" />
        <circle cx="170" cy="376" r="14.5" fill="none" stroke="#c9a24a" strokeWidth="0.8" strokeDasharray="2 2" />
        <text x="170" y="374" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="5.4" letterSpacing="0.5" fill="#c9a24a">
          REGISTRADO
        </text>
        <text x="170" y="381" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="5" fill="#c9a24a">
          Nº 3-B
        </text>
      </g>
      <text x="92" y="392" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="7.2" letterSpacing="1" fill="#dbe6e0" opacity="0.5">
        PROHIBIDO EL PASO SIN JUSTIFICANTE
      </text>
    </svg>
  );
}

/** Nivel 4 · El Paranoico: puerta blindada con rueda de bóveda, teclado y luz de vigilancia. */
function ArteNivel4() {
  return (
    <svg className="door-art" viewBox="0 0 220 420" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="d4-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7b8794" />
          <stop offset="0.5" stopColor="#3b4552" />
          <stop offset="1" stopColor="#1a2028" />
        </linearGradient>
        <linearGradient id="d4-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2d3742" />
          <stop offset="1" stopColor="#10151b" />
        </linearGradient>
        <radialGradient id="d4-red" cx="0.5" cy="0.35" r="0.65">
          <stop offset="0" stopColor="#ffc2b8" />
          <stop offset="0.35" stopColor="#ef4444" />
          <stop offset="1" stopColor="#7f1d1d" />
        </radialGradient>
      </defs>

      <rect x="0" y="0" width="220" height="420" fill="none" stroke="#161c23" strokeWidth="12" />
      <rect x="6" y="6" width="208" height="408" fill="none" stroke="#5b6877" strokeWidth="1.2" opacity="0.7" />
      <Tornillos
        puntos={[
          [14, 16], [110, 14], [206, 16], [14, 110], [206, 110],
          [14, 210], [206, 210], [14, 310], [206, 310],
          [14, 404], [110, 406], [206, 404],
        ]}
        radio={3.2}
        luz="#b6c2cf"
        sombra="#0f1419"
      />

      <circle cx="110" cy="134" r="56" fill="none" stroke="#11161c" strokeWidth="13" />
      <circle cx="110" cy="134" r="56" fill="none" stroke="#6c7a8a" strokeWidth="1.8" strokeDasharray="3 9" opacity="0.8" />
      {Array.from({ length: 8 }, (_, indice) => {
        const angulo = (indice * Math.PI) / 4 + Math.PI / 8;
        return (
          <circle
            key={indice}
            cx={110 + Math.cos(angulo) * 56}
            cy={134 + Math.sin(angulo) * 56}
            r="3.4"
            fill="#b6c2cf"
            stroke="#0f1419"
            strokeWidth="0.9"
          />
        );
      })}

      <g className="door-led">
        <circle cx="110" cy="68" r="8" fill="url(#d4-red)" opacity="0.35" />
        <circle cx="110" cy="68" r="3.4" fill="url(#d4-red)" />
      </g>
      <text x="110" y="58" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="6.5" letterSpacing="1.2" fill="#cbd5e1" opacity="0.6">
        REC
      </text>

      <rect x="16" y="252" width="36" height="52" rx="4" fill="url(#d4-dark)" stroke="#0e1318" strokeWidth="1.2" />
      <rect x="20" y="256" width="28" height="9" rx="2" fill="#0a0e12" />
      <circle cx="24" cy="260.5" r="1.6" fill="#34d399" className="door-led" />
      <circle cx="30" cy="260.5" r="1.6" fill="#ef4444" />
      {Array.from({ length: 3 }).flatMap((_, fila) =>
        Array.from({ length: 3 }).map((__, columna) => (
          <rect
            key={`tecla-${fila}-${columna}`}
            x={21 + columna * 8}
            y={270 + fila * 9}
            width="6"
            height="6"
            rx="1.2"
            fill="#4b5563"
            stroke="#1f2937"
            strokeWidth="0.6"
          />
        )),
      )}

      <g>
        <circle cx="122" cy="310" r="36" fill="none" stroke="#0f141a" strokeWidth="9" />
        <circle cx="122" cy="310" r="36" fill="none" stroke="#7c8b9c" strokeWidth="1.8" />
        <circle cx="122" cy="310" r="24" fill="none" stroke="#5b6877" strokeWidth="5" />
        {Array.from({ length: 5 }, (_, indice) => {
          const angulo = (indice * 2 * Math.PI) / 5 - Math.PI / 2;
          return (
            <line
              key={indice}
              x1={122 + Math.cos(angulo) * 8}
              y1={310 + Math.sin(angulo) * 8}
              x2={122 + Math.cos(angulo) * 34}
              y2={310 + Math.sin(angulo) * 34}
              stroke="#8b98a8"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx="122" cy="310" r="9" fill="url(#d4-steel)" stroke="#0f141a" strokeWidth="1.2" />
        <circle cx="119.5" cy="307.5" r="2.4" fill="#e5edf5" opacity="0.6" />
      </g>

      <rect x="0" y="366" width="34" height="10" rx="2" fill="url(#d4-dark)" stroke="#0d1116" strokeWidth="1" />
      <circle cx="26" cy="371" r="2.6" fill="#b6c2cf" />
      <rect x="186" y="366" width="34" height="10" rx="2" fill="url(#d4-dark)" stroke="#0d1116" strokeWidth="1" />
      <circle cx="194" cy="371" r="2.6" fill="#b6c2cf" />

      {[88, 196, 304].map((y) => (
        <g key={y}>
          <rect x="0" y={y} width="15" height="30" rx="2" fill="url(#d4-steel)" stroke="#10151b" strokeWidth="1" />
          <circle cx="7.5" cy={y + 8} r="2.4" fill="#dbe3ec" />
          <circle cx="7.5" cy={y + 22} r="2.4" fill="#dbe3ec" />
        </g>
      ))}

      <g className="door-warning">
        <circle cx="194" cy="34" r="11" fill="url(#d4-red)" opacity="0.4" />
        <rect x="186" y="34" width="16" height="7" rx="2" fill="#1c232b" />
        <circle cx="194" cy="34" r="5" fill="url(#d4-red)" />
      </g>
      <text x="110" y="394" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="7.8" letterSpacing="1.4" fill="#cbd5e1" opacity="0.55">
        ACCESO RESTRINGIDO · ÁREA VIGILADA
      </text>
    </svg>
  );
}

/** Nivel 5 · El Búnker: puerta blindada de búnker con rueda central, pistones y franjas de peligro. */
function ArteNivel5() {
  return (
    <svg className="door-art" viewBox="0 0 220 420" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="d5-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7c857d" />
          <stop offset="0.5" stopColor="#3d443e" />
          <stop offset="1" stopColor="#191d1a" />
        </linearGradient>
        <linearGradient id="d5-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#313832" />
          <stop offset="1" stopColor="#101310" />
        </linearGradient>
        <radialGradient id="d5-red" cx="0.5" cy="0.35" r="0.65">
          <stop offset="0" stopColor="#ffd6ad" />
          <stop offset="0.4" stopColor="#f97316" />
          <stop offset="1" stopColor="#7c2d12" />
        </radialGradient>
        <pattern id="d5-hazard" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="24" height="24" fill="#e8b04a" />
          <rect width="12" height="24" fill="#15181a" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="220" height="420" fill="none" stroke="#141815" strokeWidth="14" />
      <rect x="7" y="7" width="206" height="406" fill="none" stroke="#6b756d" strokeWidth="1.2" opacity="0.7" />
      <Tornillos
        puntos={[
          [16, 18], [110, 14], [204, 18], [14, 100], [206, 100],
          [14, 200], [206, 200], [14, 300], [206, 300],
          [16, 396], [110, 406], [204, 396],
        ]}
        radio={3.6}
        luz="#c8d2c9"
        sombra="#0d100e"
      />

      <circle cx="110" cy="126" r="50" fill="none" stroke="#111512" strokeWidth="14" />
      <circle cx="110" cy="126" r="50" fill="none" stroke="#7c877e" strokeWidth="2" strokeDasharray="3 8" opacity="0.85" />
      {Array.from({ length: 10 }, (_, indice) => {
        const angulo = (indice * Math.PI) / 5 + Math.PI / 10;
        return (
          <circle
            key={indice}
            cx={110 + Math.cos(angulo) * 50}
            cy={126 + Math.sin(angulo) * 50}
            r="3.2"
            fill="#c2ccc3"
            stroke="#0d100e"
            strokeWidth="0.9"
          />
        );
      })}

      {[24, 196].map((x) => (
        <g key={x}>
          <rect x={x - 11} y="222" width="22" height="150" rx="5" fill="url(#d5-dark)" stroke="#0c0f0d" strokeWidth="1.4" />
          <rect x={x - 5} y="176" width="10" height="58" rx="3" fill="url(#d5-steel)" stroke="#0c0f0d" strokeWidth="1" />
          <rect x={x - 13} y="216" width="26" height="10" rx="3" fill="url(#d5-steel)" stroke="#0c0f0d" strokeWidth="1" />
          <rect x={x - 13} y="364" width="26" height="10" rx="3" fill="url(#d5-steel)" stroke="#0c0f0d" strokeWidth="1" />
          <circle cx={x} cy="232" r="2.2" fill="#c2ccc3" />
          <circle cx={x} cy="356" r="2.2" fill="#c2ccc3" />
        </g>
      ))}

      <circle cx="110" cy="296" r="74" fill="url(#d5-dark)" stroke="#0d100e" strokeWidth="6" />
      <circle cx="110" cy="296" r="74" fill="none" stroke="#7c877e" strokeWidth="1.6" opacity="0.8" />
      <circle cx="110" cy="296" r="58" fill="none" stroke="#0d100e" strokeWidth="5" />
      <circle cx="110" cy="296" r="58" fill="none" stroke="#5d675f" strokeWidth="1.4" opacity="0.8" />
      {Array.from({ length: 12 }, (_, indice) => {
        const angulo = (indice * Math.PI) / 6;
        return (
          <circle
            key={indice}
            cx={110 + Math.cos(angulo) * 66}
            cy={296 + Math.sin(angulo) * 66}
            r="3.4"
            fill="#c2ccc3"
            stroke="#0d100e"
            strokeWidth="0.9"
          />
        );
      })}
      <circle cx="110" cy="296" r="34" fill="none" stroke="#0d100e" strokeWidth="8" />
      <circle cx="110" cy="296" r="34" fill="none" stroke="#8f9a91" strokeWidth="2" />
      {Array.from({ length: 6 }, (_, indice) => {
        const angulo = (indice * Math.PI) / 3;
        return (
          <line
            key={indice}
            x1={110 + Math.cos(angulo) * 8}
            y1={296 + Math.sin(angulo) * 8}
            x2={110 + Math.cos(angulo) * 32}
            y2={296 + Math.sin(angulo) * 32}
            stroke="#9aa69c"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx="110" cy="296" r="10" fill="url(#d5-steel)" stroke="#0b0e0c" strokeWidth="1.4" />
      <circle cx="107" cy="293" r="2.6" fill="#eef4ee" opacity="0.55" />

      <rect x="0" y="388" width="220" height="32" fill="url(#d5-hazard)" />
      <rect x="0" y="388" width="220" height="3" fill="#0e1110" opacity="0.7" />
      <rect x="0" y="417" width="220" height="3" fill="#0e1110" opacity="0.7" />

      {[34, 186].map((x, indice) => (
        <g key={x} className="door-beacon" style={indice === 1 ? { animationDelay: "0.7s" } : undefined}>
          <circle cx={x} cy="36" r="13" fill="url(#d5-red)" opacity="0.35" />
          <rect x={x - 9} y="36" width="18" height="8" rx="2" fill="#1b211c" />
          <circle cx={x} cy="36" r="5.5" fill="url(#d5-red)" />
        </g>
      ))}
      <text x="110" y="380" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="8.2" letterSpacing="1.8" fill="#e6e2d3" opacity="0.6">
        BÚNKER · ZONA RESTRINGIDA
      </text>
    </svg>
  );
}

/** Ilustración de la hoja de la puerta según el nivel; el nivel 1 conserva la puerta de madera base. */
export function DoorArt({ nivel }: { nivel: Nivel }) {
  switch (nivel) {
    case 2:
      return <ArteNivel2 />;
    case 3:
      return <ArteNivel3 />;
    case 4:
      return <ArteNivel4 />;
    case 5:
      return <ArteNivel5 />;
    default:
      return null;
  }
}
