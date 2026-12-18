import type { FilmDef, SoundCue } from "../types";
import { act } from "./helpers";

/* ------------------------------------------------------------------
 * EP.31 · WORLD MODELS
 * 新片骨架由 npm run new:film 生成，再填入本集内容。
 *
 * 设计参考：framer — docs/design-references/framer/DESIGN.md
 *   只抄三条：黑底贯穿全片；蓝色 #0099FF 是唯一主强调；
 *   未来画面用蓝→紫的渐变聚光卡片（Framer 的 gradient spotlight cards）。
 *
 * 每章时长都不一样（330 / 460 / 420 / 480 / 440 / 450）。
 * 字幕与 callout 的 start/end 仍按旧版 0–440 的「编排坐标」写，引擎按 frames 等比缩放。
 * 声音分界由 ACT_STARTS 自动算，改 FRAMES 后不用手改 at。
 * 交付前：npm run qa -- output/world-model.mp4 --strict
 * ------------------------------------------------------------------ */

const FRAMES = [330, 460, 420, 480, 440, 450];

const ACT_STARTS: number[] = [];
let cursor = 0;
for (const frames of FRAMES) {
  ACT_STARTS.push(cursor);
  cursor += frames;
}

const BOUNDARY_CUES: SoundCue[] = ACT_STARTS.slice(1).flatMap((at) => [
  { src: "audio/whoosh-soft.wav", at: at - 10, volume: 0.46, durationInFrames: 48 },
  { src: "audio/impact-low.wav", at, volume: 0.5, durationInFrames: 45 },
]);

// 只在几个关键的「状态亮起」时刻加一声轻的电子提示音，避免全片变成提示音合集
const STATE_CUES: SoundCue[] = [
  { src: "audio/ui-tick.wav", at: ACT_STARTS[1] + 250, volume: 0.28, durationInFrames: 5 },
  { src: "audio/ui-tick.wav", at: ACT_STARTS[2] + 190, volume: 0.24, durationInFrames: 5 },
  { src: "audio/ui-tick.wav", at: ACT_STARTS[4] + 270, volume: 0.26, durationInFrames: 5 },
];

export const WORLD_MODEL_FILM: FilmDef = {
  id: "FutureWorldModel",
  slug: "world-model",
  code: "EP.31",
  title: "WORLD MODELS",
  titleZh: "世界模型",
  titleEn: "AI LEARNS TO IMAGINE WHAT COMES NEXT",
  tagline: "AI 不只会回答，它开始推演世界的下一秒",
  accent: "#0099FF",
  accentHot: "#FFFFFF",
  accent2: "#D44DF0",
  tags: "WORLD MODELS · AI",
  next: { title: "AI FOR SCIENCE", zh: "AI 科学家 · 从假设到实验" },
  subtitleEnSize: 23,
  acts: [
    act({
      chapter: "下一个词，不够了",
      chapterEn: "Beyond the Next Token",
      scene: "worldmodel",
      v: 0,
      shot: "wide",
      kicker: "01 / BEYOND THE NEXT TOKEN",
      title: "AI 的下一个词\n是世界的下一秒",
      titleEn: "FROM NEXT TOKEN TO NEXT STATE",
      stat: ["Next token → Next state", "语言模型预测词；世界模型预测世界的状态"],
      subs: [
        "大模型很会预测下一个词",
        "LLMs are great at predicting the next token",
        "但真实世界，不只会按文本运行",
        "But the real world does not run on text alone",
        "要真正行动，AI 得先学会推演世界",
        "To act in the world, AI must first learn to simulate it",
      ],
      frames: FRAMES[0],
    }),
    act({
      chapter: "世界模型是什么",
      chapterEn: "What Is a World Model",
      scene: "worldmodel",
      v: 1,
      shot: "mid",
      kicker: "02 / OBSERVE · ENCODE · PREDICT",
      title: "给 AI 一个\n可以推演的世界",
      titleEn: "A WORLD INSIDE THE MODEL",
      stat: ["观察 → 状态 → 预测", "世界模型的核心循环：看见、压缩、再向前推演"],
      callouts: [
        { x: 70, y: 705, label: "OBSERVATION", note: "先看见当前这一帧", start: 100, end: 270 },
        { x: 750, y: 705, label: "PREDICTION", note: "再推出接下来的一帧", start: 250, end: 360 },
      ],
      subs: [
        "世界模型，学的是环境如何变化",
        "A world model learns how an environment changes",
        "它把看见的东西，压成内部的「状态」",
        "It compresses what it sees into an internal state",
        "再从这个状态，推出下一步、下十步",
        "Then rolls that state forward one step, or ten",
      ],
      frames: FRAMES[1],
    }),
    act({
      chapter: "潜空间里有什么",
      chapterEn: "Inside the Latent Space",
      scene: "worldmodel",
      v: 2,
      shot: "macro",
      kicker: "03 / THE LATENT SPACE",
      title: "把整个世界\n压进一层潜空间",
      titleEn: "A STATE SMALL ENOUGH TO ROLL FORWARD",
      stat: ["latent state", "只留下预测未来所需的信息"],
      callouts: [
        { x: 96, y: 490, label: "LATENT STATE", note: "位置、物体、运动，压进同一组状态", start: 150, end: 330 },
      ],
      subs: [
        "模型先要学会：什么该被记住",
        "First it must learn what is worth remembering",
        "位置、物体、运动，被压进一组状态",
        "Position, objects and motion collapse into a state",
        "越好的表征，越能预测没见过的场景",
        "Better representations predict scenes never seen before",
      ],
      frames: FRAMES[2],
    }),
    act({
      chapter: "一个现在，很多未来",
      chapterEn: "One Present, Many Futures",
      scene: "worldmodel",
      v: 3,
      shot: "top",
      kicker: "04 / ROLL OUT THE FUTURE",
      title: "同一个现在\n能走向很多未来",
      titleEn: "ONE STATE, MANY POSSIBLE FUTURES",
      stat: ["1 → N", "从当前状态出发，展开多条可能轨迹"],
      callouts: [
        { x: 96, y: 470, label: "ROLLOUT", note: "每条路径 = 一种可能的未来", start: 150, end: 310 },
      ],
      subs: [
        "从同一个当前状态，可以推出很多未来",
        "From one state, the model can roll out many futures",
        "每一条轨迹，对应一种动作与结果",
        "Each path corresponds to an action and its outcome",
        "这就是「想象」，也是规划的基础",
        "This is imagination — and the basis of planning",
      ],
      frames: FRAMES[3],
    }),
    act({
      chapter: "能交互，才算懂",
      chapterEn: "Action-Conditioned",
      scene: "worldmodel",
      v: 4,
      shot: "orbit",
      kicker: "05 / WHAT IF I DO THIS?",
      title: "能交互\n才算真的懂",
      titleEn: "PREDICT THE CONSEQUENCES OF ACTIONS",
      stat: ["动作 a → 新的未来", "同一个世界，动作不同，结果也必须不同"],
      callouts: [
        { x: 630, y: 470, label: "ACTION", note: "如果向左或向右，未来会怎么变？", start: 150, end: 320 },
      ],
      subs: [
        "只会生成漂亮视频，还不够格",
        "Generating pretty video is not enough",
        "真正的关键是：动作一变，未来也变",
        "The real test: change the action, and the future changes",
        "能回答「如果我这么做」，机器人才能规划",
        "Answering 'what if I do this' is what robots need to plan",
      ],
      frames: FRAMES[4],
    }),
    act({
      chapter: "会想，还要想得对",
      chapterEn: "The Long Horizon",
      scene: "worldmodel",
      v: 5,
      shot: "wide",
      kicker: "06 / THE LONG HORIZON",
      title: "推得久，\n还要推得对",
      titleEn: "PHYSICS · LONG HORIZON · COMPUTE",
      stat: ["误差会累积", "时间一长，小偏差会把预测带离真实"],
      callouts: [
        { x: 96, y: 700, label: "ERROR COMPOUNDS", note: "每一步的小误差，都会在长程推演里放大", start: 160, end: 340 },
      ],
      subs: [
        "真正的难点，是推得久、还推得对",
        "The hard part is being right — and staying right over time",
        "误差会累积，物理规律也可能被忽略",
        "Errors compound, and physical rules can be ignored",
        "世界模型，被看作通往通用智能的一条主路",
        "World models are seen as one road to general intelligence",
      ],
      frames: FRAMES[5],
    }),
  ],
  soundtrack: {
    music: { src: "audio/ambient-drone.wav", loop: true, volume: 0.52, fadeOutFrames: 45 },
    cues: [
      { src: "audio/riser.wav", at: 0, volume: 0.42, durationInFrames: 84 },
      ...BOUNDARY_CUES,
      ...STATE_CUES,
    ],
  },
};
