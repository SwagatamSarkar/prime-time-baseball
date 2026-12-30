# Prime Time Baseball: flagship plan v2

**Kept for the record:** the plan as written on Dec 27 and 28. The current state is in [HANDOFF.md](../HANDOFF.md) and the order of work in [the roadmap](Baseball%20roadmap.md).

Dec 27, 2026 · @Swagatam Sarkar

Baseball gets play, depth, figures and sound, then freezes. Full figure work starts only after you approve a sample in the match view. This replaces the Dec 25 plan.

## What changed (updated Dec 28)

The engine is now v0.22.0, while baseball still pins v0.11.0 with box-and-cylinder figures. Tennis reopened for one round, used the new engine for players, movement, light and scenery, and is frozen again. Golf did the same for its golfer. You have not yet play-tested either on real devices.

| New in the engine or tennis | What it means for baseball |
| --- | --- |
| Men’s and women’s builds, loose fit with long trousers | Real baseball uniforms on the smooth body |
| Sculpted face and shaped cap (golf uses them) | Try on pitcher and batter, where cameras come close |
| Rolling feet, back light | Better strides and figures that stand out |
| Replays now record the smooth body | Replays work, at 10 more nodes per figure |
| Tennis planted feet: sliding fell from 4.5% to 0.4% of frames | Reuse the approach, and measure it the same way |
| Tennis scenery in every venue | A working example for ballparks |

| Tennis showed | Baseball will |
| --- | --- |
| Visual passes gave shrinking gains in the match view | Judge one figure sample in the match view before building the rest |
| The smoother player body made little difference at match distance | Judge size, proportions, shadows and motion together |
| A camera zoomed out to show scenery hurt play | Choose cameras for play; add scenery without moving gameplay cameras |
| Cutscenes were removed | Build none |
| A phone frame-rate budget was never set | Set it on your phone in step 1 |

Your decisions today: fix figures, cameras, controls and depth; add pitching changes, steals, bunts and pinch hitters; add signature stadiums and backdrops; stop after play, figures, stadiums and sound.

## Steps in order

Each step ends at a gate, and the next one waits for it. Simulation changes come before the full pose work, because bunts and steals need their own poses.

| Step | Work | Gate |
| --- | --- | --- |
| 1. Foundations | Engine v0.11.0 to v0.22.0; detailed CI with one required gate for fast merges; handoff and roadmap docs; phone frame-rate reading; then a rules engine (modern MLB, simplified) with a plain-English guide, in-game explanations and suggested plays; MLB and Triple-A rule profiles; a new Triple-A club, the Charlotte Aviators | Checks pass; you confirm the game still plays and approve the rules gap report |
| 2. Figure sample | New pitcher and batter only, with delivery and swing, behind a `?rig=new` switch | You approve it on your phone |
| 3. Cameras and controls | Broadcast view made playable; touch layout | You pitch and bat a full inning on phone and laptop |
| 4. Depth | Pitching changes, then steals and bunts, then pinch hitters; smarter opponent; balance | Balance targets met; you play 9 innings |
| 5. All figures | Fielders, runners, catcher, umpire and every pose | Frame-rate budget held; plays read clearly |
| 6. Sound and calls | Recorded CC0 sounds, crowd reactions, umpire calls, ball trace in replays | You approve by ear |
| 7. Freeze | Your play test plus one friend’s | All freeze tests pass |

If the step 2 sample fails, stop and choose: more engine rig work, or accept tennis-level figures. Do not start step 5 without that answer.

## Play and depth

The aim is that each at-bat poses a new problem and late innings force real choices.

- **Pitching changes:** a bullpen per team, fatigue from pitch count, and an AI manager.
- **Steals and bunts:** one call button each. This touches the live-play code and carries the most balance risk.
- **Pinch hitters:** a small bench and a lineup screen.
- **Smarter opponent:** the AI pitcher tracks what you hit, and the AI batter tracks what you throw.
- **Timing feel:** show early, late or good after each swing; widen the window in Broadcast only if play shows the need.

| Balance measure | Baseball now | Target (MLB 2026) |
| --- | --- | --- |
| Runs per team per game | 2.87 | 4.48 |
| Strikeouts per plate appearance | 17.1% | 22.1% |
| Walks per plate appearance | 5.8% | 8.9% |
| Home runs per plate appearance | 2.1% | 3.0% |

Current values come from 30 computer-versus-computer games run on Dec 25. Targets are from [Vertize Sports](https://vertizesports.com/blog/mlb-strikeouts-by-season). Treat them as guides: a fun game may sit slightly off.

Record new baselines after each simulation change, one change per pull request.

## Figures, cameras, controls and sound

**Figures**

- Move to the engine’s shared rig, using tennis’s `rigfigures.js` as the template.
- Drive poses by hand, foot and hip positions over time: delivery, load and swing first.
- Use full detail for pitcher, batter and catcher, and lighter levels for everyone else.
- Sample the smooth body with the loose fit, sculpted face, cap and back light, beside today’s classic body.

**Cameras**

- The centre-field pitch view sits 62 m from the plate. Test it on a phone first.
- Replace the two very close strikeout and walk shots with mid-distance ones.
- Fielding views must keep the ball and the nearest fielder easy to see.

**Phone controls**

- Drag to aim, one large swing or pitch button, buttons at least 44 px.
- Buttons must work while another thumb is aiming.
- Portrait layout fills the screen with play; commentary and score never cover a player.

**Sound and calls**

- Recorded CC0 bat, mitt, glove and crowd sounds, with synthesised sounds as fallback.
- This needs baseball’s no third-party assets rule changed, with every file credited.

## Stadiums and backdrops

This comes after step 5 and before sound. It is very achievable, because every park already has a skyline type, the engine has scenery and stadium modules, and tennis shows how to use them.

1. Build the Charlotte Aviators’ park as the sample: wall, stands, scoreboard, lights, skyline and one landmark.
2. You approve it on your phone, with frame rate held.
3. Do the other parks in batches of three to four.

Backdrops show mainly in the batting, fielding and fly-over views.

## Upgrading the shared rig

Animation is the gap, more than mesh detail. The body now has most of what baseball needs. Pose blending and planted feet still live in the games, so baseball should move them into the engine.

| Priority | Work |
| --- | --- |
| 1 | Pose blending, turn easing, planted feet, weight shift and per-player habits, from tennis v0.33.0 and cricket |
| 2 | Figure size on screen |
| 3 | Tone mapping, rim light and shadows |
| 4 | Caps, helmet, gloves, bat and kit trim |
| 5 | Finer meshes, for replays and close views |

Engine changes only add, under a new tag, so frozen games are unaffected.

## Freeze test and backlog

Baseball freezes when all of these hold on phone and laptop:

- [ ] A new player pitches and bats a full inning unaided.
- [ ] Pitchers, batters and fielders read as people in every view.
- [ ] You face at least one real bullpen, steal or bunt decision in a game.
- [ ] Balance checks are close to target.
- [ ] Frame rate holds on your phone.
- [ ] Contact, catches and crowd sound right to you.

**Backlog, not planned:** season mode, Home Run Derby, practice cage, records and challenges, controlled fielding, cutscenes, full commentary and replay charts.

**Working rules:** one branch and pull request per step, merged when checks pass. Engine changes go through the engine repo and a new tag. Cricket, golf and tennis stay frozen apart from bug fixes.
