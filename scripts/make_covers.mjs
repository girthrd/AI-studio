#!/usr/bin/env node
/**
 * VIBE 知识大赏 · 统一封面批量生成器
 *
 * 读取 scripts/covers_manifest.json，用 Remotion 的 VibeCover 合成器
 * 为每一期渲染 1080×1920 PNG。数据源是 manifest（可手工加新一期）。
 *
 * 用法：
 *   npm run covers
 *   npm run covers -- --only attention,gpu-the-engine
 *   npm run covers -- --out docs/covers
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = path.join(ROOT, "scripts", "covers_manifest.json");

const args = process.argv.slice(2);
let only = null;
let outDir = path.join(ROOT, "docs", "covers");
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--only") only = new Set(String(args[i + 1]).split(",").map((s) => s.trim()));
  else if (args[i] === "--out") outDir = path.resolve(args[i + 1]);
}

const rows = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const jobs = only ? rows.filter((row) => only.has(row.slug) || only.has(row.code)) : rows;
if (!jobs.length) {
  console.error("没有匹配的封面条目");
  process.exit(2);
}
fs.mkdirSync(outDir, { recursive: true });

const fileName = (row) => `vibe-cover-${row.code.replace(/[^0-9A-Za-z]/g, "")}-${row.slug}.png`;

let failed = 0;
jobs.forEach((row, index) => {
  const out = path.join(outDir, fileName(row));
  console.log(`\n[${index + 1}/${jobs.length}] ${row.code} · ${row.titleZh} → ${path.relative(ROOT, out)}`);
  const r = spawnSync(process.execPath, [path.join(ROOT, "node_modules", "@remotion", "cli", "remotion-cli.js"), "still", "VibeCover", out, `--props=${JSON.stringify(row)}`], {
    cwd: ROOT,
    stdio: "inherit",
    env: process.env,
  });
  if (r.status !== 0) {
    failed += 1;
    console.error(`  ✗ 渲染失败 (exit ${r.status})`);
  }
});

console.log(`\n完成：${jobs.length - failed}/${jobs.length} 张 → ${path.relative(ROOT, outDir)}`);
process.exit(failed ? 1 : 0);
