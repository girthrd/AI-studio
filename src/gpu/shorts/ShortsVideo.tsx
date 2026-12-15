import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { END_CARD_FRAMES, SCENES, TOTAL_FRAMES } from "../../generated/gpuCinematicTiming";
import { C, SH, SW, clampOpt } from "../cinematic/theme";
import { EndCard, FilmGrain, Vignette } from "../cinematic/overlays";
import { VChapter, VGradient, VSubtitles } from "./ShortsOverlays";
import { S1Hook, S2Chain, S3Arch, S4Cores, S5Feed, S6Chiplet, S7Pinnacle } from "./ShortsShots";

const FPS = 30;
const OVERLAP = 12;
type Scene = (typeof SCENES)[number];

const SHOTS: Record<number, React.FC<{ frame: number; dur: number }>> = {
  1: S1Hook,
  2: S2Chain,
  3: S3Arch,
  4: S4Cores,
  5: S5Feed,
  6: S6Chiplet,
  7: S7Pinnacle,
};

const ShotBody: React.FC<{ scene: Scene; index: number; dur: number }> = ({ scene, index, dur }) => {
  const frame = useCurrentFrame();
  const Shot = SHOTS[scene.id];
  const opacity = interpolate(frame, [0, index === 0 ? 24 : 10, dur - 14, dur], [0, 1, 1, 0], clampOpt);
  return (
    <AbsoluteFill style={{ opacity }}>
      <Shot frame={frame} dur={dur} />
    </AbsoluteFill>
  );
};

const Timeline: React.FC = () => (
  <>
    {SCENES.map((scene, index) => {
      const from = Math.max(0, scene.startFrame - (index === 0 ? 0 : OVERLAP));
      const dur = scene.durationFrames + (index === 0 ? 0 : OVERLAP);
      return (
        <Sequence key={scene.id} from={from} durationInFrames={dur} name={`${String(scene.id).padStart(2, "0")} ${scene.chapter}`}>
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
  const opacity = interpolate(frame, [active.start - 5, active.start + 7, active.end - 5, active.end + 9], [0, 1, 1, 0], clampOpt);
  return <VSubtitles zh={active.zh} en={active.en} opacity={opacity} />;
};

const ChapterTrack: React.FC = () => {
  const frame = useCurrentFrame();
  const current = SCENES.find((scene) => frame >= scene.startFrame && frame < scene.startFrame + scene.durationFrames);
  if (!current) return null;
  const local = frame - current.startFrame;
  const opacity = interpolate(local, [0, 18, Math.max(20, current.durationFrames - 26), current.durationFrames - 4], [0, 0.62, 0.62, 0], clampOpt);
  return <VChapter index={current.id} total={SCENES.length} chapter={current.chapter} opacity={opacity} />;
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

const FadeIn: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 12], [1, 0], clampOpt);
  return <AbsoluteFill style={{ background: "#000", opacity, pointerEvents: "none" }} />;
};

export const GpuShorts: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, overflow: "hidden", background: C.bg, filter: "contrast(1.06) saturate(1.05)" }}>
      <Timeline />
      <VGradient />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(111,216,240,0.03), rgba(16,28,40,0.02) 55%, rgba(224,179,108,0.035))", mixBlendMode: "soft-light", pointerEvents: "none" }} />
      <Vignette strength={0.58} />
      <FilmGrain />
      <ChapterTrack />
      <SubtitleTrack />
      <FadeIn />
    </div>
    <ClosingCard />
    <AudioTimeline />
  </AbsoluteFill>
);

export const GPU_SHORTS_FRAMES = TOTAL_FRAMES + END_CARD_FRAMES;
export const GPU_SHORTS_FPS = FPS;
