# Handoff: Prime Time Baseball (start here in a fresh context)

Last updated Dec 28, 2026, at 0.19.0 on `main`, with 0.20.0 waiting on PR #26. Read this, then `CLAUDE.md`, `docs/Baseball roadmap.md` and the top of `CHANGELOG.md`.

## Start here
1. **PR #26** (branch `cameras-after-hit`, 0.20.0): one steady shot after a hit with the ball marked, and closer batting on an upright phone. Gate green. The owner must see the frames first: `test-output/frames/sheet-*.png` (git-ignored, on the owner's Mac). Merge only on their word.
2. **Fielders and runners on the new body** (rest of step 6). Not started. Use a lighter level of detail (`rig.setLod`), measure with `tools/figurecost.cjs`, watch the phone frame rate. Show frames before merging.
3. **Step 5, depth:** steals, bunts, pinch hitters, pitching changes. One change to the simulation per pull request, with before and after numbers.
4. **Charlotte park** (step 7).

The owner asked for that order.

**Owed by the owner:**
- Frames for PR #26.
- On a real phone: does PITCH answer after turning from landscape to upright? If not, open with `?fps=1` and report the whole line: it shows what the last tap landed on.
- Does batting feel fair with the hints and the timing ring?
- A look at the new menu and the momentum row.

## Owner's 0.17.0 play test (answered)
Pitching view good; upright batting a little far; camera after a hit hard to follow; PITCH dead after landscape to upright; catcher good; phone 30 fps, worst 34 ms, low, 181 draws; full inning done on phone and laptop (step 4's gate is met); batting hard, pitching easy.

## Done since 0.17.0
- 0.18.0: control hints, swing timing ring, early/late and high/low feedback (`src/coach.js`); hardening for phone rotation (not reproduced in emulation).
- 0.19.0: matchup menu, momentum and pressure on the score bug (`src/pressure.js`), README and state docs.
- Old merged branches deleted, local and on GitHub.

## How the work is done
- A feature branch and a pull request for each change. Never push to `main`. Merge when `gate` is green, except camera and figure changes: show frames first.
- Update the version and the docs with each step.
- Tennis, golf and cricket are read only from here. Engine changes go in the engine repo, only add, and get a new tag.

## The rules engine
- `src/rules/` is the only code that decides outs, runs, the count and substitutions. `apply(state, event)` returns the new state and a ruling with a rule id and a reason. `play.js` and `game.js` report what physically happened.
- `src/suggest.js` suggests plays; `GAME_CAN` in it lists what the game can perform. Add to it in step 5.
- `docs/Baseball rules guide.md` is the plain-English reference.
- Written and tested but not playable until step 5: steals, pickoffs, wild pitches, passed balls, bunts, substitutions.

## Carried into later steps
- Inside-the-park home runs turn up about once in 11 games and errors at roughly twice the real rate: running and fielding tuning (step 5).
- Scoring is low: see `PROJECT_STATE.md`.
- Computer runners rarely leave early or tag up on a foul fly. A dropped third strike has no animation.
- Triple-A's extra-inning, three-batter and pickoff rules are unverified.

## Where things stand
- Engine v0.23.0. CI: `.github/workflows/checks.yml`; `gate` takes about 4 minutes.
- Branch protection on `main` was not set on Dec 28: see "Repository settings" in `DEPLOY.md`.
- Known faults are in `PROJECT_STATE.md`. `tools/mobile.known.json` is empty: keep it so.

## Working notes
- Upgrading the engine needs `npm install --allow-git=all github:SwagatamSarkar/prime-time-engine#vX.Y.Z`, then `npm ci` to confirm.
- `BUILD` in `src/main.js` is the simulation build (it seeds the daily game and marks share links), not the package version. Change it only when the simulation changes.
- A new club goes at the end of `TEAMS`; the daily game draws from the first 14.
- Browser checks on the owner's Mac: `PLAYWRIGHT=/Users/swagatamsarkar/Games/Repos/.tennis-tools/node_modules/playwright`. A killed run can leave a preview server on port 5199.
- `test-output/frames/hit.cjs` and `sheet.cjs` capture a play frame by frame and lay the frames out in one picture (they contain this machine's paths). No PIL here.
- CI's Linux fonts are wider than a Mac's: a layout that passes here can fail there.
