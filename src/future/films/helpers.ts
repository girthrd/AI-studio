import type { ActDef, CalloutCue, SceneKey, Shot } from "../types";

export const cues = (
  zh1: string,
  en1: string,
  zh2: string,
  en2: string,
  zh3: string,
  en3: string,
) => [
  { zh: zh1, en: en1, start: 16, end: 128 },
  { zh: zh2, en: en2, start: 136, end: 272 },
  { zh: zh3, en: en3, start: 280, end: 418 },
];

type ActInput = {
  chapter: string;
  chapterEn: string;
  scene: SceneKey;
  v: number;
  shot: Shot;
  kicker: string;
  title: string;
  titleEn: string;
  stat: [string, string];
  subs: [string, string, string, string, string, string];
  callouts?: CalloutCue[];
  /** 可选：本章帧数；不写时沿用旧版 440 帧 */
  frames?: number;
};

export const act = (a: ActInput): ActDef => ({
  chapter: a.chapter,
  chapterEn: a.chapterEn,
  scene: a.scene,
  v: a.v,
  shot: a.shot,
  kicker: a.kicker,
  title: a.title,
  titleEn: a.titleEn,
  stat: { value: a.stat[0], note: a.stat[1] },
  callouts: a.callouts,
  subtitles: cues(...a.subs),
  frames: a.frames,
});
