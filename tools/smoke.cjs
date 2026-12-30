// Smoke run: the menu opens, a game starts, a pitch is thrown, a swing is taken, a replay opens and closes, pause and resume work,
// and no page error or console error shows up on the way. Exit code 1 on any problem.
// Usage: npm run build && node tools/smoke.cjs   (env: see tools/lib/browser.cjs)
const { open, outDir, logPage, SLOW } = require('./lib/browser.cjs');
const fs = require('fs');
const OUT = outDir('smoke'), problems = [];

(async () => {
  const { base, browser, close } = await open('smoke');
  fs.rmSync(`${OUT}/browser.log`, { force: true });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.setDefaultTimeout(SLOW);
  logPage(page, 'smoke');
  const bad = (m) => { problems.push(m); console.log('  PROBLEM', m); };
  page.on('pageerror', (e) => bad('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') bad('console error: ' + m.text()); });
  const step = async (name, fn) => {
    console.log('•', name);
    try { await fn(); } catch (e) { bad(`${name}: ${e.message.split('\n')[0]}`); }
    await page.screenshot({ path: `${OUT}/${name.replace(/ /g, '-')}.png` }).catch(() => {});
  };
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: SLOW, polling: 100 });
  const start = (o) => page.evaluate((opts) => window.__baseball.start(opts), { away: 'coyotes', home: 'gulls', innings: 3, seed: 7, ...o });

  await step('menu', async () => {
    await page.goto(base + '?quality=low&time=day&weather=clear&cuts=off');
    await page.click('#enter');
    await page.locator('#play').waitFor({ state: 'visible' });
  });
  await step('start a game', async () => {
    await page.click('#play');
    await until(() => window.__baseball.state === 'game' && window.__baseball.m);
  });
  await step('pitch', async () => {
    await start({ human: 'home' });   // the home side pitches first
    await until(() => window.__baseball.m.phase === 'ready' && getComputedStyle(document.getElementById('act')).display !== 'none');
    await page.keyboard.press(' ');
    await until(() => window.__baseball.m.phase !== 'ready');
    await page.keyboard.press(' ');
    await until(() => window.__baseball.m.pitchCount > 0);
  });
  await step('swing', async () => {
    await start({ human: 'away' });   // the away side bats first
    // step the sim to the middle of a pitch and swing there, in one go, so a slow frame rate cannot miss the moment
    const swung = await page.evaluate(() => {
      const api = window.__baseball;
      for (let i = 0; i < 2400 && !(api.m.phase === 'flight' && api.m.tFlight > 0.2); i++) api.step(1);
      dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }));
      return !!api.m.swung;
    });
    if (!swung) throw new Error('Space did not swing');
  });
  await step('replay', async () => {
    await start({ human: 'none', seed: 10 });   // a short first play: without a GPU a long one takes minutes to watch twice
    // R does nothing until a ball has been put in play and that recording has ended
    await until(() => window.__baseball.state === 'replay' || (window.__baseball.replay(), false));
    await page.keyboard.press('r');
    await until(() => window.__baseball.state === 'game');
    // and one left to finish on its own, after which the game must still be drawing
    await page.keyboard.press('r');
    await until(() => window.__baseball.state === 'game');
    const before = await page.evaluate(() => window.__baseball.m.pitchCount);
    await until((n) => window.__baseball.m.pitchCount > n, before);
  });
  await step('pause', async () => {
    await page.keyboard.press('p');
    await page.locator('#pause').waitFor({ state: 'visible' });
    await page.click('#resume');
    await page.locator('#pause').waitFor({ state: 'hidden' });
  });

  // two thumbs: one drags the ring while the other presses the big button
  await step('touch', async () => {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const phone = await context.newPage(); phone.setDefaultTimeout(SLOW);
    phone.on('pageerror', (e) => bad('page error: ' + e.message));
    await phone.goto(base + '?quality=low&time=day&weather=clear&cuts=off'); await phone.click('#enter'); await phone.locator('#play').waitFor({ state: 'visible' });
    await phone.evaluate(() => window.__baseball.start({ away: 'coyotes', home: 'gulls', innings: 3, seed: 7, human: 'home' }));
    await phone.locator('#act').waitFor({ state: 'visible', timeout: SLOW });
    const cdp = await context.newCDPSession(phone), touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id]) => ({ x, y, id })) });
    const aimed = () => phone.evaluate(() => window.__baseball.m.sel.aim.slice());
    const next = () => phone.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await next(); const before = await aimed();
    await touch('touchStart', [[300, 200, 1]]); await touch('touchMove', [[340, 170, 1]]); await next();
    const after = await aimed();
    if (!(after[0] !== before[0] && after[1] > before[1])) throw new Error(`a drag did not move the aim: ${before} -> ${after}`);
    const box = await phone.locator('#act').boundingBox(), second = [box.x + box.width / 2, box.y + box.height / 2, 2];
    await touch('touchStart', [[340, 170, 1], second]); await touch('touchEnd', [[340, 170, 1]]);
    await phone.waitForFunction(() => window.__baseball.m.phase !== 'ready', null, { timeout: SLOW, polling: 100 });
    await context.close();
  });

  await step('menu screens', async () => {
    await page.goto(base + '?quality=low&time=day&weather=clear&cuts=off'); await page.click('#enter');
    await page.click('#setupBtn'); await page.click('#venue'); await page.fill('#parkSearch', 'boston');
    await page.click('[data-park="harborwall"]');
    await page.keyboard.press('x');   // skips the map, if it is still flying
    await page.locator('#venue').waitFor({ state: 'visible' });
    if (!(await page.textContent('#venue')).includes('Harbor Wall Park')) throw new Error('the picked park is not shown');
    await page.click('[data-screen="setup"] .back'); await page.click('#worldcupBtn'); await page.click('[data-cup="start"]');
    await page.locator('[data-cup="play"]').waitFor({ state: 'visible' });
  });
  await step('cup game', async () => {
    await page.click('[data-cup="play"]');
    await until(() => window.__baseball.state === 'game' && window.__baseball.m);
    // play the game out for the person: every pitch is thrown and taken by the sim
    await page.evaluate(() => { const a = window.__baseball, m = a.m; m.opts.human = 'none'; for (let i = 0; i < 400000 && !m.done; i++) a.step(1); });
    await page.locator('#cupNext').waitFor({ state: 'visible' });
    await page.click('#cupNext');
    const played = await page.evaluate(() => JSON.parse(localStorage.getItem('baseball-cup-worldcup')).fixtures.filter((f) => f.result).length);
    if (played < 8) throw new Error('the pool round was not recorded: ' + played);
    await page.evaluate(() => localStorage.clear());
  });

  await step('batting practice', async () => {
    await page.goto(base + '?quality=low&time=day&weather=clear&cuts=off'); await page.click('#enter'); await page.click('#netsBtn');
    await until(() => window.__baseball.state === 'game' && document.body.classList.contains('drill'));
    await page.selectOption('#d_type', 'mix');
    await page.evaluate(() => { const a = window.__baseball; for (let i = 0; i < 6000; i++) a.step(1); });
    await page.click('#bPause'); await page.click('#pauseCharts'); await page.locator('#charts svg.pmap').waitFor({ state: 'visible' });
    await page.click('#chartsBack'); await page.click('#quit');
  });
  await step('lesson and challenge', async () => {
    await page.click('#lessonBtn');
    await page.locator('#lesson').waitFor({ state: 'visible' });
    await page.click('#lessonSkip');
    await page.click('#challengesBtn'); await page.click('[data-challenge="walkoff"]');
    await until(() => window.__baseball.state === 'game' && window.__baseball.m.g.outs === 1);
    await page.evaluate(() => { const a = window.__baseball, m = a.m; m.opts.human = 'none'; for (let i = 0; i < 400000 && !m.done; i++) a.step(1); });
    await page.locator('#retry').waitFor({ state: 'visible' });
    await page.click('#chal'); await page.click('[data-screen="challenges"] .back'); await page.click('#recordBtn');
    await page.locator('#recordBody .stats').waitFor({ state: 'visible' });
    await page.evaluate(() => localStorage.clear());
  });

  await step('frame rate readout', async () => {
    await page.goto(base + '?quality=low&fps=1');
    await until(() => /\d+ fps/.test((document.getElementById('fps') || {}).textContent || ''));
  });

  await close();
  console.log(problems.length ? `SMOKE FAILED: ${problems.length} problems. Screenshots in ${OUT}` : 'Smoke run passed.');
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
