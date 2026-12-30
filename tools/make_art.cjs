// The pictures in the README and the link preview, all made from the game itself and drawn text: docs/banner.jpg (2560x1280),
// public/og.jpg (the same at 1280x640), docs/screenshots/*.jpg and the touch icon from public/icon.svg. No outside art or fonts.
// Desktop frames are taken at 2x.
// Usage: npm run build && node tools/make_art.cjs   (env: see tools/lib/browser.cjs; GL=metal looks best on a Mac)
const fs = require('fs'), path = require('path');
const { open } = require('./lib/browser.cjs');
const ROOT = path.resolve(__dirname, '..'), SHOTS = path.join(ROOT, 'docs', 'screenshots');
const icon = () => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, 'public/icon.svg')).toString('base64');

const banner = (frame) => `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:1280px;height:640px;overflow:hidden;background:#000;font-family:system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#fff}
  .bg{position:absolute;inset:0;background:url(${frame}) center top/cover}
  .scrim{position:absolute;inset:0;background:linear-gradient(0deg,rgba(4,8,20,.95) 0,rgba(4,8,20,.8) 22%,rgba(4,8,20,0) 40%)}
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
  /** A page with a game on it. `setup` = { time, human, camera }. */
  async function game({ time = 'dusk', human = 'home', camera = 'broadcast', home = 'lynxes' } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage(); page.setDefaultTimeout(90000); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}?quality=high&time=${time}&weather=clear&cuts=off&seed=7`); await page.locator('#enter').waitFor({ state: 'visible' });
    await page.evaluate(({ human, camera, home }) => { const b = window.__baseball; b.cfg.camera = camera; b.start({ away: 'coyotes', home, innings: 9, seed: 7, human }); }, { human, camera, home });
    await page.waitForTimeout(600); await page.evaluate(() => window.__baseball.skip()); await page.waitForTimeout(6000);
    return page;
  }
  const save = async (page, name) => { await page.screenshot({ path: `${SHOTS}/${name}.jpg`, type: 'jpeg', quality: 84 }); console.log('wrote', name); };
  /** The city from over the field, with the graphics hidden. */
  async function sweep(page, t) {
    await page.addStyleTag({ content: 'body > *:not(#c) { display: none !important; }' });
    await page.evaluate((t) => { const b = window.__baseball; b.lock('orbit'); b.director.t = t; }, t);
    await page.waitForTimeout(400);
  }

  let p = await game({ time: 'night' }); await sweep(p, 7.4);
  // behind the banner: the city from over the field, without the scoreboard, which the title would half cover
  await p.evaluate(() => window.__baseball.scene.traverse((o) => { if (o.geometry?.parameters?.width === 32 && o.geometry.parameters.height === 15) o.parent.visible = false; }));
  await p.waitForTimeout(400);
  const frame = 'data:image/png;base64,' + (await p.screenshot()).toString('base64');
  await p.context().close();
  p = await game({ human: 'away', time: 'dusk', home: 'gulls' }); await save(p, 'batting'); await p.context().close();

  p = await game({ time: 'day' }); await sweep(p, 5.6); await save(p, 'crown-day'); await p.context().close();
  p = await game({ time: 'day' }); await save(p, 'pitching'); await p.context().close();
  // a few of the other parks, each at an hour that suits its landmark
  for (const [name, home, time] of [['bayfront', 'gulls', 'dusk'], ['northside', 'lynx', 'day'], ['midtown', 'sentinels', 'night'],
    ['gateway', 'foxes', 'night'], ['soundside', 'evergreens', 'dusk'], ['sonoran', 'coyotes', 'day']]) {
    p = await game({ time, home }); await sweep(p, 5.6); await save(p, `park-${name}`); await p.context().close();
  }
  // the menu, with Charlotte at home
  const m = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  m.on('pageerror', (e) => errors.push(e.message));
  await m.goto(`${base}?quality=high&time=dusk&weather=clear&home=lynxes`); await m.locator('#enter').click(); await m.locator('#play').waitFor({ state: 'visible' });
  if (await m.locator('#learnNo').isVisible()) await m.locator('#learnNo').click();   // the picture is of the home screen a returning player sees
  await m.waitForTimeout(5000); await save(m, 'menu'); await m.close();

  // the README banner at 2x, so a Retina screen does not stretch it; the link preview at 1280x640, under 300 KB
  for (const [out, scale] of [['docs/banner.jpg', 2], ['public/og.jpg', 1]]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: scale });
    await page.setContent(banner(frame)); await page.waitForTimeout(300);
    let jpg;
    for (const q of [90, 84, 78, 72, 66]) { jpg = await page.screenshot({ type: 'jpeg', quality: q }); if (jpg.length < 300 * 1024 * scale * scale) break; }
    fs.writeFileSync(path.join(ROOT, out), jpg); console.log(out, `${(jpg.length / 1024).toFixed(0)} KB`);
    await page.close();
  }
  const b = await browser.newPage();
  await b.setViewportSize({ width: 180, height: 180 });
  await b.setContent(`<body style="margin:0;background:#0a1020"><img width="180" height="180" src="${icon()}">`); await b.waitForTimeout(200);
  await b.screenshot({ path: path.join(ROOT, 'public/apple-touch-icon.png') });
  console.log(`errors: ${errors.join('; ') || 'none'}`);
  await close();
})().catch((e) => { console.error(e); process.exit(1); });
