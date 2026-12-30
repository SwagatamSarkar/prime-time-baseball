# Handoff: Prime Time Baseball (start here in a fresh context)

Last updated Dec 29, 2026, at 0.31.0 (Bayfront and Northside as parks of their own, PR 44, merged with the owner's go-ahead; engine v0.24.0). Read this, then `CLAUDE.md`, `docs/Venue graphics plan.md` and the top of `CHANGELOG.md`.

## 0.32.0 (applied as a patch)
The camera's TV setting, TV graphics, 30 clubs and parks, national teams and three competitions, and the new menu (which covers items 2 and 7 below in part: the splash and menu are built, the opening fly-over is unchanged). Owner still to judge: frames of the TV camera before merge, and a play test on a real phone and laptop.

## 0.33.0 (second patch, on top of 0.32.0)
New-player guide, batting practice, charts, challenges, record and badges, and a new fly-over (this covers item 2 below). Owner to judge: fly-over frames before merge, and a play test of the lesson and practice.

## Start here
1. **Check that the 0.31.0 deploy succeeded and the live site has it.** Ask the owner for any notes on the two new parks.
2. **Then the opening cutscene and splash screen** (the owner asked for both). The fly-over starts 230 m out looking back at the plate, so it shows seats and not the city: look at the landmark first, then come down into the play camera (cricket's `src/camera/flyover.js`), with the park's name on the grass and a splash screen over a slow view of a park. A park's backdrop is hidden when the camera faces the plate from far out (`step` in `src/view.js`).
3. **Then the README pictures and docs** (`tools/make_art.cjs`; mix venues, include Bayfront and Northside).
4. **Then the parks in the order in the plan:** Gateway and Midtown first. A park of its own is one file in `src/parks/`, a line in `SIGNATURE` in `src/view.js`, camera settings there (`skyY`, `cheer`, `fromField`) and `boards` to override the ad boards. Keep centre field low: the play camera sees about 5 degrees above level on a wide screen and 7 upright. A backdrop's hero object needs its own mesh if the city haze washes it out (the bridge).
5. **Ask for the owner's play test of 0.30.0:** can they aim and bat from behind the plate, on a computer and an upright phone, and what is the frame rate with `?fps=1`?
6. **Ask for the owner's play test** of stolen bases and pickoffs: does the STEAL button give enough time, and do the runner and the catcher's throw look right in motion? The owner approved the frames and had PR 32 merged.
7. **Menu ideas from cricket** (looked at Dec 29, waiting for the owner to pick): the Daily button names the day's matchup; a "your record" line; the two folded sections become small tiles. Series, tournament and nets are out of scope.
8. **Step 5 is built** (steals, bunts, pinch hitters, and pitching changes in 0.28.0). Its gate still needs the owner to play 9 innings. `node tools/bunts.mjs`, `pinch.mjs` and `bullpen.mjs` measure what the computer does. Pinch runners are not planned. Stamina and tiredness are in `src/bullpen.js`.

**Owed by the owner:**
- Say whether the Uptown towers are in the right places (they were placed from memory of the street grid).
- Does pitching feel too hard now (0.27.0: the computer scores more against you)?
- A play test of pitching changes (0.28.0: does a tired pitcher feel it, and is the button easy to find?).
- A play test of stolen bases (0.23.0), bunts (0.25.0) and pinch hitters (0.26.0: is 3 seconds enough to reach PINCH HIT?).
- A look at the 0.22.0 figures. Raise two points: in the after-hit view they are thinner than the old ones and a little harder to see (a larger scale is an easy change); and computers now start on High graphics.
- Does batting feel fair now on Rookie and Pro (0.21.0), and is the computer batter still too weak or now too strong?
- Phone frame rate with `?fps=1` on 0.22.0 (before: 30 fps, worst 34 ms, 181 draws).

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
- Inside-the-park home runs turn up about once in 11 games and errors at roughly twice the real rate: running and fielding tuning (step 5).
- Computer runners rarely leave early or tag up on a foul fly. A dropped third strike has no animation.
- Triple-A's extra-inning, three-batter and pickoff rules are unverified.

## Where things stand
- Engine v0.24.0. CI: `.github/workflows/checks.yml`; `gate` takes about 4 minutes.
- Branch protection on `main` was not set on Dec 28: see "Repository settings" in `DEPLOY.md`.
- Known faults are in `PROJECT_STATE.md`. `tools/mobile.known.json` is empty: keep it so.

## Working notes
- `tools/make_art.cjs` remakes the banner, screenshots and link preview; run it after a visible change. New public files need a row in `ASSET_MANIFEST.md`.
- Vite allows one preview server per project: with one running on 5233, the browser checks' own server fails to start and they use that one (it serves the current `dist/`). Run them with `PORT=5233`.
- `test-output/frames/park.cjs` (every camera, with draw calls), `homer.cjs` (a real home run), `city.sh` (the city at three hours), `time.cjs` (milliseconds a frame) and `grid.cjs` (one picture from many).
- Upgrading the engine needs `npm install --allow-git=all github:SwagatamSarkar/prime-time-engine#vX.Y.Z`, then `npm ci` to confirm.
- `BUILD` in `src/main.js` is the simulation build (it seeds the daily game and marks share links), not the package version. Change it only when the simulation changes.
- A new club goes at the end of `TEAMS`; the daily game draws from the first 14.
- Browser checks on the owner's Mac: `PLAYWRIGHT=/Users/swagatamsarkar/Games/Repos/.tennis-tools/node_modules/playwright`. A killed run can leave a preview server on port 5199.
- `test-output/frames/hit.cjs` and `sheet.cjs` capture a play frame by frame and lay the frames out in one picture (they contain this machine's paths; `test-output` is not in git). No PIL here.
- Vite allows one preview server per project: if one from an earlier session is running, use its port (`lsof -iTCP -sTCP:LISTEN`).
- A preview server from another session or game may hold port 5199 (`lsof -iTCP:5199`): the browser checks then test that page and fail. Run them with `PORT=5233` (any free port); ask the owner before stopping a server.
- Never write `cat > file` without input in a command: it waits forever.
- CI's Linux fonts are wider than a Mac's: a layout that passes here can fail there.
