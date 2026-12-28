# Prime Time: finer output plan

Dec 19, 2026 · @Swagatam Sarkar

## Decisions and order of work

The plan raises tennis, baseball and golf toward cricket’s level in one sequence, starting with a camera standard and a shared figure rig, then tennis, baseball and golf. Nothing is changed yet; this document is the plan.

- **Figures:** extract cricket’s articulated humanoid into the engine as a shared rig. Each game keeps its own poses, kits and props.
- **Cameras:** tennis and baseball get a Broadcast view as the default, with today’s closer view kept as a Classic option, as cricket does.
- **First game:** tennis.
- **Order:** camera standard and figure-size test, shared rig, tennis, baseball, golf.
- **Cricket:** the published cricket repo is not touched. Engine extraction happens in the Prime Time fork only, and the cricket test suite guards it.

## What the play notes trace to

Every note has a cause in the code, and most are the same cause: the newer games put the camera near figures that were built simple. Cricket records this lesson itself: a v8.15 comment in `cutscene.js` says every cut scene stays at the Broadcast camera’s distance because the players do not hold up close.

| Game | Play note | What the code shows |
| --- | --- | --- |
| Golf | Works, looks too basic | `view.js` is 194 lines. There is no golfer figure, no stands or crowd and no broadcast graphics. Tree shadows are flat dark circles, and the ball is a plain sphere. |
| Baseball | Camera too close | The gameplay shots `batter` and `pitcher` sit about 6 to 7 m from the figure. The close-up shots `isoBatter` and `isoPitcher` sit about 5 m away at a narrow lens. |
| Baseball | Figures not detailed | `players.js` is 164 lines of boxes and cylinders posed by a few rotations. Cricket’s `humanoid.js` is 709 lines with two-bone limb IK, and `animation.js` adds 1,161 more. |
| Baseball | Want a cricket-style broadcast view | A far TV shot exists (`tv`, 62 m from the plate) but only for the pitch. Wide shots exist for batted balls. No default view works like cricket’s Broadcast camera. |
| Tennis | Camera too close when serving | The `serve` shot is 3.6 m high and 6.5 m behind the server. The `serveHigh` shot is higher but still near. |
| Tennis | Need help learning to rally | There is a one-line hint and an `assist` setting. Cricket has `tutorial.js`, `shotguide.js`, `nethints.js` and `practice.js`; tennis has none of those. |
| Tennis | Cutscenes need to zoom out | The opening scene cuts to `isoA` and `isoB` player close-ups at a 19 degree lens, about 9 m away, and other scenes use `podium`, `bench` and `crowd` shots close to figures. |

## How big a player appears, by camera shot

Cricket’s Broadcast view shows a player about 110 to 130 px tall on a 1080 px screen. Several tennis and baseball shots show a player three to 14 times taller.

*Chart: Close-ups show players up to 14 times taller than the cricket Broadcast view (my calculation from shot definitions in the repo · 11 shots, 1080p at 16:9)*

Height of a player on a 1080 px tall screen, 16:9, by camera shot\
Screen height

The lens widths and positions come from each game’s shot definitions. The heights are my calculation for a player of 1.8 to 1.85 m, so they show scale rather than exact pixels. The figure-size test in the camera standard would compute the same numbers for every shot in every game.

## Shared figure rig in the engine

Cricket’s `humanoid.js` is an articulated low-poly human: torso and head as a normal hierarchy, arms and legs solved every frame by two-bone IK so hands can grip and feet stay planted, a detail switch that the quality tier flips for every character at once, and merged geometry. Tennis and baseball each hold a simpler private figure (`figures.js`, 320 lines; `players.js`, 164 lines). A second game now needs the cricket rig, which meets rule 4 in ENGINE.md.

**Proposed split**

- **Engine `figure/`:** the rig build, limb IK, detail tiers, head tracking (the engine’s `core/safe.js` already holds the head maths), a parameter interface for skin, hair and kit, and pose blending.
- **Each game:** its pose library and animation states, its props (bat, racket, glove) and its kits.
- **Cricket:** keeps its current file names as thin binders, as the engine does elsewhere, so callers and tests do not change.

**First step is an audit, not a move.** I have read the header of `humanoid.js` and the sizes of the animation files, not their full contents. Step one lists which parts are generic and which are cricket-specific (bat grip, batting stances, kit from `teams.js` and `looks.js`) before anything moves.

**Constraints**

- The 714 cricket tests and the cricket fingerprint tools must give identical output after the move.
- The replay recorder stores every scene node, so the rig needs a low-node tier. Football’s 22 figures depend on it as well.
- No new assets: the rig stays code-generated, per rule 3.

## Camera standard

Tennis and baseball adopt the pattern in cricket’s `broadcast.js`, so all games share one idea of a TV view.

- **Two settings.** A Broadcast view as the default and a Classic view that keeps today’s closer cameras. The choice is a saved setting with a key to switch, as in cricket.
- **The lens does the work.** Cricket holds the camera still and changes only the lens: wide while the action sets up, tighter as the ball is played, then a cut to a wide shot shortly after the hit. Serving and pitching use the same idea.
- **Playable at distance.** Cricket widens the batting timing window by 12 percent in Broadcast because depth is harder to read from far away. Tennis and baseball need the same kind of allowance, tuned in play.
- **One rule for cutscenes.** Every scene stays at the Broadcast distance. Close-ups are kept only for graphics that show no figure, such as the line-call ball mark.

**A figure-size test.** The engine’s `camera/lens.js` already has `projectedHeightPx`. A test can list every camera shot in a game, work out how tall a player appears at 1080p in 16:9 and in a portrait shape, and fail when a shot exceeds a cap. This turns cricket’s lesson into a check that keeps working when new shots are added. The cap starts near twice cricket’s main-view size and is then set by eye.

## Tennis

Tennis is first because it has the longest list of notes and the most developed game to build on. Its camera setting already defaults to `broadcast`, so the problem is the shots inside that setting, not the setting itself.

**Serve camera**

- Make the Broadcast serve view a still, high camera in the style of the existing `tv` shot (17 m high, 40 m back), which shows a player at about 190 px. The lens tightens a little during the toss and returns after the point.
- Keep today’s `serve` and `serveHigh` shots as the Classic option. Both show the server far larger than the cap.

**Learning to rally**

- **Rally trainer.** A practice mode with a ball machine and small goals, such as returning five in a row or landing a ball in the deep zone. Cricket’s `practice.js` is the model.
- **Guided tutorial.** Steps for moving to the ball, timing a hit, aiming with the direction held, serving, and choosing a shot for the situation. Cricket’s `tutorial.js` is the model.
- **On-court aids.** A marker for where the incoming ball will land, a timing cue, and after each hit a short word such as early, late or deep. Cricket’s `shotguide.js` and `mistime.js` are the models.
- **Situation hints.** One line that says when to use each shot: topspin to rally, slice when stretched, lob over a net player, drop shot when the opponent is deep.

**Cutscenes**

- Replace the `isoA` and `isoB` player close-ups with Broadcast-distance shots. The player card already carries the name and ranking, so the close-up adds little.
- Check `podium`, `bench`, `crowd` and the changeover scenes with the figure-size test and pull back any that fail. The wide `flyover`, `city` and `orbit` shots stay.

**Figures.** Porting tennis to the shared rig means rebuilding its swings (forehand, backhand, serve, volley, smash, slice) as rig poses. This is the largest single piece of tennis work.

## Baseball

Baseball follows tennis, because it reuses the camera standard and the rig once tennis has proved them.

**Broadcast view**

- Build the default on the existing centre-field `tv` shot, which sits 62 m from the plate and shows the batter at about 310 px. Widen its lens for the windup and tighten for the pitch, as cricket does.
- Keep the existing `track` and `field` shots for batted balls and throws, and add the figure-size test to them.
- Keep `batter` and `pitcher` as the Classic option.
- **Open question:** whether a human can judge a pitch from the centre-field view. Cricket answers this with a wider timing window and an aim guide; baseball needs a prototype and a play test.

**Cutscenes.** Replace `isoBatter` and `isoPitcher`, which show a player at roughly 1,300 to 1,500 px (taller than the screen), with Broadcast-distance shots. Check `bleachers` and `crowd` against the test.

**Figures.** The pitcher’s windup and release, the swing, throws, catches, base running and sliding all become rig poses, with the glove as a prop. With nine fielders and runners on screen, the rig’s low-node tier matters here too. Fielding and baserunning control are not part of this plan; they remain a separate gap in the game.

## Golf

Golf plays well, so its work is visual and presentational. It has no figures, which makes it the one game where the shared rig adds something new instead of replacing something.

- **A golfer and caddie** from the shared rig, with address, backswing and follow-through poses and a reaction to the result.
- **Light and shadow.** The scene has a hemisphere light and a directional sun but no shadow maps, and trees get flat dark blobs. Real shadows from the sun on the golfer, flag and trees, with the sun direction taken from each course’s theme, would change the look most.
- **Ground and water.** The terrain already comes from a height function with a painted texture. Higher-resolution detail, grass variation from the engine’s `turf.js`, and a better water surface are the next steps.
- **Trees and scenery.** More varied trees and a distant backdrop, using the engine’s scenery modules where they fit.
- **Broadcast presentation.** A shot tracer line on the ball in flight, a following camera, a hole overview with yardages, a score bug and a short replay of the shot. The engine’s replay and fx clock apply.
- **Cameras.** The same rule: a Broadcast view that follows the ball from a distance, with the current view as Classic.

Golf has no tutorial need and no known gameplay problem, so it comes last.

## Sequence and gates

Work runs in five phases, and each phase must pass its gate before the next starts. Phases 1 and 2 change no visible game behavior, so they can be checked by tests alone; the visible changes start in phase 3.

*Diagram: Five phases, each ending in a gate, with tennis first (work sequence · 5 phases, 5 gates)*

Diamond: the gate before the next phase. Accent: tennis, the first game to change.\
1 · Camera standard · Figure-size test, shot tables, camera settings · Test runs on all current shots; · cap agreed by eye\
2 · Shared figure rig · Audit, extract from cricket, rig demo scene · Cricket tests and fingerprints · identical after the move\
3 · Tennis · Rig poses, Broadcast serve, cutscenes, tutorial, trainer · All shots pass the size test; · a full match played by hand\
4 · Baseball · Broadcast view, rig poses, cutscenes · Pitching and batting playable · from the Broadcast view\
5 · Golf · Golfer, shadows, tracer, Broadcast camera · Frame rate measured on a real · GPU; look approved by eye

After each game’s phase, publish it with the Pages deployment already set up, so the old and new look can be compared on the live site. Gates that need a person (a full match played, the look approved by eye, frame rate on a real GPU) cannot be checked here and stay with you.

## Status

**Phase 1 (camera standard): built, one gate item open.** Updated Dec 21, 2026.

- **Done:** engine v0.9.0 has `camera/figuresize.js` (`figureHeightPx`, with an optional cap), tested. Each game has a figure-size test that lists every shot and prints a table; all three pin v0.9.0 and run it. No shot and no game behavior was changed.
- **Open:** the cap. The tests report only (`CAP` is `Infinity`) until it is set by eye; then they start to fail on shots over it. This is the gate's "cap agreed by eye".
- **Measured (maths from the shot definitions, 1080p 16:9, not rendered frames):** tennis has 16 shots over twice cricket's main-view size (260 px), led by `isoServe` 2,719 px, `umpire` 1,696, `isoA` 1,171 and `isoB` 1,142; the planned Broadcast serve base `tv` is 185 px. Baseball has 6 over, led by `isoPitcher` 1,503 and `isoBatter` 1,322; `tv` is 434 px, not the 310 px quoted above, because the nearest figure in frame is the pitcher, not the batter. Golf has none over (about 90 to 170 px for a golfer, from the framings in `main.js`, as golf has no named shots).
- **Golf's test copies its framings by hand** from `main.js` and goes stale if the camera code changes.

**Phase 2 (shared figure rig): copied into the engine, not yet extracted from cricket.** Updated Dec 22, 2026. Engine v0.10.0 holds a copy of cricket's figure rig (`figure/rig.js`, `figure/color.js`); cricket is untouched and keeps its own copy, so there is still one rig in two places. Golf is the first game on it. Open from the audit (`docs/Figure rig audit.md`, engine repo): limbs live in the scene rather than under the figure root, there is no real low-node tier (needed before soccer), and the rig's detail and secondary-motion settings are module-level globals. Cricket's fingerprint tool hashes sim logs, so a scene-graph or pixel check of the figures is still needed before cricket moves onto the engine's copy.

**Golf: v0.21.0 (Dec 23, 2026), Release 1.5 done.** R1 (Pro without the guide, a putting bar scaled to the putt, seeded pins, the daily round and the Majors season on all ten courses, Easy as the default) and R2 (the look-test tool, terrain backdrops from this engine's `scenery/terrain.js`, code-drawn trees that sway in the wind, a low putting camera that slides aside on a long putt, the coach line, a grandstand and gallery that cheers when the ball drops, Open Graph tags, haptics) are merged and tagged. Golf still pins engine v0.10.0; no engine change was needed. 118 tests pass, the sim fingerprints match, and every change went through a feature branch, a pull request and all eight CI checks. **Golf is now frozen: bug fixes only until tennis is upgraded.** Open, and only Sego can do them: a hand play test on a phone and a laptop (frame rate on a real GPU, touch feel, vibration, mist and rain on every course, the coach wording, the rivals' strength), and the golfer's face, which looks poor close up and lives in this engine's figure rig (`figure/rig.js`), so fixing it is an engine change and a new tag.

**Tennis: v0.9.0 (Dec 25, 2026).** The camera standard, the shared figure rig, the phone layout, timing aids, venues, splash, menu, replays and commentary are built. An outside review (Dec 24) found that lobbing beat the computer and put release 4 on hold; the lob defence, the shot balance, a floating touch stick and the replay side view are fixed. Left before release 4: the phone setup screen, short cutscenes, recorded sound, venue signatures and laptop polish, and Sego's hand play on a phone and a laptop. The steps are in the tennis repo's `docs/Tennis roadmap.md`.

**Game order changed (Dec 21, 2026): golf first.** Golf goes through release 2 before tennis; the order is golf, then tennis, then a small soccer prototype, with baseball parked apart from obvious bugs. The steps are in the golf repo's `docs/Golf roadmap.md`, which replaces the Golf section above. Golf v0.10.0 (engine v0.10.0) added the golfer, sun shadows, textured ground, photographed skies and time-of-day light; v0.11.0 added a full bag of clubs, a timed second tap (early hooks, late slices) and a putting slope grid; v0.12.0 adds a splash with a course flyover, picture cards, a hole intro, a score bug, a ball tracer and a broadcast camera (the old view stays as Classic). Crowd stands and replays are not built yet. v0.13.0 adds the Majors season: four tournaments against seven computer rivals with leaderboards, standings, saved progress and a save code, Easy/Standard/Pro difficulty, and a fourth course, Magnolia National. Shot shape and spin, a mountain course, an ocean course and sharing the season code with tennis through the engine are not done. Golf's step 2 still lacks varied trees and a backdrop, which wait on a CC0 tree pack. v0.14.0 gives golf a cricket-style splash (animated title over the flyover) and a two-screen menu (home, then a course picker), and starts step 5 with saved records for longest drive and holes in one; closest to the pin, a putting contest, unlocks, a daily streak and a shareable result are not done. v0.15.0 finishes step 5: challenges (closest to the pin, longest drive, putting contest), best score per hole, a daily streak, unlocks (outfits, tracer colours, a course), a copyable result and in-game buttons that follow the game state. The golf roadmap now also lists Release 3, parity with cricket (phones, bug report, CI checks, gamepad, crowd and commentary, replays, weather, more venues). Released as v0.16.0 (step 6 begins): four more golf courses (Sea Cliffs, Alpine Meadows, Palm Cove, Harvest Hollow), landing and cup effects, rain, overcast and mist (look only), tone mapping, a sun glow, distant backdrops, a help and pause panel with a bug report, a tutorial and a settings screen; the phone pass is still owed. Released as v0.17.0: two city courses (a US downtown and a European old town, ten courses in all) with new skyline and old-town backdrops placed ahead of the golfer, less haze, a different course on the splash and the home screen, a celebration after every hole, and `tools/mobile.cjs`, the first phone-pass tool (it found many control overlaps on small phones). Released as v0.18.0: those overlaps are fixed in an emulator (compact landscape and portrait layouts, thumb-sized buttons), the backdrops are lit like cricket's so they no longer look washed out, and the Menu button is readable after the first click; a real phone is still owed. The golf roadmap gains Release 3 (parity with cricket) and a visual polish step. Released as v0.19.0: yards and a left-handed golfer, a colour-blind palette with marks on the timing and power bars, a living sky (drifting clouds, a rippling flag, birds, a plane) and a smoother opening flyover. Released as v0.20.0: backdrops lit and faceted with windows (the play note that they looked like washed-out silhouettes), cricket's screen finish and rim light, the drawn sky blended over the photographed skies, auto quality from frame rate, a sticky Resume on the help panel and `tools/replay.mjs` (replays a pasted bug report). **Decision (Dec 22, 2026): golf is frozen after the step 7 CI checks (smoke, determinism, fingerprints, balance run, phone pass in CI, docs), and the focus then moves to upgrading tennis.** Still owed in golf: a hand play test of v0.16.0 to v0.20.0 on a real phone and GPU, and a clearer sky picture. Third-party assets are now allowed if CC0 and credited (golf's `public/assets/CREDITS.md`); this changes the old "code-drawn only" rule for golf, not for the other games.

**Dec 28, 2026: engine v0.21.0 and v0.22.0, tennis v0.33.0, golf v0.22.0.** The engine gained men's and women's builds, detailed clothes, rolling feet and a back light (0.21), then an opt-in sculpted face and loose fit (0.22). Tennis (reopened for one round) has every venue in its city, a flyover, set breaks, momentum and new players and movement; it does not use the sculpted face. Golf (freeze opened for this release) has a new golfer with the sculpted face and loose fit, and desktop controls. Both games pin engine v0.22.0 and are **frozen: bug fixes only**. Still owed by Sego: a play test of both on a real phone and laptop. Known in tennis: `tools/sceneryhidden.cjs` differs by 1 pixel at Rio on an 844x390 screen.

## Risks and open questions

The main risk is that moving cricket’s rig changes cricket’s behavior without anyone noticing.

- **Cricket regression.** The 714 unit tests will catch much, but the browser determinism and fingerprint tools were removed from the deploy checks and were never run in the engine’s build session. Run them by hand before and after the rig move.
- **Playability at distance.** Timing and aiming from a Broadcast view may be harder, so the timing windows and aim guides need tuning by play.
- **Pose work is large.** Rebuilding tennis swings and baseball pitching, batting and fielding as rig poses is the biggest effort in the plan, and the look of motion cannot be judged without a person watching.
- **The size cap is a judgment.** The test enforces whatever number is chosen; choosing it takes a side-by-side look in a browser.
- **Cost on weak devices.** Better figures and real shadows raise the load, so each needs a quality-tier switch and a real-GPU measurement.

**Open questions**

- Should Classic stay in every game for good, or be dropped once Broadcast is liked?
- How much rally help should be on by default for a new player, and how much should only appear in the trainer?
- Should golf’s shot tracer and replay come before or after its golfer figure?
