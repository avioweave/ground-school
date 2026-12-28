#!/usr/bin/env python3
"""Recompress course artwork in assets/courses/1280/ to WebP quality 80.

Run it once on NEW art only (every file already in the repo was done in
v0.10.0); re-encoding a file again loses a little more each time. The 640
versions are left as delivered. A file is only replaced when the re-encoded
copy is smaller.

    python3 scripts/compress-art.py <id> [id ...]     # needs Pillow with WebP
"""
import io
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'assets' / 'courses' / '1280'


def main(ids):
    if not ids:
        sys.exit(__doc__)
    files = [ROOT / f'{i}.webp' for i in ids]
    before = after = 0
    for f in files:
        im = Image.open(f)
        if im.size != (1280, 640):
            sys.exit(f'{f.name}: expected 1280x640, got {im.size}')
        buf = io.BytesIO()
        im.convert('RGB').save(buf, 'WEBP', quality=80, method=6)
        old, new = f.stat().st_size, buf.tell()
        before += old
        if new < old:
            f.write_bytes(buf.getvalue())
            after += new
        else:
            after += old
    print(f'{len(files)} files: {before} -> {after} bytes')


if __name__ == '__main__':
    main(sys.argv[1:])
