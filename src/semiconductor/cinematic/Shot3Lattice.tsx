import React from "react";
import { AbsoluteFill } from "remotion";
import { buildDiamondLattice, LatticeView } from "./lattice";
import { C, Camera, Layer, TechLabel, easeInOut, progress, tr } from "./theme";

const Surface: React.FC<{ frame: number }> = ({ frame }) => (
  <svg viewBox="0 0 1920 823" width="100%" height="100%">
    <defs>
      <linearGradient id="surf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#20313E" />
        <stop offset="42%" stopColor="#16242F" />
        <stop offset="100%" stopColor="#0A1218" />
      </linearGradient>
      <linearGradient id="surfSheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="rgba(255,220,178,0)" />
        <stop offset="34%" stopColor="rgba(255,220,178,0.20)" />
        <stop offset="48%" stopColor="rgba(200,236,255,0.16)" />
        <stop offset="62%" stopColor="rgba(255,220,178,0.05)" />
        <stop offset="100%" stopColor="rgba(255,220,178,0)" />
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="1920" height="823" fill="url(#surf)" />
    <rect x="0" y="0" width="1920" height="823" fill="url(#surfSheen)" transform={`translate(${Math.sin(frame / 90) * 26} 0)`} />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <line
        key={i}
        x1={-200 + i * 380}
        y1={-40}
        x2={200 + i * 380}
        y2={880}
        stroke="rgba(190,222,244,0.05)"
        strokeWidth={1.2}
      />
    ))}
  </svg>
);

export const Shot3Lattice: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const { atoms, bonds } = React.useMemo(() => buildDiamondLattice(240, 6, 3, 6), []);

  const start = 58;
  const camZ = tr(frame, start, dur, -1200, -620, easeInOut);
  const focus = tr(frame, start, dur, 1620, 1080);
  const yaw = 0.1 + (frame / dur) * 0.12;
  const pitch = 0.03 + Math.sin(frame / 210) * 0.015;

  const surfaceOpacity = 1 - progress(frame, start - 26, start + 6);
  const surfaceScale = tr(frame, 0, start + 8, 1.0, 2.3);
  const surfaceBlur = tr(frame, 10, start + 6, 0, 26);
  const latticeOpacity = progress(frame, start - 14, start + 20);
  const heat = progress(frame, dur * 0.52, dur * 0.7);

  return (
    <AbsoluteFill style={{ background: "#04070A" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(68% 60% at 38% 34%, #0D1A24 0%, #071016 52%, #030608 100%)",
        }}
      />

      <Layer opacity={surfaceOpacity} blur={surfaceBlur}>
        <Camera scale={surfaceScale}>
          <Surface frame={frame} />
        </Camera>
      </Layer>

      <Layer opacity={latticeOpacity}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(52% 48% at 40% 40%, rgba(120,180,220,0.10), transparent 70%)",
            mixBlendMode: "screen",
          }}
        />
        <LatticeView
          atoms={atoms}
          bonds={bonds}
          cam={{ x: 0, y: 0, z: camZ, yaw, pitch, focal: 1450 }}
          focus={focus}
          atomRadius={24}
          highlight={{ x: 0, y: 0, z: 1060, radius: 190, strength: heat * 0.7 }}
          sprite={() => ({ radius: 1, opacity: 1, kind: "si" })}
        />
      </Layer>

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(42% 34% at 4% 4%, rgba(3,5,7,0.92) 0%, rgba(3,5,7,0.45) 46%, rgba(3,5,7,0) 74%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(40% 30% at 96% 4%, rgba(3,5,7,0.92) 0%, rgba(3,5,7,0.4) 48%, rgba(3,5,7,0) 76%)",
        }}
      />

      <TechLabel
        x={132}
        y={118}
        en="Diamond cubic"
        zh="金刚石结构：周期排列的硅原子"
        opacity={progress(frame, start + 24, start + 58) * (1 - progress(frame, dur - 40, dur))}
        size={26}
      />

      <TechLabel
        x={1788}
        y={132}
        en="Covalent bond"
        zh="四个共价键 · 正四面体"
        opacity={progress(frame, dur * 0.56, dur * 0.7)} 
        align="right"
        size={26}
      />

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 220,
          background: "linear-gradient(0deg, rgba(3,5,7,0.9), rgba(3,5,7,0))",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 160,
          background: "linear-gradient(180deg, rgba(3,5,7,0.85), rgba(3,5,7,0))",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(74% 66% at 46% 46%, transparent 36%, rgba(0,0,0,0.55) 100%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 132,
          bottom: 96,
          fontFamily: '"Helvetica Neue", Arial, sans-serif',
          fontSize: 15,
          letterSpacing: 7,
          color: C.dim,
          opacity: 0.55,
        }}
      >
        Si · 14
      </div>
    </AbsoluteFill>
  );
};
