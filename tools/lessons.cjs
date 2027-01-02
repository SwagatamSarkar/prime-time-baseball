// Plays every "Learn to play" step, first to last, by doing what the card says: real taps and drags on a 393x750 phone,
// real clicks and mouse on a 1366x768 laptop. Fails if a step cannot be passed, if the card covers the HUD or the strike
// zone, or if the control a step rings is off screen or under something else. The game is held and stepped by hand, so a
// slow machine plays it the same. Build first (`npm run build`). ONLY=phone|laptop, OUT=dir; see tools/lib/browser.cjs.
const { open, outDir, SLOW } = require('./lib/browser.cjs');
const path = require('path');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const VIEWS = [
  { name: 'phone', opts: { viewport: { width: 393, height: 750 }, isMobile: true, hasTouch: true, userAgent: UA } },
  { name: 'laptop', opts: { viewport: { width: 1366, height: 768 } } },
].filter((v) => !process.env.ONLY || v.name === process.env.ONLY);
const HUD = ['#act', '#steal', '#bunt', '#pinch', '#pen', '#picker button', '#pinfo', '#radar', '#tracker', '#tools button', '#why', '#cap', '#coach', '#meter', '#lower'];
const problems = [];

async function run(browser, base, view) {
  const phone = view.name === 'phone';
  const ctx = await browser.newContext(view.opts), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), seen = new Set();
  page.setDefaultTimeout(SLOW);
  const note = (what) => { if (seen.has(what)) return; seen.add(what); problems.push(`${view.name}: ${what}`); console.log('PROBLEM', view.name, what); };
  page.on('pageerror', (e) => note('page error: ' + e.message));
  const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const press = async (sel) => { await page.locator(sel).first()[phone ? 'tap' : 'click'](); await frames(); };
  const info = () => page.evaluate(() => { const m = window.__baseball.m, s = m?.lesson; return { state: window.__baseball.state, id: s?.id, n: s?.n, count: s?.count, phase: m?.phase, said: m?.said || '', passed: !!m?.passed }; });
  // step the held game until `cond` (a function of the match, run in the page) holds
  const until = async (cond, arg, limit = 6000) => {
    const ok = await page.evaluate(({ cond, arg, limit }) => {
      const api = window.__baseball, test = new Function('m', 'arg', `return (${cond})(m, arg)`);
      for (let i = 0; i < limit; i++) { if (test(api.m, arg)) return true; api.step(1); }
      return false;
    }, { cond: cond.toString(), arg, limit });
    await frames();
    return ok;
  };

  const layout = async (id) => {
    const out = await page.evaluate(({ id, HUD }) => {
      const box = (e) => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) o *= +getComputedStyle(n).opacity; return cs.display === 'none' || cs.visibility === 'hidden' || o < 0.05 || r.width < 2 || r.height < 2 ? null : r; };
      const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const card = document.getElementById('lesson'), cr = box(card), out = [], api = window.__baseball;
      if (document.body.classList.contains('paneled') || api.state !== 'game') return out;
      if (!cr) return [`${id}: the lesson card is not showing`];
      if (cr.left < -1 || cr.top < -1 || cr.right > innerWidth + 1 || cr.bottom > innerHeight + 1) out.push(`${id}: the card runs off the screen`);
      for (const s of HUD) for (const e of document.querySelectorAll(s)) { const r = box(e); if (r && hit(cr, r)) out.push(`${id}: the card covers ${s}`); }
      // the strike zone, as it is on screen
      const [x0, y0] = api.at(-0.253, 1.14, -0.22), [x1, y1] = api.at(0.253, 0.46, -0.22);
      if (hit(cr, { left: Math.min(x0, x1), right: Math.max(x0, x1), top: y0, bottom: y1 })) out.push(`${id}: the card covers the strike zone`);
      for (const e of document.querySelectorAll('button.teach, #picker .teach')) {
        const r = box(e); if (!r) continue;
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (top !== e && !e.contains(top)) out.push(`${id}: the ringed control ${e.id || e.textContent} is under ${top?.id || top?.tagName}`);
      }
      return out;
    }, { id, HUD });
    out.forEach(note);
  };

  // put the gold ring on a spot at the plate: drag with a thumb, or point with the mouse
  const aimAt = async ([x, y]) => {
    if (!phone) { const [sx, sy] = await page.evaluate(([x, y]) => window.__baseball.at(x, y, -0.35), [x, y]); await page.mouse.move(sx, sy); await frames(); return; }
    for (let i = 0; i < 3; i++) {
      const a = await page.evaluate(() => window.__baseball.aim), dx = (x - a.x) / 0.0042, dy = -(y - a.y) / 0.0042;
      if (Math.hypot(dx, dy) < 4) break;
      const from = [196, 300], to = [from[0] + dx, from[1] + dy];
      for (const [type, p] of [['touchStart', from], ['touchMove', to], ['touchEnd', null]]) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
      await frames();
    }
  };
  // a swing or a pitch is pressed on the button; with a mouse the click also aims, so use the keyboard's Space there
  const go = async () => { if (phone) await press('#act'); else { await page.keyboard.press('Space'); await frames(); } };
  const ready = () => until((m) => m.phase === 'ready' && m.timer >= 0);

  // one try at the step on screen
  async function attempt(id, st) {
    const inFlight = () => until((m) => m.phase === 'flight');
    const arrive = (m, lead) => m.phase !== 'flight' || m.pitch.tAtZ(-0.35) - m.tFlight <= lead;
    const spot = () => page.evaluate(() => { const p = window.__baseball.m.pitch.at(window.__baseball.m.pitch.tAtZ(-0.35)); return [p[0], p[1]]; });
    if (id === 'swing' || id === 'aim') {
      await inFlight();
      if (id === 'aim') await aimAt(await spot());
      await until(arrive, st.lead); await layout(id); await go();
      return;
    }
    if (id === 'take') { await inFlight(); return; }
    if (id === 'bunt') { await ready(); await press('#bunt'); await inFlight(); await aimAt(await spot()); return; }
    if (id === 'steal') { await ready(); await layout(id); await press('#steal'); return; }
    if (id === 'pinch') { await ready(); await layout(id); await press('#pinch'); await press('#benchList button:not([disabled])'); return; }
    if (id === 'relief') { await ready(); await layout(id); await press(phone && await page.locator('#picker [data-i="pen"]').count() ? '#picker [data-i="pen"]' : '#pen'); await press('#benchList button:not([disabled])'); return; }
    if (id === 'walk') { await ready(); await layout(id); await press('#picker [data-i="walk"]'); return; }
    if (id === 'pickoff') { await ready(); await layout(id); await press('#picker [data-i="pick"]'); return; }
    if (id === 'pitch' || id === 'types') {
      await ready();
      if (id === 'types') await press(`#picker [data-i="${1 + (st.count % 2)}"]`);
      if (!phone) await aimAt([0, 0.8]);
      await go(); await until((m) => m.phase !== 'meter' || m.meterT >= 1.05 * 0.8); await layout(id); await go();
      return;
    }
    throw new Error('no way to play step ' + id);
  }

  await page.goto(base + '?quality=low&time=day&weather=clear&cuts=off');
  await page.click('#enter');
  await page.locator('#lessonBtn').waitFor({ state: 'visible' });
  await page.evaluate(() => { localStorage.removeItem('baseball-lessons'); window.__baseball.hold(true); });
  await press('#lessonBtn');
  await page.locator('#lesson').waitFor({ state: 'visible' });
  const ids = ['swing', 'take', 'aim', 'bunt', 'steal', 'pinch', 'pitch', 'types', 'walk', 'pickoff', 'relief'];
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i], s0 = await info();
    if (s0.id !== id) { note(`expected step ${id}, on ${s0.id}`); break; }
    await layout(id);
    if (process.env.OUT) await page.screenshot({ path: path.join(outDir('lessons'), `${view.name}-${id}.png`) });
    const st = { lead: 0.14, count: 0 };
    let passed = false;
    for (let tries = 0; tries < 14 && !passed; tries++) {
      await attempt(id, st);
      // let the play finish: on to the next pitch, or the next step
      await until((m, n) => m.phase === 'over' || m.lesson?.n !== n || m.passed, i + 1, 200);
      await layout(id);
      await until((m, n) => m.phase === 'over' || m.lesson?.n !== n || (!m.passed && m.phase === 'ready'), i + 1, 3000);
      const s = await info();
      passed = s.state !== 'game' || s.id !== id;
      st.count = s.count || 0;
      if (!passed && /early/i.test(s.said)) st.lead -= 0.025; else if (!passed && /late/i.test(s.said)) st.lead += 0.025;
      if (process.env.VERBOSE) console.log(' ', id, st.lead.toFixed(3), s.said);
    }
    console.log(view.name, id, passed ? 'passed' : 'FAILED');
    if (!passed) { note(`${id}: could not be passed`); await page.locator('#lessonNext').click(); await frames(); }
  }
  if (!(await page.locator('#over').isVisible())) note('the last step did not end the lessons');
  await ctx.close();
}

(async () => {
  const { base, browser, close } = await open('lessons');
  try { for (const v of VIEWS) await run(browser, base, v); } finally { await close(); }
  console.log(problems.length ? `\n${problems.length} problem(s)` : '\nevery lesson step passes and stays clear');
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
