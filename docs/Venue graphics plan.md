# Venue graphics plan (Dec 29, 2026)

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

## Order of work (each its own pull request, frames shown first)
| # | Work | Session |
|---|---|---|
| 1 | Look foundation: tone mapping, brighter turf and wall, sun shadows (Standard and High), ad boards with invented sponsors, a two-part spectator. Low keeps today's cost. | A |
| 2 | Play cameras behind the plate and pitcher (the owner to approve) | B |
| 3 | Opening cutscene: skyline from behind the plate, landmark, scoreboard and crowd, pitcher; venue name on the grass; no fog or depth of field | B |
| 4 | Splash screen: the title over a slow view of a park; any key or tap goes to the menu | B |
| 5 | Bayfront and Northside | C |
| 6 | Gateway and Midtown | D |

## The first four parks
Real places as simple shapes: invented names, no logos. Fences come from `PARKS` (do not change them: fingerprinted).

| Park | Hour | Wall and stands | Landmarks |
|---|---|---|---|
| Bayfront | dusk | tall brick wall in right, low seats above it | water with boats beyond right, a red suspension bridge, hills |
| Northside | day | leaf-covered brick wall, open bleachers | a tall manual scoreboard in centre, flat-roofed houses with roof seats, the lake |
| Gateway | night | red brick arches round the stands | the great steel arch, the river |
| Midtown | night | close right-field stand, a white frieze along the roof | dense tall towers with a spire, a raised railway |

## Decided (Dec 29)
- Play camera: behind the plate (`home` in `src/director.js`).
- No depth of field.
