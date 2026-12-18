import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_BODY, FONT_CODE, FONT_DISPLAY, useLithoFonts } from "../../lithography/shorts/fonts";
import { GpuOpus15, GridBackdrop, Hud, MaskLine } from "./GpuOpus15";

/* ================================================================== */
/* GPU · THE ENGINE — 90 second extended cut                           */
/* Prologue = the 15s GpuOpus15 (silent) + five new knowledge acts.     */
/* 90s at 30fps = 2700 frames = 180 beats at 120 BPM.                  */
/* Style: The Verge colour-block editorial motion; no cross-fades.     */
/* ================================================================== */

export const GPU_OPUS90_FPS = 30;
export const GPU_OPUS90_DURATION = 2700;

const W = 1080;
const H = 1920;

const BG = "#131313";
const INK = "#131313";
const MINT = "#3CFFD0";
const ULTRA = "#5200FF";
const WHITE = "#FFFFFF";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutExpo = (t: number) => {
  const x = clamp01(t);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
};
const easeInCubic = (t: number) => Math.pow(clamp01(t), 3);
/** 章节内部的「滑页」：上一页往上走，下一页从下面滑进来。不用 opacity 叠化。 */
const Phase: React.FC<{
  l: number;
  start: number;
  end: number;
  bg: string;
  children: React.ReactNode;
}> = ({ l, start, end, bg, children }) => {
  if (l < start || l >= end) return null;
  const enter = start <= 0 ? 1 : easeOutExpo(range(l, start, start + 18));
  const exit = end >= 450 ? 0 : easeInCubic(range(l, end - 12, end));
  const y = (1 - enter) * 100 - exit * 100;
  return (
    <div style={{ position: "absolute", inset: 0, backgroundColor: bg, transform: `translateY(${y}%)`, overflow: "hidden" }}>{children}</div>
  );
};

const Kicker: React.FC<{ children: React.ReactNode; color?: string; top?: number; opacity?: number }> = ({
  children,
  color = MINT,
  top = 144,
  opacity = 1,
}) => (
  <div
    style={{
      position: "absolute",
      left: 64,
      top,
      fontFamily: FONT_CODE,
      fontSize: 20,
      letterSpacing: 3.2,
      color,
      opacity,
    }}
  >
    {children}
  </div>
);

/** 跨章节的整块颜色灌屏转场（与 15 秒样片同一套语法） */
const CUTS90: { at: number; color: string }[] = [
  { at: 450, color: MINT },
  { at: 900, color: ULTRA },
  { at: 1350, color: MINT },
  { at: 1800, color: MINT },
  { at: 2250, color: ULTRA },
];

const Curtain90: React.FC<{ frame: number }> = ({ frame }) => {
  for (const cut of CUTS90) {
    const rel = frame - (cut.at - 6);
    if (rel < 0 || rel >= 13) continue;
    const p = rel / 12;
    const y = p < 0.5 ? (1 - p * 2) * 102 : -(p - 0.5) * 2 * 102;
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: cut.color,
          transform: `translate3d(0, ${y}%, 0)`,
          zIndex: 80,
        }}
      />
    );
  }
  return null;
};

/* ------------------------------------------------------------------ */
/* CHAPTER 1 · INSIDE THE GPU                                          */
/* ------------------------------------------------------------------ */

const SM_COLS = 12;
const SM_ROWS = 11; // 132 SMs on H100 SXM

const InsideGpu: React.FC<{ l: number }> = ({ l }) => {
  const p1 = (start: number, dur = 26) => easeOutExpo(range(l, start, start + dur));
  return (
    <AbsoluteFill style={{ backgroundColor: ULTRA }}>
      <GridBackdrop color={WHITE} opacity={0.085} cell={68} shift={(l * 0.14) % 68} />

      {/* 0–112 · title */}
      <Phase l={l} start={0} end={112} bg={ULTRA}>
        <Kicker>01 / INSIDE THE GPU</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 128, lineHeight: 1.08, color: WHITE }}>
          <MaskLine p={p1(4)}>拆开</MaskLine>
          <MaskLine p={p1(16)}>一颗 GPU</MaskLine>
        </div>
        <div style={{ position: "absolute", left: 64, top: 510, fontFamily: FONT_BODY, fontSize: 39, lineHeight: 1.5, color: "rgba(255,255,255,0.78)", opacity: p1(34, 20) }}>
          从一块硅片，
          <br />
          到一座算力工厂。
        </div>
        <div style={{ position: "absolute", left: 64, top: 760, fontFamily: FONT_CODE, fontSize: 20, letterSpacing: 2.8, color: MINT, opacity: p1(48) }}>
          NVIDIA H100 SXM · 814 mm² · 800 亿晶体管
        </div>
        <div style={{ position: "absolute", left: 64, right: 64, bottom: 96, display: "flex", justifyContent: "space-between", fontFamily: FONT_CODE, fontSize: 18, letterSpacing: 2.5, color: "rgba(255,255,255,0.48)" }}>
          <span>01 / INSIDE</span>
          <span>814 mm²</span>
        </div>
      </Phase>

      {/* 100–242 · 132 SMs */}
      <Phase l={l} start={100} end={242} bg={ULTRA}>
        <Kicker>SM · STREAMING MULTIPROCESSOR</Kicker>
        <div style={{ position: "absolute", left: 48, top: 182, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 270, lineHeight: 1, letterSpacing: -6, color: WHITE }}>132</div>
        <div style={{ position: "absolute", left: 520, top: 246, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 70, color: MINT }}>个 SM</div>
        <div style={{ position: "absolute", left: 522, top: 346, fontFamily: FONT_CODE, fontSize: 20, letterSpacing: 2.8, color: "rgba(255,255,255,0.7)" }}>
          H100 SXM · 每个都是一座小工厂
        </div>

        <div style={{ position: "absolute", left: 64, top: 520, display: "grid", gridTemplateColumns: `repeat(${SM_COLS}, 42px)`, gap: 9 }}>
          {Array.from({ length: SM_COLS * SM_ROWS }, (_, i) => {
            const c = i % SM_COLS;
            const r = Math.floor(i / SM_COLS);
            const on = Math.max(0, Math.sin(c * 0.63 + r * 0.41 - l * 0.12));
            const lit = on > 0.72;
            const p = easeOutCubic(range(l, 108 + (c + r) * 0.45, 120 + (c + r) * 0.45));
            return (
              <div
                key={i}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 6,
                  background: lit ? MINT : "rgba(19,19,19,0.72)",
                  border: `1px solid ${lit ? MINT : "rgba(60,255,208,0.28)"}`,
                  boxSizing: "border-box",
                  transform: `scale(${p})`,
                  opacity: p > 0 ? 1 : 0,
                }}
              />
            );
          })}
        </div>

        <div style={{ position: "absolute", left: 64, top: 1110, fontFamily: FONT_BODY, fontSize: 44, fontWeight: 500, color: WHITE, opacity: p1(125) }}>
          每 2 个 SM 组成一个 TPC，
          <span style={{ color: MINT }}> 132 个 SM 连成一张网。</span>
        </div>
      </Phase>

      {/* 230–362 · 128 × 132 */}
      <Phase l={l} start={230} end={362} bg={ULTRA}>
        <Kicker>ONE SM = 128 CUDA CORES</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 94, lineHeight: 1.16, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 236, 260))}>一个 SM，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 246, 270))}>128 个 CUDA 核心。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 470, display: "grid", gridTemplateColumns: "repeat(16, 30px)", gap: 5 }}>
          {Array.from({ length: 128 }, (_, i) => {
            const c = i % 16;
            const r = Math.floor(i / 16);
            const p = easeOutCubic(range(l, 258 + (c + r) * 0.35, 270 + (c + r) * 0.35));
            const hot = (c + r * 3 + Math.floor(l / 6)) % 17 === 0;
            return (
              <div
                key={i}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 4,
                  background: hot ? MINT : INK,
                  opacity: p > 0 ? 1 : 0,
                  transform: `scale(${p})`,
                }}
              />
            );
          })}
        </div>

        <div style={{ position: "absolute", left: 64, top: 760, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 132, lineHeight: 1.05, color: WHITE, opacity: easeOutExpo(range(l, 286, 306)) }}>
          132 × 128
        </div>
        <div style={{ position: "absolute", left: 64, top: 902, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 174, lineHeight: 1, color: MINT, opacity: easeOutExpo(range(l, 294, 318)) }}>
          = 16,896
        </div>
        <div style={{ position: "absolute", left: 70, top: 1090, fontFamily: FONT_CODE, fontSize: 20, letterSpacing: 2.8, color: "rgba(255,255,255,0.68)", opacity: easeOutCubic(range(l, 306, 330)) }}>
          H100 SXM 的 CUDA 核心总数
        </div>
      </Phase>

      {/* 350–450 · three cores */}
      <Phase l={l} start={350} end={450} bg={ULTRA}>
        <Kicker>THREE KINDS OF CORES</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 100, lineHeight: 1.16, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 354, 376))}>同一个 SM，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 364, 386))}>三套算术。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 480, width: 952, display: "flex", flexDirection: "column", gap: 16 }}>
          {[
            ["CUDA CORE", "FP32 / INT32 · 标量", "一次一个乘加"],
            ["TENSOR CORE", "矩阵 · 一次算一小块", "AI 的发动机"],
            ["RT CORE", "射线 · 三角形求交", "图形与仿真"],
          ].map((row, i) => (
            <div
              key={row[0]}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 22,
                padding: "22px 26px",
                border: "1px solid rgba(255,255,255,0.38)",
                borderRadius: 28,
                background: "rgba(19,19,19,0.22)",
                opacity: easeOutCubic(range(l, 376 + i * 10, 390 + i * 10)),
                transform: `translateY(${(1 - easeOutCubic(range(l, 376 + i * 10, 390 + i * 10))) * 26}px)`,
              }}
            >
              <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 52, letterSpacing: 1, color: i === 1 ? MINT : WHITE, width: 410 }}>{row[0]}</span>
              <span style={{ fontFamily: FONT_CODE, fontSize: 20, letterSpacing: 1.6, color: WHITE, flex: 1 }}>{row[1]}</span>
              <span style={{ fontFamily: FONT_BODY, fontSize: 24, color: "rgba(255,255,255,0.72)", width: 180, textAlign: "right" }}>{row[2]}</span>
            </div>
          ))}
        </div>

        <div style={{ position: "absolute", left: 64, bottom: 96, fontFamily: FONT_BODY, fontSize: 28, color: "rgba(255,255,255,0.7)", opacity: easeOutCubic(range(l, 412, 432)) }}>
          GPU 的快，不是每一种运算都靠同一种电路。
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* CHAPTER 2 · THE MAIN BATTLEFIELD (MATRIX MULTIPLY + TENSOR CORES)   */
/* ------------------------------------------------------------------ */

const MA = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, k) => ((i * 3 + k * 5 + 2) % 4) + 1));
const MB = Array.from({ length: 5 }, (_, k) => Array.from({ length: 5 }, (_, j) => ((k * 5 + j * 3 + 1) % 4) + 1));
const MC = MA.map((row) => MB[0].map((_, j) => row.reduce((s, v, k) => s + v * MB[k][j], 0)));

const MatrixBox: React.FC<{
  values: number[][];
  left: number;
  top: number;
  rowHot?: number;
  colHot?: number;
  cellHot?: [number, number];
  delay?: number;
  l: number;
}> = ({ values, left, top, rowHot, colHot, cellHot, delay = 0, l }) => {
  const size = 52;
  const gap = 4;
  return (
    <div style={{ position: "absolute", left, top, display: "grid", gridTemplateColumns: `repeat(${values.length}, ${size}px)`, gap }}>
      {values.flatMap((row, i) =>
        row.map((v, j) => {
          const hot = (rowHot === i) || (colHot === j) || (cellHot ? cellHot[0] === i && cellHot[1] === j : false);
          const p = easeOutCubic(range(l, delay + (i + j) * 1.4, delay + 14 + (i + j) * 1.4));
          return (
            <div
              key={`${i}-${j}`}
              style={{
                width: size,
                height: size,
                borderRadius: 7,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: FONT_CODE,
                fontSize: 21,
                color: hot ? WHITE : INK,
                background: hot ? ULTRA : "rgba(19,19,19,0.09)",
                border: "1px solid rgba(19,19,19,0.26)",
                boxSizing: "border-box",
                opacity: p,
                transform: `scale(${0.82 + p * 0.18})`,
              }}
            >
              {v}
            </div>
          );
        }),
      )}
    </div>
  );
};

const TensorCore: React.FC<{ l: number }> = ({ l }) => {
  const rowHot = Math.floor(Math.max(0, l - 115) / 24) % 5;
  const colHot = (rowHot + 2) % 5;
  const val = MC[rowHot][colHot];
  return (
    <AbsoluteFill style={{ backgroundColor: MINT }}>
      <GridBackdrop color={INK} opacity={0.11} cell={72} shift={(l * 0.14) % 72} />

      {/* 0–102 · title */}
      <Phase l={l} start={0} end={102} bg={MINT}>
        <Kicker color={INK}>02 / THE MAIN BATTLEFIELD</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 110, lineHeight: 1.16, color: INK }}>
          <MaskLine p={easeOutExpo(range(l, 4, 26))}>AI 的主战场，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 14, 38))}>是矩阵乘法。</MaskLine>
        </div>
        <div style={{ position: "absolute", left: 64, top: 520, fontFamily: FONT_BODY, fontSize: 40, lineHeight: 1.5, color: INK, opacity: easeOutCubic(range(l, 30, 46)) }}>
          线性层、注意力、梯度更新……
          <br />
          大模型里成吨的浮点运算，最后都变成 GEMM。
        </div>
        <div style={{ position: "absolute", left: 64, top: 760, display: "flex", gap: 14, fontFamily: FONT_CODE, fontSize: 22, letterSpacing: 2.5, color: INK, opacity: easeOutCubic(range(l, 40, 56)) }}>
          {["M · M", "M · V", "Q · Kᵀ", "∇W"].map((x) => (
            <span key={x} style={{ border: "1.5px solid rgba(19,19,19,0.56)", borderRadius: 30, padding: "10px 18px" }}>{x}</span>
          ))}
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 96, fontFamily: FONT_CODE, fontSize: 18, letterSpacing: 2.8, color: "rgba(19,19,19,0.6)" }}>
          GENERAL MATRIX MULTIPLY
        </div>
      </Phase>

      {/* 90–252 · one element of C = a row · a column */}
      <Phase l={l} start={90} end={252} bg={MINT}>
        <Kicker color={INK}>GEMM · C = A × B</Kicker>
        <div style={{ position: "absolute", left: 64, top: 168, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 68, lineHeight: 1.16, color: INK }}>
          <MaskLine p={easeOutExpo(range(l, 94, 116))}>一个 C 元素，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 104, 126))}>是一行 × 一列的点积。</MaskLine>
        </div>

        <MatrixBox values={MA} left={64} top={494} rowHot={rowHot} delay={98} l={l} />
        <div style={{ position: "absolute", left: 354, top: 585, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 74, color: INK }}>×</div>
        <MatrixBox values={MB} left={404} top={494} colHot={colHot} delay={110} l={l} />
        <div style={{ position: "absolute", left: 694, top: 585, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 74, color: INK }}>=</div>
        <MatrixBox values={MC} left={744} top={494} cellHot={[rowHot, colHot]} delay={122} l={l} />

        <div style={{ position: "absolute", left: 64, top: 920, display: "flex", alignItems: "center", gap: 16, fontFamily: FONT_CODE, fontSize: 24, letterSpacing: 2.2, color: INK, opacity: easeOutCubic(range(l, 124, 142)) }}>
          <span>C[ {rowHot + 1}, {colHot + 1} ]</span>
          <span style={{ color: ULTRA }}>=</span>
          <span>Σ A[ {rowHot + 1}, k ] · B[ k, {colHot + 1} ]</span>
          <span style={{ color: ULTRA }}>=</span>
          <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 52, letterSpacing: 0, color: ULTRA }}>{val}</span>
        </div>

        <div style={{ position: "absolute", left: 64, top: 1050, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 90, lineHeight: 1.1, color: INK, opacity: easeOutExpo(range(l, 142, 164)) }}>
          32 × 32 × 32 = 32,768
        </div>
        <div style={{ position: "absolute", left: 64, top: 1165, fontFamily: FONT_BODY, fontSize: 31, color: "rgba(19,19,19,0.72)", opacity: easeOutCubic(range(l, 154, 172)) }}>
          一个 32×32 的矩阵块，要 32,768 次乘加。
          <br />
          而且——每一个乘加，互相不依赖。
        </div>
      </Phase>

      {/* 240–362 · Tensor Core */}
      <Phase l={l} start={240} end={362} bg={MINT}>
        <Kicker color={INK}>TENSOR CORE</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 96, lineHeight: 1.15, color: INK }}>
          <MaskLine p={easeOutExpo(range(l, 244, 268))}>把一小块矩阵，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 254, 278))}>一次乘完。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 482, display: "flex", alignItems: "baseline", gap: 20 }}>
          <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 260, lineHeight: 0.9, letterSpacing: -4, color: INK, opacity: easeOutExpo(range(l, 270, 292)) }}>528</span>
          <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 58, lineHeight: 1.1, color: ULTRA }}>
            Tensor Core
            <br />
            <span style={{ fontFamily: FONT_CODE, fontSize: 21, letterSpacing: 2.2, color: INK }}>H100 SXM</span>
          </span>
        </div>

        <div style={{ position: "absolute", left: 64, top: 770, fontFamily: FONT_CODE, fontSize: 32, letterSpacing: 1.6, color: INK, lineHeight: 1.45, opacity: easeOutCubic(range(l, 292, 310)) }}>
          4 Tensor Core / SM × 132 SM = 528
        </div>

        <div style={{ position: "absolute", left: 64, top: 900, padding: "30px 32px", width: 952, boxSizing: "border-box", border: "2px solid rgba(19,19,19,0.55)", borderRadius: 28, background: "rgba(19,19,19,0.06)", opacity: easeOutCubic(range(l, 300, 320)) }}>
          <div style={{ display: "flex", gap: 40, alignItems: "baseline" }}>
            <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 58, color: INK }}>CUDA</span>
            <span style={{ fontFamily: FONT_BODY, fontSize: 30, color: INK }}>一次算一个标量</span>
            <span style={{ marginLeft: "auto", fontFamily: FONT_CODE, fontSize: 20, letterSpacing: 2, color: ULTRA }}>SCALAR</span>
          </div>
          <div style={{ height: 1, background: "rgba(19,19,19,0.32)", margin: "20px 0" }} />
          <div style={{ display: "flex", gap: 40, alignItems: "baseline" }}>
            <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 58, color: INK }}>TENSOR</span>
            <span style={{ fontFamily: FONT_BODY, fontSize: 30, color: INK }}>一次算一小块矩阵</span>
            <span style={{ marginLeft: "auto", fontFamily: FONT_CODE, fontSize: 20, letterSpacing: 2, color: ULTRA }}>MATRIX</span>
          </div>
        </div>

        <div style={{ position: "absolute", left: 64, top: 1220, fontFamily: FONT_BODY, fontSize: 36, lineHeight: 1.3, color: INK, opacity: easeOutCubic(range(l, 316, 334)) }}>
          省掉逐条指令的开销——
          <span style={{ color: ULTRA }}> 更像一台为乘加而生的机器。</span>
        </div>
      </Phase>

      {/* 350–450 · precision */}
      <Phase l={l} start={350} end={450} bg={MINT}>
        <Kicker color={INK}>PRECISION = THROUGHPUT</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 96, lineHeight: 1.16, color: INK }}>
          <MaskLine p={easeOutExpo(range(l, 354, 376))}>同样的硅，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 364, 386))}>算得「省」才快。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 500, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", width: 952 }}>
          {[
            ["FP32", "32 bits"],
            ["TF32", "19 bits"],
            ["FP16 / BF16", "16 bits"],
            ["FP8", "8 bits"],
          ].map(([name, bits], i) => {
            const p = easeOutCubic(range(l, 382 + i * 8, 398 + i * 8));
            const strong = i === 3;
            return (
              <div key={name} style={{ display: "flex", alignItems: "center", gap: 14, opacity: p, transform: `translateY(${(1 - p) * 22}px)` }}>
                <div style={{ padding: "20px 24px", borderRadius: 36, background: strong ? ULTRA : INK, color: strong ? WHITE : WHITE, textAlign: "center" }}>
                  <div style={{ fontFamily: FONT_CODE, fontSize: 31, letterSpacing: 1 }}>{name}</div>
                  <div style={{ fontFamily: FONT_CODE, fontSize: 18, opacity: 0.72, marginTop: 6 }}>{bits}</div>
                </div>
                {i < 3 ? <span style={{ fontFamily: FONT_DISPLAY, fontSize: 48, color: INK }}>→</span> : null}
              </div>
            );
          })}
        </div>

        <div style={{ position: "absolute", left: 64, top: 765, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 170, lineHeight: 1, color: ULTRA, opacity: easeOutExpo(range(l, 410, 430)) }}>
          ×2
        </div>
        <div style={{ position: 'absolute', left: 355, top: 780, width: 600, fontFamily: FONT_BODY, fontSize: 38, lineHeight: 1.3, color: INK, opacity: easeOutCubic(range(l, 414, 432)) }}>
          H100 的 FP8 Tensor Core
          <br />
          峰值吞吐 ≈ FP16 的 2 倍。
        </div>
        <div style={{ position: "absolute", left: 64, top: 1030, fontFamily: FONT_BODY, fontSize: 32, lineHeight: 1.6, color: "rgba(19,19,19,0.72)", opacity: easeOutCubic(range(l, 420, 438)) }}>
          更容易：混合精度训练 → 低精度推理
          <br />
          代价：动态范围、舍入误差、数值稳定性
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 96, fontFamily: FONT_CODE, fontSize: 18, letterSpacing: 2.8, color: "rgba(19,19,19,0.62)", opacity: easeOutCubic(range(l, 428, 444)) }}>
          LESS PRECISION · MORE ARITHMETIC PER SECOND
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* CHAPTER 3 · MEMORY WALL / DATA MOVEMENT                             */
/* ------------------------------------------------------------------ */

const Memory: React.FC<{ l: number }> = ({ l }) => {
  const tier = (start: number) => easeOutCubic(range(l, start, start + 16));
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <GridBackdrop color={WHITE} opacity={0.055} cell={72} shift={(l * 0.1) % 72} />

      {/* 0–102 · title */}
      <Phase l={l} start={0} end={102} bg={BG}>
        <Kicker>03 / MEMORY &amp; BANDWIDTH</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 104, lineHeight: 1.15, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 4, 28))}>别只数 FLOPs。</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 15, 40))}>先看数据走多远。</MaskLine>
        </div>
        <div style={{ position: "absolute", left: 64, top: 560, fontFamily: FONT_CODE, fontSize: 22, letterSpacing: 3, color: MINT, opacity: easeOutCubic(range(l, 32, 48)) }}>
          THE MEMORY WALL · 算力与内存之间的墙
        </div>
        <div style={{ position: "absolute", left: 64, top: 660, fontFamily: FONT_BODY, fontSize: 46, lineHeight: 1.36, color: "rgba(255,255,255,0.86)", opacity: easeOutCubic(range(l, 40, 58)) }}>
          每秒几千万亿次的算力，
          <br />
          可能只是在等<span style={{ color: MINT }}> 一个 2 字节的数据。</span>
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 96, fontFamily: FONT_CODE, fontSize: 18, letterSpacing: 2.8, color: "rgba(255,255,255,0.48)" }}>
          COMPUTE IS FAST · MOVING DATA IS NOT
        </div>
      </Phase>

      {/* 90–270 · hierarchy */}
      <Phase l={l} start={90} end={270} bg={BG}>
        <Kicker>THE MEMORY HIERARCHY</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 88, lineHeight: 1.14, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 94, 116))}>离核心越近，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 104, 126))}>越快、也越小。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 436, width: 952, display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            { name: "REGISTERS", text: "每线程 · 几十个寄存器", note: "最快", left: 300, width: 652, fill: false, delay: 128 },
            { name: "SHARED MEMORY", text: "每 SM · 最多约 228 KB", note: "共享", left: 220, width: 732, fill: false, delay: 146 },
            { name: "L2 CACHE", text: "全 GPU 共享 · 50 MB", note: "H100", left: 142, width: 810, fill: false, delay: 164 },
            { name: "HBM3", text: "80 GB · 3.35 TB/s", note: "5 STACKS", left: 64, width: 952, fill: true, delay: 182 },
          ].map((row) => (
            <div
              key={row.name}
              style={{
                marginLeft: row.left,
                width: row.width,
                padding: "16px 24px",
                borderRadius: 26,
                border: `1.5px solid ${row.fill ? MINT : "rgba(255,255,255,0.42)"}`,
                background: row.fill ? ULTRA : "rgba(255,255,255,0.02)",
                display: "flex",
                alignItems: "baseline",
                gap: 16,
                opacity: tier(row.delay),
                transform: `translateX(${(1 - tier(row.delay)) * 30}px)`,
                boxSizing: "border-box",
              }}
            >
              <span style={{ fontFamily: FONT_CODE, fontSize: 23, letterSpacing: 2, color: row.fill ? WHITE : MINT, width: 240 }}>{row.name}</span>
              <span style={{ fontFamily: FONT_BODY, fontSize: 25, color: row.fill ? WHITE : "rgba(255,255,255,0.8)" }}>{row.text}</span>
              <span style={{ marginLeft: "auto", fontFamily: FONT_BODY, fontSize: 22, color: row.fill ? MINT : "rgba(255,255,255,0.45)" }}>{row.note}</span>
            </div>
          ))}
        </div>

        <div style={{ position: "absolute", left: 64, top: 1000, fontFamily: FONT_BODY, fontSize: 31, lineHeight: 1.45, color: "rgba(255,255,255,0.72)", opacity: tier(200) }}>
          一次 HBM 访问，要等几百个时钟周期。
          <br />
          而一次寄存器读，几乎是零等待。
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 96, fontFamily: FONT_CODE, fontSize: 18, letterSpacing: 2.6, color: "rgba(255,255,255,0.42)", opacity: tier(208) }}>
          H100 SXM: 50 MB L2 · 80 GB HBM3 · 3.35 TB/s
        </div>
      </Phase>

      {/* 258–380 · arithmetic intensity */}
      <Phase l={l} start={258} end={380} bg={BG}>
        <Kicker>ARITHMETIC INTENSITY</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 90, lineHeight: 1.15, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 262, 284))}>每搬 1 个字节，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 272, 296))}>能做几次计算？</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 475, fontFamily: FONT_CODE, fontSize: 48, letterSpacing: 1.5, color: MINT, opacity: easeOutCubic(range(l, 290, 306)) }}>
          AI = OPS / BYTE
        </div>

        <div style={{ position: "absolute", left: 64, top: 590, width: 454, height: 340, border: "1.5px solid rgba(255,255,255,0.38)", borderRadius: 28, padding: 30, boxSizing: "border-box", opacity: tier(296) }}>
          <div style={{ fontFamily: FONT_CODE, fontSize: 22, letterSpacing: 2, color: "rgba(255,255,255,0.55)" }}>1 BYTE → 1 FLOP</div>
          <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 86, lineHeight: 1.2, color: WHITE, marginTop: 20 }}>饿着</div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 29, color: "rgba(255,255,255,0.7)", marginTop: 20 }}>算力在等数据。<br />MEMORY-BOUND</div>
        </div>

        <div style={{ position: "absolute", left: 562, top: 590, width: 454, height: 340, border: `1.5px solid ${MINT}`, borderRadius: 28, padding: 30, boxSizing: "border-box", background: "rgba(60,255,208,0.05)", opacity: tier(312) }}>
          <div style={{ fontFamily: FONT_CODE, fontSize: 22, letterSpacing: 2, color: MINT }}>1 BYTE → 100 FLOPs</div>
          <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 86, lineHeight: 1.2, color: MINT, marginTop: 20 }}>吃饱</div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 29, color: "rgba(255,255,255,0.7)", marginTop: 20 }}>计算单元终于满载。<br />COMPUTE-BOUND</div>
        </div>

        <div style={{ position: "absolute", left: 64, top: 980, fontFamily: FONT_BODY, fontSize: 34, lineHeight: 1.4, color: WHITE, opacity: tier(330) }}>
          峰值性能 ≤ min( 算力峰值，带宽 × 算术强度 )
        </div>
        <div style={{ position: "absolute", left: 64, top: 1060, fontFamily: FONT_BODY, fontSize: 30, lineHeight: 1.5, color: "rgba(255,255,255,0.65)", opacity: tier(342) }}>
          这套模型叫 Roofline。
          <br />
          它说明：<span style={{ color: MINT }}>优化 GPU，有一半是在优化数据搬运。</span>
        </div>
      </Phase>

      {/* 368–450 · HBM */}
      <Phase l={l} start={368} end={450} bg={BG}>
        <Kicker>HBM · HIGH BANDWIDTH MEMORY</Kicker>
        <div style={{ position: "absolute", left: 30, top: 150, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 340, lineHeight: 0.92, letterSpacing: -10, color: MINT }}>
          HBM
        </div>
        <div style={{ position: "absolute", left: 64, top: 446, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 76, lineHeight: 1.24, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 372, 394))}>把仓库，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 382, 404))}>搬到产线旁边。</MaskLine>
        </div>
        <div style={{ position: "absolute", left: 64, top: 690, fontFamily: FONT_BODY, fontSize: 36, lineHeight: 1.45, color: "rgba(255,255,255,0.78)", opacity: easeOutCubic(range(l, 394, 412)) }}>
          HBM = High Bandwidth Memory
          <br />
          多层 DRAM 垂直堆叠，用更短的走线 +
          <br />
          更宽的接口，换取惊人的带宽。
        </div>
        <div style={{ position: "absolute", left: 64, top: 930, display: "flex", alignItems: "baseline", gap: 20 }}>
          <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 200, lineHeight: 1, letterSpacing: -4, color: WHITE, opacity: easeOutExpo(range(l, 406, 426)) }}>3.35</span>
          <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 54, color: MINT }}>TB/s</span>
        </div>
        <div style={{ position: "absolute", left: 64, top: 1136, fontFamily: FONT_CODE, fontSize: 24, letterSpacing: 2.2, color: MINT, opacity: easeOutCubic(range(l, 410, 428)) }}>
          H100 SXM · 80 GB HBM3 · 5 STACKS
        </div>
        <div style={{ position: "absolute", left: 64, top: 1230, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 70, lineHeight: 1.2, color: WHITE, opacity: easeOutExpo(range(l, 420, 440)) }}>
          带宽，就是新的算力。
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* CHAPTER 4 · SCALE-OUT — FROM ONE GPU TO A FACTORY                   */
/* ------------------------------------------------------------------ */

const Scale: React.FC<{ l: number }> = ({ l }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: ULTRA }}>
      <GridBackdrop color={WHITE} opacity={0.085} cell={68} shift={(l * 0.13) % 68} />

      {/* 0–112 · one card is not enough */}
      <Phase l={l} start={0} end={112} bg={ULTRA}>
        <Kicker>04 / SCALE OUT</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 104, lineHeight: 1.15, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 4, 26))}>一张卡，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 14, 38))}>装不下整个模型。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 500, fontFamily: FONT_CODE, fontSize: 22, letterSpacing: 2.8, color: MINT, opacity: easeOutCubic(range(l, 28, 44)) }}>
          GPT-3 175B · 仅 FP16 权重
        </div>
        <div style={{ position: "absolute", left: 64, top: 548, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 208, lineHeight: 1, letterSpacing: -4, color: WHITE, opacity: easeOutExpo(range(l, 32, 54)) }}>
          350 GB
        </div>
        <div style={{ position: "absolute", left: 64, top: 770, fontFamily: FONT_BODY, fontSize: 38, lineHeight: 1.5, color: "rgba(255,255,255,0.82)", opacity: easeOutCubic(range(l, 44, 60)) }}>
          1750 亿个参数 × 2 字节 = 3500 亿字节
          <br />
          <span style={{ color: MINT }}>而一张 H100 SXM：80 GB。</span>
        </div>
        <div style={{ position: "absolute", left: 64, top: 970, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 96, lineHeight: 1.2, color: WHITE, opacity: easeOutExpo(range(l, 60, 82)) }}>
          80 GB <span style={{ color: MINT }}>≠</span> 350 GB
        </div>
        <div style={{ position: "absolute", left: 64, top: 1120, fontFamily: FONT_BODY, fontSize: 32, lineHeight: 1.45, color: "rgba(255,255,255,0.65)", opacity: easeOutCubic(range(l, 72, 90)) }}>
          这还只是权重，
          <br />
          没有算梯度、优化器状态、激活值。
        </div>
      </Phase>

      {/* 100–230 · NVLink */}
      <Phase l={l} start={100} end={230} bg={ULTRA}>
        <Kicker>NVLINK · SCALE-UP</Kicker>
        <div style={{ position: "absolute", left: 64, top: 170, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 86, lineHeight: 1.15, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 104, 128))}>先用高速线，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 114, 140))}>把 8 张卡连成一台。</MaskLine>
        </div>

        {/* 8-GPU node: 2 rows × 4 */}
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }} viewBox={`0 0 ${W} ${H}`}>
          {Array.from({ length: 8 }, (_, i) => {
            const x = i % 4;
            const y = Math.floor(i / 4);
            const cx = 196 + x * 220;
            const cy = 520 + y * 236;
            return (
              <g key={i} opacity={easeOutCubic(range(l, 126 + i * 3, 140 + i * 3))}>
                <rect x={cx} y={cy} width={170} height={172} rx={24} fill={WHITE} />
                <rect x={cx + 14} y={cy + 14} width={142} height={84} rx={12} fill={ULTRA} />
                <text x={cx + 85} y={cy + 68} textAnchor="middle" fontFamily={FONT_CODE} fontSize={22} fill={WHITE}>GPU</text>
                <text x={cx + 85} y={cy + 134} textAnchor="middle" fontFamily={FONT_CODE} fontSize={18} fill={ULTRA}>H100</text>
              </g>
            );
          })}
          {/* neighbour links: horizontally across each row, vertically between the two rows */}
          {Array.from({ length: 2 }, (_, r) =>
            Array.from({ length: 3 }, (_, c) => (
              <line
                key={`h-${r}-${c}`}
                x1={196 + c * 220 + 170}
                y1={520 + r * 236 + 86}
                x2={196 + c * 220 + 220}
                y2={520 + r * 236 + 86}
                stroke={MINT}
                strokeWidth={4}
                strokeDasharray="10 8"
                opacity={easeOutCubic(range(l, 142 + (r * 3 + c) * 3, 156 + (r * 3 + c) * 3))}
              />
            )),
          )}
          {Array.from({ length: 4 }, (_, c) => (
            <line
              key={`v-${c}`}
              x1={196 + c * 220 + 85}
              y1={520 + 172}
              x2={196 + c * 220 + 85}
              y2={756}
              stroke={MINT}
              strokeWidth={4}
              strokeDasharray="10 8"
              opacity={easeOutCubic(range(l, 154 + c * 3, 168 + c * 3))}
            />
          ))}
        </svg>

        <div style={{ position: "absolute", left: 64, top: 1050, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 86, lineHeight: 1.15, color: MINT, opacity: easeOutExpo(range(l, 148, 170)) }}>
          900 GB/s
        </div>
        <div style={{ position: "absolute", left: 64, top: 1152, fontFamily: FONT_BODY, fontSize: 34, lineHeight: 1.45, color: WHITE, opacity: easeOutCubic(range(l, 158, 176)) }}>
          每张 H100 的 NVLink 总带宽；
          <br />
          约是 PCIe 5.0 的 7 倍。
        </div>
        <div style={{ position: "absolute", left: 64, top: 1310, fontFamily: FONT_CODE, fontSize: 20, letterSpacing: 2.5, color: "rgba(255,255,255,0.55)", opacity: easeOutCubic(range(l, 170, 188)) }}>
          8-GPU NODE · NVLINK SWITCH
        </div>
      </Phase>

      {/* 218–350 · parallelism */}
      <Phase l={l} start={218} end={350} bg={ULTRA}>
        <Kicker>SCALE-OUT · PARALLELISM</Kicker>
        <div style={{ position: "absolute", left: 64, top: 170, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 86, lineHeight: 1.15, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 222, 244))}>再把上万张，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 232, 256))}>连成一座工厂。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 440, width: 952, display: "flex", flexDirection: "column", gap: 12 }}>
          {[
            ["DATA", "数据并行", "每张卡吃不同的数据"],
            ["TENSOR", "张量并行", "同一个矩阵，切成几块"],
            ["PIPELINE", "流水线并行", "按层切开，像流水线"],
            ["EXPERT", "专家并行", "MoE：不同专家住不同的卡"],
          ].map(([tag, zh, note], i) => {
            const p = easeOutCubic(range(l, 254 + i * 11, 270 + i * 11));
            return (
              <div
                key={tag}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 20,
                  borderBottom: "1px solid rgba(255,255,255,0.3)",
                  padding: "15px 2px 17px",
                  opacity: p,
                  transform: `translateX(${(1 - p) * 24}px)`,
                }}
              >
                <span style={{ fontFamily: FONT_CODE, fontSize: 22, letterSpacing: 2.5, color: MINT, width: 150 }}>{tag}</span>
                <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 55, color: WHITE, width: 310 }}>{zh}</span>
                <span style={{ fontFamily: FONT_BODY, fontSize: 28, color: "rgba(255,255,255,0.72)" }}>{note}</span>
              </div>
            );
          })}
        </div>

        <div style={{ position: "absolute", left: 64, top: 1150, fontFamily: FONT_BODY, fontSize: 36, lineHeight: 1.4, color: WHITE, opacity: easeOutCubic(range(l, 310, 330)) }}>
          每一步，还要做一次 <span style={{ color: MINT }}>AllReduce</span>：
          <br />
          把所有卡的梯度加起来。
        </div>
        <div style={{ position: "absolute", left: 64, top: 1280, fontFamily: FONT_CODE, fontSize: 21, letterSpacing: 2.6, color: "rgba(255,255,255,0.55)", opacity: easeOutCubic(range(l, 324, 340)) }}>
          INFINIBAND · ETHERNET · COLLECTIVE COMMUNICATION
        </div>
      </Phase>

      {/* 338–450 · cost of scale */}
      <Phase l={l} start={338} end={450} bg={ULTRA}>
        <Kicker>THE COST OF SCALE</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 108, lineHeight: 1.16, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 342, 364))}>N 张 GPU，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 352, 376))}>不等于 N 倍速度。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 520, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 182, lineHeight: 1, color: MINT, opacity: easeOutExpo(range(l, 376, 398)) }}>
          MFU
        </div>
        <div style={{ position: "absolute", left: 64, top: 710, fontFamily: FONT_CODE, fontSize: 21, letterSpacing: 2.6, color: "rgba(255,255,255,0.62)", opacity: easeOutCubic(range(l, 386, 402)) }}>
          MODEL FLOPs UTILIZATION
        </div>
        <div style={{ position: "absolute", left: 64, top: 770, fontFamily: FONT_BODY, fontSize: 40, lineHeight: 1.45, color: WHITE, opacity: easeOutCubic(range(l, 396, 414)) }}>
          芯片峰值 ≠ 你会用到的算力。
          <br />
          <span style={{ color: MINT }}>实际吞吐 / 峰值吞吐</span>，才是真指标。
        </div>

        <div style={{ position: "absolute", left: 64, top: 980, width: 952, display: "flex", flexDirection: "column", gap: 14 }}>
          {[
            ["SYNC", "同步：等最慢的那张卡"],
            ["NETWORK", "通信：网络也可能是瓶颈"],
            ["BUBBLE", "气泡：流水线里的空转"],
            ["BALANCE", "负载：不是每张卡一样忙"],
          ].map(([a, b], i) => (
            <div key={a} style={{ display: "flex", gap: 22, alignItems: "baseline", opacity: easeOutCubic(range(l, 412 + i * 5, 426 + i * 5)) }}>
              <span style={{ fontFamily: FONT_CODE, fontSize: 22, letterSpacing: 2.3, color: MINT, width: 150 }}>{a}</span>
              <span style={{ fontFamily: FONT_BODY, fontSize: 31, color: WHITE }}>{b}</span>
            </div>
          ))}
        </div>

        <div style={{ position: "absolute", left: 64, bottom: 96, fontFamily: FONT_BODY, fontSize: 32, color: "rgba(255,255,255,0.7)", opacity: easeOutCubic(range(l, 438, 450)) }}>
          所以，超级计算机 = GPU + 网络 + 软件。
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* CHAPTER 5 · THE WALLS & WHAT COMES NEXT                             */
/* ------------------------------------------------------------------ */

const Walls: React.FC<{ l: number }> = ({ l }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <GridBackdrop color={MINT} opacity={0.07} cell={72} shift={(l * 0.11) % 72} />

      {/* 0–98 · three walls */}
      <Phase l={l} start={0} end={98} bg={BG}>
        <Kicker>05 / THE WALLS</Kicker>
        <div style={{ position: "absolute", left: 64, top: 180, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 118, lineHeight: 1.14, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 4, 28))}>算力的尽头，</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 15, 40))}>是三堵墙。</MaskLine>
        </div>
        <div style={{ position: "absolute", left: 64, top: 600, fontFamily: FONT_CODE, fontSize: 24, letterSpacing: 3.2, color: MINT, opacity: easeOutCubic(range(l, 34, 50)) }}>
          POWER · BANDWIDTH · MANUFACTURING
        </div>
        <div style={{ position: "absolute", left: 64, top: 690, fontFamily: FONT_BODY, fontSize: 42, lineHeight: 1.45, color: "rgba(255,255,255,0.78)", opacity: easeOutCubic(range(l, 42, 60)) }}>
          每一代 GPU 都在往前冲，
          <br />
          也每一次都撞得更近。
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 96, fontFamily: FONT_CODE, fontSize: 18, letterSpacing: 2.8, color: "rgba(255,255,255,0.42)" }}>
          THE WALLS ARE GETTING CLOSER
        </div>
      </Phase>

      {/* 88–250 · the three walls in detail */}
      <Phase l={l} start={88} end={250} bg={BG}>
        <Kicker>每堵墙，都在变高</Kicker>
        <div style={{ position: "absolute", left: 64, top: 170, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 86, lineHeight: 1.14, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 92, 114))}>不是「更快」就能赢。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 390, width: 952, display: "flex", flexDirection: "column", gap: 18 }}>
          {[
            { tag: "POWER", big: "700 W", note: "H100 SXM / 张 · 10 万张 ≈ 70 MW（仅 GPU）", c: MINT, delay: 108 },
            { tag: "BANDWIDTH", big: "3.35 TB/s", note: "HBM3 很快，但算力的增速更快", c: WHITE, delay: 128 },
            { tag: "MANUFACTURING", big: "814 mm²", note: "800 亿晶体管 · 已贴近光刻极限", c: MINT, delay: 148 },
          ].map((row) => (
            <div key={row.tag} style={{ padding: "20px 28px 24px", border: `1.5px solid rgba(255,255,255,0.34)`, borderRadius: 26, opacity: easeOutCubic(range(l, row.delay, row.delay + 16)), transform: `translateY(${(1 - easeOutCubic(range(l, row.delay, row.delay + 16))) * 24}px)` }}>
              <div style={{ fontFamily: FONT_CODE, fontSize: 19, letterSpacing: 2.6, color: row.c }}>{row.tag}</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginTop: 4 }}>
                <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 94, lineHeight: 1.05, color: row.c, letterSpacing: -2 }}>{row.big}</span>
                <span style={{ fontFamily: FONT_BODY, fontSize: 25, lineHeight: 1.35, color: "rgba(255,255,255,0.68)", maxWidth: 440 }}>{row.note}</span>
              </div>
            </div>
          ))}
        </div>

        <div style={{ position: "absolute", left: 64, bottom: 96, fontFamily: FONT_BODY, fontSize: 31, color: "rgba(255,255,255,0.65)", opacity: easeOutCubic(range(l, 210, 230)) }}>
          更热 · 更贵 · 更难的制造 —— 它们彼此纠缠。
        </div>
      </Phase>

      {/* 238–360 · what is being tried */}
      <Phase l={l} start={238} end={360} bg={BG}>
        <Kicker>BREAKING THE WALLS</Kicker>
        <div style={{ position: "absolute", left: 64, top: 170, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 96, lineHeight: 1.15, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 242, 266))}>正在拆墙的</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 252, 276))}>四件事。</MaskLine>
        </div>

        <div style={{ position: "absolute", left: 64, top: 470, width: 952, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {[
            ["CHIPLET", "把大芯片拆小，再拼回去", ULTRA, WHITE],
            ["HBM4", "堆得更高，也堆得更宽", MINT, INK],
            ["SILICON PHOTONICS", "用光，把数据送进芯片", WHITE, INK],
            ["FP4 / FP8", "更低精度，更高吞吐", ULTRA, WHITE],
          ].map(([big, note, bgc, fg], i) => {
            const p = easeOutCubic(range(l, 278 + i * 9, 294 + i * 9));
            return (
              <div
                key={big}
                style={{
                  background: bgc,
                  color: fg,
                  borderRadius: 28,
                  padding: "24px 26px",
                  height: 236,
                  boxSizing: "border-box",
                  opacity: p,
                  transform: `translateY(${(1 - p) * 28}px)`,
                }}
              >
                <div style={{ fontFamily: FONT_CODE, fontSize: 25, letterSpacing: 1.7, lineHeight: 1.2 }}>{big}</div>
                <div style={{ fontFamily: FONT_BODY, fontSize: 32, lineHeight: 1.4, marginTop: 26 }}>{note}</div>
                <div style={{ fontFamily: FONT_CODE, fontSize: 17, letterSpacing: 2.4, marginTop: 22, opacity: 0.58 }}>0{i + 1}</div>
              </div>
            );
          })}
        </div>

        <div style={{ position: "absolute", left: 64, top: 1130, fontFamily: FONT_BODY, fontSize: 33, lineHeight: 1.5, color: "rgba(255,255,255,0.72)", opacity: easeOutCubic(range(l, 322, 340)) }}>
          先进封装、光互连、3D 堆叠、低精度算术——
          <br />
          <span style={{ color: MINT }}>下一代 GPU，会更像一座系统工程。</span>
        </div>
      </Phase>

      {/* 348–450 · finale */}
      <Phase l={l} start={348} end={450} bg={BG}>
        <Kicker>05 / THE ENGINE</Kicker>
        <div style={{ position: "absolute", left: 36, top: 200, width: 1016, height: 520, overflow: "hidden" }}>
          <div style={{ color: MINT, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 470, lineHeight: 0.83, letterSpacing: -14, whiteSpace: "nowrap", transform: "scaleX(0.93)", transformOrigin: "left bottom" }}>
            GPU
          </div>
        </div>
        <div style={{ position: "absolute", left: 64, top: 730, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 88, lineHeight: 1.24, color: WHITE }}>
          <MaskLine p={easeOutExpo(range(l, 360, 382))}>AI 时代的</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 370, 392))}>算力引擎。</MaskLine>
        </div>
        <div style={{ position: "absolute", left: 64, top: 1000, fontFamily: FONT_BODY, fontSize: 45, lineHeight: 1.45, color: "rgba(255,255,255,0.8)" }}>
          <MaskLine p={easeOutExpo(range(l, 380, 402))}>它不思考。</MaskLine>
          <MaskLine p={easeOutExpo(range(l, 390, 412))}>它只是把数学，变成时间。</MaskLine>
        </div>
        <div style={{ position: "absolute", left: 64, top: 1230, fontFamily: FONT_CODE, fontSize: 23, letterSpacing: 3, color: MINT, opacity: easeOutCubic(range(l, 402, 420)) }}>
          下一道墙，会在哪里？
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 96, fontFamily: FONT_CODE, fontSize: 18, letterSpacing: 2.8, color: "rgba(255,255,255,0.45)", opacity: easeOutCubic(range(l, 406, 422)) }}>
          90 SEC · 180 BEATS · 120 BPM
        </div>
        <div style={{ position: "absolute", right: 64, bottom: 84, width: 46, height: 46, borderRadius: 12, background: MINT, opacity: easeOutCubic(range(l, 406, 422)) }} />
      </Phase>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* COMPOSITION                                                         */
/* ------------------------------------------------------------------ */

export const GpuOpus90: React.FC = () => {
  const frame = useCurrentFrame();
  const fontsReady = useLithoFonts();

  if (!fontsReady) {
    return <AbsoluteFill style={{ backgroundColor: BG }} />;
  }

  const chapter = frame < 450 ? 0 : frame < 900 ? 1 : frame < 1350 ? 2 : frame < 1800 ? 3 : frame < 2250 ? 4 : 5;
  const darkText = chapter === 2;

  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: "hidden" }}>
      {chapter === 0 ? <GpuOpus15 withAudio={false} totalSeconds={90} /> : null}
      {chapter === 1 ? <InsideGpu l={frame - 450} /> : null}
      {chapter === 2 ? <TensorCore l={frame - 900} /> : null}
      {chapter === 3 ? <Memory l={frame - 1350} /> : null}
      {chapter === 4 ? <Scale l={frame - 1800} /> : null}
      {chapter === 5 ? <Walls l={frame - 2250} /> : null}

      {chapter >= 1 ? <Hud frame={frame} darkText={darkText} totalSeconds={90} /> : null}
      <Curtain90 frame={frame} />

      <Audio src={staticFile("audio/pulse-120bpm-90.wav")} volume={0.62} />

      {/* the same accent cues as the 15s prologue */}
      <Sequence from={60} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/impact-low.wav")} volume={0.32} />
      </Sequence>
      <Sequence from={195} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/impact-low.wav")} volume={0.32} />
      </Sequence>
      <Sequence from={345} durationInFrames={90} layout="none">
        <Audio src={staticFile("audio/riser.wav")} volume={0.3} />
      </Sequence>
      <Sequence from={345} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/impact-low.wav")} volume={0.36} />
      </Sequence>

      {/* chapter boundary accents */}
      {[450, 900, 1350, 1800, 2250].map((at) => (
        <Sequence key={at} from={at} durationInFrames={45} layout="none">
          <Audio src={staticFile("audio/impact-low.wav")} volume={0.32} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
