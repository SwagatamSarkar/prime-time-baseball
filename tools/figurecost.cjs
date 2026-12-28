// What the rig figures cost, in the real game: draw calls, triangles, time to draw and to pose, replay recording, and the first build.
// Cases: the classic figures; the sample (pitcher and batter); and a full field on the rig (9 fielders, batter, 3 runners, an umpire).
// Runs on a dev server, so it can add figures to the live scene. A Mac's GPU with GL=metal; CPU=4 slows the processor 4x, roughly a phone.
// Usage: PLAYWRIGHT=... GL=metal [CPU=4] node tools/figurecost.cjs
const { spawn } = require('child_process'), path = require('path');
const ROOT = path.join(__dirname, '..');
const { chromium } = require(process.env.PLAYWRIGHT || path.join(ROOT, 'node_modules', 'playwright'));
const PORT = 5263, CPU = Number(process.env.CPU || 1);

(async () => {
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2000));
  const browser = await chromium.launch({ args: process.env.GL === 'metal' ? ['--use-angle=metal'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = {};
  for (const [name, rig, full] of [['old figures', 'old', null], ['sample: 2 smooth', 'new', null], ['sample: 2 parts', 'parts', null], ['full field: 14 smooth', 'new', 'smooth'], ['full field: 14 parts', 'parts', 'classic']]) {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await page.goto(`http://localhost:${PORT}/?quality=standard&time=day&weather=clear&cuts=off${rig ? '&rig=' + rig : ''}`);
    await page.locator('#play').waitFor({ state: 'visible' }); await page.waitForTimeout(800);
    await page.evaluate(() => window.__baseball.start({ away: 'coyotes', home: 'gulls', innings: 3, seed: 8, human: 'home' }));
    await page.waitForTimeout(1500);
    rows[name] = await page.evaluate(async (full) => {
      const api = window.__baseball, { stage, scene, camera, renderer } = api;
      const rf = await import('/src/rigfigures.js'), replay = await import('/node_modules/@prime-time/engine/src/camera/replayrig.js'), teams = await import('/src/teams.js'), field = await import('/src/field.js');
      api.lock('field');
      const extra = [];
      if (full) {
        for (const f of Object.values(stage.fielders)) if (f.role === 'catcher') f.show(false); else if (!f.isRig) f.root.visible = false;
        const spots = [...['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'].map((p) => field.FIELD_POS[p]), [19, -19], [0, -38], [-19, -19], [0, 2.6]];
        for (const [i, [x, z]] of spots.entries()) { const f = rf.buildRigFigure(stage.group, { role: i % 2 ? 'batter' : 'pitcher', build: full, skin: i % 5 }); rf.dressRig(f, teams.teamById('gulls')); f.root.position.set(x, 0, z); extra.push(f); }
      }
      const m = { phase: 'ready', humanPitches: true, swung: null }, ball = camera.position.clone();
      const pose = (dt, t) => extra.forEach((f) => (f.role === 'batter' ? rf.driveBatter(f, m, { dt, t, ball }) : rf.drivePitcher(f, m, { play: null, mode: undefined, dt, t, ball })));
      pose(1 / 60, 0);
      await new Promise((r) => setTimeout(r, 500));
      const time = (n, fn) => { const t0 = performance.now(); for (let i = 0; i < n; i++) fn(i); return (performance.now() - t0) / n; };
      const gl = renderer.getContext(), px = new Uint8Array(4);
      renderer.render(scene, camera);
      const draw = time(120, () => { renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); });
      const snap = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
      const posing = time(240, (i) => { stage.update(api.m, null, 1 / 60); pose(1 / 60, i / 60); });
      const nodes = replay.collectNodes(stage.roots), slot = new Float32Array(replay.frameSize(nodes));
      const record = time(240, () => replay.capture(nodes, slot));
      return { 'draw calls': snap.calls, 'triangles': snap.tris, 'draw ms': +draw.toFixed(2), 'pose ms': +posing.toFixed(2), 'replay record ms': +record.toFixed(2), 'replay nodes': nodes.length, 'replay buffer MB': +((slot.byteLength * 1000) / 1e6).toFixed(1) };
    }, full);
    await page.close();
  }
  // the first build, on a page that has built no rig figure yet: the body is meshed once and then shared
  for (const build of ['smooth', 'classic']) {
    const page = await browser.newPage();
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await page.goto(`http://localhost:${PORT}/?quality=standard&rig=old`); await page.locator('#play').waitFor({ state: 'visible' }); await page.waitForTimeout(800);
    rows[`first build (${build})`] = await page.evaluate(async (build) => {
      const rf = await import('/src/rigfigures.js'), THREE = await import('/node_modules/.vite/deps/three.js').catch(() => null);
      const group = window.__baseball.stage.group, one = (role) => { const t0 = performance.now(); rf.buildRigFigure(group, { role, build }); return +(performance.now() - t0).toFixed(0); };
      void THREE;
      return { 'pitcher ms': one('pitcher'), 'batter ms': one('batter'), 'third figure ms': one('pitcher') };
    }, build);
    await page.close();
  }
  console.log(`CPU slowdown ${CPU}x, 844x390 at 2x pixels, "field" camera`);
  console.table(Object.fromEntries(Object.entries(rows).filter(([, v]) => v['draw calls'] !== undefined)));
  console.table(Object.fromEntries(Object.entries(rows).filter(([, v]) => v['pitcher ms'] !== undefined)));
  await browser.close(); server.kill();
})().catch((e) => { console.error(e); process.exit(1); });
