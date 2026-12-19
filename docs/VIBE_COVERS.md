# VIBE 知识大赏 · 统一封面

为 VIBE 知识大赏系列做的 **9:16 统一封面系统**：同一套薄荷色顶栏、超巨大中文标题、紫色作者区、头像印章，以及每期不同的标题/期号/标语。

- 模板：`src/covers/VibeCover.tsx`（Remotion composition `VibeCover`，1080×1920）
- 清单：`scripts/covers_manifest.json`
- 批量命令：`npm run covers`
- 批量输出：`docs/covers/`（**32 张**：EP.01–EP.31 + SP.01 GPU 特辑）
- 预览总览：`docs/vibe-covers-contact.jpg`
- 打包下载：[vibe-covers.zip](vibe-covers.zip)
- 海报字：Noto Serif SC（仓库自带） / 等宽：JetBrains Mono（仓库自带）

> 期号和标题来自项目里的 31 期 `Future` films；额外加了一张 **SP.01 GPU 算力引擎**（对应 90 秒 GPU 完整版）。
> 如果真实的 VIBE 知识大赏片单不同，只需改 `scripts/covers_manifest.json` 后重跑 `npm run covers`。

## 统一模板的固定元素

1. **顶部薄荷色带** `#3CFFD0`：`■ VIBE 知识大赏` + 期号 `EP.03`。全系列固定位置。
2. **超巨大衬线中文标题**：根据标题长度自动缩放，最后一行为薄荷色。
3. **题目下方**：英文名 `PARALLEL` + 一句话钩子；统一使用 `title/tagline`。
4. **巨型期号水印 + VIBE 描边字**：填充中段留白，也是系列识别符号。
5. **底部紫色作者区** `#5200FF`：圆形头像 + 薄荷色 `V` 徽章 + `局外观察 OUTSIDE VIEW` + `girthrd` + 抖音号。
6. 固定底部小字：`EVERY EPISODE · ONE IDEA`。

## 头像

头像来自你给的抖音主页截图，裁成 344×344 圆形并使用；截图里原有的绿色「+」关注按钮被 **薄荷色 V 徽章**盖住。
原始裁切：`public/cover/avatar-girthrd.png`；带透明圆形蒙版：`public/cover/avatar-girthrd-round.png`。

## 加一期新封面

1. 在 `scripts/covers_manifest.json` 增加一条：`code / slug / titleZh / titleEn / tagline / tags`。
2. 生成这一张（或全部）：

```bash
cd ai-knowledge-studio
npm run covers -- --only new-slug
npm run covers
```

脚本默认输出到 `docs/covers/`，文件名 `vibe-cover-EPxx-slug.png`；可用 `--out <dir>` 改输出路径。
生成器只在 `VibeCover` 模板里换文字，不改变设计，所以后续每期保持统一。

## 预览（32 张）

![VIBE 知识大赏 contact sheet](vibe-covers-contact.jpg)

## 全部封面

| 期号 | 标题 | slug | 文件 |
| --- | --- | --- | --- |
| EP.01 | 注意力机制 | `attention` | [vibe-cover-EP01-attention.png](covers/vibe-cover-EP01-attention.png) |
| EP.02 | 扩散模型 | `diffusion` | [vibe-cover-EP02-diffusion.png](covers/vibe-cover-EP02-diffusion.png) |
| EP.03 | GPU 并行计算 | `gpu` | [vibe-cover-EP03-gpu.png](covers/vibe-cover-EP03-gpu.png) |
| EP.04 | 思维链推理 | `cot` | [vibe-cover-EP04-cot.png](covers/vibe-cover-EP04-cot.png) |
| EP.05 | 高带宽内存 | `hbm` | [vibe-cover-EP05-hbm.png](covers/vibe-cover-EP05-hbm.png) |
| EP.06 | 量子计算 | `quantum` | [vibe-cover-EP06-quantum.png](covers/vibe-cover-EP06-quantum.png) |
| EP.07 | 激光雷达与自动驾驶 | `lidar` | [vibe-cover-EP07-lidar.png](covers/vibe-cover-EP07-lidar.png) |
| EP.08 | AI 数据中心液冷 | `cooling` | [vibe-cover-EP08-cooling.png](covers/vibe-cover-EP08-cooling.png) |
| EP.09 | 脑机接口 | `bci` | [vibe-cover-EP09-bci.png](covers/vibe-cover-EP09-bci.png) |
| EP.10 | 低轨卫星互联网 | `satellite` | [vibe-cover-EP10-satellite.png](covers/vibe-cover-EP10-satellite.png) |
| EP.11 | AI 智能体 | `agent` | [vibe-cover-EP11-agent.png](covers/vibe-cover-EP11-agent.png) |
| EP.12 | 说人话写程序 | `vibecode` | [vibe-cover-EP12-vibecode.png](covers/vibe-cover-EP12-vibecode.png) |
| EP.13 | 人形机器人 | `robot` | [vibe-cover-EP13-robot.png](covers/vibe-cover-EP13-robot.png) |
| EP.14 | AI 眼镜 | `glasses` | [vibe-cover-EP14-glasses.png](covers/vibe-cover-EP14-glasses.png) |
| EP.15 | 端侧大模型 | `ondevice` | [vibe-cover-EP15-ondevice.png](covers/vibe-cover-EP15-ondevice.png) |
| EP.16 | 混合专家大模型 | `moe` | [vibe-cover-EP16-moe.png](covers/vibe-cover-EP16-moe.png) |
| EP.17 | AI 视频生成 | `videogen` | [vibe-cover-EP17-videogen.png](covers/vibe-cover-EP17-videogen.png) |
| EP.18 | AI 换脸与防骗 | `deepfake` | [vibe-cover-EP18-deepfake.png](covers/vibe-cover-EP18-deepfake.png) |
| EP.19 | AI 陪伴 | `companion` | [vibe-cover-EP19-companion.png](covers/vibe-cover-EP19-companion.png) |
| EP.20 | 低空经济飞行汽车 | `evtol` | [vibe-cover-EP20-evtol.png](covers/vibe-cover-EP20-evtol.png) |
| EP.21 | 检索增强生成 | `rag` | [vibe-cover-EP21-rag.png](covers/vibe-cover-EP21-rag.png) |
| EP.22 | 固态电池 | `battery` | [vibe-cover-EP22-battery.png](covers/vibe-cover-EP22-battery.png) |
| EP.23 | 硅光互连 | `photonics` | [vibe-cover-EP23-photonics.png](covers/vibe-cover-EP23-photonics.png) |
| EP.24 | AI 科学家 | `protein` | [vibe-cover-EP24-protein.png](covers/vibe-cover-EP24-protein.png) |
| EP.25 | 可控核聚变 | `fusion` | [vibe-cover-EP25-fusion.png](covers/vibe-cover-EP25-fusion.png) |
| EP.26 | AI 对齐 | `alignment` | [vibe-cover-EP26-alignment.png](covers/vibe-cover-EP26-alignment.png) |
| EP.27 | AI 数字人 | `digitalhuman` | [vibe-cover-EP27-digitalhuman.png](covers/vibe-cover-EP27-digitalhuman.png) |
| EP.28 | AI 教育 | `education` | [vibe-cover-EP28-education.png](covers/vibe-cover-EP28-education.png) |
| EP.29 | 端到端智驾 | `e2e` | [vibe-cover-EP29-e2e.png](covers/vibe-cover-EP29-e2e.png) |
| EP.30 | 可回收火箭 | `rocket` | [vibe-cover-EP30-rocket.png](covers/vibe-cover-EP30-rocket.png) |
| EP.31 | 世界模型 | `world-model` | [vibe-cover-EP31-world-model.png](covers/vibe-cover-EP31-world-model.png) |
| SP.01 | GPU 算力引擎 | `gpu-the-engine` | [vibe-cover-SP01-gpu-the-engine.png](covers/vibe-cover-SP01-gpu-the-engine.png) |
