# Project state: Prime Time Baseball

Dec 28, 2026, version 0.21.0, engine v0.23.0. Live: https://swagatamsarkar.github.io/prime-time-baseball/

## Built
Modern MLB rules (simplified) in `src/rules/`, a "why" line for surprising calls, suggested plays and a rules guide. Full 3 or 9 inning games (you pitch and bat; fielding and running are automatic), 15 parks, 15 clubs, day, dusk and night, four kinds of weather, TV presentation, replays, daily game and share links.

The pitcher, batter and catcher are on the shared rig with the smooth body. A raised pitching camera, a field radar, drag-to-aim touch controls and a phone layout with no listed faults. Batting help (control hints, a swing timing ring, swing feedback), momentum and pressure on the score bug, and a menu with a matchup card.

## Not built
Playable pitching changes, steals, bunts, pinch hitters, the shared rig for all figures, signature stadiums, recorded sound.

## Known faults
- Players are small in the after-hit view, and fielders and runners are still the old figures. A deep fly can leave the top of the picture (a ring marks it at the edge).
- PITCH did not answer on the owner's phone after turning it to upright. Hardened in 0.18.0; not reproduced, so not confirmed fixed.
- Phone frame rate at 0.17.0: 30 fps, worst 34 ms, low quality, 181 draws.
- R does nothing until a ball has been put in play.
- The pitcher, batter and catcher use the new figures; everyone else (including the batter once he runs) uses the old ones until step 6.
- In portrait the strike zone is small while pitching: aim by the ring and the pitch tracker.
- Balance is low against real baseball: strikeouts 9.5% and walks 4.35% (4.78 runs per team per 9 innings and home runs 3.68% are near or above it), no hit batters in 30 games.

- Inside-the-park home runs and errors are far more common than in real baseball.

## Never verified
A real phone or laptop GPU, audio by ear, touch controls with real thumbs.
