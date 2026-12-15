import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { END_CARD_FRAMES, SCENES, TOTAL_FRAMES } from "../../generated/gpuCinematicTiming";
import { C, FONT_SANS, FRAME_H, FRAME_TOP, H, W, clampOpt, tr } from "./theme";
import { ChapterMark, EndCard, FilmGrain, Subtitles, Vignette } from "./overlays";
import { Shot1Hook, Shot2Chain, Shot3Arch, Shot4Cores, Shot5Feed, Shot6Chiplet, Shot7Pinnacle } from "./Shots";

const FPS = 30;
const OVERLAP = 12;
type Scene = (typeof SCENES)[number];

const SHOTS: Record<number, React.FC<{ frame: number; dur: number }>> = {
  1: Shot1Hook,
  2: Shot2Chain,
  3: Shot3Arch,
  4: Shot4Cores,
  5: Shot5Feed,
  6: Shot6Chiplet,
  7: Shot7Pinnacle,
};

const ShotBody: React.FC<{ scene: Scene; index: number; dur: number }> = ({ scene, index, dur }) => {
  const frame = useCurrentFrame();
  const Shot = SHOTS[scene.id];
  const opacity = interpolate(
    frame,
    [0, index === 0 ? 26 : 10, dur - 14, dur],
    [0, 1, 1, 0],
    clampOpt,
  );
  return (
    <AbsoluteFill style={{ opacity }}>
      <Shot frame={frame} dur={dur} />
    </AbsoluteFill>
  );
};

const SceneTimeline: React.FC = () => (
  <>
    {SCENES.map((scene, index) => {
      const from = Math.max(0, scene.startFrame - (index === 0 ? 0 : OVERLAP));
      const dur = scene.durationFrames + (index === 0 ? 0 : OVERLAP);
      return (
        <Sequence
          key={scene.id}
          from={from}
          durationInFrames={dur}
          name={`${String(scene.id).padStart(2, "0")} ${scene.chapter}`}
        >
          <ShotBody scene={scene} index={index} dur={dur} />
        </Sequence>
      );
    })}
  </>
);

const SubtitleTrack: React.FC = () => {
  const frame = useCurrentFrame();
  const active = SCENES.flatMap((scene) =>
    scene.subtitles.map((sub) => ({
      key: `${scene.id}-${sub.startFrame}`,
      start: scene.startFrame + sub.startFrame,
      end: scene.startFrame + sub.endFrame,
      zh: sub.zh,
      en: sub.en,
    })),
  ).find((sub) => frame >= sub.start - 5 && frame <= sub.end + 9);
  if (!active) return null;
  const opacity = interpolate(
    frame,
    [active.start - 5, active.start + 7, active.end - 5, active.end + 9],
    [0, 1, 1, 0],
    clampOpt,
  );
  return <Subtitles zh={active.zh} en={active.en} opacity={opacity} />;
};

const ChapterTrack: React.FC = () => {
  const frame = useCurrentFrame();
  const current = SCENES.find((scene) => frame >= scene.startFrame && frame < scene.startFrame + scene.durationFrames);
  if (!current) return null;
  const local = frame - current.startFrame;
  const opacity = interpolate(
    local,
    [0, 16, Math.max(18, current.durationFrames - 26), current.durationFrames - 4],
    [0, 0.6, 0.6, 0],
    clampOpt,
  );
  return <ChapterMark index={current.id} total={SCENES.length} chapter={current.chapter} opacity={opacity} />;
};

const AudioTimeline: React.FC = () => (
  <>
    {SCENES.map((scene) => (
      <Sequence key={`audio-${scene.id}`} from={scene.startFrame} durationInFrames={scene.zhFrames} name={`配音 ${scene.id}`}>
        <Audio src={staticFile(scene.zhAudio)} />
      </Sequence>
    ))}
    <Audio src={staticFile("generated/gpu-cinematic/bed.wav")} volume={0.2} />
  </>
);

const ClosingCard: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < TOTAL_FRAMES) return null;
  return <EndCard local={frame - TOTAL_FRAMES} dur={END_CARD_FRAMES} />;
};

const Frame: React.FC = () => (
  <div style={{ position: "absolute", left: 0, top: FRAME_TOP, width: W, height: FRAME_H, overflow: "hidden", background: C.bg, filter: "contrast(1.06) saturate(1.05)" }}>
    <SceneTimeline />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(111,216,240,0.026), rgba(16,28,40,0.028) 55%, rgba(224,179,108,0.03))", mixBlendMode: "soft-light", pointerEvents: "none" }} />
    <Vignette strength={0.5} />
    <FilmGrain />
    <ChapterTrack />
    <div style={{ position: "absolute", left: 96, top: 40, width: W - 192, height: 1, background: "linear-gradient(90deg, rgba(111,216,240,0.18), transparent 55%)", pointerEvents: "none" }} />
    <SubtitleTrack />
  </div>
);

export const GpuCinematic: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Frame />
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: FRAME_TOP, background: "#000" }} />
    <div style={{ position: "absolute", left: 0, top: FRAME_TOP + FRAME_H, width: W, height: H - FRAME_TOP - FRAME_H, background: "#000" }}>
      <div style={{ position: "absolute", right: 60, bottom: 22, color: "rgba(143,162,180,0.4)", fontSize: 10, letterSpacing: 4, fontFamily: FONT_SANS }}>
        GPU · AI KNOWLEDGE STUDIO
      </div>
    </div>
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: FRAME_TOP, display: "flex", alignItems: "center", paddingLeft: 60, color: "rgba(143,162,180,0.34)", fontSize: 10, letterSpacing: 5, fontFamily: FONT_SANS }} />
    <ClosingCard />
    <AudioTimeline />
  </AbsoluteFill>
);

export const GPU_FRAMES = TOTAL_FRAMES + END_CARD_FRAMES;
export const GPU_FPS = FPS;

/** 片头渐入：避免第一帧突然黑屏 */
export const GpuFadeIn: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 12], [1, 0], clampOpt);
  return <AbsoluteFill style={{ background: "#000", opacity, pointerEvents: "none" }} />;
};

export const gpuTr = tr;
