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
