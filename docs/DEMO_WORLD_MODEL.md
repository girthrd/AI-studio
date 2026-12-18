# 示范片：WORLD MODELS · 世界模型（EP.31）

这是一支 90 秒的科技/AI 竖屏示范片，用来演示 2026-12-18 之后的新片质量管线。

- Composition：`FutureWorldModel`
- 文件：`src/future/films/world-model.ts`、`src/future/scenesWorldModel.tsx`
- 场景 key：`worldmodel`
- 成片：`output/world-model.mp4`
- 视觉参考：**framer** — [`design-references/framer/DESIGN.md`](design-references/framer/DESIGN.md)

## 它演示了哪些新能力

| 能力 | 在本片里怎么用 |
| --- | --- |
| 逐章可变时长 | `FRAMES = [330, 460, 420, 480, 440, 450]`：正片 2580 帧 + 片尾 120 帧 = 2700 帧 = **90 秒** |
| 视觉参考 preset | `--design framer`：`#0099FF` 主强调、`#FFFFFF` 高光、`#D44DF0` 副强调；黑底贯穿全片 |
| 章节 callout | 共 6 个：OBSERVATION / PREDICTION / LATENT STATE / ROLLOUT / ACTION / ERROR COMPOUNDS |
| 声音层 | `ambient-drone` 循环铺底 + `riser` 开场 + 章节边界 whoosh / impact + 3 个 `ui-tick` 状态提示 |
| 英文字幕字号 | `subtitleEnSize: 23`（旧版默认 17.5） |
| 新片骨架 | 由 `npm run new:film` 生成后再填写；已在 `films/index.ts` 注册 |
| QA | `npm run qa -- output/world-model.mp4 --strict`（contact sheet + 规格/响度/亮度检查） |

## 六章结构

| # | 时长（帧） | 章节 | 画面（`worldmodel` 的 v） |
| --- | --- | --- | --- |
| 01 | 330 | 下一个词，不够了 | token 队列 → 压缩成一个状态 → 微型世界显形（v0） |
| 02 | 460 | 世界模型是什么 | 观察画面 → latent core → 预测画面（v1） |
| 03 | 420 | 潜空间里有什么 | 微距环绕的潜空间晶格，激活波扫过（v2） |
| 04 | 480 | 一个现在，很多未来 | 一个状态分成 5 条轨迹，终点是 5 张未来画面（v3） |
| 05 | 440 | 能交互，才算懂 | 一辆 rover 面对两条候选路径；选中动作，走出一条未来（v4） |
| 06 | 450 | 会想，还要想得对 | 长程轨迹穿过三道门，预测逐渐偏离真值（v5） |

## 用了 framer 的哪几条规则

只挑 3 条，不做网页 UI 复刻：

1. **黑底贯穿**：`#06070B` 场景 + 深蓝→紫的渐变 aura，不插浅色章节。
2. **一个主强调色**：`#0099FF` 只标发生变化的 token、状态与轨迹；`#D44DF0` 只做辅助极端光。
3. **渐变聚光卡片**：每条「未来」的终点是一张蓝→紫渐变画面卡（`makeFutureCard`），对应 Framer 的 gradient spotlight cards。

## 验证命令

```bash
cd ai-knowledge-studio
npx remotion compositions | grep FutureWorldModel   # 2700 帧 / 90.00 秒
npx remotion render FutureWorldModel output/world-model.mp4
npm run qa -- output/world-model.mp4 --strict
```

本次成片实测：1080×1920 / 30fps / h264 / yuv420p / bt709 / 90.00s；AAC 48kHz 立体声；
loudnorm 后 **-15.11 LUFS、true peak -1.79 dBTP**；`--strict` 通过，contact sheet 见 `qa/world-model-contact.png`。

> 新片正式渲染使用 `remotion.config.ts` 的 PNG 帧 + CRF 14 + bt709。草稿请加 `REMOTION_DRAFT=1`。

## 预览

![WORLD MODELS contact sheet](demo-world-model-contact.png)
