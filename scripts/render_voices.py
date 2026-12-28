#!/usr/bin/env python3
"""Render the trainer's voice clips offline and write audio/manifest.json.

Run with a Python that has the `kokoro` package (Kokoro-82M, Apache-2.0) and
`soundfile` installed, plus ffmpeg with libopus and libmp3lame on PATH:

    CUDA_VISIBLE_DEVICES= python scripts/render_voices.py            # all clips
    CUDA_VISIBLE_DEVICES= python scripts/render_voices.py --manifest # checksums only

Every token in scripts/voice-tokens.json is rendered once per voice and per
speed, trimmed of leading and trailing silence, scaled to a common loudness,
and encoded as small mono Ogg Opus (plus MP3 for browsers without Opus).
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOKENS = ROOT / "scripts" / "voice-tokens.json"
AUDIO = ROOT / "audio"
RATE = 24000
TARGET_RMS_DB = -20.0   # loudness every clip is scaled to (speech frames only)
PEAK_LIMIT = 0.89       # about -1 dBFS
PAD_S = 0.04            # silence kept on each side after trimming
FADE_S = 0.008


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def trim_and_level(audio):
    import numpy as np
    a = np.asarray(audio, dtype=np.float32)
    peak = float(np.max(np.abs(a))) or 1.0
    frame = int(RATE * 0.01)
    n = len(a) // frame
    env = np.array([np.max(np.abs(a[i * frame:(i + 1) * frame])) for i in range(n)])
    loud = np.where(env > peak * 0.006)[0]  # about -44 dB under the peak, so soft f, s and th onsets survive
    if len(loud) == 0:
        raise RuntimeError("clip is silent")
    start = max(0, loud[0] * frame - int(PAD_S * RATE))
    end = min(len(a), (loud[-1] + 1) * frame + int(PAD_S * RATE))
    a = a[start:end].copy()
    speech = a[np.abs(a) > peak * 0.03]
    rms = float(np.sqrt(np.mean(speech ** 2))) if len(speech) else peak
    gain = (10 ** (TARGET_RMS_DB / 20)) / rms
    gain = min(gain, PEAK_LIMIT / peak)
    a *= gain
    f = int(FADE_S * RATE)
    ramp = np.linspace(0.0, 1.0, f, dtype=np.float32)
    a[:f] *= ramp
    a[-f:] *= ramp[::-1]
    return a, round(20 * np.log10(gain), 2)


def encode(wav, out_ogg, out_mp3):
    common = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav), "-ac", "1",
              "-map_metadata", "-1"]
    subprocess.run(common + ["-c:a", "libopus", "-b:a", "24k", "-application", "voip",
                             "-frame_duration", "20", str(out_ogg)], check=True)
    subprocess.run(common + ["-ar", "24000", "-c:a", "libmp3lame", "-b:a", "32k",
                             "-id3v2_version", "0", "-write_xing", "0", str(out_mp3)], check=True)


def render(spec, only_voice=None):
    import numpy as np  # noqa: F401
    import soundfile as sf
    from kokoro import KPipeline
    pipelines = {}
    log = []
    with tempfile.TemporaryDirectory() as tmp:
        for voice in spec["voices"]:
            if only_voice and voice["id"] != only_voice:
                continue
            lang = voice["lang"]
            if lang not in pipelines:
                pipelines[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
            pipe = pipelines[lang]
            for speed_name, speed in spec["speeds"].items():
                folder = AUDIO / voice["id"] / speed_name
                folder.mkdir(parents=True, exist_ok=True)
                for tok in spec["tokens"]:
                    text = tok.get("say_gb", tok["say"]) if lang == "b" else tok["say"]
                    chunks = [a for _, _, a in pipe(text + ".", voice=voice["id"], speed=speed)]
                    import numpy as np
                    raw = np.concatenate([c.numpy() if hasattr(c, "numpy") else c for c in chunks])
                    clip, gain_db = trim_and_level(raw)
                    wav = Path(tmp) / f"{voice['id']}-{speed_name}-{tok['id']}.wav"
                    sf.write(wav, clip, RATE, subtype="FLOAT")
                    encode(wav, folder / f"{tok['id']}.ogg", folder / f"{tok['id']}.mp3")
                    log.append({"voice": voice["id"], "speed": speed_name, "token": tok["id"],
                                "seconds": round(len(clip) / RATE, 3), "gain_db": gain_db})
                    print(f"{voice['id']} {speed_name} {tok['id']} {len(clip) / RATE:.2f}s gain {gain_db} dB",
                          flush=True)
    log_path = AUDIO / "render-log.json"
    done = {(r["voice"], r["speed"], r["token"]) for r in log}
    old = json.loads(log_path.read_text()) if log_path.exists() else []
    keep = [r for r in old if (r["voice"], r["speed"], r["token"]) not in done]
    log_path.write_text(json.dumps(keep + log, indent=1) + "\n")


def probe_seconds(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                          "default=nw=1:nk=1", str(path)], capture_output=True, text=True, check=True)
    return round(float(out.stdout.strip()), 3)


def write_manifest(spec):
    log = {}
    log_path = AUDIO / "render-log.json"
    if log_path.exists():
        for row in json.loads(log_path.read_text()):
            log[(row["voice"], row["speed"], row["token"])] = row
    clips = {}
    total = 0
    for voice in spec["voices"]:
        for speed_name in spec["speeds"]:
            for tok in spec["tokens"]:
                key = f"{voice['id']}/{speed_name}/{tok['id']}"
                entry = {}
                for fmt in ("ogg", "mp3"):
                    p = AUDIO / voice["id"] / speed_name / f"{tok['id']}.{fmt}"
                    if not p.exists():
                        raise SystemExit(f"missing {p.relative_to(ROOT)}")
                    size = p.stat().st_size
                    total += size
                    entry[fmt] = {"file": str(p.relative_to(AUDIO)), "bytes": size, "sha256": sha256(p)}
                row = log.get((voice["id"], speed_name, tok["id"]))
                entry["seconds"] = row["seconds"] if row else probe_seconds(AUDIO / entry["mp3"]["file"])
                clips[key] = entry
    manifest = {
        "format": "avioweave-ground-school-clips",
        "version": 1,
        "engine": {"name": "Kokoro-82M", "license": "Apache-2.0", "voices_license": "Apache-2.0",
                   "source": "https://huggingface.co/hexgrad/Kokoro-82M"},
        "sampleRate": RATE,
        "encoding": {"ogg": "Opus 24 kbit/s mono", "mp3": "MP3 32 kbit/s mono 24 kHz"},
        "speeds": spec["speeds"],
        "voices": spec["voices"],
        "tokens": [t["id"] for t in spec["tokens"]],
        "totalBytes": total,
        "clips": clips,
    }
    (AUDIO / "manifest.json").write_text(json.dumps(manifest, indent=1, ensure_ascii=False) + "\n")
    print(f"manifest: {len(clips)} clips, {total} bytes")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--manifest", action="store_true", help="only rebuild audio/manifest.json")
    ap.add_argument("--voice", help="render only this voice id")
    args = ap.parse_args()
    spec = json.loads(TOKENS.read_text())
    if not args.manifest:
        os.environ.setdefault("CUDA_VISIBLE_DEVICES", "")
        render(spec, args.voice)
    write_manifest(spec)


if __name__ == "__main__":
    sys.exit(main())
