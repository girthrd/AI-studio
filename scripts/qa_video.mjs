#!/usr/bin/env node
/**
 * 成片质检 / 交付前检查。
 *
 * 用法：
 *   npm run qa -- output/xxx.mp4
 *   npm run qa -- output/xxx.mp4 --strict      # 有警告时退出码 1
 *   npm run qa -- output/xxx.mp4 --samples 18
 *
 * 检查内容：
 *   1. 规格：分辨率 / fps / 编码 / 像素格式 / 色彩空间 / 码率
 *   2. 音轨：是否存在、编码、采样率；有音轨时用 loudnorm 测整体响度
 *   3. 画面：均匀抽帧，统计亮度（黑场/空帧）与帧间变化（疑似静帧）
 *   4. 生成带时间顺序的 contact sheet 和 JSON 报告，方便人工复盘
 *
 * 退出码：0 = 完成；1 = --strict 且存在警告；2 = 用法错误/文件不可读
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function usage() {
  console.log("Usage: npm run qa -- <video.mp4> [--strict] [--samples 12] [--out qa]");
}

const argv = process.argv.slice(2);
let input = "";
let strict = false;
let sampleCount = 12;
let outDir = path.join(ROOT, "qa");
for (let i = 0; i < argv.length; i += 1) {
  const a = argv[i];
  if (a === "--strict") strict = true;
  else if (a === "--samples") sampleCount = Math.max(2, Math.min(60, Number(argv[(i += 1)]) || 12));
  else if (a === "--out") outDir = path.resolve(argv[(i += 1)]);
  else if (!a.startsWith("--") && !input) input = a;
  else if (a.startsWith("--")) {
    console.error(`未知参数: ${a}`);
    usage();
    process.exit(2);
  }
}
if (!input) {
  usage();
  process.exit(2);
}
const file = fs.existsSync(path.resolve(input)) ? path.resolve(input) : path.resolve(ROOT, input);
if (!fs.existsSync(file)) {
  console.error(`找不到视频: ${input}`);
  process.exit(2);
}

/** 找 @remotion 自带的 ffmpeg/ffprobe，并设置动态库路径（macOS / Linux 用） */
function compositor() {
  const base = path.join(ROOT, "node_modules", "@remotion");
  const dir = fs.readdirSync(base).find((name) => name.startsWith("compositor-"));
  if (!dir) throw new Error("找不到 @remotion/compositor-*，请先 npm install");
  const dirPath = path.join(base, dir);
  const env = { ...process.env };
  if (process.platform === "darwin") env.DYLD_LIBRARY_PATH = `${dirPath}${env.DYLD_LIBRARY_PATH ? `:${env.DYLD_LIBRARY_PATH}` : ""}`;
  if (process.platform === "linux") env.LD_LIBRARY_PATH = `${dirPath}${env.LD_LIBRARY_PATH ? `:${env.LD_LIBRARY_PATH}` : ""}`;
  const ext = process.platform === "win32" ? ".exe" : "";
  return { ffmpeg: path.join(dirPath, `ffmpeg${ext}`), ffprobe: path.join(dirPath, `ffprobe${ext}`), env };
}
const bin = compositor();

function runJson(binPath, args) {
  const r = spawnSync(binPath, args, { env: bin.env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${path.basename(binPath)} 失败: ${r.stderr?.slice(0, 500)}`);
  return r.stdout;
}

const warnings = [];

/** 解码 ffmpeg PNG 编码器输出的 8-bit RGB/RGBA PNG（只依赖 node:zlib） */
function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("不是 PNG");
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 2;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    pos += 12 + len;
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8) throw new Error("只支持 8-bit PNG");
      colorType = data[9];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
  }
  const channels = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(width * height * 3);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = Buffer.alloc(stride);
    for (let x = 0; x < stride; x += 1) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let val = line[x];
      if (filter === 1) val += a;
      else if (filter === 2) val += b;
      else if (filter === 3) val += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        val += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = val & 255;
    }
    for (let x = 0; x < width; x += 1) {
      out[(y * width + x) * 3] = cur[x * channels];
      out[(y * width + x) * 3 + 1] = cur[x * channels + 1];
      out[(y * width + x) * 3 + 2] = cur[x * channels + 2];
    }
    prev = cur;
  }
  return out;
}

let crcTable = null;
function crc32(buf) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let c = i;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[i] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = crcTable[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** 把 RGB 缓冲编码成 8-bit RGB PNG（用于 contact sheet，不引入额外依赖） */
function encodePng(rgb, width, height) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 3 + 1)] = 0;
    rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  }
  const chunk = (type, data) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(data.length, 0);
    head.write(type, 4, "ascii");
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
    return Buffer.concat([head, data, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* -------------------------- 1. ffprobe 规格 -------------------------- */
const probe = JSON.parse(
  runJson(bin.ffprobe, ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", file]),
);
const v = probe.streams.find((s) => s.codec_type === "video");
const a = probe.streams.find((s) => s.codec_type === "audio");
if (!v) {
  console.error("没有找到视频轨");
  process.exit(2);
}
const [num, den] = String(v.r_frame_rate || "0/1").split("/").map(Number);
const fps = den ? num / den : 0;
const duration = Number(probe.format.duration || v.duration || 0);
const bitrate = Number(probe.format.bit_rate || v.bit_rate || 0);
const spec = {
  width: v.width,
  height: v.height,
  fps: Number(fps.toFixed(3)),
  codec: v.codec_name,
  pix_fmt: v.pix_fmt,
  color_space: v.color_space ?? "unknown",
  color_transfer: v.color_transfer ?? "unknown",
  color_primaries: v.color_primaries ?? "unknown",
  bitrate_mbps: Number((bitrate / 1e6).toFixed(2)),
  duration_sec: Number(duration.toFixed(2)),
  audio_codec: a ? a.codec_name : null,
  audio_sample_rate: a ? Number(a.sample_rate) : null,
  audio_channels: a ? a.channels : null,
};

if (!a) warnings.push("没有音轨：以后的新片应按 docs/QUALITY.md 加 music / SFX 层");
if (String(spec.pix_fmt).startsWith("yuvj")) warnings.push(`pix_fmt=${spec.pix_fmt}（full-range JPEG 帧的旧式输出，请用正式配置渲染）`);
if (spec.color_space !== "bt709") warnings.push(`color_space=${spec.color_space}（新片应为 bt709）`);
if (spec.color_transfer !== "bt709") warnings.push(`color_transfer=${spec.color_transfer}（新片应为 bt709）`);
if (spec.color_primaries !== "bt709") warnings.push(`color_primaries=${spec.color_primaries}（新片应为 bt709）`);

/* -------------------------- 2. 画面抽帧 -------------------------- */
const n = sampleCount;
const times = Array.from({ length: n }, (_, i) => Math.max(0, Math.min(duration - 0.05, (duration * (i + 0.5)) / n)));
const frameW = 128;
const frameH = Math.round((frameW * spec.height) / spec.width / 2) * 2;
const frames = [];
const lumaStats = [];
const motionDiff = [];

for (let i = 0; i < times.length; i += 1) {
  const t = times[i];
  const r = spawnSync(
    bin.ffmpeg,
    [
      "-ss", String(t.toFixed(3)),
      "-i", file,
      "-frames:v", "1",
      "-vf", `scale=${frameW}:${frameH}:flags=area`,
      "-f", "image2pipe",
      "-c:v", "png",
      "-",
    ],
    { env: bin.env, maxBuffer: 128 * 1024 * 1024 },
  );
  if (r.status !== 0 || !r.stdout || !r.stdout.length) {
    warnings.push(`第 ${i + 1} 个采样点无法抽帧 (t=${t.toFixed(2)}s)`);
    continue;
  }
  let buf;
  try {
    buf = decodePng(r.stdout);
  } catch {
    warnings.push(`第 ${i + 1} 个采样点 PNG 解码失败 (t=${t.toFixed(2)}s)`);
    continue;
  }
  if (buf.length !== frameW * frameH * 3) {
    warnings.push(`第 ${i + 1} 个采样点尺寸异常 (t=${t.toFixed(2)}s)`);
    continue;
  }
  frames.push({ t, buf });
  let sum = 0;
  let sum2 = 0;
  for (let p = 0; p < buf.length; p += 3) {
    const y = 0.2126 * buf[p] + 0.7152 * buf[p + 1] + 0.0722 * buf[p + 2];
    sum += y;
    sum2 += y * y;
  }
  const count = buf.length / 3;
  const mean = sum / count;
  const std = Math.sqrt(Math.max(0, sum2 / count - mean * mean));
  lumaStats.push({ t: Number(t.toFixed(2)), mean: Number(mean.toFixed(1)), std: Number(std.toFixed(1)) });
  if (mean < 3 && std < 2) warnings.push(`疑似空帧 / 黑场：t=${t.toFixed(2)}s（平均亮度 ${mean.toFixed(1)}）`);
  if (i > 0) {
    const prev = frames[frames.length - 2]?.buf;
    if (prev) {
      let d = 0;
      for (let p = 0; p < buf.length; p += 1) d += Math.abs(buf[p] - prev[p]);
      motionDiff.push(Number((d / buf.length).toFixed(2)));
    }
  }
}

const lumaValues = lumaStats.map((s) => s.mean);
const luma = lumaValues.length
  ? { min: Math.min(...lumaValues), max: Math.max(...lumaValues), mean: Number((lumaValues.reduce((x, y) => x + y, 0) / lumaValues.length).toFixed(1)) }
  : null;
const minMotion = motionDiff.length ? Math.min(...motionDiff) : null;
if (minMotion !== null && minMotion < 0.8) warnings.push(`相邻采样帧几乎无变化（最小差异 ${minMotion}）：可能有大段静帧`);
if (luma && luma.mean < 6) warnings.push(`整片平均亮度很低（${luma.mean}/255）：检查黑色是否压得太死`);

/* -------------------------- 3. 音轨响度 -------------------------- */
let loudness = null;
if (a) {
  const r = spawnSync(
    bin.ffmpeg,
    ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", "loudnorm=print_format=json", "-f", "null", "-"],
    { env: bin.env, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
  );
  const stderr = r.stderr || "";
  const s = stderr.lastIndexOf("{");
  const e = stderr.lastIndexOf("}");
  if (s !== -1 && e > s) {
    try {
      const j = JSON.parse(stderr.slice(s, e + 1));
      loudness = {
        integrated_lufs: Number(j.input_i),
        true_peak_dbtp: Number(j.input_tp),
        lra_lu: Number(j.input_lra),
      };
      if (Math.abs(loudness.integrated_lufs + 14) > 3) {
        warnings.push(`整体响度 ${loudness.integrated_lufs} LUFS，偏离 -14 LUFS 目标超过 3 LU`);
      }
      if (loudness.true_peak_dbtp > -1) warnings.push(`true peak ${loudness.true_peak_dbtp} dBTP，接近/超过 0 dB，可能削波`);
    } catch {
      warnings.push("无法解析 loudnorm 的响度输出");
    }
  } else {
    warnings.push("音轨存在，但无法测得响度");
  }
}

/* -------------------------- 4. contact sheet -------------------------- */
let contactSheet = null;
if (frames.length) {
  const cols = Math.min(4, frames.length);
  const rows = Math.ceil(frames.length / cols);
  const gap = 6;
  const sheetW = cols * frameW + (cols + 1) * gap;
  const sheetH = rows * frameH + (rows + 1) * gap;
  const sheet = Buffer.alloc(sheetW * sheetH * 3, 18);
  frames.forEach((f, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x0 = gap + col * (frameW + gap);
    const y0 = gap + row * (frameH + gap);
    for (let y = 0; y < frameH; y += 1) {
      f.buf.copy(sheet, ((y0 + y) * sheetW + x0) * 3, y * frameW * 3, (y + 1) * frameW * 3);
    }
  });
  fs.mkdirSync(outDir, { recursive: true });
  const base = path.basename(file, path.extname(file));
  const pngPath = path.join(outDir, `${base}-contact.png`);
  fs.writeFileSync(pngPath, encodePng(sheet, sheetW, sheetH));
  contactSheet = pngPath;
}

/* -------------------------- 5. 报告 -------------------------- */
const report = { file: path.relative(ROOT, file), spec, luma, loudness, sampleTimes: times.map((t) => Number(t.toFixed(2))), lumaSamples: lumaStats, motionDiff, warnings, contactSheet: contactSheet ? path.relative(ROOT, contactSheet) : null };
fs.mkdirSync(outDir, { recursive: true });
const base = path.basename(file, path.extname(file));
const reportPath = path.join(outDir, `${base}.qa.json`);
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

console.log(`\n🎞  ${path.relative(ROOT, file)}`);
console.log(`   ${spec.width}x${spec.height} · ${spec.fps}fps · ${spec.codec} · ${spec.pix_fmt} · ${spec.duration_sec}s · ${spec.bitrate_mbps} Mbps`);
console.log(`   色彩: space=${spec.color_space} transfer=${spec.color_transfer} primaries=${spec.color_primaries}`);
console.log(`   音频: ${a ? `${spec.audio_codec} / ${spec.audio_sample_rate}Hz / ${spec.audio_channels}ch` : "无"}`);
if (luma) console.log(`   画面采样: 亮度 ${luma.min}–${luma.max}（均值 ${luma.mean}）；最小帧间差异 ${minMotion}`);
if (loudness) console.log(`   响度: ${loudness.integrated_lufs} LUFS · true peak ${loudness.true_peak_dbtp} dBTP · LRA ${loudness.lra_lu}`);
if (contactSheet) console.log(`   contact sheet: ${path.relative(ROOT, contactSheet)}`);
console.log(`   报告: ${path.relative(ROOT, reportPath)}`);
if (warnings.length) {
  console.log(`\n⚠ ${warnings.length} 条警告:`);
  for (const w of warnings) console.log(`   - ${w}`);
} else {
  console.log("\n✅ 没有发现自动检查项的问题。仍需人工看 contact sheet 与完整视频。");
}
process.exit(strict && warnings.length ? 1 : 0);
