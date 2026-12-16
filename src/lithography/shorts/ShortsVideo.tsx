import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { END_CARD_FRAMES, SCENES, TOTAL_FRAMES } from "../../generated/lithographyShortsTiming";
import { SH, SW, clampOpt } from "../../gpu/cinematic/theme";
import { FilmGrain, Vignette } from "../../gpu/cinematic/overlays";
import { LithoChapter, LithoEndCard, LithoLightLeak, LithoProgress, LithoSubtitles } from "./ShortsOverlays";
import { L, S1Hook, S2Chain, S3Coat, S4Duv, S5Optics, S6Develop, S7Stack } from "./ShortsShots";

const FPS = 30;
const OVERLAP = 12;
type Scene = (typeof SCENES)[number];

const SHOTS: Record<number, React.FC<{ frame: number; dur: number }>> = {
  1: S1Hook,
  2: S2Chain,
  3: S3Coat,
  4: S4Duv,
  5: S5Optics,
  6: S6Develop,
  7: S7Stack,
};

const ShotBody: React.FC<{ scene: Scene; index: number; dur: number }> = ({ scene, index, dur }) => {
  const frame = useCurrentFrame();
  const Shot = SHOTS[scene.id];
  const opacity = interpolate(frame, [0, index === 0 ? 18 : 10, dur - 14, dur], [0, 1, 1, 0], clampOpt);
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
  ).find((sub) => frame >= sub.start - 4 && frame <= sub.end + 12);
  if (!active) return null;
  const opacity = interpolate(frame, [active.start - 4, active.start + 7, active.end, active.end + 12], [0, 1, 1, 0], clampOpt);
  return <LithoSubtitles zh={active.zh} en={active.en} opacity={opacity} />;
};

const ChapterTrack: React.FC = () => {
  const frame = useCurrentFrame();
  const current = SCENES.find((scene) => frame >= scene.startFrame && frame < scene.startFrame + scene.durationFrames);
  if (!current) return null;
  const local = frame - current.startFrame;
  const opacity = interpolate(local, [0, 20, Math.max(22, current.durationFrames - 30), current.durationFrames - 6], [0, 0.62, 0.62, 0], clampOpt);
  return <LithoChapter index={current.id} total={SCENES.length} chapter={current.chapter} opacity={opacity} />;
};

/** 场景切换时的光晕转场（仅在边界前后 20 帧出现） */
const SceneLeaks: React.FC = () => {
  const frame = useCurrentFrame();
  for (let i = 1; i < SCENES.length; i += 1) {
    const boundary = SCENES[i].startFrame;
    const t = (frame - (boundary - 10)) / 20;
    if (t > 0 && t < 1) return <LithoLightLeak t={t} />;
  }
  return null;
};

const ProgressTrack: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame > TOTAL_FRAMES) return null;
  return <LithoProgress frame={frame} total={TOTAL_FRAMES} />;
};

const ClosingCard: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < TOTAL_FRAMES) return null;
  return <LithoEndCard local={frame - TOTAL_FRAMES} dur={END_CARD_FRAMES} />;
};

const FadeIn: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 14], [1, 0], clampOpt);
  return <AbsoluteFill style={{ background: "#000", opacity, pointerEvents: "none" }} />;
};

export const LithographyShorts: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, overflow: "hidden", background: L.bg, filter: "contrast(1.07) saturate(1.08)" }}>
      <Timeline />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(139,123,232,0.05), rgba(8,10,24,0.02) 52%, rgba(95,168,232,0.04))", mixBlendMode: "soft-light", pointerEvents: "none" }} />
      <Vignette strength={0.44} />
      <FilmGrain />
      <SceneLeaks />
      <ProgressTrack />
      <ChapterTrack />
      <SubtitleTrack />
      <FadeIn />
    </div>
    <ClosingCard />
  </AbsoluteFill>
);

export const LITHOGRAPHY_SHORTS_FRAMES = TOTAL_FRAMES + END_CARD_FRAMES;
export const LITHOGRAPHY_SHORTS_FPS = FPS;
