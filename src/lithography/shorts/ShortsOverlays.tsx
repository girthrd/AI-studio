import React from "react";
import { C } from "../../gpu/cinematic/theme";
import { FONT_BODY, FONT_CODE, FONT_DISPLAY } from "./fonts";

const ACCENT = "#9B8CFF";
const ACCENT_HOT = "#DCD4FF";

/** 1080×1920 竖屏排版栅格：8px 基线、左右 72px 边距、936px 内容宽 */
export const GRID = {
  margin: 72,
  contentWidth: 936,
  progressTop: 96,
  titleTop: 152,
  subtitleBottom: 288,
  chapterBottom: 176,
};

const TEXT = "#F6F8FD";
const TEXT_SOFT = "rgba(214,227,244,0.86)";
const TEXT_SUB = "rgba(182,200,226,0.76)";
const TEXT_CHAPTER = "rgba(196,212,234,0.78)";

/** 一级层级：场景标题区 */
export const LithoTitle: React.FC<{
  index: string;
  title: string;
  subtitle: string;
  opacity?: number;
}> = ({ index, title, subtitle, opacity = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: GRID.margin,
      top: GRID.titleTop,
      width: GRID.contentWidth,
      opacity,
      transform: `translateY(${(1 - opacity) * 16}px)`,
      fontFamily: FONT_BODY,
      pointerEvents: "none",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <span style={{ width: 28, height: 1.5, background: ACCENT, opacity: 0.8 }} />
      <span style={{ color: ACCENT_HOT, fontFamily: FONT_CODE, fontWeight: 500, fontSize: 15, letterSpacing: 4.2, lineHeight: 1, textTransform: "uppercase" }}>
        {index}
      </span>
    </div>
    <div
      style={{
        color: TEXT,
        fontFamily: FONT_DISPLAY,
        fontSize: 56,
        lineHeight: 1.34,
        letterSpacing: 2.5,
        marginTop: 26,
        fontWeight: 600,
        textShadow: "0 3px 0 rgba(0,0,0,0.22), 0 12px 40px rgba(0,0,0,0.86)",
        whiteSpace: "pre-line",
      }}
    >
      {title}
    </div>
    <div style={{ color: TEXT_SUB, fontSize: 12.5, letterSpacing: 3.6, marginTop: 20, lineHeight: 1.4, fontFamily: FONT_CODE, fontWeight: 400, textTransform: "uppercase" }}>
      {subtitle}
    </div>
  </div>
);

/** 二级层级：关键数值 */
export const LithoStat: React.FC<{
  y: number;
  value: string;
  note: string;
  color?: string;
  opacity?: number;
}> = ({ y, value, note, color = ACCENT_HOT, opacity = 1 }) => (
  <div style={{ position: "absolute", left: GRID.margin, top: y, width: GRID.contentWidth, opacity, fontFamily: FONT_BODY, pointerEvents: "none" }}>
    <div style={{ width: 24, height: 2, background: color, opacity: 0.6, marginBottom: 14 }} />
    <div
      style={{
        color,
        fontFamily: FONT_CODE,
        fontWeight: 500,
        fontSize: 38,
        letterSpacing: 1,
        lineHeight: 1.05,
        textShadow: "0 3px 16px #000, 0 0 30px rgba(0,0,0,0.9)",
      }}
    >
      {value}
    </div>
    <div style={{ color: TEXT_SOFT, fontFamily: FONT_BODY, fontWeight: 400, fontSize: 15, letterSpacing: 1.2, marginTop: 10, lineHeight: 1.6, maxWidth: 600, textShadow: "0 2px 10px #000, 0 0 20px rgba(0,0,0,0.85)" }}>
      {note}
    </div>
  </div>
);

/** 三级层级：旁注标注 */
export const LithoCallout: React.FC<{
  x: number;
  y: number;
  label: string;
  note: string;
  color?: string;
  opacity?: number;
}> = ({ x, y, label, note, color = ACCENT, opacity = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity, fontFamily: FONT_BODY, textShadow: "0 2px 14px rgba(0,0,0,0.9)", pointerEvents: "none" }}>
    <div style={{ width: 56, height: 1.5, background: color, opacity: 0.75 }} />
    <div style={{ color, fontSize: 13.5, fontWeight: 500, letterSpacing: 3, marginTop: 10, fontFamily: FONT_CODE, lineHeight: 1.2, textShadow: "0 2px 10px #000", textTransform: "uppercase" }}>
      {label}
    </div>
    <div style={{ color: TEXT_SOFT, fontFamily: FONT_BODY, fontWeight: 400, fontSize: 15, letterSpacing: 1.2, marginTop: 8, maxWidth: 400, lineHeight: 1.62, textShadow: "0 2px 10px #000, 0 0 18px rgba(0,0,0,0.85)" }}>
      {note}
    </div>
  </div>
);

/** 字幕：中文思源黑体 Medium，英文 JetBrains Mono，与栅格同宽居中 */
export const LithoSubtitles: React.FC<{ zh: string; en: string; opacity: number }> = ({ zh, en, opacity }) => (
  <div style={{ position: "absolute", left: GRID.margin, right: GRID.margin, bottom: GRID.subtitleBottom, textAlign: "center", opacity, fontFamily: FONT_BODY, pointerEvents: "none" }}>
    <div style={{ fontSize: 50, fontWeight: 500, lineHeight: 1.4, letterSpacing: 1.5, color: "rgba(248,250,255,0.98)", textShadow: "0 4px 22px #000, 0 0 46px rgba(0,0,0,0.9)" }}>
      {zh}
    </div>
    <div style={{ fontFamily: FONT_CODE, fontWeight: 400, fontSize: 19, letterSpacing: 1.6, lineHeight: 1.4, color: TEXT_SUB, marginTop: 16, textShadow: "0 2px 14px #000" }}>{en}</div>
  </div>
);

/** 页脚章节标记 */
export const LithoChapter: React.FC<{ index: number; total: number; chapter: string; opacity: number }> = ({ index, total, chapter, opacity }) => (
  <div style={{ position: "absolute", left: GRID.margin, bottom: GRID.chapterBottom, display: "flex", alignItems: "center", gap: 14, opacity, fontFamily: FONT_BODY, pointerEvents: "none" }}>
    <span style={{ color: TEXT_CHAPTER, fontFamily: FONT_CODE, fontWeight: 400, fontSize: 13, letterSpacing: 2.6 }}>
      {String(index).padStart(2, "0")} / {String(total).padStart(2, "0")}
    </span>
    <span style={{ width: 20, height: 1, background: ACCENT, opacity: 0.65 }} />
    <span style={{ color: TEXT_CHAPTER, fontFamily: FONT_BODY, fontWeight: 400, fontSize: 14, letterSpacing: 2 }}>{chapter}</span>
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
    <div style={{ position: "absolute", left: GRID.margin, top: GRID.progressTop, width: GRID.contentWidth, height: 1, background: "rgba(160,176,210,0.16)", pointerEvents: "none" }}>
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
  const rise = Math.min(1, Math.max(0, local / 16));
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(ellipse at 50% 42%, rgba(124,110,220,0.18) 0%, rgba(4,6,14,0) 62%), #04060E",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity,
      }}
    >
      <div style={{ opacity: rise, transform: `translateY(${(1 - rise) * 12}px)`, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ color: "rgba(182,200,226,0.72)", fontFamily: FONT_CODE, fontWeight: 400, fontSize: 13.5, letterSpacing: 6, textIndent: 6 }}>NEXT EPISODE</div>
        <div style={{ color: ACCENT_HOT, fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 26, letterSpacing: 12, textIndent: 12, marginTop: 24 }}>下一期</div>
        <div style={{ color: "#FFFFFF", fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 108, lineHeight: 1.05, letterSpacing: 14, textIndent: 14, marginTop: 18, textShadow: "0 8px 50px rgba(124,110,220,0.45)" }}>EUV</div>
        <div style={{ width: 96, height: 1, background: ACCENT, opacity: 0.55, marginTop: 40 }} />
        <div style={{ color: "#E8E4FF", fontFamily: FONT_BODY, fontWeight: 500, fontSize: 22, letterSpacing: 5, marginTop: 32 }}>13.5 纳米的极紫外光</div>
        <div style={{ color: C.muted, fontFamily: FONT_CODE, fontWeight: 400, fontSize: 13, letterSpacing: 5, marginTop: 56 }}>AI KNOWLEDGE STUDIO</div>
      </div>
    </div>
  );
};
