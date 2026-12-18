# 视频设计参考库（来自 awesome-design-md）

来源：`~/Downloads/awesome-design-md-main.zip`（VoltAgent / awesome-design-md，134 个网站的 `DESIGN.md` 设计系统分析）。
本目录从中选了 **18 个对「科学/科技竖屏视频」最有用的视觉系统**，原样复制 `DESIGN.md`，并额外做了一份用于视频的调色板 preset 与使用指南。

- 上游 License：MIT（见 `LICENSE-UPSTREAM.md`）；少数文件的 frontmatter 里带有 `getdesign.md License` 声明，已原样保留，公开再分发前请自行确认。
- 这些是第三方对网站的设计分析，**不是**品牌官方素材。只借视觉规则：不要使用品牌 logo、wordmark、专属字体文件或官方图片。
- 文档本身是写给网页 UI 的；把它搬到视频时的翻译规则见 [`VIDEO_PLAYBOOK.md`](VIDEO_PLAYBOOK.md)。

## 怎么选（新片第一步）

1. 先看下面的表，按主题/气质选 **1 个** `--design` id。不要混用两套视觉语言。
2. 打开对应的 `DESIGN.md`，只挑 2–3 条你这一集要执行的规则（通常来自「Visual Theme」「Typography」「Layout」「Do's and Don'ts」）。
3. 用生成器把配色带进新片：

```bash
npm run new:film -- --slug quantum-battery --scene quantum-battery \
  --title "QUANTUM BATTERY" --zh "量子电池" --design nvidia
```

`--design` 会把 preset 的 `accent / accentHot / accent2` 填进新片；不传或用 `--accent` 等显式参数覆盖即可。生成器会在文件头注释里记下参考文档路径，提醒作者回来读。

## 18 个参考一览

| `--design` id | 名称 | 一句话抓手 | 建议主题 | accent · accentHot · accent2 |
| --- | --- | --- | --- | --- |
| `runwayml` | **Runway** | 电影感、影像优先：全屏画面、单一几何无衬线、紧凑片名字体、编辑式留白 | videogen, digitalhuman, companion | `#FFFFFF` · `#FFFFFF` · `#7D848E` |
| `apple` | **Apple** | 产品摄影式克制：单主体居中、明暗交替的整屏段落、唯一蓝色点缀 | glasses, ondevice, robot, bci | `#0066CC` · `#2997FF` · `#F5F5F7` |
| `nvidia` | **NVIDIA** | 工程文档感：密集网格、单绿色强调、2px 直角、等宽小标签 | gpu, hbm, cooling, photonics, battery | `#76B900` · `#BFF230` · `#5A8D00` |
| `spacex` | **SpaceX** | 发射纪录片：纯黑/纯白、全大写窄体、满幅硬件影像、无彩色 | rocket, satellite, evtol | `#FFFFFF` · `#F0F0FA` · `#3A3A3F` |
| `tesla` | **Tesla** | 极致减法：全屏产品摄影、单一电光蓝、没有装饰阴影 | evtol, robot, battery, e2e | `#3E6AE1` · `#FFFFFF` · `#F4F4F4` |
| `elevenlabs` | **ElevenLabs** | 声音的编辑杂志：暖白纸面、轻量衬线、粉彩渐变光球 | digitalhuman, companion, education | `#A7E5D3` · `#F4C5A8` · `#C8B8E0` |
| `linear.app` | **Linear** | 深色软件界面：四级表面、薰衣草蓝强调、等宽标签 | agent, vibecode, rag, moe, ondevice | `#5E6AD2` · `#828FFF` · `#F7F8F8` |
| `anthropic` | **Anthropic** | 研究刊物：象牙纸面、无衬线粗引句接衬线正文、细线分栏 | alignment, education, protein | `#E8E6DC` · `#FAF9F5` · `#B0AEA5` |
| `claude` | **Claude** | 温暖编辑排版：陶土色强调、衬线标题、干净阅读版面 | alignment, companion, education | `#CC785C` · `#E8A55A` · `#5DB8A6` |
| `openai` | **OpenAI** | 研究图书馆：近单色外框、颜色只出现在内容影像中、大留白 | attention, cot, rag, agent | `#FFEA8F` · `#FFFFFF` · `#FF9365` |
| `wired` | **Wired** | 科技杂志：严格黑白、衬线大标题、发丝线、直角 | deepfake, alignment, education | `#057DBC` · `#FFFFFF` · `#757575` |
| `theverge` | **The Verge** | 高饱和科技小报：酸性薄荷 + 紫外、超粗展示字、色块卡片 | videogen, digitalhuman, deepfake, agent | `#3CFFD0` · `#FFFFFF` · `#5200FF` |
| `framer` | **Framer** | 海报式字体：巨大负字距、黑底、渐变聚光卡片 | vibecode, agent, education | `#0099FF` · `#FFFFFF` · `#D44DF0` |
| `figma` | **Figma** | 色块章节：单色外框 + 巨型粉彩色块、胶囊形、等宽眉标 | education, agent, vibecode | `#DCEEB1` · `#FFFFFF` · `#C5B0F4` |
| `suno` | **Suno** | 暗房聆听室：近黑底、暖象牙文字、颗粒 aura、编辑衬线 | videogen, companion, education | `#F7F4EF` · `#FD429C` · `#E66121` |
| `oura` | **Oura** | 健康编辑风：暖纸、衬线 + 无衬线、金/鼠尾草大地色 | bci, protein, education | `#2A72DE` · `#DDAA61` · `#849671` |
| `notion` | **Notion** | 温暖工作台：深蓝 hero、紫色 CTA、粉彩卡片、插画 | education, rag, vibecode, agent | `#5645D4` · `#D6B6F6` · `#FF64C8` |
| `vercel` | **Vercel** | 开发者精度：黑白墨色、几何无衬线 + 等宽、网格渐变 | vibecode, ondevice, agent | `#0070F3` · `#50E3C2` · `#FF0080` |

> 「建议主题」只是按内容气质做的首轮推荐，不是硬规则。核心是：**一集只用一套语言**。

## 这些文档里最「值钱」的东西

- **Runway / SpaceX / Tesla / Apple**：画面就是设计。全屏只放一个主体，界面/文字退后；摄影与 3D 的构图优先级高于装饰。
- **NVIDIA / Linear / Vercel**：技术感来自网格、直角、等宽标签、单强调色，而不是更多的发光粒子。
- **Anthropic / Claude / OpenAI / Wired**：编辑式排版 — 巨大而克制的展示字、衬线/无衬线配对、发丝线、低密度留白。
- **Framer / The Verge / Figma**：节奏断裂 — 整屏色块、渐变聚光卡片、海报级负字距，用来做「章节转场」。
- **ElevenLabs / Suno**：声音/创作类主题的氛围 — 暗房、暖象牙、粉彩或颗粒 aura。
- **Oura / Notion**：健康/教育题材的 warm minimal 路线。

## 文件结构

```
docs/design-references/
├── README.md                 ← 本文件
├── VIDEO_PLAYBOOK.md         ← 从网页设计翻译到竖屏视频的规则
├── presets.json              ← 18 套视频用 accent 预设（new:film 读取）
├── LICENSE-UPSTREAM.md
├── runwayml/DESIGN.md
├── apple/DESIGN.md
├── nvidia/DESIGN.md
├── ...                       ← 共 18 份，原样复制
```

## 小提醒

- 部分参考是**浅色底**（Anthropic、Oura、Notion、Figma 等）；当前 `TopicFilm` 的外壳默认是暗色。先借它们的字体层级、配色与构图规则；要做整章浅色，需要在场景层自己实现，并保证字幕/标题的对比度。
- 文档里的 px 是桌面网页尺度。到了 1080×1920 竖屏，要按 `VIDEO_PLAYBOOK.md` 里的比例重新取值，不要直接照抄。
