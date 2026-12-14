"""生成极低音量的环境铺底音，作为电影级氛围层。"""

import math
import random
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "public/generated/semiconductor-cinematic/bed.wav"

SR = 22050
DURATION = 97.0
TOTAL = int(SR * DURATION)

random.seed(7)


def main():
    left = [0.0] * TOTAL
    right = [0.0] * TOTAL

    # 低频基底：A1 / E2 / A2，缓慢起伏，左右轻微错相
    voices = [
        (55.0, 0.55, 0.00021, 0.0),
        (55.35, 0.30, 0.00017, 1.1),
        (82.5, 0.26, 0.00013, 2.3),
        (110.0, 0.16, 0.00019, 0.7),
        (164.8, 0.07, 0.00011, 3.1),
    ]

    phase = [random.random() * math.tau for _ in voices]
    inc = [math.tau * f / SR for f, _, _, _ in voices]

    lp_state = 0.0
    lp_coef = 0.0042  # 约 300Hz 的一阶低通

    for i in range(TOTAL):
        t = i / SR
        l = 0.0
        r = 0.0
        for v, (freq, amp, lfo, offset) in enumerate(voices):
            phase[v] += inc[v]
            env = 0.55 + 0.45 * math.sin(math.tau * lfo * i + offset)
            s = math.sin(phase[v]) * amp * env
            pan = 0.5 + 0.16 * math.sin(math.tau * 0.00007 * i + offset)
            l += s * (1 - pan)
            r += s * pan

        white = random.uniform(-1.0, 1.0)
        lp_state += lp_coef * (white - lp_state)
        air = lp_state * 0.30
        l += air
        r += air * 0.92

        left[i] = l
        right[i] = r

    # 整体淡入淡出
    fade_in = int(SR * 4.0)
    fade_out = int(SR * 6.0)
    for i in range(fade_in):
        g = i / fade_in
        left[i] *= g
        right[i] *= g
    for i in range(fade_out):
        g = i / fade_out
        idx = TOTAL - 1 - i
        left[idx] *= g
        right[idx] *= g

    peak = max(max(abs(v) for v in left), max(abs(v) for v in right))
    gain = 0.55 / peak if peak > 0 else 1.0

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUTPUT), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray()
        for i in range(TOTAL):
            frames += struct.pack(
                "<hh",
                int(max(-1.0, min(1.0, left[i] * gain)) * 32000),
                int(max(-1.0, min(1.0, right[i] * gain)) * 32000),
            )
        wf.writeframes(bytes(frames))

    print("ambient bed:", OUTPUT, OUTPUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
