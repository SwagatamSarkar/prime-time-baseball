# Handoff: Prime Time Baseball (start here in a fresh context)

Last updated Dec 28, 2026, at 0.15.0. Read this, then `CLAUDE.md`, `docs/Baseball roadmap.md` and the top of `CHANGELOG.md`.

## Start here
Step 3's figure sample is built and live behind `?rig=new`: see `docs/Figure sample.md`. **Wait for the owner's verdict before changing any other figure.** If it fails, the roadmap says to stop and choose between more engine rig work and tennis-level figures.

Step 1's gate is still open: the owner's frame-rate reading from a phone (https://swagatamsarkar.github.io/prime-time-baseball/?fps=1 , play a half-inning, note the line at the left). Ask for it, with `?rig=new&fps=1` too.

## How the work is done
- A feature branch and a pull request for each change. Never push to `main`. Merge when `gate` is green.
- Update the version and the docs with each step.
- One change to the simulation per pull request, with before and after numbers and new baselines.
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
- Engine v0.23.0. CI: `.github/workflows/checks.yml`; push to `gate` takes about 2 minutes.
- Branch protection on `main` was not set on Dec 28: see "Repository settings" in `DEPLOY.md`.
- Known faults are in `PROJECT_STATE.md`; the phone layout ones are listed in `tools/mobile.known.json`.

## Working notes
- Upgrading the engine needs `npm install --allow-git=all github:SwagatamSarkar/prime-time-engine#vX.Y.Z`, then `npm ci` to confirm.
- `BUILD` in `src/main.js` is the simulation build (it seeds the daily game and marks share links), not the package version. Change it only when the simulation changes.
- A new club goes at the end of `TEAMS`; the daily game draws from the first 14.
- Browser checks on the owner's Mac: `PLAYWRIGHT=../.tennis-tools/node_modules/playwright` as a full path. A killed run can leave a preview server on port 5199.
- CI's Linux fonts are wider than a Mac's: a layout that passes here can fail there.
