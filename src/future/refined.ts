/** 精修版场景通用缓动与插值工具（纯函数，全部由章节进度 p 驱动） */
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** 平滑缓动（smoothstep） */
export const ease = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/** 章节进度 p 在 [a, b] 区间内的平滑进度（0..1） */
export const seg = (p: number, a: number, b: number) => ease((p - a) / (b - a));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const lerp3 = (
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** 带弧高的空间插值：用于探针、数据包、子任务的飞行轨迹 */
export const arc3 = (
  a: [number, number, number],
  b: [number, number, number],
  t: number,
  lift: number,
): [number, number, number] => {
  const e = ease(t);
  return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) + Math.sin(e * Math.PI) * lift, lerp(a[2], b[2], e)];
};

/** 一次性事件进度：在 [start, start + span] 内返回 0..1，否则返回 null（配合 PulseRing 等单次触发效果） */
export const eventT = (p: number, start: number, span: number): number | null => {
  const t = (p - start) / span;
  return t > 0 && t < 1 ? t : null;
};

/** 分轮事件进度：将 [start, start + rounds * span] 划分为多轮，返回轮次与轮内进度 */
export const roundProgress = (
  p: number,
  start: number,
  span: number,
  rounds: number,
): { round: number; u: number } => {
  const raw = (p - start) / span;
  if (raw < 0) return { round: -1, u: 0 };
  const round = Math.min(rounds - 1, Math.floor(raw));
  if (raw >= rounds) return { round, u: 1 };
  return { round, u: clamp01(raw - round) };
};
