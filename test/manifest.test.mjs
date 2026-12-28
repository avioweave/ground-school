import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ALL_TOKENS } from '../src/courses/phonetic.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'audio/manifest.json'), 'utf8'));
const spec = JSON.parse(readFileSync(join(root, 'scripts/voice-tokens.json'), 'utf8'));

test('manifest covers every course token for every voice and speed', () => {
  assert.equal(manifest.format, 'avioweave-ground-school-clips');
  assert.deepEqual([...manifest.tokens].sort(), [...ALL_TOKENS].sort());
  assert.deepEqual(manifest.tokens, spec.tokens.map((t) => t.id));
  assert.ok(manifest.voices.length >= 3 && manifest.voices.length <= 4);
  const expected = manifest.voices.length * Object.keys(manifest.speeds).length * manifest.tokens.length;
  assert.equal(Object.keys(manifest.clips).length, expected);
  for (const v of manifest.voices) {
    for (const s of Object.keys(manifest.speeds)) {
      for (const t of manifest.tokens) assert.ok(manifest.clips[`${v.id}/${s}/${t}`], `${v.id}/${s}/${t}`);
    }
  }
});

test('voices mix female and male and more than one accent', () => {
  const labels = manifest.voices.map((v) => v.label).join(' ');
  assert.match(labels, /female/);
  assert.match(labels, /\bmale/);
  assert.ok(new Set(manifest.voices.map((v) => v.lang)).size >= 2);
});

test('every clip file exists with the recorded size and checksum', () => {
  let total = 0;
  for (const [key, clip] of Object.entries(manifest.clips)) {
    for (const fmt of ['ogg', 'mp3']) {
      const file = join(root, 'audio', clip[fmt].file);
      const bytes = readFileSync(file);
      assert.equal(bytes.length, clip[fmt].bytes, `${key} ${fmt} size`);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), clip[fmt].sha256, `${key} ${fmt} checksum`);
      total += bytes.length;
    }
    assert.ok(clip.seconds > 0.15 && clip.seconds < 1.4, `${key} ${clip.seconds}s`);
  }
  assert.equal(total, manifest.totalBytes);
});

test('audio stays small: under 15 MB in total, clips are a few KB', () => {
  assert.ok(manifest.totalBytes < 15 * 1024 * 1024, `${manifest.totalBytes} bytes`);
  for (const clip of Object.values(manifest.clips)) assert.ok(clip.ogg.bytes < 12000, clip.ogg.file);
});

test('clips are mono Ogg Opus (header check)', () => {
  const clip = Object.values(manifest.clips)[0];
  const bytes = readFileSync(join(root, 'audio', clip.ogg.file));
  assert.equal(bytes.subarray(0, 4).toString('latin1'), 'OggS');
  const head = bytes.indexOf(Buffer.from('OpusHead'));
  assert.ok(head > 0);
  assert.equal(bytes[head + 9], 1, 'one channel');
});

test('fast clips are shorter than normal clips on average', () => {
  const mean = (speed) => {
    const list = Object.entries(manifest.clips).filter(([k]) => k.includes(`/${speed}/`)).map(([, c]) => c.seconds);
    return list.reduce((a, b) => a + b, 0) / list.length;
  };
  assert.ok(mean('fast') < mean('normal') * 0.92);
});

test('engine and license are recorded', () => {
  assert.equal(manifest.engine.license, 'Apache-2.0');
  assert.equal(manifest.engine.voices_license, 'Apache-2.0');
  assert.ok(statSync(join(root, 'scripts/render_voices.py')).size > 0);
});
