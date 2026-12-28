# Project state: Prime Time Baseball

Dec 28, 2026, version 0.10.0, engine v0.22.0. Live: https://swagatamsarkar.github.io/prime-time-baseball/

## Built
Full 3 or 9 inning games (you pitch and bat; fielding and running are automatic), 14 parks, 14 clubs, day, dusk and night, four kinds of weather, TV presentation, replays, daily game and share links.

## Not built
Pitching changes, steals, bunts, pinch hitters, the shared figure rig, signature stadiums, recorded sound.

## Known faults
- Phone layout: in a game, the pitch buttons, tool buttons, caption and main button overlap; tool buttons and menu selects are under 44 px (`tools/mobile.known.json`).
- R does nothing until a ball has been put in play.
- The side replay camera is largely blocked by a dark surface (seen at the home park at night).
- The REPLAY tag overlaps the Sound and Menu buttons.
- Balance is low against real baseball: 2.45 runs per team per 9 innings, strikeouts 16.9%, walks 5.95%, home runs 1.59%, no hit batters in 30 games.

## Never verified
A real phone or laptop GPU, audio by ear, touch controls.
