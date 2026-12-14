import React from "react";
import { AbsoluteFill } from "remotion";
import { SectionTitle, Wafer } from "./primitives";
import { Arrow, C, Camera, CornerShade, FONT_SANS, Stage, TechLabel, progress, tr, useSafeId } from "./theme";

const Transistors: React.FC<{ id: string; active: number }> = ({ id, active }) => (
  <g opacity={active}>
    {[0, 1, 2, 3, 4].map((i) => {
      const x = 520 + i * 205;
      return (
        <g key={i}>
          <path d={`M ${x} 620 v -26 h 38 v 26 M ${x + 122} 620 v -26 h 38 v 26`} fill="#6586A6" fillOpacity="0.5" />
          <rect x={x + 62} y="570" width="54" height="48" rx="3" fill={`url(#${id}-gate)`} />
          <rect x={x + 56} y="614" width="66" height="5" fill="#C5D8E8" opacity="0.66" />
          <path d={`M ${x + 36} 604 Q ${x + 88} 578 ${x + 142} 604`} fill="none" stroke={C.duv} strokeOpacity="0.28" strokeWidth="4" filter="blur(3px)" />
        </g>
      );
    })}
  </g>
);

const LayerStack: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("layer-stack");
  const build = progress(frame, dur * 0.05, dur * 0.58);
  return (
    <g opacity={1 - progress(frame, dur * 0.62, dur * 0.72)}>
      <defs>
        <linearGradient id={`${id}-sub`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#31475B" /><stop offset="100%" stopColor="#09111B" /></linearGradient>
        <linearGradient id={`${id}-gate`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#4A5D70" /><stop offset="35%" stopColor="#C0D1DF" /><stop offset="70%" stopColor="#758B9E" /><stop offset="100%" stopColor="#354657" /></linearGradient>
        <linearGradient id={`${id}-dielectric`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#101D2A" /><stop offset="45%" stopColor="#2B4054" /><stop offset="100%" stopColor="#0B1521" /></linearGradient>
        <linearGradient id={`${id}-copper`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#684028" /><stop offset="30%" stopColor="#E5AA71" /><stop offset="52%" stopColor="#B87344" /><stop offset="82%" stopColor="#E0A369" /><stop offset="100%" stopColor="#5E3824" /></linearGradient>
        <filter id={`${id}-glow`}><feGaussianBlur stdDeviation="12" /></filter>
      </defs>

      <ellipse cx="960" cy="700" rx="720" ry="58" fill="#000" opacity="0.58" filter="blur(22px)" />
      <rect x="340" y="620" width="1240" height="84" fill={`url(#${id}-sub)`} stroke="#647D98" strokeOpacity="0.3" />
      <Transistors id={id} active={progress(frame, 12, 90)} />

      {Array.from({ length: 6 }, (_, i) => {
        const local = progress(build, i / 7, (i + 1.25) / 7);
        const y = 558 - i * 66;
        const reveal = tr(local, 0, 1, 0, 1);
        const direction = i % 2 === 0;
        return (
          <g key={i} opacity={reveal} transform={`translate(0 ${(1 - reveal) * 30})`}>
            <rect x={380 + i * 14} y={y} width={1160 - i * 28} height="56" fill={`url(#${id}-dielectric)`} stroke="#68829D" strokeOpacity="0.18" />
            <line x1={380 + i * 14} y1={y} x2={1540 - i * 14} y2={y} stroke="#9CB5CD" strokeOpacity="0.22" />
            {direction ? (
              <path d={`M ${450 + i * 18} ${y + 14} H ${770 + i * 10} V ${y + 42} H ${1050 + i * 6} V ${y + 14} H ${1460 - i * 12}`} fill="none" stroke={`url(#${id}-copper)`} strokeWidth="15" strokeLinejoin="round" />
            ) : (
              <path d={`M ${460 + i * 16} ${y + 38} H ${670 + i * 10} V ${y + 14} H ${1110 + i * 5} V ${y + 38} H ${1440 - i * 12}`} fill="none" stroke={`url(#${id}-copper)`} strokeWidth="13" strokeLinejoin="round" />
            )}
            {[0, 1, 2].map((v) => {
              const vx = 680 + ((i * 173 + v * 290) % 640);
              return <rect key={v} x={vx} y={y + 46} width="16" height="28" fill={`url(#${id}-copper)`} opacity={0.5 + local * 0.5} />;
            })}
            <rect x={1548 - i * 14} y={y + 7} width="42" height="3" fill={i % 2 ? C.gold : C.duv} opacity={0.2 + local * 0.48} />
            <text x="326" y={y + 32} fill={C.muted} fontSize="11" letterSpacing="2" textAnchor="end" fontFamily={FONT_SANS}>M{i + 1}</text>
          </g>
        );
      })}

      {/* 套刻基准贯穿所有材料层 */}
      <g opacity={0.28 + build * 0.45}>
        <line x1="1618" y1="190" x2="1618" y2="618" stroke={C.duv} strokeDasharray="3 8" />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M 1606 ${238 + i * 66} H 1630 M 1618 ${226 + i * 66} V 250`} stroke={i % 2 ? C.gold : C.duv} strokeOpacity="0.72" />)}
        <text x="1650" y="224" fill={C.duvHot} fontSize="13" letterSpacing="3" fontFamily={FONT_SANS}>OVERLAY</text>
        <text x="1650" y="250" fill={C.muted} fontSize="13" letterSpacing="1.5" fontFamily={FONT_SANS}>每一层都对准前一层</text>
      </g>

      <g opacity={0.3 + build * 0.7}>
        <path d="M 250 560 H 290 V 244 H 330" fill="none" stroke={C.duv} strokeOpacity="0.34" />
        <Arrow x1={250} y1={560} x2={250} y2={234} color={C.duv} opacity={0.62} />
        <text x="210" y="524" fill={C.muted} fontSize="12" letterSpacing="3" transform="rotate(-90 210 524)" fontFamily={FONT_SANS}>REPEAT THE PATTERNING CYCLE</text>
      </g>
    </g>
  );
};

const ChipPackage: React.FC<{ frame: number; active: number }> = ({ frame, active }) => {
  const id = useSafeId("chip-package");
  const pins = Array.from({ length: 10 }, (_, i) => i);
  return (
    <g opacity={active} transform="rotate(-5 1360 450)">
      <defs>
        <linearGradient id={`${id}-package`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#354453" /><stop offset="30%" stopColor="#1B2733" /><stop offset="70%" stopColor="#101821" /><stop offset="100%" stopColor="#05080C" /></linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F3D59B" /><stop offset="45%" stopColor="#C89B52" /><stop offset="100%" stopColor="#5B3D1B" /></linearGradient>
        <linearGradient id={`${id}-die`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#497C8E" /><stop offset="24%" stopColor="#504F8E" /><stop offset="48%" stopColor="#997143" /><stop offset="70%" stopColor="#2A5B75" /><stop offset="100%" stopColor="#17263D" /></linearGradient>
        <filter id={`${id}-blur`}><feGaussianBlur stdDeviation="18" /></filter>
      </defs>
      <ellipse cx="1370" cy="648" rx="350" ry="62" fill="#000" opacity="0.62" filter="blur(22px)" />
      {pins.map((i) => (
        <g key={i}>
          <rect x={1160 + i * 43} y="286" width="21" height="34" rx="3" fill={`url(#${id}-gold)`} />
          <rect x={1160 + i * 43} y="604" width="21" height="34" rx="3" fill={`url(#${id}-gold)`} />
          <rect x="1098" y={332 + i * 27} width="36" height="17" rx="3" fill={`url(#${id}-gold)`} />
          <rect x="1594" y={332 + i * 27} width="36" height="17" rx="3" fill={`url(#${id}-gold)`} />
        </g>
      ))}
      <rect x="1132" y="312" width="464" height="296" rx="14" fill={`url(#${id}-package)`} stroke="#90A5BA" strokeOpacity="0.32" />
      <rect x="1140" y="320" width="448" height="4" fill="#E2EBF4" opacity="0.18" />
      <rect x="1238" y="374" width="254" height="174" rx="5" fill="#03070D" stroke="#7F96AD" strokeOpacity="0.4" />
      <rect x="1252" y="386" width="226" height="150" rx="3" fill={`url(#${id}-die)`} />
      <g opacity="0.38">
        {Array.from({ length: 10 }, (_, i) => <line key={`v${i}`} x1={1262 + i * 22} y1="390" x2={1262 + i * 22} y2="532" stroke="#D3E4F5" strokeWidth="0.6" />)}
        {Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} x1="1256" y1={398 + i * 20} x2="1474" y2={398 + i * 20} stroke="#D3E4F5" strokeWidth="0.6" />)}
        <path d="M 1270 500 H 1320 V 420 H 1380 V 480 H 1454 M 1280 438 H 1338 M 1400 408 V 452 H 1458" fill="none" stroke="#F0D2A1" strokeWidth="1.4" />
      </g>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <g key={i} opacity="0.55">
          <path d={`M ${1250} ${400 + i * 17} Q ${1208 - i * 2} ${396 + i * 18} ${1168} ${384 + i * 24}`} fill="none" stroke="#D6B66F" strokeWidth="1.2" />
          <path d={`M ${1480} ${400 + i * 17} Q ${1520 + i * 2} ${396 + i * 18} ${1558} ${384 + i * 24}`} fill="none" stroke="#D6B66F" strokeWidth="1.2" />
        </g>
      ))}
      <circle cx="1172" cy="350" r="6" fill="#A8BDD0" opacity="0.38" />
      <text x="1364" y="580" fill="#B9C9D7" fontSize="12" letterSpacing="4" textAnchor="middle" opacity="0.42" fontFamily={FONT_SANS}>MULTI-LAYER INTERCONNECT</text>
      <rect x={1230 + ((frame * 3) % 300)} y="370" width="80" height="190" fill={C.duvHot} opacity="0.035" filter={`url(#${id}-blur)`} transform="skewX(-14)" />
    </g>
  );
};

export const Shot10Layers: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("final");
  const chip = progress(frame, dur * 0.62, dur * 0.76);
  const finalWords = progress(frame, dur * 0.74, dur * 0.86);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyColor={chip > 0.5 ? "198,155,95" : "117,140,255"} keyX={54} keyY={42} strength={0.15} />
      <Camera scale={tr(frame, 0, dur, 1.07, 1.0)} y={tr(frame, 0, dur, 12, -8)}>
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <defs>
            <radialGradient id={`${id}-pool`}><stop offset="0%" stopColor={C.duv} stopOpacity="0.14" /><stop offset="100%" stopColor={C.duv} stopOpacity="0" /></radialGradient>
          </defs>
          <ellipse cx="960" cy="500" rx="880" ry="360" fill={`url(#${id}-pool)`} />
          <LayerStack frame={frame} dur={dur} />

          <g opacity={chip}>
            <g transform="translate(-20 0)">
              <Wafer x={520} y={458} rx={450} ry={178} frame={frame} exposure={1} />
              <ellipse cx="520" cy="452" rx="270" ry="94" fill="none" stroke={C.gold} strokeOpacity="0.16" />
            </g>
            <ChipPackage frame={frame} active={chip} />
            <path d="M 816 440 C 950 380 1040 380 1120 410" fill="none" stroke={C.duv} strokeOpacity="0.36" strokeDasharray="4 8" />
            <Arrow x1={1050} y1={394} x2={1120} y2={410} color={C.duv} opacity={0.64} />
            <text x="930" y="356" fill={C.muted} fontSize="12" letterSpacing="3" textAnchor="middle" fontFamily={FONT_SANS}>DICE · PACKAGE · TEST</text>
          </g>
        </svg>
      </Camera>

      <SectionTitle index="10 / BUILDING THE CHIP" title="一枚芯片，是许多次图形转移的叠加" subtitle="TRANSISTORS + MULTI-LAYER INTERCONNECTS · ALIGNMENT AT EVERY LEVEL" />
      <div style={{ position: "absolute", left: 960, top: 654, transform: "translateX(-50%)", width: 1200, textAlign: "center", fontFamily: FONT_SANS, opacity: finalWords }}>
        <div style={{ color: C.white, fontSize: 31, fontWeight: 300, letterSpacing: 4 }}>从一张版图，到一枚完整的芯片</div>
      </div>
      <TechLabel x={1790} y={94} en="The center of chip manufacturing" zh="把设计版图，转化为可制造的物理结构" align="right" size={17} opacity={0.68} />
      <CornerShade />
    </AbsoluteFill>
  );
};
