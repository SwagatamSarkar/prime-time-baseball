# Deployment

Published by GitHub Pages from this repo: https://swagatamsarkar.github.io/prime-time-baseball/

## One-time setup
1. Settings > Pages > Build and deployment > Source: **GitHub Actions**.
2. Actions > "Deploy to GitHub Pages" > Run workflow. The first push fails at the deploy step until step 1 is done; that is expected.

## How it works
`.github/workflows/pages.yml` runs on every push to `main` (or by hand): `npm ci`, `npm test`, `npm run build`, then publishes `dist/`. `checks.yml` runs on pull requests and before each deploy: unit tests, build, determinism and fingerprints, balance, a browser smoke run and a phone layout check, with a final `gate` job that needs them all.

## Repository settings
Settings > Branches > Add branch ruleset for `main`: require a pull request before merging, and require the status check `gate`.
Settings > General > Pull Requests: allow auto-merge, and automatically delete head branches.

## Upgrading the engine
`npm install --allow-git=all github:SwagatamSarkar/prime-time-engine#vX.Y.Z`, then `npm ci`, `npm test` and `npm run build`, then push.

## Rollback
Revert the bad commit on `main` and push, or Actions > open an older successful run > Re-run all jobs.

## Note: `.npmrc`
npm 12 refuses git dependencies unless allowed. `.npmrc` sets `allow-git=root`, which allows only the engine dependency this project lists itself. Keep that file.
