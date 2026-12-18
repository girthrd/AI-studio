#!/usr/bin/env node
/**
 * 按 docs/QUALITY.md 生成一份「新片骨架」，并注册到 src/future/films/index.ts。
 *
 * 用法：
 *   npm run new:film -- --slug quantum-battery --scene quantum-battery \
 *     --title "QUANTUM BATTERY" --zh "量子电池" --code EP.31 \
 *     [--title-en "HOW A QUANTUM BATTERY WORKS"] [--tagline "..."]
 *     [--id FutureQuantumBattery] [--accent "#6FE4F5"] [--accent-hot "#D6F7FF"]
 *     [--accent2 "#B8FF6A"] [--tags "QUANTUM · ENERGY"] [--design nvidia] [--no-register]
 *
 * 它会：
 *   - 创建 src/future/films/<slug>.ts（6 章不同时长、3 个 callout、声音层已配好）
 *   - 自动在 films/index.ts 里加 import 与数组条目（--no-register 可跳过）
 *   - 如果 --scene 还不是已有 SceneKey，会直接报错并列出可用 key
 *
 * 骨架只生成“编排层”；3D 场景仍需你按新片主题来写。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILMS_DIR = path.join(ROOT, "src", "future", "films");
const INDEX = path.join(FILMS_DIR, "index.ts");
const TYPES = path.join(ROOT, "src", "future", "types.ts");

function usage() {
  console.log(`用法:
  npm run new:film -- --slug <slug> --scene <sceneKey> --title "<TITLE>" --zh "<中文名>" [选项]

必填:
  --slug        文件名与 URL slug，小写字母/数字/连字符，如 quantum-battery
  --scene       SceneRegistry 里已存在的 SceneKey（新场景请先注册）
  --title       英文主标题，如 QUANTUM BATTERY
  --zh          中文标题，如 量子电池

可选:
  --code EP.31            片号，默认 EP.XX
  --title-en "..."        标题副英文行，默认 "EDIT ME"
  --tagline "..."         中文一句话钩子
  --id FutureXxx          Composition id，默认 Future + PascalCase(slug)
  --design <id>           从 docs/design-references 的 18 套视觉语言里选 1 套（自动填 accent 三色）
  --accent / --accent-hot / --accent2   主题色（默认沿用系列青金色）
  --tags "A · B"          顶部系列标签
  --no-register           只生成 film 文件，不改 index.ts
  --no-soundtrack         不带默认声音层（默认带 music + 章节转场音效）
`);
}

function parse(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--help" || a === "-h") out.help = true;
    else if (a === "--no-register") out.noRegister = true;
    else if (a === "--no-soundtrack") out.noSoundtrack = true;
    else if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq > 0) out[a.slice(2, eq)] = a.slice(eq + 1);
      else {
        const key = a.slice(2);
        const val = argv[i + 1];
        if (val === undefined || val.startsWith("--")) {
          console.error(`参数 ${a} 缺少值`);
          process.exit(2);
        }
        out[key] = val;
        i += 1;
      }
    } else {
      console.error(`无法识别的参数: ${a}`);
      process.exit(2);
    }
  }
  return out;
}

const a = parse(process.argv.slice(2));
if (a.help) {
  usage();
  process.exit(0);
}
if (!a.slug || !a.scene || !a.title || !a.zh) {
  usage();
  process.exit(2);
}
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug)) {
  console.error("--slug 只能包含小写字母、数字和连字符");
  process.exit(2);
}

const filmPath = path.join(FILMS_DIR, `${a.slug}.ts`);
if (fs.existsSync(filmPath)) {
  console.error(`已存在 ${path.relative(ROOT, filmPath)}，不会覆盖。`);
  process.exit(2);
}

const sceneKeys = [...fs.readFileSync(TYPES, "utf8").match(/export type SceneKey =([\s\S]*?);/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
if (!sceneKeys.includes(a.scene)) {
  console.error(`--scene "${a.scene}" 还不是已注册的 SceneKey。`);
  console.error(`可用: ${sceneKeys.join(", ")}`);
  console.error("新主题请先决定场景：在 src/future/types.ts 加 key，并在 SceneRegistry.tsx 注册实现。");
  process.exit(2);
}

/** --design：读 docs/design-references/presets.json，把参考的 accent 三色带进新片 */
let design = null;
if (a.design) {
  const presetsPath = path.join(ROOT, "docs", "design-references", "presets.json");
  if (!fs.existsSync(presetsPath)) {
    console.error("找不到 docs/design-references/presets.json");
    process.exit(2);
  }
  const presets = JSON.parse(fs.readFileSync(presetsPath, "utf8"));
  design = presets.find((p) => p.id === a.design);
  if (!design) {
    console.error(`--design "${a.design}" 不存在。可选: ${presets.map((p) => p.id).join(", ")}`);
    console.error("先读 docs/design-references/README.md 选一套视觉语言。");
    process.exit(2);
  }
}

const id = a.id || `Future${a.slug.split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join("")}`;
const exportName = `${a.slug.toUpperCase().replace(/-/g, "_")}_FILM`;
const indexSrc = fs.readFileSync(INDEX, "utf8");
if (indexSrc.includes(`./${a.slug}"`)) {
  console.error(`films/index.ts 已经引用 ./${a.slug}，请换一个 slug。`);
  process.exit(2);
}
if (fs.readdirSync(FILMS_DIR).some((f) => f.endsWith(".ts") && fs.readFileSync(path.join(FILMS_DIR, f), "utf8").includes(`id: "${id}"`))) {
  console.error(`已有影片使用 id: "${id}"，请用 --id 换一个。`);
  process.exit(2);
}

const q = (s) => JSON.stringify(s);
const FRAMES = [300, 400, 360, 440, 380, 340];

const acts = [
  {
    chapter: "01 · 反常识钩子（替换）",
    chapterEn: "The Hook",
    shot: "wide",
    kicker: "01 / THE HOOK",
    title: "这里写\n一个反常识的钩子",
    titleEn: "ONE COUNTERINTUITIVE IDEA",
    stat: ["一个关键数字", "用一句话解释这个数字为什么重要"],
  },
  {
    chapter: "02 · 先看整体结构",
    chapterEn: "Structure First",
    shot: "macro",
    kicker: "02 / STRUCTURE BEFORE MECHANISM",
    title: "先看结构\n再问原理",
    titleEn: "STRUCTURE BEFORE MECHANISM",
    stat: ["结构 → 机制", "先给观众一张能看懂的整体结构图"],
    callout: { x: 96, y: 640, label: "PART NAME", note: "用 6–12 个字标注这个结构", start: 148, end: 310 },
  },
  {
    chapter: "03 · 机制第一步",
    chapterEn: "Mechanism, Part One",
    shot: "orbit",
    kicker: "03 / FOLLOW THE CHANGE",
    title: "关键变化\n发生在哪里",
    titleEn: "WHERE THE CHANGE HAPPENS",
    stat: ["条件 → 变化", "把抽象机制变成一个可见的状态变化"],
  },
  {
    chapter: "04 · 机制第二步",
    chapterEn: "Mechanism, Part Two",
    shot: "top",
    kicker: "04 / MAKE IT VISIBLE",
    title: "把看不见的\n过程放大",
    titleEn: "ZOOM INTO THE INVISIBLE",
    stat: ["1 / 1000000", "用宏观类比或微距镜头建立尺度感"],
    callout: { x: 610, y: 760, label: "SCALE NOTE", note: "接下来要出现的数字或对比", start: 160, end: 320 },
  },
  {
    chapter: "05 · 对比与证据",
    chapterEn: "The Difference",
    shot: "mid",
    kicker: "05 / COMPARE THE STATES",
    title: "前后对比\n才知道差多少",
    titleEn: "BEFORE / AFTER",
    stat: ["2.4×", "用一个可验证的对比数字收束论点"],
    callout: { x: 96, y: 880, label: "EVIDENCE", note: "这条证据来自哪里、说明了什么", start: 150, end: 300 },
  },
  {
    chapter: "06 · 收束", chapterEn: "So What?", shot: "wide", kicker: "06 / SO WHAT",
    title: "所以，\n这意味着什么", titleEn: "SO WHAT DOES IT MEAN",
    stat: ["一句话结论", "别总结全片，只回答「这对观众意味着什么」"],
  },
];

let actBlocks = "";
for (let i = 0; i < acts.length; i += 1) {
  const s = acts[i];
  const subs = [1, 2, 3].flatMap((line) => [
    q(`第 ${i + 1} 章 · 第 ${line} 句中文（替换成你的旁白）`),
    q(`Chapter ${i + 1}, subtitle line ${line} (replace with your copy)`),
  ]);
  actBlocks += `    act({
      chapter: ${q(s.chapter)},
      chapterEn: ${q(s.chapterEn)},
      scene: ${q(a.scene)},
      v: ${i},
      shot: ${q(s.shot)},
      kicker: ${q(s.kicker)},
      title: ${q(s.title)},
      titleEn: ${q(s.titleEn)},
      stat: [${q(s.stat[0])}, ${q(s.stat[1])}],
${s.callout ? `      callouts: [{ x: ${s.callout.x}, y: ${s.callout.y}, label: ${q(s.callout.label)}, note: ${q(s.callout.note)}, start: ${s.callout.start}, end: ${s.callout.end} }],
` : ""}      subs: [${subs.join(", ")}],
      frames: FRAMES[${i}],
    }),
`;
}

const soundtrackBlock = a.noSoundtrack
  ? ""
  : `
  soundtrack: {
    music: { src: "audio/ambient-drone.wav", loop: true, volume: 0.5, fadeOutFrames: 45 },
    cues: [
      { src: "audio/riser.wav", at: 0, volume: 0.5, durationInFrames: 84 },
      ...BOUNDARY_CUES,
    ],
  },`;

const soundtrackHelpers = a.noSoundtrack
  ? ""
  : `
const BOUNDARY_CUES: SoundCue[] = ACT_STARTS.slice(1).flatMap((at) => [
  { src: "audio/whoosh-soft.wav", at: at - 10, volume: 0.5, durationInFrames: 48 },
  { src: "audio/impact-low.wav", at, volume: 0.55, durationInFrames: 45 },
]);
`;

const content = `import type { FilmDef, SoundCue } from "../types";
import { act } from "./helpers";

/* ------------------------------------------------------------------
 * 新片骨架 · ${a.title}
 * 由 npm run new:film 生成，并把本片注册到了 ./index.ts。
 *
 * 使用顺序：
 *   1. 替换每章标题 / 字幕 / 数据卡 / callout 文案。每章只讲一个可见想法 + 一次状态变化。
 *   2. 目前 scene 是占位现有场景 (${a.scene})，v 对应 0–5 章。
 *      正式开写时换成自己的场景；如果是新 key，先在 src/future/types.ts
 *      加 SceneKey，再到 SceneRegistry.tsx 注册实现。
 *   3. FRAMES 故意各不相同：按信息量改，不要全写成 440。
 *      字幕与 callout 的 start/end 仍按旧版 0–440 的“编排坐标”填写，引擎会按 frames 等比缩放。
 *   4. 声音分界由 FRAMES 自动算；改 FRAMES 后不用手改 at。
 *   5. 交付前：npm run qa -- output/${a.slug}.mp4 --strict
 *   6. 设计参考：${design ? `${design.id} — ${design.doc}` : "未选。请先从 docs/design-references/README.md 选 1 个 --design。"}
${design ? ` *      参考要点：${design.summary}\n *      先读参考的 Typography / Layout / Do's and Don'ts，只抄 2–3 条到本片。` : ""}
 * ------------------------------------------------------------------ */

const FRAMES = [${FRAMES.join(", ")}];

const ACT_STARTS: number[] = [];
let cursor = 0;
for (const frames of FRAMES) {
  ACT_STARTS.push(cursor);
  cursor += frames;
}
${soundtrackHelpers}
export const ${exportName}: FilmDef = {
  id: ${q(id)},
  slug: ${q(a.slug)},
  code: ${q(a.code || "EP.XX")},
  title: ${q(a.title)},
  titleZh: ${q(a.zh)},
  titleEn: ${q(a["title-en"] || "EDIT ME")},
  tagline: ${q(a.tagline || "一句话说明这集要讲什么")},
  accent: ${q(a.accent || design?.palette.accent || "#6FE4F5")},
  accentHot: ${q(a["accent-hot"] || design?.palette.accentHot || "#D6F7FF")},
  accent2: ${q(a.accent2 || design?.palette.accent2 || "#B8FF6A")},
  tags: ${q(a.tags || "NEW TOPIC · FUTURE SERIES")},
  next: { title: "NEXT EPISODE", zh: "下一集标题（替换）" },
  subtitleEnSize: 23,
  acts: [
${actBlocks}  ],${soundtrackBlock}
};
`;

fs.writeFileSync(filmPath, content);

let registered = false;
if (!a.noRegister) {
  let index = indexSrc;
  const importBlockEnd = index.lastIndexOf("\n", index.indexOf("export const FUTURE_FILMS"));
  index = `${index.slice(0, importBlockEnd)}\nimport { ${exportName} } from "./${a.slug}";${index.slice(importBlockEnd)}`;
  const arrStart = index.indexOf("export const FUTURE_FILMS");
  const arrEnd = index.indexOf("\n];", arrStart);
  if (arrEnd === -1) throw new Error("找不到 FUTURE_FILMS 数组结尾");
  index = `${index.slice(0, arrEnd)}\n  ${exportName},${index.slice(arrEnd)}`;
  fs.writeFileSync(INDEX, index);
  registered = true;
}

console.log(`\n✅ 已生成 ${path.relative(ROOT, filmPath)}`);
console.log(`   Composition id: ${id} · export: ${exportName}`);
if (design) console.log(`   设计参考: ${design.id} — ${design.doc}\n             ${design.summary}`);
console.log(`   章节时长: ${FRAMES.join(" / ")} 帧 → 正片 ${FRAMES.reduce((x, y) => x + y, 0)} 帧 + 片尾 120 = ${FRAMES.reduce((x, y) => x + y, 0) + 120} 帧 (${((FRAMES.reduce((x, y) => x + y, 0) + 120) / 30).toFixed(1)}s)`);
console.log(`   已注册到 films/index.ts: ${registered ? "是" : "否（--no-register）"}`);
console.log(`   下一步：改文案 → 写场景 → npx remotion render ${id} output/${a.slug}.mp4 → npm run qa -- output/${a.slug}.mp4 --strict`);
console.log(`   ⚠ 当前 scene=${a.scene} 是占位现有场景；正式拍摄前请换成自己的场景。\n`);
