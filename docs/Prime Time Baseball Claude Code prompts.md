# Prime Time Baseball: Claude Code prompts

**Kept for the record:** the session prompts as first written. The current state is in [HANDOFF.md](../HANDOFF.md) and the order of work in [the roadmap](Baseball%20roadmap.md).

Run them in order, one fresh Claude Code session each, inside the `prime-time-baseball` repo.
Run prompt 2 only after prompt 1 is merged, and prompt 3 after prompt 2.
Run prompt 4 after the cameras and phone controls step (not yet written as a prompt).

---

## Prompt 1: foundations and CI

```
Read CLAUDE.md, README.md, CHANGELOG.md and docs/. This is step 1 of the baseball flagship upgrade.
Scope of the upgrade: figures, cameras, phone controls, depth (pitching changes, steals, bunts, pinch
hitters), stadiums and backdrops, and sound, then freeze. No season mode, new modes or cutscenes.
Order: (1) foundations and CI, (2) rules engine, (3) one pitcher+batter figure sample that I approve,
(4) cameras and phone controls, (5) depth, (6) all figures, (7) stadiums and backdrops, (8) sound and calls, (9) freeze.

This session is step 1 only. No gameplay or visual changes. Small PRs, in this order.

PR A: engine and docs
- Bump @prime-time/engine from v0.11.0 to v0.22.0 (npm install --allow-git=all). Read the engine
  CHANGELOG from 0.12.0 on, and fix what breaks. Check replays and the crowd in the browser. New
  figure features are opt-in, so figures should look unchanged apart from documented fixes.
- Add HANDOFF.md, PROJECT_STATE.md and docs/Baseball roadmap.md with the order above.

PR B: test tools (copy the approach from the prime-time-tennis repo, read only)
- Determinism check: same seed and inputs give the same match.
- Fingerprint check: fails when the simulation changes without a recorded new baseline.
- Balance check with --check and --update against a recorded baseline. Record today's numbers as
  they are; do not tune.
- Browser smoke test: menu, start a game, pitch, swing, replay, pause; no console errors.
- Phone layout check at portrait and landscape sizes: controls on screen, not overlapping, at least
  44 px. Where today's layout fails, list the failures as known, so only new ones fail the build.

PR C: CI built for fast merges
- Parallel jobs: unit tests, build, simulation (determinism + fingerprints), balance, browser smoke,
  phone layout.
- One final job named "gate" that needs all of them and fails if any failed or was cancelled. It
  always runs. It is the only required status check.
- Cache npm and the Playwright browser. Cancel superseded runs. Set a timeout on every job.
- Target: under 5 minutes from push to gate. Report the real time for each job.
- On browser failures, upload screenshots and logs. Print a short failure summary in the job summary
  that says which command reproduces it locally.
- Skip browser jobs for docs-only changes, but the gate must still report.
- npm run check runs the same checks locally.
- Keep pages.yml deploying only after the gate passes.
- Tell me the exact repository settings to turn on (branch protection, required check, auto-merge,
  delete branch on merge). Do not assume they are on.

Also add a ?fps=1 readout so I can report frame rate from my phone.

Rules: never push to main; merge a PR only when every check is green. Never touch the cricket repo.
Engine changes go in the engine repo with a new tag. End with what you could not verify.
```

---

## Prompt 2: rules engine

```
Read CLAUDE.md, docs/Baseball roadmap.md, src/rules.js, src/play.js, src/game.js and the tests.
This is step 2: a rules engine that all gameplay is built on. I know very little about baseball,
so explain things in plain English and do not assume I can spot a wrong rule.

Rulebook: modern MLB, simplified. Check each rule against MLB's current Official Baseball Rules
(linked from mlb.com/glossary/rules). If you cannot open it, say so and mark those rules
"unverified". Do not rely on memory silently.

First, a gap report (no code): for each rule below, say whether the game has it, has it wrongly, or
lacks it. Include file and line. Then wait for my OK.
- Count, fouls (including a bunt foul with two strikes), foul tip, hit by pitch, walk, intentional walk
- Force out, tag out, fly catch and tag-up, sacrifice fly, double and triple plays
- Infield fly, dropped third strike
- Runs on the third out; only the needed runs count on a game-ending hit that is not a home run
- Ground-rule double, errors, fielder's choice, hit versus error scoring
- Steals, caught stealing, pickoff, wild pitch, passed ball
- Sacrifice bunt
- Pitching changes, three-batter minimum, pinch hitters and runners, no re-entry
- Innings, walk-off, extra-inning runner (also decide how it works in 3-inning games, and say so)
Listed but not built: balks, interference, obstruction, pitch clock, replay and ball-strike challenges.

Levels
- Two rule profiles, chosen from the teams' level: "mlb" and "aaa". Triple-A starts as a copy of
  MLB, with each verified difference as a named setting. Do not invent differences: check milb.com's
  rule announcements for the current season, and list the ones that only affect things not built.
- Double-A and Single-A use the "aaa" profile for now.
- State which profile applies when teams of different levels play each other (proposal: the home
  team's).

New club (separate PR)
- Add the Charlotte Aviators, level "aaa", with their own fictional ballpark, colours and a generated
  roster like the other clubs. Generic names only: no real team name, logo or players.
- Append the team so existing rosters do not change, and check that the daily game and share links
  still give the same matches. Say so if they cannot.

Design
- Pure module (src/rules/), no three.js or DOM, no randomness. It takes the game state and an event
  and returns the new state, what happened, a rule id and a short plain-English reason.
- One source of truth: play.js and game.js report what physically happened; only the rules engine
  decides outs, runs, the count and substitutions. Remove duplicated rule logic.
- It also lists the legal actions in a state (steal, bunt, change pitcher, pinch hit), for the UI and
  the computer opponent.
- Keep the current save, daily game and share links working, or say exactly what changes.

Learning aids
- docs/Baseball rules guide.md: every rule with a one-line meaning and one example, plus a glossary.
- In-game "why" line after a surprising call (force out, infield fly, tag-up, dropped third strike,
  run not counted). Setting: All, Surprising only (default), Off. It must not cover players or the ball.
- Suggested plays: a separate pure module that reads the state (outs, runners, score, inning, pitch
  count) and suggests steal, bunt, pitching change or pinch hitter, with a one-line reason. It only
  suggests. On by default for Rookie, off above. Offer it only for actions the game can already
  perform; the rest switch on in the depth step.

Tests
- A table of named situations, at least one per rule including edge cases, readable by a non-expert.
- Property tests over many seeded games: never more than 3 outs, no two runners on one base, score
  never goes down, every game ends.
- Add these to CI under the existing gate.

A rule fix will change simulation fingerprints and balance. Fix one group of rules per PR, record new
baselines, and put before and after numbers in the PR. Update CHANGELOG with a "Not verified" line.
```

---

## Prompt 3: rig upgrade and figure sample

```
Read CLAUDE.md, docs/Baseball roadmap.md and docs/Prime Time rig upgrade guide.md (add that file to
docs/ if it is missing; I will attach it). This is step 3: one pitcher and one batter good enough to
judge, in the real match view. No other figures change.

Read only, for reference: prime-time-cricket/src/players/ (humanoid.js, animation.js, traits.js),
cricket's lighting in src/game/context.js, prime-time-tennis v0.33.0 (src/rigfigures.js, gait.js,
footwork.js, graphics.js, tools/motion.mjs), prime-time-golf's golfer (sculpted face, loose fit), and
the engine CHANGELOG for 0.20.0 to 0.22.0. Never edit cricket or any frozen game.

Order
1. Before code: a frame sheet of the current baseball figures and cricket's, at the same size on
   screen, with the differences listed.
2. Engine PR in prime-time-engine: check what already exists first. Then move the sport-neutral
   motion code (tennis's planted feet and carried momentum, cricket's turn easing and pose blending)
   into figure/, with tests; add batting helmet, glove, mitt and bat as props (the rig already has a
   cap). Additive only, new tag.
3. Baseball PR behind ?rig=new: pitcher delivery and batter stance, load, swing and follow-through,
   following the guide. Use build 'smooth', figure 'man', fit 'loose', long trousers, face
   'sculpted', rolling feet and setBackLight. Port tennis's motion measurement and report planted-foot
   sliding and hip jolts.
4. Send me frame sheets and a short clip at phone size, classic and smooth body side by side, plus
   draw calls, frame time, first-build delay, and the cost with a full field (9 fielders, batter,
   runners, umpire), including replay recording.

Stop there and wait for my verdict. The sim must not change: fingerprints identical.
```

---

## Prompt 4: signature stadium, one park first

```
Read CLAUDE.md, docs/Baseball roadmap.md, src/field.js, src/view.js, src/director.js. The engine
already has scenery/ and stadium/ modules: use them before writing new code. Read only, for
reference: prime-time-tennis/src/venueplan.js, venuescenery.js, landmarks.js, flyover.js and
tools/sceneryhidden.cjs.

Build the Charlotte Aviators' park as the sample of a signature stadium:
- its own outfield wall, stands, scoreboard, light towers and grass pattern;
- a fictional Charlotte skyline and one landmark, with no real logos or sponsor names;
- day, dusk, night and weather all working.

Structure it so every park is data (a venue description) plus shared builders. Where a builder is
sport-neutral, put it in the engine.

The outfield must be visible where it matters: check the batting view, fielding shots and fly-overs
at phone portrait and landscape sizes, and tell me which shots show the backdrop at all. Do not
draw scenery for shots that cannot see it. Do not move
a gameplay camera to show scenery. Ball, fielders and runners must stay easy to see against it.

View only: fingerprints identical. Report draw calls and frame time against the current park, on the
low and standard tiers. Send me frames and wait. After my OK, do the other parks in batches of three
to four, each with its own landmark and wall.
```
