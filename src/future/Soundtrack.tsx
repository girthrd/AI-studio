import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import type { AudioTrack, FilmDef, SoundCue } from "./types";

/**
 * 可选声音层。旧片不写 FilmDef.soundtrack 时完全不会渲染任何 Audio，
 * 行为与以前的静音成片保持一致。
 *
 * src 都是 public/ 下的相对路径，例如 "audio/ambient-drone.wav"。
 */

const fadeGain = (frame: number, duration: number, fadeIn: number, fadeOut: number) => {
  let gain = 1;
  if (fadeIn > 0) gain = Math.min(gain, frame / fadeIn);
  if (fadeOut > 0) gain = Math.min(gain, (duration - frame) / fadeOut);
  return Math.max(0, Math.min(1, gain));
};

const TrackLayer: React.FC<{ track: AudioTrack; totalFrames: number; kind: "music" | "ambience" }> = ({
  track,
  totalFrames,
  kind,
}) => {
  const startAt = Math.max(0, Math.round(track.startAt ?? 0));
  const duration = Math.max(1, totalFrames - startAt);
  const fadeIn = track.fadeInFrames ?? (kind === "music" ? 18 : 30);
  const fadeOut = track.fadeOutFrames ?? (kind === "music" ? 45 : 30);
  const base = track.volume ?? (kind === "music" ? 0.25 : 0.2);
  return (
    <Sequence from={startAt} durationInFrames={duration} layout="none" name={`soundtrack:${kind}`}>
      <Audio
        src={staticFile(track.src)}
        loop={track.loop ?? false}
        volume={(f) => base * fadeGain(f, duration, fadeIn, fadeOut)}
        loopVolumeCurveBehavior="extend"
      />
    </Sequence>
  );
};

const CueLayer: React.FC<{ cue: SoundCue }> = ({ cue }) => (
  <Sequence
    from={Math.max(0, Math.round(cue.at))}
    durationInFrames={cue.durationInFrames ?? 300}
    layout="none"
    name={`sfx:${cue.src}`}
  >
    <Audio src={staticFile(cue.src)} volume={cue.volume ?? 0.6} />
  </Sequence>
);

export const FilmSoundtrack: React.FC<{ film: FilmDef; totalFrames: number }> = ({ film, totalFrames }) => {
  const soundtrack = film.soundtrack;
  if (!soundtrack) return null;
  return (
    <>
      {soundtrack.music ? <TrackLayer track={soundtrack.music} totalFrames={totalFrames} kind="music" /> : null}
      {soundtrack.ambience ? <TrackLayer track={soundtrack.ambience} totalFrames={totalFrames} kind="ambience" /> : null}
      {(soundtrack.cues ?? []).map((cue, index) => (
        <CueLayer key={`${cue.src}-${cue.at}-${index}`} cue={cue} />
      ))}
    </>
  );
};
