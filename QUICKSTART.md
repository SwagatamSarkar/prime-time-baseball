# Prime Time Baseball: quick start

## Run it
```
npm ci
npm run dev       # play while editing
npm test          # unit tests
npm run build     # the published site, in dist/
npm run check     # everything CI runs
```
The browser checks need Playwright: set `PLAYWRIGHT` to its folder, or see `tools/lib/browser.cjs`.

## URL options
`?quality=low|standard|high` (also the Graphics setting: a computer starts on High, a phone on Low), `?park=<id>&time=day|dusk|night&weather=clear|overcast|rain|fog`, `?home=<club>&away=<club>`, `?innings=1|3|9`, `?camera=broadcast|tv|gameplay`, `?autostart=play|watch`, `?cuts=off`, `?fps=1` (frame-rate readout), `?rig=old|parts` (earlier figures, for comparison).

`?intro=on` forces the Prime Time Games intro (it is skipped for automated browsers) and `?intro=off` skips it.

## Tools
- `node tools/determinism.mjs`, `tools/fingerprints.mjs`, `tools/balance.mjs --check`: the sim's guards
- `node tools/difficulty.mjs 200`: what a person meets at each level
- `node tools/bunts.mjs`, `pinch.mjs`, `bullpen.mjs`, `steals.mjs`: what the computer does
- `node tools/smoke.cjs`, `tools/mobile.cjs`, `tools/lessons.cjs`: browser, phone-layout and lesson checks
- `node tools/logo.mjs`: the logo and tab icon
- `node tools/make_art.cjs`: the banner, screenshots, link preview and touch icon (build first)

## Layout
- `src/field.js` geometry and the 30 parks; `teams.js` 30 clubs, their benches and bullpens; `nations.js` the 16 national teams; `look.js` light and weather
- `src/physics.js pitch.js bat.js play.js game.js` the pure, seeded, fixed-step sim, with `steal.js bunt.js pinch.js bullpen.js` for those plays and changes and `suggest.js` for suggested plays; `src/rules/` the rules engine, the only code that decides outs, runs and the count
- `src/view.js players.js stage.js` ballpark, figures and per-frame staging; `src/parks/` three parks built to their own plan and the recipes for the other 27, with each city's landmarks in `landmarks.js`; `src/wall.js` the wall line; `src/rigfigures.js` every player on the shared rig; `src/radar.js` the field radar
- `src/coach.js` control hints, swing cue and feedback; `src/pressure.js` pressure and momentum (both screen only)
- `src/broadcast.js boxscore.js director.js main.js index.html` TV graphics, box score, cameras, orchestrator, page
- `src/menu.js menuinfo.js` the screens of the menu, and their words and pictures (pure)
- `src/modes/` competitions, batting practice, the guided at-bat, challenges, sim inning; `src/charts.js plain.js progress.js` spray chart and pitch map, plain-words help, record and badges
- `src/audio.js shareplay.js states.js` sound, daily game and links, screens
- `test/figuresize.test.js` prints how tall a player appears (px at 1080p, 16:9 and portrait) for each camera shot against cricket's Broadcast figure (110 to 130 px). Report only until the cap is set; needs engine 0.9.0.

The shared engine is pinned to a tagged release in `package.json` (`@prime-time/engine`, repo [prime-time-engine](https://github.com/SwagatamSarkar/prime-time-engine)); how to upgrade it is in `DEPLOY.md`.
