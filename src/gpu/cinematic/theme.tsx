import React from "react";
import { Easing, interpolate } from "remotion";

export const W = 1920;
export const H = 1080;
export const FRAME_H = 823;
export const FRAME_TOP = (H - FRAME_H) / 2;

/** 竖屏 9:16 版式 */
export const SW = 1080;
export const SH = 1920;
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = 430;

export const FONT_SERIF = '"Songti SC", "STSong", "Times New Roman", serif';
export const FONT_SANS = '"Helvetica Neue", "Hiragino Sans GB", "Heiti SC", Arial, sans-serif';
export const FONT_MONO = '"SF Mono", "JetBrains Mono", Menlo, monospace';

export const C = {
  bg: "#04070C",
  panel: "#0A121C",
  steel: "#17232F",
  silver: "#C2D2E0",
  white: "#F2F7FC",
  muted: "#8FA2B4",
  dim: "#4C5D6E",
  cyan: "#6FD8F0",
  cyanHot: "#CFEFFA",
  ice: "#9FBBD4",
  blue: "#5B8FE8",
  gold: "#E0B36C",
  goldHot: "#F6DFB2",
  copper: "#C97F4E",
  violet: "#8B7BE8",
  danger: "#E0805A",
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

export const smooth = (t: number) => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};

/** 确定性随机，保证每次渲染完全一致 */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const useSafeId = (prefix: string) => {
  const id = React.useId();
  return `${prefix}${id.replace(/:/g, "")}`;
};
