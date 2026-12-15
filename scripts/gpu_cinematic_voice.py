"""生成《GPU：把算力印进硅片》的配音、字幕时间轴与环境声。

总时长硬约束：2700 帧 / 90 秒 @30fps。
若旁白超长，脚本会直接报错，避免成片超出 90 秒。
"""

import array
import json
import math
import os
import random
import struct
import subprocess
import sys
import time
import wave
from pathlib import Path

from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public/generated/gpu-cinematic"
RAW_DIR = AUDIO_DIR / "raw"
OUTPUT = ROOT / "src/generated/gpuCinematicTiming.ts"
FFMPEG = ROOT / "node_modules/@remotion/compositor-darwin-arm64/ffmpeg"

FPS = 30
TOTAL_FRAMES = 2700
END_CARD_FRAMES = 66
NARRATION_FRAMES = TOTAL_FRAMES - END_CARD_FRAMES
RATE = "-5%"
PITCH = "-2Hz"
ZH_VOICE = "zh-CN-YunxiNeural"

SCENES = [
    {
        "id": 1,
        "chapter": "一帧的代价",
        "chapterEn": "The Cost of a Frame",
        "zh": "每秒上百帧画面，每一帧都是几十亿次运算。让画面动起来的，是屏幕背后那块拇指大的芯片——GPU。",
        "subtitles": [
            {"zh": "每秒上百帧，每帧几十亿次运算", "en": "Hundreds of frames per second, billions of operations each"},
            {"zh": "驱动画面的，是屏幕背后那颗芯片", "en": "What drives the image is the chip behind the screen"},
            {"zh": "GPU：图形处理器", "en": "GPU: graphics processing unit"},
        ],
    },
    {
        "id": 2,
        "chapter": "从硅片到 GPU",
        "chapterEn": "From Wafer to GPU",
        "zh": "上一期我们看到：硅片经过光刻、刻蚀、注入，才长出纳米级晶体管。GPU 把它们堆到极致，一颗旗舰芯片超过八百亿个晶体管。",
        "subtitles": [
            {"zh": "光刻、刻蚀、注入，长出纳米级晶体管", "en": "Lithography, etch and implant build nanoscale transistors"},
            {"zh": "GPU 是这条产线上最复杂的产物之一", "en": "A GPU is among the most complex products of that line"},
            {"zh": "一颗旗舰芯片，集成超过八百亿晶体管", "en": "A flagship die packs over 80 billion transistors"},
        ],
    },
    {
        "id": 3,
        "chapter": "并行才有算力",
        "chapterEn": "Parallel by Design",
        "zh": "它不靠单核更快，而是靠数量。整颗芯片分成上百个流式多处理器，每个 SM 排着一百多个核心，同时开工。",
        "subtitles": [
            {"zh": "不靠单核更快，而是靠数量", "en": "Not faster cores, but far more of them"},
            {"zh": "上百个 SM，每个排着一百多个核心", "en": "Over a hundred SMs, each holding many cores"},
            {"zh": "同一时刻，不同数据并行处理", "en": "Different data processed at the same instant"},
        ],
    },
    {
        "id": 4,
        "chapter": "核心与张量单元",
        "chapterEn": "Cores & Tensor Cores",
        "zh": "单个核心只会加减乘除。当上万个核心执行同一条指令，矩阵运算就被拆成海量并行任务；张量核心把乘加合并，一步算出更多。",
        "subtitles": [
            {"zh": "单个核心只做简单的加减乘除", "en": "One core only adds and multiplies"},
            {"zh": "上万核心执行同一指令，矩阵被拆开", "en": "Thousands execute one instruction; the matrix splits apart"},
            {"zh": "张量核心把乘加合并，一步完成", "en": "Tensor cores fuse multiply and add into one step"},
        ],
    },
    {
        "id": 5,
        "chapter": "喂饱算力",
        "chapterEn": "Feeding the Compute",
        "zh": "算得快，还要喂得饱。数据从 HBM 显存出发，经数 TB 每秒的带宽进入缓存，再分发到每个 SM。带宽不够，核心只能空等。",
        "subtitles": [
            {"zh": "数据从 HBM 显存出发", "en": "Data starts in HBM memory stacks"},
            {"zh": "每秒数 TB 的带宽，进入缓存", "en": "Terabytes per second flow into cache"},
            {"zh": "带宽不够，核心再多也只能空等", "en": "Without bandwidth, even thousands of cores idle"},
        ],
    },
    {
        "id": 6,
        "chapter": "裸片拼成巨芯",
        "chapterEn": "Dies into One",
        "zh": "当单块芯片逼近光刻掩模的尺寸极限，GPU 改用 Chiplet：多块裸片封装在一起，靠超高密度互连像一颗芯片那样工作。",
        "subtitles": [
            {"zh": "单块裸片受限于掩模尺寸", "en": "A single die is capped by the reticle field"},
            {"zh": "Chiplet：多块裸片封装在一起", "en": "Chiplet: several dies packaged as one"},
            {"zh": "超高密度互连，像一颗芯片工作", "en": "Ultra-dense links make them behave as one chip"},
        ],
    },
    {
        "id": 7,
        "chapter": "工业的顶点",
        "chapterEn": "The Pinnacle",
        "zh": "从硅片到光刻，从晶体管到并行架构，GPU 是半导体工业能力的集中体现。下一期拆开显存，看 HBM 如何冲击带宽极限。",
        "subtitles": [
            {"zh": "从硅片到光刻，从晶体管到并行架构", "en": "From wafer and lithography to transistors and parallelism"},
            {"zh": "GPU 是半导体工业能力的集中体现", "en": "A GPU concentrates the capability of an entire industry"},
            {"zh": "下一期：拆开 HBM，看带宽极限", "en": "Next: opening HBM to see the bandwidth ceiling"},
        ],
    },
]


def synthesize(text: str, output: Path) -> None:
    cmd = [
        str(ROOT / ".venv-tts/bin/edge-tts"),
        "--voice",
        ZH_VOICE,
        f"--rate={RATE}",
        f"--pitch={PITCH}",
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


def _read_wav(path: Path) -> tuple[list[float], int]:
    with wave.open(str(path), "rb") as wf:
        channels = wf.getnchannels()
        width = wf.getsampwidth()
        rate = wf.getframerate()
        frames = wf.readframes(wf.getnframes())
    samples = array.array("h")
    samples.frombytes(frames)
    if width != 2:
        raise RuntimeError(f"仅支持 16bit：{path}")
    mono = samples[::channels] if channels > 1 else samples
    return [s / 32768.0 for s in mono], rate


def _write_wav(path: Path, data: list[float]) -> None:
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(24000)
        wf.writeframes(
            b"".join(
                struct.pack("<h", int(max(-1.0, min(1.0, v)) * 32767)) for v in data
            )
        )


def master_voice(raw: Path, output: Path) -> None:
    """母带处理：去直流 → 80Hz 高通 → 3:1 压缩 → 限幅 → 目标响度。

    不依赖 ffmpeg 编译的滤镜，直接用 Python 做，保证任何环境都能复现。
    """
    wav_tmp = raw.with_suffix(".decode.wav")
    subprocess.run(
        [
            str(FFMPEG),
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(raw),
            "-ac",
            "1",
            "-ar",
            "24000",
            "-c:a",
            "pcm_s16le",
            str(wav_tmp),
        ],
        check=True,
        env={**os.environ, "DYLD_LIBRARY_PATH": str(ROOT / "node_modules/@remotion/compositor-darwin-arm64")},
    )
    audio, rate = _read_wav(wav_tmp)
    if not audio:
        raise RuntimeError(f"空音频：{raw}")

    w0 = math.tau * 80 / rate
    alpha = math.sin(w0) / (2 * 0.7071)
    b0 = (1 + math.cos(w0)) / 2
    b1 = -(1 + math.cos(w0))
    b2 = b0
    a0 = 1 + alpha
    a1 = -2 * math.cos(w0)
    a2 = 1 - alpha
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0

    x1 = x2 = y1 = y2 = 0.0
    dc_in = dc_out = 0.0
    env = 0.0
    attack = math.exp(-1 / (0.008 * rate))
    release = math.exp(-1 / (0.14 * rate))
    threshold = 0.125  # 约 -18 dBFS
    ratio = 3.0
    out: list[float] = []

    for sample in audio:
        dc_out = sample - dc_in + 0.9985 * dc_out
        dc_in = sample
        filtered = b0 * dc_out + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1 = x1, dc_out
        y2, y1 = y1, filtered

        level = abs(filtered)
        coeff = attack if level > env else release
        env = coeff * env + (1 - coeff) * level
        gain = 1.0
        if env > threshold:
            gain = (threshold / env) ** (1 - 1 / ratio)
        out.append(filtered * gain)

    # 归一化到 -3 dBFS 峰值，再交给 loudnorm 做最终响度
    peak = max(abs(v) for v in out) or 1.0
    scale = 0.71 / peak
    out = [max(-0.92, min(0.92, v * scale * 1.55)) for v in out]
    _write_wav(raw.with_suffix(".master.wav"), out)

    subprocess.run(
        [
            str(FFMPEG),
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(raw.with_suffix(".master.wav")),
            "-af",
            "loudnorm=I=-15:TP=-1.5:LRA=9",
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "192k",
            str(output),
        ],
        check=True,
        env={**os.environ, "DYLD_LIBRARY_PATH": str(ROOT / "node_modules/@remotion/compositor-darwin-arm64")},
    )


def duration_frames(path: Path) -> int:
    return math.ceil(MP3(str(path)).info.length * FPS)


def make_bed(duration_seconds: float) -> None:
    sample_rate = 22050
    total = int(sample_rate * duration_seconds)
    rng = random.Random(2026)
    voices = [
        (48.0, 0.52, 0.00018, 0.0),
        (48.35, 0.30, 0.00016, 1.3),
        (72.0, 0.22, 0.00011, 2.6),
        (96.0, 0.14, 0.00015, 0.9),
        (144.0, 0.05, 0.00009, 3.4),
    ]
    phase = [rng.random() * math.tau for _ in voices]
    increment = [math.tau * f / sample_rate for f, _, _, _ in voices]
    lp_state = 0.0
    fade_in = int(sample_rate * 2.4)
    fade_out = int(sample_rate * 4.2)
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
                envelope = 0.58 + 0.42 * math.sin(math.tau * lfo * i + offset)
                sample = math.sin(phase[v]) * amp * envelope
                pan = 0.5 + 0.13 * math.sin(math.tau * 0.00005 * i + offset)
                left += sample * (1 - pan)
                right += sample * pan
            white = rng.uniform(-1.0, 1.0)
            lp_state += 0.0042 * (white - lp_state)
            left += lp_state * 0.26
            right += lp_state * 0.24
            gain = 0.27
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


def distribute(extra: int, scenes: list[dict]) -> list[int]:
    """把补白帧按文本长度分成整数份，并保证总和精确。"""
    if extra <= 0:
        return [0] * len(scenes)
    weights = [max(1, len(scene["zh"])) for scene in scenes]
    total_weight = sum(weights)
    raw = [extra * weight / total_weight for weight in weights]
    floors = [int(value) for value in raw]
    remainder = extra - sum(floors)
    order = sorted(
        range(len(scenes)),
        key=lambda i: raw[i] - floors[i],
        reverse=True,
    )
    for i in order[:remainder]:
        floors[i] += 1
    return floors


def main() -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    force = "--force" in sys.argv
    remaster = "--remaster" in sys.argv
    result = []
    audio_frames = []

    for scene in SCENES:
        index = scene["id"]
        zh_file = AUDIO_DIR / f"zh_{index:02d}.mp3"
        raw_file = RAW_DIR / f"zh_{index:02d}.mp3"
        if force or not raw_file.exists() or raw_file.stat().st_size < 2000:
            print(f"场景 {index}: 生成中文配音（云希 · 降速降调）...")
            synthesize(scene["zh"], raw_file)
        else:
            print(f"场景 {index}: 复用原始配音")
        if force or remaster or not zh_file.exists() or zh_file.stat().st_size < 2000:
            print(f"场景 {index}: 母带处理 → -15 LUFS")
            master_voice(raw_file, zh_file)
        audio_frames.append(duration_frames(zh_file))

    total_audio = sum(audio_frames)
    extra = NARRATION_FRAMES - total_audio
    print(f"旁白合计 {total_audio / FPS:.2f}s，可分配补白 {extra / FPS:.2f}s")
    if extra < 0:
        raise SystemExit(
            f"旁白超出 90 秒上限 {-extra / FPS:.2f}s，请缩短文案后重跑（--force）。"
        )

    tails = distribute(extra, SCENES)
    cursor = 0
    for scene, zh_frames, tail in zip(SCENES, audio_frames, tails):
        index = scene["id"]
        total = zh_frames + tail
        weights = [max(1, len(sub["zh"])) for sub in scene["subtitles"]]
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
            "zhAudio": f"generated/gpu-cinematic/zh_{index:02d}.mp3",
            "zhFrames": zh_frames,
            "durationFrames": total,
            "startFrame": cursor,
        })
        print(f"  场景 {index}: 配音 {zh_frames / FPS:.2f}s + 补白 {tail / FPS:.2f}s")
        cursor += total

    assert cursor == NARRATION_FRAMES, f"时间轴不等于 {NARRATION_FRAMES} 帧：{cursor}"

    content = (
        "// 由 scripts/gpu_cinematic_voice.py 自动生成\n"
        "export const SCENES = "
        + json.dumps(result, ensure_ascii=False, indent=2)
        + " as const;\n\n"
        + f"export const TOTAL_FRAMES = {cursor};\n"
        + f"export const END_CARD_FRAMES = {END_CARD_FRAMES};\n"
        + f"export const FULL_FRAMES = {TOTAL_FRAMES};\n"
    )
    OUTPUT.write_text(content, encoding="utf-8")
    make_bed(TOTAL_FRAMES / FPS)
    print("================================")
    print(f"总时长 {TOTAL_FRAMES / FPS:.2f} 秒（{TOTAL_FRAMES} 帧）")
    print("时间轴：", OUTPUT)
    print("================================")


if __name__ == "__main__":
    main()
