#!/usr/bin/env python3
"""Listen-check the rendered clips.

1. Durations: every clip's decoded length must match the manifest and fall in
   a sane range; fast clips must be shorter than normal ones on average.
2. Whisper round trip (optional): transcribe each clip with faster-whisper on
   the CPU and check that the word is recognizable.

    CUDA_VISIBLE_DEVICES= python scripts/listen_check.py [--whisper small.en] [--voice af_heart] [--out report.json]

Run it with a Python that has faster-whisper installed for step 2.
"""
import argparse
import json
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "audio"

# What a general-purpose recognizer may write for each token. Aviation
# spellings (tree, fife, niner) are often written as the plain number.
ACCEPT = {
    "alfa": ["alfa", "alpha", "alva", "elfa"], "bravo": ["bravo"], "charlie": ["charlie", "charley", "charly"],
    "delta": ["delta"], "echo": ["echo", "eco"], "foxtrot": ["foxtrot", "fox trot"], "golf": ["golf", "gulf"],
    "hotel": ["hotel"], "india": ["india"], "juliett": ["juliet", "juliett", "juliette"], "kilo": ["kilo", "keelo", "kilo"],
    "lima": ["lima", "leema"], "mike": ["mike", "mic"], "november": ["november"], "oscar": ["oscar"],
    "papa": ["papa", "poppa"], "quebec": ["quebec", "kebec", "kebeck", "cubec", "kebek"], "romeo": ["romeo"],
    "sierra": ["sierra"], "tango": ["tango"], "uniform": ["uniform"], "victor": ["victor"],
    "whiskey": ["whiskey", "whisky"], "xray": ["xray", "x-ray", "x ray", "exray"], "yankee": ["yankee", "yankees"],
    "zulu": ["zulu"],
    "0": ["zero", "0"], "1": ["one", "1", "won"], "2": ["two", "2", "to", "too"], "3": ["tree", "three", "3"],
    "4": ["fower", "four", "4", "flower", "power", "for", "fowler"], "5": ["fife", "five", "5", "fight", "fyfe"],
    "6": ["six", "6"], "7": ["seven", "7"], "8": ["eight", "8"], "9": ["niner", "nine", "9", "ninah", "nina", "minor"],
    "decimal": ["decimal"], "thousand": ["thousand", "tousand", "1000"], "hundred": ["hundred", "100"],
    "heading": ["heading"], "squawk": ["squawk", "squak", "squock", "squawks"], "flight": ["flight"], "level": ["level"],
}
# Tokens where the aviation pronunciation itself was the goal; report
# separately whether the recognizer heard the aviation form.
AVIATION_FORM = {"3": "tree", "5": "fife", "9": "niner", "4": "fower"}


def decoded_seconds(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", "24000", "-"],
                         capture_output=True, check=True).stdout
    return len(out) / 2 / 24000


def clean(text):
    t = text.lower().strip()
    t = re.sub(r"[^a-z0-9\- ]", "", t)
    return re.sub(r"\s+", " ", t).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--whisper", default="", help="faster-whisper model name, e.g. small.en")
    ap.add_argument("--voice", default="")
    ap.add_argument("--speed", default="", help="normal or fast (default both)")
    ap.add_argument("--out", default="")
    args = ap.parse_args()
    manifest = json.loads((AUDIO / "manifest.json").read_text())
    report = {"durations": {}, "whisper": None}

    # 1. Durations
    bad = []
    by_speed = {"normal": [], "fast": []}
    for key, clip in manifest["clips"].items():
        voice, speed, token = key.split("/")
        if args.voice and voice != args.voice:
            continue
        secs = decoded_seconds(AUDIO / clip["ogg"]["file"])
        by_speed[speed].append(secs)
        lo, hi = (0.18, 1.3) if speed == "normal" else (0.14, 1.1)
        if not (lo <= secs <= hi) or abs(secs - clip["seconds"]) > 0.08:
            bad.append({"clip": key, "decoded": round(secs, 3), "manifest": clip["seconds"]})
    mean = {k: round(sum(v) / len(v), 3) for k, v in by_speed.items() if v}
    report["durations"] = {"checked": sum(len(v) for v in by_speed.values()), "out_of_range": bad,
                           "mean_seconds": mean,
                           "fast_shorter": bool(mean.get("fast", 0) < mean.get("normal", 1))}
    print(json.dumps(report["durations"], indent=1))

    # 2. Whisper round trip
    if args.whisper:
        from faster_whisper import WhisperModel
        t0 = time.time()
        model = WhisperModel(args.whisper, device="cpu", compute_type="int8", cpu_threads=2)
        rows = []
        for key, clip in manifest["clips"].items():
            voice, speed, token = key.split("/")
            if args.voice and voice != args.voice:
                continue
            if args.speed and speed != args.speed:
                continue
            segs, _ = model.transcribe(str(AUDIO / clip["ogg"]["file"]), language="en", beam_size=5,
                                       condition_on_previous_text=False, vad_filter=False)
            heard = clean(" ".join(s.text for s in segs))
            ok = any(heard == a or heard.replace(" ", "") == a.replace(" ", "") or a in heard.split()
                     for a in ACCEPT[token])
            row = {"clip": key, "heard": heard, "ok": ok}
            if token in AVIATION_FORM:
                row["aviation_form"] = AVIATION_FORM[token] in heard
            rows.append(row)
            print(f"{'ok ' if ok else 'BAD'} {key:28s} -> {heard}", flush=True)
        ok = sum(r["ok"] for r in rows)
        per_voice = {}
        for r in rows:
            v = r["clip"].split("/")[0]
            per_voice.setdefault(v, [0, 0])
            per_voice[v][0] += r["ok"]
            per_voice[v][1] += 1
        report["whisper"] = {"model": args.whisper, "clips": len(rows), "recognized": ok,
                             "accuracy": round(ok / max(1, len(rows)), 4),
                             "per_voice": {v: f"{a}/{b}" for v, (a, b) in per_voice.items()},
                             "misses": [r for r in rows if not r["ok"]],
                             "aviation_forms_heard": {k: f"{sum(1 for r in rows if r['clip'].endswith('/' + k) and r.get('aviation_form'))}/"
                                                         f"{sum(1 for r in rows if r['clip'].endswith('/' + k))}"
                                                      for k in AVIATION_FORM},
                             "seconds": round(time.time() - t0, 1)}
        print(json.dumps({k: v for k, v in report["whisper"].items() if k != "misses"}, indent=1))
    if args.out:
        Path(args.out).write_text(json.dumps(report, indent=1) + "\n")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
