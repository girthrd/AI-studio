import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_BODY, FONT_CODE, FONT_DISPLAY, useLithoFonts } from "../../lithography/shorts/fonts";

/* ================================================================== */
/* GPU · THE ENGINE                                                    */
/* An Opus-5.5-style 15s / 30-beat code-motion piece.                  */
/* 120 BPM → one beat = 15 frames = 0.5s. 30 beats = 450 frames = 15s. */
/* Design reference: The Verge — acid mint + ultraviolet colour blocks,*/
/* heavy display serif, flat hairline borders, no gradients, no cuts  */
/* (colour floods carry every transition).                             */
/* ================================================================== */

export const GPU_OPUS_FPS = 30;
export const GPU_OPUS_DURATION = 450;

const W = 1080;
const H = 1920;
const BEAT = 15;

const BG = "#131313";
const INK = "#131313";
const MINT = "#3CFFD0";
const ULTRA = "#5200FF";
const WHITE = "#FFFFFF";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutExpo = (t: number) => {
  const x = clamp01(t);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
};
const easeInCubic = (t: number) => Math.pow(clamp01(t), 3);
const easeOutBack = (t: number) => {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/* ---------------------------- shared UI ---------------------------- */

export const GridBackdrop: React.FC<{ color: string; opacity?: number; cell?: number; shift?: number }> = ({
  color,
  opacity = 0.08,
  cell = 72,
  shift = 0,
}) => (
  <AbsoluteFill
    style={{
      backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
      backgroundSize: `${cell}px ${cell}px`,
      backgroundPosition: `${shift}px ${shift * 0.5}px`,
      opacity,
      pointerEvents: "none",
    }}
  />
);

export const Hud: React.FC<{ frame: number; darkText: boolean; totalSeconds?: number }> = ({ frame, darkText, totalSeconds = 15 }) => {
  const beatIndex = Math.floor(frame / BEAT) % 4;
  const sec = Math.floor(frame / 30);
  const color = darkText ? INK : WHITE;
  const dim = darkText ? "rgba(19,19,19,0.24)" : "rgba(255,255,255,0.22)";
  return (
    <div
      style={{
        position: "absolute",
        top: 54,
        left: 64,
        right: 64,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        zIndex: 60,
        fontFamily: FONT_CODE,
        fontSize: 19,
        letterSpacing: 2.3,
        color,
        textTransform: "uppercase",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ width: 16, height: 16, background: darkText ? INK : MINT, display: "inline-block" }} />
        <span>GPU · THE ENGINE</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} style={{ width: 19, height: 4, background: i === beatIndex ? (darkText ? INK : MINT) : dim }} />
        ))}
        <span style={{ marginLeft: 16 }}>
          {String(sec).padStart(2, "0")} / {totalSeconds}
        </span>
      </div>
    </div>
  );
};

export const MaskLine: React.FC<{ p: number; children: React.ReactNode; style?: React.CSSProperties; innerStyle?: React.CSSProperties }> = ({
  p,
  children,
  style,
  innerStyle,
}) => (
  <div style={{ overflow: "hidden", ...style }}>
    <div style={{ transform: `translateY(${(1 - clamp01(p)) * 108}%)`, ...innerStyle }}>{children}</div>
  </div>
);

const CURTAIN_FRAMES = 13;
const CUTS: { at: number; color: string }[] = [
  { at: 60, color: MINT },
  { at: 120, color: ULTRA },
  { at: 195, color: MINT },
  { at: 270, color: ULTRA },
  { at: 345, color: MINT },
];

/** 以整块颜色「灌满屏幕」的转场：用形状推进，不用 opacity 叠化 */
const Curtain: React.FC<{ frame: number }> = ({ frame }) => {
  for (const cut of CUTS) {
    const rel = frame - (cut.at - 6);
    if (rel < 0 || rel >= CURTAIN_FRAMES) continue;
    const p = rel / (CURTAIN_FRAMES - 1);
    const y = p < 0.5 ? (1 - p * 2) * 102 : -(p - 0.5) * 2 * 102;
    return (
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: H,
          background: cut.color,
          transform: `translate3d(0, ${y}%, 0)`,
          zIndex: 80,
        }}
      />
    );
  }
  return null;
};

/* ---------------------------- 0 · HERO ---------------------------- */

const Hero: React.FC<{ frame: number }> = ({ frame }) => {
  const titleIn = easeOutExpo(range(frame, 1, 23));
  const copyIn = easeOutCubic(range(frame, 22, 37));
  const copy2In = easeOutCubic(range(frame, 29, 45));
  const triIn = easeOutCubic(range(frame, 13, 34));
  const labelIn = easeOutCubic(range(frame, 5, 20));
  const blockIn = easeOutBack(range(frame, 0, 14));
  const lineIn = easeOutExpo(range(frame, 16, 38));
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <GridBackdrop color={MINT} opacity={0.095} cell={72} shift={(frame * 0.22) % 72} />

      {/* mint square / kicker */}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 170,
          width: 50,
          height: 50,
          background: MINT,
          borderRadius: 14,
          transform: `scale(${clamp01(blockIn)}) rotate(${(1 - blockIn) * 45}deg)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 134,
          top: 182,
          color: MINT,
          fontFamily: FONT_CODE,
          fontSize: 21,
          letterSpacing: 3.4,
          opacity: labelIn,
        }}
      >
        AI 时代的算力引擎
      </div>

      {/* giant GPU */}
      <div style={{ position: "absolute", left: 36, top: 305, width: 1016, height: 520, overflow: "hidden" }}>
        <div
          style={{
            color: WHITE,
            fontFamily: FONT_DISPLAY,
            fontWeight: 600,
            fontSize: 470,
            lineHeight: 0.83,
            letterSpacing: -14,
            transform: `translateY(${(1 - titleIn) * 110}%) scaleX(0.93)`,
            transformOrigin: "left bottom",
            whiteSpace: "nowrap",
          }}
        >
          GPU
        </div>
      </div>

      {/* mint rule that expands */}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 832,
          height: 3,
          width: 952 * lineIn,
          background: MINT,
          transformOrigin: "left center",
        }}
      />

      {/* the joke: it just wanted to draw a triangle */}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 880,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 70,
          lineHeight: 1.28,
          letterSpacing: 1,
          color: WHITE,
        }}
      >
        <MaskLine p={copyIn} style={{ paddingBottom: 2 }}>
          它本来只想
        </MaskLine>
        <MaskLine p={copy2In} style={{ paddingBottom: 2 }}>
          画好一个三角形。
        </MaskLine>
      </div>

      <div
        style={{
          position: "absolute",
          left: 66,
          top: 1118,
          fontFamily: FONT_CODE,
          fontSize: 19,
          letterSpacing: 3.2,
          color: "rgba(255,255,255,0.62)",
          opacity: copy2In,
        }}
      >
        GRAPHICS PROCESSING UNIT
      </div>

      {/* an actual triangle, drawn in one stroke */}
      <svg
        viewBox="0 0 300 280"
        width={300}
        height={280}
        style={{ position: "absolute", left: 690, top: 1210, overflow: "visible" }}
      >
        <polygon
          points="150,8 292,266 8,266"
          pathLength={1}
          fill="none"
          stroke={MINT}
          strokeWidth={7}
          strokeLinejoin="round"
          strokeDasharray={1}
          strokeDashoffset={1 - triIn}
        />
        <circle cx={150} cy={8} r={10} fill={WHITE} opacity={triIn > 0.7 ? 1 : 0} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: 66,
          top: 1480,
          color: "rgba(255,255,255,0.5)",
          fontFamily: FONT_CODE,
          fontSize: 17,
          letterSpacing: 2.6,
          opacity: copyIn,
        }}
      >
        ONE PROMPT · 30 BEATS · NO CUTS
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------- 1 · PARALLEL ---------------------------- */

const CoreGrid: React.FC<{ frame: number }> = ({ frame }) => {
  const cols = 18;
  const rows = 10;
  const cell = 48;
  const gap = 6;
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c;
      const delay = (c + r) * 0.32;
      const inP = easeOutBack(range(frame, 27 + delay, 35 + delay));
      const wave = Math.sin((c + r) * 0.72 - (frame - 27) * 0.28);
      const lit = wave > 0.86;
      cells.push(
        <div
          key={idx}
          style={{
            width: cell,
            height: cell,
            borderRadius: 7,
            background: lit ? ULTRA : INK,
            transform: `scale(${clamp01(inP)})`,
            opacity: frame >= 27 + delay ? 1 : 0,
          }}
        />,
      );
    }
  }
  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        top: 852,
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
        gap,
      }}
    >
      {cells}
    </div>
  );
};

const Parallel: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 60;
  const titleIn = easeOutExpo(range(local, 5, 22));
  const cpuIn = easeOutCubic(range(local, 12, 24));
  const gpuIn = easeOutCubic(range(local, 22, 34));
  const numIn = easeOutExpo(range(local, 30, 42));
  const step = Math.min(8, Math.max(0, Math.floor((local - 14) / 3.2)));
  const stepFade = 1 - easeOutCubic(range(local, 34, 44));
  return (
    <AbsoluteFill style={{ backgroundColor: MINT }}>
      <GridBackdrop color={INK} opacity={0.12} cell={72} shift={(frame * 0.16) % 72} />

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 144,
          fontFamily: FONT_CODE,
          fontSize: 20,
          letterSpacing: 3.2,
          color: INK,
          opacity: easeOutCubic(range(local, 2, 14)),
        }}
      >
        01 / PARALLEL
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 184,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 78,
          lineHeight: 1.14,
          letterSpacing: 1,
          color: INK,
        }}
      >
        <MaskLine p={titleIn}>后来，它开始</MaskLine>
        <MaskLine p={easeOutExpo(range(local, 13, 30))}>同时算一万件事。</MaskLine>
      </div>

      {/* CPU: one square at a time */}
      <div style={{ position: "absolute", left: 64, top: 436, opacity: cpuIn, display: "flex", alignItems: "baseline", gap: 28 }}>
        <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 112, lineHeight: 1, letterSpacing: -2 }}>CPU</span>
        <span style={{ fontFamily: FONT_BODY, fontWeight: 500, fontSize: 31, letterSpacing: 1 }}>一次，算一件</span>
        <span style={{ fontFamily: FONT_CODE, fontSize: 19, letterSpacing: 2, opacity: 0.55 }}>SERIAL</span>
      </div>
      <div style={{ position: "absolute", left: 64, top: 566, display: "flex", gap: 14 }}>
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            style={{
              width: 52,
              height: 52,
              borderRadius: 8,
              border: `3px solid ${INK}`,
              boxSizing: "border-box",
              background: i < step ? (i === step - 1 ? ULTRA : INK) : "transparent",
              opacity: cpuIn * (0.55 + stepFade * 0.45),
              transform: `scale(${0.85 + 0.15 * easeOutBack(range(local, 14 + i * 3.2, 20 + i * 3.2))})`,
            }}
          />
        ))}
      </div>

      {/* GPU: many at once */}
      <div style={{ position: "absolute", left: 64, top: 676, opacity: gpuIn, display: "flex", alignItems: "baseline", gap: 28 }}>
        <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 112, lineHeight: 1, letterSpacing: -2 }}>GPU</span>
        <span style={{ fontFamily: FONT_BODY, fontWeight: 500, fontSize: 31, letterSpacing: 1 }}>一次，算很多件</span>
        <span style={{ fontFamily: FONT_CODE, fontSize: 19, letterSpacing: 2, opacity: 0.55 }}>PARALLEL</span>
      </div>

      <CoreGrid frame={local} />

      <div
        style={{
          position: "absolute",
          left: 60,
          top: 1460,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 236,
          lineHeight: 0.95,
          letterSpacing: -8,
          color: INK,
          opacity: numIn,
          transform: `translateY(${(1 - numIn) * 32}px)`,
          whiteSpace: "nowrap",
        }}
      >
        ×10,000
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          right: 64,
          top: 1725,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: FONT_CODE,
          fontSize: 18,
          letterSpacing: 2.5,
          color: INK,
          opacity: gpuIn * 0.72,
        }}
      >
        <span>SAME INSTRUCTION</span>
        <span>DIFFERENT DATA</span>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------- 2 · 16,896 CORES ---------------------------- */

const ThreadField: React.FC<{ frame: number }> = ({ frame }) => {
  const cols = 22;
  const rows = 12;
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const wave = Math.sin(c * 0.47 - r * 0.31 - frame * 0.22);
      const on = Math.max(0, wave) ** 4;
      cells.push(
        <div
          key={`${r}-${c}`}
          style={{
            width: 29,
            height: 29,
            borderRadius: 4,
            background: WHITE,
            opacity: 0.08 + on * 0.62,
            transform: `scale(${0.72 + on * 0.36})`,
          }}
        />,
      );
    }
  }
  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        right: 64,
        top: 1330,
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, 29px)`,
        gap: 12,
        justifyContent: "space-between",
        opacity: easeOutCubic(range(frame, 7, 24)),
      }}
    >
      {cells}
    </div>
  );
};

const Cores: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 120;
  const countIn = easeOutExpo(range(local, 2, 30));
  const count = Math.round(16896 * countIn);
  const textIn = easeOutExpo(range(local, 18, 38));
  const tagIn = easeOutCubic(range(local, 27, 43));
  return (
    <AbsoluteFill style={{ backgroundColor: ULTRA }}>
      <GridBackdrop color={WHITE} opacity={0.1} cell={68} shift={(frame * 0.14) % 68} />

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 144,
          fontFamily: FONT_CODE,
          fontSize: 20,
          letterSpacing: 3.2,
          color: MINT,
          opacity: easeOutCubic(range(local, 1, 12)),
        }}
      >
        02 / 16,896 CORES
      </div>

      <div
        style={{
          position: "absolute",
          left: 36,
          top: 186,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 284,
          lineHeight: 1,
          letterSpacing: -8,
          color: WHITE,
          whiteSpace: "nowrap",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {count.toLocaleString("en-US")}
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 512,
          display: "flex",
          alignItems: "center",
          gap: 18,
          fontFamily: FONT_CODE,
          fontSize: 21,
          letterSpacing: 2.8,
          color: MINT,
          opacity: countIn,
        }}
      >
        <span style={{ width: 32, height: 2, background: MINT }} />
        <span>CUDA CORES · NVIDIA H100</span>
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 600,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 86,
          lineHeight: 1.18,
          color: WHITE,
        }}
      >
        <MaskLine p={textIn}>同一条指令，</MaskLine>
        <MaskLine p={easeOutExpo(range(local, 24, 44))}>一万个线程，</MaskLine>
        <MaskLine p={easeOutExpo(range(local, 31, 52))}>一起走。</MaskLine>
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 1010,
          fontFamily: FONT_CODE,
          fontSize: 22,
          letterSpacing: 3.1,
          color: MINT,
          opacity: tagIn,
        }}
      >
        SIMT · SINGLE INSTRUCTION, MULTIPLE THREADS
      </div>

      <ThreadField frame={local} />
    </AbsoluteFill>
  );
};

/* ---------------------------- 3 · MEMORY WALL ---------------------------- */

const MemoryWall: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 195;
  const lineIn = easeOutExpo(range(local, 3, 20));
  const line2In = easeOutExpo(range(local, 10, 28));
  const waitIn = easeOutExpo(range(local, 16, 34));
  const stall = easeOutCubic(range(local, 30, 52));
  const bars = 30;
  const barH = 480;
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <GridBackdrop color={WHITE} opacity={0.055} cell={72} shift={(frame * 0.1) % 72} />

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 144,
          fontFamily: FONT_CODE,
          fontSize: 20,
          letterSpacing: 3.2,
          color: MINT,
          opacity: easeOutCubic(range(local, 1, 12)),
        }}
      >
        03 / MEMORY WALL
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 182,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 98,
          lineHeight: 1.2,
          color: WHITE,
        }}
      >
        <MaskLine p={lineIn}>算得再快，</MaskLine>
        <MaskLine p={line2In}>也要等数据。</MaskLine>
      </div>

      <div
        style={{
          position: "absolute",
          left: 20,
          top: 478,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 330,
          lineHeight: 0.9,
          letterSpacing: -12,
          color: MINT,
          whiteSpace: "nowrap",
          transform: `translateY(${(1 - waitIn) * 60}px)`,
          opacity: waitIn,
        }}
      >
        WAIT<span style={{ color: WHITE }}>.</span>
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 920,
          fontFamily: FONT_CODE,
          fontSize: 21,
          letterSpacing: 3.2,
          color: WHITE,
          opacity: waitIn * 0.72,
        }}
      >
        FOR DATA · THE BOTTLENECK ISN&apos;T COMPUTE
      </div>

      {/* data bars: alive, then stalled */}
      <div style={{ position: "absolute", left: 64, top: 1150, width: 952, height: barH, display: "flex", alignItems: "flex-end", gap: 12 }}>
        {Array.from({ length: bars }, (_, i) => {
          const alive = 0.25 + 0.75 * Math.abs(Math.sin(i * 1.72 + local * 0.26) * Math.cos(i * 0.37 - local * 0.11));
          const resting = 0.12 + 0.2 * Math.abs(Math.sin(i * 2.1 + 0.6));
          const h = barH * lerp(alive, resting, stall);
          return (
            <div
              key={i}
              style={{
                flex: 1,
                height: h,
                background: i % 5 === 2 ? MINT : "rgba(255,255,255,0.75)",
                opacity: 0.92 - stall * 0.28,
                borderRadius: 3,
              }}
            />
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 1648,
          display: "flex",
          justifyContent: "space-between",
          width: 952,
          fontFamily: FONT_CODE,
          fontSize: 18,
          letterSpacing: 2.8,
          color: "rgba(255,255,255,0.48)",
          opacity: easeOutCubic(range(local, 14, 30)),
        }}
      >
        <span>FLOPs</span>
        <span style={{ color: stall > 0.3 ? MINT : undefined }}>BANDWIDTH</span>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------- 4 · HBM ---------------------------- */

const MemoryStack: React.FC<{ x: number; top: number; frame: number; start: number }> = ({ x, top, frame, start }) => (
  <div style={{ position: "absolute", left: x, top, display: "flex", flexDirection: "column-reverse", gap: 5 }}>
    {Array.from({ length: 9 }, (_, i) => {
      const p = easeOutBack(range(frame, start + i * 2.2, start + i * 2.2 + 11));
      return (
        <div
          key={i}
          style={{
            width: 134,
            height: 24,
            borderRadius: 7,
            background: INK,
            borderRight: `10px solid ${ULTRA}`,
            boxSizing: "border-box",
            transform: `translateY(${(1 - p) * -120}px)`,
            opacity: p > 0.01 ? 1 : 0,
          }}
        />
      );
    })}
  </div>
);

const Hbm: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 270;
  const titleIn = easeOutExpo(range(local, 3, 18));
  const textIn = easeOutExpo(range(local, 12, 30));
  const chipIn = easeOutBack(range(local, 17, 33));
  const flow = range(local, 32, 60);
  const stackIn = easeOutCubic(range(local, 8, 22));
  return (
    <AbsoluteFill style={{ backgroundColor: MINT }}>
      <GridBackdrop color={INK} opacity={0.12} cell={72} shift={(frame * 0.15) % 72} />

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 144,
          fontFamily: FONT_CODE,
          fontSize: 20,
          letterSpacing: 3.2,
          color: INK,
          opacity: stackIn,
        }}
      >
        04 / HIGH BANDWIDTH MEMORY
      </div>

      <div
        style={{
          position: "absolute",
          left: 28,
          top: 166,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 420,
          lineHeight: 0.86,
          letterSpacing: -14,
          color: INK,
          whiteSpace: "nowrap",
          transform: `translateY(${(1 - titleIn) * 70}px)`,
          opacity: titleIn,
        }}
      >
        HBM
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 552,
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 82,
          lineHeight: 1.2,
          color: INK,
        }}
      >
        <MaskLine p={textIn}>把内存，</MaskLine>
        <MaskLine p={easeOutExpo(range(local, 18, 34))}>堆到算力旁边。</MaskLine>
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 786,
          fontFamily: FONT_CODE,
          fontSize: 19,
          letterSpacing: 3,
          color: "rgba(19,19,19,0.62)",
          opacity: stackIn,
        }}
      >
        HIGH BANDWIDTH MEMORY · 3D STACKED DRAM
      </div>

      {/* memory stacks and the GPU die */}
      <MemoryStack x={64} top={1010} frame={local} start={18} />
      <MemoryStack x={882} top={1010} frame={local} start={24} />

      <div
        style={{
          position: "absolute",
          left: 320,
          top: 880,
          width: 440,
          height: 440,
          background: INK,
          borderRadius: 34,
          transform: `scale(${clamp01(chipIn)}) rotate(${(1 - chipIn) * -8}deg)`,
          display: "grid",
          gridTemplateColumns: "repeat(6, 1fr)",
          gap: 10,
          padding: 34,
          boxSizing: "border-box",
        }}
      >
        {Array.from({ length: 36 }, (_, i) => {
          const lit = 0.15 + 0.85 * Math.max(0, Math.sin(i * 0.6 + local * 0.22)) ** 2;
          return (
            <div
              key={i}
              style={{
                background: i % 7 === 0 ? ULTRA : MINT,
                opacity: lit,
                borderRadius: 4,
              }}
            />
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          left: 340,
          top: 1400,
          width: 400,
          textAlign: "center",
          fontFamily: FONT_CODE,
          fontSize: 25,
          letterSpacing: 4,
          color: INK,
          opacity: chipIn,
        }}
      >
        GPU
      </div>

      {/* data buses */}
      <div style={{ position: "absolute", left: 204, top: 1168, width: 112, height: 12, overflow: "hidden", opacity: stackIn }}>
        <div
          style={{
            width: 224,
            height: 12,
            backgroundImage: `repeating-linear-gradient(90deg, ${INK} 0 18px, transparent 18px 36px)`,
            backgroundPosition: `${local * 7}px 0`,
          }}
        />
      </div>
      <div style={{ position: "absolute", left: 766, top: 1168, width: 112, height: 12, overflow: "hidden", opacity: stackIn }}>
        <div
          style={{
            width: 224,
            height: 12,
            backgroundImage: `repeating-linear-gradient(90deg, ${INK} 0 18px, transparent 18px 36px)`,
            backgroundPosition: `${-local * 7}px 0`,
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          top: 1715,
          fontFamily: FONT_CODE,
          fontSize: 17,
          letterSpacing: 2.8,
          color: "rgba(19,19,19,0.6)",
          opacity: flow > 0 ? 0.55 : 0,
        }}
      >
        MORE BANDWIDTH · MORE CORES FED
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------- 5 · THE ENGINE ---------------------------- */

const MatrixRain: React.FC<{ frame: number }> = ({ frame }) => {
  const cols = 14;
  const rows = 7;
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const tick = Math.floor(frame / 3);
      const n = Math.abs((c * 17 + r * 31 + tick * 13) % 97);
      const hot = (c + r + tick) % 11 === 0;
      cells.push(
        <span key={`${r}-${c}`} style={{ color: hot ? MINT : WHITE, opacity: hot ? 0.9 : 0.3 }}>
          {String(n).padStart(2, "0")}
        </span>,
      );
    }
  }
  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        right: 64,
        top: 720,
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gap: 12,
        fontFamily: FONT_CODE,
        fontSize: 30,
        lineHeight: "40px",
        letterSpacing: 1,
        textAlign: "center",
        opacity: 0.9,
      }}
    >
      {cells}
    </div>
  );
};

const Finale: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 345;
  const kickerIn = easeOutCubic(range(local, 2, 14));
  const lineIn = easeOutExpo(range(local, 4, 22));
  const line2In = easeOutExpo(range(local, 12, 30));
  const matrixOut = easeInCubic(range(local, 35, 48));
  const gpuIn = easeOutExpo(range(local, 48, 68));
  const tagIn = easeOutCubic(range(local, 58, 78));
  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: "hidden" }}>
      <GridBackdrop color={MINT} opacity={0.07} cell={72} shift={(frame * 0.12) % 72} />

      {/* Phase 1: matrix multiply */}
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${-matrixOut * 100}%)` }}>
        <div
          style={{
            position: "absolute",
            left: 64,
            top: 144,
            fontFamily: FONT_CODE,
            fontSize: 20,
            letterSpacing: 3.2,
            color: MINT,
            opacity: kickerIn,
          }}
        >
          05 / THE ENGINE
        </div>
        <div
          style={{
            position: "absolute",
            left: 64,
            top: 180,
            fontFamily: FONT_DISPLAY,
            fontWeight: 600,
            fontSize: 88,
            lineHeight: 1.18,
            color: WHITE,
          }}
        >
          <MaskLine p={lineIn}>大模型的每一步，</MaskLine>
          <MaskLine p={line2In}>都是一场矩阵乘法。</MaskLine>
        </div>

        <div
          style={{
            position: "absolute",
            left: 52,
            top: 500,
            fontFamily: FONT_DISPLAY,
            fontWeight: 600,
            fontSize: 286,
            lineHeight: 0.9,
            letterSpacing: -8,
            color: ULTRA,
          }}
        >
          A × B
        </div>

        <MatrixRain frame={local} />

        <div
          style={{
            position: "absolute",
            left: 64,
            top: 1390,
            fontFamily: FONT_CODE,
            fontSize: 20,
            letterSpacing: 3,
            color: MINT,
            opacity: jumpIn(local),
          }}
        >
          EVERY LAYER · EVERY TOKEN · EVERY FRAME
        </div>
      </div>

      {/* Phase 2: final GPU card */}
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - gpuIn) * 100}%)` }}>
        <GridBackdrop color={MINT} opacity={0.11} cell={72} shift={(frame * 0.18) % 72} />
        <div
          style={{
            position: "absolute",
            left: 64,
            top: 144,
            fontFamily: FONT_CODE,
            fontSize: 20,
            letterSpacing: 3.2,
            color: MINT,
          }}
        >
          05 / THE ENGINE
        </div>

        <div
          style={{
            position: "absolute",
            left: 36,
            top: 250,
            width: 1016,
            height: 520,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              color: MINT,
              fontFamily: FONT_DISPLAY,
              fontWeight: 600,
              fontSize: 470,
              lineHeight: 0.83,
              letterSpacing: -14,
              transform: "translateY(0) scaleX(0.93)",
              transformOrigin: "left bottom",
              whiteSpace: "nowrap",
            }}
          >
            GPU
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            left: 64,
            top: 820,
            fontFamily: FONT_DISPLAY,
            fontWeight: 600,
            fontSize: 88,
            lineHeight: 1.22,
            color: WHITE,
          }}
        >
          <MaskLine p={tagIn}>AI 时代的</MaskLine>
          <MaskLine p={easeOutExpo(range(local, 62, 84))}>算力引擎。</MaskLine>
        </div>

        <div
          style={{
            position: "absolute",
            left: 64,
            top: 1070,
            fontFamily: FONT_CODE,
            fontSize: 21,
            letterSpacing: 3.2,
            color: MINT,
            opacity: tagIn,
          }}
        >
          MORE CORES · MORE TOKENS · MORE WORLDS
        </div>

        <div
          style={{
            position: "absolute",
            left: 64,
            top: 1570,
            fontFamily: FONT_CODE,
            fontSize: 19,
            letterSpacing: 3,
            color: "rgba(255,255,255,0.45)",
            opacity: tagIn,
          }}
        >
          30 BEATS / 120 BPM / 1080 × 1920
        </div>

        <div
          style={{
            position: "absolute",
            right: 64,
            top: 1570,
            width: 46,
            height: 46,
            background: MINT,
            borderRadius: 12,
            opacity: tagIn,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const jumpIn = (local: number) => easeOutCubic(range(local, 28, 44));

/* ---------------------------- composition ---------------------------- */

export const GpuOpus15: React.FC<{ withAudio?: boolean; totalSeconds?: number }> = ({ withAudio = true, totalSeconds = 15 }) => {
  const frame = useCurrentFrame();
  const fontsReady = useLithoFonts();

  if (!fontsReady) {
    return <AbsoluteFill style={{ backgroundColor: BG }} />;
  }

  const section = frame < 60 ? 0 : frame < 120 ? 1 : frame < 195 ? 2 : frame < 270 ? 3 : frame < 345 ? 4 : 5;
  const darkText = section === 1 || section === 4;

  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: "hidden" }}>
      {section === 0 ? <Hero frame={frame} /> : null}
      {section === 1 ? <Parallel frame={frame} /> : null}
      {section === 2 ? <Cores frame={frame} /> : null}
      {section === 3 ? <MemoryWall frame={frame} /> : null}
      {section === 4 ? <Hbm frame={frame} /> : null}
      {section === 5 ? <Finale frame={frame} /> : null}

      <Hud frame={frame} darkText={darkText} totalSeconds={totalSeconds} />
      <Curtain frame={frame} />

      {withAudio ? (
        <>
          <Audio src={staticFile("audio/pulse-120bpm.wav")} volume={0.62} />
          <Sequence from={345} durationInFrames={90} layout="none">
            <Audio src={staticFile("audio/riser.wav")} volume={0.3} />
          </Sequence>
          <Sequence from={60} durationInFrames={45} layout="none">
            <Audio src={staticFile("audio/impact-low.wav")} volume={0.32} />
          </Sequence>
          <Sequence from={195} durationInFrames={45} layout="none">
            <Audio src={staticFile("audio/impact-low.wav")} volume={0.32} />
          </Sequence>
          <Sequence from={345} durationInFrames={45} layout="none">
            <Audio src={staticFile("audio/impact-low.wav")} volume={0.36} />
          </Sequence>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
