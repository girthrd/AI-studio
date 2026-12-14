
import React from "react";

type ElectricalScene = {
  headingZh?: string;
  headingEn?: string;
  visualDescription?: string;
  keyElements?: string[];
  animationType?: string;

  // AI 生成的镜头运动参数
  cameraMove?:
    | "dolly-in"
    | "dolly-out"
    | "orbit"
    | "macro"
    | "tracking"
    | "pan-left"
    | "pan-right"
    | "static";

  cameraIntensity?: number;

  cameraFocus?: {
    x: number;
    y: number;
  };
};

type Props = {
  scene: ElectricalScene;
  frame: number;
};

type ElectricalVisualProps = Props & {
  durationFrames: number;
};

const C = {
  bg: "#071321",
  panel: "#10263B",
  cyan: "#68F0FF",
  blue: "#438BFF",
  green: "#40E0B0",
  gold: "#FFD783",
  white: "#FFFFFF",
  muted: "#BBD0E5",
  purple: "#A58BFF",
};

const Glow = () => (
  <defs>
    <filter id="electric-glow">
      <feGaussianBlur stdDeviation="5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <linearGradient id="wire-gradient">
      <stop offset="0%" stopColor={C.blue} />
      <stop offset="50%" stopColor={C.cyan} />
      <stop offset="100%" stopColor={C.green} />
    </linearGradient>
    <radialGradient id="board-gradient">
      <stop offset="0%" stopColor="#183C55" />
      <stop offset="100%" stopColor="#071321" />
    </radialGradient>
  </defs>
);

const Background = ({ frame }: { frame: number }) => (
  <>
    <rect width="600" height="500" fill="url(#board-gradient)" />
    {Array.from({ length: 12 }, (_, i) => (
      <path
        key={i}
        d={`M${i * 55} 0 V500`}
        stroke="#24435A"
        strokeWidth="1"
        opacity="0.22"
      />
    ))}
    {Array.from({ length: 10 }, (_, i) => (
      <path
        key={i}
        d={`M0 ${i * 55} H600`}
        stroke="#24435A"
        strokeWidth="1"
        opacity="0.22"
      />
    ))}
    {Array.from({ length: 35 }, (_, i) => (
      <circle
        key={i}
        cx={(i * 137) % 600}
        cy={(i * 83) % 500}
        r="1.5"
        fill={C.cyan}
        opacity={0.15 + Math.sin(frame / 12 + i) * 0.1}
      />
    ))}
  </>
);

const Electron = ({
  x,
  y,
  delay,
  frame,
  color = C.cyan,
}: {
  x: number;
  y: number;
  delay: number;
  frame: number;
  color?: string;
}) => {
  // 粒子呼吸亮度
  const pulse = 0.72 + Math.sin(frame / 5 + delay) * 0.22;

  return (
    <g opacity={pulse}>
      {/* 第一层：较长的柔和拖尾 */}
      <circle
        cx={x - 19}
        cy={y}
        r="3"
        fill={color}
        opacity="0.13"
      />

      {/* 第二层：中距离拖尾 */}
      <circle
        cx={x - 13}
        cy={y}
        r="3.8"
        fill={color}
        opacity="0.24"
        filter="url(#electric-glow)"
      />

      {/* 第三层：近距离拖尾 */}
      <circle
        cx={x - 7}
        cy={y}
        r="4.5"
        fill={color}
        opacity="0.38"
        filter="url(#electric-glow)"
      />

      {/* 粒子外部环境光 */}
      <circle
        cx={x}
        cy={y}
        r="12"
        fill={color}
        opacity="0.12"
        filter="url(#electric-glow)"
      />

      {/* 粒子主体 */}
      <circle
        cx={x}
        cy={y}
        r="5"
        fill={color}
        filter="url(#electric-glow)"
      />

      {/* 高亮核心 */}
      <circle
        cx={x - 1}
        cy={y - 1}
        r="2"
        fill="#FFFFFF"
        opacity="0.9"
      />
    </g>
  );
};

const PathParticle = ({
  start,
  control,
  end,
  frame,
  delay = 0,
  speed = 0.006,
  color = C.cyan,
}: {
  start: { x: number; y: number };
  control: { x: number; y: number };
  end: { x: number; y: number };
  frame: number;
  delay?: number;
  speed?: number;
  color?: string;
}) => {
  const getPoint = (t: number) => {
    const u = 1 - t;
    return {
      x: u * u * start.x + 2 * u * t * control.x + t * t * end.x,
      y: u * u * start.y + 2 * u * t * control.y + t * t * end.y,
    };
  };

  const progress = ((frame * speed + delay) % 1 + 1) % 1;
  const point = getPoint(progress);
  const tail1 = getPoint(Math.max(0, progress - 0.018));
  const tail2 = getPoint(Math.max(0, progress - 0.036));
  const tail3 = getPoint(Math.max(0, progress - 0.054));

  return (
    <g>
      <circle cx={tail3.x} cy={tail3.y} r="3"
        fill={color} opacity="0.13" />
      <circle cx={tail2.x} cy={tail2.y} r="3.8"
        fill={color} opacity="0.24" filter="url(#electric-glow)" />
      <circle cx={tail1.x} cy={tail1.y} r="4.5"
        fill={color} opacity="0.38" filter="url(#electric-glow)" />
      <Electron
        x={point.x}
        y={point.y}
        delay={delay * 10}
        frame={frame}
        color={color}
      />
    </g>
  );
};

const CircuitBoard = ({ frame }: { frame: number }) => {
  const paths = [
    "M80 130 H210 V210 H300",
    "M80 370 H190 V290 H300",
    "M300 210 H430 V130 H520",
    "M300 290 H430 V370 H520",
    "M210 210 V290",
    "M430 130 V370",
  ];

  return (
    <svg viewBox="0 0 600 500" width="100%" height="100%">
      <Glow />
      <Background frame={frame} />

      {paths.map((d, i) => (
        <g key={i}>
          <path
            d={d}
            fill="none"
            stroke="#244C68"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={d}
            fill="none"
            stroke="url(#wire-gradient)"
            strokeWidth="3"
            strokeDasharray="14 12"
            strokeDashoffset={-frame * 2.5}
          />
        </g>
      ))}

      {[
        [80, 130], [210, 210], [300, 210],
        [80, 370], [190, 290], [300, 290],
        [520, 130], [430, 370], [520, 370],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="13" fill={C.cyan} opacity="0.12" />
          <circle cx={x} cy={y} r="5" fill={C.cyan} filter="url(#electric-glow)" />
        </g>
      ))}

      {Array.from({ length: 12 }, (_, i) => {
        const t = ((frame * 2 + i * 43) % 260) / 260;
        return (
          <Electron
            key={i}
            x={80 + t * 220}
            y={130 + (i % 2) * 240}
            frame={frame}
            delay={i}
          />
        );
      })}

      <rect x="245" y="190" width="110" height="120" rx="12"
        fill={C.panel} stroke={C.cyan} strokeWidth="3" />
      <text x="300" y="245" fill={C.white} textAnchor="middle"
        fontSize="25" fontWeight="bold">IC</text>
      <text x="300" y="275" fill={C.cyan} textAnchor="middle"
        fontSize="12" letterSpacing="3">PROCESSOR</text>
    </svg>
  );
};

const Resistor = ({ frame }: { frame: number }) => (
  <svg viewBox="0 0 600 500" width="100%" height="100%">
    <Glow />
    <Background frame={frame} />
    <path d="M70 250 H210 M390 250 H530" stroke={C.cyan}
      strokeWidth="7" strokeLinecap="round" />
    <path d="M210 250 L230 220 L260 280 L290 220 L320 280 L350 220 L370 250"
      fill="none" stroke={C.gold} strokeWidth="8" strokeLinejoin="round" />
    <path d="M210 250 H390" stroke={C.gold} strokeWidth="2"
      strokeDasharray="8 10" strokeDashoffset={-frame * 2} />
    <rect x="210" y="180" width="180" height="140" rx="18"
      fill={C.gold} opacity="0.06" stroke={C.gold} strokeWidth="2" />
    {Array.from({ length: 12 }, (_, i) => (
      <Electron key={i} x={75 + ((frame * 3 + i * 38) % 450)}
        y={250} frame={frame} delay={i} color={C.gold} />
    ))}
    <text x="300" y="130" fill={C.white} fontSize="28"
      textAnchor="middle" fontWeight="bold">RESISTANCE</text>
    <text x="300" y="390" fill={C.gold} fontSize="23"
      textAnchor="middle">R = V / I</text>
  </svg>
);

const Capacitor = ({ frame }: { frame: number }) => {
  const charge = Math.min(1, (frame % 180) / 110);
  const discharge = frame % 180 > 110;
  const level = discharge ? 1 - (frame % 180 - 110) / 70 : charge;

  return (
    <svg viewBox="0 0 600 500" width="100%" height="100%">
      <Glow />
      <Background frame={frame} />
      <path d="M80 250 H270 M330 250 H520" stroke={C.cyan} strokeWidth="7" />
      <path d="M270 165 V335 M330 165 V335" stroke={C.gold} strokeWidth="10" />
      <rect x="270" y={335 - 150 * level} width="60"
        height={150 * level} fill={C.cyan} opacity="0.18" />
      {Array.from({ length: 16 }, (_, i) => (
        <circle key={i} cx={285 + (i % 2) * 30}
          cy={175 + Math.floor(i / 2) * 18}
          r="5" fill={C.cyan} opacity={level * 0.9} />
      ))}
      <text x="300" y="100" fill={C.white} fontSize="28"
        textAnchor="middle" fontWeight="bold">CAPACITOR</text>
      <text x="300" y="405" fill={C.gold} fontSize="23"
        textAnchor="middle">{discharge ? "DISCHARGING" : "CHARGING"}</text>
      <rect x="160" y="440" width="280" height="8" rx="4"
        fill="#29445B" />
      <rect x="160" y="440" width={280 * level} height="8"
        rx="4" fill={C.cyan} />
    </svg>
  );
};

const Diode = ({ frame }: { frame: number }) => {
  const forward = Math.floor(frame / 150) % 2 === 0;

  return (
    <svg viewBox="0 0 600 500" width="100%" height="100%">
      <Glow />
      <Background frame={frame} />
      <path d="M80 250 H230 M370 250 H520" stroke={C.cyan} strokeWidth="7" />
      <path d="M230 170 L370 250 L230 330 Z"
        fill={forward ? C.green : "#23384B"}
        opacity="0.8" stroke={C.white} strokeWidth="4" />
      <path d="M370 165 V335" stroke={C.gold} strokeWidth="9" />
      {forward && Array.from({ length: 10 }, (_, i) => (
        <Electron key={i}
          x={100 + ((frame * 3 + i * 38) % 410)}
          y={250} frame={frame} delay={i} color={C.green} />
      ))}
      <text x="300" y="100" fill={C.white} fontSize="28"
        textAnchor="middle" fontWeight="bold">DIODE</text>
      <text x="300" y="405" fill={forward ? C.green : C.gold}
        fontSize="24" textAnchor="middle">
        {forward ? "FORWARD CONDUCTION" : "REVERSE BLOCKING"}
      </text>
    </svg>
  );
};

const Transistor = ({ frame }: { frame: number }) => {
  const gain = 1 + Math.abs(Math.sin(frame / 24)) * 5;

  return (
    <svg viewBox="0 0 600 500" width="100%" height="100%">
      <Glow />
      <Background frame={frame} />
      <circle cx="300" cy="250" r="105" fill={C.panel}
        stroke={C.cyan} strokeWidth="3" />
      <path d="M250 170 V330 M250 210 L355 145 M250 290 L355 355"
        stroke={C.white} strokeWidth="7" fill="none" />
      <path d="M100 250 H250" stroke={C.gold} strokeWidth="5" />
      <path d="M355 145 L470 90 M355 355 L470 410"
        stroke={C.cyan} strokeWidth="6" />
      <path d="M350 345 L355 355 L341 354" stroke={C.cyan}
        strokeWidth="5" fill="none" />
      <path d="M100 250 H250" stroke={C.gold} strokeWidth="3"
        strokeDasharray="7 10" strokeDashoffset={-frame * 2} />
      {Array.from({ length: 8 }, (_, i) => (
        <Electron key={i}
          x={355 + ((frame * gain + i * 22) % 110)}
          y={145 + ((i % 2) * 210)}
          frame={frame} delay={i} color={C.green} />
      ))}
      <text x="300" y="75" fill={C.white} fontSize="27"
        textAnchor="middle" fontWeight="bold">TRANSISTOR</text>
      <text x="300" y="465" fill={C.green} fontSize="23"
        textAnchor="middle">SIGNAL AMPLIFICATION</text>
    </svg>
  );
};

const OpAmp = ({ frame }: { frame: number }) => (
  <svg viewBox="0 0 600 500" width="100%" height="100%">
    <Glow />
    <Background frame={frame} />
    <path d="M230 150 L230 350 L420 250 Z"
      fill="#173650" stroke={C.cyan} strokeWidth="4" />
    <path d="M80 205 H230 M80 295 H230 M420 250 H520"
      stroke={C.white} strokeWidth="5" fill="none" />
    <path d="M230 205 L195 205 M195 295 H145 V390 H360 V300"
      stroke={C.gold} strokeWidth="4" fill="none" />
    <text x="245" y="215" fill={C.white} fontSize="24">+</text>
    <text x="245" y="305" fill={C.white} fontSize="24">−</text>
    <text x="320" y="260" fill={C.cyan} fontSize="32"
      textAnchor="middle">A</text>
    <path d="M80 205 H230" stroke={C.cyan} strokeWidth="3"
      strokeDasharray="10 8" strokeDashoffset={-frame * 2} />
    <path d="M420 250 H520" stroke={C.green} strokeWidth="5"
      strokeDasharray="12 9" strokeDashoffset={-frame * 3} />
    <text x="300" y="90" fill={C.white} fontSize="27"
      textAnchor="middle" fontWeight="bold">OPERATIONAL AMPLIFIER</text>
    <text x="300" y="455" fill={C.gold} fontSize="22"
      textAnchor="middle">INPUT · FEEDBACK · OUTPUT</text>
  </svg>
);

const Oscilloscope = ({ frame }: { frame: number }) => {
  const points = Array.from({ length: 100 }, (_, i) => {
    const x = 65 + i * 4.8;
    const y = 250 - Math.sin(i * 0.13 - frame * 0.08) *
      (75 + Math.sin(frame / 35) * 25);
    return `${i === 0 ? "M" : "L"}${x} ${y}`;
  }).join(" ");

  const secondWave = Array.from({ length: 100 }, (_, i) => {
    const x = 65 + i * 4.8;
    const y = 250 - Math.sin(i * 0.13 - frame * 0.08) * 35;
    return `${i === 0 ? "M" : "L"}${x} ${y}`;
  }).join(" ");

  return (
    <svg viewBox="0 0 600 500" width="100%" height="100%">
      <Glow />
      <Background frame={frame} />
      <rect x="45" y="90" width="510" height="320" rx="15"
        fill="#07121D" stroke="#31536B" strokeWidth="3" />
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={`M${65 + i * 48} 110 V390`}
          stroke="#29445A" strokeWidth="1" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M65 ${120 + i * 45} H535`}
          stroke="#29445A" strokeWidth="1" />
      ))}
      <path d={points} fill="none" stroke={C.cyan}
        strokeWidth="4" filter="url(#electric-glow)" />
      <path d={secondWave} fill="none" stroke={C.gold}
        strokeWidth="2.5" opacity="0.85" />
      <text x="300" y="65" fill={C.white} fontSize="25"
        textAnchor="middle" fontWeight="bold">SIGNAL ANALYSIS</text>
      <text x="300" y="455" fill={C.cyan} fontSize="20"
        textAnchor="middle">AMPLITUDE · FREQUENCY · PHASE</text>
    </svg>
  );
};


// 三极管外部结构：三个引脚依次出现
const Structure = ({ frame }: { frame: number }) => {
  const pulse = 0.7 + Math.sin(frame / 12) * 0.2;
  return (
    <svg viewBox="0 0 600 500" width="100%" height="100%">
      <Glow />
      <Background frame={frame} />
      <circle cx="300" cy="245" r="105" fill={C.panel}
        stroke={C.cyan} strokeWidth="3" />
      <path d="M255 170 V320 M255 205 L365 135 M255 285 L365 355"
        stroke={C.white} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M365 135 L465 75 M365 355 L465 415 M120 245 H255"
        stroke={C.gold} strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="255" cy="245" r="13" fill={C.cyan} opacity={pulse} />
      <text x="300" y="65" fill={C.white} fontSize="27"
        textAnchor="middle" fontWeight="bold">TRANSISTOR STRUCTURE</text>
      <text x="115" y="220" fill={C.gold} fontSize="20">BASE</text>
      <text x="430" y="65" fill={C.cyan} fontSize="19">COLLECTOR</text>
      <text x="430" y="450" fill={C.green} fontSize="19">EMITTER</text>
    </svg>
  );
};

// NPN半导体内部三层结构
const Semiconductor = ({ frame }: { frame: number }) => {
  const shift = (frame * 1.5) % 35;
  return (
    <svg viewBox="0 0 600 500" width="100%" height="100%">
      <Glow />
      <Background frame={frame} />
      <text x="300" y="75" fill={C.white} fontSize="28"
        textAnchor="middle" fontWeight="bold">NPN SEMICONDUCTOR</text>
      <rect x="105" y="145" width="390" height="75" rx="12"
        fill="#247D68" stroke={C.green} strokeWidth="3" />
      <rect x="105" y="220" width="390" height="95"
        fill="#A58BFF" opacity="0.85" stroke={C.purple} strokeWidth="3" />
      <rect x="105" y="315" width="390" height="75" rx="12"
        fill="#247D68" stroke={C.green} strokeWidth="3" />
      <g fill={C.white} fontSize="24" textAnchor="middle" fontWeight="bold">
        <text x="300" y="190">N · EMITTER</text>
        <text x="300" y="275">P · BASE</text>
        <text x="300" y="360">N · COLLECTOR</text>
      </g>
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={125 + ((i * 43 + shift) % 350)}
          cy={175 + (i % 3) * 85} r="5"
          fill={i % 2 ? C.gold : C.cyan}
          filter="url(#electric-glow)" />
      ))}
      <text x="300" y="445" fill={C.gold} fontSize="19"
        textAnchor="middle">THREE SEMICONDUCTOR REGIONS</text>
    </svg>
  );
};

// 载流子运动：电子向集电区运动
const ParticleFlow = ({ frame }: { frame: number }) => (
  <svg viewBox="0 0 600 500" width="100%" height="100%">
    <Glow />
    <Background frame={frame} />

    <rect x="75" y="170" width="450" height="160" rx="18"
      fill={C.panel} stroke={C.cyan} strokeWidth="2" />

    <path d="M75 220 H525 M75 280 H525"
      stroke="#35516A" strokeWidth="2" strokeDasharray="8 8" />

    {Array.from({ length: 18 }, (_, i) => {
      const color = i % 2 ? C.cyan : C.gold;

      if (i % 3 === 0) {
        return (
          <g key={i}>
            <PathParticle
              start={{ x: 90, y: 190 + (i % 5) * 28 }}
              control={{ x: 300, y: 130 + (i % 5) * 28 }}
              end={{ x: 510, y: 190 + (i % 5) * 28 }}
              frame={frame}
              delay={i / 18}
              speed={0.004}
              color={color}
            />
          </g>
        );
      }

      const x = 90 + ((frame * (1.5 + (i % 3) * 0.5) + i * 53) % 420);
      const y = 190 + (i % 5) * 28;

      return (
        <g key={i}>
          <Electron
            x={x}
            y={y}
            delay={i * 0.7}
            frame={frame}
            color={color}
          />
        </g>
      );
    })}

    <text x="300" y="100" fill={C.white} fontSize="27"
      textAnchor="middle" fontWeight="bold">CARRIER MOTION</text>

    <path d="M130 375 H470 M450 355 L470 375 L450 395"
      stroke={C.green} strokeWidth="5" fill="none" />

    <text x="300" y="435" fill={C.green} fontSize="20"
      textAnchor="middle">CHARGE CARRIERS IN MOTION</text>
  </svg>
);

// 小基极电流控制较大的集电极电流
const Amplification = ({ frame }: { frame: number }) => {
  const power = 0.5 + 0.5 * Math.sin(frame / 18);
  return (
    <svg viewBox="0 0 600 500" width="100%" height="100%">
      <Glow />
      <Background frame={frame} />
      <text x="300" y="75" fill={C.white} fontSize="27"
        textAnchor="middle" fontWeight="bold">CURRENT AMPLIFICATION</text>
      <rect x="65" y="155" width="155" height="150" rx="16"
        fill={C.panel} stroke={C.gold} strokeWidth="3" />
      <rect x="380" y="155" width="155" height="150" rx="16"
        fill={C.panel} stroke={C.green} strokeWidth="3" />
      <text x="142" y="195" fill={C.gold} fontSize="20"
        textAnchor="middle">BASE CURRENT</text>
      <text x="457" y="195" fill={C.green} fontSize="20"
        textAnchor="middle">COLLECTOR</text>
      <path d="M100 240 H185" stroke={C.gold}
        strokeWidth={2 + power * 3} strokeLinecap="round" />
      <path d={`M405 240 H510`} stroke={C.green}
        strokeWidth={5 + power * 15} strokeLinecap="round" />
      <path d="M220 230 H380 M355 210 L380 230 L355 250"
        stroke={C.cyan} strokeWidth="5" fill="none" />
      <text x="300" y="365" fill={C.cyan} fontSize="25"
        textAnchor="middle">SMALL INPUT → LARGE OUTPUT</text>
      <text x="300" y="420" fill={C.white} fontSize="21"
        textAnchor="middle">I C ≈ β × I B</text>
    </svg>
  );
};

// 三极管在电路中的动态工作场景
const CircuitScene = ({ frame }: { frame: number }) => {
  const offset = -(frame * 2.2);
  return (
    <svg viewBox="0 0 600 500" width="100%" height="100%">
      <Glow />
      <Background frame={frame} />
      <path d="M100 125 H300 V210 M300 290 V390 H500 V125 H300"
        fill="none" stroke="#31546D" strokeWidth="12"
        strokeLinejoin="round" />
      <path d="M100 125 H300 V210 M300 290 V390 H500 V125 H300"
        fill="none" stroke="url(#wire-gradient)" strokeWidth="3"
        strokeDasharray="12 12" strokeDashoffset={offset} />
      <circle cx="300" cy="250" r="58" fill={C.panel}
        stroke={C.cyan} strokeWidth="3" />
      <path d="M280 210 V290 M280 225 L330 195 M280 275 L330 305"
        stroke={C.white} strokeWidth="6" fill="none" />
      <path d="M100 125 H200" stroke={C.gold} strokeWidth="5"
        strokeDasharray="8 9" strokeDashoffset={offset} />
      {Array.from({ length: 7 }, (_, i) => (
        <Electron key={i}
          x={110 + ((frame * 2 + i * 55) % 390)}
          y={125} frame={frame} delay={i} color={C.green} />
      ))}
      <text x="300" y="70" fill={C.white} fontSize="27"
        textAnchor="middle" fontWeight="bold">TRANSISTOR CIRCUIT</text>
      <text x="300" y="455" fill={C.cyan} fontSize="20"
        textAnchor="middle">DYNAMIC CURRENT FLOW</text>
    </svg>
  );
};

const ElectricalVisualContent: React.FC<Props> = ({ scene, frame }) => {
  const description = [
    scene.headingZh,
    scene.headingEn,
    scene.visualDescription,
    ...(scene.keyElements ?? []),
  ].join(" ").toLowerCase();

  // 优先读取AI明确指定的动画类型
  switch (scene.animationType) {
    case "structure":
      return <Structure frame={frame} />;
    case "semiconductor":
      return <Semiconductor frame={frame} />;
    case "particles":
      return <ParticleFlow frame={frame} />;
    case "amplification":
      return <Amplification frame={frame} />;
    case "circuit":
      return <CircuitScene frame={frame} />;
    case "waveform":
      return <Oscilloscope frame={frame} />;
    case "transistor":
      return <Transistor frame={frame} />;
    case "diagram":
      return <CircuitBoard frame={frame} />;
    case "formula":
      return <Amplification frame={frame} />;
    case "comparison":
      return <Oscilloscope frame={frame} />;
    case "timeline":
      return <CircuitScene frame={frame} />;
    case "summary":
      return <Structure frame={frame} />;
  }

  // 未指定类型时，再根据内容判断
  if (/运算放大|运放|op.?amp/.test(description))
    return <OpAmp frame={frame} />;
  if (/波形|示波器|正弦|频率|waveform|oscilloscope/.test(description))
    return <Oscilloscope frame={frame} />;
  if (/半导体分层|npn|pnp|pn结内部/.test(description))
    return <Semiconductor frame={frame} />;
  if (/载流子|电子运动|空穴运动/.test(description))
    return <ParticleFlow frame={frame} />;
  if (/放大过程|电流放大|基极控制/.test(description))
    return <Amplification frame={frame} />;
  if (/电路板|pcb|芯片|集成电路/.test(description))
    return <CircuitBoard frame={frame} />;
  if (/电路|电流流动/.test(description))
    return <CircuitScene frame={frame} />;
  if (/三极管结构|引脚|集电极|发射极/.test(description))
    return <Structure frame={frame} />;
  if (/三极管|晶体管|transistor/.test(description))
    return <Transistor frame={frame} />;
  if (/二极管|diode/.test(description))
    return <Diode frame={frame} />;
  if (/电容|充电|放电|capacitor/.test(description))
    return <Capacitor frame={frame} />;
  if (/电阻|欧姆|resistor/.test(description))
    return <Resistor frame={frame} />;

  return <CircuitBoard frame={frame} />;
};


// 统一电影级镜头容器：所有电子元件动画共享
export const ElectricalVisual: React.FC<ElectricalVisualProps> = ({ scene, frame, durationFrames }) => {
  const safeFrame = Math.max(0, frame);
  const rawProgress = Math.min(safeFrame / Math.max(1, durationFrames), 1);

  // 镜头缓入缓出，避免机械匀速运动
  const progress = rawProgress * rawProgress * (3 - 2 * rawProgress);

  const sceneText = [
    scene.headingZh,
    scene.headingEn,
    scene.visualDescription,
    scene.animationType,
  ].filter(Boolean).join(" ").toLowerCase();

  const isPullBack =
    /summary|timeline|overview|总结|全貌|整体|回顾/.test(sceneText);

  const isMacro =
    /particle|semiconductor|transistor|diode|载流子|半导体|三极管|二极管|微观/.test(sceneText);

  // AI 没有提供镜头指令时，根据内容自动选择
  const cameraMove = scene.cameraMove ??
    (isPullBack ? "dolly-out" : isMacro ? "macro" : "dolly-in");

  // 镜头运动强度限制在 0 到 1
  const intensity = Math.max(
    0,
    Math.min(1, scene.cameraIntensity ?? 0.55)
  );

  // AI 控制镜头关注点
  const focusX = Math.max(
    0,
    Math.min(1, scene.cameraFocus?.x ?? 0.5)
  );

  const focusY = Math.max(
    0,
    Math.min(1, scene.cameraFocus?.y ?? 0.5)
  );

  // 不同镜头拥有独立的运动方式
  let scale = 1;
  let cameraX = 0;
  let cameraY = 0;
  let rotateX = 0;
  let rotateY = 0;

  switch (cameraMove) {
    case "dolly-in":
      scale = 1 + progress * 0.18 * intensity;
      cameraX = Math.sin(progress * Math.PI) * 8 * intensity;
      break;

    case "dolly-out":
      scale = 1 + (1 - progress) * 0.16 * intensity;
      cameraY = Math.sin(progress * Math.PI) * 5 * intensity;
      break;

    case "orbit":
      scale = 1 + 0.035 * intensity * Math.sin(progress * Math.PI);
      cameraX = Math.sin(progress * Math.PI * 2) * 24 * intensity;
      rotateY = Math.sin(progress * Math.PI * 2) * 5 * intensity;
      rotateX = Math.cos(progress * Math.PI * 2) * 2 * intensity;
      break;

    case "macro":
      scale = 1.08 + progress * 0.32 * intensity;
      cameraX = Math.sin(progress * Math.PI) * 10 * intensity;
      cameraY = Math.cos(progress * Math.PI) * 5 * intensity;
      break;

    case "tracking":
      scale = 1 + 0.06 * intensity;
      cameraX = (0.5 - progress) * 36 * intensity;
      cameraY = Math.sin(progress * Math.PI * 2) * 5 * intensity;
      break;

    case "pan-left":
      cameraX = -48 * progress * intensity;
      break;

    case "pan-right":
      cameraX = 48 * progress * intensity;
      break;

    case "static":
      break;
  }

  // 根据焦点位置调整镜头中心
  cameraX += (0.5 - focusX) * 24 * intensity * (scale - 1);
  cameraY += (0.5 - focusY) * 24 * intensity * (scale - 1);


  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        perspective: "1000px",
        transformStyle: "preserve-3d",
        isolation: "isolate",
        background: "#071321",
      }}
    >
      {/* 动态环境光背景 */}
      <div
        style={{
          position: "absolute",
          inset: "-12%",
          background: `
            radial-gradient(ellipse at 50% 45%,
              rgba(40, 145, 210, 0.20), transparent 58%),
            radial-gradient(ellipse at 15% 80%,
              rgba(55, 110, 255, 0.12), transparent 45%),
            radial-gradient(ellipse at 85% 20%,
              rgba(40, 230, 220, 0.10), transparent 42%)
          `,
          transform: `translate3d(${-cameraX * 0.3}px, ${-cameraY * 0.3}px, -30px) scale(1.08)`,
          pointerEvents: "none",
        }}
      />

      {/* 电影镜头主体 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `
            translate3d(${cameraX}px, ${cameraY}px, 0)
            rotateX(${rotateX}deg)
            rotateY(${rotateY}deg)
            scale(${scale})
          `,
          transformOrigin: `${focusX * 100}% ${focusY * 100}%`,
          transformStyle: "preserve-3d",
          filter: "drop-shadow(0 12px 28px rgba(0, 170, 255, 0.14))",
        }}
      >
        <ElectricalVisualContent scene={scene} frame={frame} />
      </div>

      {/* 前景暗角与镜头氛围 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: `
            radial-gradient(ellipse at center,
              transparent 48%, rgba(2, 9, 18, 0.34) 100%),
            linear-gradient(180deg,
              rgba(20, 90, 130, 0.05),
              transparent 30%,
              rgba(0, 0, 0, 0.10))
          `,
        }}
      />
    </div>
  );
};
