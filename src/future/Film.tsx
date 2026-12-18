import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { clampOpt, progress, tr } from "../gpu/cinematic/theme";
import { FilmGrain, Vignette } from "../gpu/cinematic/overlays";
import { useLithoFonts } from "../lithography/shorts/fonts";
import { useLithoTextures } from "../lithography/shorts/textures";
import { SCENES } from "./SceneRegistry";
import { FilmActTitle, FilmCallout, FilmChapter, FilmEndCard, FilmGradient, FilmGradeDefs, FilmIntro, FilmLightLeak, FilmProgress, FilmStat, FilmSubtitles } from "./FilmOverlays";
import { FilmSoundtrack } from "./Soundtrack";
import type { ActDef, FilmDef } from "./types";

export const FUTURE_FPS = 30;
export const ACT_FRAMES = 440;
export const ACT_OVERLAP = 12;
export const INTRO_FRAMES = 108;
export const END_CARD_FRAMES = 120;
export const FILM_BODY_FRAMES = ACT_FRAMES * 6;
export const FILM_FRAMES = FILM_BODY_FRAMES + END_CARD_FRAMES;

/** 一章实际使用的帧数。新片可逐章设置 frames，旧片不设置时保持 440。 */
export const actFrames = (act: ActDef) => act.frames ?? ACT_FRAMES;

/** 整片正片帧数（各章 frames 之和；章间 12 帧重叠已含在后续章节的时长里）。 */
export const filmBodyFrames = (film: FilmDef) => film.acts.reduce((sum, act) => sum + actFrames(act), 0);

/** 整片总帧数（含片尾卡）。Root 用它给每一集注册独立的 Composition 时长。 */
export const filmDuration = (film: FilmDef) => filmBodyFrames(film) + END_CARD_FRAMES;

/** 各章在整片时间线上的起始帧，用于按章节定位音效。 */
export const filmActStarts = (film: FilmDef): number[] => {
  const starts: number[] = [];
  let cursor = 0;
  for (const act of film.acts) {
    starts.push(cursor);
    cursor += actFrames(act);
  }
  return starts;
};

const Fade1: React.FC<{ frame: number; dur: number; first: boolean }> = ({ frame, dur, first }) => {
  const opacity = interpolate(
    frame,
    [0, first ? 18 : 10, dur - 14, dur],
    [0, 1, 1, 0],
    clampOpt,
  );
  return <AbsoluteFill style={{ opacity }} />;
};

const ActShot: React.FC<{ film: FilmDef; act: ActDef; index: number; dur: number; frames: number }> = ({
  film,
  act,
  index,
  dur,
  frames,
}) => {
  const frame = useCurrentFrame();
  const Scene = SCENES[act.scene];
  const first = index === 0;

  // 叠加层的原始时间常量都按 440 帧章节书写。改章节时长时整体按比例缩放，
  // 这样新片只需要写 act.frames，标题 / 数据卡 / 字幕 / callout 的节奏依旧自洽。
  const scaled = frame * (ACT_FRAMES / frames);

  const titleIn = first ? tr(scaled, 112, 136, 0, 1) : tr(scaled, 16, 36, 0, 1);
  const titleOut = first ? progress(scaled, 252, 272) : progress(scaled, 154, 174);
  const titleOpacity = titleIn * (1 - titleOut);

  const statIn = first ? tr(scaled, 192, 214, 0, 1) : tr(scaled, 152, 174, 0, 1);
  const statOut = progress(scaled, 410, 430);
  const statOpacity = statIn * (1 - statOut);

  const chapterOpacity = interpolate(scaled, [40, 62, 408, 428], [0, 0.68, 0.68, 0], clampOpt);

  const activeSub = act.subtitles.find((sub) => scaled >= sub.start - 4 && scaled <= sub.end + 12);
  const subOpacity = activeSub
    ? interpolate(scaled, [activeSub.start - 4, activeSub.start + 7, activeSub.end, activeSub.end + 12], [0, 1, 1, 0], clampOpt)
    : 0;

  return (
    <AbsoluteFill>
      <Scene
        frame={frame}
        dur={dur}
        v={act.v}
        shot={act.shot}
        accent={film.accent}
        accentHot={film.accentHot}
        accent2={film.accent2}
      />
      <FilmGradient />
      {first && scaled < INTRO_FRAMES + 24 ? (
        <FilmIntro
          frame={scaled}
          dur={INTRO_FRAMES}
          code={film.code}
          kicker={`FUTURE SERIES · ${film.tags}`}
          title={film.title}
          titleZh={film.titleZh}
          tagline={film.tagline}
          accent={film.accent}
          accentHot={film.accentHot}
        />
      ) : null}
      <FilmActTitle
        kicker={act.kicker}
        title={act.title}
        titleEn={act.titleEn}
        accent={film.accent}
        accentHot={film.accentHot}
        opacity={titleOpacity}
      />
      <FilmStat
        y={1104}
        value={act.stat.value}
        note={act.stat.note}
        accent={film.accent}
        accentHot={film.accentHot}
        opacity={statOpacity}
      />
      {(act.callouts ?? []).map((c, ci) => {
        const start = c.start ?? 168;
        const end = c.end ?? 416;
        const op = tr(scaled, start, start + 20, 0, 1) * (1 - progress(scaled, end, end + 16));
        return (
          <FilmCallout
            key={ci}
            x={c.x}
            y={c.y}
            label={c.label}
            note={c.note}
            accent={film.accent}
            opacity={op}
          />
        );
      })}
      <FilmChapter index={index + 1} total={film.acts.length} chapter={act.chapter} opacity={chapterOpacity} accent={film.accent} />
      {activeSub ? <FilmSubtitles zh={activeSub.zh} en={activeSub.en} enSize={film.subtitleEnSize} opacity={subOpacity} /> : null}
      <Fade1 frame={frame} dur={dur} first={first} />
    </AbsoluteFill>
  );
};

const Timeline: React.FC<{ film: FilmDef }> = ({ film }) => {
  let cursor = 0;
  return (
    <>
      {film.acts.map((act, index) => {
        const frames = actFrames(act);
        const from = index === 0 ? 0 : cursor - ACT_OVERLAP;
        const dur = frames + (index === 0 ? 0 : ACT_OVERLAP);
        cursor += frames;
        return (
          <Sequence key={index} from={from} durationInFrames={dur} name={`${String(index + 1).padStart(2, "0")} ${act.chapter}`}>
            <ActShot film={film} act={act} index={index} dur={dur} frames={frames} />
          </Sequence>
        );
      })}
    </>
  );
};

/** 章节切换时的克制的光晕转场 */
const SceneLeaks: React.FC<{ film: FilmDef }> = ({ film }) => {
  const frame = useCurrentFrame();
  let boundary = 0;
  for (let i = 0; i < film.acts.length - 1; i += 1) {
    boundary += actFrames(film.acts[i]);
    const t = (frame - (boundary - 10)) / 20;
    if (t > 0 && t < 1) return <FilmLightLeak t={t} accent={film.accent} accentHot={film.accentHot} />;
  }
  return null;
};

const ProgressTrack: React.FC<{ film: FilmDef; total: number }> = ({ film, total }) => {
  const frame = useCurrentFrame();
  if (frame > total) return null;
  return <FilmProgress frame={frame} total={total} accent={film.accent} accentHot={film.accentHot} />;
};

const ClosingCard: React.FC<{ film: FilmDef; bodyFrames: number }> = ({ film, bodyFrames }) => {
  const frame = useCurrentFrame();
  if (frame < bodyFrames) return null;
  return <FilmEndCard local={frame - bodyFrames} dur={END_CARD_FRAMES} film={film} />;
};

const FadeIn: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 14], [1, 0], clampOpt);
  return <AbsoluteFill style={{ background: "#000", opacity, pointerEvents: "none" }} />;
};

export const TopicFilm: React.FC<{ film: FilmDef }> = ({ film }) => {
  const fontsReady = useLithoFonts();
  const texturesReady = useLithoTextures();
  const bodyFrames = filmBodyFrames(film);
  if (!fontsReady || !texturesReady) {
    return <AbsoluteFill style={{ backgroundColor: "#000" }} />;
  }
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <FilmGradeDefs />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1080,
          height: 1920,
          overflow: "hidden",
          background: "#04060E",
          filter: "url(#future-film-grade) contrast(1.05) saturate(1.04)",
        }}
      >
        <Timeline film={film} />
        <AbsoluteFill
          style={{
            background: `linear-gradient(180deg, ${film.accent}0E, rgba(8,10,24,0.02) 52%, ${film.accent2}0C)`,
            mixBlendMode: "soft-light",
            pointerEvents: "none",
          }}
        />
        <Vignette strength={0.44} />
        <FilmGrain />
        <SceneLeaks film={film} />
        <ProgressTrack film={film} total={bodyFrames} />
        <FadeIn />
      </div>
      <ClosingCard film={film} bodyFrames={bodyFrames} />
      {film.soundtrack ? <FilmSoundtrack film={film} totalFrames={bodyFrames + END_CARD_FRAMES} /> : null}
    </AbsoluteFill>
  );
};
