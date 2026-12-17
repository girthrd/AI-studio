/** 确定性 2D 刚体圆盘碰撞：用于 3D 渲染的纯数学模拟（不依赖任何随机时间源） */

export const BALL_FPS = 30;
export const BALL_TOTAL_FRAMES = 360;
export const BALL_COUNT = 14;

/** 模拟空间半宽 / 半高（世界单位） */
export const ARENA_HALF_W = 2.15;
export const ARENA_HALF_H = 3.15;

const SUBSTEPS = 8;
const DT = 1 / (BALL_FPS * SUBSTEPS);

export type BallState = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  m: number;
  /** 视觉变体：0 镜面铬 / 1 金铜 / 2 紫玻璃 / 3 黑曜 / 4 发光核 */
  kind: number;
  z: number;
};

export type Impact = {
  /** 事件发生的帧（含小数） */
  at: number;
  x: number;
  y: number;
  /** 0~1 的视觉强度 */
  power: number;
  /** 0 球-球碰撞 / 1 边界碰撞 */
  wall: number;
  tint: number;
};

export type BallSim = {
  frames: BallState[][];
  impacts: Impact[];
  /** 每帧的碰撞次数统计 */
  collisionsPerFrame: number[];
  initialEnergy: number;
  initialMomentum: number;
};

const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const kindFor = (i: number) => {
  if (i === 0) return 4;
  if (i % 5 === 1) return 0;
  if (i % 5 === 2) return 1;
  if (i % 5 === 3) return 2;
  return i % 2 === 0 ? 0 : 3;
};

const createInitial = (): BallState[] => {
  const rnd = mulberry32(20261217);
  const balls: BallState[] = [];
  const radii = [0.52, 0.34, 0.3, 0.28, 0.25, 0.22, 0.2, 0.32, 0.27, 0.24, 0.3, 0.22, 0.26, 0.36];
  let guard = 0;
  while (balls.length < BALL_COUNT && guard < 20000) {
    guard += 1;
    const i = balls.length;
    const r = radii[i % radii.length];
    const kind = kindFor(i);
    const x = (rnd() * 2 - 1) * (ARENA_HALF_W - r * 1.15);
    const y = (rnd() * 2 - 1) * (ARENA_HALF_H - r * 1.15);
    // 中央留出视觉呼吸区，避免开局全部挤在中心
    if (Math.hypot(x, y) < 0.42) continue;
    if (balls.some((b) => Math.hypot(b.x - x, b.y - y) < b.r + r + 0.24)) continue;
    const ang = rnd() * Math.PI * 2;
    const speed = 1.35 + rnd() * 1.75;
    const density = kind === 2 ? 1.2 : kind === 4 ? 1.5 : 1.0;
    balls.push({
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      r,
      m: r * r * r * 14 * density,
      kind,
      z: (i % 3 - 1) * 0.22,
    });
  }
  return balls;
};

export const kineticEnergy = (state: BallState[]) =>
  state.reduce((sum, b) => sum + 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy), 0);

export const momentumMag = (state: BallState[]) => {
  const px = state.reduce((sum, b) => sum + b.m * b.vx, 0);
  const py = state.reduce((sum, b) => sum + b.m * b.vy, 0);
  return Math.hypot(px, py);
};

const buildSim = (): BallSim => {
  const state = createInitial();
  const frames: BallState[][] = [];
  const impacts: Impact[] = [];
  const collisionsPerFrame = new Array(BALL_TOTAL_FRAMES).fill(0);
  const initialEnergy = kineticEnergy(state);
  const initialMomentum = momentumMag(state);
  let seed = 99;
  const tintRand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  for (let f = 0; f < BALL_TOTAL_FRAMES; f += 1) {
    // 每个子步都保证不重叠、并施加完全弹性碰撞
    for (let s = 0; s < SUBSTEPS; s += 1) {
      for (let i = 0; i < state.length; i += 1) {
        const b = state[i];
        b.x += b.vx * DT;
        b.y += b.vy * DT;
      }
      // 左右墙
      for (let i = 0; i < state.length; i += 1) {
        const b = state[i];
        if (b.x - b.r < -ARENA_HALF_W) {
          b.x = -ARENA_HALF_W + b.r;
          b.vx = Math.abs(b.vx);
          impacts.push({ at: f + s / SUBSTEPS, x: -ARENA_HALF_W + 0.05, y: b.y, power: Math.min(1, Math.abs(b.vx) * 0.32), wall: 1, tint: tintRand() });
          collisionsPerFrame[f] += 1;
        } else if (b.x + b.r > ARENA_HALF_W) {
          b.x = ARENA_HALF_W - b.r;
          b.vx = -Math.abs(b.vx);
          impacts.push({ at: f + s / SUBSTEPS, x: ARENA_HALF_W - 0.05, y: b.y, power: Math.min(1, Math.abs(b.vx) * 0.32), wall: 1, tint: tintRand() });
          collisionsPerFrame[f] += 1;
        }
        if (b.y - b.r < -ARENA_HALF_H) {
          b.y = -ARENA_HALF_H + b.r;
          b.vy = Math.abs(b.vy);
          impacts.push({ at: f + s / SUBSTEPS, x: b.x, y: -ARENA_HALF_H + 0.05, power: Math.min(1, Math.abs(b.vy) * 0.32), wall: 1, tint: tintRand() });
          collisionsPerFrame[f] += 1;
        } else if (b.y + b.r > ARENA_HALF_H) {
          b.y = ARENA_HALF_H - b.r;
          b.vy = -Math.abs(b.vy);
          impacts.push({ at: f + s / SUBSTEPS, x: b.x, y: ARENA_HALF_H - 0.05, power: Math.min(1, Math.abs(b.vy) * 0.32), wall: 1, tint: tintRand() });
          collisionsPerFrame[f] += 1;
        }
      }
      // 球-球完全弹性碰撞（恢复系数 e = 1）
      for (let i = 0; i < state.length; i += 1) {
        for (let j = i + 1; j < state.length; j += 1) {
          const a = state[i];
          const b = state[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r;
          if (dist >= minDist) continue;
          if (dist < 1e-6) {
            dx = 0.001;
            dy = 0;
            dist = 0.001;
          }
          const nx = dx / dist;
          const ny = dy / dist;
          // 位置修正：按质量反比分摊重叠
          const invA = 1 / a.m;
          const invB = 1 / b.m;
          const invSum = invA + invB;
          const overlap = minDist - dist;
          a.x -= nx * overlap * (invA / invSum);
          a.y -= ny * overlap * (invA / invSum);
          b.x += nx * overlap * (invB / invSum);
          b.y += ny * overlap * (invB / invSum);
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn >= 0) continue;
          const impulse = (-2 * vn) / invSum; // e = 1
          a.vx -= (impulse * nx) * invA;
          a.vy -= (impulse * ny) * invA;
          b.vx += (impulse * nx) * invB;
          b.vy += (impulse * ny) * invB;
          const hitX = a.x + nx * a.r;
          const hitY = a.y + ny * a.r;
          impacts.push({
            at: f + s / SUBSTEPS,
            x: hitX,
            y: hitY,
            power: Math.max(0.28, Math.min(1, Math.abs(impulse) * 0.55)),
            wall: 0,
            tint: tintRand(),
          });
          collisionsPerFrame[f] += 1;
        }
      }
    }
    frames.push(state.map((b) => ({ ...b })));
  }

  return { frames, impacts, collisionsPerFrame, initialEnergy, initialMomentum };
};

let cached: BallSim | null = null;
export const getBallSim = (): BallSim => {
  if (!cached) cached = buildSim();
  return cached;
};
