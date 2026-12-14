import React from "react";
import { AbsoluteFill } from "remotion";
import { C, Camera, Layer, TechLabel, progress, tr } from "./theme";

const IngotScene: React.FC<{ frame: number; dur: number; lift: number }> = ({
  frame,
  dur,
  lift,
}) => {
  const pull = progress(frame, dur * 0.04, dur * 0.86);
  const height = 190 + pull * 380 + lift;
  const shimmer = Math.sin(frame / 26) * 0.5 + 0.5;
  const glowPulse = 0.82 + Math.sin(frame / 22) * 0.06;

  return (
    <svg viewBox="0 0 1920 823" width="100%" height="100%">
      <defs>
        <linearGradient id="ingotBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8C4A20" />
          <stop offset="18%" stopColor="#C4703A" />
          <stop offset="52%" stopColor="#F09B4E" />
          <stop offset="82%" stopColor="#FFD49B" />
          <stop offset="100%" stopColor="#FFF6E7" />
        </linearGradient>
        <linearGradient id="ingotSheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,236,206,0.75)" />
          <stop offset="30%" stopColor="rgba(255,236,206,0.12)" />
          <stop offset="100%" stopColor="rgba(255,236,206,0)" />
        </linearGradient>
        <radialGradient id="meltGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF4DC" />
          <stop offset="26%" stopColor="#FFD08A" />
          <stop offset="58%" stopColor="#E87A2B" />
          <stop offset="86%" stopColor="#8E340A" />
          <stop offset="100%" stopColor="#3A1204" />
        </radialGradient>
        <radialGradient id="hotBloom">
          <stop offset="0%" stopColor="rgba(255,214,150,0.55)" />
          <stop offset="38%" stopColor="rgba(255,150,60,0.22)" />
          <stop offset="72%" stopColor="rgba(180,70,20,0.07)" />
          <stop offset="100%" stopColor="rgba(120,40,10,0)" />
        </radialGradient>
        <linearGradient id="chamberWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(12,9,7,0)" />
          <stop offset="60%" stopColor="rgba(58,32,16,0.35)" />
          <stop offset="100%" stopColor="rgba(8,6,5,0.9)" />
        </linearGradient>
        <linearGradient id="wallLight" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,164,96,0)" />
          <stop offset="50%" stopColor="rgba(255,178,110,0.16)" />
          <stop offset="100%" stopColor="rgba(255,164,96,0)" />
        </linearGradient>
      </defs>

      {/* 炉壁受热反光 */}
      <rect x="0" y="0" width="1920" height="823" fill="url(#chamberWall)" />
      <rect x="612" y="0" width="500" height="823" fill="url(#wallLight)" style={{ filter: "blur(24px)" }} />
      <ellipse cx="860" cy={560 - height * 0.55} rx="520" ry={480} fill="url(#hotBloom)" opacity={glowPulse} />

      {/* 坩埚 */}
      <ellipse cx="860" cy="566" rx="330" ry="78" fill="#1A0E08" />
      <ellipse cx="860" cy="560" rx="300" ry="66" fill="url(#meltGlow)" />
      {/* 熔体表面缓慢扩散的波纹 */}
      {[0, 1, 2].map((i) => {
        const t = ((frame * 0.55 + i * 40) % 120) / 120;
        return (
          <ellipse
            key={i}
            cx="860"
            cy="558"
            rx={96 + t * 196}
            ry={20 + t * 44}
            fill="none"
            stroke={`rgba(255,232,196,${0.24 * (1 - t)})`}
            strokeWidth="1.6"
          />
        );
      })}
      <ellipse cx="860" cy="556" rx="300" ry="66" fill="none" stroke="rgba(255,206,150,0.35)" strokeWidth="2" />
      <ellipse cx="860" cy="548" rx="188" ry="38" fill="rgba(255,246,226,0.28)" style={{ filter: "blur(10px)" }} />
      <ellipse cx="860" cy="560" rx="336" ry="82" fill="none" stroke="#2B1A11" strokeWidth="22" />
      <ellipse cx="860" cy="552" rx="336" ry="80" fill="none" stroke="rgba(255,190,130,0.28)" strokeWidth="2" />

      {/* 晶体：正在被缓慢拉起 */}
      <g>
        <rect
          x={860 - 76}
          y={556 - height}
          width={152}
          height={height}
          rx={22}
          fill="url(#ingotBody)"
        />
        <rect x={860 - 76} y={556 - height} width={152} height={height} rx={22} fill="url(#ingotSheen)" />
        <rect
          x={860 - 34}
          y={556 - height + 8}
          width={68}
          height={height - 16}
          rx={30}
          fill="rgba(255,244,224,0.18)"
        />
        <ellipse cx="860" cy={556 - height + 6} rx="76" ry="16" fill="rgba(255,238,208,0.55)" />
      </g>

      {/* 拉晶杆与籽晶 */}
      <rect x={856} y={556 - height - 300} width={9} height={300} fill="#120C08" />
      <rect x={857} y={556 - height - 300} width={2} height={300} fill="rgba(255,200,150,0.28)" />

      {/* 热对流与雾气 */}
      {[0, 1, 2].map((i) => {
        const t = (frame * (0.55 + i * 0.18) + i * 90) % 320;
        return (
          <ellipse
            key={i}
            cx={760 + i * 90 + Math.sin(frame / 50 + i) * 26}
            cy={470 - t * 0.9}
            rx={90 + i * 26}
            ry={40 + i * 10}
            fill="rgba(255,196,140,0.05)"
            style={{ filter: "blur(18px)" }}
          />
        );
      })}

      {/* 镜头眩光：一条极细的横向光带 */}
      <rect x="380" y="553" width="960" height="2" fill="rgba(255,214,170,0.16)" style={{ filter: "blur(3px)" }} />
      <rect x="520" y="552" width="680" height="1" fill={`rgba(255,236,208,${0.12 + shimmer * 0.12})`} />
    </svg>
  );
};

const WaferScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const rot = tr(frame, 0, dur, -8, 6);
  const scale = tr(frame, 0, dur, 1.16, 1.02);
  return (
    <Camera scale={scale} rotate={rot}>
      <svg viewBox="0 0 1920 823" width="100%" height="100%">
        <defs>
          <radialGradient id="waferDisc" cx="38%" cy="26%" r="78%">
            <stop offset="0%" stopColor="#5B7688" />
            <stop offset="30%" stopColor="#33495A" />
            <stop offset="64%" stopColor="#1B2A36" />
            <stop offset="100%" stopColor="#0A1218" />
          </radialGradient>
          <linearGradient id="waferSheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(255,214,166,0)" />
            <stop offset="30%" stopColor="rgba(255,216,172,0.20)" />
            <stop offset="44%" stopColor="rgba(198,232,255,0.18)" />
            <stop offset="58%" stopColor="rgba(214,176,255,0.07)" />
            <stop offset="76%" stopColor="rgba(198,232,255,0.10)" />
            <stop offset="100%" stopColor="rgba(198,232,255,0)" />
          </linearGradient>
          <linearGradient id="waferEdge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(226,244,255,0.85)" />
            <stop offset="46%" stopColor="rgba(160,205,235,0.30)" />
            <stop offset="100%" stopColor="rgba(120,170,205,0.10)" />
          </linearGradient>
          <clipPath id="waferClip">
            <ellipse cx="960" cy="420" rx="566" ry="242" />
          </clipPath>
        </defs>

        <ellipse cx="960" cy="470" rx="600" ry="252" fill="rgba(0,0,0,0.55)" style={{ filter: "blur(34px)" }} />
        <ellipse cx="960" cy="420" rx="566" ry="242" fill="url(#waferDisc)" />

        <g clipPath="url(#waferClip)">
          <g stroke="rgba(168,212,240,0.15)" strokeWidth="1">
            {Array.from({ length: 24 }, (_, i) => (
              <line key={`v${i}`} x1={402 + i * 47} y1={150} x2={402 + i * 47} y2={700} />
            ))}
            {Array.from({ length: 12 }, (_, i) => (
              <line key={`h${i}`} x1={360} y1={180 + i * 47} x2={1560} y2={180 + i * 47} />
            ))}
          </g>
          <ellipse cx="960" cy="420" rx="566" ry="242" fill="url(#waferSheen)" />
          <ellipse cx="700" cy="300" rx="230" ry="96" fill="rgba(255,236,208,0.10)" style={{ filter: "blur(28px)" }} />
        </g>

        <ellipse cx="960" cy="420" rx="566" ry="242" fill="none" stroke="url(#waferEdge)" strokeWidth="3" />
        <ellipse cx="960" cy="420" rx="552" ry="234" fill="none" stroke="rgba(198,232,255,0.10)" strokeWidth="1" />
        <path d="M 950 662 l 20 0 l 0 -12 l -20 0 z" fill="#05080B" />
      </svg>
    </Camera>
  );
};

export const Shot2Ingot: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cut = dur * 0.66;
  const ingotOpacity = 1 - tr(frame, cut - 8, cut + 8, 0, 1);
  const waferOpacity = tr(frame, cut - 8, cut + 8, 0, 1);
  const tilt = tr(frame, 0, Math.min(cut, dur), 46, -54);
  const zoom = tr(frame, 0, dur, 1.0, 1.07);
  const labelIn = progress(frame, 18, 54);
  const labelOut = 1 - progress(frame, cut - 30, cut - 6);
  const purityLabel = progress(frame, 60, 96);
  const focusPull = tr(frame, cut * 0.45, cut * 0.75, 4, 0);

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(120% 100% at 50% 62%, #140B06 0%, #080505 58%, #030303 100%)",
        }}
      />

      <Camera scale={zoom} y={tilt}>
        <Layer opacity={ingotOpacity} blur={0}>
          <IngotScene frame={frame} dur={dur} lift={0} />
        </Layer>
        <Layer opacity={waferOpacity} blur={focusPull}>
          <WaferScene frame={frame} dur={dur} />
        </Layer>
      </Camera>

      {/* 提纯读数 */}
      <div
        style={{
          position: "absolute",
          right: 132,
          top: 128,
          textAlign: "right",
          opacity: labelIn * labelOut,
          fontFamily: '"Helvetica Neue", Arial, sans-serif',
        }}
      >
        <div style={{ fontSize: 18, letterSpacing: 9, color: C.mist, opacity: 0.7 }}>
          ELECTRONIC GRADE
        </div>
        <div
          style={{
            fontSize: 82,
            fontWeight: 200,
            letterSpacing: 2,
            color: C.hot,
            marginTop: 14,
            textShadow: "0 0 40px rgba(255,180,110,0.45)",
          }}
        >
          99.9999999<span style={{ fontSize: 44 }}>%</span>
        </div>
        <div style={{ fontSize: 22, letterSpacing: 4, color: C.sand, marginTop: 6, opacity: 0.85 }}>
          电子级硅 · 9N
        </div>
      </div>

      <TechLabel
        x={200}
        y={620}
        en="Czochralski process"
        zh="熔融 · 引晶 · 缓慢提拉"
        opacity={purityLabel * labelOut}
        size={26}
      />

      <TechLabel
        x={1660}
        y={630}
        en="300 mm wafer"
        zh="单晶硅棒，切片成为晶圆"
        opacity={purityLabel * waferOpacity}
        align="right"
        size={26}
      />

      <AbsoluteFill
        style={{
          background: "radial-gradient(72% 66% at 46% 48%, transparent 26%, rgba(0,0,0,0.82) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
