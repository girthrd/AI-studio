"""为半导体知识视频生成中文配音，并输出时间轴文件。"""

import json
import math
import subprocess
from pathlib import Path

from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public/generated/semiconductor"
OUTPUT = ROOT / "src/generated/semiconductorTiming.ts"

FPS = 30
TAIL_FRAMES = 30

ZH_VOICE = "zh-CN-YunxiNeural"

SCENES = [
    {
        "id": 1,
        "headingZh": "什么是半导体",
        "headingEn": "What Is a Semiconductor?",
        "zh": "什么是半导体？它的导电能力，正好介于导体和绝缘体之间。而几乎所有芯片，都从同一种材料开始：硅。",
        "en": "What is a semiconductor? Its conductivity sits right between a conductor and an insulator. And almost every chip starts with one material: silicon.",
        "subtitles": [
            {"zh": "导电能力介于导体与绝缘体之间", "en": "Conductivity sits between conductors and insulators"},
            {"zh": "最常见的半导体材料是硅", "en": "Silicon is the most common semiconductor"},
        ],
    },
    {
        "id": 2,
        "headingZh": "能带与禁带",
        "headingEn": "Energy Bands and the Band Gap",
        "zh": "在半导体内部，电子只能占据特定的能带。价带几乎被填满，导带几乎空着，中间隔着一道禁带。",
        "en": "Inside a semiconductor, electrons can only occupy certain energy bands. The valence band is nearly full, the conduction band nearly empty, and between them lies a forbidden gap.",
        "subtitles": [
            {"zh": "价带几乎填满，导带几乎空着", "en": "Valence band full, conduction band empty"},
            {"zh": "禁带宽度决定激发的难易", "en": "The band gap decides how easily electrons jump"},
        ],
    },
    {
        "id": 3,
        "headingZh": "掺杂：N 型与 P 型",
        "headingEn": "Doping: N-Type and P-Type",
        "zh": "想让硅导电，就要掺杂。掺入磷，多出自由电子，成为N型；掺入硼，多出空穴，成为P型。",
        "en": "To make silicon conduct, we dope it. Add phosphorus and you get extra electrons, an N-type. Add boron and you get holes, a P-type.",
        "subtitles": [
            {"zh": "掺磷多电子，成为 N 型", "en": "Phosphorus adds electrons: N-type"},
            {"zh": "掺硼多空穴，成为 P 型", "en": "Boron adds holes: P-type"},
        ],
    },
    {
        "id": 4,
        "headingZh": "PN 结与单向导电",
        "headingEn": "The PN Junction",
        "zh": "当P型与N型相接，交界处的载流子相互扩散，留下带电离子，形成耗尽层和内建电场。这就是二极管单向导电的原理。",
        "en": "When P-type meets N-type, carriers diffuse across the boundary and leave charged ions behind, forming a depletion layer with a built-in electric field. That is how a diode conducts in only one direction.",
        "subtitles": [
            {"zh": "载流子扩散，形成耗尽层", "en": "Carriers diffuse and form a depletion layer"},
            {"zh": "内建电场让电流只能单向通过", "en": "The built-in field allows current one way only"},
        ],
    },
    {
        "id": 5,
        "headingZh": "从晶体管到芯片",
        "headingEn": "From Transistor to Chip",
        "zh": "把PN结组合起来，就是晶体管。它像一个由电压控制的小开关，而一枚现代芯片里，可以集成上百亿个。",
        "en": "Combine such junctions and you get a transistor, a tiny switch controlled by voltage. A modern chip can hold more than ten billion of them.",
        "subtitles": [
            {"zh": "晶体管是由电压控制的开关", "en": "A transistor is a voltage-controlled switch"},
            {"zh": "一枚芯片可集成上百亿个", "en": "One chip can hold over ten billion"},
        ],
    },
    {
        "id": 6,
        "headingZh": "一粒沙的旅程",
        "headingEn": "The Journey of a Grain of Sand",
        "zh": "从沙粒中的硅，到改变世界的芯片，半导体让人类第一次真正驾驭了电子。",
        "en": "From silicon in sand to the chips that changed the world, semiconductors let humanity truly command electrons.",
        "subtitles": [
            {"zh": "硅来自沙子，芯片改变世界", "en": "Silicon comes from sand; chips change the world"},
            {"zh": "半导体，让人类驾驭电子", "en": "Semiconductors let us command electrons"},
        ],
    },
]


def synthesize(text, voice, output):
    subprocess.run(
        [
            str(ROOT / ".venv-tts/bin/edge-tts"),
            "--voice",
            voice,
            "--rate=+0%",
            "--text",
            text,
            "--write-media",
            str(output),
        ],
        check=True,
    )


def duration_frames(path):
    return math.ceil(MP3(str(path)).info.length * FPS)


def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    result = []
    cursor = 0

    for scene in SCENES:
        index = scene["id"]
        zh_file = AUDIO_DIR / f"zh_{index:02d}.mp3"

        print(f"场景 {index}: 生成中文配音（云希）...")
        synthesize(scene["zh"], ZH_VOICE, zh_file)

        zh_frames = duration_frames(zh_file)
        total = zh_frames + TAIL_FRAMES

        result.append(
            {
                **{k: v for k, v in scene.items() if k not in ("zh", "en")},
                "zhAudio": f"generated/semiconductor/zh_{index:02d}.mp3",
                "zhFrames": zh_frames,
                "durationFrames": total,
                "startFrame": cursor,
            }
        )

        print(f"  中文 {zh_frames / FPS:.2f}s | 场景 {total / FPS:.2f}s")
        cursor += total

    content = (
        "// 由 scripts/semiconductor_voice.py 自动生成\n"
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
