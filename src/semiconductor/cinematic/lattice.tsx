import React from "react";
import { CX, CY } from "./theme";

export type AtomKind = "si" | "p" | "b" | "hole";

export type LatticeAtom = {
  x: number;
  y: number;
  z: number;
  kind: AtomKind;
  key: string;
};

export type LatticeBond = { a: number; b: number };

const BASIS: [number, number, number][] = [
  [0, 0, 0],
  [0.5, 0.5, 0],
  [0.5, 0, 0.5],
  [0, 0.5, 0.5],
  [0.25, 0.25, 0.25],
  [0.75, 0.75, 0.25],
  [0.75, 0.25, 0.75],
  [0.25, 0.75, 0.75],
];

/** 金刚石立方晶格：每个硅原子与四个邻居形成正四面体共价键 */
export const buildDiamondLattice = (spacing = 160, nx = 3, ny = 2, nz = 5) => {
  const atoms: LatticeAtom[] = [];
  const seen = new Set<string>();
  const ox = (nx * spacing) / 2;
  const oy = (ny * spacing) / 2;

  for (let i = 0; i < nx; i += 1) {
    for (let j = 0; j < ny; j += 1) {
      for (let k = 0; k < nz; k += 1) {
        for (const [bx, by, bz] of BASIS) {
          const x = (i + bx) * spacing - ox;
          const y = (j + by) * spacing - oy;
          const z = (k + bz) * spacing;
          const key = `${x.toFixed(1)}|${y.toFixed(1)}|${z.toFixed(1)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          atoms.push({ x, y, z, kind: "si", key });
        }
      }
    }
  }

  const maxDist = spacing * 0.46;
  const bonds: LatticeBond[] = [];
  for (let a = 0; a < atoms.length; a += 1) {
    for (let b = a + 1; b < atoms.length; b += 1) {
      const dx = atoms[a].x - atoms[b].x;
      const dy = atoms[a].y - atoms[b].y;
      const dz = atoms[a].z - atoms[b].z;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) <= maxDist) {
        bonds.push({ a, b });
      }
    }
  }

  return { atoms, bonds };
};

export type Cam = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  focal?: number;
};

type Projected = { sx: number; sy: number; depth: number; scale: number };

const project = (x: number, y: number, z: number, cam: Cam): Projected | null => {
  const dx = x - cam.x;
  const dy = y - cam.y;
  const dz = z - cam.z;

  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const rx = dx * cy + dz * sy;
  const rz = -dx * sy + dz * cy;

  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  const ry = dy * cp - rz * sp;
  const rz2 = dy * sp + rz * cp;

  if (rz2 < 240) return null;

  const f = cam.focal ?? 1450;
  const scale = f / rz2;
  return {
    sx: CX + rx * scale,
    sy: CY + ry * scale,
    depth: rz2,
    scale,
  };
};

const ATOM_GRADIENTS: Record<AtomKind, { grad: string; rim: string }> = {
  si: { grad: "latSi", rim: "rgba(196,222,240,0.75)" },
  p: { grad: "latP", rim: "rgba(255,206,160,0.95)" },
  b: { grad: "latB", rim: "rgba(160,224,255,0.95)" },
  hole: { grad: "latHole", rim: "rgba(150,215,255,0.8)" },
};

export const LatticeDefs: React.FC = () => (
  <defs>
    <radialGradient id="latSi" cx="32%" cy="26%" r="76%">
      <stop offset="0%" stopColor="#F4FAFF" />
      <stop offset="28%" stopColor="#C8DEEC" />
      <stop offset="60%" stopColor="#82A4BC" />
      <stop offset="86%" stopColor="#466580" />
      <stop offset="100%" stopColor="#26405A" />
    </radialGradient>
    <radialGradient id="latGold" cx="32%" cy="26%" r="76%">
      <stop offset="0%" stopColor="#FFF8EA" />
      <stop offset="32%" stopColor="#FFD79C" />
      <stop offset="66%" stopColor="#D6923F" />
      <stop offset="88%" stopColor="#8A5416" />
      <stop offset="100%" stopColor="#4A2D0C" />
    </radialGradient>
    <radialGradient id="latP" cx="34%" cy="28%" r="72%">
      <stop offset="0%" stopColor="#FFF1DC" />
      <stop offset="36%" stopColor="#FFC489" />
      <stop offset="74%" stopColor="#C0713A" />
      <stop offset="100%" stopColor="#5A2E15" />
    </radialGradient>
    <radialGradient id="latB" cx="34%" cy="28%" r="72%">
      <stop offset="0%" stopColor="#EAF9FF" />
      <stop offset="36%" stopColor="#A6DDFF" />
      <stop offset="74%" stopColor="#3D7FA8" />
      <stop offset="100%" stopColor="#173A52" />
    </radialGradient>
    <radialGradient id="latHole" cx="50%" cy="50%" r="62%">
      <stop offset="0%" stopColor="rgba(10,20,28,0.9)" />
      <stop offset="58%" stopColor="rgba(20,38,52,0.9)" />
      <stop offset="100%" stopColor="rgba(127,212,255,0.15)" />
    </radialGradient>
    <radialGradient id="latGlow">
      <stop offset="0%" stopColor="rgba(186,226,255,0.32)" />
      <stop offset="55%" stopColor="rgba(120,180,220,0.10)" />
      <stop offset="100%" stopColor="rgba(120,180,220,0)" />
    </radialGradient>
    <radialGradient id="latWarmGlow">
      <stop offset="0%" stopColor="rgba(255,222,170,0.42)" />
      <stop offset="55%" stopColor="rgba(255,190,120,0.13)" />
      <stop offset="100%" stopColor="rgba(255,190,120,0)" />
    </radialGradient>
  </defs>
);

/** 画面外裁剪，减少无效元素 */
const visible = (sx: number, sy: number) =>
  sx > -320 && sx < 2240 && sy > -320 && sy < 1140;

export type Satellite = {
  x: number;
  y: number;
  z: number;
  radius: number;
  core: string;
  glow: string;
  opacity?: number;
  ring?: boolean;
};

export const LatticeView: React.FC<{
  atoms: LatticeAtom[];
  bonds: LatticeBond[];
  cam: Cam;
  focus: number;
  atomRadius?: number;
  highlight?: { x: number; y: number; z: number; radius: number; strength: number };
  satellites?: Satellite[];
  sprite: (atom: LatticeAtom, index: number) => { radius: number; opacity: number; kind: AtomKind };
}> = ({ atoms, bonds, cam, focus, atomRadius = 30, highlight, satellites = [], sprite }) => {
  const projected = atoms.map((a) => project(a.x, a.y, a.z, cam));
  const depthOf = (i: number) => projected[i]?.depth ?? -1;

  const heat = (i: number) => {
    if (!highlight || highlight.strength <= 0) return 0;
    const a = atoms[i];
    const dx = a.x - highlight.x;
    const dy = a.y - highlight.y;
    const dz = a.z - highlight.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return Math.max(0, 1 - d / highlight.radius) * highlight.strength;
  };

  const output: React.ReactNode[] = [];

  // 化学键：先画，让原子覆盖连接点
  const bondOrder = bonds
    .map((b) => ({ b, d: (depthOf(b.a) + depthOf(b.b)) / 2 }))
    .sort((p, q) => q.d - p.d);

  for (const { b, d } of bondOrder) {
    const pa = projected[b.a];
    const pb = projected[b.b];
    if (!pa || !pb || d < 0) continue;
    if (!visible(pa.sx, pa.sy) && !visible(pb.sx, pb.sy)) continue;
    const defocus = Math.min(1, Math.abs(d - focus) / 760);
    const fog = Math.max(0, 1 - Math.max(0, d - 400) / 3000);
    const h = Math.max(heat(b.a), heat(b.b));
    output.push(
      <line
        key={`b-${b.a}-${b.b}`}
        x1={pa.sx}
        y1={pa.sy}
        x2={pb.sx}
        y2={pb.sy}
        stroke={
          h > 0.02
            ? `rgba(255,206,142,${Math.min(0.9, 0.4 + h * 0.5) * (1 - defocus * 0.4)})`
            : `rgba(158,202,232,${0.42 * (1 - defocus * 0.55) * fog})`
        }
        strokeWidth={
          Math.max(1, 3.1 * ((pa.scale + pb.scale) / 2) * (1 + defocus * 0.5)) * (1 + h * 1.4)
        }
        strokeLinecap="round"
      />,
    );
  }

  const atomOrder = atoms
    .map((a, i) => ({ a, i, d: depthOf(i) }))
    .sort((p, q) => q.d - p.d);

  for (const { a, i, d } of atomOrder) {
    const p = projected[i];
    if (!p || d < 0) continue;
    if (!visible(p.sx, p.sy)) continue;
    const defocus = Math.min(1, Math.abs(d - focus) / 620);
    const fog = Math.max(0, 1 - Math.max(0, d - 500) / 2600);
    const s = sprite(a, i);
    const h = heat(i);
    const r = Math.min(150, atomRadius * p.scale * s.radius * (1 + defocus * 0.35) * (1 + h * 0.1));
    const opacity = s.opacity * fog * (1 - defocus * 0.2);
    const conf = h > 0.2 ? { grad: "latGold", rim: "rgba(255,226,180,0.95)" } : ATOM_GRADIENTS[s.kind];

    if (defocus > 0.45 || h > 0.3) {
      output.push(
        <circle
          key={`g-${a.key}`}
          cx={p.sx}
          cy={p.sy}
          r={r * (1.2 + defocus * 0.9 + h * 0.7)}
          fill={h > 0.15 ? "url(#latWarmGlow)" : "url(#latGlow)"}
          opacity={opacity * (0.3 + defocus * 0.4 + h * 0.4)}
        />,
      );
    }

    output.push(
      <circle
        key={`a-${a.key}`}
        cx={p.sx}
        cy={p.sy}
        r={r}
        fill={`url(#${conf.grad})`}
        opacity={opacity}
        stroke={h > 0.25 ? conf.rim : undefined}
        strokeWidth={h > 0.25 ? Math.max(0.8, r * 0.045) : 0}
        strokeOpacity={0.5}
      />,
    );

    if (defocus < 0.55) {
      output.push(
        <circle
          key={`s-${a.key}`}
          cx={p.sx - r * 0.32}
          cy={p.sy - r * 0.36}
          r={Math.max(1, r * 0.16)}
          fill="rgba(255,255,255,0.92)"
          opacity={opacity * (1 - defocus * 1.4) * 0.8}
        />,
      );
    }
  }

  return (
    <svg viewBox="0 0 1920 823" width="100%" height="100%">
      <LatticeDefs />
      {output}
      {satellites.map((sat, i) => {
        const p = project(sat.x, sat.y, sat.z, cam);
        if (!p) return null;
        const defocus = Math.min(1, Math.abs(p.depth - focus) / 620);
        const r = sat.radius * p.scale * (1 + defocus * 0.3);
        return (
          <g key={`sat-${i}`} opacity={(sat.opacity ?? 1) * (1 - defocus * 0.3)}>
            <circle cx={p.sx} cy={p.sy} r={r * 2.6} fill={sat.glow} opacity={0.55} />
            {sat.ring ? (
              <circle
                cx={p.sx}
                cy={p.sy}
                r={r}
                fill="rgba(6,12,18,0.9)"
                stroke={sat.core}
                strokeWidth={Math.max(1, r * 0.16)}
                strokeDasharray={`${r * 0.5} ${r * 0.42}`}
              />
            ) : (
              <circle cx={p.sx} cy={p.sy} r={r} fill={sat.core} />
            )}
          </g>
        );
      })}
    </svg>
  );
};
