import React from "react";
import {
  AbsoluteFill,
  Composition,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { SemiconductorVideo } from "./semiconductor/SemiconductorVideo";
import {
  CINEMATIC_FPS,
  CINEMATIC_FRAMES,
  SemiconductorCinematic,
} from "./semiconductor/cinematic/CinematicVideo";
import { TOTAL_FRAMES as SEMICONDUCTOR_FRAMES } from "./generated/semiconductorTiming";
import {
  LITHOGRAPHY_FPS,
  LITHOGRAPHY_FRAMES,
  LithographyCinematic,
} from "./lithography/cinematic/LithographyVideo";
import { GPU_FPS, GPU_FRAMES, GpuCinematic } from "./gpu/cinematic/GpuVideo";
import { GPU_SHORTS_FPS, GPU_SHORTS_FRAMES, GpuShorts } from "./gpu/shorts/ShortsVideo";
import {
  LITHOGRAPHY_SHORTS_FPS,
  LITHOGRAPHY_SHORTS_FRAMES,
  LithographyShorts,
} from "./lithography/shorts/ShortsVideo";
import {
  BALL_FPS_EXPORT,
  BALL_FRAMES_EXPORT,
  BallCollision,
} from "./vibe/ball/BallCollision";
import {
  VIBE_KIT_FPS,
  VIBE_KIT_FRAMES,
  VibeKitShowcase,
} from "./vibe/VibeKitShowcase";
import {
  INFINITE_GEARS_FPS,
  INFINITE_GEARS_FRAMES,
  InfiniteGears,
} from "./vibe/gear/InfiniteGears";
import { FUTURE_FPS, TopicFilm, filmDuration } from "./future/Film";
import { FUTURE_FILMS } from "./future/films";
import { GPU_OPUS_DURATION, GPU_OPUS_FPS, GpuOpus15 } from "./gpu/opus/GpuOpus15";
import { GPU_OPUS90_DURATION, GPU_OPUS90_FPS, GpuOpus90 } from "./gpu/opus/GpuOpus90";
import { VibeCover } from "./covers/VibeCover";

const FPS = 30;
const DURATION = 45 * FPS;

const colors = {
  bg: "#101923",
  cyan: "#37D9F5",
  blue: "#438BFF",
  green: "#35D6A0",
  yellow: "#FFD166",
  white: "#F4F7FC",
  muted: "#9EADBF",
};

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const fade = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, start + 18, end - 18, end], [0, 1, 1, 0], clamp);

const circuitPoint = (progress: number) => {
  const p = ((progress % 1) + 1) % 1;
  const length = 740 * 2 + 220 * 2;
  let d = p * length;

  if (d < 740) return { x: 80 + d, y: 300 };
  d -= 740;
  if (d < 220) return { x: 820, y: 300 + d };
  d -= 220;
  if (d < 740) return { x: 820 - d, y: 520 };
  d -= 740;
  return { x: 80, y: 520 - d };
};

const Resistor = ({
  x,
  color,
  label,
  active,
}: {
  x: number;
  color: string;
  label: string;
  active: boolean;
}) => (
  <g>
    {active && (
      <rect
        x={x - 8}
        y={263}
        width={116}
        height={74}
        rx={16}
        fill={color}
        opacity={0.15}
      />
    )}
    <path
      d={`M ${x} 300 l 10 -20 12 40 12 -40 12 40 12 -40 12 40 12 -20`}
      fill="none"
      stroke={color}
      strokeWidth={active ? 9 : 6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <text
      x={x + 45}
      y={248}
      fill={color}
      fontSize={25}
      textAnchor="middle"
      fontWeight="bold"
    >
      {label}
    </text>
  </g>
);

const Circuit = ({ frame }: { frame: number }) => {
  const particleCount = 15;

  return (
    <svg viewBox="0 0 900 700" width="100%">
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Main wires */}
      <g
        stroke="#A8BBCB"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M80 300 H170 M270 300 H370 M470 300 H570 M670 300 H820" />
        <path d="M820 300 V520" />
        <path d="M80 520 H375 M525 520 H820" />
        <path d="M80 520 V300" />
      </g>

      {/* Three resistors */}
      <Resistor x={170} color={colors.blue} label="6Ω" active={frame < 360} />
      <Resistor x={370} color={colors.green} label="6Ω" active={frame >= 360 && frame < 520} />
      <Resistor x={570} color={colors.yellow} label="6Ω" active={frame >= 520} />

      {/* Battery */}
      <g stroke={colors.cyan} strokeWidth={9} strokeLinecap="round">
        <path d="M390 475 V565 M425 495 V545 M475 495 V545 M510 475 V565" />
      </g>
      <text x="400" y="445" fill={colors.green} fontSize="27" textAnchor="middle">+</text>
      <text x="500" y="445" fill={colors.yellow} fontSize="27" textAnchor="middle">−</text>
      <text x="450" y="620" fill={colors.cyan} fontSize="32" textAnchor="middle" fontWeight="bold">
        36V BATTERY
      </text>

      {/* Connection nodes */}
      {[80, 170, 270, 370, 470, 570, 670, 820].map((x) => (
        <circle key={x} cx={x} cy="300" r="8" fill={colors.white} />
      ))}

      {/* Moving current particles */}
      {Array.from({ length: particleCount }, (_, i) => {
        const progress = (frame / 150 + i / particleCount) % 1;
        const point = circuitPoint(progress);
        return (
          <circle
            key={i}
            cx={point.x}
            cy={point.y}
            r={i % 3 === 0 ? 8 : 5}
            fill={colors.cyan}
            opacity={0.35 + (i % 3) * 0.2}
            filter="url(#glow)"
          />
        );
      })}

      <text x="450" y="690" fill={colors.muted} fontSize="19" textAnchor="middle">
        CONVENTIONAL CURRENT : + TO -
      </text>
    </svg>
  );
};

const KnowledgeAnimation: React.FC = () => {
  const frame = useCurrentFrame();
  const sceneOne = fade(frame, 130, 500);
  const sceneTwo = fade(frame, 470, 850);
  const sceneThree = fade(frame, 820, 1120);
  const summary = fade(frame, 1090, 1350);


  const formulaProgress = interpolate(frame, [680, 850], [0, 1], clamp);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.bg,
        color: colors.white,
        fontFamily: "Arial, sans-serif",
        backgroundImage:
          "linear-gradient(rgba(120,160,190,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(120,160,190,0.055) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        padding: "90px 65px",
      }}
    >
      {/* Header */}
      <div style={{ textAlign: "center", marginTop: 40 }}>
        <div
          style={{
            color: colors.cyan,
            fontSize: 22,
            letterSpacing: 7,
            fontWeight: 700,
          }}
        >
          AI KNOWLEDGE STUDIO
        </div>

        <div style={{ fontSize: 58, fontWeight: 800, marginTop: 35 }}>
          HOW DOES
        </div>
        <div style={{ fontSize: 76, fontWeight: 900, color: colors.cyan }}>
          ELECTRICITY
        </div>
        <div style={{ fontSize: 58, fontWeight: 800 }}>
          FLOW?
        </div>

        <div style={{ fontSize: 28, color: colors.muted, marginTop: 20 }}>
          电流究竟是如何流动的？
        </div>
      </div>

      {/* Circuit diagram */}
      <div
        style={{
          position: "absolute",
          top: 610,
          left: 20,
          right: 20,
          opacity: frame > 80 ? 1 : 0,
        }}
      >
        <Circuit frame={frame} />
      </div>

      {/* Scene one */}
      <div
        style={{
          position: "absolute",
          top: 1250,
          left: 75,
          right: 75,
          opacity: sceneOne,
          transform: `translateY(${interpolate(sceneOne, [0, 1], [20, 0])}px)`,
        }}
      >
        <div style={{ color: colors.cyan, fontSize: 35, fontWeight: 800 }}>
          01 / THE CIRCUIT
        </div>
        <div style={{ fontSize: 37, fontWeight: 700, marginTop: 20 }}>
          A closed path is required.
        </div>
        <div style={{ color: colors.muted, fontSize: 29, marginTop: 12 }}>
          电流需要在闭合回路中持续流动。
        </div>
      </div>

      {/* Scene two */}
      <div
        style={{
          position: "absolute",
          top: 1250,
          left: 75,
          right: 75,
          opacity: sceneTwo,
        }}
      >
        <div style={{ color: colors.green, fontSize: 35, fontWeight: 800 }}>
          02 / OHM'S LAW
        </div>
        <div style={{ fontSize: 42, fontWeight: 800, marginTop: 24 }}>
          I = V / R
        </div>
        <div style={{ color: colors.muted, fontSize: 29, marginTop: 15 }}>
          电流 = 电压 ÷ 总电阻
        </div>
      </div>

      {/* Scene three */}
      <div
        style={{
          position: "absolute",
          top: 1250,
          left: 75,
          right: 75,
          opacity: sceneThree,
        }}
      >
        <div style={{ color: colors.yellow, fontSize: 35, fontWeight: 800 }}>
          03 / CALCULATION
        </div>
        <div style={{ fontSize: 37, fontWeight: 700, marginTop: 20 }}>
          36 ÷ (6 + 6 + 6)
        </div>
        <div style={{ color: colors.cyan, fontSize: 48, fontWeight: 900, marginTop: 20 }}>
          = {Math.round(2 * formulaProgress * 10) / 10} A
        </div>
        <div style={{ color: colors.muted, fontSize: 28, marginTop: 12 }}>
          三个电阻串联，总电阻为 18Ω。
        </div>
      </div>

      {/* Summary */}
      <div
        style={{
          position: "absolute",
          top: 1230,
          left: 65,
          right: 65,
          textAlign: "center",
          opacity: summary,
        }}
      >
        <div style={{ fontSize: 34, color: colors.cyan, fontWeight: 800 }}>
          FINAL ANSWER
        </div>
        <div style={{ fontSize: 88, fontWeight: 900, marginTop: 25 }}>
          2 AMPERE
        </div>
        <div style={{ fontSize: 39, color: colors.green, marginTop: 20 }}>
          电路总电流：2 安培
        </div>
        <div style={{ color: colors.muted, fontSize: 25, marginTop: 35 }}>
          VOLTAGE 36V · RESISTANCE 18Ω
        </div>
      </div>

      {/* Bottom subtitle */}
      <div
        style={{
          position: "absolute",
          bottom: 105,
          left: 55,
          right: 55,
          borderTop: `2px solid ${colors.cyan}66`,
          paddingTop: 22,
          textAlign: "center",
          fontSize: 23,
          color: colors.muted,
        }}
      >
        LEARN SCIENCE · EXPLORE THE WORLD
      </div>

      {/* Progress bar */}
      <div
        style={{
          position: "absolute",
          bottom: 65,
          left: 65,
          right: 65,
          height: 5,
          backgroundColor: "#344453",
          borderRadius: 10,
        }}
      >
        <div
          style={{
            width: `${(frame / (DURATION - 1)) * 100}%`,
            height: "100%",
            backgroundColor: colors.cyan,
            borderRadius: 10,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="KnowledgeCircuit"
        component={KnowledgeAnimation}
        durationInFrames={DURATION}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="SemiconductorKnowledge"
        component={SemiconductorVideo}
        durationInFrames={SEMICONDUCTOR_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SemiconductorCinematic"
        component={SemiconductorCinematic}
        durationInFrames={CINEMATIC_FRAMES}
        fps={CINEMATIC_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="LithographyCinematic"
        component={LithographyCinematic}
        durationInFrames={LITHOGRAPHY_FRAMES}
        fps={LITHOGRAPHY_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="GpuCinematic"
        component={GpuCinematic}
        durationInFrames={GPU_FRAMES}
        fps={GPU_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="GpuShorts"
        component={GpuShorts}
        durationInFrames={GPU_SHORTS_FRAMES}
        fps={GPU_SHORTS_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="LithographyShorts"
        component={LithographyShorts}
        durationInFrames={LITHOGRAPHY_SHORTS_FRAMES}
        fps={LITHOGRAPHY_SHORTS_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="BallCollision"
        component={BallCollision}
        durationInFrames={BALL_FRAMES_EXPORT}
        fps={BALL_FPS_EXPORT}
        width={1080}
        height={1920}
      />
      <Composition
        id="VibeMotionKit"
        component={VibeKitShowcase}
        durationInFrames={VIBE_KIT_FRAMES}
        fps={VIBE_KIT_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="InfiniteGears"
        component={InfiniteGears}
        durationInFrames={INFINITE_GEARS_FRAMES}
        fps={INFINITE_GEARS_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="GpuOpus15"
        component={GpuOpus15}
        durationInFrames={GPU_OPUS_DURATION}
        fps={GPU_OPUS_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="GpuOpus90"
        component={GpuOpus90}
        durationInFrames={GPU_OPUS90_DURATION}
        fps={GPU_OPUS90_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="VibeCover"
        component={VibeCover}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          code: "EP.01",
          slug: "attention",
          titleZh: "注意力机制",
          titleEn: "ATTENTION",
          tagline: "让每个词，看见句子里的所有词",
          tags: "TRANSFORMER · ATTENTION",
        }}
      />
      {FUTURE_FILMS.map((film) => (
        <Composition
          key={film.id}
          id={film.id}
          component={TopicFilm}
          durationInFrames={filmDuration(film)}
          fps={FUTURE_FPS}
          width={1080}
          height={1920}
          defaultProps={{ film }}
        />
      ))}
    </>
  );
};
