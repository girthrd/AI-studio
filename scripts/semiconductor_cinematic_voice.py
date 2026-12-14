"""为电影级半导体科普视频生成中文配音，并输出时间轴文件。"""

import json
import math
import subprocess
import sys
import time
from pathlib import Path

from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public/generated/semiconductor-cinematic"
OUTPUT = ROOT / "src/generated/semiconductorCinematicTiming.ts"

FPS = 30
TAIL_FRAMES = 34
RATE = "-4%"

ZH_VOICE = "zh-CN-YunxiNeural"

SCENES = [
    {
        "id": 1,
        "chapter": "一粒沙",
        "chapterEn": "The Grain",
        "zh": "一切都从一粒沙开始。沙子里最多的成分，是二氧化硅；而芯片的起点，就藏在这粒沙里。",
        "subtitles": [
            {
                "zh": "一粒沙的主要成分是二氧化硅",
                "en": "A grain of sand is mostly silicon dioxide",
            },
            {
                "zh": "芯片的起点，就藏在这粒沙里",
                "en": "The chip begins inside this grain",
            },
        ],
    },
    {
        "id": 2,
        "chapter": "提纯与单晶",
        "chapterEn": "Ingot",
        "zh": "经过提纯，硅的纯度可以达到百分之九十九点九九九九九九九。它在高温中熔化，被缓慢拉成一根单晶硅棒，再切成薄薄的晶圆。",
        "subtitles": [
            {
                "zh": "电子级硅的纯度可达 99.9999999%",
                "en": "Electronic-grade silicon: 99.9999999% pure",
            },
            {
                "zh": "熔化、拉晶、切片，成为晶圆",
                "en": "Melted, pulled, then sliced into wafers",
            },
        ],
    },
    {
        "id": 3,
        "chapter": "晶格",
        "chapterEn": "Lattice",
        "zh": "在晶圆表面之下，硅原子以金刚石结构排列。每个原子，与四个邻居共享电子，形成稳定的共价键。",
        "subtitles": [
            {
                "zh": "硅原子以金刚石结构周期排列",
                "en": "Silicon atoms form a diamond cubic lattice",
            },
            {
                "zh": "每个原子与四个邻居共享电子",
                "en": "Each atom shares electrons with four neighbours",
            },
        ],
    },
    {
        "id": 4,
        "chapter": "能带",
        "chapterEn": "Band Gap",
        "zh": "电子不能随意停留，只能占据特定的能带。价带与导带之间，横着一道禁带。要让电子跨过去，需要一点能量。对硅来说，大约是 一点一 电子伏特。",
        "subtitles": [
            {
                "zh": "电子只能占据特定的能带",
                "en": "Electrons may only occupy certain bands",
            },
            {
                "zh": "硅的禁带宽度约 1.1 电子伏特",
                "en": "Silicon's band gap is about 1.1 eV",
            },
        ],
    },
    {
        "id": 5,
        "chapter": "掺杂",
        "chapterEn": "Doping",
        "zh": "如果掺入磷，多出的电子让硅变成 N 型；掺入硼，则多出空穴，成为 P 型。导电能力，就这样被精确地设计。",
        "subtitles": [
            {
                "zh": "掺磷得 N 型，掺硼得 P 型",
                "en": "Phosphorus makes N-type, boron makes P-type",
            },
            {
                "zh": "载流子浓度可以被精确设计",
                "en": "Carrier density can be engineered",
            },
        ],
    },
    {
        "id": 6,
        "chapter": "PN 结",
        "chapterEn": "Junction",
        "zh": "当 P 型与 N 型相遇，交界处的载流子相互扩散，留下带电离子，形成耗尽层与内建电场。电流，从此只能单向通过。",
        "subtitles": [
            {
                "zh": "载流子扩散，留下带电离子",
                "en": "Carriers diffuse, leaving charged ions",
            },
            {
                "zh": "耗尽层与内建电场，让电流单向通过",
                "en": "A depletion layer lets current flow one way",
            },
        ],
    },
    {
        "id": 7,
        "chapter": "晶体管",
        "chapterEn": "Transistor",
        "zh": "把这些结构组合起来，就是晶体管。一枚现代芯片里，可以装下上千亿个。从一粒沙，到一枚芯片，人类第一次真正驾驭了电子。",
        "subtitles": [
            {
                "zh": "晶体管是由电压控制的开关",
                "en": "A transistor is a switch controlled by voltage",
            },
            {
                "zh": "从一粒沙，到一枚芯片",
                "en": "From a grain of sand to a chip",
            },
        ],
    },
]


def synthesize(text, voice, output):
    cmd = [
        str(ROOT / ".venv-tts/bin/edge-tts"),
        "--voice",
        voice,
        f"--rate={RATE}",
        "--text",
        text,
        "--write-media",
        str(output),
    ]
    for attempt in range(1, 6):
        done = subprocess.run(cmd, capture_output=True, text=True)
        if done.returncode == 0 and output.exists() and output.stat().st_size > 2000:
            return
        print(f"  第 {attempt} 次合成失败，重试...")
        time.sleep(1.5 * attempt)
    raise RuntimeError(f"配音合成失败：{output.name}")


def duration_frames(path):
    return math.ceil(MP3(str(path)).info.length * FPS)


def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    force = "--force" in sys.argv
    result = []
    cursor = 0

    for scene in SCENES:
        index = scene["id"]
        zh_file = AUDIO_DIR / f"zh_{index:02d}.mp3"

        if force or not zh_file.exists() or zh_file.stat().st_size < 2000:
            print(f"场景 {index}: 生成中文配音（云希）...")
            synthesize(scene["zh"], ZH_VOICE, zh_file)
        else:
            print(f"场景 {index}: 复用已有配音")

        zh_frames = duration_frames(zh_file)
        total = zh_frames + TAIL_FRAMES

        # 字幕按字数分配时间，提前 4 帧出现
        weights = [max(1, len(s["zh"])) for s in scene["subtitles"]]
        weight_sum = sum(weights)
        subs = []
        acc = 0
        for sub, weight in zip(scene["subtitles"], weights):
            start = round(zh_frames * acc / weight_sum)
            end = round(zh_frames * (acc + weight) / weight_sum)
            subs.append(
                {
                    **sub,
                    "startFrame": max(0, start - 4),
                    "endFrame": min(zh_frames, end),
                }
            )
            acc += weight

        result.append(
            {
                **{k: v for k, v in scene.items() if k not in ("zh", "subtitles")},
                "subtitles": subs,
                "zhAudio": f"generated/semiconductor-cinematic/zh_{index:02d}.mp3",
                "zhFrames": zh_frames,
                "durationFrames": total,
                "startFrame": cursor,
            }
        )

        print(f"  中文 {zh_frames / FPS:.2f}s | 场景 {total / FPS:.2f}s")
        cursor += total

    content = (
        "// 由 scripts/semiconductor_cinematic_voice.py 自动生成\n"
        "export const SCENES = "
        + json.dumps(result, ensure_ascii=False, indent=2)
        + " as const;\n\n"
        + f"export const TOTAL_FRAMES = {cursor};\n"
    )

    OUTPUT.write_text(content, encoding="utf-8")

    print("================================")
    print(f"配音生成完成，总时长 {cursor / FPS:.2f} 秒（{cursor} 帧）")
    print("时间轴：", OUTPUT)
    print("================================")


if __name__ == "__main__":
    main()
