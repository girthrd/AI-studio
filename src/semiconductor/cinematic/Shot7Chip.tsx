import React from "react";
import { AbsoluteFill } from "remotion";
import { SandGrain } from "./Shot1Grain";
import { Camera, Layer, TechLabel, progress, tr } from "./theme";

const Mosfet: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const on = progress(frame, dur * 0.18, dur * 0.42);
  const push = tr(frame, 0, dur, 1.2, 1.1);
  const electrons = Array.from({ length: 12 }, (_, i) => {
    const t = ((frame * 0.0075 + i / 12) % 1);
    const inChannel = on > 0.35;
    const x = inChannel ? 780 + t * 360 : 600 + t * 60;
    const y = 437 + Math.sin(t * Math.PI) * 3;
    return { x, y, o: Math.max(0, Math.sin(t * Math.PI)) };
  });

  return (
    <Camera scale={push}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: "perspective(2400px) rotateX(14deg) scale(1.1)",
          transformOrigin: "50% 64%",
        }}
      >
      <svg viewBox="0 0 1920 823" width="100%" height="100%">
        <defs>
          <linearGradient id="subBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E2C38" />
            <stop offset="42%" stopColor="#16222C" />
            <stop offset="100%" stopColor="#080E14" />
          </linearGradient>
          <linearGradient id="subTop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,214,170,0.14)" />
            <stop offset="48%" stopColor="rgba(90,120,145,0.12)" />
            <stop offset="100%" stopColor="rgba(30,46,60,0.55)" />
          </linearGradient>
          <linearGradient id="wellP" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,158,109,0.30)" />
            <stop offset="100%" stopColor="rgba(255,158,109,0.06)" />
          </linearGradient>
          <linearGradient id="wellN" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(127,212,255,0.34)" />
            <stop offset="100%" stopColor="rgba(127,212,255,0.07)" />
          </linearGradient>
          <linearGradient id="gateMetal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5C6E7C" />
            <stop offset="18%" stopColor="#C9D8E4" />
            <stop offset="52%" stopColor="#8FA3B2" />
            <stop offset="82%" stopColor="#B9CAD6" />
            <stop offset="100%" stopColor="#4A5A67" />
          </linearGradient>
          <linearGradient id="metalContact" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4B5B68" />
            <stop offset="30%" stopColor="#D7E4EE" />
            <stop offset="70%" stopColor="#93A7B6" />
            <stop offset="100%" stopColor="#3C4A56" />
          </linearGradient>
          <linearGradient id="subLight" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="rgba(255,206,158,0.16)" />
            <stop offset="34%" stopColor="rgba(255,206,158,0.04)" />
            <stop offset="70%" stopColor="rgba(120,190,230,0.03)" />
            <stop offset="100%" stopColor="rgba(120,190,230,0.10)" />
          </linearGradient>
          <linearGradient id="channelGlow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,180,110,0)" />
            <stop offset="26%" stopColor="rgba(255,206,150,0.85)" />
            <stop offset="74%" stopColor="rgba(255,206,150,0.85)" />
            <stop offset="100%" stopColor="rgba(255,180,110,0)" />
          </linearGradient>
        </defs>

        {/* 衬底 */}
        <ellipse cx="960" cy="690" rx="720" ry="60" fill="rgba(0,0,0,0.55)" style={{ filter: "blur(24px)" }} />
        <polygon points="300,382 1620,382 1680,430 240,430" fill="url(#subTop)" />
        <line x1="300" y1="382" x2="1620" y2="382" stroke="rgba(210,232,246,0.22)" strokeWidth="1.2" />
        <rect x="240" y="430" width="1440" height="238" fill="url(#subBody)" />
        <rect x="240" y="430" width="1440" height="238" fill="url(#subLight)" />
        <rect x="240" y="430" width="1440" height="238" fill="rgba(255,214,166,0.03)" />
        <line x1="240" y1="430" x2="1680" y2="430" stroke="rgba(226,242,252,0.75)" strokeWidth="2" />
        <line x1="240" y1="668" x2="1680" y2="668" stroke="rgba(210,232,246,0.22)" strokeWidth="1.2" />

        {/* 源 / 漏 区 */}
        <rect x="410" y="430" width="330" height="86" rx="10" fill="url(#wellN)" />
        <rect x="1180" y="430" width="330" height="86" rx="10" fill="url(#wellN)" />

        {/* 栅氧化层 */}
        <rect x="820" y="422" width="280" height="7" fill="rgba(240,250,255,0.75)" />
        {/* 栅极 */}
        <rect x="836" y="352" width="248" height="70" rx="4" fill="url(#gateMetal)" />
        <rect x="836" y="352" width="248" height="10" fill="rgba(255,255,255,0.35)" />

        {/* 侧墙 */}
        <rect x="806" y="392" width="16" height="34" fill="rgba(150,170,185,0.45)" />
        <rect x="1098" y="392" width="16" height="34" fill="rgba(150,170,185,0.45)" />

        {/* 金属接触 */}
        <rect x="520" y="300" width="44" height="132" fill="url(#metalContact)" />
        <rect x="1356" y="300" width="44" height="132" fill="url(#metalContact)" />

        {/* 侧光：左侧暖、右侧冷 */}
        <rect x="240" y="430" width="1440" height="238" fill="url(#wellP)" opacity="0.22" />
        <rect x="1140" y="430" width="540" height="238" fill="url(#wellN)" opacity="0.16" />

        {/* 沟道 */}
        <ellipse cx="960" cy="437" rx="230" ry="22" fill="rgba(255,190,130,0.30)" opacity={on} style={{ filter: "blur(16px)" }} />
        <rect
          x="770"
          y="429"
          width="380"
          height="13"
          fill="url(#channelGlow)"
          opacity={on}
          style={{ filter: "blur(1.5px)" }}
        />
        <rect x="770" y="429" width="380" height="3.5" fill="rgba(255,238,210,0.92)" opacity={on} />

        {/* 沟道电子 */}
        {electrons.map((e, i) => (
          <circle
            key={i}
            cx={e.x}
            cy={e.y}
            r={3.4}
            fill="rgba(255,244,224,0.95)"
            opacity={on * e.o}
          />
        ))}

        <text x="542" y="300" fill="#8FA3B4" fontSize="16" letterSpacing="6" textAnchor="middle" opacity="0.7">
          SOURCE
        </text>
        <line x1="542" y1="310" x2="542" y2="362" stroke="rgba(200,226,242,0.28)" strokeWidth="1" />
        <text x="1378" y="300" fill="#8FA3B4" fontSize="16" letterSpacing="6" textAnchor="middle" opacity="0.7">
          DRAIN
        </text>
        <line x1="1378" y1="310" x2="1378" y2="362" stroke="rgba(200,226,242,0.28)" strokeWidth="1" />
        <text x="960" y="300" fill="#8FA3B4" fontSize="17" letterSpacing="7" textAnchor="middle" opacity="0.75">
          GATE
        </text>
        <line x1="960" y1="312" x2="960" y2="346" stroke="rgba(200,226,242,0.35)" strokeWidth="1" />
      </svg>
      </div>
    </Camera>
  );
};

const Wafer: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const scale = tr(frame, 0, dur, 1.14, 1.0);
  const sweep = tr(frame, 0, dur, -900, 1100);
  return (
    <Camera scale={scale}>
      <svg viewBox="0 0 1920 823" width="100%" height="100%">
        <defs>
          <radialGradient id="waferBig" cx="38%" cy="30%" r="76%">
            <stop offset="0%" stopColor="#46606F" />
            <stop offset="34%" stopColor="#263845" />
            <stop offset="70%" stopColor="#14202A" />
            <stop offset="100%" stopColor="#080E14" />
          </radialGradient>
          <linearGradient id="waferSweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,228,190,0)" />
            <stop offset="44%" stopColor="rgba(255,228,190,0.16)" />
            <stop offset="56%" stopColor="rgba(190,232,255,0.14)" />
            <stop offset="100%" stopColor="rgba(255,228,190,0)" />
          </linearGradient>
          <clipPath id="waferClip">
            <ellipse cx="960" cy="470" rx="612" ry="286" />
          </clipPath>
        </defs>

        <ellipse cx="960" cy="470" rx="612" ry="286" fill="url(#waferBig)" />

        <g clipPath="url(#waferClip)">
          <g stroke="rgba(150,200,230,0.10)" strokeWidth="1">
            {Array.from({ length: 22 }, (_, i) => (
              <line key={`v${i}`} x1={348 + i * 56} y1={170} x2={348 + i * 56} y2={780} />
            ))}
            {Array.from({ length: 11 }, (_, i) => (
              <line key={`h${i}`} x1={330} y1={190 + i * 56} x2={1590} y2={190 + i * 56} />
            ))}
          </g>
          <rect x={sweep} y={150} width="420" height="660" fill="url(#waferSweep)" transform="skewX(-14)" />
          {Array.from({ length: 9 }, (_, i) => (
            <circle
              key={i}
              cx={520 + i * 110}
              cy={300 + ((i * 137) % 320)}
              r={3}
              fill="rgba(255,214,170,0.8)"
              opacity={0.25 + 0.35 * Math.abs(Math.sin(frame / 40 + i))}
            />
          ))}
        </g>

        <ellipse cx="960" cy="470" rx="612" ry="286" fill="none" stroke="rgba(198,232,255,0.28)" strokeWidth="1.6" />
        <ellipse cx="960" cy="470" rx="596" ry="272" fill="none" stroke="rgba(198,232,255,0.08)" strokeWidth="1" />
      </svg>
    </Camera>
  );
};

const Chip: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const push = tr(frame, 0, dur, 1.02, 1.09);
  const pins = Array.from({ length: 11 }, (_, i) => i);
  return (
    <Camera scale={push} origin="45% 50%">
      <svg viewBox="0 0 1920 823" width="100%" height="100%">
        <defs>
          <linearGradient id="pcb" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#101C1A" />
            <stop offset="48%" stopColor="#0A1211" />
            <stop offset="100%" stopColor="#050807" />
          </linearGradient>
          <linearGradient id="pkg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2C3540" />
            <stop offset="36%" stopColor="#1A222B" />
            <stop offset="72%" stopColor="#121920" />
            <stop offset="100%" stopColor="#080C10" />
          </linearGradient>
          <linearGradient id="pinGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F6DC9E" />
            <stop offset="52%" stopColor="#C79A4E" />
            <stop offset="100%" stopColor="#6E5122" />
          </linearGradient>
          <linearGradient id="pkgRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(255,224,180,0.55)" />
            <stop offset="40%" stopColor="rgba(255,224,180,0.05)" />
            <stop offset="100%" stopColor="rgba(160,210,240,0.25)" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="1920" height="823" fill="url(#pcb)" />
        <g stroke="rgba(120,180,170,0.10)" strokeWidth="1.4">
          <path d="M 0 610 H 520 L 600 680 H 1320" fill="none" />
          <path d="M 0 210 H 380 L 460 160 H 1500" fill="none" />
          <path d="M 1500 760 H 1920" fill="none" />
          <path d="M 1150 0 V 120 L 1240 190" fill="none" />
        </g>

        <ellipse cx="320" cy="300" rx="520" ry="380" fill="rgba(255,196,140,0.12)" style={{ filter: "blur(60px)" }} />

        <g transform="rotate(-5 960 470)">
          {/* 引脚 */}
          {pins.map((i) => (
            <g key={i}>
              <rect x={700 + i * 50} y={296} width={26} height={22} rx={3} fill="url(#pinGold)" opacity="0.95" />
              <rect x={700 + i * 50} y={622} width={26} height={22} rx={3} fill="url(#pinGold)" opacity="0.95" />
              <rect x={642} y={338 + i * 26} width={22} height={16} rx={3} fill="url(#pinGold)" opacity="0.95" />
              <rect x={1256} y={338 + i * 26} width={22} height={16} rx={3} fill="url(#pinGold)" opacity="0.95" />
            </g>
          ))}

          {/* 封装本体 */}
          <rect x="686" y="316" width="548" height="312" rx="14" fill="url(#pkg)" />
          <rect x="686" y="316" width="548" height="312" rx="14" fill="none" stroke="url(#pkgRim)" strokeWidth="1.6" />
          <rect x="686" y="316" width="548" height="6" fill="rgba(255,232,196,0.25)" />
          <circle cx="738" cy="368" r="7" fill="rgba(200,225,240,0.22)" />

          <text x="760" y="560" fill="rgba(206,226,240,0.45)" fontSize="17" letterSpacing="6" fontFamily='"Helvetica Neue", Arial, sans-serif'>
            AI KNOWLEDGE STUDIO
          </text>
          <text x="760" y="592" fill="rgba(206,226,240,0.28)" fontSize="13" letterSpacing="4" fontFamily='"Helvetica Neue", Arial, sans-serif'>
            SEMICONDUCTOR · 2026
          </text>
          <text x="1180" y="400" fill="rgba(206,226,240,0.30)" fontSize="26" letterSpacing="2" textAnchor="end" fontFamily='"Helvetica Neue", Arial, sans-serif'>
            Si
          </text>
        </g>

        <ellipse cx="960" cy="470" rx="760" ry="420" fill="none" />
      </svg>
    </Camera>
  );
};

export const Shot7Chip: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const b2 = dur * 0.36;
  const b3 = dur * 0.68;
  const b4 = dur * 0.86;

  const opA = 1 - progress(frame, b2 - 7, b2 + 7);
  const opB = progress(frame, b2 - 7, b2 + 7) - progress(frame, b3 - 7, b3 + 7);
  const opC = progress(frame, b3 - 7, b3 + 7) - progress(frame, b4 - 26, b4 - 2);
  const opD = progress(frame, b4 + 8, b4 + 40);

  const sandScale = tr(frame, b4 + 8, dur, 1.16, 1.0);

  return (
    <AbsoluteFill style={{ background: "#04070A" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(80% 76% at 44% 44%, #0B141A 0%, #060A0E 56%, #030507 100%)",
        }}
      />

      <Layer opacity={opA}>
        <Mosfet frame={frame} dur={b2} />
      </Layer>
      <Layer opacity={opB}>
        <Wafer frame={frame - b2} dur={b3 - b2} />
      </Layer>
      <Layer opacity={opC}>
        <Chip frame={frame - b3} dur={b4 - b3} />
      </Layer>

      <Layer opacity={opD}>
        <Camera scale={sandScale}>
          <div
            style={{
              position: "absolute",
              left: 960,
              top: 420,
              width: 520,
              height: 420,
              transform: "translate(-50%, -50%)",
              background:
                "radial-gradient(46% 44% at 46% 40%, rgba(255,214,168,0.34) 0%, rgba(255,190,130,0.10) 56%, rgba(255,190,130,0) 78%)",
              filter: "blur(20px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 960,
              top: 420,
              width: 900,
              height: 620,
              transform: "translate(-50%, -50%)",
              background:
                "radial-gradient(38% 34% at 36% 26%, rgba(255,226,186,0.14) 0%, rgba(255,200,150,0.04) 52%, rgba(255,200,150,0) 76%)",
              filter: "blur(30px)",
            }}
          />
          <div style={{ position: "absolute", left: 960, top: 420, transform: "translate(-50%, -50%) rotate(-7deg)" }}>
            <SandGrain size={1.05} />
          </div>
        </Camera>
      </Layer>

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(40% 34% at 4% 6%, rgba(3,5,7,0.9) 0%, rgba(3,5,7,0.4) 48%, rgba(3,5,7,0) 76%)",
        }}
      />

      <TechLabel
        x={132}
        y={128}
        en="MOSFET"
        zh="电压控制的开关"
        opacity={progress(frame, 14, 44) * opA}
        size={26}
      />
      <TechLabel
        x={132}
        y={128}
        en="300 mm wafer"
        zh="一枚晶圆，数千颗芯片"
        opacity={progress(frame, 16, 44) * Math.max(0, opB)}
        size={26}
      />
      <TechLabel
        x={132}
        y={128}
        en="10¹¹ transistors"
        zh="一枚芯片，上千亿个晶体管"
        opacity={progress(frame, 16, 44) * Math.max(0, opC)}
        size={26}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(72% 68% at 48% 46%, transparent 38%, rgba(0,0,0,0.62) 100%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 170,
          background: "linear-gradient(180deg, rgba(3,5,7,0.9), rgba(3,5,7,0))",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 200,
          background: "linear-gradient(0deg, rgba(3,5,7,0.92), rgba(3,5,7,0))",
        }}
      />
    </AbsoluteFill>
  );
};
