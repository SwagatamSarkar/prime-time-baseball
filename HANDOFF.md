# Handoff: Prime Time Baseball (start here in a fresh context)

Last updated Dec 28, 2026, at 0.9.1. Read this, then `CLAUDE.md`, `docs/Baseball roadmap.md` and the top of `CHANGELOG.md`.

## Start here
The flagship upgrade is under way. Step 1 (foundations and CI) is in progress: engine, docs and test tools are done; CI and the frame-rate readout follow. The next step after it is the rules engine, which starts with a gap report that needs approval before any code (prompt 2 in `docs/Prime Time Baseball Claude Code prompts.md`).

## How the work is done
- A feature branch and a pull request for each change. Never push to `main`. Merge when every check is green.
- Update the version and the docs with each step.
- One change to the simulation per pull request, with before and after numbers.
- Tennis, golf and cricket are read only from here. Engine changes go in the engine repo, only add, and get a new tag.

## Working notes
- Upgrading the engine needs `npm install --allow-git=all github:SwagatamSarkar/prime-time-engine#vX.Y.Z`, then `npm ci` to confirm.
- `BUILD` in `src/main.js` is the simulation build (it seeds the daily game and marks share links), not the package version. Change it only when the simulation changes.
