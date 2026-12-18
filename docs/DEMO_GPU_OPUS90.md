# GPU · THE ENGINE — 90 秒完整版

15 秒样片的加长知识版：保留同一套 **The Verge 式色块 + 巨大衬线字 + 120 BPM** 的视觉与声音，加入 5 个知识章节。

> 15 秒原版仍在 `GpuOpus15` / `output/gpu-opus15.mp4`；这一版 0–15 秒直接复用了它（静音，共享 90 秒音轨），从 15 秒起进入新章节。

- Composition：`GpuOpus90`
- 规格：1080×1920 · 30fps · 2700 帧 · **90.00 秒** · **180 拍 @ 120 BPM**
- 文件：`src/gpu/opus/GpuOpus90.tsx`
- 成片：`output/gpu-opus90.mp4`
- 与 15 秒样片的关系：0–15 秒 = `GpuOpus15`（静音版本，带自己的 HUD `… / 90`）；15–90 秒为五章新内容
- 声音：`public/audio/pulse-120bpm-90.wav`（`scripts/make_audio_kit.mjs` 生成，90 秒连续的 120 BPM pulse）

## 章节表

| 时间 | 拍 | 章节 | 知识内容 |
| --- | --- | --- | --- |
| 0–15s | 0–30 | PROLOGUE · 15s 样片 | 从“画三角形”到并行、16,896 核心、内存墙、HBM、矩阵 → 作为预告/钩子 |
| 15–30s | 30–60 | 01 / INSIDE THE GPU | 一颗 H100 SXM：132 SM；每个 SM 128 CUDA 核心 → 132×128=16,896；CUDA / Tensor / RT 三种核心 |
| 30–45s | 60–90 | 02 / THE MAIN BATTLEFIELD | 矩阵乘法 = 一行×一列点积；32³=32,768 次乘加；Tensor Core；528 个；FP32→TF32→FP16/BF16→FP8，FP8 吞吐约 2× FP16 |
| 45–60s | 90–120 | 03 / MEMORY & BANDWIDTH | 存储层级：寄存器/共享内存/L2 50MB/HBM3 80GB 3.35TB/s；算术强度 OPS/BYTE；Roofline；带宽就是新的算力 |
| 60–75s | 120–150 | 04 / SCALE OUT | GPT-3 175B 的 FP16 权重≈350GB；一张 H100 80GB；NVLink 900GB/s（约 PCIe 5.0 的 7 倍）；数据/张量/流水线/专家并行；AllReduce；MFU |
| 75–90s | 150–180 | 05 / THE WALLS | 700W/张、10 万张≈70MW；HBM 带宽；814mm² / 800 亿晶体管；拆墙方向：chiplet、HBM4、硅光、FP4/FP8；结尾 |

## 这 90 秒里加了哪些知识

- **H100 的算式**：132 个 SM × 每个 SM 128 个 FP32 CUDA 核心 = 16,896 个 CUDA 核心；每个 SM 4 个 Tensor Core × 132 = 528 个 Tensor Core。
- **矩阵乘法**：GEMM；一个 C 元素是一行与一列的点积；一个 32×32 的矩阵块需要 32³ = 32,768 次乘加。
- **精度换吞吐**：FP32 → TF32 → FP16/BF16 → FP8；NVIDIA 规格下 H100 的 FP8 Tensor Core 峰值约为 FP16 的 2 倍；混合精度、舍入误差与稳定性。
- **内存层级**：寄存器 → 共享内存（每 SM 最高约 228KB）→ L2（50MB）→ HBM3（80GB，3.35TB/s，5 stacks）。
- **算术强度 / Roofline**：`AI = OPS / BYTE`；峰值性能 ≤ min(算力峰值, 带宽 × 算术强度)；memory-bound vs compute-bound。
- **规模**：GPT-3 175B 的 FP16 权重约 350GB（仅权重）；H100 单卡 80GB；NVLink 900GB/s；数据/张量/流水线/专家并行；AllReduce；MFU。
- **墙与下一步**：H100 SXM 700W、10 万张约 70MW；814mm² / 800 亿晶体管；chiplet、HBM4、硅光子、FP4/FP8。

数据取自 NVIDIA 官方 H100 产品页与 Hopper 架构深读；这里是科普性四舍五入（如 10 万张 × 700W = 70MW 只算 GPU 芯片，不含网络/散热/主机）。

## 声音

- `pulse-120bpm-90.wav` 是 90 秒连续 120 BPM：kick / snare / 8 分音符 hat / C minor bass / arp / 每 15 秒一个 riser build。
- 0–15 秒额外复刻了 15 秒样片里的 impact / riser 提示音；15/30/45/60/75 秒各有一个 impact，给色块转场落点。
- 用 `npm run audio:kit` 可以全部重新生成（纯程序合成、无外部素材）。

## 验证命令

```bash
cd ai-knowledge-studio
npx remotion compositions | grep GpuOpus90   # 2700 帧 / 90.00 秒
npx remotion render GpuOpus90 output/gpu-opus90.mp4
npm run qa -- output/gpu-opus90.mp4 --strict
```

若 QA 报响度超出 ±3 LU，可做只重编码音频的母带（视频流直接 copy）：

```bash
npx remotion ffmpeg -y -i output/gpu-opus90.mp4 -map 0:v -map 0:a -c:v copy \
  -af loudnorm=I=-14:TP=-2:LRA=11 -c:a aac -b:a 320k -ar 48000 -t 90 \
  -movflags +faststart /tmp/gpu-opus90-master.mp4
cp /tmp/gpu-opus90-master.mp4 output/gpu-opus90.mp4
npm run qa -- output/gpu-opus90.mp4 --strict
```

## 参考

- NVIDIA H100 GPU 产品页：https://www.nvidia.com/en-us/data-center/h100/
- NVIDIA Hopper 架构深读：https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/
- 视觉与节奏方法：[awesome-opus-5.5 prompt guide](https://github.com/sandbase-lab/awesome-opus-5.5/blob/main/docs/prompt-guide.md)
- 本仓库设计参考：[`design-references/theverge/DESIGN.md`](design-references/theverge/DESIGN.md)

## 实测

1080×1920 / 30fps / 90.00s；h264 yuv420p bt709；AAC 48kHz 立体声；
`--strict` QA 通过：**-14.20 LUFS、true peak -1.83 dBTP**。

![GPU · THE ENGINE 90s contact sheet](demo-gpu-opus90-contact.png)
