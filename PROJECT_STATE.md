# Project state: Prime Time Baseball

Dec 30, 2026, version 0.35.0, engine v0.24.0. Live: https://swagatamsarkar.github.io/prime-time-baseball/

## Code
The layout is in `QUICKSTART.md`. The sim is pure and seeded; `src/rules/` alone decides outs, runs and the count; a park built to its own plan is in `src/parks/`.

## Built
Pitching changes (three relievers a club, pitchers who tire, a computer manager). Pinch hitters (three bench bats a club). Bunts (a sacrifice or for a hit). Stolen bases and pickoffs, with a slide or a dive into the base on those plays (not yet on batted balls). Modern MLB rules (simplified) in `src/rules/`, a "why" line for surprising calls, suggested plays and a rules guide. Full 3 or 9 inning games (you pitch and bat; fielding and running are automatic), 30 parks, each with its own view (Charlotte's, San Francisco's and Chicago's built to their own plans, the other 27 from recipes), 30 clubs, day, dusk and night, four kinds of weather, TV presentation, replays, daily game and share links.

Every player is on the shared rig with the smooth body, with a Graphics setting for how finely. A broadcast camera behind the plate, tone mapping, sun shadows, ad boards and stepped stands, a field radar, drag-to-aim touch controls and a phone layout with no listed faults. Batting help (control hints, a swing timing ring, swing feedback), momentum and pressure on the score bug, and a menu with a matchup card.

16 national teams, a tour series, an 8-nation knockout and a World Cup (`src/modes/`, `src/nations.js`). A splash, home tiles, match setup, a ballpark picker with a fly-down map (`src/menu.js`, `src/menuinfo.js`).

A guided first at-bat, batting practice, challenges (`src/modes/`), charts (`src/charts.js`), plain-words help (`src/plain.js`), record and badges (`src/progress.js`).

Sound drawn in code (`src/audio.js`): umpire shouts, bat and glove, crowd voices, organ tunes, an announcer setting.

## Not built
Pinch runners, full plans of their own for the 27 recipe parks, recorded sound.

## Known faults
- Players are small in the after-hit view, and the new figures are thinner than the old ones there. A deep fly can leave the top of the picture (a ring marks it at the edge).
- Phone frame rate at 0.17.0: 30 fps, worst 34 ms, low quality, 181 draws.
- The catcher can hide a low pitch as it arrives; the zone and ring are drawn over them.
- In the broadcast view a scoreboard can be partly behind the score bug (Crown Field, Bayfront) or above the top of the picture (the bigger parks drawn from their numbers).
- The recipe parks share landmark shapes, so some look alike; the landmarks at Arroyo, Limestone, Foothill, Riverbend, Songbird, Capitol Mill and Rosewood are faint. On an upright phone the score bar covers the tops of landmarks.
- R does nothing until a ball has been put in play.
- In portrait the strike zone is small while pitching: aim by the ring and the pitch tracker.
- The computer against itself meets the flagship targets (0.28.0: 4.55 runs per team per 9 innings, strikeouts 21.7%, walks 9.1%, home runs 3.2%). A person's results depend on the difficulty (`node tools/difficulty.mjs`).

- A left-handed pitcher is drawn throwing right-handed.
- Inside-the-park home runs and errors are far more common than in real baseball.

- At the other two- and three-deck parks the home run camera may sit under a stand, as it did at Charlotte.

## Never verified
A real phone or laptop GPU, touch controls with real thumbs. (Sound was approved by ear on Dec 30.)
