# Prime Time Baseball v0.29.0

![Prime Time Baseball: baseball in your browser, presented like a TV broadcast](docs/banner.jpg)

**Play it now:** https://swagatamsarkar.github.io/prime-time-baseball/ (keyboard and mouse, or touch on a phone held either way)

**Baseball in your browser, presented like a TV broadcast.** A stylized 3D arcade game (Three.js + Vite): you pitch and bat, fielding and running are automatic. Fifteen clubs, fifteen parks in real American cities, and modern MLB rules (simplified). Nothing to install, no account, nothing sent anywhere. All clubs, parks and players are fictional.

| | |
| --- | --- |
| ![Uptown Charlotte beyond Crown Field at dusk](docs/screenshots/crown-dusk.jpg) | ![The same skyline at night, with lit windows](docs/screenshots/crown-night.jpg) |
| Crown Field, Charlotte, at dusk | The same view at night |
| ![Batting, from the closer camera](docs/screenshots/batting.jpg) | ![Pitching, from the broadcast camera](docs/screenshots/pitching.jpg) |
| Batting, on the closer camera | Pitching, on the broadcast camera |

| | |
| --- | --- |
| ![Batting on a phone held upright](docs/screenshots/phone-batting.jpg) | ![Pitching on a phone held upright](docs/screenshots/phone-pitching.jpg) |
| Batting on a phone | Pitching on a phone |

![The home screen: the matchup, length, difficulty and side](docs/screenshots/menu.jpg)

## Highlights

### Play
- **Pitching:** up to four pitches (fastball, slider, curveball, changeup), aim, and a release meter.
- **Batting:** put the ring on the ball and press just before it arrives. A white ring closes at the moment to swing, and you are told whether you were early or late, high or low.
- **Decisions that matter late:** pitching changes from a bullpen of three, pitchers who tire, pinch hitters, stolen bases, pickoffs, bunts and intentional walks.
- **Modern rules, simplified:** force outs and tag-ups, infield fly, dropped third strike, foul tips, sacrifice flies, double and triple plays, errors and fielder's choice, walk-offs and the extra-inning runner ([rules guide](docs/Baseball%20rules%20guide.md)). Surprising calls get a line saying why.
- **A computer opponent** that picks pitches, swings, changes pitchers and sends up pinch hitters.

### Modes
- Games of **3 or 9 innings** on four difficulties: Rookie, Pro, All-Star and Legend.
- **Play ball** against the computer as home or away, **two players** on one device, or **watch a game**.
- **Daily game** (the same for everyone on a given day), **Surprise me**, and **share links** that open the same game.

### Atmosphere
- **TV presentation:** opening fly-over, player cards, score bug with momentum and pressure, pitch tracker, field radar, cameras that follow the ball and replays.
- **Day, dusk and night**, with clear, overcast, rain or fog.
- **Crown Field, Charlotte:** the first park built to its own plan, with a line-score board and Uptown beyond the outfield. On High on a computer it has a depth of field. The other fourteen parks have their own walls, colours and city backdrops.

### Made from code
- Players, parks, crowd, skylines and sound are drawn or synthesised in code. No third-party model, picture or recording ships ([asset manifest](ASSET_MANIFEST.md)).
- Every game is seeded and replays exactly.

## How to bat
Put the gold ring on the ball and press **just before** it arrives: the bat takes 0.15 s to get there. The white ring closes and turns green at the right moment. Aim a little under the ball to lift it. If it is still hard, pick Rookie (a wider aim circle and more time), or "Timing assist" under Batting in the settings.

## Controls
| Key | Does |
| --- | --- |
| Space or click | pitch (again to release) and swing |
| 1 to 4 | choose a pitch |
| I | intentional walk (when you pitch) |
| G | steal a base on the next pitch (when you bat with a runner on) |
| B | bunt, and again to pull back (when you bat) |
| H | pinch hitter: late in the game, before the batter's first pitch (when you bat) |
| T | throw over to the runner (when you pitch; twice a batter) |
| N | bullpen: change pitcher (when you pitch; after three batters) |
| Mouse, arrows or drag | aim |
| C | change camera |
| R | replay the last ball in play |
| M | sound on or off |
| Esc or P | pause |

On a phone, drag anywhere to aim and press the big button with the other thumb. STEAL, BUNT, PINCH HIT and BULLPEN appear when they are allowed.

## Parks
| Level | Parks |
| --- | --- |
| Major League | Bayfront Park (San Francisco), Northside Grounds (Chicago), Gateway Field (St. Louis), Midtown Yard (New York), Peachtree Park (Atlanta), Summit Field (Denver), Sonoran Park (Phoenix), Bayou Park (Houston) |
| Triple-A | Capitol Mill Field (Raleigh), Prairie Yard (Omaha), Wasatch Park (Salt Lake City), Crown Field (Charlotte) |
| Double-A | Riverbend Field (Chattanooga) |
| Single-A | Pine Grove Park (Eugene), Gem City Field (Dayton) |

## Where it stands
Being upgraded one step at a time ([roadmap](docs/Baseball%20roadmap.md)). Done: the rules engine, new figures for every player, cameras and phone controls, depth (steals, bunts, pinch hitters, pitching changes) and the first signature park. Next: the other parks, and sound. Not planned: a season mode, a Home Run Derby, or fielding and running by hand.

Not yet verified on real devices: frame rate on a phone since the new figures and park, and sound by ear.

## Playtesting with friends
Give them [docs/PLAYTEST.md](docs/PLAYTEST.md): how to play, what to try and how to send feedback.

## Found a bug?
Open a [GitHub issue](https://github.com/SwagatamSarkar/prime-time-baseball/issues) saying what happened, on what device and browser. A share link from the end of the game helps to reproduce it.

## Docs
- `HANDOFF.md`: current state, working rules and next steps (start here when resuming work)
- `PROJECT_STATE.md`: what is built, what is not, known faults
- `QUICKSTART.md`: install, run, URL options, layout of the code
- `CHANGELOG.md`: version history, newest first
- `docs/Baseball roadmap.md`: the work plan
- `docs/Baseball rules guide.md`: the rules in plain English
- `DEPLOY.md`: how the site is published
- `ASSET_MANIFEST.md`: every shipped file and where it came from
- `LICENSE`: all rights reserved

## Run it from source
You only need this to work on the code; to play, use the link at the top. See [QUICKSTART.md](QUICKSTART.md).
