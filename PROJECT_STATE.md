# Project state: Prime Time Baseball

Dec 31, 2026, version 0.40.2, engine v0.24.0. Live: https://swagatamsarkar.github.io/prime-time-baseball/

## Code
The layout is in `QUICKSTART.md`. The sim is pure and seeded; `src/rules/` alone decides outs, runs and the count; a park built to its own plan is in `src/parks/`.

## Built
The Prime Time Games intro over the title screen (0.39.0, `src/intro.js`). Pitching changes (three relievers a club, pitchers who tire, a computer manager). Pinch hitters (three bench bats a club). Bunts (a sacrifice or for a hit). Stolen bases and pickoffs, with a slide or a dive into the base on those plays (not yet on batted balls). Modern MLB rules (simplified) in `src/rules/`, a "why" line for surprising calls, suggested plays and a rules guide. Full 3 or 9 inning games (you pitch and bat; fielding and running are automatic), 30 parks, each with its own view (Charlotte's, San Francisco's and Chicago's built to their own plans, the other 27 from recipes), 30 clubs, day, dusk and night (changeable during a game), clear, overcast or rain (no fog or haze), TV presentation, replays, daily game and share links.

Every player is on the shared rig with the smooth body, with a Graphics setting for how finely. A broadcast camera behind the plate, tone mapping, sun shadows, ad boards and stepped stands, a field radar, drag-to-aim touch controls and a phone layout with no listed faults. Batting help (control hints, a swing timing ring, swing feedback), momentum and pressure on the score bug, and a menu with a matchup card.

16 national teams, a tour series, an 8-nation knockout and a World Cup (`src/modes/`, `src/nations.js`). A splash, home tiles, match setup, a ballpark picker with a fly-down map (`src/menu.js`, `src/menuinfo.js`).

Between half innings, a TV-style break (0.40.0, `halfScene` in `src/main.js`, figures from `src/halftime.js`): score card, then the pitcher warming up with who is due up. Sim inning (`src/modes/siminning.js`): the rest of a half-inning played by the computer. A guided first at-bat, batting practice, challenges (`src/modes/`), charts (`src/charts.js`), plain-words help (`src/plain.js`), record and badges (`src/progress.js`).

Sound drawn in code (`src/audio.js`): umpire shouts, bat and glove, crowd voices, organ tunes, an announcer setting.

## Not built
Pinch runners, full plans of their own for the 27 recipe parks, recorded sound.

## Known faults
- Players are still small in the after-hit view on an upright phone. A deep fly can leave the top of the picture (a ring marks it at the edge).
- Phone frame rate at 0.17.0: 30 fps, worst 34 ms, low quality, 181 draws.
- The catcher still stands in front of the strike zone behind the plate, most in the gameplay camera; a low pitch shows through them as a faint ball, and in that camera it ends below the picture.
- In the broadcast view a scoreboard can be partly behind the score bug (Crown Field, Bayfront) or above the top of the picture (the bigger parks drawn from their numbers).
- The recipe parks share landmark shapes, so some look alike. On an upright phone the score bar covers the tops of landmarks.
- R does nothing until a ball has been put in play.
- In portrait the strike zone is small while pitching: aim by the ring and the pitch tracker.
- The computer against itself meets the flagship targets (0.40.1: 4.29 runs per team per 9 innings, strikeouts 22.0%, walks 8.9%, home runs 2.8%, doubles 4.7%, triples 0.4%). A person's results depend on the difficulty (`node tools/difficulty.mjs`).

## Never verified
A real phone or laptop GPU, touch controls with real thumbs. (Sound was approved by ear on Dec 30.)
