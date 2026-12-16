// 场景与字幕时间轴（纯画面版，无语音字段）
export const SCENES = [
  {
    "id": 1,
    "chapter": "把光变成图形",
    "chapterEn": "Printing with Light",
    "subtitles": [
      {
        "zh": "三纳米，不是刻出来的",
        "en": "3 nm is not carved",
        "startFrame": 0,
        "endFrame": 57
      },
      {
        "zh": "而是用光，在硅片上印出来的",
        "en": "It is printed with light on silicon",
        "startFrame": 57,
        "endFrame": 131
      }
    ],
    "durationFrames": 216,
    "startFrame": 0
  },
  {
    "id": 2,
    "chapter": "产业链的图形基准",
    "chapterEn": "The Patterning Anchor",
    "subtitles": [
      {
        "zh": "沉积、光刻、刻蚀、离子注入",
        "en": "Deposition, lithography, etch, implantation",
        "startFrame": 0,
        "endFrame": 99
      },
      {
        "zh": "每一层结构，都先由光刻画出图形",
        "en": "Every layer is first patterned by lithography",
        "startFrame": 99,
        "endFrame": 213
      }
    ],
    "durationFrames": 314,
    "startFrame": 216
  },
  {
    "id": 3,
    "chapter": "旋转涂覆",
    "chapterEn": "Spin Coating",
    "subtitles": [
      {
        "zh": "匀胶机把光刻胶旋涂成均匀薄膜",
        "en": "A spin coater spreads resist into a uniform film",
        "startFrame": 0,
        "endFrame": 104
      },
      {
        "zh": "软烘让溶剂挥发，薄膜定型",
        "en": "A soft bake drives off solvent and sets the film",
        "startFrame": 104,
        "endFrame": 194
      }
    ],
    "durationFrames": 291,
    "startFrame": 530
  },
  {
    "id": 4,
    "chapter": "深紫外与掩模",
    "chapterEn": "DUV and the Reticle",
    "subtitles": [
      {
        "zh": "193 纳米深紫外光",
        "en": "193 nm deep-ultraviolet light",
        "startFrame": 0,
        "endFrame": 82
      },
      {
        "zh": "穿过透射式掩模，把版图变成明暗光场",
        "en": "Through a transmissive reticle, encoding the layout as light and dark",
        "startFrame": 82,
        "endFrame": 222
      }
    ],
    "durationFrames": 325,
    "startFrame": 821
  },
  {
    "id": 5,
    "chapter": "高精度投影镜头组",
    "chapterEn": "Projection Optics",
    "subtitles": [
      {
        "zh": "高精度投影镜头组，按 4:1 缩小成像",
        "en": "High-precision optics reduce the image 4:1",
        "startFrame": 0,
        "endFrame": 136
      },
      {
        "zh": "浸没式光刻用水提高数值孔径",
        "en": "Immersion lithography uses water to raise the numerical aperture",
        "startFrame": 136,
        "endFrame": 229
      },
      {
        "zh": "更细的线条因此成为可能",
        "en": "Making finer lines possible",
        "startFrame": 229,
        "endFrame": 307
      }
    ],
    "durationFrames": 426,
    "startFrame": 1146
  },
  {
    "id": 6,
    "chapter": "显影成形",
    "chapterEn": "Development",
    "subtitles": [
      {
        "zh": "后烘之后，进入显影液",
        "en": "After a post-exposure bake, into the developer",
        "startFrame": 0,
        "endFrame": 107
      },
      {
        "zh": "曝光区域溶解，图形留在硅片上",
        "en": "Exposed areas dissolve, leaving the pattern on the wafer",
        "startFrame": 107,
        "endFrame": 257
      }
    ],
    "durationFrames": 366,
    "startFrame": 1572
  },
  {
    "id": 7,
    "chapter": "图形转移与多层互连",
    "chapterEn": "Transfer and Stack",
    "subtitles": [
      {
        "zh": "刻蚀或离子注入，把图形转进材料",
        "en": "Etch or implantation transfers the pattern into the material",
        "startFrame": 0,
        "endFrame": 134
      },
      {
        "zh": "去胶之后，结构被保留下来",
        "en": "After stripping, the structure remains",
        "startFrame": 134,
        "endFrame": 242
      },
      {
        "zh": "循环上百次，堆叠出晶体管与多层互连",
        "en": "Repeated hundreds of times, building transistors and interconnects",
        "startFrame": 242,
        "endFrame": 394
      },
      {
        "zh": "光刻：决定集成度与良率的核心环节",
        "en": "Lithography: the core step deciding density and yield",
        "startFrame": 394,
        "endFrame": 538
      }
    ],
    "durationFrames": 702,
    "startFrame": 1938
  }
] as const;

export const TOTAL_FRAMES = 2640;
export const END_CARD_FRAMES = 60;
export const FULL_FRAMES = 2700;
