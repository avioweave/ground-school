#!/usr/bin/env python3
"""Import delivered figure pictures (docs/FIGURES.md).

    python3 scripts/import-figures.py <zip-or-folder> [more ...]   # needs Pillow with WebP
    python3 scripts/import-figures.py --check <zip-or-folder>      # validate only, write nothing

Each picture is named `<course>__<slot>.png` (or .webp/.jpg) and must match a
slot in data/figures.json. The master should be 1200x900; any 4:3 picture at
least 800x600 is accepted. For each one this writes
assets/figures/800/<course>/<slot>.webp (800x600) and
assets/figures/320/<course>/<slot>.webp (320x240) at WebP quality 80
(method 6, the same encoding as scripts/compress-art.py) and sets the slot's
status to "delivered". It runs nothing else: commit, test and release as usual.
"""
import io
import json
import os
import re
import sys
import tempfile
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(os.environ.get('GS_FIGURES_ROOT') or Path(__file__).resolve().parent.parent)  # env: tests only
MANIFEST = ROOT / 'data' / 'figures.json'
OUT = ROOT / 'assets' / 'figures'
SIZES = {800: (800, 600), 320: (320, 240)}
NAME = re.compile(r'^([a-z0-9-]+)__([a-z0-9-]+)\.(png|webp|jpe?g)$', re.I)


def pictures(src: Path, tmp: Path):
    """Yield every picture file in a zip or folder (nested folders too)."""
    if src.is_file() and src.suffix.lower() == '.zip':
        with zipfile.ZipFile(src) as z:
            z.extractall(tmp / src.stem)
        src = tmp / src.stem
    if src.is_file():
        yield src
        return
    for f in sorted(src.rglob('*')):
        if f.is_file() and not f.name.startswith('.') and '__MACOSX' not in f.parts:
            yield f


def encode(im: Image.Image, size) -> bytes:
    buf = io.BytesIO()
    im.resize(size, Image.Resampling.LANCZOS).save(buf, 'WEBP', quality=80, method=6)
    return buf.getvalue()


def main(argv):
    check = '--check' in argv
    srcs = [Path(a) for a in argv if a != '--check']
    if not srcs:
        sys.exit(__doc__)
    manifest = json.loads(MANIFEST.read_text())
    slots = {(f['course'], f['slot']): f for f in manifest}
    done, problems = [], []
    with tempfile.TemporaryDirectory() as t:
        for src in srcs:
            if not src.exists():
                problems.append(f'{src}: not found')
                continue
            for f in pictures(src, Path(t)):
                m = NAME.match(f.name)
                if not m:
                    if f.suffix.lower() in ('.png', '.webp', '.jpg', '.jpeg'):
                        problems.append(f'{f.name}: name must be <course>__<slot>.png')
                    continue
                course, slot = m.group(1).lower(), m.group(2).lower()
                if (course, slot) not in slots:
                    problems.append(f'{f.name}: no slot {course}/{slot} in data/figures.json')
                    continue
                im = Image.open(f)
                w, h = im.size
                if abs(w / h - 4 / 3) > 0.01 * 4 / 3:  # 1% tolerance
                    problems.append(f'{f.name}: {w}x{h} is not 4:3 (want 1200x900)')
                    continue
                if w < 800:
                    problems.append(f'{f.name}: {w}x{h} is smaller than 800x600 (want 1200x900)')
                    continue
                if check:
                    done.append(f'{course}/{slot} ({w}x{h}) ok')
                    continue
                rgb = im.convert('RGB')
                for folder, size in SIZES.items():
                    dest = OUT / str(folder) / course / f'{slot}.webp'
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(encode(rgb, size))
                slots[(course, slot)]['status'] = 'delivered'
                done.append(f'{course}/{slot} ({w}x{h}) -> 800/320 webp')
    if done and not check:
        MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
    for d in done:
        print('  ' + d)
    for p in problems:
        print('  SKIPPED ' + p, file=sys.stderr)
    print(f'{len(done)} imported{" (check only)" if check else ""}, {len(problems)} skipped')
    return 1 if problems and not done else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
