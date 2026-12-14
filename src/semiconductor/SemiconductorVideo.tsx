import React from "react";
import {
  AbsoluteFill,
  Audio,
  Series,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { SCENES, TOTAL_FRAMES } from "../generated/semiconductorTiming";
import { SemiconductorVisual } from "./SemiconductorVisual";

const FONT = '"Hiragino Sans GB", "PingFang SC", "Heiti SC", "Microsoft YaHei", sans-serif';

const C = {
  bg: "#061220",
  cyan: "#68F0FF",
  blue: "#438BFF",
  green: "#40E0B0",
  gold: "#FFD783",
  white: "#FFFFFF",
  muted: "#9FB6CC",
};

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const CAMERA: Record<number, { move: string; intensity: number }> = {
  1: { move: "dolly-in", intensity: 0.55 },
  2: { move: "macro", intensity: 0.5 },
  3: { move: "pan-right", intensity: 0.35 },
  4: { move: "dolly-in", intensity: 0.42 },
  5: { move: "orbit", intensity: 0.35 },
  6: { move: "dolly-out", intensity: 0.5 },
};

const FACTS: Record<number, string[]> = {
  1: ["导电性介于导体与绝缘体", "最常见：硅 Si", "现代芯片的基石"],
  2: ["价带 / 禁带 / 导带", "硅禁带 ≈ 1.1 eV", "跃迁需要能量"],
  3: ["掺磷 → N 型", "掺硼 → P 型", "载流子浓度可调"],
  4: ["耗尽层形成势垒", "硅内建电势 ≈ 0.7 V", "电流单向通过"],
  5: ["MOSFET：电压控开关", "10¹⁰+ 晶体管每芯片", "开关速度以纳秒计"],
  6: ["硅来自石英砂", "主流晶圆 300 mm", "从沙粒到芯片"],
};

const CHAPTERS = ["半导体", "能带", "掺杂", "PN 结", "芯片", "一粒沙"];

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(120% 70% at 50% -10%, #123a57 0%, #0a1b2c 45%, #061220 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(120,170,210,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(120,170,210,0.055) 1px, transparent 1px)",
          backgroundSize: "54px 54px",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 70% 40% at 50% 30%, rgba(104,240,255,0.10), transparent 70%)",
        }}
      />
      {Array.from({ length: 26 }, (_, i) => {
        const x = ((i * 137) % 1080) + Math.sin(frame / 40 + i) * 18;
        const y = ((i * 211 + frame * 0.6) % 1920);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: i % 4 === 0 ? 3 : 2,
              height: i % 4 === 0 ? 3 : 2,
              borderRadius: "50%",
              background: C.cyan,
              opacity: 0.12 + Math.abs(Math.sin(frame / 30 + i)) * 0.25,
            }}
          />
        );
      })}
    </>
  );
};

type Scene = (typeof SCENES)[number];

const SceneCard: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const dur = scene.durationFrames;
  const p = frame / Math.max(1, dur - 1);

  const opacity = interpolate(frame, [0, 14, dur - 14, dur], [0, 1, 1, 0], clamp);
  const cam = CAMERA[scene.id] ?? { move: "static", intensity: 0 };
  const k = cam.intensity;

  let scale = 1;
  let tx = 0;
  let ty = 0;
  switch (cam.move) {
    case "dolly-in":
      scale = 1 + 0.05 * k * p;
      break;
    case "dolly-out":
      scale = 1 + 0.05 * k * (1 - p);
      break;
    case "macro":
      scale = 1.04 + 0.04 * k * p;
      break;
    case "pan-right":
      tx = (0.5 - p) * 46 * k;
      break;
    case "pan-left":
      tx = (p - 0.5) * 46 * k;
      break;
    case "tracking":
      ty = (p - 0.5) * 30 * k;
      break;
    case "orbit":
      tx = Math.sin(p * Math.PI) * 30 * k;
      scale = 1 + 0.03 * k * p;
      break;
    default:
      break;
  }

  const activeIndex = frame < scene.zhFrames / 2 ? 0 : 1;
  const sub = scene.subtitles[activeIndex];
  const other = scene.subtitles[1 - activeIndex];
  const facts = FACTS[scene.id] ?? [];

  return (
    <AbsoluteFill style={{ opacity, fontFamily: FONT }}>
      <Sequence from={0} durationInFrames={scene.zhFrames}>
        <Audio src={staticFile(scene.zhAudio)} />
      </Sequence>

      {/* 顶部标题 */}
      <div style={{ position: "absolute", top: 66, left: 65, right: 65 }}>
        <div style={{ color: C.cyan, fontSize: 18, letterSpacing: 6, fontWeight: 700 }}>
          SEMICONDUCTOR · {String(index + 1).padStart(2, "0")} / {String(SCENES.length).padStart(2, "0")}
        </div>
        <div
          style={{
            color: C.white,
            fontSize: 46,
            fontWeight: 900,
            marginTop: 16,
            letterSpacing: 1,
            textShadow: "0 0 26px rgba(104,240,255,0.24)",
          }}
        >
          {scene.headingZh}
        </div>
        <div style={{ color: C.muted, fontSize: 21, marginTop: 10 }}>{scene.headingEn}</div>
      </div>

      {/* 视觉区 */}
      <div
        style={{
          position: "absolute",
          top: 268,
          left: 40,
          right: 40,
          height: 640,
          transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
          transformOrigin: "50% 50%",
        }}
      >
        <SemiconductorVisual sceneId={scene.id} frame={frame} />
      </div>

      {/* 要点 */}
      <div
        style={{
          position: "absolute",
          top: 968,
          left: 55,
          right: 55,
          display: "flex",
          gap: 14,
          opacity: interpolate(frame, [16, 34], [0, 1], clamp),
        }}
      >
        {facts.map((f) => (
          <div
            key={f}
            style={{
              flex: 1,
              padding: "16px 14px",
              borderRadius: 14,
              background: "rgba(16,38,59,0.75)",
              border: "1px solid rgba(104,240,255,0.28)",
              color: "#CFE6F7",
              fontSize: 18,
              textAlign: "center",
              lineHeight: 1.35,
            }}
          >
            {f}
          </div>
        ))}
      </div>

      {/* 字幕 */}
      <div
        style={{
          position: "absolute",
          top: 1096,
          left: 55,
          right: 55,
          padding: "26px 24px",
          borderRadius: 22,
          background: "rgba(10,24,38,0.92)",
          border: "1px solid rgba(104,240,255,0.42)",
          boxShadow: "0 18px 50px rgba(0,0,0,0.45)",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 31,
            fontWeight: 800,
            lineHeight: 1.45,
            color: C.white,
            transition: "none",
          }}
        >
          {sub.zh}
        </div>
        <div
          style={{
            fontSize: 20,
            marginTop: 12,
            lineHeight: 1.45,
            color: "rgba(104,240,255,0.78)",
            fontWeight: 500,
          }}
        >
          {sub.en}
        </div>
        <div
          style={{
            marginTop: 10,
            fontSize: 15,
            color: "rgba(159,182,204,0.5)",
          }}
        >
          {other.zh} · {other.en}
        </div>
      </div>

      {/* 章节导航 */}
      <div
        style={{
          position: "absolute",
          top: 1418,
          left: 55,
          right: 55,
          display: "flex",
          gap: 10,
          opacity: interpolate(frame, [20, 38], [0, 1], clamp),
        }}
      >
        {CHAPTERS.map((c, i) => {
          const active = i === index;
          return (
            <div
              key={c}
              style={{
                flex: 1,
                padding: "10px 0 12px",
                borderRadius: 12,
                textAlign: "center",
                fontSize: 17,
                letterSpacing: 1,
                background: active ? "rgba(104,240,255,0.14)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${
                  active ? "rgba(104,240,255,0.55)" : "rgba(159,182,204,0.16)"
                }`,
                color: active ? C.cyan : "rgba(159,182,204,0.55)",
              }}
            >
              <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 2 }}>
                {String(i + 1).padStart(2, "0")}
              </div>
              {c}
            </div>
          );
        })}
      </div>

      {/* 巨型水印数字 */}
      <div
        style={{
          position: "absolute",
          right: 20,
          bottom: 90,
          fontFamily: "Arial Black, Arial, sans-serif",
          fontSize: 420,
          fontWeight: 900,
          color: "rgba(104,240,255,0.055)",
          lineHeight: 1,
          letterSpacing: -10,
        }}
      >
        {String(index + 1).padStart(2, "0")}
      </div>
    </AbsoluteFill>
  );
};

export const SemiconductorVideo: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily: FONT }}>
      <Background />

      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 8,
          background: `linear-gradient(90deg, ${C.cyan}, ${C.blue}, ${C.green})`,
        }}
      />

      <Series>
        {SCENES.map((scene, index) => (
          <Series.Sequence key={scene.id} durationInFrames={scene.durationFrames}>
            <SceneCard scene={scene} index={index} />
          </Series.Sequence>
        ))}
      </Series>

      <div
        style={{
          position: "absolute",
          bottom: 30,
          left: 0,
          right: 0,
          textAlign: "center",
          color: "#7E97AE",
          fontSize: 16,
          letterSpacing: 4,
        }}
      >
        LEARN SCIENCE · EXPLORE THE WORLD
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 62,
          left: 65,
          right: 65,
          height: 4,
          borderRadius: 4,
          background: "rgba(52,68,83,0.9)",
        }}
      >
        <div
          style={{
            width: `${(frame / (TOTAL_FRAMES - 1)) * 100}%`,
            height: "100%",
            borderRadius: 4,
            background: `linear-gradient(90deg, ${C.cyan}, ${C.blue})`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
