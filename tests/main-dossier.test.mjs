// The entrypoint hands the game in: run `node main.ts` into a temp output dir and check what the grader would read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

function runMain() {
  const out = mkdtempSync(join(tmpdir(), 'kerbstone-out-'));
  execFileSync(process.execPath, ['main.ts'], { cwd: root, env: { ...process.env, MAKEFUN_OUTPUT_DIR: out }, stdio: 'pipe' });
  return out;
}

test('main.ts copies game/ and screenshots/ and writes dossier.json', () => {
  const out = runMain();
  try {
    assert.ok(existsSync(join(out, 'game', 'index.html')));
    assert.ok(existsSync(join(out, 'game', 'src', 'main.js')));
    const shots = readdirSync(join(out, 'screenshots')).sort();
    assert.equal(shots.length, 4);
    assert.match(shots[0], /^1-race/);
    const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
    assert.ok(dossier && typeof dossier === 'object');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('main.ts is deterministic: two runs write the same dossier.json', () => {
  const a = runMain();
  const b = runMain();
  try {
    assert.equal(readFileSync(join(a, 'dossier.json'), 'utf8'), readFileSync(join(b, 'dossier.json'), 'utf8'));
  } finally {
    rmSync(a, { recursive: true, force: true });
    rmSync(b, { recursive: true, force: true });
  }
});

test('the game makes no network request: no http(s) URL or remote import in game/', () => {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  for (const file of walk(join(root, 'game'))) {
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /https?:\/\//, file);
  }
});
