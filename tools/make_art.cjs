// The pictures in the README and the link preview, all made from the game itself and drawn text: docs/banner.jpg (1280x640, the
// same bytes as public/og.jpg), docs/screenshots/*.jpg and the touch icon from public/icon.svg. No outside art or fonts.
// Usage: npm run build && node tools/make_art.cjs   (env: see tools/lib/browser.cjs; GL=metal looks best on a Mac)
const fs = require('fs'), path = require('path');
const { open } = require('./lib/browser.cjs');
const ROOT = path.resolve(__dirname, '..'), SHOTS = path.join(ROOT, 'docs', 'screenshots');
const icon = () => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, 'public/icon.svg')).toString('base64');

const banner = (frame) => `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:1280px;height:640px;overflow:hidden;background:#000;font-family:system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#fff}
  .bg{position:absolute;inset:0;background:url(${frame}) center/cover}
  .scrim{position:absolute;inset:0;background:linear-gradient(0deg,rgba(4,8,20,.94) 0,rgba(4,8,20,.72) 30%,rgba(4,8,20,0) 58%)}
  .box{position:absolute;left:52px;right:52px;bottom:40px;display:flex;align-items:center;gap:30px;text-shadow:0 4px 20px rgba(0,0,0,.7)}
  img{width:148px;height:148px;filter:drop-shadow(0 6px 18px rgba(0,0,0,.6))}
  .t{font-size:82px;line-height:.98;font-weight:900;font-style:italic;letter-spacing:-2px}.t span{color:#ffd04a}
  .tag{font-size:28px;font-weight:600;margin-top:10px;color:#e8eef8}
</style><div class="bg"></div><div class="scrim"></div>
<div class="box"><img src="${icon()}"><div><div class="t">Prime Time <span>Baseball</span></div><div class="tag">Baseball in your browser, presented like a TV broadcast.</div></div></div>`;

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const { base, browser, close } = await open('art');
  const errors = [];
  /** A page with a game on it. `setup` = { home, time, human, camera }. */
  async function game({ home = 'lynxes', time = 'dusk', human = 'home', camera = 'broadcast', viewport = { width: 1280, height: 720 }, phone = false } = {}) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone });
    const page = await ctx.newPage(); page.setDefaultTimeout(90000); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}?quality=${phone ? 'standard' : 'high'}&time=${time}&weather=clear&cuts=off&seed=7`); await page.locator('#play').waitFor({ state: 'visible' });
    await page.evaluate(({ home, human, camera }) => { const b = window.__baseball; b.cfg.camera = camera; b.start({ away: 'coyotes', home, innings: 9, seed: 7, human }); }, { home, human, camera });
    await page.waitForTimeout(600); await page.evaluate(() => window.__baseball.skip()); await page.waitForTimeout(4500);
    return page;
  }
  const save = async (page, name) => { await page.screenshot({ path: `${SHOTS}/${name}.jpg`, type: 'jpeg', quality: 84 }); console.log('wrote', name); };
  /** The city from over the field, with the graphics hidden. */
  async function sweep(page, t) {
    await page.addStyleTag({ content: 'body > *:not(#c) { display: none !important; }' });
    await page.evaluate((t) => { const b = window.__baseball; b.lock('orbit'); b.director.t = t; }, t);
    await page.waitForTimeout(400);
  }

  let p = await game(); await sweep(p, 5.6); await save(p, 'crown-dusk');
  const frame = 'data:image/png;base64,' + (await p.screenshot()).toString('base64');
  await p.context().close();
  p = await game({ time: 'night' }); await sweep(p, 7.4); await save(p, 'crown-night'); await p.context().close();
  p = await game({ human: 'away', camera: 'gameplay', time: 'day' }); await save(p, 'batting'); await p.context().close();
  p = await game({ home: 'gulls', time: 'day' }); await p.evaluate(() => window.__baseball.lock('mound')); await p.waitForTimeout(400); await save(p, 'pitching'); await p.context().close();
  for (const [name, o] of [['phone-pitching', {}], ['phone-batting', { human: 'away', camera: 'gameplay' }]]) {
    p = await game({ ...o, time: 'day', viewport: { width: 390, height: 844 }, phone: true }); await save(p, name); await p.context().close();
  }
  // the menu, with Charlotte at home
  const m = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await m.goto(`${base}?quality=high&time=dusk&weather=clear&home=lynxes`); await m.locator('#play').waitFor({ state: 'visible' }); await m.waitForTimeout(5000); await save(m, 'menu'); await m.close();

  const b = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  await b.setContent(banner(frame)); await b.waitForTimeout(300);
  let jpg;
  for (const q of [90, 84, 78, 72, 66]) { jpg = await b.screenshot({ type: 'jpeg', quality: q }); if (jpg.length < 300 * 1024) break; }
  for (const out of ['docs/banner.jpg', 'public/og.jpg']) fs.writeFileSync(path.join(ROOT, out), jpg);
  await b.setViewportSize({ width: 180, height: 180 });
  await b.setContent(`<body style="margin:0;background:#0a1020"><img width="180" height="180" src="${icon()}">`); await b.waitForTimeout(200);
  await b.screenshot({ path: path.join(ROOT, 'public/apple-touch-icon.png') });
  console.log(`banner ${(jpg.length / 1024).toFixed(0)} KB | errors: ${errors.join('; ') || 'none'}`);
  await close();
})().catch((e) => { console.error(e); process.exit(1); });
