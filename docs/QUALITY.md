# 新片质量手册（Future 系列）

> 适用范围：**从 2026-12-18 起新建的影片**。已有的 30 集 `future` 脚本、场景与 `output/` 成片不受影响，也不会被这批改动自动重渲染。

这份手册配套的共享能力已经写进引擎。新片用上它们，就不必再靠复制旧集的固定版式。

## 0. 先选一套视觉语言

从 [`design-references/README.md`](design-references/README.md) 的 18 套参考里选 **1 个** `--design` id，再读对应 `DESIGN.md` 与 [`design-references/VIDEO_PLAYBOOK.md`](design-references/VIDEO_PLAYBOOK.md)。生成新片时带上 `--design`，会把那套参考的 accent 三色自动写进 FilmDef；把参考 id 与 2–3 条要执行的规则写在文件头注释里。

一集只用一套视觉语言。只借构图/字体/配色规则，不使用品牌 logo、wordmark、官方图片或专有字体文件。

## 1. 新增的共享能力

| 能力 | 位置 | 只有新片会用到什么 |
| --- | --- | --- |
| 每章可变时长 | `ActDef.frames`（`src/future/types.ts`）、`src/future/Film.tsx` | 不写时仍是旧版 440 帧；写了就按自己的长短走 |
| 每集独立片长 | `filmDuration(film)`，`src/Root.tsx` 已改为逐集计算 | 从 92 秒解放出来，总长由章节时长决定 |
| 可选声音层 | `FilmDef.soundtrack`、`src/future/Soundtrack.tsx` | 不写时和以前一样静音；写了才挂 `<Audio>` |
| 章节标注 | `ActDef.callouts`、`FilmCallout` | 旧组件一直没被使用；新片应真正用它做结构标注 |
| 新片字幕字号 | `FilmDef.subtitleEnSize` | 不写时沿用旧版 17.5px；新片建议 22–24px |
| 高质量渲染预设 | `remotion.config.ts` | 正式渲染默认 PNG 帧 + CRF 14 + bt709 + 320k AAC |
| 成片质检 | `npm run qa -- <mp4>` | 自动检查规格/音轨/亮度/静帧并生成 contact sheet |

### 1.1 章节时长怎么写

```ts
act({ ...旧参数, frames: 360 })
```

- 章节内部所有用「帧」写的叠加层时间，仍然按旧版 **0–440 的写法**填（`cues()` 的 `start/end`、`callouts` 的 `start/end` 都不用改）。
- 引擎会按 `frames / 440` 统一缩放标题、数据卡、字幕、callout 和片头动画；场景本身的进度本来就是按章节归一化的，也会跟着走。
- 这样同一段章节文案只需改一个 `frames` 就能试出更紧或更松的节奏。
- 建议范围：首章 330–420 帧（3–5 秒钩子 + 一句核心问题），中间章 360–520，最后一章 300–420。**不要所有章节都写同一个数。**

### 1.2 声音层怎么写

```ts
export const EXAMPLE_FILM: FilmDef = {
  // ...id / slug / code / title / accent / tags / next 等原有字段
  acts: [
    act({ /* ... */ frames: 340 }),
    act({ /* ... */ frames: 420 }),
    // ...
  ],
  soundtrack: {
    music: { src: "audio/ambient-drone.wav", loop: true, volume: 0.22, fadeOutFrames: 45 },
    cues: [
      { src: "audio/riser.wav", at: 0, volume: 0.35, durationInFrames: 84 },
      { src: "audio/whoosh-soft.wav", at: 328, volume: 0.45, durationInFrames: 48 },
      { src: "audio/impact-low.wav", at: 340, volume: 0.5, durationInFrames: 45 },
      { src: "audio/ui-tick.wav", at: 700, volume: 0.35, durationInFrames: 5 },
    ],
  },
};
```

- `src` 是 `public/` 下的相对路径，例如 `audio/whoosh-soft.wav`。
- `music` / `ambience` 的 `volume` 是线性增益（默认 0.25 / 0.2）；`startAt` 以整片帧计；`fadeInFrames` / `fadeOutFrames` 默认已设在 `Soundtrack.tsx` 里。
- `cues[].at` 是**整片绝对帧号**。章节在整片时间线上的起点等于「前面各章 frames 之和」（章间 12 帧 overlap 只影响 Sequence 起点，不改变这个边界）；灯光转场在边界前 10 帧开始，所以音效一般放在 `boundary - 10` 到 `boundary` 之间最自然。
- `cues[].durationInFrames` 不写时默认 300 帧；短音效请写实际长度（1 秒 = 30 帧）。
- 音量最终以 `npm run qa` 测到的响度为准，目标约 **-14 LUFS**、true peak < -1 dBTP。先做音乐 + 转场音效，再考虑旁白。

### 1.3 声音起步包

`npm run audio:kit` 会用 `scripts/make_audio_kit.mjs` 重新生成（确定性）一套原创合成音效，放在 `public/audio/`：

| 文件 | 时长 | 用途 |
| --- | --- | --- |
| `ambient-drone.wav` | 32s（可循环） | 低音量氛围垫底 |
| `whoosh-soft.wav` | 1.6s | 章节/镜头转场 |
| `impact-low.wav` | 1.5s | 重音落点 |
| `riser.wav` | 2.8s | 进入下一章前的推力 |
| `ui-tick.wav` | 0.16s | 状态切换/数据出现 |

它们是程序合成的，没有版权问题；也可以随时放进自己的素材替换。详细说明见 `public/audio/README.md`。

## 2. 新片 Checklist

### 视觉语言

- [ ] film 文件头注释写了 1 个 design id + 2–3 条要执行的规则。
- [ ] 只使用 preset 的一组 `accent / accentHot / accent2`；同一帧强调色 ≤ 2–3 处，中性色占 80–90%。
- [ ] 至少一次明暗或密度节奏变化；首 3–5 秒是最强画面/反常识钩子。
- [ ] 字号角色 ≤ 3 个 / 帧；巨大标题一集用 2–4 次，不要每章都海报化。

### 叙事与节奏

- [ ] 5–8 章；每章一个可见的想法 + 一次状态变化。
- [ ] 章节时长有差异（`frames` 不全相同）；首章 3–5 秒内给出钩子，不急着念完整标题。
- [ ] 每章内部有清晰的「起 → 变 → 落」，不要一整章只有一个缓慢环绕。
- [ ] 镜头为内容服务：建立用 wide，机制用 macro/orbit，结果用 mid/top；相邻章别用同一种运动。
- [ ] 每集至少用 2 个 `callouts` 标注结构/数值，而不是把说明塞进标题。

### 画面

- [ ] 主体占画面中上部主要区域；避免下方出现大片无信息的死黑。
- [ ] 新章有新环境/新道具，不是同一展台换颜色。
- [ ] 高光不要爆；光晕有阈值、有节制。
- [ ] 3D 场景设置 `shadows` + `filmic` + `dpr={1.5}`，并像 `scenesRefined*.tsx` 那样为各 `v` 写独立机位。
- [ ] 不要复制另一集的场景后只换配色。

### 文字

- [ ] 中文字幕 44px 可以保留；新片用 `subtitleEnSize: 23` 把英文字幕从旧版 17.5px 提到 23px。
- [ ] callout 的 note ≥ 16px；all-caps 标签的 letterSpacing 不要超过 2–3px。
- [ ] 片头、数据卡、字幕、callout 的时间都写在 0–440 的「编排坐标」里；`frames` 会等比缩放。

### 渲染前

- [ ] 用 `REMOTION_DRAFT=1` 做低质量试渲染（JPEG 帧），不要用正式配置反复调。
- [ ] 正式渲染**不要**加 `--image-format jpeg` / `--crf 18` 覆盖配置。
- [ ] 新片必须设置 `soundtrack` 并混合到目标响度。
- [ ] `npm run qa -- output/<name>.mp4 --strict` 通过，并人工看 contact sheet 与完整成片。

## 3. 命令

```bash
cd ai-knowledge-studio

# 快速草稿（JPEG 帧，旧式默认 CRF，不写 bt709 标记；仅用于迭代）
REMOTION_DRAFT=1 npx remotion render <CompositionId> /tmp/draft.mp4 --frames=0-300

# 正式成片：PNG 帧 + CRF 14 + bt709 + AAC 320k（由 remotion.config.ts 提供）
npx remotion render <CompositionId> output/<slug>.mp4

# 成片质检（加 --strict 让警告变成退出码 1；可 --samples 18）
npm run qa -- output/<slug>.mp4 --strict

# 重新生成声音起步包
npm run audio:kit
```

> 旧成片（例如 `future-agent.mp4`）跑 QA 会报「无音轨 / yuvj420p / bt470bg」等警告——那是历史规格，不代表它需要被返工。

## 4. 质量检查看什么

`scripts/qa_video.mjs` 会：

1. 用项目自带的 ffprobe 读规格（分辨率、fps、codec、像素格式、色彩空间、码率、音轨）并写报告；
2. 用 loudnorm 测整体响度与 true peak；
3. 均匀抽帧统计平均亮度、标准差与相邻帧差，发现黑场/疑似静帧；
4. 生成 `qa/<name>-contact.png`（4 列缩略图）和 `qa/<name>.qa.json`。

自动检查只能挡住明显问题，**最终仍要看 contact sheet 与完整视频**：节奏是否拖、字幕是否读得完、声音是否对得上画面。

如果 QA 报「响度偏离 -14 LUFS」或 true peak 过高，可做一次只重编码音频的母带（视频流直接 copy）：

```bash
npx remotion ffmpeg -y -i output/<slug>.mp4 -map 0:v -map 0:a -c:v copy \
  -af loudnorm=I=-14:TP=-2:LRA=11 -c:a aac -b:a 320k -ar 48000 \
  -t <秒数> -movflags +faststart /tmp/master.mp4
cp /tmp/master.mp4 output/<slug>.mp4
npm run qa -- output/<slug>.mp4 --strict
```

`WORLD MODELS` 示范片就是这样把 -21.3 LUFS 调到 -15.1 LUFS / -1.79 dBTP 并让 `--strict` 通过的。

## 5. 新片骨架

```bash
npm run new:film -- --slug quantum-battery --scene agent \
  --title "QUANTUM BATTERY" --zh "量子电池" --code EP.31 --design nvidia
```

脚本 `scripts/new_film.mjs` 会：

- 生成 `src/future/films/<slug>.ts`：6 章不同时长 `[300, 400, 360, 440, 380, 340]`（78 秒）、3 个 callout、`subtitleEnSize: 23`、由章节边界自动算 `at` 的 whoosh / impact 音效与 `ambient-drone` 铺底；
- 带 `--design <id>` 时会把参考的 preset 三色填进 accent 字段，并把参考文档路径写进文件头注释（显式 `--accent` 等仍可覆盖）；
- 自动在 `films/index.ts` 中加 import 与数组条目（不想自动注册加 `--no-register`；不要声音层加 `--no-soundtrack`）；
- 不覆盖任何已存在的 film 文件 / slug / id 或 Composition id。

注意：`--scene` 必须是 `types.ts` 里已注册的 `SceneKey`。刚生成时它只是**占位场景**，`v: 0–5` 也假定该场景支持这 6 章；正式开写时把它换成你自己的场景（新 key 要同时在 `types.ts` 与 `SceneRegistry.tsx` 注册）。骨架只解决编排层，3D 场景仍然要针对主题新写。

生成后先改文案，再检查时长：

```bash
npx remotion compositions | grep <CompositionId>
```

## 6. 已知约束

- 新片仍要在 `src/future/Film.tsx` 的 `TopicFilm` 架构内：一个 `FilmDef` + 一个注册在 `SceneRegistry` 的 `SceneKey`。
- 音频组件 `Audio` 来自 Remotion，声音文件在 `public/`，渲染时用 `staticFile()` 读取。
- 不要同时改动旧 30 集的 `frames`、字幕时间或已渲染的 `output/`；要改就是另一项「重制」任务。
- 当前 `scenesRefinedF.tsx`（数字人精修）仍有既有的 `no-undef` / unused 类型错误，会让整个 `npm run lint` 失败；它与本次「新片质量」改动无关，验收新文件时可用：
  `npx eslint <改动文件> && npx tsc --noEmit 2>&1 | grep -v scenesRefinedF`
