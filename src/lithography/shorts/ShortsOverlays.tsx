import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF } from "../../gpu/cinematic/theme";

const ACCENT = "#9B8CFF";
const ACCENT_HOT = "#DCD4FF";

export const LithoTitle: React.FC<{
  index: string;
  title: string;
  subtitle: string;
  opacity?: number;
}> = ({ index, title, subtitle, opacity = 1 }) => (
  <div style={{ position: "absolute", left: 72, top: 150, width: 936, opacity, transform: `translateY(${(1 - opacity) * 16}px)`, fontFamily: FONT_SANS, pointerEvents: "none" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span style={{ width: 22, height: 1, background: ACCENT, opacity: 0.75 }} />
      <span style={{ color: ACCENT_HOT, fontSize: 15, letterSpacing: 4 }}>{index}</span>
    </div>
    <div style={{ color: C.white, fontSize: 50, lineHeight: 1.24, letterSpacing: 1, marginTop: 22, fontWeight: 600, textShadow: "0 4px 26px rgba(0,0,0,0.8)", whiteSpace: "pre-line" }}>
      {title}
    </div>
    <div style={{ color: C.muted, fontSize: 12, letterSpacing: 3, marginTop: 16, fontFamily: FONT_MONO }}>{subtitle}</div>
  </div>
);

export const LithoStat: React.FC<{
  y: number;
  value: string;
  note: string;
  color?: string;
  opacity?: number;
}> = ({ y, value, note, color = ACCENT_HOT, opacity = 1 }) => (
  <div style={{ position: "absolute", left: 72, top: y, opacity, fontFamily: FONT_SANS, pointerEvents: "none" }}>
    <div style={{ color, fontFamily: FONT_MONO, fontSize: 34, letterSpacing: 1.5, textShadow: "0 3px 16px #000, 0 0 30px rgba(0,0,0,0.9)" }}>{value}</div>
    <div style={{ color: "rgba(216,228,244,0.88)", fontSize: 15, letterSpacing: 1.4, marginTop: 7, textShadow: "0 2px 10px #000, 0 0 20px rgba(0,0,0,0.85)" }}>{note}</div>
  </div>
);

export const LithoCallout: React.FC<{
  x: number;
  y: number;
  label: string;
  note: string;
  color?: string;
  opacity?: number;
}> = ({ x, y, label, note, color = ACCENT, opacity = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity, fontFamily: FONT_SANS, textShadow: "0 2px 14px rgba(0,0,0,0.9)", pointerEvents: "none" }}>
    <div style={{ width: 62, height: 1, background: color, opacity: 0.7 }} />
    <div style={{ color, fontSize: 14, letterSpacing: 3, marginTop: 9, fontFamily: FONT_MONO, textShadow: "0 2px 10px #000" }}>{label}</div>
    <div style={{ color: "rgba(216,228,244,0.86)", fontSize: 14, letterSpacing: 1, marginTop: 7, maxWidth: 340, lineHeight: 1.5, textShadow: "0 2px 10px #000, 0 0 18px rgba(0,0,0,0.85)" }}>{note}</div>
  </div>
);

export const LithoSubtitles: React.FC<{ zh: string; en: string; opacity: number }> = ({ zh, en, opacity }) => (
  <div style={{ position: "absolute", left: 64, right: 64, bottom: 286, textAlign: "center", opacity, fontFamily: FONT_SANS, pointerEvents: "none" }}>
    <div style={{ fontSize: 52, lineHeight: 1.34, letterSpacing: 1, color: "rgba(248,251,255,0.97)", textShadow: "0 4px 22px #000, 0 0 46px rgba(0,0,0,0.9)" }}>
      {zh}
    </div>
    <div style={{ fontSize: 20, letterSpacing: 1.8, color: "rgba(186,202,224,0.74)", marginTop: 14, textShadow: "0 2px 14px #000" }}>{en}</div>
  </div>
);

export const LithoChapter: React.FC<{ index: number; total: number; chapter: string; opacity: number }> = ({ index, total, chapter, opacity }) => (
  <div style={{ position: "absolute", left: 72, bottom: 176, display: "flex", alignItems: "center", gap: 12, opacity, fontFamily: FONT_SANS, pointerEvents: "none" }}>
    <span style={{ color: C.muted, fontSize: 13, letterSpacing: 3 }}>
      {String(index).padStart(2, "0")} / {String(total).padStart(2, "0")}
    </span>
    <span style={{ width: 22, height: 1, background: ACCENT, opacity: 0.6 }} />
    <span style={{ color: C.muted, fontSize: 14, letterSpacing: 1.6 }}>{chapter}</span>
  </div>
);

/** 竖屏顶/底渐隐，保证标题与字幕可读 */
export const LithoGradient: React.FC = () => (
  <>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 480, background: "linear-gradient(180deg, rgba(4,6,14,0.82) 0%, rgba(4,6,14,0.4) 50%, transparent 100%)", pointerEvents: "none" }} />
    <div style={{ position: "absolute", left: 0, bottom: 0, width: 1080, height: 780, background: "linear-gradient(0deg, rgba(4,6,14,0.97) 0%, rgba(4,6,14,0.86) 26%, rgba(4,6,14,0.42) 58%, transparent 100%)", pointerEvents: "none" }} />
  </>
);

/** 顶部极细进度线：给竖屏成片一点编辑感 */
export const LithoProgress: React.FC<{ frame: number; total: number }> = ({ frame, total }) => {
  const p = Math.max(0, Math.min(1, frame / total));
  return (
    <div style={{ position: "absolute", left: 72, top: 96, width: 936, height: 1, background: "rgba(160,176,210,0.16)", pointerEvents: "none" }}>
      <div style={{ width: `${p * 100}%`, height: 1, background: "linear-gradient(90deg, rgba(155,140,255,0.25), #DCD4FF)", boxShadow: "0 0 12px rgba(155,140,255,0.7)" }} />
    </div>
  );
};

/** 转场光晕：场景切换时一道克制的紫白光晕掠过 */
export const LithoLightLeak: React.FC<{ t: number }> = ({ t }) => {
  if (t <= 0 || t >= 1) return null;
  const pulse = Math.sin(t * Math.PI);
  const x = 15 + t * 70;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        mixBlendMode: "screen",
        opacity: pulse * 0.55,
        background: `radial-gradient(ellipse 70% 44% at ${x}% 42%, rgba(220,212,255,0.85) 0%, rgba(155,140,255,0.36) 34%, rgba(95,168,232,0.12) 56%, transparent 74%)`,
      }}
    />
  );
};

/** 左下信息区暗角：让数据与标注压在亮背景上时仍然清晰 */
export const LithoScrim: React.FC = () => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 1020,
      width: 820,
      height: 600,
      background: "radial-gradient(ellipse at 16% 52%, rgba(4,6,14,0.86) 0%, rgba(4,6,14,0.56) 44%, transparent 76%)",
      pointerEvents: "none",
    }}
  />
);

export const LithoEndCard: React.FC<{ local: number; dur: number }> = ({ local, dur }) => {
  const opacity = Math.min(1, Math.max(0, local / 10)) * Math.min(1, Math.max(0, (dur - local) / 12));
  return (
    <div style={{ position: "absolute", inset: 0, background: "#04060E", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity }}>
      <div style={{ color: ACCENT_HOT, fontFamily: FONT_SERIF, fontSize: 20, letterSpacing: 12, textIndent: 12 }}>下一期</div>
      <div style={{ color: "#FFFFFF", fontFamily: FONT_SERIF, fontSize: 64, letterSpacing: 8, textIndent: 8, marginTop: 28 }}>EUV</div>
      <div style={{ color: ACCENT, fontFamily: FONT_SANS, fontSize: 22, letterSpacing: 5, marginTop: 22 }}>13.5 纳米的极紫外光</div>
      <div style={{ width: 120, height: 1, background: ACCENT, opacity: 0.5, marginTop: 56 }} />
      <div style={{ color: C.muted, fontFamily: FONT_SANS, fontSize: 15, letterSpacing: 5, marginTop: 44 }}>AI KNOWLEDGE STUDIO</div>
    </div>
  );
};
