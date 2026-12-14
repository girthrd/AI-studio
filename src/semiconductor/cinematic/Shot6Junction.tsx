import React from "react";
import { AbsoluteFill } from "remotion";
import { C, Camera, TechLabel, mulberry32, progress, tr } from "./theme";

const JX = 960;
const TOP = 344;
const BOTTOM = 626;

type Carrier = { side: "p" | "n"; y: number; offset: number; speed: number; size: number };

const CARRIERS: Carrier[] = (() => {
  const rng = mulberry32(4411);
  return Array.from({ length: 22 }, (_, i) => ({
    side: i % 2 === 0 ? "p" : "n",
    y: TOP + 26 + rng() * (BOTTOM - TOP - 52),
    offset: rng(),
    speed: 0.16 + rng() * 0.22,
    size: 4 + rng() * 2.6,
  }));
})();

const IONS: { x: number; y: number; sign: "+" | "-" }[] = (() => {
  const rng = mulberry32(9091);
  const items: { x: number; y: number; sign: "+" | "-" }[] = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      items.push({
        x: JX - 46 - col * 34 + rng() * 12,
        y: TOP + 52 + row * 72 + rng() * 14,
        sign: "-",
      });
      items.push({
        x: JX + 46 + col * 34 + rng() * 12,
        y: TOP + 52 + row * 72 + rng() * 14,
        sign: "+",
      });
    }
  }
  return items;
})();

export const Shot6Junction: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const push = tr(frame, 0, dur, 1.0, 1.26);
  const width = 30 + progress(frame, dur * 0.16, dur * 0.62) * 176;
  const field = progress(frame, dur * 0.58, dur * 0.74);
  const drift = frame;

  const pLabel = progress(frame, 20, 54);
  const nLabel = progress(frame, 30, 64);
  const depLabel = progress(frame, dur * 0.5, dur * 0.64);

  return (
    <AbsoluteFill style={{ background: "#05080B" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(90% 80% at 50% 42%, #0B131A 0%, #060A0E 56%, #030507 100%)",
        }}
      />

      <Camera scale={push} origin="50% 58%" x={tr(frame, 0, dur, -30, 30)}>
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <defs>
            <linearGradient id="pRegion" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(255,158,109,0.05)" />
              <stop offset="72%" stopColor="rgba(255,158,109,0.15)" />
              <stop offset="100%" stopColor="rgba(255,196,150,0.32)" />
            </linearGradient>
            <linearGradient id="nRegion" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0%" stopColor="rgba(127,212,255,0.04)" />
              <stop offset="72%" stopColor="rgba(127,212,255,0.13)" />
              <stop offset="100%" stopColor="rgba(180,232,255,0.30)" />
            </linearGradient>
            <linearGradient id="slabTopP" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,158,109,0.03)" />
              <stop offset="100%" stopColor="rgba(255,158,109,0.12)" />
            </linearGradient>
            <linearGradient id="slabTopN" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(127,212,255,0.03)" />
              <stop offset="100%" stopColor="rgba(127,212,255,0.10)" />
            </linearGradient>
            <linearGradient id="depletionFill" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(220,236,246,0.14)" />
              <stop offset="50%" stopColor="rgba(240,246,250,0.06)" />
              <stop offset="100%" stopColor="rgba(220,236,246,0.14)" />
            </linearGradient>
            <radialGradient id="pKey">
              <stop offset="0%" stopColor="rgba(255,168,110,0.30)" />
              <stop offset="100%" stopColor="rgba(255,168,110,0)" />
            </radialGradient>
            <radialGradient id="nKey">
              <stop offset="0%" stopColor="rgba(127,212,255,0.26)" />
              <stop offset="100%" stopColor="rgba(127,212,255,0)" />
            </radialGradient>
          </defs>

          {/* 环境光：P 区暖、N 区冷，作为唯一光源 */}
          <ellipse cx="360" cy="470" rx="520" ry="300" fill="url(#pKey)" />
          <ellipse cx="1560" cy="470" rx="520" ry="300" fill="url(#nKey)" />

          {/* 硅片剖面：正面 + 顶面 */}
          <polygon points={`260,278 1660,278 1740,344 180,344`} fill="rgba(20,32,42,0.9)" />
          <polygon points={`260,278 ${JX},278 ${JX},344 180,344`} fill="url(#slabTopP)" />
          <polygon points={`${JX},278 1660,278 1740,344 ${JX},344`} fill="url(#slabTopN)" />

          <rect x="180" y={TOP} width={JX - 180} height={BOTTOM - TOP} fill="url(#pRegion)" />
          <rect x={JX} y={TOP} width={1740 - JX} height={BOTTOM - TOP} fill="url(#nRegion)" />

          {/* 外轮廓 */}
          <path
            d={`M 260 278 L 1660 278 L 1740 344 L 1740 ${BOTTOM} L 180 ${BOTTOM} L 180 344 Z`}
            fill="none"
            stroke="rgba(200,226,242,0.22)"
            strokeWidth="1.6"
          />
          <line x1="180" y1={BOTTOM} x2="1740" y2={BOTTOM} stroke="rgba(200,226,242,0.35)" strokeWidth="1.6" />

          {/* 耗尽层 */}
          <rect
            x={JX - width / 2}
            y={TOP}
            width={width}
            height={BOTTOM - TOP}
            fill="url(#depletionFill)"
          />
          <rect
            x={JX - width / 2}
            y={TOP}
            width={width}
            height={BOTTOM - TOP}
            fill="rgba(255,248,238,0.06)"
            style={{ filter: "blur(10px)" }}
          />
          <line x1={JX - width / 2} y1={TOP} x2={JX - width / 2} y2={BOTTOM} stroke="rgba(255,206,160,0.5)" strokeWidth="1.6" />
          <line x1={JX + width / 2} y1={TOP} x2={JX + width / 2} y2={BOTTOM} stroke="rgba(160,224,255,0.5)" strokeWidth="1.6" />

          {/* 固定离子 */}
          <g opacity={progress(frame, dur * 0.3, dur * 0.6)}>
            {IONS.map((ion, i) => {
              const inside = Math.abs(ion.x - JX) < width / 2 + 22;
              if (!inside) return null;
              return (
                <text
                  key={i}
                  x={ion.x}
                  y={ion.y}
                  fill={ion.sign === "+" ? "rgba(190,234,255,0.95)" : "rgba(255,216,176,0.95)"}
                  fontSize={38}
                  fontWeight={300}
                  textAnchor="middle"
                  opacity={0.62 + 0.32 * Math.sin(frame / 40 + i)}
                >
                  {ion.sign}
                </text>
              );
            })}
          </g>

          {/* 载流子扩散 */}
          {CARRIERS.map((car, i) => {
            const t = ((drift * car.speed) / 240 + car.offset) % 1;
            const from = car.side === "p" ? 210 : 1710;
            const to = car.side === "p" ? JX - width / 2 - 8 : JX + width / 2 + 8;
            const x = from + (to - from) * t;
            const fade = t < 0.06 ? t / 0.06 : t > 0.9 ? (1 - t) / 0.1 : 1;
            const warm = car.side === "p";
            return (
              <g key={i} opacity={Math.max(0, fade) * 0.95}>
                <circle cx={x} cy={car.y} r={car.size * 3.4} fill={warm ? "rgba(255,170,110,0.16)" : "rgba(127,212,255,0.16)"} />
                <circle
                  cx={x}
                  cy={car.y}
                  r={car.size}
                  fill={warm ? "rgba(255,214,170,0.95)" : "rgba(196,238,255,0.95)"}
                />
              </g>
            );
          })}

          {/* 内建电场 */}
          <g opacity={field}>
            {[0, 1, 2, 3, 4].map((i) => {
              const y = TOP + 48 + i * 56;
              const pulse = 0.55 + 0.3 * Math.sin(frame / 26 + i);
              const x1 = JX + width / 2 + 16;
              const x2 = JX - width / 2 - 10;
              return (
                <g key={i} opacity={pulse}>
                  <line x1={x1} y1={y} x2={x2} y2={y} stroke="rgba(236,246,255,0.75)" strokeWidth="1.8" />
                  <path d={`M ${x2} ${y} l 16 -6 l 0 12 z`} fill="rgba(240,248,255,0.85)" />
                  <line x1={x1} y1={y} x2={x2} y2={y} stroke="rgba(160,220,255,0.22)" strokeWidth="6" style={{ filter: "blur(4px)" }} />
                </g>
              );
            })}
          </g>

        </svg>
      </Camera>

      <TechLabel x={352} y={268} en="P-type" zh="P 型：多子为空穴" opacity={pLabel} size={24} />
      <TechLabel x={1568} y={268} en="N-type" zh="N 型：多子为电子" opacity={nLabel} align="right" size={24} />
      <TechLabel
        x={1124}
        y={378}
        en="Depletion layer"
        zh="耗尽层 · 内建电场"
        opacity={depLabel}
        color={C.white}
        size={22}
      />
      <div
        style={{
          position: "absolute",
          left: 1082,
          top: 396,
          width: 32,
          height: 1,
          background: "linear-gradient(90deg, rgba(240,248,255,0.5), rgba(240,248,255,0))",
          opacity: depLabel,
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(70% 66% at 50% 48%, transparent 36%, rgba(0,0,0,0.6) 100%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 160,
          background: "linear-gradient(180deg, rgba(3,5,7,0.9), rgba(3,5,7,0))",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 120,
          background: "linear-gradient(0deg, rgba(3,5,7,0.92), rgba(3,5,7,0))",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 132,
          top: 128,
          fontFamily: '"Helvetica Neue", Arial, sans-serif',
          fontSize: 15,
          letterSpacing: 7,
          color: C.dim,
          opacity: 0.55,
        }}
      >
        PN JUNCTION
      </div>
    </AbsoluteFill>
  );
};
