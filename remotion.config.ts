// See all configuration options: https://remotion.dev/docs/config
// Each option also is available as a CLI flag: https://remotion.dev/docs/cli

// Note: When using the Node.JS APIs, the config file doesn't apply. Instead, pass options directly to the APIs

import { Config } from "@remotion/cli/config";

// 正式成片默认质量：
// - PNG 帧（JPEG 帧会在辉光与粒子渐变上产生二次压缩）
// - CRF 14（默认 18）
// - bt709 色彩标记（默认 default 会写出 bt470bg / unknown）
// 需要快速预览时用：REMOTION_DRAFT=1 npx remotion render ...
// 草稿模式退回 JPEG + 默认 CRF，不改变任何源文件。
const draft = process.env.REMOTION_DRAFT === "1";

Config.setRspack(true);
Config.setVideoImageFormat(draft ? "jpeg" : "png");
Config.setOverwriteOutput(true);
if (!draft) {
  Config.setCrf(14);
  Config.setColorSpace("bt709");
  Config.setAudioBitrate("320k");
}
// Chrome for Testing 的新无头模式可启用 Metal/GPU 加速 WebGL；
// 默认的 chrome-headless-shell 会回退到软件渲染，3D 场景慢 2 倍以上。
Config.setChromeMode("chrome-for-testing");
Config.setConcurrency(4);
