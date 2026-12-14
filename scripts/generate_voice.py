import json
import math
import subprocess
from pathlib import Path
from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public/generated/audio"
OUTPUT = ROOT / "src/generated/voiceManifest.ts"

FPS = 30
GAP_FRAMES = 8

ZH_VOICE = "zh-CN-XiaoxiaoNeural"
EN_VOICE = "en-US-AriaNeural"

# 第一条测试视频的双语讲解稿
SEGMENTS = [
    {
        "zh": "什么是电流？",
        "en": "What is electric current?"
    },
    {
        "zh": "电流是电荷的定向移动。",
        "en": "Electric current is the directed flow of electric charge."
    },
    {
        "zh": "电压可以推动电荷在电路中移动。",
        "en": "Voltage drives electric charges through a circuit."
    },
    {
        "zh": "电阻会限制电流的大小。",
        "en": "Resistance limits the amount of current."
    },
    {
        "zh": "根据欧姆定律，电流等于电压除以电阻。",
        "en": "According to Ohm's law, current equals voltage divided by resistance."
    },
    {
        "zh": "在这个电路中，三只六欧姆电阻串联。",
        "en": "In this circuit, three six-ohm resistors are connected in series."
    },
    {
        "zh": "总电阻是十八欧姆，电压是三十六伏。",
        "en": "The total resistance is eighteen ohms, and the voltage is thirty-six volts."
    },
    {
        "zh": "所以总电流是两安培。",
        "en": "Therefore, the total current is two amperes."
    },
]

def synthesize(text, voice, output):
    command = [
        str(ROOT / ".venv-tts/bin/edge-tts"),
        "--voice", voice,
        "--rate=+0%",
        "--text", text,
        "--write-media", str(output),
    ]

    subprocess.run(command, check=True)

def duration_frames(path):
    duration = MP3(str(path)).info.length
    return math.ceil(duration * FPS)

def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    result = []
    cursor = 0

    print("开始生成中英文语音...")

    for index, item in enumerate(SEGMENTS, start=1):
        zh_file = f"zh_{index:03d}.mp3"
        en_file = f"en_{index:03d}.mp3"

        zh_path = AUDIO_DIR / zh_file
        en_path = AUDIO_DIR / en_file

        print(f"\n第 {index} 组：中文")
        print(item["zh"])
        synthesize(item["zh"], ZH_VOICE, zh_path)

        print(f"第 {index} 组：英文")
        print(item["en"])
        synthesize(item["en"], EN_VOICE, en_path)

        zh_frames = duration_frames(zh_path)
        en_frames = duration_frames(en_path)

        zh_start = cursor
        en_start = zh_start + zh_frames + GAP_FRAMES
        end_frame = en_start + en_frames

        result.append({
            "zh": item["zh"],
            "en": item["en"],
            "zhAudio": f"generated/audio/{zh_file}",
            "enAudio": f"generated/audio/{en_file}",
            "zhStartFrame": zh_start,
            "zhDurationFrames": zh_frames,
            "enStartFrame": en_start,
            "enDurationFrames": en_frames,
            "startFrame": zh_start,
            "endFrame": end_frame
        })

        cursor = end_frame + GAP_FRAMES

        print(
            f"中文 {zh_frames / FPS:.2f}s | "
            f"英文 {en_frames / FPS:.2f}s"
        )

    content = (
        "export const voiceSegments = "
        + json.dumps(result, ensure_ascii=False, indent=2)
        + " as const;\n\n"
        + f"export const totalDurationInFrames = {cursor};\n"
    )

    OUTPUT.write_text(content, encoding="utf-8")

    print("\n================================")
    print("双语语音生成成功！")
    print(f"音频数量：{len(result) * 2}")
    print(f"视频时长：{cursor / FPS:.2f} 秒")
    print(f"时间轴文件：{OUTPUT}")
    print("================================")

if __name__ == "__main__":
    main()
