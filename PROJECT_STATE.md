# Project state: Prime Time Baseball

Dec 28, 2026, version 0.15.0, engine v0.23.0. Live: https://swagatamsarkar.github.io/prime-time-baseball/

## Built
Modern MLB rules (simplified) in `src/rules/`, a "why" line for surprising calls, suggested plays and a rules guide. Full 3 or 9 inning games (you pitch and bat; fielding and running are automatic), 15 parks, 15 clubs, day, dusk and night, four kinds of weather, TV presentation, replays, daily game and share links.

A figure sample (pitcher and batter on the shared rig) behind `?rig=new`, awaiting the owner's verdict.

## Not built
Playable pitching changes, steals, bunts, pinch hitters, the shared rig for all figures, signature stadiums, recorded sound.

## Known faults
- Phone layout: in a game, the tool buttons, caption and main button overlap; tool buttons and menu selects are under 44 px (`tools/mobile.known.json`).
- Figures can be missing if Play is pressed within a fraction of a second of the page loading (seen in a scripted capture).
- R does nothing until a ball has been put in play.
- The side replay camera is largely blocked by a dark surface (seen at the home park at night).
- The REPLAY tag overlaps the Sound and Menu buttons.
- Balance is low against real baseball: 2.32 runs per team per 9 innings, strikeouts 21.93%, walks 5.33%, home runs 2.23%, no hit batters in 30 games.

- Inside-the-park home runs and errors are far more common than in real baseball.

## Never verified
A real phone or laptop GPU, audio by ear, touch controls.
