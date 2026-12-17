import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { progress, tr } from "../gpu/cinematic/theme";
import { useLithoFonts } from "../lithography/shorts/fonts";
import {
  VibeAurora,
  VibeCard,
  VibeEndCard,
  VibeGrain,
  VibeHud,
  VibeIntro,
  VibeSubtitles,
  VibeTransition,
  VIBE,
} from "./VibeKit";

export const VIBE_KIT_FPS = 30;
export const VIBE_KIT_FRAMES = 300;

/** Vibe Motion Kit 展示样片：片头 / 卡片 / 转场 / 字幕 / 片尾 一套可复用动效 */
export const VibeKitShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  const fontsReady = useLithoFonts();
  const fadeIn = progress(frame, 0, 10);

  const introOut = 1 - progress(frame, 70, 84);
  const card1In = progress(frame, 92, 104) * (1 - progress(frame, 168, 182));
  const card2In = progress(frame, 176, 188) * (1 - progress(frame, 252, 266));
  const endIn = progress(frame, 268, 282);

  const sub1 = Math.min(tr(frame, 96, 110, 0, 1), 1 - progress(frame, 168, 180));
  const sub2 = Math.min(tr(frame, 182, 196, 0, 1), 1 - progress(frame, 252, 264));

  if (!fontsReady) {
    return <AbsoluteFill style={{ background: VIBE.bg }} />;
  }

  return (
    <AbsoluteFill style={{ background: VIBE.bg, overflow: "hidden" }}>
      <VibeAurora frame={frame} accent={VIBE.violet} accent2={VIBE.cyan} />
      <VibeGrain frame={frame} opacity={0.06} />

      {/* 背景大字水印：给画面纵深 */}
      <div
        style={{
          position: "absolute",
          left: -40,
          top: 980,
          fontFamily: '"JetBrains Mono", monospace',
          fontWeight: 500,
          fontSize: 210,
          letterSpacing: 10,
          color: "rgba(155,140,255,0.038)",
          transform: `translateX(${-((frame * 1.2) % 400)}px)`,
          whiteSpace: "nowrap",
        }}
      >
        VIBE · CODE · MOTION · VIBE · CODE
      </div>

      <div style={{ opacity: introOut }}>
        <VibeIntro
          frame={frame}
          dur={84}
          kicker="VIBE CODING · MOTION KIT"
          title={"用感觉\n写代码"}
          subtitle="INTRO · GLASS CARDS · TRANSITIONS · SUBTITLES · END CARD"
          accent={VIBE.violet}
        />
      </div>

      <VibeTransition frame={frame - 74} dur={26} color={VIBE.violet} />
      <VibeTransition frame={frame - 256} dur={26} color={VIBE.cyan} />

      {/* 卡片 01 */}
      <div style={{ position: "absolute", left: 72, top: 560, opacity: card1In }}>
        <div style={{ transform: `rotate(${(1 - card1In) * 2.5}deg)`, transformOrigin: "50% 100%" }}>
          <VibeCard
            frame={frame - 92}
            dur={88}
            kicker="01 / GLASS UI CARD"
            title="玻璃拟态数据卡"
            body={"流光描边 · 分行动效 · 玻璃模糊\n任意替换 kicker / title / body 即可复用"}
            accent={VIBE.violet}
          />
        </div>
      </div>

      {/* 卡片 02 */}
      <div style={{ position: "absolute", left: 72, top: 560, opacity: card2In }}>
        <div style={{ transform: `rotate(${-(1 - card2In) * 2.5}deg)`, transformOrigin: "50% 100%" }}>
          <VibeCard
            frame={frame - 176}
            dur={88}
            kicker="02 / TRANSITION PACK"
            title="切片故障转场"
            body={"斜向光刃 + 三段错位切片 + 白闪\n适合章节切换与短视频钩子"}
            accent={VIBE.cyan}
          />
        </div>
      </div>

      <VibeSubtitles
        zh="转场、卡片、字幕、片头 —— 一套可复用动效"
        en="REUSABLE TRANSITIONS · CARDS · SUBTITLES · INTRO"
        opacity={sub1}
        accent={VIBE.violet}
      />
      <VibeSubtitles
        zh="竖屏 9:16 · 30fps · 纯代码确定性渲染"
        en="VERTICAL 9:16 · 30FPS · DETERMINISTIC RENDERING"
        opacity={sub2}
        accent={VIBE.cyan}
      />

      <div style={{ opacity: endIn }}>
        <VibeEndCard
          frame={frame - 268}
          dur={32}
          title="VIBE MOTION KIT"
          subtitle="REUSABLE TRANSITIONS & MOTION"
          tag="AI KNOWLEDGE STUDIO · VIBE MOTION LAB"
          accent={VIBE.violet}
        />
      </div>

      <VibeHud frame={frame} total={VIBE_KIT_FRAMES} label="VIBE MOTION KIT · 2026" right="9:16 · 30FPS" accent={VIBE.violet} />

      <AbsoluteFill style={{ background: "#04050A", opacity: 1 - fadeIn, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
