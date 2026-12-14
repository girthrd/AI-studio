"""生成《怎样在硅片上“印”出 3 纳米》的配音、字幕时间轴与环境声。"""

import json
import math
import random
import struct
import subprocess
import sys
import time
import wave
from pathlib import Path

from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public/generated/lithography-cinematic"
OUTPUT = ROOT / "src/generated/lithographyCinematicTiming.ts"

FPS = 30
TAIL_FRAMES = 28
END_CARD_FRAMES = 90
RATE = "-4%"
ZH_VOICE = "zh-CN-YunxiNeural"

SCENES = [
    {
        "id": 1,
        "chapter": "把光变成图形",
        "chapterEn": "Printing with Light",
        "zh": "怎样在硅片上，印出三纳米？不是靠一支更细的笔，而是让光穿过掩模，再把电路图形缩小投影到光刻胶上。先说明：三纳米是制程节点的名称，不代表一次曝光就能印出三纳米线宽。",
        "subtitles": [
            {"zh": "不是更细的笔，而是光的缩小投影", "en": "Not a finer pen, but a reduced optical projection"},
            {"zh": "掩模承载版图，光刻胶接收图形", "en": "The reticle carries the pattern; the resist receives it"},
            {"zh": "3 nm 是制程节点名，不等于一次曝光的线宽", "en": "3 nm is a node name, not a single-exposure linewidth"},
        ],
    },
    {
        "id": 2,
        "chapter": "制造链的图形基准",
        "chapterEn": "The Patterning Anchor",
        "zh": "在晶圆厂，设计版图先被制成掩模。晶圆经过薄膜沉积，再进入涂胶、曝光和显影；随后由刻蚀或离子注入，把图形转进材料。光刻不是孤立的印刷，而是整个制造流程反复使用的图形基准。",
        "subtitles": [
            {"zh": "设计版图 → 掩模 → 晶圆图形", "en": "Layout → reticle → pattern on wafer"},
            {"zh": "沉积、光刻、显影，再交给刻蚀或离子注入", "en": "Deposition and lithography hand off to etch or implant"},
            {"zh": "光刻为后续工艺定义位置与形状", "en": "Lithography defines where every later process acts"},
        ],
    },
    {
        "id": 3,
        "chapter": "涂胶与软烘",
        "chapterEn": "Coat & Soft Bake",
        "zh": "第一步，涂胶。晶圆高速旋转，液态光刻胶在离心力作用下铺成均匀薄膜。软烘带走部分溶剂，让胶膜达到可曝光状态。胶膜本身不是电路，而是一次可牺牲、可重做的图形载体。",
        "subtitles": [
            {"zh": "旋转涂胶：离心力铺展均匀薄膜", "en": "Spin coating spreads a uniform resist film"},
            {"zh": "软烘：蒸去部分溶剂，稳定胶膜", "en": "Soft bake removes solvent and stabilizes the film"},
            {"zh": "光刻胶是临时图形载体，不是最终电路", "en": "Resist is a temporary pattern carrier, not the circuit"},
        ],
    },
    {
        "id": 4,
        "chapter": "深紫外与掩模",
        "chapterEn": "DUV & Reticle",
        "zh": "曝光时，氟化氩准分子激光提供一百九十三纳米深紫外光。照明系统把光束整形成稳定光场，再穿过掩模。透光与遮光区域，承载着这一层芯片的版图信息。",
        "subtitles": [
            {"zh": "ArF 准分子激光：193 nm 深紫外光", "en": "ArF excimer laser: 193 nm deep ultraviolet"},
            {"zh": "照明系统整形光束，掩模选择性透光", "en": "Illumination shapes the beam; the reticle encodes the layout"},
            {"zh": "这里使用 DUV 透射式掩模", "en": "This sequence shows a transmissive DUV reticle"},
        ],
    },
    {
        "id": 5,
        "chapter": "四倍缩小投影",
        "chapterEn": "4× Reduction",
        "zh": "高精度投影镜头组，把掩模图形缩小四倍，聚焦到晶圆。浸没式系统还在末级镜头与晶圆之间使用超纯水，提高数值孔径。更细的周期图形，还需要多重图形化等工艺协同完成。",
        "subtitles": [
            {"zh": "投影物镜将掩模图形缩小 4 倍", "en": "Projection optics reduce the reticle image by 4×"},
            {"zh": "超纯水浸没层提高数值孔径 NA", "en": "A water immersion layer increases numerical aperture"},
            {"zh": "更细周期图形还需多重图形化等工艺", "en": "Finer pitches also require techniques such as multiple patterning"},
        ],
    },
    {
        "id": 6,
        "chapter": "DUV 与 EUV 的分工",
        "chapterEn": "Two Optical Paths",
        "zh": "先进芯片并不只用一种光。关键层可采用十三点五纳米极紫外光，使用反射掩模和反射镜；许多其他层仍由深紫外完成。二者光学结构不同，但目标一致：把版图准确复制到光刻胶。",
        "subtitles": [
            {"zh": "DUV 193 nm：折射/折反投影，透射掩模", "en": "DUV 193 nm: lens-based projection, transmissive reticle"},
            {"zh": "EUV 13.5 nm：多层反射镜，反射掩模", "en": "EUV 13.5 nm: multilayer mirrors, reflective reticle"},
            {"zh": "先进芯片中，DUV 与 EUV 按层协同", "en": "Leading-edge chips use DUV and EUV on different layers"},
        ],
    },
    {
        "id": 7,
        "chapter": "潜影与后烘",
        "chapterEn": "Latent Image & PEB",
        "zh": "以常用的正性光刻胶为例，曝光区域发生化学变化，在后烘中继续反应，变得更容易被显影液溶解。此时，图形只是胶膜里的潜影，并没有直接刻进硅片。",
        "subtitles": [
            {"zh": "正性胶：曝光区域发生化学变化", "en": "Positive resist: exposed regions change chemically"},
            {"zh": "后曝光烘烤推动反应，形成可显影潜影", "en": "Post-exposure bake drives reactions in the latent image"},
            {"zh": "潜影仍在胶中，硅片尚未被刻蚀", "en": "The image is still latent; the silicon is not yet etched"},
        ],
    },
    {
        "id": 8,
        "chapter": "显影",
        "chapterEn": "Development",
        "zh": "显影液选择性带走曝光区域，留下未曝光的光刻胶。原本平面的胶膜，出现凹槽与掩蔽区。随后还要测量线宽、检查套刻精度，因为这决定后续图形能否落在正确位置。",
        "subtitles": [
            {"zh": "正性胶的曝光区域被显影液选择性溶解", "en": "Developer selectively dissolves exposed positive resist"},
            {"zh": "凹槽与掩蔽区，构成真正的胶膜图形", "en": "Trenches and masked areas form the physical resist pattern"},
            {"zh": "线宽与套刻误差必须被测量和控制", "en": "Critical dimension and overlay must be measured"},
        ],
    },
    {
        "id": 9,
        "chapter": "把图形转进材料",
        "chapterEn": "Pattern Transfer",
        "zh": "现在，光刻胶成为保护层。没有胶遮挡的位置，可以被刻蚀出沟槽，也可以接受离子注入；有胶遮挡的位置则暂时保留。完成图形转移后，再去胶清洗。电路结构，真正留在了晶圆上。",
        "subtitles": [
            {"zh": "光刻胶遮挡保护区，开放区接受工艺处理", "en": "Resist protects covered areas and opens process windows"},
            {"zh": "刻蚀或离子注入，把图形转进晶圆材料", "en": "Etch or ion implantation transfers the pattern into material"},
            {"zh": "转移完成后去胶，结构留在晶圆上", "en": "After stripping, the transferred structure remains"},
        ],
    },
    {
        "id": 10,
        "chapter": "一层层构建芯片",
        "chapterEn": "Building the Chip",
        "zh": "沉积、光刻、刻蚀、注入，这样的循环在不同材料层反复进行。晶体管逐层形成，多层金属互连再把它们连接起来。光刻决定的不只是线条有多细，更是每一层能否与下一层精确对齐。这，就是它站在芯片制造中心的原因。",
        "subtitles": [
            {"zh": "沉积、光刻、刻蚀、注入，在不同层反复进行", "en": "Deposition, lithography, etch and implant repeat layer by layer"},
            {"zh": "晶体管与多层金属互连，逐步构成芯片", "en": "Transistors and metal interconnects build the chip"},
            {"zh": "光刻的核心价值：图形、尺寸与层层套刻", "en": "Lithography controls pattern, dimension and layer-to-layer overlay"},
        ],
    },
]


def synthesize(text: str, output: Path) -> None:
    cmd = [
        str(ROOT / ".venv-tts/bin/edge-tts"),
        "--voice",
        ZH_VOICE,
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


def duration_frames(path: Path) -> int:
    return math.ceil(MP3(str(path)).info.length * FPS)


def make_bed(duration_seconds: float) -> None:
    sample_rate = 22050
    total = int(sample_rate * duration_seconds)
    rng = random.Random(193)
    voices = [
        (55.0, 0.50, 0.00020, 0.0),
        (55.32, 0.28, 0.00017, 1.1),
        (82.5, 0.24, 0.00012, 2.3),
        (110.0, 0.13, 0.00018, 0.7),
        (193.0, 0.045, 0.00010, 3.1),
    ]
    phase = [rng.random() * math.tau for _ in voices]
    increment = [math.tau * f / sample_rate for f, _, _, _ in voices]
    lp_state = 0.0
    fade_in = int(sample_rate * 3.5)
    fade_out = int(sample_rate * 5.0)
    path = AUDIO_DIR / "bed.wav"

    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i in range(total):
            left = 0.0
            right = 0.0
            for v, (_, amp, lfo, offset) in enumerate(voices):
                phase[v] += increment[v]
                envelope = 0.55 + 0.45 * math.sin(math.tau * lfo * i + offset)
                sample = math.sin(phase[v]) * amp * envelope
                pan = 0.5 + 0.14 * math.sin(math.tau * 0.00006 * i + offset)
                left += sample * (1 - pan)
                right += sample * pan
            white = rng.uniform(-1.0, 1.0)
            lp_state += 0.0038 * (white - lp_state)
            left += lp_state * 0.24
            right += lp_state * 0.22
            gain = 0.28
            if i < fade_in:
                gain *= i / fade_in
            if i >= total - fade_out:
                gain *= (total - i) / fade_out
            frames += struct.pack(
                "<hh",
                int(max(-1.0, min(1.0, left * gain)) * 32000),
                int(max(-1.0, min(1.0, right * gain)) * 32000),
            )
        wf.writeframes(bytes(frames))


def main() -> None:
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
            synthesize(scene["zh"], zh_file)
        else:
            print(f"场景 {index}: 复用已有配音")

        zh_frames = duration_frames(zh_file)
        total = zh_frames + TAIL_FRAMES
        weights = [max(1, len(s["zh"])) for s in scene["subtitles"]]
        weight_sum = sum(weights)
        subtitles = []
        acc = 0
        for sub, weight in zip(scene["subtitles"], weights):
            start = round(zh_frames * acc / weight_sum)
            end = round(zh_frames * (acc + weight) / weight_sum)
            subtitles.append({
                **sub,
                "startFrame": max(0, start - 4),
                "endFrame": min(zh_frames, end),
            })
            acc += weight

        result.append({
            **{k: v for k, v in scene.items() if k not in ("zh", "subtitles")},
            "subtitles": subtitles,
            "zhAudio": f"generated/lithography-cinematic/zh_{index:02d}.mp3",
            "zhFrames": zh_frames,
            "durationFrames": total,
            "startFrame": cursor,
        })
        print(f"  中文 {zh_frames / FPS:.2f}s | 场景 {total / FPS:.2f}s")
        cursor += total

    content = (
        "// 由 scripts/lithography_cinematic_voice.py 自动生成\n"
        "export const SCENES = "
        + json.dumps(result, ensure_ascii=False, indent=2)
        + " as const;\n\n"
        + f"export const TOTAL_FRAMES = {cursor};\n"
        + f"export const END_CARD_FRAMES = {END_CARD_FRAMES};\n"
    )
    OUTPUT.write_text(content, encoding="utf-8")
    make_bed((cursor + END_CARD_FRAMES) / FPS)
    print("================================")
    print(f"配音生成完成，总时长 {(cursor + END_CARD_FRAMES) / FPS:.2f} 秒")
    print("时间轴：", OUTPUT)
    print("================================")


if __name__ == "__main__":
    main()
