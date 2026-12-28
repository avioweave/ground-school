#!/usr/bin/env python3
"""Import pictures Lewis uploaded to the Gopher It figure requests.

    python3 scripts/figures-answers.py [answers.json]

Reads the answers file Gopher It writes next to the request file
(default ~/files/private/ground-school-requests/answers.json), copies every
stored file of a `figures-batch-*` request into a scratch folder and runs
scripts/import-figures.py on it. Files already imported (same sha256) are
skipped. Afterwards run `node scripts/figures-request.mjs` so fully delivered
batches are withdrawn, then test, commit and release as usual.
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOME = Path.home()
DEFAULT = HOME / 'files/private/ground-school-requests/answers.json'
WORK = HOME / '.hermes/cache/scratch/gs-figures/answers'
SEEN = WORK / 'imported.txt'


def main(argv):
    path = Path(argv[0]) if argv else DEFAULT
    data = json.loads(path.read_text())
    WORK.mkdir(parents=True, exist_ok=True)
    seen = set(SEEN.read_text().split()) if SEEN.exists() else set()
    new = []
    for req in data.get('requests', []):
        if not str(req.get('key', '')).startswith('figures-batch-'):
            continue
        for f in req.get('files', []):
            if not f.get('path') or f.get('sha256') in seen:
                continue
            dest = WORK / req['key'] / Path(f['name']).name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(f['path'], dest)
            new.append((dest, f.get('sha256')))
    if not new:
        print('no new figure files in', path)
        return 0
    rc = subprocess.call([sys.executable, str(ROOT / 'scripts/import-figures.py'), *[str(d) for d, _ in new]])
    if rc == 0:
        with SEEN.open('a') as out:
            for _, sha in new:
                if sha:
                    out.write(sha + '\n')
    return rc


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
