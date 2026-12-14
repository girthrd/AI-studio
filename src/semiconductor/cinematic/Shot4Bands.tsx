import React from "react";
import { AbsoluteFill } from "remotion";
import { C, Camera, TechLabel, progress, tr } from "./theme";

type Plane = {
  nearY: number;
  farY: number;
  nearL: number;
  nearR: number;
  farL: number;
  farR: number;
};

const VALENCE: Plane = { nearY: 706, farY: 596, nearL: 130, nearR: 1790, farL: 300, farR: 1620 };
const CONDUCTION: Plane = { nearY: 342, farY: 232, nearL: 186, nearR: 1734, farL: 340, farR: 1580 };

const at = (p: Plane, u: number, v: number) => ({
  x: (p.nearL + (p.nearR - p.nearL) * u) * (1 - v) + (p.farL + (p.farR - p.farL) * u) * v,
  y: p.nearY * (1 - v) + p.farY * v,
});

const quad = (p: Plane) => `${p.nearL},${p.nearY} ${p.nearR},${p.nearY} ${p.farR},${p.farY} ${p.farL},${p.farY}`;

const blurStyle = (v: number) => (v > 0.15 ? { filter: `blur(${v}px)` } : undefined);

const Bands: React.FC<{
  frame: number;
  dur: number;
  valenceBlur: number;
  conductionBlur: number;
}> = ({ frame, dur, valenceBlur, conductionBlur }) => {
  const appear = progress(frame, 6, 46);
  const jumpStart = dur * 0.4;
  const jumpEnd = dur * 0.53;
  const photonStart = dur * 0.29;

  const jump = progress(frame, jumpStart, jumpEnd);
  const target = at(CONDUCTION, 0.46, 0.44);
  const origin = at(VALENCE, 0.46, 0.44);
  const ctrlX = origin.x + 138;
  const ctrlY = (origin.y + target.y) / 2;
  const bx =
    (1 - jump) * (1 - jump) * origin.x + 2 * (1 - jump) * jump * ctrlX + jump * jump * target.x;
  const by =
    (1 - jump) * (1 - jump) * origin.y + 2 * (1 - jump) * jump * ctrlY + jump * jump * target.y;

  const photon = progress(frame, photonStart, jumpStart);
  const photonX = -260 + (origin.x + 150) * photon;

  const electrons = [0.09, 0.18, 0.27, 0.35, 0.46, 0.58, 0.68, 0.77, 0.87];

  return (
    <svg viewBox="0 0 1920 823" width="100%" height="100%">
      <defs>
        <linearGradient id="planeGlass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(168,210,238,0.42)" />
          <stop offset="16%" stopColor="rgba(112,158,192,0.24)" />
          <stop offset="70%" stopColor="rgba(58,94,120,0.13)" />
          <stop offset="100%" stopColor="rgba(32,56,74,0.05)" />
        </linearGradient>
        <linearGradient id="planeEdge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,230,192,0.95)" />
          <stop offset="42%" stopColor="rgba(208,238,255,0.7)" />
          <stop offset="100%" stopColor="rgba(198,232,255,0.18)" />
        </linearGradient>
        <radialGradient id="electronBody" cx="34%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFDF6" />
          <stop offset="42%" stopColor="#FFDCA8" />
          <stop offset="100%" stopColor="#B4703A" />
        </radialGradient>
        <radialGradient id="electronGlow">
          <stop offset="0%" stopColor="rgba(255,206,150,0.65)" />
          <stop offset="100%" stopColor="rgba(255,180,110,0)" />
        </radialGradient>
        <radialGradient id="gapGlow">
          <stop offset="0%" stopColor="rgba(176,214,240,0.16)" />
          <stop offset="100%" stopColor="rgba(176,214,240,0)" />
        </radialGradient>
      </defs>

      <ellipse cx="960" cy="470" rx="860" ry="380" fill="url(#gapGlow)" opacity={appear} />

      {/* 导带 */}
      <g opacity={appear} style={blurStyle(conductionBlur)}>
        <polygon points={quad(CONDUCTION)} fill="url(#planeGlass)" />
        <line
          x1={CONDUCTION.nearL}
          y1={CONDUCTION.nearY}
          x2={CONDUCTION.nearR}
          y2={CONDUCTION.nearY}
          stroke="url(#planeEdge)"
          strokeWidth="2"
        />
        <line
          x1={CONDUCTION.farL}
          y1={CONDUCTION.farY}
          x2={CONDUCTION.farR}
          y2={CONDUCTION.farY}
          stroke="rgba(198,232,255,0.10)"
          strokeWidth="1"
        />
      </g>

      {/* 禁带标注 */}
      <g opacity={appear * 0.9} style={blurStyle(Math.max(valenceBlur, conductionBlur) * 0.5)}>
        <line x1="1806" y1={CONDUCTION.nearY} x2="1806" y2={VALENCE.farY} stroke="rgba(210,226,238,0.28)" strokeWidth="1" />
        <line x1="1790" y1={CONDUCTION.nearY} x2="1822" y2={CONDUCTION.nearY} stroke="rgba(210,226,238,0.28)" strokeWidth="1" />
        <line x1="1790" y1={VALENCE.farY} x2="1822" y2={VALENCE.farY} stroke="rgba(210,226,238,0.28)" strokeWidth="1" />
      </g>

      {/* 价带与电子 */}
      <g opacity={appear} style={blurStyle(valenceBlur)}>
        <polygon points={quad(VALENCE)} fill="url(#planeGlass)" />
        <line
          x1={VALENCE.nearL}
          y1={VALENCE.nearY}
          x2={VALENCE.nearR}
          y2={VALENCE.nearY}
          stroke="url(#planeEdge)"
          strokeWidth="2.4"
        />

        {electrons.map((u, i) => {
          if (i === 4) {
            if (jump > 0) return null;
            return (
              <g key={i}>
                <circle cx={origin.x} cy={origin.y} r="46" fill="url(#electronGlow)" opacity="0.9" />
                <circle cx={origin.x} cy={origin.y} r="11.5" fill="url(#electronBody)" />
              </g>
            );
          }
          const p = at(VALENCE, u, 0.42 + (i % 3) * 0.05);
          const breathe = Math.sin(frame / 34 + i) * 0.5 + 0.5;
          return (
            <g key={i} opacity={0.9}>
              <circle cx={p.x} cy={p.y} r={24} fill="url(#electronGlow)" opacity={0.28 + breathe * 0.2} />
              <circle cx={p.x} cy={p.y} r="7.5" fill="url(#electronBody)" />
            </g>
          );
        })}

        {jump > 0 ? (
          <g>
            <circle
              cx={origin.x}
              cy={origin.y}
              r="13"
              fill="rgba(8,14,20,0.85)"
              stroke="rgba(190,224,246,0.5)"
              strokeWidth="1.4"
              strokeDasharray="3 4"
            />
            <circle cx={origin.x} cy={origin.y} r="26" fill="none" stroke="rgba(190,224,246,0.18)" strokeWidth="1" />
          </g>
        ) : null}
      </g>

      {/* 光子与跃迁轨迹 */}
      <g opacity={appear}>
        {photon > 0 && photon < 1 ? (
          <g>
            <rect x={photonX - 150} y={origin.y - 1.5} width="150" height="3" fill="rgba(255,226,186,0.5)" style={{ filter: "blur(2px)" }} />
            <rect x={photonX - 70} y={origin.y - 0.8} width="70" height="1.6" fill="rgba(255,246,228,0.9)" />
            <circle cx={photonX} cy={origin.y} r="7" fill="rgba(255,244,220,0.9)" />
          </g>
        ) : null}

        {jump > 0 ? (
          <path
            d={`M ${origin.x} ${origin.y} Q ${ctrlX} ${ctrlY} ${target.x} ${target.y}`}
            fill="none"
            stroke="rgba(255,214,160,0.32)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="6 8"
          />
        ) : null}
      </g>

      {/* 电子进入导带 */}
      <g opacity={jump > 0.02 ? 1 : 0} style={blurStyle(conductionBlur * 0.6)}>
        <circle cx={bx} cy={by} r="44" fill="url(#electronGlow)" opacity="0.85" />
        <circle cx={bx} cy={by} r="11" fill="url(#electronBody)" />
      </g>

      {/* 能量轴 */}
      <g opacity={appear * 0.7}>
        <line x1="96" y1="250" x2="96" y2="724" stroke="rgba(210,226,238,0.22)" strokeWidth="1" />
        <path d="M 96 250 l -5 12 l 10 0 z" fill="rgba(210,226,238,0.35)" />
        <text
          x="70"
          y="470"
          fill={C.mist}
          fontSize="15"
          letterSpacing="6"
          opacity="0.55"
          transform="rotate(-90 70 470)"
        >
          ENERGY
        </text>
      </g>
    </svg>
  );
};

export const Shot4Bands: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const pan = tr(frame, 0, dur, 34, -34);
  const scale = tr(frame, 0, dur, 1.0, 1.06);
  const jump = progress(frame, dur * 0.4, dur * 0.53);
  const focusShift = progress(frame, dur * 0.4, dur * 0.56);
  const conductionBlur = 7 * (1 - focusShift);
  const valenceBlur = 7 * focusShift;

  return (
    <AbsoluteFill style={{ background: "#05080B" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(90% 80% at 42% 46%, #0B141B 0%, #060A0E 54%, #030507 100%)",
        }}
      />

      <Camera x={pan} scale={scale}>
        <Bands frame={frame} dur={dur} valenceBlur={valenceBlur} conductionBlur={conductionBlur} />
      </Camera>

      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(44% 26% at 47% 32%, rgba(186,222,248,${0.05 + jump * 0.07}), transparent 72%)`,
          mixBlendMode: "screen",
        }}
      />

      <TechLabel
        x={1832}
        y={236}
        en="Conduction band"
        zh="导带"
        align="right"
        color="#CFE6F4"
        opacity={progress(frame, dur * 0.56, dur * 0.68)}
        size={26}
      />
      <TechLabel
        x={1832}
        y={452}
        en="Band gap"
        zh="禁带  Eg ≈ 1.12 eV"
        align="right"
        color={C.sand}
        opacity={progress(frame, dur * 0.6, dur * 0.72)}
        size={26}
      />
      <TechLabel
        x={1832}
        y={640}
        en="Valence band"
        zh="价带"
        align="right"
        color="#CFE6F4"
        opacity={progress(frame, dur * 0.14, dur * 0.28) * (0.5 + 0.5 * (1 - focusShift))}
        size={26}
      />

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 150,
          background: "linear-gradient(180deg, rgba(3,5,7,0.9), rgba(3,5,7,0))",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 190,
          background: "linear-gradient(0deg, rgba(3,5,7,0.92), rgba(3,5,7,0))",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(70% 66% at 46% 48%, transparent 34%, rgba(0,0,0,0.55) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
