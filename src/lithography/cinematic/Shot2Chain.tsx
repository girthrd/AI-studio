import React from "react";
import { AbsoluteFill } from "remotion";
import { SectionTitle, Wafer } from "./primitives";
import { Arrow, C, Camera, CornerShade, FONT_SANS, Stage, TechLabel, progress, tr, useSafeId } from "./theme";

const STEPS = [
  { en: "LAYOUT", zh: "电路设计", detail: "版图定义每一层的形状与位置" },
  { en: "RETICLE", zh: "掩模制造", detail: "把设计数据写进可重复使用的光学母版" },
  { en: "DEPOSITION", zh: "薄膜沉积", detail: "先在晶圆上铺好需要加工的材料" },
  { en: "LITHOGRAPHY", zh: "涂胶 · 曝光 · 显影", detail: "把掩模图形复制成光刻胶的掩蔽图形" },
  { en: "ETCH / IMPLANT", zh: "刻蚀 / 离子注入", detail: "只有开放区域接受后续材料加工" },
  { en: "NEXT LAYER", zh: "检测 · 去胶 · 下一层", detail: "测量、清洗，再把下一层精确套刻上去" },
];

const Station: React.FC<{
  x: number;
  y: number;
  index: number;
  active: number;
  frame: number;
}> = ({ x, y, index, active, frame }) => {
  const id = useSafeId(`station-${index}`);
  const step = STEPS[index];
  const pulse = 0.75 + Math.sin(frame / 12 + index) * 0.2;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={active > 0.5 ? "#435572" : "#253246"} />
          <stop offset="50%" stopColor="#182437" />
          <stop offset="100%" stopColor="#0B111D" />
        </linearGradient>
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#192638" />
          <stop offset="100%" stopColor="#060A11" />
        </linearGradient>
      </defs>
      <ellipse cx={x} cy={y + 86} rx={112 * active + 70} ry={32 * active + 14} fill={C.duv} opacity={0.10 * active * pulse} filter="blur(20px)" />
      <polygon points={`${x - 88},${y} ${x + 56},${y} ${x + 88},${y + 22} ${x - 56},${y + 22}`} fill={`url(#${id}-top)`} stroke="#8DA2C4" strokeOpacity={0.14 + active * 0.26} />
      <polygon points={`${x - 56},${y + 22} ${x + 88},${y + 22} ${x + 88},${y + 96} ${x - 56},${y + 96}`} fill={`url(#${id}-front)`} stroke="#5E7696" strokeOpacity="0.18" />
      <rect x={x - 43} y={y + 43} width={102} height={3} fill={active > 0.5 ? C.duv : "#42536A"} opacity={0.3 + active * 0.5} />
      <text x={x - 34} y={y + 73} fill={active > 0.5 ? C.duvHot : C.muted} fontSize="13" letterSpacing="2.5" fontFamily={FONT_SANS}>
        {String(index + 1).padStart(2, "0")}
      </text>

      {index === 0 ? (
        <g transform={`translate(${x - 52} ${y - 80})`} opacity={0.45 + active * 0.55}>
          <rect width="92" height="74" rx="4" fill="#0A1423" stroke={C.duv} strokeOpacity="0.6" />
          <path d="M 12 54 H 30 V 22 H 52 V 42 H 78 M 18 14 H 42 M 60 12 V 30 H 80" fill="none" stroke={C.duvHot} strokeWidth="2" />
          <circle cx="30" cy="54" r="3" fill={C.gold} /><circle cx="52" cy="22" r="3" fill={C.gold} />
        </g>
      ) : null}
      {index === 1 ? (
        <g opacity={0.45 + active * 0.55}>
          <rect x={x - 58} y={y - 72} width={104} height={64} rx="3" fill="#7993B8" fillOpacity="0.12" stroke="#C0D2ED" strokeOpacity="0.52" />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={x - 45 + i * 18} y={y - 61} width="7" height="42" fill={i % 2 ? C.duvHot : "#05080D"} opacity="0.72" />)}
        </g>
      ) : null}
      {index === 2 ? (
        <g opacity={0.45 + active * 0.55}>
          <ellipse cx={x - 8} cy={y - 12} rx="65" ry="20" fill="#23334B" stroke="#91A9C9" strokeOpacity="0.4" />
          {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={x - 50 + i * 17} y1={y - 95} x2={x - 50 + i * 17} y2={y - 27} stroke={i % 2 ? C.gold : C.duv} strokeWidth="2" strokeDasharray="3 6" />)}
          <rect x={x - 69} y={y - 108} width="124" height="13" rx="6" fill="#253750" />
        </g>
      ) : null}
      {index === 3 ? (
        <g opacity={0.45 + active * 0.55}>
          <path d={`M ${x - 40} ${y - 94} Q ${x - 8} ${y - 122} ${x + 24} ${y - 94} Q ${x - 8} ${y - 68} ${x - 40} ${y - 94}`} fill="#91A7FF" fillOpacity="0.12" stroke={C.duv} />
          <line x1={x - 8} y1={y - 66} x2={x - 8} y2={y - 20} stroke={C.duvHot} strokeWidth="3" />
          <ellipse cx={x - 8} cy={y - 9} rx="62" ry="18" fill="#253A55" stroke={C.duv} strokeOpacity="0.6" />
          <ellipse cx={x - 8} cy={y - 8} rx="22" ry="7" fill={C.duv} opacity={0.2 * active * pulse} filter="blur(8px)" />
        </g>
      ) : null}
      {index === 4 ? (
        <g opacity={0.45 + active * 0.55}>
          <rect x={x - 65} y={y - 24} width="120" height="18" fill="#87662D" />
          <rect x={x - 65} y={y - 6} width="120" height="14" fill="#26364A" />
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${x - 52 + i * 24} ${y - 90} l 5 18 -5 18`} fill="none" stroke={i % 2 ? C.euv : C.duvHot} strokeWidth="2" />)}
        </g>
      ) : null}
      {index === 5 ? (
        <g opacity={0.45 + active * 0.55}>
          {[0, 1, 2, 3].map((i) => <rect key={i} x={x - 62} y={y - 22 - i * 15} width={112 - i * 8} height="9" fill={i % 2 ? "#263950" : "#8B6B34"} opacity={0.45 + i * 0.12} />)}
          <path d={`M ${x + 64} ${y - 76} A 44 44 0 0 1 ${x + 74} ${y - 12}`} fill="none" stroke={C.duv} strokeWidth="2" />
        </g>
      ) : null}

      <text x={x - 4} y={y + 130} textAnchor="middle" fill={active > 0.5 ? C.white : C.muted} fontSize="19" letterSpacing="1.5" fontFamily={FONT_SANS}>
        {step.zh}
      </text>
      <text x={x - 4} y={y + 155} textAnchor="middle" fill={active > 0.5 ? C.duv : C.dim} fontSize="11" letterSpacing="2.1" fontFamily={FONT_SANS}>
        {step.en}
      </text>
    </g>
  );
};

export const Shot2Chain: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("chain");
  const progressAll = progress(frame, 24, dur - 60);
  const activeFloat = progressAll * (STEPS.length - 0.001);
  const activeIndex = Math.min(STEPS.length - 1, Math.floor(activeFloat));
  const positions = STEPS.map((_, i) => ({ x: 220 + i * 294, y: 382 + Math.sin(i * 0.9) * 22 }));
  const path = positions.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x - 10} ${p.y + 24}`).join(" ");
  const pulseIndex = Math.min(STEPS.length - 2, Math.floor(activeFloat));
  const local = activeFloat - pulseIndex;
  const p0 = positions[pulseIndex];
  const p1 = positions[pulseIndex + 1];
  const pulseX = p0.x - 10 + (p1.x - p0.x) * local;
  const pulseY = p0.y + 24 + (p1.y - p0.y) * local;

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyX={50} keyY={46} strength={0.12} />
      <Camera scale={tr(frame, 0, dur, 1.055, 1.0)} x={tr(frame, 0, dur, 18, -18)}>
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <defs>
            <linearGradient id={`${id}-line`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#415675" stopOpacity="0.2" />
              <stop offset="45%" stopColor={C.duv} stopOpacity="0.72" />
              <stop offset="100%" stopColor="#415675" stopOpacity="0.2" />
            </linearGradient>
            <filter id={`${id}-blur`}><feGaussianBlur stdDeviation="12" /></filter>
          </defs>
          <g opacity="0.18" transform="translate(0 85)">
            <Wafer x={960} y={370} rx={790} ry={245} frame={frame} exposure={0.4} />
          </g>
          <path d={path} fill="none" stroke="#42546C" strokeOpacity="0.25" strokeWidth="18" filter={`url(#${id}-blur)`} />
          <path d={path} fill="none" stroke={`url(#${id}-line)`} strokeWidth="2" />
          <circle cx={pulseX} cy={pulseY} r="19" fill={C.duv} opacity="0.22" filter={`url(#${id}-blur)`} />
          <circle cx={pulseX} cy={pulseY} r="4" fill={C.duvHot} />
          {positions.map((p, i) => (
            <Station key={i} x={p.x} y={p.y} index={i} frame={frame} active={i === activeIndex ? 1 : i < activeIndex ? 0.55 : 0.12} />
          ))}
          <Arrow x1={1640} y1={650} x2={1640} y2={602} color={C.duv} opacity={0.5} />
          <path d="M 1640 650 C 1640 740 250 740 250 636" fill="none" stroke={C.duv} strokeOpacity="0.18" strokeDasharray="5 9" />
          <text x="960" y="706" fill={C.muted} fontSize="14" letterSpacing="5" textAnchor="middle" fontFamily={FONT_SANS}>REPEAT · LAYER AFTER LAYER</text>
        </svg>
      </Camera>

      <SectionTitle index="02 / MANUFACTURING CHAIN" title="光刻，是设计通往制造的图形接口" subtitle="THE PATTERNING ANCHOR OF SEMICONDUCTOR FABRICATION" />
      <div
        style={{
          position: "absolute",
          left: 960,
          top: 594,
          transform: "translateX(-50%)",
          width: 920,
          textAlign: "center",
          fontFamily: FONT_SANS,
        }}
      >
        <div key={activeIndex} style={{ color: C.white, fontSize: 26, letterSpacing: 3 }}>
          {STEPS[activeIndex].detail}
        </div>
        <div style={{ width: 80, height: 1, background: C.duv, opacity: 0.5, margin: "24px auto 0" }} />
      </div>
      <TechLabel x={1800} y={90} en="Wafer fab" zh="图形转移 → 检测 → 下一层" align="right" size={18} opacity={0.58} />
      <CornerShade />
    </AbsoluteFill>
  );
};
