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
  | "rocket"
  | "worldmodel";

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
  /**
   * 可选：本章帧数。不写时沿用旧版固定值（440 帧）。
   * 新片可以按信息量分配时长，避免每章都卡在同一拍子上。
   */
  frames?: number;
};

/** 一条音乐/环境声轨。src 是 public/ 下的相对路径，例如 "audio/ambient-drone.wav"。 */
export type AudioTrack = {
  src: string;
  /** 0..1，默认 0.35 */
  volume?: number;
  /** 是否循环。长垫底音建议 true。 */
  loop?: boolean;
  /** 从整片第几帧开始（默认 0）。 */
  startAt?: number;
  /** 淡入/淡出帧数，作用于整条声轨。 */
  fadeInFrames?: number;
  fadeOutFrames?: number;
};

/** 单次音效：at 是相对整片的绝对帧号。 */
export type SoundCue = {
  src: string;
  at: number;
  volume?: number;
  durationInFrames?: number;
};

export type SoundtrackDef = {
  /** 低音量铺底音乐 */
  music?: AudioTrack;
  /** 环境音/房间感 */
  ambience?: AudioTrack;
  /** 转场、动作、UI 等单次音效 */
  cues?: SoundCue[];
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
  /** 可选：整片声音设计。不写时保持旧版静音。 */
  soundtrack?: SoundtrackDef;
  /** 可选：英文字幕字号（px）。新片建议 22–24；不写时沿用旧版 17.5。 */
  subtitleEnSize?: number;
};
