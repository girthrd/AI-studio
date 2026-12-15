// 由 scripts/gpu_cinematic_voice.py 自动生成
export const SCENES = [
  {
    "id": 1,
    "chapter": "一帧的代价",
    "chapterEn": "The Cost of a Frame",
    "subtitles": [
      {
        "zh": "每秒上百帧，每帧几十亿次运算",
        "en": "Hundreds of frames per second, billions of operations each",
        "startFrame": 0,
        "endFrame": 112
      },
      {
        "zh": "驱动画面的，是屏幕背后那颗芯片",
        "en": "What drives the image is the chip behind the screen",
        "startFrame": 108,
        "endFrame": 232
      },
      {
        "zh": "GPU：图形处理器",
        "en": "GPU: graphics processing unit",
        "startFrame": 228,
        "endFrame": 304
      }
    ],
    "zhAudio": "generated/gpu-cinematic/zh_01.mp3",
    "zhFrames": 304,
    "durationFrames": 309,
    "startFrame": 0
  },
  {
    "id": 2,
    "chapter": "从硅片到 GPU",
    "chapterEn": "From Wafer to GPU",
    "subtitles": [
      {
        "zh": "光刻、刻蚀、注入，长出纳米级晶体管",
        "en": "Lithography, etch and implant build nanoscale transistors",
        "startFrame": 0,
        "endFrame": 131
      },
      {
        "zh": "GPU 是这条产线上最复杂的产物之一",
        "en": "A GPU is among the most complex products of that line",
        "startFrame": 127,
        "endFrame": 271
      },
      {
        "zh": "一颗旗舰芯片，集成超过八百亿晶体管",
        "en": "A flagship die packs over 80 billion transistors",
        "startFrame": 267,
        "endFrame": 402
      }
    ],
    "zhAudio": "generated/gpu-cinematic/zh_02.mp3",
    "zhFrames": 402,
    "durationFrames": 408,
    "startFrame": 309
  },
  {
    "id": 3,
    "chapter": "并行才有算力",
    "chapterEn": "Parallel by Design",
    "subtitles": [
      {
        "zh": "不靠单核更快，而是靠数量",
        "en": "Not faster cores, but far more of them",
        "startFrame": 0,
        "endFrame": 101
      },
      {
        "zh": "上百个 SM，每个排着一百多个核心",
        "en": "Over a hundred SMs, each holding many cores",
        "startFrame": 97,
        "endFrame": 243
      },
      {
        "zh": "同一时刻，不同数据并行处理",
        "en": "Different data processed at the same instant",
        "startFrame": 239,
        "endFrame": 352
      }
    ],
    "zhAudio": "generated/gpu-cinematic/zh_03.mp3",
    "zhFrames": 352,
    "durationFrames": 357,
    "startFrame": 717
  },
  {
    "id": 4,
    "chapter": "核心与张量单元",
    "chapterEn": "Cores & Tensor Cores",
    "subtitles": [
      {
        "zh": "单个核心只做简单的加减乘除",
        "en": "One core only adds and multiplies",
        "startFrame": 0,
        "endFrame": 121
      },
      {
        "zh": "上万核心执行同一指令，矩阵被拆开",
        "en": "Thousands execute one instruction; the matrix splits apart",
        "startFrame": 117,
        "endFrame": 270
      },
      {
        "zh": "张量核心把乘加合并，一步完成",
        "en": "Tensor cores fuse multiply and add into one step",
        "startFrame": 266,
        "endFrame": 400
      }
    ],
    "zhAudio": "generated/gpu-cinematic/zh_04.mp3",
    "zhFrames": 400,
    "durationFrames": 406,
    "startFrame": 1074
  },
  {
    "id": 5,
    "chapter": "喂饱算力",
    "chapterEn": "Feeding the Compute",
    "subtitles": [
      {
        "zh": "数据从 HBM 显存出发",
        "en": "Data starts in HBM memory stacks",
        "startFrame": 0,
        "endFrame": 118
      },
      {
        "zh": "每秒数 TB 的带宽，进入缓存",
        "en": "Terabytes per second flow into cache",
        "startFrame": 114,
        "endFrame": 265
      },
      {
        "zh": "带宽不够，核心再多也只能空等",
        "en": "Without bandwidth, even thousands of cores idle",
        "startFrame": 261,
        "endFrame": 403
      }
    ],
    "zhAudio": "generated/gpu-cinematic/zh_05.mp3",
    "zhFrames": 403,
    "durationFrames": 410,
    "startFrame": 1480
  },
  {
    "id": 6,
    "chapter": "裸片拼成巨芯",
    "chapterEn": "Dies into One",
    "subtitles": [
      {
        "zh": "单块裸片受限于掩模尺寸",
        "en": "A single die is capped by the reticle field",
        "startFrame": 0,
        "endFrame": 87
      },
      {
        "zh": "Chiplet：多块裸片封装在一起",
        "en": "Chiplet: several dies packaged as one",
        "startFrame": 83,
        "endFrame": 222
      },
      {
        "zh": "超高密度互连，像一颗芯片工作",
        "en": "Ultra-dense links make them behave as one chip",
        "startFrame": 218,
        "endFrame": 333
      }
    ],
    "zhAudio": "generated/gpu-cinematic/zh_06.mp3",
    "zhFrames": 333,
    "durationFrames": 339,
    "startFrame": 1890
  },
  {
    "id": 7,
    "chapter": "工业的顶点",
    "chapterEn": "The Pinnacle",
    "subtitles": [
      {
        "zh": "从硅片到光刻，从晶体管到并行架构",
        "en": "From wafer and lithography to transistors and parallelism",
        "startFrame": 0,
        "endFrame": 130
      },
      {
        "zh": "GPU 是半导体工业能力的集中体现",
        "en": "A GPU concentrates the capability of an entire industry",
        "startFrame": 126,
        "endFrame": 269
      },
      {
        "zh": "下一期：拆开 HBM，看带宽极限",
        "en": "Next: opening HBM to see the bandwidth ceiling",
        "startFrame": 265,
        "endFrame": 399
      }
    ],
    "zhAudio": "generated/gpu-cinematic/zh_07.mp3",
    "zhFrames": 399,
    "durationFrames": 405,
    "startFrame": 2229
  }
] as const;

export const TOTAL_FRAMES = 2634;
export const END_CARD_FRAMES = 66;
export const FULL_FRAMES = 2700;
