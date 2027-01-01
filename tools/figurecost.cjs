// What the figures cost, in the real game: draw calls, triangles, time to draw and to pose, replay recording, and the time to build them.
// A full field is nine fielders, the batter and three runners, on the old figures (?rig=old), the rig's smooth body and its stacked parts.
// Runs on a dev server, so it can import the source. A Mac's GPU with GL=metal; CPU=4 slows the processor 4x, roughly a phone.
// Usage: PLAYWRIGHT=... GL=metal [CPU=4] [QUALITY=low|standard|high] node tools/figurecost.cjs
const { spawn } = require('child_process'), path = require('path');
const ROOT = path.join(__dirname, '..');
const { chromium } = require(process.env.PLAYWRIGHT || path.join(ROOT, 'node_modules', 'playwright'));
const PORT = 5263, CPU = Number(process.env.CPU || 1), Q = process.env.QUALITY || 'standard';

(async () => {
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2000));
  const browser = await chromium.launch({ args: process.env.GL === 'metal' ? ['--use-angle=metal'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = {};
  for (const [name, rig] of [['old figures', 'old'], ['rig, smooth', 'new'], ['rig, parts', 'parts']]) {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await page.goto(`http://localhost:${PORT}/?quality=${Q}&time=day&weather=clear&cuts=off&rig=${rig}`);
    await page.click('#enter'); await page.locator('#play').waitFor({ state: 'visible' }); await page.waitForTimeout(800);
    await page.evaluate(() => window.__baseball.start({ away: 'coyotes', home: 'gulls', innings: 3, seed: 8, human: 'home' }));
    await page.waitForTimeout(1500);
    rows[name] = await page.evaluate(async () => {
      const api = window.__baseball, { stage, scene, camera, renderer } = api;
      const replay = await import('/node_modules/@prime-time/engine/src/camera/replayrig.js');
      api.lock('field');
      api.m.g.bases = api.m.g.lineup ? api.m.g.lineup.slice(0, 3) : ['r1', 'r2', 'r3'];
      await new Promise((r) => setTimeout(r, 800));
      const time = (n, fn) => { const t0 = performance.now(); for (let i = 0; i < n; i++) fn(i); return (performance.now() - t0) / n; };
      const gl = renderer.getContext(), px = new Uint8Array(4);
      renderer.render(scene, camera);
      const draw = time(120, () => { renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); });
      const snap = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
      const posing = time(240, () => { stage.update(api.m, null, 1 / 60); scene.updateMatrixWorld(true); });
      const nodes = replay.collectNodes(stage.roots), slot = new Float32Array(replay.frameSize(nodes));
      const record = time(240, () => replay.capture(nodes, slot));
      const runners = stage.runnerPool.filter((f) => f.root.visible).length;
      return { runners, 'draw calls': snap.calls, 'triangles': snap.tris, 'draw ms': +draw.toFixed(2), 'pose ms': +posing.toFixed(2), 'replay record ms': +record.toFixed(2), 'replay nodes': nodes.length, 'replay buffer MB': +((slot.byteLength * 1000) / 1e6).toFixed(1) };
    });
    await page.close();
  }
  // the whole stage, built on a page that has built no rig figure yet: each body shape is meshed once and then shared
  for (const rig of ['smooth', 'classic']) {
    const page = await browser.newPage();
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await page.goto(`http://localhost:${PORT}/?quality=${Q}&rig=old`); await page.click('#enter'); await page.locator('#play').waitFor({ state: 'visible' }); await page.waitForTimeout(800);
    rows[`build (${rig})`] = await page.evaluate(async ([rig, q]) => {
      const { Stage } = await import('/src/stage.js'), Scene = window.__baseball.scene.constructor;
      const one = () => { const t0 = performance.now(); new Stage(new Scene(), { rig, detail: q }); return +(performance.now() - t0).toFixed(0); };
      return { 'first stage ms': one(), 'second stage ms': one() };
    }, [rig, Q]);
    await page.close();
  }
  console.log(`CPU slowdown ${CPU}x, quality ${Q}, 844x390 at 2x pixels, "field" camera`);
  console.table(Object.fromEntries(Object.entries(rows).filter(([, v]) => v['draw calls'] !== undefined)));
  console.table(Object.fromEntries(Object.entries(rows).filter(([, v]) => v['first stage ms'] !== undefined)));
  await browser.close(); server.kill();
})().catch((e) => { console.error(e); process.exit(1); });
