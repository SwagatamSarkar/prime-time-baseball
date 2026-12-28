# Prime Time Baseball: notes for Claude Code
A game on the shared engine (`@prime-time/engine`, repo prime-time-engine, pinned by tag in `package.json`). Read `HANDOFF.md`, then `README.md`, `CHANGELOG.md` and `docs/Baseball roadmap.md`. One step per session.

## Hard rules
1. Import the engine by package name; never copy engine files in. If the engine needs a change, make it in the engine repo, tag a release, then bump the pin here.
2. Sims are pure (no three.js, no DOM), fixed-step and seeded through the engine's `core/rng.js`: the same seed and inputs give the same match.
3. No third-party assets: everything is drawn or synthesised in code.
4. localStorage keys are prefixed `baseball-`.
5. `base: './'` in `vite.config.js`; the build is published to GitHub Pages from `dist/`.
6. Generic names and no real logos for clubs, venues and players.
7. Never push a `file:` engine dependency (it is only for trying an engine change locally with `npm install ../prime-time-engine`; switch back to a tag before pushing).
8. The cricket repo (`prime-time-cricket`) is never touched from here.

## Commands
```
npm install   npm run dev   npm test   npm run build   npm run check (everything CI runs)
node tools/determinism.mjs   node tools/fingerprints.mjs   node tools/balance.mjs --check
node tools/smoke.cjs   node tools/mobile.cjs      (browser checks: build first; see tools/lib/browser.cjs for Playwright)
```
A visual change must not move the fingerprints. A change to play needs `--update` on the fingerprint and balance baselines, and the reason in the commit.

## Working style
- Run `npm test` and `npm run build` before finishing. Say plainly what could not be verified (audio, real-GPU speed, touch, how motion looks). Add a CHANGELOG entry per change with a "Not verified" line.
