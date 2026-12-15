import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const MODEL = "qwen2.5:3b";
const OLLAMA_URL = "http://127.0.0.1:11434/api/chat";

const topic = process.argv.slice(2).join(" ").trim();

if (!topic) {
  console.error('请输入主题，例如：npm run generate -- "黑洞是如何形成的"');
  process.exit(1);
}

const systemPrompt = `
你是一名专业的科学知识动画导演、科普编剧和双语翻译专家。

你的任务是把用户输入的知识主题转化为适合竖屏短视频的动画分镜。

必须遵守：
1. 输出简体中文和自然、准确的英文。
2. 每个场景都必须有中文旁白和对应英文旁白。
3. 每个场景必须有逐句对应的中英文字幕。
4. 内容必须科学准确，不确定的信息不能编造。
5. 语言通俗易懂，适合普通观众。
6. 场景之间必须有逻辑递进。
7. 每个场景必须设计可视化的动作过程，而不是只描述“展示某物”。
8. 不要只生成静态文字页面；每个场景至少包含一个清晰的运动事件、状态变化或因果演示。
9. 建议生成5至7个场景，整条视频要有开场建立空间、主体揭示、细节特写、机制解释、结果呈现和收束的节奏变化。
10. 视频总时长建议45至60秒。
11. 视觉描述必须具体到可制作：写清主体、前景/主体/背景层次、运动方向、运动起止状态、关键视觉变化和镜头构图；禁止只写“科技感动画”“粒子运动”等空泛词。
12. 每个场景使用不同但连贯的构图，不要连续重复相同的居中圆形、卡片、流程框或粒子环。
13. 优先用空间关系解释知识：尺寸对比、剖面、结构拆解、路径追踪、局部放大、前后状态对照；抽象概念也要转成可观察的视觉隐喻。
14. 画面文字只保留必要标签、数值和公式；不要把旁白整段放进画面。中文标题简短，英文只作辅助标注。
15. 视觉风格统一为高端科学纪录片：深色电影级背景、明确主光与轮廓光、克制的青蓝/暖金点缀、真实空间层次、柔和景深和适度颗粒；避免廉价霓虹、过度发光和模板化PPT卡片。
11. 每个场景使用以下动画类型之一：
   concept, diagram, formula, particles, comparison, timeline, summary。

12. 每个场景必须设计独立的电影级镜头运动。
16. cameraMove只能选择：
   dolly-in（镜头推进）
   dolly-out（镜头拉远）
   orbit（镜头环绕）
   macro（微距特写）
   tracking（跟随运动主体）
   pan-left（向左平移）
   pan-right（向右平移）
   static（固定镜头）。
17. cameraIntensity为0到1之间的数字，表示镜头运动强度。
18. cameraFocus包含x和y，均为0到1之间的数字。
19. 不同场景应根据知识内容选择不同镜头，避免所有场景使用相同运动。
20. 微观粒子适合macro或tracking，整体结构适合dolly-out，重点结构适合dolly-in，结尾总结适合dolly-out或static。
21. 运镜必须平滑自然，避免过度晃动。镜头运动必须服务于知识表达，不能为了动而动。

只能输出合法JSON，不要使用Markdown代码块，不要输出解释。
`;

const userPrompt = `
请围绕以下主题制作一套中英双语知识科普动画：

主题：${topic}

输出JSON，结构严格按照以下格式：

{
  "title": "中文视频标题",
  "titleEn": "English title",
  "topic": "${topic.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}",
  "description": "中文视频简介",
  "durationSec": 50,
  "width": 1080,
  "height": 1920,
  "scenes": [
    {
      "id": 1,
      "durationSec": 8,
      "animationType": "concept",
      "cameraMove": "dolly-in",
      "cameraIntensity": 0.7,
      "cameraFocus": {
        "x": 0.5,
        "y": 0.5
      },
      "headingZh": "中文场景标题",
      "headingEn": "English scene title",
      "narrationZh": "中文旁白",
      "narrationEn": "English narration",
      "subtitles": [
        {
          "zh": "中文字幕",
          "en": "English subtitle"
        }
      ],
      "visualDescription": "详细描述这一场景应该如何动画展示",
      "keyElements": ["元素1", "元素2"]
    }
  ]
}

要求：
- scenes生成5至7个。
- 每个场景必须包含完整字段。
- narrationZh和narrationEn必须表达同一个意思。
- subtitles中的每组中英文必须逐句对应。
- 每个场景至少包含2组字幕。
- durationSec为正整数。
- 所有场景时长之和必须等于durationSec。
- visualDescription必须具体，方便后续Remotion自动制作动画。
`;

async function main() {
  console.log("\\n================================");
  console.log("AI KNOWLEDGE STUDIO");
  console.log("================================");
  console.log("主题：", topic);
  console.log("模型：", MODEL);
  console.log("\\n正在调用本地AI生成动画分镜...\\n");

  let response;

  try {
    response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        stream: false,
        format: "json",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        options: {
          temperature: 0.4,
          num_ctx: 8192
        }
      })
    });
  } catch (error) {
    throw new Error(
      "无法连接Ollama，请确认Ollama已经启动。"
    );
  }

  if (!response.ok) {
    throw new Error(
      `Ollama请求失败：HTTP ${response.status}`
    );
  }

  const result = await response.json();

  if (!result.message?.content) {
    throw new Error("AI没有返回有效内容。");
  }

  let storyboard;

  try {
    storyboard = JSON.parse(result.message.content);
  } catch {
    throw new Error("AI返回的内容不是合法JSON，请重新生成。");
  }

  validateStoryboard(storyboard);

  const outputPath = path.resolve(
    "src/generated/storyboard.json"
  );

  fs.mkdirSync(path.dirname(outputPath), {
    recursive: true
  });

  fs.writeFileSync(
    outputPath,
    JSON.stringify(storyboard, null, 2),
    "utf8"
  );

  console.log("================================");
  console.log("分镜生成成功！");
  console.log("================================");
  console.log("视频标题：", storyboard.title);
  console.log("英文标题：", storyboard.titleEn);
  console.log("场景数量：", storyboard.scenes.length);
  console.log("视频时长：", storyboard.durationSec, "秒");
console.log("保存位置：", outputPath);

// 自动创建视频输出目录
const outputDir = path.resolve("output");

fs.mkdirSync(outputDir, {
  recursive: true
});

// 自动生成不重复的视频文件名
const timestamp = new Date()
  .toISOString()
  .replace(/[:.]/g, "-");

const videoPath = path.join(
  outputDir,
  `knowledge-${timestamp}.mp4`
);

console.log("\n================================");
console.log("开始自动渲染视频...");
console.log("================================");

// 自动调用 Remotion
const renderResult = spawnSync(
  "npx",
  [
    "remotion",
    "render",
    "src/auto-index.ts",
    "AutoKnowledge",
    videoPath
  ],
  {
    stdio: "inherit"
  }
);

if (renderResult.error) {
  throw renderResult.error;
}

if (renderResult.status !== 0) {
  throw new Error("视频渲染失败，请检查Remotion错误信息。");
}

console.log("\n================================");
console.log("视频生成成功！");
console.log("视频保存位置：", videoPath);
console.log("================================");
}

function validateStoryboard(data) {
  if (
    !data ||
    typeof data.title !== "string" ||
    typeof data.titleEn !== "string" ||
    !Array.isArray(data.scenes) ||
    data.scenes.length < 1
  ) {
    throw new Error("分镜结构不完整。");
  }

  const allowedTypes = [
    "concept",
    "diagram",
    "formula",
    "particles",
    "comparison",
    "timeline",
    "summary"
  ];

  const allowedCameraMoves = [
    "dolly-in",
    "dolly-out",
    "orbit",
    "macro",
    "tracking",
    "pan-left",
    "pan-right",
    "static"
  ];

  const defaultCameraMoves = {
    concept: "dolly-in",
    diagram: "macro",
    formula: "dolly-in",
    particles: "tracking",
    comparison: "pan-left",
    timeline: "tracking",
    summary: "dolly-out"
  };

  // 自动补全和校正每个场景的镜头参数
  for (const scene of data.scenes) {
    if (!allowedCameraMoves.includes(scene.cameraMove)) {
      scene.cameraMove =
        defaultCameraMoves[scene.animationType] ?? "dolly-in";
    }

    if (!Number.isFinite(scene.cameraIntensity)) {
      scene.cameraIntensity = 0.55;
    } else {
      scene.cameraIntensity = Math.max(
        0,
        Math.min(1, scene.cameraIntensity)
      );
    }

    if (
      !scene.cameraFocus ||
      !Number.isFinite(scene.cameraFocus.x) ||
      !Number.isFinite(scene.cameraFocus.y)
    ) {
      scene.cameraFocus = { x: 0.5, y: 0.5 };
    } else {
      scene.cameraFocus.x = Math.max(
        0,
        Math.min(1, scene.cameraFocus.x)
      );
      scene.cameraFocus.y = Math.max(
        0,
        Math.min(1, scene.cameraFocus.y)
      );
    }
  }

  let totalDuration = 0;

  for (const scene of data.scenes) {
    if (
      !Number.isInteger(scene.id) ||
      !Number.isInteger(scene.durationSec) ||
      scene.durationSec <= 0 ||
      !allowedTypes.includes(scene.animationType) ||
      typeof scene.headingZh !== "string" ||
      typeof scene.headingEn !== "string" ||
      typeof scene.narrationZh !== "string" ||
      typeof scene.narrationEn !== "string" ||
      typeof scene.visualDescription !== "string" ||
      !Array.isArray(scene.subtitles) ||
      scene.subtitles.length < 2 ||
      !Array.isArray(scene.keyElements)
    ) {
      throw new Error(
        `第 ${scene.id ?? "未知"} 个场景结构不完整。`
      );
    }

    for (const subtitle of scene.subtitles) {
      if (
        typeof subtitle.zh !== "string" ||
        typeof subtitle.en !== "string" ||
        !subtitle.zh.trim() ||
        !subtitle.en.trim()
      ) {
        throw new Error(
          `第 ${scene.id} 个场景存在无效字幕。`
        );
      }
    }

    totalDuration += scene.durationSec;
  }

  if (!Number.isInteger(data.durationSec) || data.durationSec <= 0) {
    throw new Error("视频总时长无效。");
  }

  const difference = data.durationSec - totalDuration;
  const lastScene = data.scenes[data.scenes.length - 1];

  if (lastScene.durationSec + difference > 0) {
    lastScene.durationSec += difference;
    console.log(
      `已自动调整最后一个场景时长，修正 ${difference} 秒。`
    );
  } else {
    data.durationSec = totalDuration;
    console.log("场景时长超出目标，已自动更新视频总时长。");
  }
}

main().catch((error) => {
  console.error("\\n生成失败：", error.message);
  process.exit(1);
});
