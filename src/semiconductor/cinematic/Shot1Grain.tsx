import React from "react";
import { AbsoluteFill } from "remotion";
import { mulberry32, Camera, Dust, LightShaft, Layer, StudioStage, TechLabel, tr, progress } from "./theme";

/** 石英砂颗粒：不规则多面体、断口、表面麻点，左上方单一主光 */
export const SandGrain: React.FC<{ size?: number; tint?: string; opacity?: number }> = ({
  size = 1,
  tint = "1",
  opacity = 1,
}) => {
  const speckles = React.useMemo(() => {
    const rng = mulberry32(5511);
    return Array.from({ length: 26 }, () => ({
      x: -90 + rng() * 180,
      y: -70 + rng() * 140,
      r: 1 + rng() * 3.4,
      o: 0.05 + rng() * 0.14,
    }));
  }, []);

  return (
    <svg
      width={460 * size}
      height={420 * size}
      viewBox="-150 -150 300 300"
      style={{ overflow: "visible", opacity }}
    >
      <defs>
        <linearGradient id={`sandTop${tint}`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#F7E3C4" />
          <stop offset="54%" stopColor="#DDB588" />
          <stop offset="100%" stopColor="#A57A50" />
        </linearGradient>
        <linearGradient id={`sandSide${tint}`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#B98A5C" />
          <stop offset="60%" stopColor="#7E5735" />
          <stop offset="100%" stopColor="#3E2A1A" />
        </linearGradient>
        <linearGradient id={`sandShade${tint}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6E4B2E" />
          <stop offset="100%" stopColor="#2B1B10" />
        </linearGradient>
        <clipPath id={`sandClip${tint}`}>
          <path d="M -108,-4 L -82,-54 L -34,-80 L 24,-76 L 74,-46 L 100,4 L 80,50 L 30,70 L -26,64 L -72,36 L -98,8 Z" />
        </clipPath>
        <radialGradient id={`sandVolume${tint}`} cx="32%" cy="26%" r="46%">
          <stop offset="0%" stopColor="rgba(255,240,214,0.14)" />
          <stop offset="34%" stopColor="rgba(255,220,180,0)" />
          <stop offset="72%" stopColor="rgba(58,30,12,0.30)" />
          <stop offset="100%" stopColor="rgba(12,6,2,0.78)" />
        </radialGradient>
      </defs>

      {/* 主体 */}
      <path
        d="M -108,-4 L -82,-54 L -34,-80 L 24,-76 L 74,-46 L 100,4 L 80,50 L 30,70 L -26,64 L -72,36 L -98,8 Z"
        fill={`url(#sandShade${tint})`}
      />
      {/* 受光面 */}
      <path d="M -108,-4 L -82,-54 L -34,-80 L 24,-76 L 0,-22 L -50,-16 Z" fill={`url(#sandTop${tint})`} />
      <path d="M 24,-76 L 74,-46 L 100,4 L 42,-6 Z" fill={`url(#sandSide${tint})`} opacity="0.85" />
      <path d="M -50,-16 L 0,-22 L 30,70 L -26,64 L -72,36 Z" fill="#8A6039" opacity="0.55" />
      <path d="M 0,-22 L 42,-6 L 100,4 L 80,50 L 30,70 Z" fill="#B98A5C" opacity="0.30" />

      {/* 断口与棱线 */}
      <g stroke="#3A2617" strokeWidth="1.4" opacity="0.55" fill="none">
        <path d="M -50,-16 L 0,-22 L 42,-6" />
        <path d="M -50,-16 L -26,64" />
        <path d="M 42,-6 L 30,70" />
        <path d="M -82,-54 L -50,-16" />
      </g>

      {/* 麻点 */}
      <g clipPath={`url(#sandClip${tint})`}>
        {speckles.map((s, i) => (
          <ellipse key={i} cx={s.x} cy={s.y} rx={s.r} ry={s.r * 0.75} fill="#2E1C10" opacity={s.o} />
        ))}
        <rect x="-150" y="-150" width="300" height="300" fill={`url(#sandVolume${tint})`} />
      </g>

      {/* 高光与边缘光：来自左上 */}
      <path
        d="M -108,-4 L -82,-54 L -34,-80 L 24,-76"
        fill="none"
        stroke="rgba(255,240,212,0.9)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <ellipse cx="-46" cy="-52" rx="24" ry="12" fill="rgba(255,248,232,0.42)" transform="rotate(-32 -46 -52)" />
      <ellipse cx="18" cy="-38" rx="7" ry="4" fill="rgba(255,242,220,0.28)" />
    </svg>
  );
};

export const Shot1Grain: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const p = frame / dur;
  const scale = tr(frame, 0, dur, 1.02, 1.13);
  const heroBlur = tr(frame, 6, 92, 5, 0);
  const bgBlur = tr(frame, 0, dur, 13, 24);
  const rise = tr(frame, 0, dur, 8, -12);
  const label = progress(frame, 104, 140);

  const bokeh = [
    { x: 1470, y: 190, r: 190, o: 0.26, c: "255,206,150", b: 40 },
    { x: 1650, y: 500, r: 130, o: 0.16, c: "255,190,130", b: 32 },
    { x: 1220, y: 640, r: 110, o: 0.12, c: "200,226,255", b: 30 },
    { x: 330, y: 620, r: 150, o: 0.10, c: "255,210,160", b: 44 },
    { x: 560, y: 150, r: 80, o: 0.10, c: "255,220,180", b: 26 },
  ];

  return (
    <AbsoluteFill>
      <StudioStage keyX={28} keyY={10} keyStrength={0.22} floorStrength={0.16} floorY={648} />

      <Camera scale={scale} x={Math.sin(p * Math.PI) * 10} y={rise}>
        <Layer blur={bgBlur} opacity={0.85}>
          {bokeh.map((k, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: k.x - k.r,
                top: k.y - k.r,
                width: k.r * 2,
                height: k.r * 2,
                borderRadius: "50%",
                background: `radial-gradient(circle at 40% 35%, rgba(${k.c},${k.o}) 0%, rgba(${k.c},${k.o * 0.45}) 46%, rgba(${k.c},0) 72%)`,
                filter: `blur(${k.b}px)`,
              }}
            />
          ))}
        </Layer>

        <LightShaft x={-120} y={-300} rotate={52} width={340} height={1500} opacity={0.16} blur={40} />
        <Dust frame={frame} count={20} area={{ x: 140, y: 90, w: 700, h: 580 }} opacity={0.3} />

        {/* 石板台面 */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 604,
            height: 260,
            background:
              "linear-gradient(180deg, rgba(255,214,166,0.10) 0%, rgba(14,20,26,0.72) 34%, rgba(4,6,8,0) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 560,
            top: 596,
            width: 420,
            height: 2,
            background: "linear-gradient(90deg, rgba(255,214,166,0), rgba(255,224,186,0.35), rgba(255,214,166,0))",
            filter: "blur(1.5px)",
          }}
        />

        {/* 邻粒：制造景深层次 */}
        <Layer blur={9} opacity={0.75}>
          <div style={{ position: "absolute", left: 1080, top: 470, transform: "scale(0.62) rotate(18deg)" }}>
            <SandGrain size={0.62} tint="b" opacity={0.9} />
          </div>
          <div style={{ position: "absolute", left: 300, top: 520, transform: "scale(0.5) rotate(-24deg)" }}>
            <SandGrain size={0.5} tint="c" opacity={0.55} />
          </div>
        </Layer>

        <Layer blur={heroBlur}>
          {/* 主体轮廓光晕 */}
          <div
            style={{
              position: "absolute",
              left: 640,
              top: 470,
              width: 440,
              height: 360,
              transform: "translate(-50%, -50%)",
              background:
                "radial-gradient(48% 46% at 42% 38%, rgba(255,214,168,0.22) 0%, rgba(255,190,130,0.07) 52%, rgba(255,190,130,0) 78%)",
              filter: "blur(18px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 620,
              top: 452,
              transform: "translate(-50%, -50%) rotate(-7deg)",
            }}
          >
            <SandGrain size={1} />
          </div>
          {/* 接触阴影：主光在左，阴影向右下拖 */}
          <div
            style={{
              position: "absolute",
              left: 662,
              top: 600,
              width: 330,
              height: 46,
              transform: "translate(-50%, -50%) rotate(-3deg)",
              background:
                "radial-gradient(50% 50% at 50% 50%, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.42) 44%, rgba(0,0,0,0) 74%)",
              filter: "blur(12px)",
            }}
          />
        </Layer>

        <Dust frame={frame} count={9} area={{ x: 430, y: 250, w: 480, h: 360 }} opacity={0.22} />

        <div style={{ opacity: label }}>
          <TechLabel x={1300} y={470} en="Silicon dioxide · SiO₂" zh="石英砂中，硅约占 46%" size={26} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 1278,
            top: 492,
            width: 108,
            height: 1,
            background: "linear-gradient(90deg, rgba(216,232,244,0.5), rgba(216,232,244,0))",
            opacity: label * 0.8,
            transform: `scaleX(${label})`,
            transformOrigin: "left center",
          }}
        />
      </Camera>

      <AbsoluteFill
        style={{
          background: "radial-gradient(82% 74% at 40% 40%, transparent 28%, rgba(0,0,0,0.7) 100%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 190,
          background: "linear-gradient(0deg, rgba(4,6,8,0.96), rgba(4,6,8,0))",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 150,
          background: "linear-gradient(180deg, rgba(4,6,8,0.92), rgba(4,6,8,0))",
        }}
      />
    </AbsoluteFill>
  );
};
