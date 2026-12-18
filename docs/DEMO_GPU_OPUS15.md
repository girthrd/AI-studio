# 示范片：GPU · THE ENGINE（15 秒 Opus 5.5 式样片）

- Composition：`GpuOpus15`
- 尺寸 / 帧率：1080×1920 / 30fps / 450 帧 = **15.00 秒**
- 文件：`src/gpu/opus/GpuOpus15.tsx`
- 成片：`output/gpu-opus15.mp4`
- 90 秒知识加长版：[`DEMO_GPU_OPUS90.md`](DEMO_GPU_OPUS90.md)（`GpuOpus90` / `output/gpu-opus90.mp4`）
- 设计参考：**The Verge** — [`design-references/theverge/DESIGN.md`](design-references/theverge/DESIGN.md)
- 声音：`public/audio/pulse-120bpm.wav`（`scripts/make_audio_kit.mjs` 程序合成；`npm run audio:kit` 重新生成）

## 为什么要用这种格式

受 [awesome-opus-5.5](https://github.com/sandbase-lab/awesome-opus-5.5) 启发：Opus 5.5 的爆款短片大多不是视频模型生成的像素，而是**模型写代码 + 浏览器逐帧渲染**的代码动画。
本片就是这条路线在现有 Remotion 项目里的一个可重复的样例：纯代码、确定性、无视频模型、无外部素材。

## 节奏：120 BPM × 30 拍

1 拍 = 15 帧 = 0.5 秒。每个节拍都对应一次画面变化。全片 6 个色块章节，全部用「整块颜色灌满屏幕」的转场，不做 opacity 叠化。

| 拍 | 帧 | 章节 | 画面与文案 |
| --- | --- | --- | --- |
| 0–4 | 0–60 | GPU · THE ENGINE | 巨大 `GPU` 从遮罩里升起；“它本来只想画好一个三角形。”；三角一笔画出来 |
| 4–8 | 60–120 | 01 / PARALLEL | 薄荷色块；CPU 8 个格子逐个亮 → GPU 18×10 核心同时亮；`×10,000` |
| 8–13 | 120–195 | 02 / 16,896 CORES | 紫外色块；数字滚动到 16,896；`CUDA CORES · NVIDIA H100`；SIMT 线程波形 |
| 13–18 | 195–270 | 03 / MEMORY WALL | 黑底；`算得再快，也要等数据。`；巨大的 `WAIT.`；数据柱从跳动到堵塞 |
| 18–23 | 270–345 | 04 / HBM | 薄荷色块；`HBM`；内存层叠从两边被搬进 GPU 旁边；虚线数据总线流动 |
| 23–30 | 345–450 | 05 / THE ENGINE | 矩阵数字雨 + `A × B` → 最终薄荷色 `GPU` + “AI 时代的算力引擎。” |

## 用了 The Verge 的哪些规则

1. **几乎黑底 + 酸性薄荷 / 紫外实心色块**（没有渐变、没有柔光阴影）：`#131313` / `#3CFFD0` / `#5200FF`。
2. **巨大衬线展示字**（Noto Serif SC 600 代 Manuka）：`GPU` / `HBM` / `WAIT.` / `16,896` 都在 280–470px 级别。
3. **等宽大写标签 + 细线边框 + 120 BPM 的 club-flyer 节奏**：`01 / PARALLEL`、`SIMT`、`30 BEATS / 120 BPM / 1080 × 1920`。
4. 只借视觉规则，不用 The Verge 的 logo、wordmark 或官方字体。

## 这个格式与 90 秒 `TopicFilm` 的关系

| | `TopicFilm`（90s，EP.31） | `GpuOpus15`（15s） |
| --- | --- | --- |
| 结构 | 6 章 + 片头 + 片尾，解说字幕 | 30 拍，无字幕，纯 motion design |
| 渲染 | `TopicFilm` 外壳 + 3D 场景 | 独立 `Composition`，纯 HTML/CSS/SVG |
| 音乐 | ambient + SFX | 120 BPM 电子脉冲（每拍必有变化） |
| 目的 | 讲清一个主题 | 用 15 秒让人停下来，建立品牌感 |

两种格式都共用 `remotion.config.ts` 的正式输出配置（PNG / CRF 14 / bt709）。

## 验证命令

```bash
cd ai-knowledge-studio
npx remotion compositions | grep GpuOpus15   # 450 帧 / 15.00 秒
npx remotion render GpuOpus15 output/gpu-opus15.mp4
npm run qa -- output/gpu-opus15.mp4 --strict
```

音频母带（如果 QA 报告响度偏离 -14 LUFS）：

```bash
npx remotion ffmpeg -y -i output/gpu-opus15.mp4 -map 0:v -map 0:a -c:v copy \
  -af loudnorm=I=-14:TP=-2:LRA=11 -c:a aac -b:a 320k -ar 48000 -t 15 \
  -movflags +faststart /tmp/gpu-opus-master.mp4
cp /tmp/gpu-opus-master.mp4 output/gpu-opus15.mp4
npm run qa -- output/gpu-opus15.mp4 --strict
```

## 想复刻类似片子的提示词骨架

- 写清：`15 秒 / 1080×1920 / 30fps / 120 BPM / 30 拍 / 单文件代码动画`。
- 指定一个审美基准，而不是只列功能：“像 The Verge 的科技秀场片头，go all out”。
- 逐拍描述**形变**而不是镜头切换：“同一个方块：token → 地形 → 核心网格 → 内存墙 → HBM 堆叠 → GPU 字标”。
- 明确禁止：opacity 叠化、模糊进出、通用粒子、渐变柔光、模板感、超过 1 秒的静止。
- 指定确定性：全部由帧号 `f` 驱动；不使用 `Date.now()` / `Math.random()` / CSS transition。
- 要求：打开页面、跑通、并给出可自动截帧的播放方式（本片直接由 Remotion 逐帧渲染）。

## 预览

![GPU · THE ENGINE contact sheet](demo-gpu-opus15-contact.png)

实测成片：1080×1920 / 30fps / 15.00s；bt709；AAC 48kHz 立体声；-16.68 LUFS / -1.64 dBTP；`--strict` 通过。
