// How smooth the rig pitcher and batter move, in numbers (ported from Prime Time Tennis): matches are played headless with the real stage
// at 60 frames a second and the joints are read back. Reports sudden jumps, how far a planted foot slides, and whether the bat stays in the
// hands. View only: it never changes the sim. Usage: node tools/motion.mjs [seconds a match]
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(256) }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { Stage } = await import('../src/stage.js'), { Match } = await import('../src/game.js'), { snapshot } = await import('../src/play.js'), { handsOffBat } = await import('../src/rigfigures.js');
const { seedRandom } = await import('@prime-time/engine/core/rng.js');

export function measure({ secs = 120, seeds = [7, 11], build = 'smooth' } = {}) {
  const FPS = 60, out = { frames: { pitcher: 0, batter: 0 }, hand: [], foot: [], hips: [], slide: [], off: [] };
  // the other eight fielders and the runners, counted apart from the pitcher and batter
  const field = { frames: 0, hand: [], foot: [], hips: [], slide: [], tip: [] };
  for (const seed of seeds) {
    seedRandom(seed);
    const m = new Match({ away: 'coyotes', home: 'gulls', innings: 9, human: 'none' }), scene = new THREE.Scene(), stage = new Stage(scene, { rig: build });
    const prev = {};
    const onEvents = () => { for (const e of m.drain()) stage.onEvent(e, m); };
    stage.dressAll(m); onEvents();
    for (let i = 0; i < secs * FPS && !m.done; i++) {
      for (let k = 0; k < 120 / FPS; k++) { m.step(); onEvents(); }
      stage.update(m, m.play && stage.activePlay ? snapshot(m.play) : null, 1 / FPS); scene.updateMatrixWorld(true);
      const others = [...Object.values(stage.fielders).filter((f) => f.pos !== 'P'), ...stage.runnerPool].map((f, i) => [`f${i}`, f]);
      for (const [name, f] of [['pitcher', stage.fielders.P], ['batter', stage.batter], ...others]) {
        const into = name === 'pitcher' || name === 'batter' ? out : field;
        if (!f.root.visible) { delete prev[name]; continue; }
        const j = f.rig.joints, now = { hand: j.armR.c.clone(), hand2: j.armL.c.clone(), foot: j.legR.c.clone(), foot2: j.legL.c.clone(), hips: new THREE.Vector3().setFromMatrixPosition(f.rig.hips.matrixWorld), at: f.root.position.clone(), flip: f.mirrored };
        now.tip = f.root.rotation.x;
        if (f.bat?.visible && into === out) out.off.push(Math.max(...handsOffBat(f)));
        const o = prev[name]; prev[name] = now;
        if (!o || o.flip !== now.flip || Math.hypot(now.at.x - o.at.x, now.at.z - o.at.z) > 0.3) continue;      // the figure was placed somewhere else
        now.v = {}; for (const k of ['hand', 'hand2', 'foot', 'foot2', 'hips']) now.v[k] = now[k].clone().sub(o[k]).multiplyScalar(FPS);
        if (o.v) { if (into === out) out.frames[name]++; else { field.frames++; field.tip.push(Math.abs(now.tip - o.tip) * FPS); } for (const k of ['hand', 'hand2']) into.hand.push(now.v[k].distanceTo(o.v[k])); for (const k of ['foot', 'foot2']) into.foot.push(now.v[k].distanceTo(o.v[k])); into.hips.push(now.v.hips.distanceTo(o.v.hips)); }
        const down = now.at.y + 0.08;
        for (const k of ['foot', 'foot2']) if (now[k].y < down && o[k].y < down) into.slide.push(Math.hypot(now[k].x - o[k].x, now[k].z - o[k].z) * FPS);
      }
    }
  }
  const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0; };
  const minutes = (out.frames.pitcher + out.frames.batter) / 2 / FPS / 60, over = (a, t) => a.filter((x) => x > t).length / minutes;
  const each = field.frames / FPS / 60, per = (a, t) => a.filter((x) => x > t).length / Math.max(1e-9, each);   // a minute of one figure
  return {
    'fielders and runners: hand jumps a minute': per(field.hand, 9), 'fielders and runners: foot jumps a minute': per(field.foot, 7), 'fielders and runners: hip jolts a minute': per(field.hips, 1.5),
    'fielders and runners: body tip snaps a minute (over 12 rad/s)': per(field.tip, 12), 'fielders and runners: sliding over 0.5 m/s (% of frames)': 100 * field.slide.filter((x) => x > 0.5).length / Math.max(1, field.slide.length),
    'hand jumps a minute (over 9 m/s in a frame)': over(out.hand, 9), 'foot jumps a minute (over 7 m/s)': over(out.foot, 7), 'hip jolts a minute (over 1.5 m/s)': over(out.hips, 1.5),
    'planted foot slide, 95% (m/s)': pct(out.slide, 0.95), 'planted foot sliding over 0.5 m/s (% of frames)': 100 * out.slide.filter((x) => x > 0.5).length / Math.max(1, out.slide.length),
    'hands off the bat, 99% (m)': pct(out.off, 0.99), 'hands off the bat, worst (m)': pct(out.off, 1), 'minutes measured': minutes,
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const R = measure({ secs: Number(process.argv.find((a) => /^\d+$/.test(a))) || 300 });
  for (const [k, v] of Object.entries(R)) console.log(k.padEnd(64), v.toFixed(2));
}
