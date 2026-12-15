import React from "react";
import { C, FONT_MONO, FONT_SANS } from "../cinematic/theme";

export const VTitle: React.FC<{
  index: string;
  title: string;
  subtitle: string;
  opacity?: number;
}> = ({ index, title, subtitle, opacity = 1 }) => (
  <div style={{ position: "absolute", left: 72, top: 150, width: 936, opacity, fontFamily: FONT_SANS, pointerEvents: "none" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span style={{ width: 22, height: 1, background: C.cyan, opacity: 0.7 }} />
      <span style={{ color: C.cyan, fontSize: 15, letterSpacing: 4 }}>{index}</span>
    </div>
    <div style={{ color: C.white, fontSize: 50, lineHeight: 1.24, letterSpacing: 1, marginTop: 22, fontWeight: 600, textShadow: "0 4px 26px rgba(0,0,0,0.75)" }}>
      {title}
    </div>
    <div style={{ color: C.muted, fontSize: 12, letterSpacing: 3, marginTop: 16, fontFamily: FONT_MONO }}>{subtitle}</div>
  </div>
);

export const VStat: React.FC<{
  y: number;
  value: string;
  note: string;
  color?: string;
  opacity?: number;
}> = ({ y, value, note, color = C.cyanHot, opacity = 1 }) => (
  <div style={{ position: "absolute", left: 72, top: y, opacity, fontFamily: FONT_SANS, pointerEvents: "none" }}>
    <div style={{ color, fontFamily: FONT_MONO, fontSize: 34, letterSpacing: 1.5, textShadow: "0 3px 18px rgba(0,0,0,0.9)" }}>{value}</div>
    <div style={{ color: C.muted, fontSize: 15, letterSpacing: 1.4, marginTop: 7 }}>{note}</div>
  </div>
);

export const VCallout: React.FC<{
  x: number;
  y: number;
  label: string;
  note: string;
  color?: string;
  opacity?: number;
}> = ({ x, y, label, note, color = C.cyan, opacity = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity, fontFamily: FONT_SANS, textShadow: "0 2px 14px rgba(0,0,0,0.9)", pointerEvents: "none" }}>
    <div style={{ width: 62, height: 1, background: color, opacity: 0.6 }} />
    <div style={{ color, fontSize: 14, letterSpacing: 3, marginTop: 9, fontFamily: FONT_MONO }}>{label}</div>
    <div style={{ color: C.muted, fontSize: 14, letterSpacing: 1, marginTop: 7, maxWidth: 300, lineHeight: 1.5 }}>{note}</div>
  </div>
);

export const VSubtitles: React.FC<{ zh: string; en: string; opacity: number }> = ({ zh, en, opacity }) => (
  <div style={{ position: "absolute", left: 64, right: 64, bottom: 286, textAlign: "center", opacity, fontFamily: FONT_SANS, pointerEvents: "none" }}>
    <div style={{ fontSize: 52, lineHeight: 1.34, letterSpacing: 1, color: "rgba(248,251,255,0.97)", textShadow: "0 4px 22px #000, 0 0 46px rgba(0,0,0,0.9)" }}>
      {zh}
    </div>
    <div style={{ fontSize: 20, letterSpacing: 1.8, color: "rgba(176,196,218,0.72)", marginTop: 14, textShadow: "0 2px 14px #000" }}>{en}</div>
  </div>
);

export const VChapter: React.FC<{ index: number; total: number; chapter: string; opacity: number }> = ({ index, total, chapter, opacity }) => (
  <div style={{ position: "absolute", left: 72, bottom: 176, display: "flex", alignItems: "center", gap: 12, opacity, fontFamily: FONT_SANS, pointerEvents: "none" }}>
    <span style={{ color: C.muted, fontSize: 13, letterSpacing: 3 }}>
      {String(index).padStart(2, "0")} / {String(total).padStart(2, "0")}
    </span>
    <span style={{ width: 22, height: 1, background: C.cyan, opacity: 0.5 }} />
    <span style={{ color: C.muted, fontSize: 14, letterSpacing: 1.6 }}>{chapter}</span>
  </div>
);

/** 竖屏顶/底渐隐，保证标题与字幕可读 */
export const VGradient: React.FC = () => (
  <>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 500, background: "linear-gradient(180deg, rgba(2,5,9,0.88) 0%, rgba(2,5,9,0.4) 52%, transparent 100%)", pointerEvents: "none" }} />
    <div style={{ position: "absolute", left: 0, bottom: 0, width: 1080, height: 760, background: "linear-gradient(0deg, rgba(2,5,9,0.95) 0%, rgba(2,5,9,0.6) 40%, transparent 100%)", pointerEvents: "none" }} />
  </>
);
