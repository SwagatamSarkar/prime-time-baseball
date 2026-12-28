# Handoff: Prime Time Baseball (start here in a fresh context)

Last updated Dec 28, 2026, at 0.9.3. Read this, then `CLAUDE.md`, `docs/Baseball roadmap.md` and the top of `CHANGELOG.md`.

## Start here
Step 1 (foundations and CI) is built, merged and live. Its gate is still open: the owner's frame-rate reading from a phone. Open https://swagatamsarkar.github.io/prime-time-baseball/?fps=1 , play a half-inning, and note the line at the left (frames a second, longest frame, tier, draws).

Next is step 2, the rules engine: prompt 2 in `docs/Prime Time Baseball Claude Code prompts.md`. It starts with a gap report, with no code until the owner approves it. The figure sample stays third.

## How the work is done
- A feature branch and a pull request for each change. Never push to `main`. Merge when `gate` is green.
- Update the version and the docs with each step.
- One change to the simulation per pull request, with before and after numbers and new baselines.
- Tennis, golf and cricket are read only from here. Engine changes go in the engine repo, only add, and get a new tag.

## Where things stand
- Engine v0.22.0. CI: `.github/workflows/checks.yml`; push to `gate` took about 1.5 minutes, and about 4 on a slow run.
- Branch protection on `main` was not set on Dec 28: see "Repository settings" in `DEPLOY.md`.
- Known faults are in `PROJECT_STATE.md`; the phone layout ones are listed in `tools/mobile.known.json`.

## Working notes
- Upgrading the engine needs `npm install --allow-git=all github:SwagatamSarkar/prime-time-engine#vX.Y.Z`, then `npm ci` to confirm.
- `BUILD` in `src/main.js` is the simulation build (it seeds the daily game and marks share links), not the package version. Change it only when the simulation changes.
- Browser checks on the owner's Mac: `PLAYWRIGHT=../.tennis-tools/node_modules/playwright` as a full path.
- CI's Linux fonts are wider than a Mac's. The phone check names the pitch and tool buttons as groups for that reason.
