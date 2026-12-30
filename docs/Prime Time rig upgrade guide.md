# Upgrading the shared figure rig: detail and animation

**Kept for the record:** advice written on Dec 28, before the figures were built. The current state is in [HANDOFF.md](../HANDOFF.md) and the order of work in [the roadmap](Baseball%20roadmap.md).

Based on reading the engine's `figure/rig.js` and `figure/body.js`, cricket's `src/players/`, and
tennis's notes. Updated Dec 28, 2026 for engine v0.22.0. Code and docs only; nothing was judged on screen.

## The main finding
The shared rig started as a copy of cricket's humanoid and tennis's comparison (slice 2.1e) found it
is now ahead on body detail: face, limbs, shorts, level of detail. So more mesh detail is unlikely to
close the gap. Spend the effort in this order.

| Order | Area | Why |
| --- | --- | --- |
| 1 | Animation | Pose blending and planted feet still live in the games, not the engine |
| 2 | Size on screen | Tennis's smoother body made little difference at match distance |
| 3 | Light and shadow | Cricket uses tone mapping, soft sun shadows and a warm rim light |
| 4 | Kit, props, silhouette | Caps, gloves and trim read at distance; faces do not |
| 5 | Mesh detail | Matters in replays and close views only |

## New in engine 0.20.0 to 0.22.0 (all opt-in)
| Feature | Use in baseball |
| --- | --- |
| `build: 'smooth'` (one skinned surface) | All players, if the sample passes |
| `figure: 'man' \| 'woman'` | Body proportions |
| `fit: 'loose'` with long legwear and sleeves | Baseball uniforms |
| `face: 'sculpted'`, shaped cap, `eyes` | Pitcher and batter |
| `update({ shoeR, shoeL })` | Heel and toe roll in strides and runs |
| `setBackLight` | Separates players from the stands |
| Replay records smooth-body bones | 10 more nodes a figure: measure with a full field |

Body meshing took about 0.35 s on an Apple M2 (v0.21 changelog), then is shared. Not verified on a phone.

## Tennis v0.33.0: the closest example
`gait.js` keeps a planted foot in place, a change of pose carries momentum instead of cross-fading,
feet roll heel to toe, arms swing with legs and weight moves through a stroke. `tools/motion.mjs`
measures it: planted feet sliding fell from 4.5% to 0.4% of frames, hip jolts from 91 to about 20 a
minute. Hands still jump in fast swings, which a bat will also test.

## Animation: what to take from cricket (`animation.js`)
| Technique | What it does | For baseball |
| --- | --- | --- |
| Pose blender (`makeBlender`) | Fades from the last pose over about 0.18 s, so mode changes do not jump | Every figure. Move to the engine |
| Turn easing (`makeTurnEase`) | Limits how fast a figure spins round | Fielders and runners. Move to the engine |
| Planted front foot (`rootEase`) | Slows the run into the stride so the foot does not skate | Pitcher's stride |
| Footwork and weight | Hips, lean and back toe follow the shot | Batter's load, stride and hip turn |
| Per-action parameter sets (`ACT`) | One delivery function, several styles | Overhand, three-quarter, sidearm pitchers |
| Traits from the name (`traits.js`) | Stable stance, follow-through and habits per player | Batting stances and celebrations |
| Secondary motion | Torso lag, head nod, shirt hem | Already in the rig: keep it on |
| Idle life | Breathing and weight shifts | Nine fielders must not stand like statues |

## How to build one motion
1. Name the key positions. Pitch: set, leg lift, stride, arm cocked, release, follow-through.
   Swing: stance, load, stride, contact, extension, finish.
2. For each, set hips (height, shift), torso (turn, lean), both hands and both feet.
3. Ease between keys. Fast into contact and release, slow out of them.
4. Order the movement: foot, then hips, then torso, then hands. All at once looks wooden.
5. Tie contact and release to the sim's own times. The view follows the sim, never the reverse.
6. Check a frame strip, then motion at phone size. A still cannot show timing.

## Engine changes
- Move planted feet, momentum carry, turn ease and pose blending into `figure/`.
- Add props: batting helmet, fielding glove, catcher's mitt and gear, bat (a cap already exists).
- Add pose tests: no NaN, hands on the bat, planted feet do not slide, limbs within reach.
- Use levels of detail: full for pitcher, batter and catcher; lighter for the rest.
- Additive changes and a new tag. Frozen games keep their pinned version.

## Judge the sample by
- At phone size, can you tell a pitch from a throw, and a swing from a take?
- Do feet stay planted and hands stay on the bat?
- Does it hold up beside cricket at the same figure height?
- Does frame rate hold with a full field?
