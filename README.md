# Prime Time Baseball

## About
A TV-broadcast-style baseball game that runs in the browser, on a laptop or a phone. You pitch and bat; fielding and running are automatic. Everything (stadiums, players, sound) is generated in code.

**[Play it](https://swagatamsarkar.github.io/prime-time-baseball/)**

## What is in the game
- 3 or 9 inning games, four difficulties, two players on one device or watch the computer play.
- 15 fictional clubs and 15 parks, day, dusk and night, four kinds of weather.
- TV presentation with replays, a daily game and links that replay the same game.
- Modern MLB rules, simplified: force outs and tag-ups, infield fly, dropped third strike, foul tips, stolen bases and pickoffs, bunts, pinch hitters, walks and intentional walks, sacrifice flies, double and triple plays, errors and fielder's choice, walk-offs and the extra-inning runner. See [the rules guide](docs/Baseball%20rules%20guide.md).
- A line that explains surprising calls, and suggested plays for beginners.
- Momentum and pressure on the score bug, with callouts for the big moments.
- Help with batting: a line saying what to press, a ring that closes at the moment to swing, and early/late, high/low feedback.
- A phone layout with touch aim: drag anywhere, and press the big button with the other thumb.

## How to bat
Put the gold ring on the ball and press **just before** it arrives: the bat takes 0.15 s to get there. The white ring closes and turns green at the right moment. Aim a little under the ball to lift it. If it is still hard, pick Rookie (a wider aim circle and more time), or "Timing assist" under Batting in the settings.

## Controls
| Key | Does |
| --- | --- |
| Space or click | pitch (again to release) and swing |
| 1 to 4 | choose a pitch |
| I | intentional walk (when you pitch) |
| G | steal a base on the next pitch (when you bat with a runner on) |
| B | bunt, and again to pull back (when you bat) |
| H | pinch hitter: late in the game, before the batter's first pitch (when you bat) |
| T | throw over to the runner (when you pitch; twice a batter) |
| N | bullpen: change pitcher (when you pitch; after three batters) |
| Mouse, arrows or drag | aim |
| C | change camera |
| R | replay the last ball in play |
| M | sound on or off |
| Esc or P | pause |

## Where it stands
Version 0.29.0, being upgraded one step at a time: see [the roadmap](docs/Baseball%20roadmap.md). Done: the rules engine, the new figures for every player ([notes](docs/Figure%20sample.md)), reworked cameras and phone controls, batting help and a new menu. Also done: stolen bases, pickoffs, bunts, pinch hitters and pitching changes. Charlotte's Crown Field is the first park built to its own plan. Next: the other parks, and sound. Not planned: a season mode, a Home Run Derby, or fielding and running by hand.

## Running it
```
npm run dev
npm test
npm run build
```

URL options: `?quality=low|standard|high` (also the Graphics setting in the menu: a computer starts on High, a phone on Low), `?park=<id>&time=day|dusk|night&weather=clear|overcast|rain|fog`, `?autostart=play|watch`, `?cuts=off`, `?fps=1` (frame-rate readout), `?rig=old|parts` (earlier figures, or the stacked-part body, for comparison).

Checks: `npm run check` runs what CI runs (the browser parts need Playwright: see `tools/lib/browser.cjs`).

## Layout
- `src/field.js` geometry and the 15 parks; `teams.js` 15 clubs, their benches and bullpens; `look.js` light and weather
- `src/physics.js pitch.js bat.js play.js game.js` the pure, seeded, fixed-step sim; `src/rules/` the rules engine, the only code that decides outs, runs and the count
- `src/view.js players.js stage.js` ballpark, figures and per-frame staging; `src/parks/` parks built to their own plan; `src/wall.js` the wall line; `src/rigfigures.js` every player on the shared rig; `src/radar.js` the field radar
- `src/coach.js` control hints, swing cue and feedback; `src/pressure.js` pressure and momentum (both screen only)
- `src/broadcast.js director.js main.js index.html` TV graphics, cameras, orchestrator, menu
- `src/audio.js shareplay.js states.js` sound, daily game and links, screens
- `test/figuresize.test.js` prints how tall a player appears (px at 1080p, 16:9 and portrait) for each camera shot against cricket's Broadcast figure (110 to 130 px). Report only until the cap is set; needs engine 0.9.0.

## Repo
This game lives in its own repo and uses the shared engine, pinned to a tagged release in `package.json` (`@prime-time/engine`, repo [prime-time-engine](https://github.com/SwagatamSarkar/prime-time-engine)). Live site: https://swagatamsarkar.github.io/prime-time-baseball/. See `DEPLOY.md`, `docs/Baseball roadmap.md` for the work plan, and `HANDOFF.md` to pick the work up. History before 0.8.0 is in the monorepo changelog copied below.
