# Figure sample (step 3): one pitcher and one batter

Built Dec 28, 2026, at 0.15.0 on engine v0.23.0. **Approved by the owner, Dec 28, with the smooth body**, which is the default from 0.16.0. The other figures follow in step 6. The notes below are as at 0.15.0.

## Look at it
- https://swagatamsarkar.github.io/prime-time-baseball/?rig=new&fps=1 : the shared rig with the smooth body.
- `?rig=parts&fps=1` : the same rig and moves with the stacked-part body.
- From 0.16.0, no option gives the smooth body and `?rig=old` the earlier figures.

Judge it by (from the rig guide): at phone size can you tell a pitch from a throw and a swing from a take; do feet stay planted and hands stay on the bat; does it hold up beside cricket at the same figure height; does the frame rate hold with a full field.

## What differed from cricket before this step
1. A box for a torso, with no shoulders.
2. Arms were floating cylinders with no hands, elbows or knees.
3. The bat was not in the hands and sat behind the head.
4. A bare sphere for a head, with no face.
5. Two colours of kit, with no collar, belt or trim.
6. No contact shadow.
7. Flat light; cricket has tone mapping and a rim light.
8. The delivery was mostly a shoulder turn, with no stride or hips-then-shoulders order, and poses snapped between modes.

## What the sample does
- Pitcher: set, leg lift, stride, arm cocked, release at the sim's own moment, follow-through, back foot down, ready. A separate, shorter throw for fielding.
- Batter: stance, load, a swing whose sweet spot meets the ball, follow-through. A take loads and holds.
- Smooth body, loose fit, long trousers, sculpted face, cap or batting helmet, glove, rim light.
- View only: determinism and fingerprints are unchanged.

## Motion (`node tools/motion.mjs`, 8.5 minutes of computer play)
| Measure | Value |
|---|---|
| Planted-foot slide, 95th percentile | 0.01 m/s |
| Frames with a planted foot sliding over 0.5 m/s | 1.27% (tennis 0.4%, tennis limit 1.5%) |
| Hip jolts (over 1.5 m/s in a frame) | 18.8 a minute (tennis about 20) |
| Hand jumps (over 9 m/s) | 19.1 a minute |
| Foot jumps (over 7 m/s) | 29.2 a minute |
| Hands off the bat | 99th percentile 0.00 m, worst 0.05 m |

A pitch and a stride are fast on purpose, so the hand and foot jump counts include real movement.

## Cost (`node tools/figurecost.cjs`, 844x390 at 2x, field camera, Mac GPU)
"Full field" is 14 figures (9 fielders, batter, 3 runners, umpire), with replay recording.

| Figures | Draw calls | Triangles | Draw ms | Pose ms | Record ms | Replay buffer |
|---|---|---|---|---|---|---|
| Today | 157 | 58,878 | 2.98 | 0.02 | 0.02 | 15.8 MB |
| Sample, smooth (2) | 164 | 131,110 | 3.18 | 0.12 | 0.02 | 22.3 MB |
| Sample, parts (2) | 232 | 78,862 | 2.69 | 0.05 | 0.01 | 20.8 MB |
| Full field, smooth | 254 | 566,526 | 4.40 | 0.33 | 0.03 | 73 MB |
| Full field, parts | 730 | 200,790 | 3.88 | 0.28 | 0.02 | 62.5 MB |

With the CPU slowed 4 times, the full field takes 5.88 ms to draw and 1.42 ms to pose (smooth), or 7.05 and 1.16 ms (parts).

First build, smooth: 449 ms for the first figure (1,749 ms at 4x), then 8 and 6 ms. Parts: 13 ms (49 ms at 4x).

## Height on a phone (CSS px, TV camera)
Landscape: pitcher 190, batter 135. Portrait: pitcher 88, batter 62.

## Weak points seen in the frames
- In a deep lunge the loose trousers stretch and fold oddly between the legs.
- The shoulders look lumpy from some angles.
- The TV camera cuts to tracking about two frames after the swing starts, so contact and follow-through are barely seen in play (camera work is step 4).
- The face cannot be read at phone size in the TV view.
- The batter-runner, catcher, fielders and umpire are still the old figures, so the two styles stand side by side.

## Not verified
A real phone or phone GPU, including the frame rate and the first-build delay; how the motion looks by eye on a device; touch.
