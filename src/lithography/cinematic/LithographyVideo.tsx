import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { END_CARD_FRAMES, SCENES, TOTAL_FRAMES } from "../../generated/lithographyCinematicTiming";
import { Shot1Hook } from "./Shot1Hook";
import { Shot2Chain } from "./Shot2Chain";
import { Shot3Coat } from "./Shot3Coat";
import { Shot4Mask, Shot5Projection, Shot6Spectrum } from "./Shot4Optics";
import { Shot7Latent, Shot8Develop, Shot9Transfer } from "./Shot7Resist";
import { Shot10Layers } from "./Shot10Layers";
import { C, FONT_SANS, FONT_SERIF, FRAME_H, FRAME_TOP, H, W, clampOpt, tr } from "./theme";

const FPS = 30;
const OVERLAP = 12;
type Scene = (typeof SCENES)[number];

const SHOTS: Record<number, React.FC<{ frame: number; dur: number }>> = {
  1: Shot1Hook,
  2: Shot2Chain,
  3: Shot3Coat,
  4: Shot4Mask,
  5: Shot5Projection,
  6: Shot6Spectrum,
  7: Shot7Latent,
  8: Shot8Develop,
  9: Shot9Transfer,
  10: Shot10Layers,
};

const ShotBody: React.FC<{ scene: Scene; index: number; dur: number }> = ({ scene, index, dur }) => {
  const frame = useCurrentFrame();
  const Shot = SHOTS[scene.id];
  const opacity = interpolate(
    frame,
    [0, index === 0 ? 28 : 10, dur - 15, dur],
    [0, 1, 1, 0],
    clampOpt,
  );
  return <AbsoluteFill style={{ opacity }}><Shot frame={frame} dur={dur} /></AbsoluteFill>;
};

const SceneTimeline: React.FC = () => (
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

const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const active = SCENES.flatMap((scene) => scene.subtitles.map((sub) => ({
    key: `${scene.id}-${sub.startFrame}`,
    start: scene.startFrame + sub.startFrame,
    end: scene.startFrame + sub.endFrame,
    zh: sub.zh,
    en: sub.en,
  }))).find((s) => frame >= s.start - 5 && frame <= s.end + 9);
  if (!active) return null;
  const opacity = interpolate(
    frame,
    [active.start - 5, active.start + 7, active.end - 5, active.end + 9],
    [0, 1, 1, 0],
    clampOpt,
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 220,
        right: 220,
        bottom: 42,
        textAlign: "center",
        opacity,
        transform: `translateY(${tr(frame, active.start - 5, active.start + 12, 8, 0)}px)`,
        fontFamily: FONT_SANS,
        pointerEvents: "none",
      }}
    >
      <div style={{ fontSize: 34, fontWeight: 400, letterSpacing: 1.4, color: "rgba(248,250,255,0.96)", textShadow: "0 2px 16px #000, 0 0 36px #000" }}>
        {active.zh}
      </div>
      <div style={{ fontSize: 16, letterSpacing: 2.1, color: "rgba(190,207,230,0.72)", marginTop: 10, textShadow: "0 2px 12px #000" }}>
        {active.en}
      </div>
    </div>
  );
};

const ChapterMark: React.FC = () => {
  const frame = useCurrentFrame();
  const current = SCENES.find((s) => frame >= s.startFrame && frame < s.startFrame + s.durationFrames);
  if (!current) return null;
  const local = frame - current.startFrame;
  const opacity = interpolate(local, [0, 18, current.zhFrames - 8, current.zhFrames + 18], [0, 0.56, 0.56, 0], clampOpt);
  return (
    <div style={{ position: "absolute", left: 76, bottom: 50, display: "flex", alignItems: "center", gap: 13, opacity, fontFamily: FONT_SANS, pointerEvents: "none" }}>
      <span style={{ color: C.muted, fontSize: 11, letterSpacing: 3 }}>{String(current.id).padStart(2, "0")} / 10</span>
      <span style={{ width: 24, height: 1, background: C.duv, opacity: 0.48 }} />
      <span style={{ color: C.muted, fontSize: 12, letterSpacing: 2 }}>{current.chapter}</span>
    </div>
  );
};

const FilmGrain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Img
      src={staticFile("textures/grain.png")}
      style={{
        position: "absolute",
        inset: "-3%",
        width: "106%",
        height: "106%",
        objectFit: "cover",
        transform: `translate(${(frame % 7) - 3}px ${((frame * 3) % 7) - 3}px)`,
        mixBlendMode: "overlay",
        opacity: 0.075,
        pointerEvents: "none",
      }}
    />
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < TOTAL_FRAMES) return null;
  const local = frame - TOTAL_FRAMES;
  const opacity = interpolate(local, [0, 22, END_CARD_FRAMES - 18, END_CARD_FRAMES], [0, 1, 1, 0], clampOpt);
  return (
    <AbsoluteFill style={{ background: "#020408", opacity, alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ color: C.white, fontFamily: FONT_SERIF, fontSize: 50, letterSpacing: 18, textIndent: 18 }}>光刻</div>
        <div style={{ width: 150, height: 1, margin: "28px auto", background: "linear-gradient(90deg, transparent, rgba(156,174,255,0.58), transparent)" }} />
        <div style={{ color: C.duv, fontSize: 13, letterSpacing: 8, textIndent: 8 }}>LITHOGRAPHY</div>
        <div style={{ color: C.muted, fontSize: 18, letterSpacing: 4, marginTop: 38 }}>让每一层，对准下一层</div>
        <div style={{ color: C.dim, fontSize: 10, letterSpacing: 4, marginTop: 64 }}>AI KNOWLEDGE STUDIO</div>
      </div>
    </AbsoluteFill>
  );
};

const VisualFrame: React.FC = () => (
  <div style={{ position: "absolute", left: 0, top: FRAME_TOP, width: W, height: FRAME_H, overflow: "hidden", background: C.bg }}>
    <SceneTimeline />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(135,153,255,0.028), rgba(18,32,50,0.03) 55%, rgba(221,170,104,0.028))", mixBlendMode: "soft-light", pointerEvents: "none" }} />
    <FilmGrain />
    <ChapterMark />
    <Subtitles />
    <EndCard />
  </div>
);

const AudioTimeline: React.FC = () => (
  <>
    {SCENES.map((scene) => (
      <Sequence key={`audio-${scene.id}`} from={scene.startFrame} durationInFrames={scene.zhFrames} name={`配音 ${scene.id}`}>
        <Audio src={staticFile(scene.zhAudio)} />
      </Sequence>
    ))}
    <Audio src={staticFile("generated/lithography-cinematic/bed.wav")} volume={0.18} />
  </>
);

export const LithographyCinematic: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <VisualFrame />
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: FRAME_TOP, background: "#000" }} />
    <div style={{ position: "absolute", left: 0, top: FRAME_TOP + FRAME_H, width: W, height: H - FRAME_TOP - FRAME_H, background: "#000" }} />
    <AudioTimeline />
  </AbsoluteFill>
);

export const LITHOGRAPHY_FRAMES = TOTAL_FRAMES + END_CARD_FRAMES;
export const LITHOGRAPHY_FPS = FPS;
