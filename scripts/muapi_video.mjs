#!/usr/bin/env node
/* global FormData, Blob, setTimeout */
/**
 * MuAPI / Open-Generative-AI 视频模型调用脚本。
 *
 * 默认使用 Open-Generative-AI 视频模型目录里最高规格的 Seedance 2 VIP：
 *   - seedance2-i2v-4k : Seedance 2 VIP Image to Video 4K（推荐：用我们的静帧作首帧）
 *   - seedance2-t2v-4k : Seedance 2 VIP Text to Video 4K
 *   - veo31-4k         : Veo 3.1 4K（Google，带原生音频）
 *   - sora2-pro        : Sora 2 Pro（OpenAI）
 *
 * 用法：
 *   export MUAPI_KEY=...            # 或写入项目根目录 .muapi-key
 *   node scripts/muapi_video.mjs --prompt "..." --image output/still.png \
 *        --aspect 9:16 --duration 8 --out output/ai-video/clip.mp4
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const API_BASE = "https://api.muapi.ai";

const MODELS = {
  "seedance2-i2v-4k": { id: "seedance-2-vip-image-to-video-4k", endpoint: "sd-2-vip-image-to-video-4k", imageField: "images_list", needsImage: true },
  "seedance2-t2v-4k": { id: "seedance-2-vip-text-to-video-4k", endpoint: "sd-2-vip-text-to-video-4k", needsImage: false },
  "seedance2-i2v-1080p": { id: "seedance-2-vip-image-to-video-1080p", endpoint: "sd-2-vip-image-to-video-1080p", imageField: "images_list", needsImage: true },
  "seedance2-t2v-1080p": { id: "seedance-2-vip-text-to-video-1080p", endpoint: "sd-2-vip-text-to-video-1080p", needsImage: false },
  "veo31-4k": { id: "veo3.1-4k-video", endpoint: "veo3.1-4k-video", needsImage: false },
  "sora2-pro": { id: "openai-sora-2-pro-text-to-video", endpoint: "openai-sora-2-pro-text-to-video", needsImage: false },
};

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}

function getKey() {
  if (process.env.MUAPI_KEY) return process.env.MUAPI_KEY.trim();
  const keyFile = path.join(ROOT, ".muapi-key");
  if (fs.existsSync(keyFile)) return fs.readFileSync(keyFile, "utf8").trim();
  throw new Error("缺少 MUAPI_KEY：请设置环境变量 MUAPI_KEY，或写入项目根目录 .muapi-key");
}

async function uploadImage(key, filePath) {
  const form = new FormData();
  const buf = fs.readFileSync(filePath);
  const name = path.basename(filePath);
  form.append("file", new Blob([buf]), name);
  const res = await fetch(`${API_BASE}/api/v1/upload_file`, {
    method: "POST",
    headers: { "x-api-key": key },
    body: form,
  });
  if (!res.ok) throw new Error(`上传失败 ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const url = data.url || data.file_url || data.data?.url;
  if (!url) throw new Error("上传响应中没有 URL");
  return url;
}

async function submitAndPoll(key, endpoint, payload) {
  const res = await fetch(`${API_BASE}/api/v1/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": key },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`提交失败 ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const submit = await res.json();
  const requestId = submit.request_id || submit.id;
  if (!requestId) return submit;
  console.log(`任务已提交：${requestId}`);
  for (let attempt = 1; attempt <= 600; attempt++) {
    await new Promise((r) => setTimeout(r, 3000));
    const poll = await fetch(`${API_BASE}/api/v1/predictions/${requestId}/result`, {
      headers: { "Content-Type": "application/json", "x-api-key": key },
    });
    if (poll.status >= 500) continue;
    if (!poll.ok) throw new Error(`轮询失败 ${poll.status}: ${(await poll.text()).slice(0, 200)}`);
    const data = await poll.json();
    const status = String(data.status || "").toLowerCase();
    if (attempt % 10 === 0) console.log(`  [${attempt}] ${status || "pending"}`);
    if (["completed", "succeeded", "success"].includes(status)) return data;
    if (["failed", "error", "cancelled", "canceled"].includes(status)) {
      throw new Error(`生成失败：${JSON.stringify(data.error || data.message || data).slice(0, 400)}`);
    }
  }
  throw new Error(`等待超时，requestId=${requestId}`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const modelKey = args.model || "seedance2-i2v-4k";
  const model = MODELS[modelKey];
  if (!model) throw new Error(`未知模型 ${modelKey}，可选：${Object.keys(MODELS).join(", ")}`);
  if (!args.prompt) throw new Error("缺少 --prompt");
  if (model.needsImage && !args.image) throw new Error("该模型需要 --image（首帧图片）");
  if (!model.needsImage && modelKey.startsWith("seedance2-i2v")) throw new Error("i2v 模型需要 --image");

  const key = getKey();
  const payload = {
    prompt: args.prompt,
    aspect_ratio: args.aspect || "9:16",
    duration: Number(args.duration || 5),
  };
  if (args.image) {
    console.log("上传首帧图片...");
    const imageUrl = await uploadImage(key, path.resolve(args.image));
    payload[model.imageField || "images_list"] = [imageUrl];
    if (args.model?.startsWith("sora2")) payload.image_url = imageUrl;
  }
  if (args.bitrate === "high") payload.high_bitrate = true;

  console.log(`调用模型：${model.id}（${model.endpoint}），画幅 ${payload.aspect_ratio}，时长 ${payload.duration}s`);
  const result = await submitAndPoll(key, model.endpoint, payload);
  const outputUrl = result.outputs?.[0] || result.url || result.output?.url;
  if (!outputUrl) throw new Error(`没有返回视频 URL：${JSON.stringify(result).slice(0, 400)}`);

  const outPath = path.resolve(args.out || path.join(ROOT, "output/ai-video", `${Date.now()}.mp4`));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  console.log("下载视频...");
  const video = await fetch(outputUrl);
  if (!video.ok) throw new Error(`下载失败 ${video.status}`);
  fs.writeFileSync(outPath, Buffer.from(await video.arrayBuffer()));
  console.log(`已保存：${outPath}`);
}

main().catch((err) => {
  console.error(`错误：${err.message}`);
  process.exit(1);
});
