# Baseball roadmap

The order of the flagship upgrade. Scope and reasons are in `Prime Time Baseball flagship plan v2.md`; the session prompts are in `Prime Time Baseball Claude Code prompts.md`. Where the plan's step table differs, this order is the one followed.

Scope: figures, cameras, phone controls, depth (pitching changes, steals, bunts, pinch hitters), stadiums and backdrops, and sound, then freeze. No season mode, new modes or cutscenes.

| Step | Work | Gate | Status |
|---|---|---|---|
| 1 | Foundations and CI: engine v0.22.0, test tools, one required check, frame-rate readout | CI green; phone frame rate reported | Built; phone reading owed |
| 2 | Rules engine; Charlotte Aviators | Rules gap report approved; game still plays | Done, Dec 28 (the club is the Charlotte Lynxes) |
| 3 | One pitcher and batter figure sample behind `?rig=new` | Approved on a phone | Built, Dec 28; verdict owed (`Figure sample.md`) |
| 4 | Cameras and phone controls | A full inning pitched and batted on phone and laptop | |
| 5 | Depth | Balance targets met; 9 innings played | |
| 6 | All figures | Frame rate held | |
| 7 | Stadiums and backdrops, Charlotte first | First park approved | |
| 8 | Sound and calls | Approved by ear | |
| 9 | Freeze | Play test by the owner and a friend | |

If the step 3 sample fails, stop and choose between more engine rig work and tennis-level figures.

## Noted for later steps
- Step 2: adding a club changes daily games, which pick teams by the length of the team list. Keep the daily pool to the original 14.
- Step 4: fix the blocked side replay camera, the REPLAY tag over the buttons and the phone faults in `tools/mobile.known.json`.
- Step 8: recorded CC0 sounds need the no third-party assets rule in `CLAUDE.md` changed, with every file credited.
