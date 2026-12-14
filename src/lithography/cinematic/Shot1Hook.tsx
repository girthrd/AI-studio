import React from "react";
import { AbsoluteFill } from "remotion";
import { BeamParticles, GlassLens, ReticlePlate, SectionTitle, Wafer } from "./primitives";
import { C, Camera, CornerShade, FONT_SANS, FONT_SERIF, Layer, Stage, TechLabel, progress, tr } from "./theme";

const HookTitle: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const opacity = tr(frame, 12, 48, 0, 1) * (1 - tr(frame, dur * 0.38, dur * 0.48, 0, 1));
  const rise = tr(frame, 12, 90, 24, 0);
  if (opacity < 0.002) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 116,
        top: 172,
        width: 770,
        opacity,
        transform: `translateY(${rise}px)`,
        fontFamily: FONT_SANS,
      }}
    >
      <div style={{ color: C.duv, fontSize: 14, letterSpacing: 5.8, marginBottom: 34 }}>
        LITHOGRAPHY · THE OPTICS OF CHIPMAKING
      </div>
      <div style={{ color: C.white, fontFamily: FONT_SERIF, fontSize: 62, letterSpacing: 7, fontWeight: 400 }}>
        怎样在硅片上
      </div>
      <div style={{ color: C.white, fontFamily: FONT_SERIF, fontSize: 91, letterSpacing: 3, marginTop: 18, whiteSpace: "nowrap" }}>
        “印”出 <span style={{ color: C.duvHot, textShadow: "0 0 42px rgba(141,162,255,0.30)" }}>3 纳米</span>
      </div>
      <div
        style={{
          width: 390,
          height: 1,
          marginTop: 40,
          background: "linear-gradient(90deg, rgba(174,190,255,0.72), rgba(174,190,255,0))",
          transform: `scaleX(${tr(frame, 20, 120, 0.1, 1)})`,
          transformOrigin: "left center",
        }}
      />
      <div style={{ color: C.muted, fontSize: 20, letterSpacing: 3, marginTop: 26 }}>
        一束光，如何定义一枚芯片的几何边界
      </div>
    </div>
  );
};

export const Shot1Hook: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const push = tr(frame, 0, dur, 1.02, 1.13);
  const drift = tr(frame, 0, dur, 18, -24);
  const exposure = tr(frame, dur * 0.18, dur * 0.82, 0.08, 1);
  const pulse = 0.65 + Math.sin(frame / 14) * 0.18;
  const note = progress(frame, dur * 0.48, dur * 0.58);
  const maskXs = [1105, 1188, 1271, 1354, 1437];
  const waferXs = [1248, 1263, 1278, 1293, 1308];

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyX={72} keyY={32} strength={0.22} />
      <Camera scale={push} x={drift} origin="70% 50%">
        <Layer blur={tr(frame, 0, 110, 7, 0)}>
          <svg viewBox="0 0 1920 823" width="100%" height="100%">
            <defs>
              <linearGradient id="s1-column" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9EAFFF" stopOpacity="0.18" />
                <stop offset="45%" stopColor="#7C8DE8" stopOpacity="0.07" />
                <stop offset="100%" stopColor="#C2CCFF" stopOpacity="0.16" />
              </linearGradient>
              <linearGradient id="s1-stage" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#050A12" />
                <stop offset="48%" stopColor="#25364A" />
                <stop offset="70%" stopColor="#111C2A" />
                <stop offset="100%" stopColor="#03060A" />
              </linearGradient>
              <filter id="s1-glow" x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="14" />
              </filter>
            </defs>

            {/* 光刻机立柱与载物台，光从真实结构内发出 */}
            <path d="M 990 90 H 1550 L 1600 660 H 930 Z" fill="#060B13" stroke="#34445B" strokeOpacity="0.22" />
            <path d="M 1008 104 H 1532 L 1568 644 H 960 Z" fill="url(#s1-column)" opacity="0.32" />
            <rect x="865" y="728" width="815" height="60" rx="12" fill="url(#s1-stage)" />
            <rect x="920" y="720" width="700" height="16" rx="8" fill="#8CA5C4" opacity="0.18" />

            <polygon points="1080,190 1460,190 1375,652 1180,652" fill="#8397FF" opacity={0.055 * pulse} filter="url(#s1-glow)" />
            <polygon points="1100,190 1445,190 1330,656 1225,656" fill="url(#s1-column)" opacity={0.5 * exposure} />

            <ReticlePlate x={1070} y={142} width={470} height={54} frame={frame} active={exposure} />
            <GlassLens cx={1305} cy={302} width={500} thickness={31} />
            <GlassLens cx={1305} cy={394} width={410} thickness={25} />
            <GlassLens cx={1305} cy={480} width={330} thickness={20} />
            <GlassLens cx={1305} cy={550} width={250} thickness={14} />

            {maskXs.map((mx, i) => (
              <g key={i} opacity={exposure * (0.46 + i * 0.055)}>
                <path
                  d={`M ${mx} 198 L ${mx + (1270 - mx) * 0.15} 274 L ${1305 + (mx - 1305) * 0.28} 350 L ${1305 + (mx - 1305) * 0.19} 440 L ${1305 + (mx - 1305) * 0.12} 540 L ${waferXs[i]} 654`}
                  fill="none"
                  stroke={i === 2 ? C.duvHot : C.duv}
                  strokeWidth={i === 2 ? 2.4 : 1.4}
                  strokeOpacity={0.54 * pulse}
                />
                <BeamParticles
                  frame={frame + i * 7}
                  points={[[mx, 198], [mx + (1270 - mx) * 0.15, 274], [1305 + (mx - 1305) * 0.28, 350], [waferXs[i], 654]]}
                  count={4}
                  speed={0.007}
                  opacity={0.72}
                />
              </g>
            ))}

            <Wafer x={1305} y={664} rx={370} ry={105} frame={frame} exposure={exposure} />
            <ellipse cx={1305} cy={654} rx={102} ry={20} fill="#AEBBFF" opacity={0.15 * exposure} filter="url(#s1-glow)" />

            {/* 前景镜筒形成浅景深遮挡 */}
            <g opacity="0.22" filter="blur(7px)">
              <path d="M 1640 190 Q 1760 410 1650 650" fill="none" stroke="#6681A9" strokeWidth="45" />
              <path d="M 1640 190 Q 1760 410 1650 650" fill="none" stroke="#D4E2FF" strokeOpacity="0.28" strokeWidth="3" />
            </g>
          </svg>
        </Layer>
      </Camera>

      <HookTitle frame={frame} dur={dur} />

      <div style={{ opacity: note }}>
        <SectionTitle index="01 / PRINTING WITH LIGHT" title="不是把电路雕出来，而是先把图形交给光" subtitle="RETICLE → PROJECTION OPTICS → PHOTORESIST" />
        <div
          style={{
            position: "absolute",
            left: 120,
            top: 330,
            fontFamily: FONT_SANS,
            borderLeft: `2px solid ${C.duv}`,
            paddingLeft: 28,
          }}
        >
          <div style={{ color: C.duvHot, fontSize: 56, letterSpacing: 2 }}>3 nm ≠ 曝光线宽</div>
          <div style={{ color: C.white, fontSize: 28, letterSpacing: 3, marginTop: 22 }}>它是制程技术代际的名称</div>
          <div style={{ color: C.muted, fontSize: 19, lineHeight: 1.8, letterSpacing: 1.5, marginTop: 18 }}>
            真正的制造，依靠光学、材料与精密工艺的协同。
          </div>
        </div>
      </div>

      <TechLabel x={1790} y={92} en="193 nm DUV" zh="光束为可视化示意" align="right" size={18} opacity={0.66} />
      <CornerShade />
    </AbsoluteFill>
  );
};
