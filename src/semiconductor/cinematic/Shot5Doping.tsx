import React from "react";
import { AbsoluteFill } from "remotion";
import { buildDiamondLattice, LatticeView } from "./lattice";
import { C, Camera, TechLabel, progress, tr } from "./theme";

const DOPANT_Z = 700;

export const Shot5Doping: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const { atoms, bonds } = React.useMemo(() => buildDiamondLattice(170, 5, 3, 4), []);
  const dopantIndex = React.useMemo(() => {
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    atoms.forEach((a, i) => {
      const d = a.x * a.x + a.y * a.y + (a.z - DOPANT_Z) * (a.z - DOPANT_Z);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }, [atoms]);

  const cut = dur * 0.5;
  const isN = frame < cut;
  const dopant = atoms[dopantIndex];
  const orbit = frame * 0.085;

  const viewAtoms = React.useMemo(
    () => atoms.map((a, i) => (i === dopantIndex ? { ...a, kind: isN ? "p" : "b" } : a)) as typeof atoms,
    [atoms, dopantIndex, isN],
  );

  const yaw = tr(frame, 0, dur, -0.06, 0.06);
  const focusPulse = Math.max(0, 1 - Math.abs(frame - cut) / 9);
  const focus = 1450 + 420 * focusPulse;
  const push = tr(frame, 0, dur, 1.0, 1.04);

  const satellites = isN
    ? [
        {
          x: dopant.x,
          y: dopant.y,
          z: dopant.z + 30,
          radius: 96,
          core: "rgba(255,206,150,0.10)",
          glow: "url(#latWarmGlow)",
          opacity: 0.9,
        },
        {
          x: dopant.x + Math.cos(orbit) * 118,
          y: dopant.y + Math.sin(orbit) * 74,
          z: dopant.z + Math.sin(orbit * 0.7) * 62,
          radius: 19,
          core: "#FFF8E4",
          glow: "url(#latWarmGlow)",
        },
      ]
    : [
        {
          x: dopant.x,
          y: dopant.y,
          z: dopant.z + 30,
          radius: 96,
          core: "rgba(160,224,255,0.08)",
          glow: "url(#latGlow)",
          opacity: 0.9,
        },
        {
          x: dopant.x + Math.cos(orbit) * 108,
          y: dopant.y + Math.sin(orbit) * 68,
          z: dopant.z + Math.sin(orbit * 0.7) * 58,
          radius: 24,
          core: "#9BD8FF",
          glow: "url(#latGlow)",
          ring: true,
        },
      ];

  const labelIn = progress(frame, 12, 42);
  const swapped = progress(frame, cut + 6, cut + 30);

  return (
    <AbsoluteFill style={{ background: "#04070A" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(64% 60% at ${isN ? "46% 44%" : "52% 42%"}, ${
            isN ? "#150C06" : "#071219"
          } 0%, #070C11 52%, #030608 100%)`,
          transition: "none",
        }}
      />

      <Camera scale={push}>
        <LatticeView
          atoms={viewAtoms}
          bonds={bonds}
          cam={{ x: dopant.x, y: dopant.y, z: DOPANT_Z - 1450, yaw, pitch: 0.03, focal: 2300 }}
          focus={focus}
          atomRadius={22}
          highlight={{ x: dopant.x, y: dopant.y, z: dopant.z, radius: 110, strength: isN ? 1 : 0.85 }}
          satellites={satellites}
          sprite={() => ({ radius: 1, opacity: 1, kind: "si" })}
        />
      </Camera>

      <div
        style={{
          position: "absolute",
          inset: 0,
          background: isN
            ? "radial-gradient(40% 34% at 52% 46%, rgba(255,190,120,0.10), transparent 70%)"
            : "radial-gradient(40% 34% at 52% 46%, rgba(127,212,255,0.10), transparent 70%)",
          mixBlendMode: "screen",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 520,
          background:
            "linear-gradient(0deg, rgba(3,5,7,0.95) 0%, rgba(3,5,7,0.82) 30%, rgba(3,5,7,0.32) 66%, rgba(3,5,7,0) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 1 - swapped,
        }}
      >
        <TechLabel
          x={132}
          y={556}
          en="N-type · Phosphorus"
          zh="掺磷：多出一个自由电子"
          color={C.warm}
          opacity={labelIn}
          size={30}
        />
      </div>

      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: swapped,
        }}
      >
        <TechLabel
          x={132}
          y={556}
          en="P-type · Boron"
          zh="掺硼：多出一个空穴"
          color={C.cool}
          size={30}
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 170,
          background: "linear-gradient(180deg, rgba(3,5,7,0.85), rgba(3,5,7,0))",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(62% 56% at 50% 44%, transparent 26%, rgba(0,0,0,0.72) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
