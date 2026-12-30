// Phone layout check, on emulated touch screens in portrait and landscape: every control is on screen (or can be scrolled to in a
// menu), no two overlap, none is covered by a graphic, and each is at least 44 px. Faults the layout has today are listed in
// tools/mobile.known.json and do not fail the run; anything new does. A fixed fault is reported so it can be taken off the list.
// Usage: npm run build && node tools/mobile.cjs [--update]   (--update rewrites the known list)
const { open, outDir, logPage, SLOW } = require('./lib/browser.cjs');
const fs = require('fs'), path = require('path');
const KNOWN = path.join(__dirname, 'mobile.known.json');
const OUT = outDir('mobile');
const SIZES = [[390, 844], [375, 667], [360, 740], [844, 390], [667, 375], [740, 360]];

// Runs in the page: the faults of what is on screen now.
function measure() {
  const visible = (el) => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false; } const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const panel = ['charts', 'menu', 'pause', 'over'].map((id) => document.getElementById(id)).find(visible);
  // Buttons that sit in one row are named as a group: a wider font (CI is Linux) moves which of them touches what.
  const name = (el) => (el.closest('#tools') ? 'tools' : el.dataset.i !== undefined ? 'pitch' : el.id ? '#' + el.id : el.textContent.trim().slice(0, 20));
  const controls = [...(panel || document).querySelectorAll('button, select')].filter(visible).map((el) => ({ n: name(el), r: el.getBoundingClientRect() }));
  const covers = panel ? [] : ['bug', 'tracker', 'pinfo', 'radar', 'rtag', 'coach', 'why', 'lower', 'cap', 'meter'].map((id) => document.getElementById(id)).filter(visible).map((el) => ({ n: '#' + el.id, r: el.getBoundingClientRect() }));
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const faults = [];
  for (const c of controls) {
    const { r } = c;
    if (r.left < -1 || r.right > innerWidth + 1 || (!panel && (r.top < -1 || r.bottom > innerHeight + 1))) faults.push(`off screen ${c.n}`);
    if (r.width < 43.5 || r.height < 43.5) faults.push(`under 44px ${c.n}`);
    for (const g of covers) if (hit(r, g.r)) faults.push(`${c.n} under ${g.n}`);
  }
  controls.forEach((a, i) => controls.slice(i + 1).forEach((b) => { if (hit(a.r, b.r)) faults.push(`overlap ${a.n} ${b.n}`); }));
  if (!controls.length) faults.push('no controls');
  return [...new Set(faults)];
}

(async () => {
  const { base, browser, close } = await open('mobile');
  fs.rmSync(`${OUT}/browser.log`, { force: true });
  const found = new Set(), errors = [];
  for (const [w, h] of SIZES) {
    const size = `${w}x${h}`;
    const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await context.newPage();
    page.setDefaultTimeout(SLOW);
    logPage(page, 'mobile', size);
    page.on('pageerror', (e) => errors.push(`${size}: page error: ${e.message}`));
    const until = (fn) => page.waitForFunction(fn, null, { timeout: SLOW, polling: 100 });
    const check = async (screen) => {
      await page.screenshot({ path: `${OUT}/${size}-${screen}.png` });
      for (const f of await page.evaluate(measure)) found.add(`${size} ${screen}: ${f}`);
      console.log('•', size, screen);
    };
    const start = (human, seed = 7) => page.evaluate((o) => window.__baseball.start(o), { away: 'coyotes', home: 'gulls', innings: 3, seed, human });
    // the caption and the player card come and go; show both, so they are judged every time
    const cards = () => page.evaluate(() => {
      const cap = document.getElementById('cap'), lower = document.getElementById('lower');
      cap.textContent = 'Right down the middle.  1-2'; cap.classList.add('show');
      lower.innerHTML = '<div class="pc-team"><small>PHX</small><b>2</b></div><div class="pc-name"><b>Tomas Bellamy</b><span>RF · bats right · 3rd in the order</span></div><div class="pc-stats"><div><b>.271</b><span>AVG</span></div><div><b>30</b><span>HR</span></div></div>'; lower.classList.add('show');
    });
    await page.goto(base + '?quality=low&time=day&weather=clear&cuts=off');
    await page.addStyleTag({ content: '*{transition:none!important;animation:none!important}' });
    await page.click('#enter');
    await page.locator('#play').waitFor({ state: 'visible' });
    await check('menu');
    await page.click('#setupBtn'); await check('setup');
    await page.click('#venue'); await check('picker');
    await page.click('[data-screen="picker"] .back'); await page.click('[data-screen="setup"] .back');
    await page.click('#challengesBtn'); await check('challenges'); await page.click('[data-screen="challenges"] .back');
    await page.click('#recordBtn'); await check('record'); await page.click('[data-screen="record"] .back');
    await page.click('#netsBtn'); await page.waitForTimeout(600); await check('practice');
    await page.click('#bPause'); await page.click('#quit');
    await page.click('#lessonBtn'); await page.waitForTimeout(600); await check('lesson'); await page.click('#lessonSkip');
    await page.click('#worldcupBtn'); await check('cupnew');
    await page.click('[data-cup="start"]'); await check('cup');
    await page.evaluate(() => localStorage.clear());
    for (const [screen, human] of [['pitching', 'home'], ['batting', 'away']]) {
      await start(human);
      await until(() => window.__baseball.state === 'game' && getComputedStyle(document.getElementById('act')).display !== 'none');
      await cards();
      await check(screen);
    }
    // a replay: the REPLAY tag must not sit on a button
    await start('none', 10);   // a short first play
    await page.waitForFunction(() => window.__baseball.state === 'replay' || (window.__baseball.replay(), false), null, { timeout: SLOW, polling: 100 });
    await cards();
    await check('replay');
    await page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: 'r' })));
    await until(() => window.__baseball.state === 'game');
    await page.evaluate(() => document.getElementById('bPause').click());
    await page.locator('#pause').waitFor({ state: 'visible' });
    await check('paused');
    await context.close();
  }
  await close();

  const faults = [...found].sort();
  if (process.argv.includes('--update')) { fs.writeFileSync(KNOWN, JSON.stringify(faults, null, 1) + '\n'); console.log(`Wrote ${faults.length} known faults.`); process.exit(errors.length ? 1 : 0); }
  const known = new Set(JSON.parse(fs.readFileSync(KNOWN, 'utf8')));
  const fresh = faults.filter((f) => !known.has(f)), fixed = [...known].filter((f) => !found.has(f));
  for (const f of [...errors, ...fresh]) console.log('  NEW', f);
  for (const f of fixed) console.log('  no longer happens (take it off tools/mobile.known.json):', f);
  const bad = fresh.length + errors.length;
  console.log(bad ? `PHONE LAYOUT FAILED: ${bad} new faults. Screenshots in ${OUT}` : `Phone layout: no new faults (${faults.length} known).`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
