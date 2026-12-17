export type SceneKey =
  | "attention"
  | "diffusion"
  | "gpu"
  | "cot"
  | "hbm"
  | "quantum"
  | "lidar"
  | "cooling"
  | "bci"
  | "satellite"
  | "agent"
  | "vibecode"
  | "robot"
  | "glasses"
  | "ondevice"
  | "moe"
  | "videogen"
  | "deepfake"
  | "companion"
  | "evtol"
  | "rag"
  | "battery"
  | "photonics"
  | "protein"
  | "fusion"
  | "alignment"
  | "digitalhuman"
  | "education"
  | "e2e"
  | "rocket";

export type Shot = "wide" | "mid" | "macro" | "orbit" | "top" | "drift";

export type SubCue = {
  zh: string;
  en: string;
  start: number;
  end: number;
};

export type CalloutCue = {
  x: number;
  y: number;
  label: string;
  note: string;
  start?: number;
  end?: number;
};

export type StatCue = {
  value: string;
  note: string;
};

export type ActDef = {
  chapter: string;
  chapterEn: string;
  scene: SceneKey;
  v: number;
  shot: Shot;
  kicker: string;
  title: string;
  titleEn: string;
  stat: StatCue;
  callouts?: CalloutCue[];
  subtitles: SubCue[];
};

export type FilmDef = {
  id: string;
  slug: string;
  code: string;
  title: string;
  titleZh: string;
  titleEn: string;
  tagline: string;
  accent: string;
  accentHot: string;
  accent2: string;
  tags: string;
  next: { title: string; zh: string };
  acts: ActDef[];
};
