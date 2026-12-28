# Project state: Prime Time Baseball

Dec 28, 2026, version 0.13.0, engine v0.22.0. Live: https://swagatamsarkar.github.io/prime-time-baseball/

## Built
Full 3 or 9 inning games (you pitch and bat; fielding and running are automatic), 14 parks, 14 clubs, day, dusk and night, four kinds of weather, TV presentation, replays, daily game and share links.

## Not built
Pitching changes, steals, bunts, pinch hitters, the shared figure rig, signature stadiums, recorded sound.

## Known faults
- Phone layout: in a game, the pitch buttons, tool buttons, caption and main button overlap; tool buttons and menu selects are under 44 px (`tools/mobile.known.json`).
- R does nothing until a ball has been put in play.
- The side replay camera is largely blocked by a dark surface (seen at the home park at night).
- The REPLAY tag overlaps the Sound and Menu buttons.
- Balance is low against real baseball: 2.32 runs per team per 9 innings, strikeouts 21.93%, walks 5.33%, home runs 2.23%, no hit batters in 30 games.

## Never verified
A real phone or laptop GPU, audio by ear, touch controls.
