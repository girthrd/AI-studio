import React from "react";
import { Easing, interpolate } from "remotion";

export const W = 1920;
export const H = 1080;
export const FRAME_H = 823;
export const FRAME_TOP = (H - FRAME_H) / 2;
export const CX = W / 2;
export const CY = FRAME_H / 2;

export const FONT_SERIF = '"Songti SC", "STSong", "Times New Roman", serif';
export const FONT_SANS =
  '"Helvetica Neue", "Hiragino Sans GB", "Heiti SC", Arial, sans-serif';

export const C = {
  black: "#040608",
  ink: "#070B0F",
  shadow: "#0A1118",
  steel: "#17232D",
  mist: "#8FA3B4",
  dim: "#5B6B7A",
  white: "#F2F5F7",
  warm: "#FFD9A6",
  amber: "#FFB271",
  hot: "#FFE9CC",
  sand: "#E4C49A",
  cool: "#9BD8FF",
  deepCool: "#2E6E96",
  gold: "#E9B96E",
  pType: "#FF9E6D",
  nType: "#7FD4FF",
};

export const clampOpt = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.62, 0.02, 0.34, 1.0);
export const easeSoft = Easing.bezier(0.4, 0, 0.2, 1);

export const tr = (
  frame: number,
  start: number,
  end: number,
  from: number,
  to: number,
  easing: (input: number) => number = easeOut,
) =>
  interpolate(frame, [start, end], [from, to], {
    ...clampOpt,
    easing,
  });

export const progress = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], clampOpt);

export const envelope = (
  frame: number,
  dur: number,
  fadeIn = 12,
  fadeOut = 12,
) =>
  interpolate(frame, [0, fadeIn, dur - fadeOut, dur], [0, 1, 1, 0], clampOpt);

/** 稳定的伪随机，用于散布粒子、尘埃、瑕疵 */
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

export const rand = mulberry32(20261213);

/** 摄像机：位移、推拉、轻微手抖，统一作用于一层画面 */
export const Camera: React.FC<{
  scale?: number;
  x?: number;
  y?: number;
  rotate?: number;
  origin?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ scale = 1, x = 0, y = 0, rotate = 0, origin = "50% 50%", style, children }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      transform: `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rotate}deg)`,
      transformOrigin: origin,
      willChange: "transform",
      ...style,
    }}
  >
    {children}
  </div>
);

/** 景深层：用模糊模拟焦外 */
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
      willChange: "filter",
      ...style,
    }}
  >
    {children}
  </div>
);

/** 摄影棚式背景：单一主光 + 冷补光 + 地面光池 */
export const StudioStage: React.FC<{
  keyX?: number;
  keyY?: number;
  keyStrength?: number;
  coolX?: number;
  floorY?: number;
  floorStrength?: number;
  base?: string;
}> = ({
  keyX = 32,
  keyY = 8,
  keyStrength = 0.16,
  coolX = 86,
  floorY = 690,
  floorStrength = 0.1,
  base = "#05080B",
}) => (
  <>
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(120% 110% at 50% 6%, #0C141B 0%, #070B0F 52%, ${base} 100%)`,
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(52% 46% at ${keyX}% ${keyY}%, rgba(255,216,168,${keyStrength * 1.4}) 0%, rgba(255,190,130,${keyStrength * 0.4}) 42%, transparent 72%)`,
        mixBlendMode: "screen",
        filter: "blur(18px)",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(50% 44% at ${coolX}% 18%, rgba(88,144,182,${keyStrength * 0.55}) 0%, transparent 70%)`,
        mixBlendMode: "screen",
        filter: "blur(26px)",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(46% 16% at 46% ${floorY}px, rgba(255,206,158,${floorStrength}) 0%, transparent 74%)`,
        mixBlendMode: "screen",
        filter: "blur(14px)",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, transparent 26%, transparent 62%, rgba(0,0,0,0.72) 100%)",
      }}
    />
  </>
);

/** 体积光柱 */
export const LightShaft: React.FC<{
  x?: number;
  y?: number;
  rotate?: number;
  width?: number;
  height?: number;
  opacity?: number;
  color?: string;
  blur?: number;
}> = ({
  x = 300,
  y = -120,
  rotate = 28,
  width = 420,
  height = 1200,
  opacity = 0.18,
  color = "255,226,186",
  blur = 26,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width,
      height,
      transform: `rotate(${rotate}deg)`,
      background: `linear-gradient(180deg, rgba(${color},${opacity}) 0%, rgba(${color},${opacity * 0.35}) 45%, transparent 88%)`,
      filter: `blur(${blur}px)`,
      mixBlendMode: "screen",
      pointerEvents: "none",
    }}
  />
);

/** 尘埃：只存在于光束中 */
export const Dust: React.FC<{
  count?: number;
  frame: number;
  area?: { x: number; y: number; w: number; h: number };
  tint?: string;
  opacity?: number;
}> = ({
  count = 26,
  frame,
  area = { x: 80, y: 40, w: 800, h: 700 },
  tint = "255,226,186",
  opacity = 0.5,
}) => {
  const items = React.useMemo(() => {
    const rng = mulberry32(77);
    return Array.from({ length: count }, () => ({
      x: rng(),
      y: rng(),
      r: 0.6 + rng() * 2.2,
      speed: 0.15 + rng() * 0.5,
      phase: rng() * Math.PI * 2,
      alpha: 0.2 + rng() * 0.6,
    }));
  }, [count]);

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {items.map((d, i) => {
        const drift = frame * d.speed;
        const px = area.x + ((d.x * area.w + Math.sin(drift / 60 + d.phase) * 26) % area.w);
        const py = area.y + ((d.y * area.h + drift * 9) % area.h);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: px,
              top: py,
              width: d.r * 2,
              height: d.r * 2,
              borderRadius: "50%",
              background: `rgba(${tint},${d.alpha * opacity})`,
              filter: "blur(1px)",
            }}
          />
        );
      })}
    </div>
  );
};

/** 小字号技术标签：字距拉开的拉丁文 + 中文 */
export const TechLabel: React.FC<{
  x: number;
  y: number;
  zh?: string;
  en?: string;
  color?: string;
  opacity?: number;
  align?: "left" | "right" | "center";
  size?: number;
}> = ({ x, y, zh, en, color = C.mist, opacity = 1, align = "left", size = 20 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: align === "center" ? "translateX(-50%)" : align === "right" ? "translateX(-100%)" : undefined,
      opacity,
      textAlign: align,
      fontFamily: FONT_SANS,
      color,
      whiteSpace: "nowrap",
      textShadow: "0 2px 14px rgba(0,0,0,0.92), 0 0 30px rgba(0,0,0,0.7)",
    }}
  >
    {en ? (
      <div
        style={{
          fontSize: size * 0.72,
          letterSpacing: size * 0.22,
          textTransform: "uppercase",
          opacity: 0.75,
        }}
      >
        {en}
      </div>
    ) : null}
    {zh ? (
      <div style={{ fontSize: size, letterSpacing: size * 0.08, marginTop: 6, color }}>
        {zh}
      </div>
    ) : null}
  </div>
);
