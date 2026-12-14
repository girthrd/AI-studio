import React from "react";
import { Easing, interpolate } from "remotion";

export const W = 1920;
export const H = 1080;
export const FRAME_H = 823;
export const FRAME_TOP = (H - FRAME_H) / 2;
export const FONT_SERIF = '"Songti SC", "STSong", "Times New Roman", serif';
export const FONT_SANS = '"Helvetica Neue", "Hiragino Sans GB", "Heiti SC", Arial, sans-serif';

export const C = {
  bg: "#03060B",
  panel: "#09111C",
  steel: "#182636",
  silver: "#B8C9D8",
  white: "#F3F7FC",
  muted: "#8B9DAF",
  dim: "#506174",
  duv: "#8DA2FF",
  duvHot: "#D6DDFF",
  violet: "#8D78E8",
  euv: "#C68BFF",
  cyan: "#77D5E8",
  gold: "#D8B476",
  copper: "#D58E57",
  resist: "#D4A64F",
  resistDark: "#5F431B",
  silicon: "#18232E",
  danger: "#E89872",
};

export const clampOpt = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.62, 0.02, 0.34, 1);

export const tr = (
  frame: number,
  start: number,
  end: number,
  from: number,
  to: number,
  easing: (input: number) => number = easeOut,
) => interpolate(frame, [start, end], [from, to], { ...clampOpt, easing });

export const progress = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], clampOpt);

export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const Camera: React.FC<{
  scale?: number;
  x?: number;
  y?: number;
  rotate?: number;
  origin?: string;
  children: React.ReactNode;
}> = ({ scale = 1, x = 0, y = 0, rotate = 0, origin = "50% 50%", children }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      transform: `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rotate}deg)`,
      transformOrigin: origin,
      willChange: "transform",
    }}
  >
    {children}
  </div>
);

export const Layer: React.FC<{
  blur?: number;
  opacity?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ blur = 0, opacity = 1, style, children }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      opacity,
      filter: blur > 0.05 ? `blur(${blur}px)` : undefined,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Stage: React.FC<{
  keyColor?: string;
  keyX?: number;
  keyY?: number;
  strength?: number;
}> = ({ keyColor = "117,140,255", keyX = 54, keyY = 26, strength = 0.16 }) => (
  <>
    <AbsoluteStageBase />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(58% 66% at ${keyX}% ${keyY}%, rgba(${keyColor},${strength}) 0%, rgba(${keyColor},${strength * 0.28}) 42%, transparent 76%)`,
        filter: "blur(28px)",
        mixBlendMode: "screen",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(180deg, rgba(0,0,0,0.58) 0%, transparent 24%, transparent 68%, rgba(0,0,0,0.76) 100%)",
      }}
    />
  </>
);

const AbsoluteStageBase: React.FC = () => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background:
        "radial-gradient(110% 100% at 50% 30%, #0B1421 0%, #050A12 48%, #020408 100%)",
    }}
  />
);

export const TechLabel: React.FC<{
  x: number;
  y: number;
  en?: string;
  zh?: string;
  align?: "left" | "right" | "center";
  color?: string;
  opacity?: number;
  size?: number;
}> = ({ x, y, en, zh, align = "left", color = C.muted, opacity = 1, size = 22 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: align === "center" ? "translateX(-50%)" : align === "right" ? "translateX(-100%)" : undefined,
      textAlign: align,
      color,
      opacity,
      fontFamily: FONT_SANS,
      whiteSpace: "nowrap",
      textShadow: "0 2px 16px rgba(0,0,0,0.95), 0 0 30px rgba(0,0,0,0.75)",
    }}
  >
    {en ? (
      <div style={{ fontSize: size * 0.65, letterSpacing: size * 0.19, opacity: 0.76, textTransform: "uppercase" }}>
        {en}
      </div>
    ) : null}
    {zh ? <div style={{ fontSize: size, letterSpacing: size * 0.08, marginTop: 7 }}>{zh}</div> : null}
  </div>
);

export const CornerShade: React.FC = () => (
  <>
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(82% 78% at 50% 46%, transparent 40%, rgba(0,0,0,0.64) 100%)",
        pointerEvents: "none",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 190,
        background: "linear-gradient(0deg, rgba(2,4,8,0.96), rgba(2,4,8,0))",
        pointerEvents: "none",
      }}
    />
  </>
);

export const Arrow: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  width?: number;
  opacity?: number;
}> = ({ x1, y1, x2, y2, color = C.muted, width = 1.5, opacity = 1 }) => {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = 8;
  const points = [
    [x2, y2],
    [x2 - Math.cos(angle - 0.55) * size, y2 - Math.sin(angle - 0.55) * size],
    [x2 - Math.cos(angle + 0.55) * size, y2 - Math.sin(angle + 0.55) * size],
  ].map((p) => p.join(",")).join(" ");
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} />
      <polygon points={points} fill={color} />
    </g>
  );
};

export const useSafeId = (prefix: string) => `${prefix}-${React.useId().replace(/:/g, "")}`;
