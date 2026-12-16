#!/usr/bin/env python3
"""VoiceStudio / OmniVoice 音色试听生成脚本。

使用本地 VoiceStudio 仓库里的 OmniVoice 模型做 Voice Design（无参考音频），
用同一段文案生成多个候选音色，导出到 output/voice-samples/ 供挑选。

用法：
    PYTHONPATH=integrations/VoiceStudio .venv-voice/bin/python scripts/voice_design_samples.py
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

import soundfile as sf
import torch

ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT / "integrations/models/OmniVoice"
OUT_DIR = ROOT / "output/voice-samples"

SCRIPT = (
    "从光刻机在硅片上印出晶体管，到上万颗核心同时运算，"
    "一块 GPU，把整个半导体产业的巅峰，浓缩进了一颗芯片里。"
)

# 候选音色：id -> (中文标签, instruct 属性串)
VOICES: list[tuple[str, str, str]] = [
    ("v1-chenwen-male", "沉稳男声（中年·低音）", "男，中年，低音调"),
    ("v2-qingnian-male", "青年男声（清亮·中音）", "男，青年，中音调"),
    ("v3-cixing-male", "磁性男声（青年·极低音）", "男，青年，极低音调"),
    ("v4-zhiying-female", "知性女声（青年·中音）", "女，青年，中音调"),
    ("v5-wenrou-female", "柔和女声（青年·低音）", "女，青年，低音调"),
    ("v6-wenshuo-female", "温润女声（中年·低音）", "女，中年，低音调"),
    ("v7-qinglang-male", "清朗男声（青年·高音）", "男，青年，高音调"),
    ("v8-liluo-female", "利落女声（青年·高音）", "女，青年，高音调"),
]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="", help="只生成指定 id 的音色，逗号分隔")
    parser.add_argument("--steps", type=int, default=24, help="采样步数（质量/速度平衡）")
    parser.add_argument("--text", default=SCRIPT, help="试听文案")
    args = parser.parse_args()

    if not MODEL_DIR.is_dir():
        raise SystemExit(f"找不到 OmniVoice 模型目录：{MODEL_DIR}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    from omnivoice import OmniVoice  # noqa: PLC0415  (延迟导入，避免未装依赖时报错)

    device = "mps" if torch.backends.mps.is_available() else "cpu"
    dtype = torch.float16 if device == "mps" else torch.float32
    print(f"加载 OmniVoice：{MODEL_DIR}（device={device}, dtype={dtype}）")
    t0 = time.time()
    model = OmniVoice.from_pretrained(
        str(MODEL_DIR), device_map=device, dtype=dtype, load_asr=False
    )
    print(f"模型加载完成，用时 {time.time() - t0:.1f}s")

    wanted = {v.strip() for v in args.only.split(",") if v.strip()}
    manifest = []
    for vid, label, instruct in VOICES:
        if wanted and vid not in wanted:
            continue
        t1 = time.time()
        print(f"生成 {vid} · {label} · instruct={instruct}")
        audios = model.generate(
            text=args.text,
            language="zh",
            instruct=instruct,
            num_step=args.steps,
            seed=20261216,
        )
        audio = audios[0]
        arr = audio.detach().to("cpu").float().numpy()
        while arr.ndim > 1:
            arr = arr.mean(axis=0)
        wav_path = OUT_DIR / f"{vid}.wav"
        sf.write(str(wav_path), arr, 24000)
        dur = len(arr) / 24000
        print(f"  -> {wav_path.name}（{dur:.2f}s，用时 {time.time() - t1:.1f}s）")
        manifest.append({
            "id": vid,
            "label": label,
            "instruct": instruct,
            "file": wav_path.name,
            "duration": round(dur, 2),
            "sample_rate": 24000,
        })

    (OUT_DIR / "manifest.json").write_text(
        json.dumps({"text": args.text, "voices": manifest}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print("完成，输出目录：", OUT_DIR)


if __name__ == "__main__":
    sys.exit(main())
