// Render the four store screenshots from the real game in headless Edge/Chrome and save them as JPEGs under 256 KiB.
// Each scene is the game itself started with ?shot=<name>: it simulates a seeded race to a fixed moment, draws it and
// sets window.__shotReady. Talks to the browser over the DevTools protocol (Node 22+ global WebSocket).
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveGame } from './serve.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const outDir = join(root, 'screenshots');
const PORT = 8139;
const W = 1280;
const H = 800;
const MAX_BYTES = 256 * 1024;

export const SCENES = [
  { file: '1-race-ash-spiral.jpg', query: 'shot=race&track=ash-spiral&seed=7&until=73.3' },
  { file: '2-start-lights-crane-row.jpg', query: 'shot=lights' },
  { file: '3-results-podium.jpg', query: 'shot=results' },
  { file: '4-garage-cars-and-cups.jpg', query: 'shot=garage' },
];

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function devtoolsUrl(port) {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(100);
  }
  throw new Error('browser did not open a DevTools port');
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) {
      const { ok, fail } = waiting.get(msg.id);
      waiting.delete(msg.id);
      msg.error ? fail(new Error(msg.error.message)) : ok(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((ok, fail) => {
    const n = ++id;
    waiting.set(n, { ok, fail });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  return new Promise((ok) => (ws.onopen = () => ok({ send, close: () => ws.close() })));
}

async function main() {
  const exe = BROWSERS.find((p) => existsSync(p));
  if (!exe) throw new Error('no Edge or Chrome found');
  const server = await serveGame(PORT);
  const profile = await mkdtemp(join(tmpdir(), 'kerbstone-shots-'));
  const debugPort = 9333;
  const browser = spawn(exe, ['--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--hide-scrollbars', '--mute-audio', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
  try {
    const cdp = await connect(await devtoolsUrl(debugPort));
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await mkdir(outDir, { recursive: true });
    for (const scene of SCENES) {
      await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/?${scene.query}` });
      for (let i = 0; i < 300; i++) {
        const r = await cdp.send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
        if (r.result.value) break;
        await sleep(100);
      }
      await sleep(250);
      let quality = 88;
      let bytes;
      do {
        const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
        bytes = Buffer.from(shot.data, 'base64');
        quality -= 6;
      } while (bytes.length > MAX_BYTES && quality > 40);
      await writeFile(join(outDir, scene.file), bytes);
      console.log(`${scene.file}  ${(bytes.length / 1024).toFixed(0)} KiB  q${quality + 6}`);
    }
    cdp.close();
  } finally {
    browser.kill();
    server.close();
    await sleep(300);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
}

await main();
