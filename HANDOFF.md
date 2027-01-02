# Handoff: Prime Time Baseball (start here in a fresh context)

Last updated Jan 2, 2027, at 0.44.0 (engine v0.27.0). 0.44.0 (round 3): solid catcher under the zone, phone lesson layout, quieter feet, `tools/lessons.cjs` in CI; not checked on a real phone. 0.43.0 (round 2) gives fielders and runners finer detail and natural movement (`waiting`, `diving` in `src/rigfigures.js`), fades the catcher only over the strike zone (`zoneRect`), and makes Learn to play eleven hands-on lessons (`src/modes/lesson.js`, screen side in `src/main.js`; gaps list in the round's review folder). 0.42.0 is a polish pass on branch `feature/polish-pass`, not yet pushed or published: the park behind the intro logo (the game sets `body.ptg-venue`; `src/intro.js` is shared by all the games and must stay identical), a see-through catcher while aiming (`ghostRig`), the upright tool row in the pause menu, and smoother pitcher turns. 0.41.0 gives each recipe park its city's own landmarks (`src/parks/landmarks.js`, one entry a park; keep the main one right of centre, clear of the scoreboard). 0.40.7 draws far players bigger after a hit on an upright phone (`UPRIGHT_PLAY` in `src/stage.js`). 0.40.6 keeps a deep fly in the picture (`apex` in `src/main.js`, the `track` shot in `src/director.js`). 0.40.5 lets R replay any pitch (`recEnd` in `onResult`, `src/main.js`). 0.40.4 gives pitching on an upright phone a longer lens (`home`, `mound` and `pitcher` in `src/director.js`). 0.40.3 brings the scoreboards into the behind-the-plate picture (`phi` and size in each park file). 0.40.2 shows a pitch through the catcher (`seen` in `buildBall`, `src/players.js`). 0.40.1 has the batter stretch hits less (`BATTER_SPARE` in `src/play.js`): triples and doubles are now near the real rates. 0.40.0 made the between-innings break TV-like (`halfScene` in `src/main.js`, `src/halftime.js`, `Stage.warmUp`, the `warmup` shot). 0.39.2 puts fielders back on their spots between batters (`Stage._toSpots`), so the pitcher no longer slides to the mound. 0.39.1 removed fog and haze everywhere (the owner asked: clear backdrops). 0.39.0 added the Prime Time Games intro (`src/intro.js`, the same file in all four games; not yet checked on a real phone). All the planned work before the freeze is merged: parks, sound, left-handed pitchers, the replay freeze, inside-the-park home runs and errors, far players, the faint landmarks, and then Sim inning (0.37.0). Read this, then `CLAUDE.md` and the top of `CHANGELOG.md`.

## Start here
**Order for the next session** (asked on Dec 30; the README trim and the new logo are done):

1. **Small known faults:** done (the deep fly in 0.40.6, small players upright in 0.40.7). Left as is: on a phone on its side a high pop-up to the left can pass behind the score bar.
2. **The owner's play test** (not done yet), then fix what it finds. The owner asked for the venue landmarks first (0.41.0): ask whether any city looks wrong.
3. **Freeze** (roadmap step 9).

Pinch runners, wild pitches and passed balls are nice-to-haves for after the freeze (roadmap); do not build them before it.

The home run camera fault in older notes was already fixed in 0.34.0 (checked with frames on Dec 30).

**Parks:** a recipe park is a line in `src/parks/recipes.js` (wall, side town, ground, water) and its city's landmarks in `src/parks/landmarks.js`. Check a change with `test-output/frames/venues.cjs` (every park by day or night, wide and upright, and `HUMAN=away` for the batting view; `sheets.sh` lays them out). To give a recipe park a full plan of its own: one file in `src/parks/`, a line in `SIGNATURE` in `src/view.js`, camera settings there (`skyY`, `cheer`, `fromField`) and `boards` to override the ad boards. Keep centre field low: the play camera sees about 5 degrees above level on a wide screen and 7 upright. Draw no fog or haze: the owner wants clear backdrops. International teams keep using the club parks.

**Loose ends:** the map outlines of the United States and Canada are rough and live in `src/menuinfo.js`, not in the engine; the welcome card also shows to players from earlier versions until they answer it or finish a game.

**Owed by the owner:**
- A play test of 0.32.0 to 0.34.0 on a real phone and laptop: menu and map, TV graphics, fly-over, lesson, practice, the TV camera and the new parks; frame rate with `?fps=1`; does a saved competition resume?
- A play test of 0.30.0 to 0.31.0: aiming and batting from behind the plate, and the two new parks.
- Say whether the Uptown towers are in the right places (they were placed from memory of the street grid).
- Does pitching feel too hard now (0.27.0: the computer scores more against you)?
- A play test of pitching changes (0.28.0: does a tired pitcher feel it, and is the button easy to find?).
- A play test of stolen bases (0.23.0: does STEAL give enough time, and does the catcher's throw look right?), bunts (0.25.0) and pinch hitters (0.26.0: is 3 seconds enough to reach PINCH HIT?).
- A full 9 innings (step 5's gate).
- A look at the 0.22.0 figures: in the after-hit view they are thinner than the old ones and a little harder to see (a larger scale is an easy change); and computers now start on High graphics.
- Does batting feel fair now on Rookie and Pro (0.21.0), and is the computer batter still too weak or now too strong?

## Owner's 0.20.0 play test (Dec 28)
Camera after a hit better; upright batting distance better; PITCH after turning upright works (that fault is closed); batting with hints and ring still hard to connect (answered in 0.21.0); new menu and momentum row better (cricket ideas, above); pitching too easy on Rookie, computer batter hardly hits (answered in 0.21.0).

## Difficulty and balance (0.28.0)
`diff.reach` in `src/teams.js` widens a person's aim circle; `aiSkill` is the computer batter. `node tools/difficulty.mjs 200` measures what a person meets (table in the CHANGELOG). `node tools/balance.mjs 1500 9` measures the computer against itself, which is what the flagship targets describe: they are met (4.55 runs, strikeouts 21.7%, walks 9.1%, home runs 3.2%). The computer's knobs are its timing and aim spread in `aiSwing` (`src/bat.js`) and where `chooseAiPitch` aims (`src/pitch.js`).

## Owner's 0.17.0 play test (answered)
Pitching view good; upright batting a little far; camera after a hit hard to follow; PITCH dead after landscape to upright; catcher good; phone 30 fps, worst 34 ms, low, 181 draws; full inning done on phone and laptop (step 4's gate is met); batting hard, pitching easy.

## Done since 0.17.0
- 0.18.0: control hints, swing timing ring, early/late and high/low feedback (`src/coach.js`); hardening for phone rotation (not reproduced in emulation).
- 0.19.0: matchup menu, momentum and pressure on the score bug (`src/pressure.js`), README and state docs.
- 0.20.0: one steady shot after a hit with the ball marked; closer batting on an upright phone.
- 0.21.0: easier to hit on Rookie and Pro, a better computer batter (PR 30).
- 0.22.0: every player on the shared rig, a Graphics setting (PR 29). Step 6 is done but for the phone frame rate.
- Old merged branches deleted, local and on GitHub.
- 0.22.1: engine v0.24.0 (PR 33).
- 0.23.0: stolen bases (PR 32). The order closes when the delivery begins.

## How the work is done
- The owner wants to see the action: give a new play a camera close enough to read on an upright phone.
- A feature branch and a pull request for each change. Never push to `main`. Merge when `gate` is green, except camera and figure changes: show frames first.
- Update the version and the docs with each step.
- Tennis, golf and cricket are read only from here. Engine changes go in the engine repo, only add, and get a new tag.

## The rules engine
- `src/rules/` is the only code that decides outs, runs, the count and substitutions. `apply(state, event)` returns the new state and a ruling with a rule id and a reason. `play.js` and `game.js` report what physically happened.
- `src/suggest.js` suggests plays; `GAME_CAN` in it lists what the game can perform. Add to it in step 5.
- `docs/Baseball rules guide.md` is the plain-English reference.
- Pinch hitters are playable (`src/pinch.js`, `Match.lineups` and `benches`; rosters are never changed). Steals and pickoffs are playable (`src/steal.js`, `node tools/steals.mjs`). Bunts are playable (`src/bunt.js`, `judgeBunt` in `src/bat.js`). Pitching changes are playable (`src/bullpen.js`, `Match.mound`). Written and tested but not playable yet: wild pitches, passed balls, pinch runners.

## Carried into later steps
- Computer runners rarely leave early or tag up on a foul fly. A dropped third strike has no animation.
- Triple-A's extra-inning, three-batter and pickoff rules are unverified.

## Where things stand
- Engine v0.27.0. Simulation build `0.40.1` (the last change to play). CI: `.github/workflows/checks.yml`; `gate` takes about 4 minutes.
- Branch protection on `main` is still not set (checked Dec 30): see "Repository settings" in `DEPLOY.md`.
- Known faults are in `PROJECT_STATE.md`. `tools/mobile.known.json` is empty: keep it so.

## Working notes
- `tools/make_art.cjs` remakes the banner, screenshots and link preview; run it after a visible change. New public files need a row in `ASSET_MANIFEST.md`.
- Vite allows one preview server per project: with one already running (`lsof -iTCP -sTCP:LISTEN`), the browser checks' own server fails to start and they use that one. Run them with its port, e.g. `PORT=5233`.
- `test-output/frames/park.cjs` (every camera, with draw calls), `homer.cjs` (a real home run), `city.sh` (the city at three hours), `time.cjs` (milliseconds a frame) and `grid.cjs` (one picture from many).
- Upgrading the engine needs `npm install --allow-git=all github:SwagatamSarkar/prime-time-engine#vX.Y.Z`, then `npm ci` to confirm.
- `BUILD` in `src/main.js` is the simulation build (it seeds the daily game and marks share links), not the package version. Change it only when the simulation changes.
- A new club goes at the end of `TEAMS`; the daily game draws from the first 14. National teams are in `NATIONS` (`src/nations.js`), apart from the clubs.
- Competition logic is pure, in `src/modes/`; its screens are in `src/menu.js`.
- Browser checks on the owner's Mac: `PLAYWRIGHT=/Users/swagatamsarkar/Games/Repos/.tennis-tools/node_modules/playwright`. A killed run can leave a preview server on port 5199.
- `test-output/frames/hit.cjs` and `sheet.cjs` capture a play frame by frame and lay the frames out in one picture (they contain this machine's paths; `test-output` is not in git). No PIL here.
- `.tennis-tools` was gone on Dec 31: use `PLAYWRIGHT=$PWD/node_modules/playwright`. A script of your own that exits on an error can leave its preview server running.
- `test-output/frames/fly.cjs` measures where the ball and players are on screen after a hit (`VP=port`, `LA=50` for pop-ups, `LA=-1` for grounders, `SHOTS=1`).
- A preview server from another session or game may hold port 5199 (`lsof -iTCP:5199`): the browser checks then test that page and fail. Run them with `PORT=5233` (any free port); ask the owner before stopping a server.
- Never write `cat > file` without input in a command: it waits forever.
- CI's Linux fonts are wider than a Mac's: a layout that passes here can fail there.
