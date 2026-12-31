# Baseball roadmap

The order of the flagship upgrade. Scope and reasons are in `Prime Time Baseball flagship plan v2.md`; the session prompts are in `Prime Time Baseball Claude Code prompts.md`. Where the plan's step table differs, this order is the one followed.

Scope: figures, cameras, phone controls, depth (pitching changes, steals, bunts, pinch hitters), stadiums and backdrops, and sound, then freeze. No season mode, new modes or cutscenes.

**Changed in 0.32.0:** the owner asked for international play (series, knockout, World Cup), 30 clubs and parks, a new menu, TV graphics and a centre-field camera option. Those are built, and 0.33.0 added help for new players, batting practice, charts, challenges, a record and a new fly-over. A season mode is still not planned.

**Changed in 0.41.0:** before the play test, the owner asked for each venue to show its own city's landmarks (`src/parks/landmarks.js`).

**Changed in 0.37.0 and 0.38.0:** the owner asked for Sim inning and for changing the time of day during a game. Before step 9 come a new logo (done, 0.38.1), a more TV-like between-innings break and the small known faults (`HANDOFF.md`).

| Step | Work | Gate | Status |
|---|---|---|---|
| 1 | Foundations and CI: engine v0.22.0, test tools, one required check, frame-rate readout | CI green; phone frame rate reported | Done, Dec 28: 30 fps on the phone (worst 34 ms) |
| 2 | Rules engine; Charlotte Aviators | Rules gap report approved; game still plays | Done, Dec 28 (the club is the Charlotte Lynxes) |
| 3 | One pitcher and batter figure sample behind `?rig=new` | Approved on a phone | Approved, Dec 28, smooth body |
| 4 | Cameras and phone controls | A full inning pitched and batted on phone and laptop | Built, Dec 28; the inning on phone and laptop owed |
| 5 | Depth | Balance targets met; 9 innings played | Built, Dec 29 (0.28.0), balance met; the 9 innings owed |
| 6 | All figures | Frame rate held | Built, Dec 29 (0.22.0); phone frame rate owed |
| 7 | Stadiums and backdrops, Charlotte first | First park approved | Done, Dec 30: Charlotte (0.29.0), Bayfront and Northside (0.31.0), the other 27 from recipes (0.34.0) |
| 8 | Sound and calls | Approved by ear | Done, Dec 30 (0.35.0) |
| 9 | Freeze | Play test by the owner and a friend | |

If the step 3 sample fails, stop and choose between more engine rig work and tennis-level figures.

## Nice to have, after the freeze
Decided by the owner on Dec 30: not before the freeze.
- **Pinch runners:** a faster player from the bench replaces a runner. The rules engine handles it; the button, the computer's choice and probably a fast bench player are missing.
- **Wild pitches and passed balls:** a pitch gets past the catcher and runners move up. The rules engine handles it; when it happens, the loose ball, the catcher's chase, the camera and new balance baselines are missing.

## Noted for later steps
- Step 2: adding a club changes daily games, which pick teams by the length of the team list. Keep the daily pool to the original 14.
- Step 8: recorded CC0 sounds need the no third-party assets rule in `CLAUDE.md` changed, with every file credited.
