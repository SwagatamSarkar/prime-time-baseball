# Venue graphics plan (Dec 29, 2026)

**Dec 30:** 0.34.0 gave the other 27 parks their own views from short recipes (`src/parks/recipes.js`), not the per-park plans below. International teams keep using the club parks.

**Dec 31:** 0.41.0 replaced the shared landmark shapes with each city's own (`src/parks/landmarks.js`). The table below is the older plan.

**Since this was written:** 0.32.0 added 15 parks drawn from their numbers (30 in all, 27 without a plan of their own), the TV camera in centre field came back as a setting, and 0.33.0 rebuilt the fly-over and added a splash screen. The counts and camera notes below are as they were then.

From the owner's notes on 0.29.2: add a splash screen; the opening cutscene is foggy and hardly shows the venue; backdrops are hardly seen in play; High looks plain; take ideas from cricket, golf and tennis; plan how to do venue graphics cheaply first.

## What is wrong, from frames of 0.29.2
| Note | Cause |
|---|---|
| Cutscene shows little of the venue | The fly-over starts 230 m out looking back at the plate. The city is behind the camera (`buildPark` hides it there), then the camera looks down at infield dirt. |
| Backdrops unseen in play | The pitch cameras (`plate`, `mound`, `tv`) are in centre field looking at the plate. The city, scoreboard and outfield are behind them. |
| High looks plain | No shadows and no tone mapping (`toneMappingExposure` is set but does nothing). Dusk and night greens and browns are dull. The wall is one flat colour with no boards. A spectator is one box. High differs from Standard only in turf resolution, crowd count, rounder trees and, at Crown Field, the depth of field. |

## What the other games do
- **Cricket:** tone mapping (Neutral, 1.08), soft shadows, extra floodlight shadows at night, bright ad boards on the boundary, a pavilion and roofs that fill the play camera's view, and the venue's name painted on the outfield in the fly-over (`src/stadium/venuesplash.js`).
- **Tennis:** tone mapping, shadows, sponsor boards all round, a splash screen over a live view, a fly-over that lands on the city with the venue's name (`src/splash.js`, `src/flyover.js`).
- **Golf:** the title builds over a flight over the course, with a strong skyline behind.
- Code to reuse must come through the engine (rule 1): `stadium/grounddress.js` has roofs, towers, flags and boards. Tennis's and golf's own files are ideas only.

## The cheap way
1. **Fix the look once, for every park** before drawing more parks: each later park inherits it.
2. **One kit, one small file per park.** `src/parks/kit.js` has the seating, roof, wall distances, light towers, scoreboard, trees and skyline. A park is its seating blocks, tower positions, board position, colours and one or two landmarks (about 100 lines).
3. **One merged mesh per material**, painted canvases for signs and windows: detail costs few draw calls.
4. **One capture script, one contact sheet per park.** Look at one sheet, not dozens of frames.
5. **Design for the cameras that are on screen:** what the play, cutscene and home-run cameras cannot see is not built.

## Done: session A (0.30.0)
The look foundation and the play camera behind the plate (the owner chose the higher of the two mock-ups, lowered and brought closer so the batter fits). The depth of field is gone. Rows 1 and 2 below are done; 3 and 4 (cutscene, splash screen) are next, then the parks.

## The upgrade plan for all venues (Dec 29, after the skyline scan)

### What the frames showed (0.30.0, all 15 parks)
- From the play camera, 14 of the 15 parks look the same: infield, a strip of stands, a scoreboard. Only Crown Field shows its city, because its outfield is open.
- From the fly-around, most cities are the same plain slabs, too close and too tall.

### Lessons from cricket
- A few large landmarks per ground, drawn bigger than life, placed where the play view looks.
- Each ground has its own buildings (a pavilion, roof shapes), not only its own skyline.
- The opening looks at the landmark first, then comes down into the view you play from; the venue's name lies on the grass.

### Rules for every park
1. **Keep centre field low.** The play camera sees only about 5 degrees above level on a wide screen and 7 upright: about 40 m high at 350 m. A tall stand in centre hides the whole city.
2. **Hero landmark within 12 degrees of straight ahead,** so an upright phone has it too.
3. Two or three supporting landmarks, then a low town and faint far shapes. No rows of identical slabs.
4. One thing inside the park that no other park has (a wall, a board, a porch).
5. Simple shapes, invented names, no logos. Fences stay as they are (fingerprinted).

### Each city (from a web scan and general knowledge; the owner to correct)
| Park | Hero, straight ahead | Also | Inside the park |
|---|---|---|---|
| Bayfront (San Francisco) | the grey Bay Bridge across the water | East Bay hills, port cranes, boats | tall brick wall and arcade in right |
| Northside (Chicago) | the tall hand-turned scoreboard | brick flats with roof seats, the lake, far towers | leafy wall, open bleachers |
| Gateway (St. Louis) | the steel arch | domed courthouse, river, brick warehouses | red brick arches |
| Midtown (New York) | the spired tower | dense towers, water tanks, raised train | white frieze, short right porch |
| Peachtree (Atlanta) | the spired tower with a gold lattice top | round glass hotel, twin-crowned tower, trees | brick and dark green |
| Summit (Denver) | the snow-capped Front Range | clock tower, low brick warehouses | a purple row of seats, pines in centre |
| Sonoran (Phoenix) | the camel-backed mountain | low downtown, red-lit masts, saguaros | a pool in right centre |
| Bayou (Houston) | the downtown towers, one with a stepped crown | tall lone tower off to one side | a train on an arched wall in left |
| Capitol Mill (Raleigh) | the lit spire tower | mill chimneys, water tower | brick mill wall |
| Prairie (Omaha) | the two downtown towers | the cable footbridge, grain silos, turbines | grass berm |
| Wasatch (Salt Lake City) | the Wasatch wall, snow-topped | capitol dome, temple spires | open outfield |
| Riverbend (Chattanooga) | the walking bridge over the river | glass-peaked aquarium, Lookout Mountain | small stand, river in right |
| Pine Grove (Eugene) | the wooded butte | tall firs | wooden stand, lawn |
| Gem City (Dayton) | the dark downtown tower | steeple, brick works with chimney | lawn and picnic tables |
| Crown Field (Charlotte) | built (0.29.0) | | |

## Order of work (each its own pull request, frames shown first)
| # | Work | State |
|---|---|---|
| 1 | Look foundation and the play camera behind the plate | done (0.30.0) |
| 2 | Bayfront and Northside as parks of their own | done (0.31.0) |
| 3 | Opening cutscene and splash screen, README pictures | next |
| 4 | Gateway and Midtown | |
| 5 | Peachtree, Bayou, Summit, Sonoran | |
| 6 | The five small parks: lighter versions, a landmark each | |

## The first four parks
Real places as simple shapes: invented names, no logos. Fences come from `PARKS` (do not change them: fingerprinted).

| Park | Hour | Wall and stands | Landmarks |
|---|---|---|---|
| Bayfront | dusk | tall brick wall in right, low seats above it | water with boats beyond right, the grey Bay Bridge, hills |
| Northside | day | leaf-covered brick wall, open bleachers | a tall manual scoreboard in centre, flat-roofed houses with roof seats, the lake |
| Gateway | night | red brick arches round the stands | the great steel arch, the river |
| Midtown | night | close right-field stand, a white frieze along the roof | dense tall towers with a spire, a raised railway |

## Decided (Dec 29)
- Play camera: behind the plate (`home` in `src/director.js`).
- No depth of field.
