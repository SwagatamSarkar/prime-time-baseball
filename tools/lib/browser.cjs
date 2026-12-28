// Shared by the browser checks. Playwright is not a dependency of the game: set PLAYWRIGHT to its folder, or install it with
// `npm install --no-save --no-package-lock playwright@1.65.2`. The checks start their own preview server for the built game,
// so run `npm run build` first. Software GL is the default, as on CI; GL=metal uses a Mac's GPU.
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.join(__dirname, '..', '..');
let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT || path.join(ROOT, 'node_modules', 'playwright'))); } catch {
  console.error('Playwright was not found. Set PLAYWRIGHT to its folder, or run: npm install --no-save --no-package-lock playwright@1.65.2 && npx playwright install chromium');
  process.exit(1);
}
const PORT = Number(process.env.PORT || 5199);
const SLOW = Number(process.env.SLOW || 60000);

async function open() {
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  const base = `http://localhost:${PORT}/`;
  const up = () => new Promise((res) => http.get(base, (r) => { r.resume(); res(r.statusCode === 200); }).on('error', () => res(false)));
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) { ok = await up(); if (!ok) await new Promise((r) => setTimeout(r, 500)); }
  if (!ok || server.exitCode !== null) { server.kill(); throw new Error(`no preview server on ${PORT}: run "npm run build" first, and check the port is free`); }
  const args = process.env.GL === 'metal' ? ['--use-angle=metal'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ args });
  return { base, browser, close: async () => { await browser.close(); server.kill(); } };
}

/** Where screenshots go (git-ignored). */
function outDir(name) { const d = process.env.OUT || path.join(ROOT, 'test-output', name); fs.mkdirSync(d, { recursive: true }); return d; }

module.exports = { open, outDir, SLOW };
