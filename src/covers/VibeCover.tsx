import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { FONT_BODY, FONT_CODE, FONT_DISPLAY, useLithoFonts } from "../lithography/shorts/fonts";

/* ================================================================== */
/* VIBE 知识大赏 · UNIFIED 9:16 SERIES COVER                          */
/* One template for every episode: mint header band, oversized Chinese  */
/* title, series watermark, avatar seal, ultra-violet author block.     */
/* ================================================================== */

export type VibeCoverProps = {
  code: string;
  slug: string;
  titleZh: string;
  titleEn: string;
  tagline: string;
  tags: string;
};

const W = 1080;

const BG = "#0B0C0D";
const INK = "#0B0C0D";
const MINT = "#3CFFD0";
const ULTRA = "#5200FF";
const WHITE = "#FAFBF7";

/** Break a Chinese title into 1–2 poster lines without orphaning a conjunction. */
const splitTitle = (titleZh: string): string[] => {
  const raw = titleZh.trim();
  const words = raw.split(/\s+/).filter(Boolean);
  if (words.length > 1) return words;
  if (raw.length <= 6) return [raw];
  let mid = Math.ceil(raw.length / 2);
  if ("与和的及或".includes(raw[mid - 1])) mid -= 1;
  return [raw.slice(0, mid), raw.slice(mid)];
};

const GridBackdrop: React.FC<{ opacity?: number }> = ({ opacity = 0.06 }) => (
  <AbsoluteFill
    style={{
      backgroundImage: `linear-gradient(${WHITE} 1px, transparent 1px), linear-gradient(90deg, ${WHITE} 1px, transparent 1px)`,
      backgroundSize: "72px 72px",
      backgroundPosition: "0 0",
      opacity,
      pointerEvents: "none",
    }}
  />
);

/** Avatar from the creator's Douyin profile, with a mint V badge covering the platform plus button. */
const AvatarSeal: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
    <Img
      src={staticFile("cover/avatar-girthrd-round.png")}
      style={{ display: "block", width: "100%", height: "100%" }}
    />
    <div
      style={{
        position: "absolute",
        left: "81.5%",
        top: "80.9%",
        width: "30%",
        height: "30%",
        transform: "translate(-50%, -50%)",
        borderRadius: "50%",
        background: MINT,
        border: `3px solid ${BG}`,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: size * 0.14, lineHeight: 1, color: INK }}>
        V
      </span>
    </div>
  </div>
);

export const VibeCover: React.FC<VibeCoverProps> = ({ code, titleZh, titleEn, tagline, tags }) => {
  const fontsReady = useLithoFonts();
  if (!fontsReady) return <AbsoluteFill style={{ backgroundColor: BG }} />;

  const lines = splitTitle(titleZh);
  const longest = Math.max(...lines.map((line) => line.length));
  const titleSize = Math.min(214, Math.floor(960 / (longest * 1.04)));
  const titleHeight = lines.length * titleSize * 1.07;
  const titleTop = 280;
  const afterTitle = titleTop + titleHeight;

  return (
    <AbsoluteFill style={{ backgroundColor: BG, color: WHITE, overflow: "hidden" }}>
      <GridBackdrop opacity={0.055} />

      {/* huge episode number as a quiet poster watermark */}
      <div
        style={{
          position: "absolute",
          right: -30,
          top: 680,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 620,
          lineHeight: 0.78,
          letterSpacing: -28,
          color: ULTRA,
          opacity: 0.2,
        }}
      >
        {code.replace(/[^0-9]/g, "") || "00"}
      </div>

      {/* VIBE wordmark ghost */}
      <div
        style={{
          position: "absolute",
          left: -40,
          bottom: 708,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 330,
          lineHeight: 0.8,
          letterSpacing: -14,
          color: "transparent",
          WebkitTextStroke: "2px rgba(250,251,247,0.18)",
          whiteSpace: "nowrap",
        }}
      >
        VIBE
      </div>

      {/* top series band */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: 136,
          background: MINT,
          color: INK,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 64px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span style={{ width: 26, height: 26, background: INK, display: "inline-block" }} />
          <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 43, letterSpacing: 1.5 }}>VIBE 知识大赏</span>
        </div>
        <span style={{ fontFamily: FONT_CODE, fontSize: 31, letterSpacing: 1.8 }}>{code}</span>
      </div>

      {/* tags / kicker */}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 192,
          fontFamily: FONT_CODE,
          fontSize: 22,
          letterSpacing: 3.1,
          color: MINT,
          whiteSpace: "nowrap",
        }}
      >
        {tags}
      </div>

      {/* huge Chinese title */}
      <div
        style={{
          position: "absolute",
          left: 60,
          top: titleTop,
          width: 980,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: titleSize,
          lineHeight: 1.07,
          letterSpacing: 0,
        }}
      >
        {lines.map((line, i) => (
          <div key={line + i} style={{ color: i === lines.length - 1 ? MINT : WHITE, whiteSpace: "nowrap" }}>
            {line}
          </div>
        ))}
      </div>

      {/* english title + tagline */}
      <div
        style={{
          position: "absolute",
          left: 66,
          top: afterTitle + 28,
          maxWidth: 940,
        }}
      >
        <div style={{ fontFamily: FONT_CODE, fontSize: 34, letterSpacing: 3.2, color: "rgba(250,251,247,0.64)", lineHeight: 1.3 }}>
          {titleEn}
        </div>
        <div
          style={{
            marginTop: 32,
            fontFamily: FONT_DISPLAY,
            fontWeight: 600,
            fontSize: 52,
            lineHeight: 1.32,
            color: WHITE,
            letterSpacing: 0.5,
          }}
        >
          {tagline}
        </div>
      </div>

      {/* mint rule + tiny meta above the author block */}
      <div style={{ position: "absolute", left: 64, right: 64, bottom: 606, display: "flex", alignItems: "center", gap: 23 }}>
        <span style={{ width: 64, height: 3, background: MINT }} />
        <span style={{ fontFamily: FONT_CODE, fontSize: 18, letterSpacing: 2.7, color: "rgba(250,251,247,0.55)" }}>
          EVERY EPISODE · ONE IDEA
        </span>
        <span style={{ flex: 1, height: 1, background: "rgba(250,251,247,0.27)" }} />
        <span style={{ fontFamily: FONT_CODE, fontSize: 18, letterSpacing: 2.4, color: MINT }}>{code}</span>
      </div>

      {/* author block */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 560,
          background: ULTRA,
          padding: "42px 64px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ position: "absolute", right: 32, bottom: 5, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 300, lineHeight: 0.7, letterSpacing: -18, color: "rgba(250,251,247,0.11)" }}>
          V
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 38, position: "relative" }}>
          <AvatarSeal size={322} />
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 58, lineHeight: 1.1, color: WHITE }}>局外观察</div>
            <div style={{ fontFamily: FONT_CODE, fontSize: 21, letterSpacing: 3.2, color: MINT }}>OUTSIDE VIEW</div>
            <div style={{ marginTop: 16, fontFamily: FONT_BODY, fontSize: 26, color: "rgba(250,251,247,0.85)" }}>看见世界，理解变化。</div>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: 64,
            right: 64,
            bottom: 38,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            fontFamily: FONT_CODE,
            fontSize: 23,
            letterSpacing: 2.1,
            color: "rgba(250,251,247,0.76)",
          }}
        >
          <span>girthrd</span>
          <span>抖音号 77536297895</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
