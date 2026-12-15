import React from "react";
import {
  AbsoluteFill,
  Img,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { SCENES, TOTAL_FRAMES } from "../../generated/semiconductorCinematicTiming";
import { Shot1Grain } from "./Shot1Grain";
import { Shot2Ingot } from "./Shot2Ingot";
import { Shot3Lattice } from "./Shot3Lattice";
import { Shot4Bands } from "./Shot4Bands";
import { Shot5Doping } from "./Shot5Doping";
import { Shot6Junction } from "./Shot6Junction";
import { Shot7Chip } from "./Shot7Chip";
import {
  FONT_SANS,
  FONT_SERIF,
  FRAME_H,
  FRAME_TOP,
  H,
  W,
  clampOpt,
  easeOut,
  tr,
} from "./theme";

const FPS = 30;
const OVERLAP = 12;
const END_CARD = 96;

type Scene = (typeof SCENES)[number];

const SHOTS: Record<number, React.FC<{ frame: number; dur: number }>> = {
  1: Shot1Grain,
  2: Shot2Ingot,
  3: Shot3Lattice,
  4: Shot4Bands,
  5: Shot5Doping,
  6: Shot6Junction,
  7: Shot7Chip,
};

const ShotBody: React.FC<{ scene: Scene; index: number; dur: number }> = ({ scene, index, dur }) => {
  const frame = useCurrentFrame();
  const inF = index === 0 ? 34 : 9;
  const opacity = interpolate(frame, [0, inF, dur - 16, dur], [0, 1, 1, 0], clampOpt);
  const Shot = SHOTS[scene.id];

  return (
    <AbsoluteFill style={{ opacity }}>
      <Shot frame={frame} dur={dur} />
    </AbsoluteFill>
  );
};

const Grain: React.FC<{ frame: number }> = ({ frame }) => {
  const tileSize = 480;
  const ox = (frame * 37) % tileSize;
  const oy = (frame * 53) % tileSize;
  const columns = Math.ceil(W / tileSize) + 1;
  const rows = Math.ceil(H / tileSize) + 1;

  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        mixBlendMode: "overlay",
        opacity: 0.11,
        pointerEvents: "none",
      }}
    >
      {Array.from({ length: columns * rows }, (_, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);
        return (
          <Img
            key={index}
            src={staticFile("textures/grain.png")}
            style={{
              position: "absolute",
              left: column * tileSize - ox,
              top: row * tileSize - oy,
              width: tileSize,
              height: tileSize,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Subtitles: React.FC<{ frame: number }> = ({ frame }) => {
  const active = SCENES.flatMap((scene) =>
    scene.subtitles.map((sub) => ({
      key: `${scene.id}-${sub.startFrame}`,
      start: scene.startFrame + sub.startFrame,
      end: scene.startFrame + sub.endFrame,
      zh: sub.zh,
      en: sub.en,
    })),
  ).find((s) => frame >= s.start - 6 && frame <= s.end + 10);

  if (!active) return null;

  const opacity = interpolate(
    frame,
    [active.start - 6, active.start + 8, active.end - 6, active.end + 10],
    [0, 1, 1, 0],
    clampOpt,
  );
  const lift = tr(frame, active.start - 6, active.start + 14, 9, 0, easeOut);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 44,
        textAlign: "center",
        opacity,
        transform: `translateY(${lift}px)`,
        padding: "0 160px",
      }}
    >
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: 38,
          fontWeight: 400,
          letterSpacing: 1.4,
          color: "rgba(255,255,255,0.95)",
          textShadow: "0 2px 18px rgba(0,0,0,0.85), 0 0 42px rgba(0,0,0,0.6)",
        }}
      >
        {active.zh}
      </div>
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: 19,
          fontWeight: 400,
          letterSpacing: 2.4,
          color: "rgba(196,214,228,0.72)",
          marginTop: 11,
          textShadow: "0 2px 14px rgba(0,0,0,0.9)",
        }}
      >
        {active.en}
      </div>
    </div>
  );
};

const ChapterMark: React.FC<{ frame: number }> = ({ frame }) => {
  const current = SCENES.find(
    (s) => frame >= s.startFrame && frame < s.startFrame + s.durationFrames,
  );
  if (!current) return null;
  const local = frame - current.startFrame;
  const opacity = interpolate(local, [0, 18, current.zhFrames - 10, current.zhFrames + 24], [0, 0.62, 0.62, 0], clampOpt);

  return (
    <div
      style={{
        position: "absolute",
        left: 100,
        bottom: 58,
        display: "flex",
        alignItems: "center",
        gap: 16,
        opacity,
        fontFamily: FONT_SANS,
      }}
    >
      <span style={{ fontSize: 14, letterSpacing: 5, color: "rgba(210,226,238,0.8)" }}>
        {String(current.id).padStart(2, "0")} / 07
      </span>
      <span
        style={{
          display: "inline-block",
          width: 34,
          height: 1,
          background: "rgba(210,226,238,0.45)",
        }}
      />
      <span style={{ fontSize: 16, letterSpacing: 4, color: "rgba(210,226,238,0.82)" }}>
        {current.chapter}
      </span>
    </div>
  );
};

const TitleCard: React.FC<{ frame: number }> = ({ frame }) => {
  const opacity = interpolate(frame, [18, 52, 108, 138], [0, 1, 1, 0], clampOpt);
  const spread = tr(frame, 18, 150, 26, 16, easeOut);
  if (opacity <= 0.001) return null;

  return (
    <AbsoluteFill
      style={{
        opacity,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(60% 52% at 50% 50%, rgba(4,7,10,0.72) 0%, rgba(4,7,10,0.28) 62%, rgba(4,7,10,0) 100%)",
      }}
    >
      <div style={{ textAlign: "center", transform: "translateY(-8px)" }}>
        <div
          style={{
            fontFamily: FONT_SERIF,
            fontSize: 104,
            letterSpacing: "0.24em",
            color: "rgba(246,240,230,0.97)",
            textIndent: "0.24em",
            textShadow: "0 0 60px rgba(255,214,166,0.16)",
          }}
        >
          半导体
        </div>
        <div
          style={{
            margin: "30px auto 0",
            width: 220,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(255,222,182,0), rgba(255,222,182,0.55), rgba(255,222,182,0))",
          }}
        />
        <div
          style={{
            marginTop: 26,
            fontFamily: FONT_SANS,
            fontSize: 17,
            letterSpacing: "0.62em",
            textIndent: "0.62em",
            color: "rgba(206,222,234,0.72)",
          }}
        >
          SEMICONDUCTORS
        </div>
        <div
          style={{
            marginTop: 22,
            fontFamily: FONT_SANS,
            fontSize: 21,
            letterSpacing: `${spread * 0.1}px`,
            color: "rgba(214,226,236,0.62)",
          }}
        >
          从一粒沙，到一枚芯片
        </div>
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < TOTAL_FRAMES) return null;
  const local = frame - TOTAL_FRAMES;
  const opacity = interpolate(local, [0, 26, END_CARD - 22, END_CARD], [0, 1, 1, 0], clampOpt);
  const spread = tr(local, 0, 60, 0.44, 0.6, easeOut);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#030507",
        opacity,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontFamily: FONT_SERIF,
            fontSize: 30,
            letterSpacing: "0.36em",
            textIndent: "0.36em",
            color: "rgba(226,236,244,0.62)",
          }}
        >
          半导体
        </div>
        <div
          style={{
            margin: "26px auto",
            width: 160,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(210,226,238,0), rgba(210,226,238,0.4), rgba(210,226,238,0))",
          }}
        />
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 14,
            letterSpacing: `${spread * 30}px`,
            textIndent: `${spread * 30}px`,
            color: "rgba(190,208,222,0.45)",
          }}
        >
          SEMICONDUCTORS
        </div>
        <div
          style={{
            marginTop: 48,
            fontFamily: FONT_SANS,
            fontSize: 12,
            letterSpacing: "0.34em",
            textIndent: "0.34em",
            color: "rgba(160,180,196,0.34)",
          }}
        >
          AI KNOWLEDGE STUDIO
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const SemiconductorCinematic: React.FC = () => {
  const frame = useCurrentFrame();
  const weaveX = Math.sin(frame / 74) * 0.7;
  const weaveY = Math.cos(frame / 97) * 0.5;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: FRAME_TOP,
          width: W,
          height: FRAME_H,
          overflow: "hidden",
          backgroundColor: "#04070A",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `translate(${weaveX}px, ${weaveY}px) scale(1.004)`,
          }}
        >
          {SCENES.map((scene, index) => {
            const from = Math.max(0, scene.startFrame - (index === 0 ? 0 : OVERLAP));
            const dur = scene.durationFrames + (index === 0 ? 0 : OVERLAP);
            return (
              <Sequence key={scene.id} from={from} durationInFrames={dur} name={`${scene.id} ${scene.chapter}`}>
                <ShotBody scene={scene} index={index} dur={dur} />
              </Sequence>
            );
          })}
        </div>

        <TitleCard frame={frame} />
        <ChapterMark frame={frame} />
        <Subtitles frame={frame} />

        {/* 调色：暗部偏青，亮部偏暖 */}
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(180deg, rgba(255,206,158,0.045) 0%, rgba(24,44,60,0.05) 55%, rgba(8,16,24,0.10) 100%)",
            mixBlendMode: "soft-light",
            pointerEvents: "none",
          }}
        />
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(76% 70% at 50% 46%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.42) 100%)",
            pointerEvents: "none",
          }}
        />
        <Grain frame={frame} />
        <EndCard frame={frame} />

        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 120,
            background: "linear-gradient(0deg, rgba(0,0,0,0.55), rgba(0,0,0,0))",
            pointerEvents: "none",
          }}
        />
      </div>

      {/* 21:9 片门遮幅 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: FRAME_TOP,
          backgroundColor: "#000",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: FRAME_TOP + FRAME_H,
          width: W,
          height: H - FRAME_TOP - FRAME_H,
          backgroundColor: "#000",
        }}
      />

      {SCENES.map((scene) => (
        <Sequence
          key={`audio-${scene.id}`}
          from={scene.startFrame}
          durationInFrames={scene.zhFrames}
          name={`配音 ${scene.id}`}
        >
          <Audio src={staticFile(scene.zhAudio)} />
        </Sequence>
      ))}

      <Audio src={staticFile("generated/semiconductor-cinematic/bed.wav")} volume={0.2} />
    </AbsoluteFill>
  );
};

export const CINEMATIC_FRAMES = TOTAL_FRAMES + END_CARD;
export const CINEMATIC_FPS = FPS;
