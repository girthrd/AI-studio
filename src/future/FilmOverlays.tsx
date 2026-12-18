import React from "react";
import { AbsoluteFill } from "remotion";
import { clampOpt, progress, tr } from "../gpu/cinematic/theme";
import { FONT_BODY, FONT_CODE, FONT_DISPLAY } from "../lithography/shorts/fonts";
import type { FilmDef } from "./types";

const TEXT = "#F6F8FD";
const TEXT_SOFT = "rgba(214,227,244,0.88)";
const TEXT_SUB = "rgba(182,200,226,0.78)";

/** 全片电影滤镜：轻微色散 + 高光辉光 + 胶片曲线，与光刻短片同规格 */
export const FilmGradeDefs: React.FC = () => (
  <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }} aria-hidden="true">
    <defs>
      <filter id="future-film-grade" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="chR" />
        <feOffset in="chR" dx="-1.2" dy="0" result="chRs" />
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="chG" />
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="chB" />
        <feOffset in="chB" dx="1.2" dy="0" result="chBs" />
        <feComposite in="chRs" in2="chG" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="chRG" />
        <feComposite in="chRG" in2="chBs" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="aberrated" />
        <feGaussianBlur in="aberrated" stdDeviation="16" result="glowSoft" />
        <feComponentTransfer in="glowSoft" result="glowThresh">
          <feFuncR type="linear" slope="2.4" intercept="-1.12" />
          <feFuncG type="linear" slope="2.1" intercept="-1.04" />
          <feFuncB type="linear" slope="2.2" intercept="-1.06" />
        </feComponentTransfer>
        <feGaussianBlur in="aberrated" stdDeviation="3.2" result="halationSrc" />
        <feColorMatrix
          in="halationSrc"
          type="matrix"
          values="0.95 0.2 0.08 0 0.01  0.18 0.38 0.08 0 0  0.08 0.1 0.36 0 0  0 0 0 1 0"
          result="halation"
        />
        <feComposite in="aberrated" in2="glowThresh" operator="arithmetic" k1="0" k2="1" k3="0.24" k4="0" result="withGlow" />
        <feComposite in="withGlow" in2="halation" operator="arithmetic" k1="0" k2="1" k3="0.09" k4="0" result="withHalo" />
        <feComponentTransfer in="withHalo" result="graded">
          <feFuncR type="table" tableValues="0 0.012 0.07 0.175 0.33 0.51 0.69 0.845 0.945 1" />
          <feFuncG type="table" tableValues="0 0.011 0.065 0.17 0.325 0.505 0.685 0.84 0.94 1" />
          <feFuncB type="table" tableValues="0 0.016 0.078 0.188 0.345 0.52 0.695 0.845 0.942 1" />
          <feFuncA type="linear" slope="1" intercept="0" />
        </feComponentTransfer>
      </filter>
    </defs>
  </svg>
);

/** 竖屏顶/底渐隐，保证标题与字幕可读 */
export const FilmGradient: React.FC = () => (
  <>
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1080,
        height: 500,
        background: "linear-gradient(180deg, rgba(4,6,14,0.86) 0%, rgba(4,6,14,0.42) 52%, transparent 100%)",
        pointerEvents: "none",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 0,
        bottom: 0,
        width: 1080,
        height: 820,
        background: "linear-gradient(0deg, rgba(4,6,14,0.97) 0%, rgba(4,6,14,0.86) 26%, rgba(4,6,14,0.42) 60%, transparent 100%)",
        pointerEvents: "none",
      }}
    />
  </>
);

/** 片头：遮罩上滑标题 + 扫描线 + 暗场压底 */
export const FilmIntro: React.FC<{
  frame: number;
  dur: number;
  code: string;
  kicker: string;
  title: string;
  titleZh: string;
  tagline: string;
  accent: string;
  accentHot: string;
}> = ({ frame, dur, code, kicker, title, titleZh, tagline, accent, accentHot }) => {
  const enter = tr(frame, 0, 24, 0, 1);
  const exit = 1 - progress(frame, dur - 22, dur);
  const lineIn = tr(frame, 4, 30, 0, 1);
  const zhIn = tr(frame, 12, 36, 0, 1);
  const tagIn = tr(frame, 22, 46, 0, 1);
  const flicker = frame % 29 === 0 ? 0.74 : 1;
  const scan = ((frame * 1.5) % 120) - 10;
  const size = Math.min(102, Math.floor(890 / (Math.max(4, title.length) * 0.7)));
  return (
    <AbsoluteFill style={{ opacity: exit * flicker, pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(3,5,12,0.86) 0%, rgba(3,5,12,0.62) 42%, rgba(3,5,12,0.78) 100%)",
          opacity: enter * 0.9,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: `${44 + scan * 0.1}%`,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${accent}AA, ${accentHot}88, transparent)`,
          opacity: 0.5 * enter,
        }}
      />
      <div style={{ position: "absolute", left: 72, top: 560, width: 936, transform: `translateY(${(1 - lineIn) * 30}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: enter }}>
          <span style={{ width: 34, height: 2, background: accent, boxShadow: `0 0 16px ${accent}` }} />
          <span style={{ color: accentHot, fontFamily: FONT_CODE, fontWeight: 500, fontSize: 16, letterSpacing: 4.6, textTransform: "uppercase" }}>
            {kicker}
          </span>
          <span style={{ marginLeft: "auto", color: "rgba(182,200,226,0.55)", fontFamily: FONT_CODE, fontSize: 13, letterSpacing: 3 }}>{code}</span>
        </div>
        <div style={{ marginTop: 34, overflow: "hidden" }}>
          <div
            style={{
              color: TEXT,
              fontFamily: FONT_DISPLAY,
              fontWeight: 600,
              fontSize: size,
              lineHeight: 1.08,
              letterSpacing: 2,
              transform: `translateY(${(1 - lineIn) * 108}%)`,
              textShadow: `0 0 46px ${accent}66, 0 14px 50px rgba(0,0,0,0.75)`,
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ marginTop: 22, overflow: "hidden" }}>
          <div
            style={{
              color: accentHot,
              fontFamily: FONT_DISPLAY,
              fontWeight: 500,
              fontSize: 52,
              letterSpacing: 8,
              transform: `translateY(${(1 - zhIn) * 108}%)`,
              opacity: zhIn,
              textShadow: "0 6px 32px rgba(0,0,0,0.8)",
            }}
          >
            {titleZh}
          </div>
        </div>
        <div
          style={{
            marginTop: 26,
            color: "rgba(214,227,244,0.82)",
            fontFamily: FONT_BODY,
            fontWeight: 400,
            fontSize: 25,
            letterSpacing: 2,
            opacity: tagIn,
            transform: `translateY(${(1 - tagIn) * 16}px)`,
          }}
        >
          {tagline}
        </div>
        <div
          style={{
            marginTop: 34,
            height: 1,
            width: 360 * tagIn,
            background: `linear-gradient(90deg, ${accent}, transparent)`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 章节标题区：01 / KICKER + 中文标题 + 英文副标 */
export const FilmActTitle: React.FC<{
  kicker: string;
  title: string;
  titleEn: string;
  accent: string;
  accentHot: string;
  opacity: number;
}> = ({ kicker, title, titleEn, accent, accentHot, opacity }) => (
  <div
    style={{
      position: "absolute",
      left: 72,
      top: 152,
      width: 936,
      opacity,
      transform: `translateY(${(1 - opacity) * 16}px)`,
      fontFamily: FONT_BODY,
      pointerEvents: "none",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <span style={{ width: 28, height: 1.5, background: accent, opacity: 0.85 }} />
      <span style={{ color: accentHot, fontFamily: FONT_CODE, fontWeight: 500, fontSize: 15, letterSpacing: 4.2, lineHeight: 1, textTransform: "uppercase" }}>
        {kicker}
      </span>
    </div>
    <div
      style={{
        color: TEXT,
        fontFamily: FONT_DISPLAY,
        fontSize: 56,
        lineHeight: 1.32,
        letterSpacing: 2.5,
        marginTop: 24,
        fontWeight: 600,
        textShadow: "0 3px 0 rgba(0,0,0,0.22), 0 12px 40px rgba(0,0,0,0.86)",
        whiteSpace: "pre-line",
      }}
    >
      {title}
    </div>
    <div
      style={{
        color: TEXT_SUB,
        fontSize: 12.5,
        letterSpacing: 3.6,
        marginTop: 18,
        lineHeight: 1.4,
        fontFamily: FONT_CODE,
        fontWeight: 400,
        textTransform: "uppercase",
      }}
    >
      {titleEn}
    </div>
  </div>
);

/** 数据卡：关键数值 + 一句注释 */
export const FilmStat: React.FC<{
  y: number;
  value: string;
  note: string;
  accent: string;
  accentHot: string;
  opacity: number;
}> = ({ y, value, note, accent, accentHot, opacity }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: y - 22,
      width: 860,
      height: 190,
      background: "linear-gradient(90deg, rgba(4,6,14,0.82) 0%, rgba(4,6,14,0.56) 46%, transparent 100%)",
      opacity,
      pointerEvents: "none",
    }}
  >
  <div
    style={{
      position: "absolute",
      left: 72,
      top: 22,
      width: 760,
      fontFamily: FONT_BODY,
      pointerEvents: "none",
    }}
  >
    <div style={{ width: 26, height: 2, background: accent, opacity: 0.7, marginBottom: 14 }} />
    <div
      style={{
        color: accentHot,
        fontFamily: FONT_CODE,
        fontWeight: 500,
        fontSize: 40,
        letterSpacing: 1,
        lineHeight: 1.06,
        textShadow: "0 3px 16px #000, 0 0 30px rgba(0,0,0,0.9)",
      }}
    >
      {value}
    </div>
    <div
      style={{
        color: TEXT_SOFT,
        fontFamily: FONT_BODY,
        fontWeight: 400,
        fontSize: 17,
        letterSpacing: 1.1,
        marginTop: 12,
        lineHeight: 1.6,
        maxWidth: 700,
        textShadow: "0 2px 10px #000, 0 0 20px rgba(0,0,0,0.85)",
      }}
    >
      {note}
    </div>
  </div>
  </div>
);

/** 旁注标注 */
export const FilmCallout: React.FC<{
  x: number;
  y: number;
  label: string;
  note: string;
  accent: string;
  opacity: number;
}> = ({ x, y, label, note, accent, opacity }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity, fontFamily: FONT_BODY, textShadow: "0 2px 14px rgba(0,0,0,0.9)", pointerEvents: "none" }}>
    <div style={{ width: 52, height: 1.5, background: accent, opacity: 0.75 }} />
    <div style={{ color: accent, fontSize: 16, fontWeight: 500, letterSpacing: 2.4, marginTop: 10, fontFamily: FONT_CODE, lineHeight: 1.2, textTransform: "uppercase" }}>
      {label}
    </div>
    <div style={{ color: TEXT_SOFT, fontFamily: FONT_BODY, fontWeight: 400, fontSize: 18, letterSpacing: 0.8, marginTop: 8, maxWidth: 420, lineHeight: 1.6 }}>
      {note}
    </div>
  </div>
);

/** 字幕：中文思源黑体 + 英文 JetBrains Mono，与标题同栅格 */
export const FilmSubtitles: React.FC<{ zh: string; en: string; opacity: number; enSize?: number }> = ({ zh, en, opacity, enSize }) => (
  <div
    style={{
      position: "absolute",
      left: 72,
      right: 72,
      bottom: 264,
      textAlign: "center",
      opacity,
      fontFamily: FONT_BODY,
      pointerEvents: "none",
    }}
  >
    <div
      style={{
        fontSize: 44,
        fontWeight: 500,
        lineHeight: 1.4,
        letterSpacing: 1.5,
        color: "rgba(248,250,255,0.98)",
        textShadow: "0 4px 22px #000, 0 0 46px rgba(0,0,0,0.9)",
      }}
    >
      {zh}
    </div>
    <div
      style={{
        fontFamily: FONT_CODE,
        fontWeight: 400,
        fontSize: enSize ?? 17.5,
        letterSpacing: 1.5,
        lineHeight: 1.45,
        color: TEXT_SUB,
        marginTop: 14,
        textShadow: "0 2px 14px #000",
      }}
    >
      {en}
    </div>
  </div>
);

/** 底部章节标记 */
export const FilmChapter: React.FC<{ index: number; total: number; chapter: string; opacity: number; accent: string }> = ({
  index,
  total,
  chapter,
  opacity,
  accent,
}) => (
  <div
    style={{
      position: "absolute",
      left: 72,
      bottom: 164,
      display: "flex",
      alignItems: "center",
      gap: 14,
      opacity,
      fontFamily: FONT_BODY,
      pointerEvents: "none",
    }}
  >
    <span style={{ color: "rgba(196,212,234,0.82)", fontFamily: FONT_CODE, fontWeight: 400, fontSize: 13, letterSpacing: 2.6 }}>
      {String(index).padStart(2, "0")} / {String(total).padStart(2, "0")}
    </span>
    <span style={{ width: 20, height: 1, background: accent, opacity: 0.7 }} />
    <span style={{ color: "rgba(196,212,234,0.82)", fontFamily: FONT_BODY, fontWeight: 400, fontSize: 14, letterSpacing: 2 }}>{chapter}</span>
  </div>
);

/** 顶部进度线 */
export const FilmProgress: React.FC<{ frame: number; total: number; accent: string; accentHot: string }> = ({ frame, total, accent, accentHot }) => {
  const p = Math.max(0, Math.min(1, frame / total));
  return (
    <div style={{ position: "absolute", left: 72, top: 96, width: 936, height: 1, background: "rgba(160,176,210,0.16)", pointerEvents: "none" }}>
      <div
        style={{
          width: `${p * 100}%`,
          height: 1,
          background: `linear-gradient(90deg, ${accent}44, ${accentHot})`,
          boxShadow: `0 0 12px ${accent}`,
        }}
      />
    </div>
  );
};

/** 转场光晕 */
export const FilmLightLeak: React.FC<{ t: number; accent: string; accentHot: string }> = ({ t, accent, accentHot }) => {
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
        opacity: pulse * 0.5,
        background: `radial-gradient(ellipse 70% 44% at ${x}% 42%, ${accentHot}CC 0%, ${accent}55 34%, rgba(95,168,232,0.1) 56%, transparent 74%)`,
      }}
    />
  );
};

/** 片尾卡 */
export const FilmEndCard: React.FC<{ local: number; dur: number; film: FilmDef }> = ({ local, dur, film }) => {
  const opacity = Math.min(1, Math.max(0, local / 12)) * Math.min(1, Math.max(0, (dur - local) / 14));
  const enter = tr(local, 0, 26, 0, 1);
  const pulse = (local % 54) / 54;
  const nextIn = tr(local, 20, 46, 0, 1);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 38%, ${film.accent}30 0%, rgba(4,6,14,0) 62%), #04060E`,
        alignItems: "center",
        justifyContent: "center",
        opacity,
        fontFamily: FONT_BODY,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `translateY(${(1 - enter) * 18}px)` }}>
        <div style={{ position: "relative", width: 132, height: 132 }}>
          {[0, 1].map((i) => {
            const pp = (pulse + i * 0.5) % 1;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 120,
                  border: `1.5px solid ${film.accent}`,
                  transform: `scale(${0.7 + pp * 0.62})`,
                  opacity: (1 - pp) * 0.85,
                }}
              />
            );
          })}
          <div
            style={{
              position: "absolute",
              inset: 38,
              borderRadius: 120,
              background: `radial-gradient(circle at 35% 30%, ${film.accentHot}, ${film.accent} 58%, #2A2470 100%)`,
              boxShadow: `0 0 60px ${film.accent}99`,
            }}
          />
        </div>
        <div style={{ marginTop: 38, color: "#FFFFFF", fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 68, letterSpacing: 8, textShadow: `0 8px 46px ${film.accent}66` }}>
          {film.titleZh}
        </div>
        <div style={{ marginTop: 16, color: film.accentHot, fontFamily: FONT_CODE, fontSize: 16, letterSpacing: 4.6, textTransform: "uppercase" }}>
          {film.title} · {film.titleEn}
        </div>
        <div style={{ marginTop: 34, color: "rgba(182,200,226,0.76)", fontFamily: FONT_BODY, fontSize: 21, letterSpacing: 2.4 }}>{film.tagline}</div>
        <div style={{ width: 96, height: 1, background: film.accent, opacity: 0.55, marginTop: 42 }} />
        <div style={{ marginTop: 34, opacity: nextIn, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ color: "rgba(160,176,210,0.72)", fontFamily: FONT_CODE, fontSize: 13, letterSpacing: 5.4 }}>NEXT EPISODE · 下一期</div>
          <div style={{ marginTop: 14, color: "#F6F8FD", fontFamily: FONT_DISPLAY, fontSize: 34, letterSpacing: 4 }}>{film.next.title}</div>
          <div style={{ marginTop: 8, color: film.accentHot, fontFamily: FONT_BODY, fontSize: 19, letterSpacing: 3 }}>{film.next.zh}</div>
        </div>
        <div style={{ marginTop: 54, color: "rgba(150,162,205,0.55)", fontFamily: FONT_CODE, fontSize: 12.5, letterSpacing: 4 }}>
          AI KNOWLEDGE STUDIO · FUTURE SERIES · 9:16 · 30 FPS
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const filmClamp = clampOpt;
