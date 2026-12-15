import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF, clampOpt, tr } from "./theme";

export const SectionTitle: React.FC<{
  index: string;
  title: string;
  subtitle: string;
  opacity?: number;
}> = ({ index, title, subtitle, opacity = 1 }) => (
  <div style={{ position: "absolute", left: 96, top: 74, opacity, fontFamily: FONT_SANS, pointerEvents: "none" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span style={{ width: 26, height: 1, background: C.cyan, opacity: 0.7 }} />
      <span style={{ color: C.cyan, fontSize: 12, letterSpacing: 4 }}>{index}</span>
    </div>
    <div style={{ color: C.white, fontSize: 40, letterSpacing: 1.5, marginTop: 16, fontWeight: 600 }}>{title}</div>
    <div style={{ color: C.muted, fontSize: 12, letterSpacing: 3.2, marginTop: 12 }}>{subtitle}</div>
  </div>
);

export const TechLabel: React.FC<{
  x: number;
  y: number;
  en: string;
  zh: string;
  align?: "left" | "right" | "center";
  size?: number;
  color?: string;
  opacity?: number;
}> = ({ x, y, en, zh, align = "left", size = 18, color = C.cyanHot, opacity = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: align === "right" ? "translateX(-100%)" : align === "center" ? "translateX(-50%)" : undefined,
      textAlign: align,
      fontFamily: FONT_SANS,
      opacity,
      whiteSpace: "nowrap",
      textShadow: "0 2px 14px rgba(0,0,0,0.9)",
      pointerEvents: "none",
    }}
  >
    <div style={{ color, fontFamily: FONT_MONO, fontSize: size, letterSpacing: 2.4 }}>{en}</div>
    <div style={{ color: C.muted, fontSize: 12, letterSpacing: 1.6, marginTop: 6 }}>{zh}</div>
  </div>
);

export const Callout: React.FC<{
  x: number;
  y: number;
  label: string;
  note?: string;
  color?: string;
  opacity?: number;
  width?: number;
}> = ({ x, y, label, note, color = C.cyan, opacity = 1, width = 90 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity, fontFamily: FONT_SANS, textShadow: "0 2px 14px rgba(0,0,0,0.9)", pointerEvents: "none" }}>
    <div style={{ width, height: 1, background: color, opacity: 0.55 }} />
    <div style={{ color, fontSize: 12, letterSpacing: 3, marginTop: 8, fontFamily: FONT_MONO }}>{label}</div>
    {note ? <div style={{ color: C.muted, fontSize: 12, letterSpacing: 1.2, marginTop: 6, maxWidth: 240 }}>{note}</div> : null}
  </div>
);

export const Subtitles: React.FC<{
  zh: string;
  en: string;
  opacity: number;
}> = ({ zh, en, opacity }) => (
  <div
    style={{
      position: "absolute",
      left: 240,
      right: 240,
      bottom: 44,
      textAlign: "center",
      opacity,
      fontFamily: FONT_SANS,
      pointerEvents: "none",
    }}
  >
    <div style={{ fontSize: 33, letterSpacing: 1.4, color: "rgba(246,250,255,0.96)", textShadow: "0 2px 18px #000, 0 0 40px #000" }}>
      {zh}
    </div>
    <div style={{ fontSize: 15, letterSpacing: 2.2, color: "rgba(176,196,218,0.7)", marginTop: 10, textShadow: "0 2px 12px #000" }}>
      {en}
    </div>
  </div>
);

export const ChapterMark: React.FC<{ index: number; total: number; chapter: string; opacity: number }> = ({
  index,
  total,
  chapter,
  opacity,
}) => (
  <div
    style={{
      position: "absolute",
      left: 96,
      bottom: 46,
      display: "flex",
      alignItems: "center",
      gap: 13,
      opacity,
      fontFamily: FONT_SANS,
      pointerEvents: "none",
    }}
  >
    <span style={{ color: C.muted, fontSize: 11, letterSpacing: 3 }}>
      {String(index).padStart(2, "0")} / {String(total).padStart(2, "0")}
    </span>
    <span style={{ width: 24, height: 1, background: C.cyan, opacity: 0.5 }} />
    <span style={{ color: C.muted, fontSize: 12, letterSpacing: 2 }}>{chapter}</span>
  </div>
);

export const FilmGrain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Img
      src={staticFile("textures/grain.png")}
      style={{
        position: "absolute",
        inset: "-3%",
        width: "106%",
        height: "106%",
        objectFit: "cover",
        transform: `translate(${(frame % 7) - 3}px ${((frame * 3) % 7) - 3}px)`,
        mixBlendMode: "overlay",
        opacity: 0.07,
        pointerEvents: "none",
      }}
    />
  );
};

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse at 50% 46%, transparent 42%, rgba(1,5,10,${strength}) 100%)`,
    }}
  />
);

export const HookTitle: React.FC<{ frame: number; dur: number; zh: string; en: string }> = ({ frame, dur, zh, en }) => {
  const opacity = interpolate(
    frame,
    [dur * 0.14, dur * 0.24, dur * 0.62, dur * 0.74],
    [0, 1, 1, 0],
    clampOpt,
  );
  const y = tr(frame, dur * 0.14, dur * 0.3, 26, 0);
  return (
    <div
      style={{
        position: "absolute",
        left: 96,
        bottom: 190,
        opacity,
        transform: `translateY(${y}px)`,
        fontFamily: FONT_SANS,
        pointerEvents: "none",
      }}
    >
      <div style={{ color: C.white, fontSize: 74, fontWeight: 700, letterSpacing: 2, lineHeight: 1.16, textShadow: "0 6px 40px rgba(0,0,0,0.8)" }}>
        {zh}
      </div>
      <div style={{ color: C.cyan, fontSize: 15, letterSpacing: 5, marginTop: 18, fontFamily: FONT_MONO }}>{en}</div>
    </div>
  );
};

export const EndCard: React.FC<{ local: number; dur: number }> = ({ local, dur }) => {
  const opacity = interpolate(local, [0, 9, dur - 12, dur], [0, 1, 1, 0], clampOpt);
  return (
    <AbsoluteFill style={{ background: "#020407", opacity, alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ color: "#FFFFFF", fontFamily: FONT_SERIF, fontSize: 68, letterSpacing: 22, textIndent: 22 }}>GPU</div>
        <div style={{ width: 160, height: 1, margin: "30px auto", background: "linear-gradient(90deg, transparent, rgba(128,206,236,0.6), transparent)" }} />
        <div style={{ color: C.cyanHot, fontSize: 17, letterSpacing: 10, textIndent: 10 }}>把算力印进硅片</div>
        <div style={{ color: "#E4EDF6", fontSize: 22, letterSpacing: 4, marginTop: 44 }}>下一期 · HBM 与带宽极限</div>
        <div style={{ color: C.muted, fontSize: 11, letterSpacing: 5, marginTop: 74, opacity: 0.6 }}>AI KNOWLEDGE STUDIO</div>
      </div>
    </AbsoluteFill>
  );
};
