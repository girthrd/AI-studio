// See all configuration options: https://remotion.dev/docs/config
// Each option also is available as a CLI flag: https://remotion.dev/docs/cli

// Note: When using the Node.JS APIs, the config file doesn't apply. Instead, pass options directly to the APIs

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// Chrome for Testing 的新无头模式可启用 Metal/GPU 加速 WebGL；
// 默认的 chrome-headless-shell 会回退到软件渲染，3D 场景慢 2 倍以上。
Config.setChromeMode("chrome-for-testing");
Config.setConcurrency(4);
