import React from "react";
import storyboard from "./generated/storyboard.json";
import { ElectricalVisual } from "./ElectricalVisual";
import { CinematicStage } from "./visual/CinematicStage";
import {
  ThreeKnowledgeScene,
  type ThreeSceneKind,
} from "./visual/ThreeKnowledgeScene";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const FPS = 30;

type Scene = (typeof storyboard.scenes)[number];

const CAMERA_MOVES = [
  "dolly-in",
  "dolly-out",
  "orbit",
  "macro",
  "tracking",
  "pan-left",
  "pan-right",
  "static",
] as const;

const isCameraMove = (
  value: unknown
): value is (typeof CAMERA_MOVES)[number] =>
  typeof value === "string" &&
  CAMERA_MOVES.some((cameraMove) => cameraMove === value);

const colors = {
  bg: "#091522",
  cyan: "#65E9FF",
  blue: "#438BFF",
  green: "#35D6A0",
  yellow: "#FFD166",
  white: "#FFFFFF",
  muted: "#D2E4F5",
};

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const totalFrames = storyboard.scenes.reduce(
  (sum, scene) => sum + scene.durationSec * FPS,
  0
);

const topicText = [storyboard.title, storyboard.titleEn, storyboard.topic].join(" ");

const isElectricalTopic =
  /电路|电学|电流|电压|电阻|电容|二极管|三极管|晶体管|放大器|放大电路|模电|电子技术|半导体|pcb|circuit|electrical|transistor|capacitor|diode|amplifier/i.test(
    topicText
  );

const detectThreeScene = (scene: Scene): ThreeSceneKind | null => {
  if (isElectricalTopic) return null;

  const text = [
    storyboard.title,
    storyboard.titleEn,
    storyboard.topic,
    scene.headingZh,
    scene.headingEn,
    scene.visualDescription,
    ...(scene.keyElements ?? []),
  ].join(" ");

  if (/黑洞|black[ -]?hole|事件视界|吸积盘/i.test(text)) return "black-hole";
  if (/原子|电子云|atomic structure|atom\b|原子核/i.test(text)) return "atom";
  if (/星球|行星|太阳系|宇宙|星系|分子|细胞|dna|银河|地球|月球|planet|galaxy|molecule|cell\b|solar system/i.test(text)) {
    return "generic";
  }

  return null;
};

const SceneVisual: React.FC<{
  scene: Scene;
  frame: number;
}> = ({ scene, frame }) => {
  const pulse = 0.75 + Math.sin(frame / 10) * 0.15;
  const rotation = frame * 0.7;
  const common = {
    fill: "none",
    stroke: colors.cyan,
    strokeWidth: 5,
    strokeLinecap: "round" as const,
  };

  switch (scene.animationType) {
    case "particles":
      return (
        <svg viewBox="0 0 600 500" width="100%" height="100%">
          {Array.from({ length: 28 }, (_, i) => {
            const x = 300 + Math.cos(i * 2.4 + frame / 20) * (65 + (i % 5) * 35);
            const y = 250 + Math.sin(i * 2.4 + frame / 20) * (65 + (i % 5) * 35);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={5 + (i % 4) * 2}
                fill={i % 2 ? colors.cyan : colors.green}
                opacity={0.45 + pulse * 0.5}
              />
            );
          })}
          <circle cx="300" cy="250" r="48" fill={colors.blue} opacity="0.8" />
        </svg>
      );

    case "formula":
      return (
        <div style={{ textAlign: "center", color: colors.white }}>
          <div style={{ fontSize: 64, fontWeight: 800, color: colors.cyan }}>
            {scene.keyElements.slice(0, 3).join("  ·  ")}
          </div>
          <div style={{ fontSize: 32, marginTop: 35, color: colors.yellow }}>
            {scene.visualDescription.slice(0, 65)}
          </div>
          <div
            style={{
              margin: "45px auto",
              width: 300,
              height: 5,
              background: colors.cyan,
              transform: `scaleX(${0.3 + pulse * 0.7})`,
            }}
          />
        </div>
      );

    case "comparison":
      return (
        <svg viewBox="0 0 600 500" width="100%" height="100%">
          <rect x="45" y="90" width="230" height="300" rx="24" fill="#183653" stroke={colors.cyan} strokeWidth="4" />
          <rect x="325" y="90" width="230" height="300" rx="24" fill="#193D37" stroke={colors.green} strokeWidth="4" />
          <text x="160" y="155" fill={colors.white} fontSize="24" textAnchor="middle">A</text>
          <text x="440" y="155" fill={colors.white} fontSize="24" textAnchor="middle">B</text>
          <path d="M160 205 L160 320 M115 260 L205 260" stroke={colors.cyan} strokeWidth="12" strokeLinecap="round" />
          <circle cx="440" cy="260" r={65 * pulse} fill={colors.green} opacity="0.8" />
          <path d="M280 245 L320 245 M305 230 L320 245 L305 260" stroke={colors.yellow} strokeWidth="6" fill="none" />
        </svg>
      );

    case "timeline":
      return (
        <svg viewBox="0 0 600 500" width="100%" height="100%">
          <path d="M80 250 H520" stroke={colors.cyan} strokeWidth="6" />
          {[0, 1, 2, 3].map((n) => (
            <g key={n}>
              <circle
                cx={100 + n * 130}
                cy="250"
                r={18 + (frame / 8 + n * 13) % 12}
                fill={colors.cyan}
              />
              <text x={100 + n * 130} y="310" fill={colors.white} fontSize="20" textAnchor="middle">
                {n + 1}
              </text>
            </g>
          ))}
        </svg>
      );

    case "diagram":
      return (
        <svg viewBox="0 0 600 500" width="100%" height="100%">
          <rect x="65" y="170" width="135" height="120" rx="18" fill="#15334B" stroke={colors.cyan} strokeWidth="4" />
          <rect x="400" y="170" width="135" height="120" rx="18" fill="#153C35" stroke={colors.green} strokeWidth="4" />
          <path d="M200 230 H400" stroke={colors.yellow} strokeWidth="7" strokeDasharray="16 12" strokeDashoffset={-frame * 2} />
          <circle cx="300" cy="230" r="28" fill={colors.blue} opacity={pulse} />
          <text x="132" y="240" textAnchor="middle" fill={colors.white} fontSize="22">A</text>
          <text x="467" y="240" textAnchor="middle" fill={colors.white} fontSize="22">B</text>
        </svg>
      );

    case "summary":
      return (
        <div style={{ textAlign: "center", color: colors.white }}>
          <div style={{ fontSize: 110, color: colors.green, opacity: pulse }}>✓</div>
          <div style={{ fontSize: 38, fontWeight: 800 }}>KEY TAKEAWAY</div>
          <div style={{ fontSize: 26, color: colors.muted, marginTop: 25 }}>
            {scene.keyElements.slice(0, 3).join("  ·  ")}
          </div>
        </div>
      );

    default:
      return (
        <svg viewBox="0 0 600 500" width="100%" height="100%">
          <circle
            cx="300"
            cy="250"
            r={100 + Math.sin(frame / 12) * 12}
            fill="#163B56"
            stroke={colors.cyan}
            strokeWidth="5"
          />
          <circle
            cx="300"
            cy="250"
            r="55"
            fill={colors.blue}
            opacity={pulse}
          />
          <ellipse
            cx="300"
            cy="250"
            rx="205"
            ry="85"
            transform={`rotate(${rotation} 300 250)`}
            {...common}
          />
          <circle cx="300" cy="165" r="12" fill={colors.yellow} />
        </svg>
      );
  }
};

const SceneCard: React.FC<{
  scene: Scene;
  index: number;
  startFrame: number;
}> = ({ scene, index, startFrame }) => {
  const frame = useCurrentFrame();
  const { width: compositionWidth } = useVideoConfig();
  const localFrame = frame - startFrame;
  const sceneFrames = scene.durationSec * FPS;
  const threeScene = detectThreeScene(scene);

  const opacity = interpolate(
    localFrame,
    [0, 12, sceneFrames - 12, sceneFrames],
    [0, 1, 1, 0],
    clamp
  );

  const subtitles =
    Array.isArray(scene.subtitles) && scene.subtitles.length > 0
      ? scene.subtitles
      : [{ zh: scene.headingZh ?? "", en: scene.headingEn ?? "" }];

  const safeLocalFrame = Math.max(0, Math.min(localFrame, sceneFrames - 1));
  const subtitleIndex = Math.min(
    subtitles.length - 1,
    Math.floor((safeLocalFrame / sceneFrames) * subtitles.length)
  );
  const subtitle = subtitles[subtitleIndex] ?? {
    zh: scene.headingZh ?? "",
    en: scene.headingEn ?? "",
  };

  return (
    <AbsoluteFill
      style={{
        opacity,
        padding: "95px 65px 130px",
        justifyContent: "center",
      }}
    >
      <div style={{ position: "absolute", top: 65, left: 65, right: 65 }}>
        <div style={{ color: colors.cyan, fontSize: 19, letterSpacing: 5 }}>
          KNOWLEDGE STUDIO · {String(index + 1).padStart(2, "0")}
        </div>
        <div style={{ color: colors.white, fontSize: 46, fontWeight: 900, marginTop: 20, textShadow: "0 0 22px rgba(101,233,255,0.22)" }}>
          {scene.headingZh}
        </div>
        <div style={{ color: colors.muted, fontSize: 22, marginTop: 10 }}>
          {scene.headingEn}
        </div>
      </div>

      <div
        style={{
          height: 610,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginTop: threeScene ? 35 : 80,
        }}
      >
        {threeScene ? (
          <CinematicStage
            frame={localFrame}
            durationFrames={sceneFrames}
            cameraMove={isCameraMove(scene.cameraMove) ? scene.cameraMove : "dolly-in"}
            intensity={typeof scene.cameraIntensity === "number" ? scene.cameraIntensity : 0.55}
            focusX={scene.cameraFocus?.x ?? 0.5}
            focusY={scene.cameraFocus?.y ?? 0.5}
          >
            <ThreeKnowledgeScene
              kind={threeScene}
              frame={localFrame}
              width={Math.max(320, compositionWidth - 130)}
              height={610}
            />
          </CinematicStage>
        ) : (
          <CinematicStage
            frame={localFrame}
            durationFrames={sceneFrames}
            cameraMove={
              isElectricalTopic
                ? "static"
                : isCameraMove(scene.cameraMove)
                  ? scene.cameraMove
                  : "dolly-in"
            }
            intensity={
              typeof scene.cameraIntensity === "number"
                ? scene.cameraIntensity
                : 0.55
            }
            focusX={scene.cameraFocus?.x ?? 0.5}
            focusY={scene.cameraFocus?.y ?? 0.5}
          >
            {isElectricalTopic ? (
              <ElectricalVisual
                scene={{
                  ...scene,
                  cameraMove: isCameraMove(scene.cameraMove)
                    ? scene.cameraMove
                    : undefined,
                }}
                frame={localFrame}
                durationFrames={sceneFrames}
              />
            ) : (
              <SceneVisual scene={scene} frame={localFrame} />
            )}
          </CinematicStage>
        )}
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 155,
          left: 55,
          right: 55,
          padding: "28px 25px",
          borderRadius: 22,
          background: "rgba(12,28,43,0.94)",
          border: `1px solid ${colors.cyan}77`,
          textAlign: "center",
        }}
      >
        <div style={{ color: colors.white, fontSize: 30, fontWeight: 800, lineHeight: 1.5 }}>
          {subtitle.zh}
        </div>
        <div style={{ color: colors.cyan, fontSize: 21, marginTop: 12, lineHeight: 1.5 }}>
          {subtitle.en}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const AutoKnowledge: React.FC = () => {
  const frame = useCurrentFrame();

  let startFrame = 0;
  const currentScenes = storyboard.scenes.map((scene, index) => {
    const currentStart = startFrame;
    startFrame += scene.durationSec * FPS;

    return (
      <SceneCard
        key={scene.id}
        scene={scene}
        index={index}
        startFrame={currentStart}
      />
    );
  });

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg }}>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 8,
          background: `linear-gradient(90deg, ${colors.cyan}, ${colors.blue}, ${colors.green})`,
          opacity: titleOpacity,
        }}
      />
      <AbsoluteFill>{currentScenes}</AbsoluteFill>
      <div
        style={{
          position: "absolute",
          bottom: 25,
          left: 0,
          right: 0,
          textAlign: "center",
          color: "#AFC7DD",
          fontSize: 17,
          letterSpacing: 4,
        }}
      >
        LEARN SCIENCE · EXPLORE THE WORLD
      </div>
    </AbsoluteFill>
  );
};

export const AUTO_DURATION = totalFrames;
