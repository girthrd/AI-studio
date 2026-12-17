import React, { useId } from "react";
import { AbsoluteFill } from "remotion";
import { clampOpt, easeOut, progress, tr } from "../gpu/cinematic/theme";
import { FONT_BODY, FONT_CODE, FONT_DISPLAY } from "../lithography/shorts/fonts";

/** Vibe Motion Kit 调色板：深空底 + 紫青粉高光 */
export const VIBE = {
  bg: "#05060B",
  ink: "#F4F6FF",
  muted: "rgba(184,194,231,0.74)",
  dim: "rgba(150,162,205,0.5)",
  violet: "#9B8CFF",
  violetHot: "#E4DEFF",
  cyan: "#6FE4F5",
  cyanHot: "#D6F7FF",
  pink: "#FF7AC8",
  lime: "#B8FF6A",
  line: "rgba(170,180,255,0.16)",
  glass: "rgba(13,16,32,0.56)",
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** 极光渐变背景：确定性流动光斑 + 点阵网格 + 暗角 */
export const VibeAurora: React.FC<{
  frame: number;
  accent?: string;
  accent2?: string;
  grid?: boolean;
  opacity?: number;
}> = ({ frame, accent = VIBE.violet, accent2 = VIBE.cyan, grid = true, opacity = 1 }) => {
  const x1 = 30 + Math.sin(frame * 0.012) * 12;
  const y1 = 26 + Math.cos(frame * 0.015) * 10;
  const x2 = 68 + Math.cos(frame * 0.01) * 12;
  const y2 = 70 + Math.sin(frame * 0.013) * 10;
  return (
    <AbsoluteFill style={{ opacity, pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(62% 46% at ${x1}% ${y1}%, ${accent}44 0%, transparent 62%), radial-gradient(58% 44% at ${x2}% ${y2}%, ${accent2}30 0%, transparent 60%), radial-gradient(80% 60% at 50% 110%, ${VIBE.pink}18 0%, transparent 60%), #05060B`,
        }}
      />
      {grid ? (
        <AbsoluteFill
          style={{
            backgroundImage: `radial-gradient(${VIBE.line} 1.2px, transparent 1.2px)`,
            backgroundSize: "36px 36px",
            backgroundPosition: `${(frame * 0.25) % 36}px ${(frame * 0.12) % 36}px`,
            maskImage: "radial-gradient(70% 62% at 50% 46%, black 20%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(70% 62% at 50% 46%, black 20%, transparent 100%)",
            opacity: 0.85,
          }}
        />
      ) : null}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(120% 90% at 50% 50%, transparent 54%, rgba(2,3,7,0.78) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/** 胶片颗粒 + 极细扫描线：给纯 CSS 动效增加质感 */
export const VibeGrain: React.FC<{ frame: number; opacity?: number }> = ({ frame, opacity = 0.06 }) => {
  const id = useId().replace(/:/g, "");
  const dx = (frame * 37) % 160;
  const dy = (frame * 53) % 160;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity, mixBlendMode: "overlay" }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="none">
        <filter id={`vng${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="2" seed="7" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect x={-dx} y={-dy} width="1400" height="2240" filter={`url(#vng${id})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** 片头：遮罩上滑标题 + 扫描线 + 轻故障闪烁 */
export const VibeIntro: React.FC<{
  frame: number;
  dur: number;
  kicker: string;
  title: string;
  subtitle?: string;
  accent?: string;
}> = ({ frame, dur, kicker, title, subtitle, accent = VIBE.violet }) => {
  const enter = tr(frame, 0, 22, 0, 1);
  const exit = 1 - progress(frame, dur * 0.82, dur);
  const lines = title.split("\n");
  const flicker = frame % 29 === 0 ? 0.72 : 1;
  const scan = ((frame * 1.4) % 120) - 10;
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        opacity: exit * flicker,
        pointerEvents: "none",
      }}
    >
      {/* 背景横向扫描光带 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: `${42 + scan * 0.12}%`,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${accent}AA, ${VIBE.cyan}88, transparent)`,
          opacity: 0.55 * enter,
        }}
      />
      <div style={{ width: 936, paddingLeft: 0, textAlign: "left", transform: `translateY(${(1 - enter) * 26}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: enter }}>
          <span style={{ width: 34, height: 2, background: accent, boxShadow: `0 0 16px ${accent}` }} />
          <span
            style={{
              color: VIBE.violetHot,
              fontFamily: FONT_CODE,
              fontWeight: 500,
              fontSize: 17,
              letterSpacing: 5,
              textTransform: "uppercase",
            }}
          >
            {kicker}
          </span>
        </div>
        <div style={{ marginTop: 34 }}>
          {lines.map((line, i) => {
            const lineIn = tr(frame, 4 + i * 6, 28 + i * 6, 0, 1);
            return (
              <div key={i} style={{ overflow: "hidden", paddingBottom: 6 }}>
                <div
                  style={{
                    color: VIBE.ink,
                    fontFamily: FONT_DISPLAY,
                    fontWeight: 600,
                    fontSize: lines.length > 1 ? 92 : 104,
                    lineHeight: 1.18,
                    letterSpacing: 4,
                    transform: `translateY(${(1 - lineIn) * 105}%)`,
                    textShadow: `0 0 42px ${accent}55, 0 12px 46px rgba(0,0,0,0.7)`,
                    whiteSpace: "pre",
                  }}
                >
                  {line}
                </div>
              </div>
            );
          })}
        </div>
        {subtitle ? (
          <div
            style={{
              marginTop: 30,
              color: VIBE.muted,
              fontFamily: FONT_CODE,
              fontSize: 16,
              letterSpacing: 4.2,
              textTransform: "uppercase",
              opacity: tr(frame, 18, 40, 0, 1),
            }}
          >
            {subtitle}
          </div>
        ) : null}
        <div
          style={{
            marginTop: 44,
            height: 1,
            width: 320 * tr(frame, 10, 34, 0, 1),
            background: `linear-gradient(90deg, ${accent}, transparent)`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 切片故障转场：斜向光刃 + 三段错位切片 + 白闪 */
export const VibeTransition: React.FC<{
  frame: number;
  dur: number;
  color?: string;
}> = ({ frame, dur, color = VIBE.violet }) => {
  const p = progress(frame, 0, dur);
  const env = Math.sin(p * Math.PI);
  const sweepX = -40 + p * 1920;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* 白闪 */}
      <AbsoluteFill style={{ background: "#EEF0FF", opacity: env * 0.14 }} />
      {/* 三片错位切片 */}
      {[0, 1, 2].map((i) => {
        const dir = i % 2 === 0 ? 1 : -1;
        const offset = dir * (1 - Math.abs(p - 0.5) * 2) * 260;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: -120 + offset,
              width: 1500,
              top: 420 + i * 380,
              height: 150 + i * 46,
              transform: `skewY(${i === 1 ? 7 : -5}deg)`,
              background: `linear-gradient(90deg, transparent, ${color}${i === 1 ? "66" : "38"}, ${VIBE.cyan}44, transparent)`,
              opacity: env * 0.9,
              mixBlendMode: "screen",
            }}
          />
        );
      })}
      {/* 斜向光刃 */}
      <div
        style={{
          position: "absolute",
          top: -160,
          left: sweepX,
          width: 190,
          height: 2300,
          transform: "rotate(18deg)",
          background: `linear-gradient(90deg, transparent, ${VIBE.violetHot}, ${color}, transparent)`,
          filter: "blur(1px)",
          opacity: env * 0.75,
          mixBlendMode: "screen",
        }}
      />
    </AbsoluteFill>
  );
};

/** 玻璃拟态 UI 卡片：渐变流光描边 + 分行动效 */
export const VibeCard: React.FC<{
  frame: number;
  dur: number;
  kicker: string;
  title: string;
  body: string;
  accent?: string;
  style?: React.CSSProperties;
}> = ({ frame, dur, kicker, title, body, accent = VIBE.violet, style }) => {
  const enter = tr(frame, 0, 20, 0, 1);
  const exit = 1 - progress(frame, dur * 0.86, dur);
  const spin = (frame * 2.4) % 360;
  return (
    <div
      style={{
        position: "absolute",
        width: 936,
        boxSizing: "border-box",
        padding: "34px 38px",
        borderRadius: 26,
        opacity: enter * exit,
        transform: `translateY(${(1 - enter) * 34}px) scale(${0.97 + enter * 0.03})`,
        ...style,
      }}
    >
      {/* 流光描边 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 26,
          padding: 1.4,
          background: `conic-gradient(from ${spin}deg, transparent 0deg, ${accent} 60deg, ${VIBE.cyan} 120deg, transparent 190deg, transparent 360deg)`,
          WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
          opacity: 0.85,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 26,
          background: VIBE.glass,
          backdropFilter: "blur(18px)",
          boxShadow: `0 30px 80px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)`,
        }}
      />
      <div style={{ position: "relative" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            color: accent,
            fontFamily: FONT_CODE,
            fontWeight: 500,
            fontSize: 14,
            letterSpacing: 4,
            textTransform: "uppercase",
            opacity: tr(frame, 4, 18, 0, 1),
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: 8, background: accent, boxShadow: `0 0 14px ${accent}` }} />
          {kicker}
        </div>
        <div
          style={{
            marginTop: 16,
            color: VIBE.ink,
            fontFamily: FONT_BODY,
            fontWeight: 500,
            fontSize: 40,
            letterSpacing: 1.2,
            lineHeight: 1.28,
            opacity: tr(frame, 7, 22, 0, 1),
            transform: `translateY(${(1 - tr(frame, 7, 22, 0, 1)) * 16}px)`,
          }}
        >
          {title}
        </div>
        <div
          style={{
            marginTop: 12,
            color: VIBE.muted,
            fontFamily: FONT_BODY,
            fontWeight: 400,
            fontSize: 22,
            lineHeight: 1.62,
            whiteSpace: "pre-line",
            opacity: tr(frame, 11, 26, 0, 1),
          }}
        >
          {body}
        </div>
      </div>
    </div>
  );
};

/** 字幕条：中英双行 + 左侧强调线 */
export const VibeSubtitles: React.FC<{
  zh: string;
  en?: string;
  opacity?: number;
  accent?: string;
}> = ({ zh, en, opacity = 1, accent = VIBE.violet }) => (
  <div
    style={{
      position: "absolute",
      left: 72,
      right: 72,
      bottom: 176,
      opacity,
      pointerEvents: "none",
    }}
  >
    <div style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
      <span style={{ width: 3, minHeight: 96, background: `linear-gradient(180deg, ${accent}, transparent)`, marginTop: 8, borderRadius: 2 }} />
      <div>
        <div
          style={{
            color: VIBE.ink,
            fontFamily: FONT_BODY,
            fontWeight: 500,
            fontSize: 44,
            lineHeight: 1.4,
            letterSpacing: 1.4,
            textShadow: "0 8px 28px rgba(0,0,0,0.72)",
          }}
        >
          {zh}
        </div>
        {en ? (
          <div
            style={{
              marginTop: 10,
              color: VIBE.muted,
              fontFamily: FONT_CODE,
              fontSize: 17,
              letterSpacing: 1.8,
              lineHeight: 1.4,
            }}
          >
            {en}
          </div>
        ) : null}
      </div>
    </div>
  </div>
);

/** HUD：左上角标识 + 右上角时间码 + 顶部细进度线 */
export const VibeHud: React.FC<{
  frame: number;
  total: number;
  label: string;
  right?: string;
  accent?: string;
}> = ({ frame, total, label, right = "", accent = VIBE.violet }) => {
  const sec = Math.floor(frame / 30);
  const ff = frame % 30;
  const totalSec = Math.floor(total / 30);
  const pad = (n: number) => String(n).padStart(2, "0");
  const blink = frame % 40 < 26 ? 1 : 0.25;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 72, top: 112, right: 72, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ width: 8, height: 8, borderRadius: 8, background: accent, boxShadow: `0 0 14px ${accent}`, opacity: blink }} />
          <span style={{ color: VIBE.violetHot, fontFamily: FONT_CODE, fontWeight: 500, fontSize: 14, letterSpacing: 4.2 }}>{label}</span>
        </div>
        <div style={{ color: VIBE.dim, fontFamily: FONT_CODE, fontSize: 13, letterSpacing: 2.6 }}>
          {right ? `${right} · ` : ""}
          {`00:${pad(sec)}:${pad(ff)} / 00:${pad(totalSec)}:00`}
        </div>
      </div>
      <div style={{ position: "absolute", left: 72, right: 72, top: 150, height: 1.5, background: "rgba(160,170,230,0.14)" }}>
        <div
          style={{
            width: `${(frame / Math.max(1, total - 1)) * 100}%`,
            height: "100%",
            background: `linear-gradient(90deg, ${accent}, ${VIBE.cyan})`,
            boxShadow: `0 0 12px ${accent}`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 片尾卡：环形脉冲徽标 + 标题 + 副标 */
export const VibeEndCard: React.FC<{
  frame: number;
  dur: number;
  title: string;
  subtitle: string;
  tag?: string;
  accent?: string;
}> = ({ frame, dur, title, subtitle, tag = "AI KNOWLEDGE STUDIO · VIBE MOTION LAB", accent = VIBE.violet }) => {
  const enter = tr(frame, 0, 24, 0, 1);
  const pulse = (frame % 48) / 48;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ position: "relative", width: 148, height: 148, opacity: enter }}>
        {[0, 1].map((i) => {
          const p = clamp01(pulse + i * 0.5);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 100,
                border: `1.5px solid ${accent}`,
                transform: `scale(${0.72 + p * 0.62})`,
                opacity: (1 - p) * 0.85,
              }}
            />
          );
        })}
        <div
          style={{
            position: "absolute",
            inset: 40,
            borderRadius: 100,
            background: `radial-gradient(circle at 35% 30%, ${VIBE.violetHot}, ${accent} 58%, #3A2BB0 100%)`,
            boxShadow: `0 0 60px ${accent}99`,
          }}
        />
      </div>
      <div style={{ marginTop: 46, color: VIBE.ink, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 66, letterSpacing: 4, opacity: tr(frame, 8, 30, 0, 1), transform: `translateY(${(1 - tr(frame, 8, 30, 0, 1)) * 22}px)` }}>
        {title}
      </div>
      <div style={{ marginTop: 22, color: VIBE.muted, fontFamily: FONT_CODE, fontSize: 16, letterSpacing: 4.6, textTransform: "uppercase", opacity: tr(frame, 16, 36, 0, 1) }}>
        {subtitle}
      </div>
      <div style={{ marginTop: 58, display: "flex", alignItems: "center", gap: 16, opacity: tr(frame, 22, 44, 0, 1) }}>
        <span style={{ width: 42, height: 1.4, background: accent }} />
        <span style={{ color: VIBE.dim, fontFamily: FONT_CODE, fontSize: 13, letterSpacing: 4 }}>{tag}</span>
        <span style={{ width: 42, height: 1.4, background: accent }} />
      </div>
      <div style={{ marginTop: 26, color: VIBE.violetHot, fontFamily: FONT_CODE, fontSize: 14, letterSpacing: 3, opacity: tr(frame, dur * 0.55, dur * 0.8, 0, 1) }}>
        9:16 · 30 FPS · {Math.round(dur / 30)}s LOOP READY
      </div>
    </AbsoluteFill>
  );
};

/** 简易入场工具：给任意 2D 元素做上滑渐显 */
export const vibeIn = (frame: number, start = 0, len = 18) =>
  tr(frame, start, start + len, 0, 1, easeOut);

export const vibeClamp = clampOpt;
