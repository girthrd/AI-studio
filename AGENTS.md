# AI Knowledge Studio — Project Rules

## Mission
Create polished, cinematic educational videos from a topic. The output should feel like a science documentary, not a slide deck with animated text.

## Visual quality bar
- Design every scene around one visible idea and one meaningful action or state change.
- Use a clear visual hierarchy: environment, main subject, supporting detail, and restrained labels.
- Prefer spatial explanations: cutaways, exploded structures, scale comparisons, tracked particles, process flows, and before/after states.
- Avoid repeating generic centered circles, glowing cards, and identical particle loops across scenes.
- Keep on-screen copy concise. Narration carries the explanation; visuals demonstrate it.
- Use a restrained cinematic palette, intentional key/rim lighting, depth, atmospheric separation, and subtle texture. Avoid excessive neon, bloom, and decorative effects.
- Camera movement must reveal or follow the subject. Never add motion only for decoration.
- Keep scene transitions motivated by the story and preserve visual continuity across a video.

## Remotion engineering
- All animation must be deterministic and derived from the Remotion frame. Do not use timers, random values, browser animation APIs, or CSS transitions for frame-driven motion.
- Keep rendering reproducible in Studio and CLI rendering.
- Reuse shared visual systems such as `src/visual/CinematicStage.tsx`; do not duplicate camera, atmosphere, or vignette implementations in individual scenes.
- Preserve existing compositions and generated-storyboard compatibility unless the task explicitly changes them.
- Validate TypeScript and ESLint with `npm run lint`, then render a representative short composition before claiming a visual change is verified.
- Do not add dependencies without updating the lockfile and checking compatibility with the installed Remotion version.

## 3D direction
- The current shared stage is a deterministic 2.5D layer/camera system. Do not describe it as true 3D.
- For true 3D assets, use Three.js / React Three Fiber as a separate enhancement layer, with explicit fallbacks so ordinary Remotion rendering remains stable.
- Use real 3D camera transforms, physically motivated materials, lighting, and depth of field when a scene benefits from them; do not fake these with arbitrary CSS transforms and call them 3D.

## AI storyboard direction
- Prompts must request concrete subject, spatial layers, movement, state changes, composition, and camera intent.
- Validate AI output before writing it to `src/generated/storyboard.json`.
- Do not invent scientific details to satisfy visual complexity. Scientific accuracy takes priority over spectacle.

## 新片质量流程（2026-12-18 起）
- 新片必须按 `docs/QUALITY.md` 制作。旧 30 集与已有 `output/` 不在其范围内，不要顺手返工。
- 视觉语言：新片先从 `docs/design-references/README.md` 的 18 套参考里选 **1 个** `--design` id，读对应 `DESIGN.md` 和 `docs/design-references/VIDEO_PLAYBOOK.md`；只借构图/字体/配色规则，不用品牌 logo、wordmark、官方照片或专有字体。一集只用一套。
- 开新片先用 `npm run new:film -- --slug <slug> --scene <SceneKey> --title "<TITLE>" --zh "<中文名>" --design <id>` 生成骨架（自动注册 index，含 6 章变长时长、callout、声音层与 preset 三色）；再把占位 scene 换成自己的场景。
- 每章用 `ActDef.frames` 写不同的时长，不再全部固定 440 帧；`act()` 里的字幕与 `callouts` 时间仍按 0–440 的编排坐标填写，引擎会等比缩放。
- 每集至少用 2 个 `callouts`；必须写 `FilmDef.soundtrack`（可用 `public/audio/` 的原创起步包，`npm run audio:kit` 可重新生成）。
- 场景沿用现有工具链，但为新片写自己的机位与道具；不要复制另一集只换配色。新片写 `subtitleEnSize: 23`（旧版默认 17.5px）；callout 文案已统一为 label 16px / note 18px。
- 正式渲染用 `remotion.config.ts` 里的质量预设（PNG 帧 / CRF 14 / bt709）；不要用 `--image-format jpeg` 覆盖。迭代时可加 `REMOTION_DRAFT=1`。
- 新片交付前必须跑 `npm run qa -- output/<slug>.mp4 --strict`，看 contact sheet，再人工完整看一遍。
- 已知遗留问题：未完成的 `src/future/scenesRefinedF.tsx` 会让整个 `npm run lint` 失败，与本流程无关；验收新文件时用 `npx eslint <files>` 与过滤后的 `npx tsc --noEmit`。
