#!/usr/bin/env node
/**
 * 生成一套原创的、程序合成的片头/转场音效与氛围底噪（无版权问题）。
 * 输出：public/audio/*.wav  48kHz / 16-bit / stereo
 *
 * 用法：npm run audio:kit
 *
 * 这些是"起步声音包"：把新片的 FilmDef.soundtrack 指向它们，或换成自己的素材。
 * 全部由本脚本确定性生成，同一个脚本重复运行得到的文件完全一致。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "audio");
const SR = 48000;
const TAU = Math.PI * 2;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const noise = (seed) => {
  const r = mulberry32(seed);
  return () => r() * 2 - 1;
};

/** RBJ biquad band-pass，可在渲染过程中逐段改中心频率 */
class BandPass {
  constructor(q = 1, freq = 1000) {
    this.q = q;
    this.set(freq);
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
  }
  set(f) {
    const w = (TAU * Math.min(Math.max(f, 30), SR * 0.45)) / SR;
    const alpha = Math.sin(w) / (2 * this.q);
    const a0 = 1 + alpha;
    this.b0 = alpha / a0;
    this.b1 = 0;
    this.b2 = -alpha / a0;
    this.a1 = (-2 * Math.cos(w)) / a0;
    this.a2 = (1 - alpha) / a0;
  }
  process(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

class OnePoleLow {
  constructor(cut) {
    this.cut = cut;
    this.y = 0;
  }
  process(x) {
    const a = 1 - Math.exp((-TAU * this.cut) / SR);
    this.y += a * (x - this.y);
    return this.y;
  }
}

function peakNormalize(channels, target) {
  let peak = 0;
  for (const ch of channels) for (let i = 0; i < ch.length; i += 1) peak = Math.max(peak, Math.abs(ch[i]));
  if (peak === 0) return;
  const k = target / peak;
  for (const ch of channels) for (let i = 0; i < ch.length; i += 1) ch[i] *= k;
}

function writeWav(file, channels) {
  const frames = channels[0].length;
  const data = Buffer.alloc(frames * channels.length * 2);
  let o = 0;
  for (let i = 0; i < frames; i += 1) {
    for (const ch of channels) {
      const s = Math.max(-1, Math.min(1, ch[i]));
      data.writeInt16LE(Math.round(s * 32767), o);
      o += 2;
    }
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels.length, 22);
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * channels.length * 2, 28);
  header.writeUInt16LE(channels.length * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([header, data]));
}

const stereo = (seconds) => [new Float32Array(Math.round(seconds * SR)), new Float32Array(Math.round(seconds * SR))];

function panGains(pan) {
  const p = Math.max(-1, Math.min(1, pan));
  const a = (p + 1) * 0.25 * Math.PI;
  return [Math.cos(a), Math.sin(a)];
}

/* ------------------------------------------------------------------ */
/* 1. 柔和转场 whoosh（1.6s）                                           */
/* ------------------------------------------------------------------ */
function whoosh() {
  const dur = 1.6;
  const [L, R] = stereo(dur);
  const nL = noise(11);
  const nR = noise(29);
  const bpL = new BandPass(1.05, 400);
  const bpR = new BandPass(1.05, 400);
  for (let i = 0; i < L.length; i += 1) {
    const t = i / SR;
    if (i % 64 === 0) {
      const bell = Math.exp(-Math.pow((t - 0.52) / 0.3, 2));
      const fc = 260 + 2000 * bell;
      bpL.set(fc);
      bpR.set(fc * 1.04);
    }
    const env = smooth(t / 0.5) * Math.exp(-Math.max(0, t - 0.52) / 0.32) * (1 - smooth((t - 1.25) / 0.35));
    const [gl, gr] = panGains(lerp(-0.55, 0.55, smooth(t / dur)));
    const mid = bpL.process(nL()) * 0.7 + bpR.process(nR()) * 0.7;
    L[i] = mid * env * gl;
    R[i] = mid * env * gr;
  }
  peakNormalize([L, R], 0.72);
  return [L, R];
}

/* ------------------------------------------------------------------ */
/* 2. 低频冲击 impact（1.5s）                                           */
/* ------------------------------------------------------------------ */
function impact() {
  const dur = 1.5;
  const [L, R] = stereo(dur);
  const n1 = noise(7);
  const n2 = noise(13);
  const lp1 = new OnePoleLow(900);
  const lp2 = new OnePoleLow(900);
  let phase = 0;
  for (let i = 0; i < L.length; i += 1) {
    const t = i / SR;
    const f = 36 + 70 * Math.exp(-t / 0.085);
    phase += (TAU * f) / SR;
    const thump = Math.sin(phase) * Math.exp(-t / 0.34) * 0.85;
    const body = Math.sin(TAU * 48 * t) * Math.exp(-t / 0.6) * 0.26;
    const clickL = n1() * Math.exp(-t / 0.012) * 0.32;
    const clickR = n2() * Math.exp(-t / 0.012) * 0.32;
    const tailL = lp1.process(n1()) * Math.exp(-t / 0.42) * 0.3;
    const tailR = lp2.process(n2()) * Math.exp(-t / 0.42) * 0.3;
    L[i] = Math.tanh((thump + body + clickL + tailL) * 1.25) / 1.25;
    R[i] = Math.tanh((thump + body + clickR + tailR) * 1.25) / 1.25;
  }
  peakNormalize([L, R], 0.85);
  return [L, R];
}

/* ------------------------------------------------------------------ */
/* 3. 短促 UI / 状态切换 tick（0.16s）                                   */
/* ------------------------------------------------------------------ */
function tick() {
  const dur = 0.16;
  const [L, R] = stereo(dur);
  const n = noise(5);
  const bp = new BandPass(2.4, 2600);
  for (let i = 0; i < L.length; i += 1) {
    const t = i / SR;
    const blip = Math.sin(TAU * 2637 * t) * Math.exp(-t / 0.018) * 0.5 + Math.sin(TAU * 3951 * t) * Math.exp(-t / 0.012) * 0.22;
    const air = bp.process(n()) * Math.exp(-t / 0.006) * 0.55;
    const v = (blip + air) * smooth(t / 0.002) * smooth((dur - t) / 0.03);
    L[i] = v * 0.85;
    R[i] = v;
  }
  peakNormalize([L, R], 0.5);
  return [L, R];
}

/* ------------------------------------------------------------------ */
/* 4. 转场前 riser（2.8s）                                              */
/* ------------------------------------------------------------------ */
function riser() {
  const dur = 2.8;
  const [L, R] = stereo(dur);
  const nL = noise(101);
  const nR = noise(303);
  const bpL = new BandPass(1.25, 300);
  const bpR = new BandPass(1.25, 300);
  let phase = 0;
  for (let i = 0; i < L.length; i += 1) {
    const t = i / SR;
    const k = t / dur;
    if (i % 64 === 0) {
      const fc = 280 * Math.pow(4400 / 280, k);
      bpL.set(fc);
      bpR.set(fc * 1.05);
    }
    phase += (TAU * (55 + 190 * k * k)) / SR;
    const env = Math.pow(k, 2.3) * smooth((dur - t) / 0.06);
    const tone = Math.sin(phase) * 0.2 * k;
    const [gl, gr] = panGains(lerp(0.25, -0.25, k));
    const v = (bpL.process(nL()) * 0.75 + tone) * env;
    L[i] = v * gl * 1.15;
    R[i] = (bpR.process(nR()) * 0.75 + tone) * env * gr * 1.15;
  }
  peakNormalize([L, R], 0.72);
  return [L, R];
}

/* ------------------------------------------------------------------ */
/* 5. 循环氛围 drone（32s，首尾交叉淡化，可无缝 loop）                    */
/* ------------------------------------------------------------------ */
function ambientDrone() {
  const dur = 32;
  const fadeSec = 2;
  const n = Math.round(dur * SR);
  const f = Math.round(fadeSec * SR);
  const total = n + f;
  const genL = new Float32Array(total);
  const genR = new Float32Array(total);

  // D minor 的低音铺底；每个音两条略微失谐的正弦，形成很慢的拍频
  const notes = [
    { hz: 73.42, amp: 0.36, glide: 32, phase: 0.0 },
    { hz: 110.0, amp: 0.2, glide: 16, phase: 1.3 },
    { hz: 146.83, amp: 0.16, glide: 21.33, phase: 2.1 },
    { hz: 174.61, amp: 0.09, glide: 10.67, phase: 4.0 },
    { hz: 220.0, amp: 0.05, glide: 32, phase: 0.7 },
  ];
  const airL = new OnePoleLow(420);
  const airR = new OnePoleLow(420);
  const nL = noise(77);
  const nR = noise(191);

  for (let i = 0; i < total; i += 1) {
    const t = i / SR;
    let l = 0;
    let r = 0;
    for (const note of notes) {
      const lfo = 0.55 + 0.45 * Math.sin((TAU * t) / note.glide + note.phase);
      const a = note.amp * lfo;
      const wobble = 1 + 0.0016 * Math.sin((TAU * t) / 29 + note.phase);
      const s1 = Math.sin(TAU * note.hz * t + note.phase);
      const s2 = Math.sin(TAU * note.hz * wobble * t + note.phase * 2.2);
      const s3 = Math.sin(TAU * note.hz * 0.5 * t + note.phase * 0.4);
      l += (s1 * 0.55 + s2 * 0.35 + s3 * 0.28) * a;
      r += (s1 * 0.55 + s2 * 0.35 * 0.8 + s3 * 0.28) * a;
    }
    const air = 0.085 * Math.sin((TAU * t) / 32);
    l += airL.process(nL()) * air;
    r += airR.process(nR()) * air;
    genL[i] = l;
    genR[i] = r;
  }

  // 环形交叉淡化：让结尾自然接回开头，循环播放不出现咔哒声
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    if (i < f) {
      const w = i / f;
      L[i] = genL[i] * w + genL[n + i] * (1 - w);
      R[i] = genR[i] * w + genR[n + i] * (1 - w);
    } else {
      L[i] = genL[i];
      R[i] = genR[i];
    }
  }
  peakNormalize([L, R], 0.5);
  return [L, R];
}

fs.mkdirSync(OUT, { recursive: true });
const kit = [
  ["whoosh-soft.wav", whoosh()],
  ["impact-low.wav", impact()],
  ["ui-tick.wav", tick()],
  ["riser.wav", riser()],
  ["ambient-drone.wav", ambientDrone()],
];
for (const [name, channels] of kit) {
  writeWav(path.join(OUT, name), channels);
  console.log(`wrote public/audio/${name}  (${(channels[0].length / SR).toFixed(2)}s)`);
}
