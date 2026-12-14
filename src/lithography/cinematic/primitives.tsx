import React from "react";
import { C, mulberry32, useSafeId } from "./theme";

export const Wafer: React.FC<{
  x?: number;
  y?: number;
  rx?: number;
  ry?: number;
  frame: number;
  exposure?: number;
  grid?: boolean;
  rotation?: number;
}> = ({ x = 960, y = 460, rx = 580, ry = 225, frame, exposure = 1, grid = true, rotation = 0 }) => {
  const id = useSafeId("wafer");
  const speckles = React.useMemo(() => {
    const rng = mulberry32(1934);
    return Array.from({ length: 44 }, () => ({
      x: (rng() - 0.5) * rx * 1.8,
      y: (rng() - 0.5) * ry * 1.6,
      r: 0.5 + rng() * 1.5,
      o: 0.06 + rng() * 0.16,
    }));
  }, [rx, ry]);
  const sweepX = x - rx * 1.4 + ((frame * 4.2) % (rx * 2.8));

  return (
    <g transform={`rotate(${rotation} ${x} ${y})`}>
      <defs>
        <radialGradient id={`${id}-body`} cx="34%" cy="24%" r="80%">
          <stop offset="0%" stopColor="#566D86" />
          <stop offset="24%" stopColor="#2D4056" />
          <stop offset="58%" stopColor="#142338" />
          <stop offset="82%" stopColor="#0B1322" />
          <stop offset="100%" stopColor="#030711" />
        </radialGradient>
        <linearGradient id={`${id}-film`} x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0%" stopColor="#66C6D9" stopOpacity="0.06" />
          <stop offset="24%" stopColor="#9682E8" stopOpacity="0.18" />
          <stop offset="46%" stopColor="#D2A56A" stopOpacity="0.11" />
          <stop offset="68%" stopColor="#527BC4" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#65C2BE" stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id={`${id}-sweep`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#BFD8FF" stopOpacity="0" />
          <stop offset="46%" stopColor="#BFD8FF" stopOpacity="0.03" />
          <stop offset="52%" stopColor="#E6EEFF" stopOpacity="0.28" />
          <stop offset="60%" stopColor="#9DAEFF" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#9DAEFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} />
        </clipPath>
      </defs>

      <ellipse cx={x + 10} cy={y + ry * 0.32} rx={rx * 1.02} ry={ry * 0.88} fill="#000" opacity="0.56" filter="blur(22px)" />
      <ellipse cx={x} cy={y + 8} rx={rx} ry={ry} fill="#050912" stroke="#26364A" strokeWidth="3" />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-body)`} />

      <g clipPath={`url(#${id}-clip)`}>
        {grid ? (
          <g opacity={0.2 + exposure * 0.46}>
            {Array.from({ length: 19 }, (_, i) => {
              const px = x - rx + i * ((rx * 2) / 18);
              return <line key={`v-${i}`} x1={px} y1={y - ry} x2={px} y2={y + ry} stroke="#9BB7D4" strokeWidth="1" />;
            })}
            {Array.from({ length: 10 }, (_, i) => {
              const py = y - ry + i * ((ry * 2) / 9);
              return <line key={`h-${i}`} x1={x - rx} y1={py} x2={x + rx} y2={py} stroke="#9BB7D4" strokeWidth="1" />;
            })}
            {Array.from({ length: 72 }, (_, i) => {
              const col = i % 12;
              const row = Math.floor(i / 12);
              const px = x - rx * 0.78 + col * (rx * 1.56 / 11);
              const py = y - ry * 0.68 + row * (ry * 1.36 / 5);
              return (
                <g key={`die-${i}`} opacity={exposure * (0.2 + ((i * 7) % 9) / 18)}>
                  <rect x={px - 12} y={py - 7} width="24" height="14" fill="none" stroke={i % 3 === 0 ? C.gold : C.duv} strokeWidth="0.8" />
                  <path d={`M ${px - 9} ${py + 3} h 6 v -6 h 8 M ${px - 7} ${py - 3} h 4`} fill="none" stroke="#D5E4FF" strokeWidth="0.7" />
                </g>
              );
            })}
          </g>
        ) : null}
        <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-film)`} opacity={0.72} />
        <rect x={sweepX} y={y - ry * 1.4} width={rx * 0.42} height={ry * 2.8} fill={`url(#${id}-sweep)`} transform={`skewX(-18)`} />
        {speckles.map((s, i) => (
          <circle key={i} cx={x + s.x} cy={y + s.y} r={s.r} fill="#E1ECFF" opacity={s.o} />
        ))}
      </g>

      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="none" stroke="#A9C6E8" strokeOpacity="0.38" strokeWidth="1.5" />
      <path d={`M ${x - rx * 0.72} ${y - ry * 0.7} A ${rx} ${ry} 0 0 1 ${x + rx * 0.16} ${y - ry * 0.98}`} fill="none" stroke="#E4EDFF" strokeOpacity="0.34" strokeWidth="2.2" />
      <path d={`M ${x - 12} ${y + ry - 2} l 12 9 12 -9`} fill="#02050A" stroke="#5F7791" strokeWidth="1" />
    </g>
  );
};

export const ReticlePlate: React.FC<{
  x: number;
  y: number;
  width: number;
  height?: number;
  frame: number;
  active?: number;
  compact?: boolean;
}> = ({ x, y, width, height = 56, frame, active = 1, compact = false }) => {
  const id = useSafeId("reticle");
  const count = compact ? 6 : 9;
  const cell = width / (count * 1.65);
  const gap = cell * 0.65;
  return (
    <g opacity={active}>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DDEAFF" stopOpacity="0.40" />
          <stop offset="18%" stopColor="#88A9D1" stopOpacity="0.10" />
          <stop offset="72%" stopColor="#43628A" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#C1D8F5" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id={`${id}-chrome`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#202733" />
          <stop offset="30%" stopColor="#8794A2" />
          <stop offset="50%" stopColor="#303A46" />
          <stop offset="82%" stopColor="#9B8B72" />
          <stop offset="100%" stopColor="#242A32" />
        </linearGradient>
      </defs>
      <rect x={x - 14} y={y - 8} width={width + 28} height={height + 16} rx="5" fill="#03060A" opacity="0.7" filter="blur(10px)" />
      <rect x={x} y={y} width={width} height={height} rx="3" fill={`url(#${id}-glass)`} stroke="#B8D2F1" strokeOpacity="0.38" />
      <rect x={x} y={y + 5} width={width} height={height - 10} fill="#0A0E14" opacity="0.66" />
      {Array.from({ length: count }, (_, i) => {
        const px = x + gap * 0.6 + i * (cell + gap);
        const on = 0.72 + 0.28 * Math.sin(frame / 16 + i * 0.8);
        return (
          <g key={i}>
            <rect x={px} y={y + 5} width={cell} height={height - 10} fill="#AEBFFF" opacity={0.09 + active * 0.13 * on} />
            <line x1={px} y1={y + 6} x2={px} y2={y + height - 6} stroke="#E4E9FF" strokeOpacity={0.26 * active} />
          </g>
        );
      })}
      <path d={`M ${x} ${y + 2} H ${x + width}`} stroke="#F0F5FF" strokeOpacity="0.52" strokeWidth="1.5" />
      <rect x={x + width * 0.08} y={y - 3} width={width * 0.84} height="3" fill={`url(#${id}-chrome)`} opacity="0.8" />
    </g>
  );
};

export const GlassLens: React.FC<{
  cx: number;
  cy: number;
  width: number;
  thickness: number;
  tint?: "duv" | "euv";
  opacity?: number;
}> = ({ cx, cy, width, thickness, tint = "duv", opacity = 1 }) => {
  const id = useSafeId("lens");
  const color = tint === "duv" ? "#A9BDFF" : "#D6A6FF";
  const d = `M ${cx - width / 2} ${cy} Q ${cx - width * 0.28} ${cy - thickness} ${cx} ${cy - thickness} Q ${cx + width * 0.28} ${cy - thickness} ${cx + width / 2} ${cy} Q ${cx + width * 0.28} ${cy + thickness} ${cx} ${cy + thickness} Q ${cx - width * 0.28} ${cy + thickness} ${cx - width / 2} ${cy} Z`;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#D8E4FF" stopOpacity="0.38" />
          <stop offset="12%" stopColor={color} stopOpacity="0.10" />
          <stop offset="48%" stopColor="#5F83B7" stopOpacity="0.04" />
          <stop offset="78%" stopColor={color} stopOpacity="0.14" />
          <stop offset="100%" stopColor="#EEF4FF" stopOpacity="0.44" />
        </linearGradient>
      </defs>
      <path d={d} fill="#000" opacity="0.42" transform="translate(7 9)" filter="blur(8px)" />
      <path d={d} fill={`url(#${id}-glass)`} stroke={color} strokeOpacity="0.42" strokeWidth="1.4" />
      <path d={`M ${cx - width * 0.42} ${cy - 2} Q ${cx - width * 0.2} ${cy - thickness * 0.76} ${cx} ${cy - thickness * 0.9}`} fill="none" stroke="#F2F5FF" strokeOpacity="0.46" strokeWidth="2" />
      <path d={`M ${cx + width * 0.38} ${cy + 2} Q ${cx + width * 0.18} ${cy + thickness * 0.7} ${cx} ${cy + thickness * 0.84}`} fill="none" stroke={color} strokeOpacity="0.20" strokeWidth="2" />
    </g>
  );
};

export const BeamParticles: React.FC<{
  frame: number;
  points: Array<[number, number]>;
  count?: number;
  color?: string;
  speed?: number;
  opacity?: number;
}> = ({ frame, points, count = 12, color = C.duvHot, speed = 0.012, opacity = 1 }) => {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  return (
    <g opacity={opacity}>
      {Array.from({ length: count }, (_, i) => {
        let distance = (((frame * speed + i / count) % 1) + 1) % 1 * total;
        let segment = 0;
        while (segment < lengths.length - 1 && distance > lengths[segment]) {
          distance -= lengths[segment];
          segment += 1;
        }
        const p0 = points[segment];
        const p1 = points[segment + 1];
        const t = lengths[segment] ? distance / lengths[segment] : 0;
        return (
          <circle
            key={i}
            cx={p0[0] + (p1[0] - p0[0]) * t}
            cy={p0[1] + (p1[1] - p0[1]) * t}
            r={i % 4 === 0 ? 3 : 1.8}
            fill={color}
            opacity={0.25 + 0.65 * Math.sin(((i + frame * 0.03) % count) / count * Math.PI) ** 2}
            filter={i % 4 === 0 ? "blur(0.7px)" : undefined}
          />
        );
      })}
    </g>
  );
};

export const SectionTitle: React.FC<{
  index: string;
  title: string;
  subtitle: string;
  opacity?: number;
}> = ({ index, title, subtitle, opacity = 1 }) => (
  <div style={{ position: "absolute", left: 100, top: 68, opacity, fontFamily: '"Helvetica Neue", "Hiragino Sans GB", Arial, sans-serif' }}>
    <div style={{ color: C.duv, fontSize: 13, letterSpacing: 5 }}>{index}</div>
    <div style={{ color: C.white, fontSize: 34, fontWeight: 300, letterSpacing: 3, marginTop: 12 }}>{title}</div>
    <div style={{ color: C.muted, fontSize: 15, letterSpacing: 2, marginTop: 10 }}>{subtitle}</div>
  </div>
);
