import React from "react";
import { Easing, interpolate } from "remotion";

const C = {
  cyan: "#68F0FF",
  blue: "#438BFF",
  green: "#40E0B0",
  gold: "#FFD783",
  orange: "#FF9E6D",
  purple: "#A58BFF",
  white: "#FFFFFF",
  muted: "#9FB6CC",
};

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const ease = Easing.out(Easing.cubic);

const enter = (frame: number, delay: number, span = 26) =>
  interpolate(frame, [delay, delay + span], [0, 1], { ...clamp, easing: ease });

const Defs: React.FC = () => (
  <defs>
    <filter id="semi-glow">
      <feGaussianBlur stdDeviation="6" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <linearGradient id="bar-conductor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#FFE7AE" />
      <stop offset="100%" stopColor="#E0A64B" />
    </linearGradient>
    <linearGradient id="bar-semi" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#9DF7FF" />
      <stop offset="100%" stopColor="#2E9BE0" />
    </linearGradient>
    <linearGradient id="bar-insulator" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#5E7389" />
      <stop offset="100%" stopColor="#33465A" />
    </linearGradient>
    <linearGradient id="semi-pn-p" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="rgba(255,158,109,0.30)" />
      <stop offset="100%" stopColor="rgba(255,158,109,0.12)" />
    </linearGradient>
    <linearGradient id="semi-pn-n" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stopColor="rgba(104,240,255,0.30)" />
      <stop offset="100%" stopColor="rgba(104,240,255,0.12)" />
    </linearGradient>
    <radialGradient id="semi-wafer">
      <stop offset="0%" stopColor="#7FE3FF" stopOpacity="0.5" />
      <stop offset="100%" stopColor="#1B4966" stopOpacity="0.15" />
    </radialGradient>
  </defs>
);

const Label: React.FC<{
  x: number;
  y: number;
  zh: string;
  en?: string;
  color?: string;
  size?: number;
  anchor?: "middle" | "start" | "end";
}> = ({ x, y, zh, en, color = C.white, size = 24, anchor = "middle" }) => (
  <g>
    <text x={x} y={y} fill={color} fontSize={size} fontWeight={700} textAnchor={anchor}>
      {zh}
    </text>
    {en ? (
      <text x={x} y={y + size * 0.85} fill={C.muted} fontSize={size * 0.62} textAnchor={anchor}>
        {en}
      </text>
    ) : null}
  </g>
);

/* ---------------- 场景 1：导体 / 半导体 / 绝缘体 ---------------- */
const SceneOne: React.FC<{ frame: number }> = ({ frame }) => {
  const grow = enter(frame, 6, 34);
  const bars = [
    { zh: "导体", en: "Conductor", color: "url(#bar-conductor)", level: 0.92, text: C.gold },
    { zh: "半导体", en: "Semiconductor", color: "url(#bar-semi)", level: 0.46, text: C.cyan },
    { zh: "绝缘体", en: "Insulator", color: "url(#bar-insulator)", level: 0.1, text: C.muted },
  ];
  const baseY = 470;
  const maxH = 300;

  const atoms = Array.from({ length: 16 }, (_, i) => ({
    x: 604 + (i % 4) * 92,
    y: 176 + Math.floor(i / 4) * 92,
  }));

  return (
    <svg viewBox="0 0 950 610" width="100%" height="100%">
      <Defs />
      {bars.map((b, i) => {
        const x = 96 + i * 150;
        const h = maxH * b.level * grow;
        return (
          <g key={b.zh}>
            <rect
              x={x}
              y={baseY - maxH}
              width={86}
              height={maxH}
              rx={14}
              fill="rgba(255,255,255,0.035)"
              stroke="rgba(159,182,204,0.35)"
              strokeWidth={2}
            />
            <rect
              x={x}
              y={baseY - h}
              width={86}
              height={h}
              rx={14}
              fill={b.color}
              opacity={0.92}
              filter="url(#semi-glow)"
            />
            <text x={x + 43} y={baseY + 44} fill={b.text} fontSize={24} fontWeight={700} textAnchor="middle">
              {b.zh}
            </text>
            <text x={x + 43} y={baseY + 72} fill={C.muted} fontSize={15} textAnchor="middle">
              {b.en}
            </text>
          </g>
        );
      })}

      <line x1={70} y1={baseY} x2={520} y2={baseY} stroke="rgba(159,182,204,0.45)" strokeWidth={2} />

      <text x={600} y={108} fill={C.cyan} fontSize={24} fontWeight={700}>
        硅晶体
      </text>
      <text x={600} y={136} fill={C.muted} fontSize={15}>
        SILICON CRYSTAL LATTICE
      </text>

      <g opacity={grow}>
        {atoms.map((a, i) =>
          [[1, 0], [0, 1]].map(([dx, dy], k) => {
            const nx = a.x + dx * 92;
            const ny = a.y + dy * 92;
            if (nx > 900 || ny > 520) return null;
            return (
              <line
                key={`${i}-${k}`}
                x1={a.x}
                y1={a.y}
                x2={nx}
                y2={ny}
                stroke="rgba(104,240,255,0.28)"
                strokeWidth={2}
              />
            );
          }),
        )}
        {atoms.map((a, i) => (
          <g key={i}>
            <circle
              cx={a.x}
              cy={a.y}
              r={24}
              fill="rgba(67,139,255,0.22)"
              stroke={C.cyan}
              strokeWidth={2}
              opacity={0.9}
            />
            <text x={a.x} y={a.y + 6} fill={C.white} fontSize={17} textAnchor="middle" fontWeight={700}>
              Si
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
};

/* ---------------- 场景 2：能带与禁带 ---------------- */
const SceneTwo: React.FC<{ frame: number }> = ({ frame }) => {
  const cycle = 86;
  const t = (frame % cycle) / cycle;
  const jump = interpolate(t, [0.25, 0.55], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const electronY = 414 - jump * 274;
  const electronX = 332 + jump * 120;
  const orbit = Math.sin(frame / 14) * 4;

  const valenceDots = Array.from({ length: 26 }, (_, i) => ({
    x: 332 + (i % 13) * 38,
    y: 414 + Math.floor(i / 13) * 32,
  }));

  return (
    <svg viewBox="0 0 950 610" width="100%" height="100%">
      <Defs />

      <text x={70} y={330} fill={C.muted} fontSize={17} transform="rotate(-90 70 330)">
        ENERGY  E
      </text>
      <line x1={110} y1={540} x2={110} y2={70} stroke="rgba(159,182,204,0.4)" strokeWidth={2} />

      {/* 导带 */}
      <rect x={150} y={104} width={660} height={96} rx={10} fill="rgba(104,240,255,0.10)" stroke={C.cyan} strokeWidth={2} />
      <text x={172} y={152} fill={C.cyan} fontSize={26} fontWeight={700}>
        导带
      </text>
      <text x={172} y={180} fill={C.muted} fontSize={15}>
        CONDUCTION BAND — 几乎空着
      </text>
      <circle cx={electronX} cy={electronY} r={11} fill={C.cyan} filter="url(#semi-glow)" />

      {/* 价带 */}
      <rect x={150} y={396} width={660} height={100} rx={10} fill="rgba(67,139,255,0.14)" stroke={C.blue} strokeWidth={2} />
      <text x={172} y={444} fill={C.blue} fontSize={26} fontWeight={700}>
        价带
      </text>
      <text x={172} y={472} fill={C.muted} fontSize={15}>
        VALENCE BAND — 几乎填满
      </text>
      {valenceDots.map((d, i) => {
        const near = d.x === 332 && d.y === 414;
        if (near) return null;
        return <circle key={i} cx={d.x + orbit} cy={d.y} r={6} fill="rgba(140,200,255,0.85)" />;
      })}
      {jump > 0.15 ? (
        <circle cx={332} cy={414} r={9} fill="none" stroke={C.gold} strokeWidth={2} strokeDasharray="4 4" />
      ) : null}

      {/* 禁带 */}
      <rect x={150} y={200} width={660} height={196} fill="rgba(255,255,255,0.02)" />
      <line x1={580} y1={200} x2={580} y2={396} stroke={C.gold} strokeWidth={2} strokeDasharray="9 8" />
      <path d="M580 200 l-9 16 M580 200 l9 16 M580 396 l-9 -16 M580 396 l9 -16" stroke={C.gold} strokeWidth={2} fill="none" />
      <text x={604} y={284} fill={C.gold} fontSize={26} fontWeight={800}>
        禁带
      </text>
      <text x={604} y={312} fill={C.gold} fontSize={18}>
        Eg ≈ 1.1 eV
      </text>
      <text x={604} y={336} fill={C.muted} fontSize={15}>
        SILICON BAND GAP
      </text>

      <Label x={700} y={560} zh="电子吸收能量跃迁到导带" en="Electrons jump when they gain energy" color={C.white} size={22} />
    </svg>
  );
};

/* ---------------- 场景 3：掺杂 ---------------- */
const SceneThree: React.FC<{ frame: number }> = ({ frame }) => {
  const reveal = enter(frame, 4, 30);
  const drift = (frame / 90) % 1;

  const lattice = (startX: number, startY: number) =>
    Array.from({ length: 12 }, (_, i) => ({
      x: startX + (i % 4) * 78,
      y: startY + Math.floor(i / 4) * 74,
    }));

  const nAtoms = lattice(96, 210);
  const pAtoms = lattice(552, 210);

  const electrons = Array.from({ length: 4 }, (_, i) => {
    const p = (drift + i * 0.24) % 1;
    return { x: 92 + p * 300, y: 300 + Math.sin(frame / 12 + i * 2) * 34, o: 0.35 + p * 0.6 };
  });
  const holes = Array.from({ length: 4 }, (_, i) => {
    const p = (drift + i * 0.24) % 1;
    return { x: 850 - p * 300, y: 300 + Math.sin(frame / 13 + i * 2.4) * 34, o: 0.35 + p * 0.6 };
  });

  return (
    <svg viewBox="0 0 950 610" width="100%" height="100%">
      <Defs />

      <rect x={44} y={96} width={416} height={446} rx={26} fill="rgba(64,224,176,0.07)" stroke="rgba(64,224,176,0.55)" strokeWidth={2} />
      <rect x={490} y={96} width={416} height={446} rx={26} fill="rgba(165,139,255,0.07)" stroke="rgba(165,139,255,0.55)" strokeWidth={2} />

      <text x={78} y={152} fill={C.green} fontSize={34} fontWeight={800}>
        N 型
      </text>
      <text x={78} y={182} fill={C.muted} fontSize={16}>
        掺磷 · 多自由电子
      </text>
      <text x={524} y={152} fill={C.purple} fontSize={34} fontWeight={800}>
        P 型
      </text>
      <text x={524} y={182} fill={C.muted} fontSize={16}>
        掺硼 · 多空穴
      </text>

      <g opacity={reveal}>
        {nAtoms.map((a, i) =>
          i === 5 ? null : (
            <g key={i}>
              <circle cx={a.x} cy={a.y} r={19} fill="rgba(67,139,255,0.18)" stroke="rgba(104,240,255,0.65)" strokeWidth={1.6} />
              <text x={a.x} y={a.y + 5} fill={C.white} fontSize={13} textAnchor="middle">
                Si
              </text>
            </g>
          ),
        )}
        {pAtoms.map((a, i) =>
          i === 6 ? null : (
            <g key={i}>
              <circle cx={a.x} cy={a.y} r={19} fill="rgba(67,139,255,0.18)" stroke="rgba(165,139,255,0.65)" strokeWidth={1.6} />
              <text x={a.x} y={a.y + 5} fill={C.white} fontSize={13} textAnchor="middle">
                Si
              </text>
            </g>
          ),
        )}

        {/* 磷原子 */}
        <circle cx={nAtoms[5].x} cy={nAtoms[5].y} r={25} fill="rgba(64,224,176,0.35)" stroke={C.green} strokeWidth={2.4} />
        <text x={nAtoms[5].x} y={nAtoms[5].y + 7} fill={C.white} fontSize={17} fontWeight={800} textAnchor="middle">
          P
        </text>
        {/* 硼原子 */}
        <circle cx={pAtoms[6].x} cy={pAtoms[6].y} r={25} fill="rgba(165,139,255,0.35)" stroke={C.purple} strokeWidth={2.4} />
        <text x={pAtoms[6].x} y={pAtoms[6].y + 7} fill={C.white} fontSize={17} fontWeight={800} textAnchor="middle">
          B
        </text>
      </g>

      {electrons.map((e, i) => (
        <g key={`e${i}`} opacity={e.o}>
          <circle cx={e.x} cy={e.y} r={9} fill={C.cyan} filter="url(#semi-glow)" />
          <text x={e.x} y={e.y + 4} fill="#04202C" fontSize={11} fontWeight={900} textAnchor="middle">
            −
          </text>
        </g>
      ))}
      {holes.map((h, i) => (
        <g key={`h${i}`} opacity={h.o}>
          <circle cx={h.x} cy={h.y} r={10} fill="rgba(165,139,255,0.22)" stroke={C.purple} strokeWidth={2} />
          <text x={h.x} y={h.y + 5} fill={C.purple} fontSize={12} fontWeight={900} textAnchor="middle">
            +
          </text>
        </g>
      ))}

      <Label x={252} y={560} zh="自由电子 Free electrons" color={C.green} size={22} />
      <Label x={698} y={560} zh="空穴 Holes" color={C.purple} size={22} />
    </svg>
  );
};

/* ---------------- 场景 4：PN 结 ---------------- */
const SceneFour: React.FC<{ frame: number }> = ({ frame }) => {
  const reveal = enter(frame, 4, 30);
  const settle = enter(frame, 22, 40);
  const half = 26 + settle * 26 + Math.sin(frame / 22) * 2;
  const midX = 465;

  const pIons = Array.from({ length: 5 }, (_, i) => ({ x: midX - half + 13, y: 200 + i * 42 }));
  const nIons = Array.from({ length: 5 }, (_, i) => ({ x: midX + half - 13, y: 200 + i * 42 }));

  const flow = (frame / 70) % 1;

  return (
    <svg viewBox="0 0 950 610" width="100%" height="100%">
      <Defs />

      <rect x={110} y={92} width={355} height={318} fill="url(#semi-pn-p)" stroke="rgba(255,158,109,0.7)" strokeWidth={2} />
      <rect x={465} y={92} width={355} height={318} fill="url(#semi-pn-n)" stroke="rgba(104,240,255,0.7)" strokeWidth={2} />

      <text x={287} y={182} fill={C.orange} fontSize={44} fontWeight={800} textAnchor="middle">
        P
      </text>
      <text x={287} y={214} fill={C.muted} fontSize={16} textAnchor="middle">
        多空穴 Holes
      </text>
      <text x={643} y={182} fill={C.cyan} fontSize={44} fontWeight={800} textAnchor="middle">
        N
      </text>
      <text x={643} y={214} fill={C.muted} fontSize={16} textAnchor="middle">
        多电子 Electrons
      </text>

      {/* 耗尽层 */}
      <rect x={midX - half} y={92} width={half * 2} height={318} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.35)" strokeDasharray="6 6" />
      {pIons.map((p, i) => (
        <g key={`p${i}`} opacity={settle}>
          <circle cx={p.x} cy={p.y} r={10} fill="rgba(255,158,109,0.28)" stroke={C.orange} strokeWidth={1.6} />
          <text x={p.x} y={p.y + 4} fill={C.orange} fontSize={12} fontWeight={900} textAnchor="middle">
            −
          </text>
        </g>
      ))}
      {nIons.map((p, i) => (
        <g key={`n${i}`} opacity={settle}>
          <circle cx={p.x} cy={p.y} r={10} fill="rgba(104,240,255,0.28)" stroke={C.cyan} strokeWidth={1.6} />
          <text x={p.x} y={p.y + 4} fill={C.cyan} fontSize={12} fontWeight={900} textAnchor="middle">
            +
          </text>
        </g>
      ))}
      <text x={midX} y={76} fill={C.white} fontSize={18} textAnchor="middle" opacity={settle}>
        耗尽层 Depletion
      </text>

      {/* 扩散 */}
      {[0, 1, 2].map((i) => {
        const p = (flow + i * 0.33) % 1;
        const x = 600 - p * 260;
        const o = Math.sin(p * Math.PI);
        return (
          <g key={i} opacity={o * 0.9}>
            <circle cx={x} cy={292} r={7} fill={C.cyan} />
          </g>
        );
      })}

      <path d="M600 434 H432" stroke="rgba(159,182,204,0.55)" strokeWidth={2} strokeDasharray="7 7" />
      <path d="M432 434 l14 -7 M432 434 l14 7" stroke="rgba(159,182,204,0.55)" strokeWidth={2} fill="none" />
      <text x={620} y={440} fill={C.muted} fontSize={16} textAnchor="start">
        载流子扩散 Diffusion
      </text>

      {/* 内建电场 */}
      <g opacity={settle}>
        <line x1={600} y1={488} x2={432} y2={488} stroke={C.gold} strokeWidth={4} />
        <path d="M432 488 l18 -10 M432 488 l18 10" stroke={C.gold} strokeWidth={4} fill="none" strokeLinecap="round" />
        <text x={620} y={495} fill={C.gold} fontSize={17} textAnchor="start">
          内建电场 E
        </text>
      </g>

      {/* 二极管符号 */}
      <g transform="translate(420, 552)" opacity={reveal}>
        <path d="M-18 -13 L-18 13 L12 0 Z" fill="rgba(104,240,255,0.7)" stroke={C.cyan} strokeWidth={2} />
        <line x1={20} y1={-15} x2={20} y2={15} stroke={C.cyan} strokeWidth={3} />
        <text x={46} y={6} fill={C.muted} fontSize={16} textAnchor="start">
          单向导电 · One-way conduction
        </text>
      </g>
    </svg>
  );
};

/* ---------------- 场景 5：晶体管与芯片 ---------------- */
const SceneFive: React.FC<{ frame: number }> = ({ frame }) => {
  const reveal = enter(frame, 4, 30);
  const pulse = (frame % 90) / 90;
  const gateOn = pulse > 0.35 && pulse < 0.85;
  const channelGlow = gateOn ? 1 : 0.15;
  const flow = (frame / 22) % 1;

  const cells = Array.from({ length: 64 }, (_, i) => {
    const lit = (i * 7 + Math.floor(frame / 6)) % 11 < 5;
    return lit;
  });

  return (
    <svg viewBox="0 0 950 610" width="100%" height="100%">
      <Defs />

      <text x={70} y={92} fill={C.cyan} fontSize={20} fontWeight={700} letterSpacing={2}>
        MOSFET · 电压控制的开关
      </text>

      {/* 衬底 */}
      <rect x={60} y={250} width={420} height={150} rx={8} fill="rgba(67,139,255,0.14)" stroke="rgba(104,240,255,0.45)" strokeWidth={2} />
      <text x={270} y={382} fill={C.muted} fontSize={15} textAnchor="middle">
        P 型衬底 Substrate
      </text>
      {/* 源漏 */}
      <rect x={96} y={250} width={96} height={54} rx={6} fill="rgba(64,224,176,0.35)" stroke={C.green} strokeWidth={2} />
      <rect x={348} y={250} width={96} height={54} rx={6} fill="rgba(64,224,176,0.35)" stroke={C.green} strokeWidth={2} />
      <text x={144} y={240} fill={C.green} fontSize={15} textAnchor="middle">
        源 S
      </text>
      <text x={396} y={240} fill={C.green} fontSize={15} textAnchor="middle">
        漏 D
      </text>
      {/* 氧化层 + 栅极 */}
      <rect x={192} y={238} width={156} height={10} fill="rgba(255,215,131,0.55)" stroke={C.gold} strokeWidth={1.5} />
      <rect x={210} y={188} width={120} height={44} rx={6} fill="rgba(255,215,131,0.28)" stroke={C.gold} strokeWidth={2} />
      <text x={270} y={216} fill={C.gold} fontSize={16} textAnchor="middle" fontWeight={700}>
        栅 G
      </text>
      <text x={270} y={176} fill={gateOn ? C.cyan : C.muted} fontSize={14} textAnchor="middle">
        {gateOn ? "V_G ON" : "V_G OFF"}
      </text>

      {/* 沟道电子 */}
      {[0, 1, 2, 3, 4].map((i) => {
        const p = (flow + i * 0.2) % 1;
        return (
          <circle
            key={i}
            cx={200 + p * 140}
            cy={294}
            r={6}
            fill={C.cyan}
            opacity={channelGlow}
            filter="url(#semi-glow)"
          />
        );
      })}
      <rect x={192} y={286} width={156} height={16} rx={8} fill={C.cyan} opacity={0.12 + channelGlow * 0.28} />

      {/* 芯片 */}
      <g opacity={reveal}>
        <rect x={552} y={120} width={300} height={300} rx={18} fill="rgba(9,21,34,0.9)" stroke="rgba(104,240,255,0.5)" strokeWidth={2} />
        {cells.map((lit, i) => {
          const x = 572 + (i % 8) * 34;
          const y = 140 + Math.floor(i / 8) * 34;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={26}
              height={26}
              rx={4}
              fill={lit ? "rgba(104,240,255,0.55)" : "rgba(104,240,255,0.10)"}
              stroke="rgba(104,240,255,0.35)"
              strokeWidth={1}
            />
          );
        })}
        <text x={702} y={466} fill={C.white} fontSize={30} fontWeight={900} textAnchor="middle">
          10¹⁰+
        </text>
        <text x={702} y={494} fill={C.muted} fontSize={15} textAnchor="middle">
          TRANSISTORS PER CHIP
        </text>
      </g>

      <Label x={270} y={510} zh="晶体管 Transistor" en="A tiny voltage-controlled switch" color={C.white} size={22} />
    </svg>
  );
};

/* ---------------- 场景 6：一粒沙的旅程 ---------------- */
const SceneSix: React.FC<{ frame: number }> = ({ frame }) => {
  const stages = [
    { zh: "沙粒", en: "Sand", x: 130 },
    { zh: "硅锭", en: "Ingot", x: 360 },
    { zh: "晶圆", en: "Wafer", x: 590 },
    { zh: "芯片", en: "Chip", x: 820 },
  ];
  const flow = (frame / 80) % 1;

  return (
    <svg viewBox="0 0 950 610" width="100%" height="100%">
      <Defs />

      <line x1={110} y1={270} x2={860} y2={270} stroke="rgba(159,182,204,0.35)" strokeWidth={2} strokeDasharray="10 10" />
      {[0, 1, 2].map((i) => {
        const p = (flow + i * 0.33) % 1;
        const x = 120 + p * 700;
        return (
          <circle key={i} cx={x} cy={270} r={7} fill={C.cyan} opacity={0.7} filter="url(#semi-glow)" />
        );
      })}

      {stages.map((s, i) => {
        const p = enter(frame, 6 + i * 14, 26);
        const scale = 0.7 + p * 0.3;
        return (
          <g key={s.zh} transform={`translate(${s.x}, 270) scale(${scale})`} opacity={p}>
            <circle r={64} fill="rgba(67,139,255,0.10)" stroke="rgba(104,240,255,0.5)" strokeWidth={2} />
            {i === 0 ? (
              <g>
                {[
                  [0, 12], [-20, 4], [20, 6], [-10, -6], [12, -4], [0, -16],
                ].map(([dx, dy], k) => (
                  <circle key={k} cx={dx} cy={dy + 8} r={6} fill={C.gold} opacity={0.95} />
                ))}
              </g>
            ) : null}
            {i === 1 ? (
              <g>
                <rect x={-22} y={-34} width={44} height={68} rx={8} fill="rgba(159,182,204,0.45)" stroke={C.muted} strokeWidth={2} />
                <line x1={-22} y1={-18} x2={22} y2={-18} stroke={C.muted} strokeWidth={1.5} />
              </g>
            ) : null}
            {i === 2 ? (
              <g>
                <circle r={38} fill="url(#semi-wafer)" stroke={C.cyan} strokeWidth={2} />
                <circle r={24} fill="none" stroke="rgba(104,240,255,0.45)" strokeWidth={1.2} />
                <circle r={11} fill="none" stroke="rgba(104,240,255,0.45)" strokeWidth={1.2} />
              </g>
            ) : null}
            {i === 3 ? (
              <g>
                <rect x={-30} y={-30} width={60} height={60} rx={8} fill="rgba(64,224,176,0.25)" stroke={C.green} strokeWidth={2} />
                {[0, 1, 2].map((r) =>
                  [0, 1, 2].map((c) => (
                    <rect key={`${r}-${c}`} x={-20 + c * 15} y={-20 + r * 15} width={10} height={10} rx={2} fill={C.green} opacity={0.6} />
                  )),
                )}
              </g>
            ) : null}
            <text y={100} fill={C.white} fontSize={22} fontWeight={700} textAnchor="middle">
              {s.zh}
            </text>
            <text y={124} fill={C.muted} fontSize={14} textAnchor="middle">
              {s.en}
            </text>
          </g>
        );
      })}

      <text x={475} y={520} fill={C.cyan} fontSize={30} fontWeight={900} textAnchor="middle" letterSpacing={6}>
        Si → INGOT → WAFER → CHIP
      </text>
    </svg>
  );
};

export const SemiconductorVisual: React.FC<{ sceneId: number; frame: number }> = ({
  sceneId,
  frame,
}) => {
  switch (sceneId) {
    case 1:
      return <SceneOne frame={frame} />;
    case 2:
      return <SceneTwo frame={frame} />;
    case 3:
      return <SceneThree frame={frame} />;
    case 4:
      return <SceneFour frame={frame} />;
    case 5:
      return <SceneFive frame={frame} />;
    default:
      return <SceneSix frame={frame} />;
  }
};
