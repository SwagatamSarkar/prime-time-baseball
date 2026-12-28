# Prime Time Baseball

A TV-broadcast-style baseball game on the Prime Time engine. Everything (stadiums, players, sound) is generated in code.

```
npm run dev
npm test
npm run build
```

URL options: `?quality=low|med|high`, `?park=<id>&time=day|dusk|night&weather=clear|overcast|rain|fog`, `?autostart=play|watch`, `?cuts=off`, `?fps=1` (frame-rate readout).

Checks: `npm run check` runs what CI runs (the browser parts need Playwright: see `tools/lib/browser.cjs`).

## Layout
- `src/field.js` geometry and the 14 parks; `teams.js` 14 clubs; `look.js` light and weather
- `src/physics.js pitch.js bat.js play.js game.js` the pure, seeded, fixed-step sim; `src/rules/` the rules engine, the only code that decides outs, runs and the count
- `src/view.js players.js stage.js` ballpark, figures and per-frame staging
- `src/broadcast.js director.js main.js index.html` TV graphics, cameras, orchestrator, menu
- `src/audio.js shareplay.js states.js` sound, daily game and links, screens
- `test/figuresize.test.js` prints how tall a player appears (px at 1080p, 16:9 and portrait) for each camera shot against cricket's Broadcast figure (110 to 130 px). Report only until the cap is set; needs engine 0.9.0.

## Scope
Not included: steals, bunts, pitching changes, pinch hitters, Home Run Derby, player-controlled fielding or running.

## Repo
This game lives in its own repo and uses the shared engine, pinned to a tagged release in `package.json` (`@prime-time/engine`, repo [prime-time-engine](https://github.com/SwagatamSarkar/prime-time-engine)). Live site: https://swagatamsarkar.github.io/prime-time-baseball/. See `DEPLOY.md`, `docs/Baseball roadmap.md` for the work plan, and `HANDOFF.md` to pick the work up. History before 0.8.0 is in the monorepo changelog copied below.
