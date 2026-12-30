# Prime Time Baseball v0.38.0

![Prime Time Baseball: baseball in your browser, presented like a TV broadcast](docs/banner.jpg)

**Play it now:** https://swagatamsarkar.github.io/prime-time-baseball/ (keyboard and mouse, or touch on a phone held either way)

**Baseball in your browser, presented like a TV broadcast.** A stylized 3D arcade game (Three.js + Vite): you pitch and bat, fielding and running are automatic. Thirty clubs and thirty parks in real North American cities, sixteen national teams with a World Cup of their own, and modern MLB rules (simplified). Nothing to install, no account, nothing sent anywhere. All clubs, parks and players are fictional.

![Crown Field, Charlotte, by day, with Uptown beyond the outfield](docs/screenshots/crown-day.jpg)

### Thirty parks, thirty views
| | |
| --- | --- |
| ![Bayfront Park at twilight: the bridge across the bay](docs/screenshots/park-bayfront.jpg) | ![Northside Grounds by day: the scoreboard and the rooftops](docs/screenshots/park-northside.jpg) |
| Bayfront Park, San Francisco | Northside Grounds, Chicago |
| ![Midtown Yard at night: the suspension bridge](docs/screenshots/park-midtown.jpg) | ![Gateway Field at night: the arch across the river](docs/screenshots/park-gateway.jpg) |
| Midtown Yard, New York | Gateway Field, St. Louis |
| ![Soundside Park at twilight: the tower and the snowy range](docs/screenshots/park-soundside.jpg) | ![Sonoran Park by day: mesas and cactus](docs/screenshots/park-sonoran.jpg) |
| Soundside Park, Seattle | Sonoran Park, Phoenix |

### At the plate and on the mound

| | |
| --- | --- |
| ![Batting at Bayfront Park at twilight](docs/screenshots/batting.jpg) | ![Pitching at Crown Field by day](docs/screenshots/pitching.jpg) |
| Batting at Bayfront Park, twilight | Pitching at Crown Field |

![The home screen: the matchup above the game modes](docs/screenshots/menu.jpg)

## Highlights

### Play
- **Pitching:** up to four pitches (fastball, slider, curveball, changeup), aim, and a release meter.
- **Batting:** put the ring on the ball and press just before it arrives. A white ring closes at the moment to swing, and you are told whether you were early or late, high or low.
- **Decisions that matter late:** pitching changes from a bullpen of three, pitchers who tire, pinch hitters, stolen bases, pickoffs, bunts and intentional walks.
- **Modern rules, simplified:** force outs and tag-ups, infield fly, dropped third strike, foul tips, sacrifice flies, double and triple plays, errors and fielder's choice, walk-offs and the extra-inning runner ([rules guide](docs/Baseball%20rules%20guide.md)). Surprising calls get a line saying why.
- **A computer opponent** that picks pitches, swings, changes pitchers and sends up pinch hitters.

### Modes
- **Play ball** against the computer as home or away, **two players** on one device, or **watch a game**.
- Games of **1, 3 or 9 innings** on four difficulties: Rookie, Pro, All-Star and Legend.
- **Daily game** (the same for everyone on a given day), **Surprise me**, and **share links** that open the same game.
- **International:** tour series (best of 3 or 5), 8-nation knockout and 16-nation World Cup, saved on your device.
- **New players:** a guided first at-bat, batting practice, plain-words help and a 1-inning quick game.
- **Challenges, record and badges,** with spray charts and pitch maps.

### Atmosphere
- **TV presentation:** opening fly-over over the city, a score bar with momentum and pressure, player cards, exit speed, launch angle and distance, pitch tracker, field radar and replays.
- **Three cameras:** behind the plate (the usual one), the centre-field TV view, or a close gameplay view.
- **Day, dusk and night**, with clear, overcast, rain or fog.
- **Sound made in code:** umpire shouts, the crack of the bat, the pop of the mitt, a crowd of voices and organ tunes, with an announcer voice you can set.
- **A full ballpark:** sun shadows, stepped stands, a crowd that stands and waves, and outfield boards for sponsors that do not exist.
- **Thirty parks, each with its own view:** an open centre field with a landmark beyond it. Three are built to their own plans: Crown Field in Charlotte (Uptown), Bayfront Park in San Francisco (a brick arcade and the bridge across the bay) and Northside Grounds in Chicago (a leafy wall, the tall scoreboard and the rooftops). The other twenty-seven have their own wall face, landmark and town or country round the sides; the landmarks are shared shapes, so some parks look alike.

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
| Mouse, WASD, arrows or drag | aim |
| O | sim inning: the computer plays the rest of the half-inning for both sides (also the Sim inning button, tapped twice); Space, Esc or Stop ends it after the pitch in progress |
| L | time of day: day, twilight, night (on a phone, the button under Menu) |
| C | change camera (behind the plate, centre field, close) |
| R | replay the last ball in play |
| M | sound on or off |
| Esc or P | pause |

On a phone, drag anywhere to aim and press the big button with the other thumb. STEAL, BUNT, PINCH HIT and BULLPEN appear when they are allowed.

## Parks
| Level | Parks |
| --- | --- |
| Major League | Bayfront Park (San Francisco), Northside Grounds (Chicago), Gateway Field (St. Louis), Midtown Yard (New York), Peachtree Park (Atlanta), Summit Field (Denver), Sonoran Park (Phoenix), Bayou Park (Houston), Harbor Wall Park (Boston), Soundside Park (Seattle), Arroyo Stadium (Los Angeles), Palm Shore Park (Miami), Forge Yard (Detroit), Lakeshore Dome Yard (Toronto), Millrace Field (Minneapolis), Embarcadero Park (San Diego) |
| Triple-A | Capitol Mill Field (Raleigh), Prairie Yard (Omaha), Wasatch Park (Salt Lake City), Crown Field (Charlotte), Songbird Park (Nashville), Limestone Field (Austin), Goldbank Field (Sacramento), Wharfside Park (Louisville) |
| Double-A | Riverbend Field (Chattanooga), Grainside Park (Buffalo), Rosewood Grounds (Portland) |
| Single-A | Pine Grove Park (Eugene), Gem City Field (Dayton), Foothill Field (Boise) |

## National teams
United States, Japan, Dominican Republic, Venezuela, Cuba, Mexico, Puerto Rico, South Korea, Chinese Taipei, Canada, Netherlands, Italy, Australia, Panama, Colombia and Great Britain. The players are invented.

## Where it stands
Being upgraded one step at a time ([roadmap](docs/Baseball%20roadmap.md)). Done: the rules engine, new figures for every player, cameras and phone controls, depth (steals, bunts, pinch hitters, pitching changes), 30 clubs, a view of its own for every park, the international competitions, TV graphics, the new menu, help for new players, and sound and calls. Next: a play test, a round of small fixes, then a freeze.

The sound was approved by ear. Not yet verified on real devices: frame rate on a phone since the new figures and parks, touch feel, and how the menu, fly-over and lesson look in motion.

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
