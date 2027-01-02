# Changelog

## 0.44.0: a solid catcher, a clear lesson card, quieter feet (Jan 2, 2027)
- **Catcher:** never see-through. He crouches deeper and a little further back, the camera behind the plate is a touch higher, and his head now sits under the strike zone. The pitch is drawn to his mitt at its new depth; the sim's pitch is unchanged.
- **Lessons on an upright phone:** the card sits just above the buttons with the view a little higher, so the ballpark board, the pitch speed, the zone and the buttons are all clear.
- **Movement:** fielder and runner foot jumps 31.3 to 10.4 a minute (`tools/motion.mjs 300`); feet slide in 0.9% of frames, up from 0.3%.
- `tools/lessons.cjs` plays every lesson step on a phone and a laptop view, and runs in CI.
- Play and seeded results are unchanged.
- Not verified: a real phone or GPU, how the lower catcher and the new footwork look in motion, how the lessons feel by touch.

## 0.43.0: people who move like people, a solid catcher, and hands-on lessons (Jan 1, 2027)
- **Figures (engine v0.27.0):** fielders and runners are rounder, with real hands. Phones (Low) draw the infield and runners one level finer; the outfielders stay at the barest level, which kept the frame within 1% of before (all nine finer was 13% slower). Standard is about 7% slower in a 4x-slowed Mac measurement.
- **Movement:** they get going and pull up instead of moving at one speed, turn at a limited rate, go down and get up from a dive, ease into and out of a throw, and each position waits its own way, with a glance about and a hop as the pitch is thrown.
- **Motion numbers** (`tools/motion.mjs 300`, per fielder or runner per minute): hand jumps 20.5 to 9.3, hip jolts 10.3 to 7.5, body snaps 0.2 to 0, foot jumps 31.9 to 31.4 (nearly all are ordinary sprinting, from the engine's running cycle). Sliding feet 0.21% to 0.29% of frames.
- **Catcher:** see-through only where he covers the strike zone, solid everywhere else.
- **Learn to play** is eleven hands-on lessons with feedback on each try, a tip after two misses, the control lit up, skip and leave, a lesson list and saved progress. Lessons do not add to your record or badges (finishing them all earns Rookie school).
- Play and seeded results are unchanged.
- Not verified: a real phone or GPU, frame rate in iPhone Safari, how the lessons feel by touch, how the new movement looks in motion.

## 0.42.0: polish pass (Jan 1, 2027)
- Engine v0.26.0: rounder shoulders on raised arms.
- The intro's logo now sits over the live ballpark, and its sting is a soft chord instead of sawtooth notes, a square hit and a boom.
- While you aim, the catcher is see-through, so the strike zone and the reticle no longer land on his head.
- Upright phones: Camera, Replay, Sound and Sim inning are in the pause menu (Menu), off the field. The player card sits under the score bar.
- The play camera tilts up a little to show less bare dirt, and the dirt has grain and drag marks.
- The sun and moon glow softly instead of standing as flat discs.
- Smoother pitcher and batter. Jumps a minute (`tools/motion.mjs 90`): hands 12.25 to 0, feet 24.88 to 13.40, hips 12.63 to 5.36. Planted-foot sliding 1.45% to 1.65% of frames.
- Play and seeded results are unchanged.
- Not verified: the new sound by ear, a real phone or GPU, frame rate in iPhone Safari, how the smoother motion looks in motion.

## 0.41.0: each city's own landmarks (Dec 31, 2026)
- The 27 recipe parks no longer share landmark shapes. Each now has its city's own, for example: the Toronto tower (it was the Seattle shape), Detroit's glass cylinders and river bridge (it was a brick mill), New York's spired towers and elevated train (it was a suspension bridge), Phoenix's camel-backed mountain (it was flat mesas), Sacramento's gold lift bridge and Nashville's two-eared tower and guitar-shaped scoreboard.
- The main landmark of each park stands right of centre, so the scoreboard no longer covers it. After dark the landmarks are floodlit.
- Lower side towers in Houston, New York and Toronto, so they no longer dwarf the landmarks.
- Bayfront, Northside and Crown Field are unchanged.
- These are each city's well-known sights as simple shapes, not the exact view from the real ballpark. When upright and pitching, the long lens shows only the lower part of a landmark.
- Play is unchanged.
- Not verified: a real phone or GPU, frame rate, the fly-over in motion, and these parks in rain. Some colours and shapes are drawn from general knowledge, so say if one looks wrong.

## 0.40.7: bigger players after a hit on an upright phone (Dec 31, 2026)
- After a hit on an upright phone, players away from the camera are drawn about 40% taller and thicker. The camera has not moved, so the whole diamond stays in the picture.
- Wide screens, pitching and batting are unchanged.
- Play is unchanged.
- Not verified: how it looks in motion on a real phone.

## 0.40.6: a deep fly stays in the picture (Dec 31, 2026)
- After a hit, a high ball could leave the top of the picture or pass behind the buttons: on a phone on its side and on a desktop. The camera now makes room for the highest point of the ball's path from the start, tilting up and widening a little. An upright phone already held these balls and looks as it did.
- While a high fly is up, players on a wide screen look slightly smaller.
- On a phone on its side, a high pop-up to the left can still pass behind the score bar for a moment.
- Play is unchanged.
- Not verified: how the camera's movement looks on a real phone.

## 0.40.5: R replays any pitch (Dec 31, 2026)
- R and the Replay button did nothing until a ball had been put in play: after a ball, strike or foul the replay recording never stopped. Every pitch can now be replayed, straight after it too.
- Play is unchanged.
- Not verified: the Replay button by touch on a real phone.

## 0.40.4: a bigger strike zone when pitching on an upright phone (Dec 31, 2026)
- On an upright phone, pitching now uses a longer lens. Behind the plate the strike zone grows from about 26 px wide to 45; on the TV and gameplay cameras from about 12 px to 30.
- Behind the plate the camera also sits a little lower, and less of the park shows while you pitch. Batting, a wide screen and everything after contact are unchanged.
- Play is unchanged.
- Not verified: aiming with a thumb on a real phone.

## 0.40.3: the scoreboard is in the picture (Dec 31, 2026)
- Behind the plate the scoreboard stood so far to the left that it was cut off, above the picture, or under the buttons or score bar. In every park it now stands just left of centre, a little smaller. The Chicago board, already in centre, moved only slightly.
- On a desktop the line of controls stands at the right, under the pitch tracker, so it no longer covers the board.
- Still partly under the score bar on an upright phone and a small phone on its side: the bar fills the top of the screen there.
- Play is unchanged.
- Not verified: a real phone or GPU.

## 0.40.2: a low pitch shows through the catcher (Dec 31, 2026)
- Behind the plate the catcher hid a low pitch completely as it arrived. A faint copy of the ball now shows wherever something is in front of a pitch. Cameras and figures are unchanged.
- Play is unchanged.
- Not verified: a real phone or GPU, and how it looks moving.

## 0.40.1: fewer triples (Dec 31, 2026)
- The batter now stretches a hit only with time to spare: 0.3 s going for second, 0.6 s for third. Against the computer itself, triples fall from 0.9% of plate appearances to 0.4% and doubles from 5.5% to 4.7%, close to the real game; they are singles instead.
- 4.29 runs per team per 9 innings (was 4.33), strikeouts 22.0%, walks 8.9%, home runs 2.8%.
- This changes play: new fingerprint and balance baselines, and a new simulation build (so today's daily game differs).
- Not verified: how it feels in a game you play.

## 0.40.0: a TV break between half innings (Dec 31, 2026)
- Each break now has two shots with a wipe in the clubs' colours: a score card (big score, line score with runs, hits and errors, what the half brought, the batting side's spray chart), then the pitcher warming up with the three batters due up and the pitcher's line.
- A reliever coming in at the break is introduced there as the new pitcher, with no jog from the bullpen afterwards.
- About 6.4 seconds (3.5 with cuts set to short, none with cuts off), skippable as before.
- Play is unchanged.
- Not verified: a real phone or GPU, how the warm-up motion and wipes look moving, and sound.

## 0.39.2: the pitcher is back on the mound (Dec 31, 2026)
- A pitcher who had run to field a ball could still be on the way back when the next delivery began, and slid there in the pitching pose. Now whoever left their spot is on it again when the next batter comes up, as the camera cuts back.
- Play is unchanged.
- Not verified: a real phone or GPU, and a full game watched for the jump being seen.

## 0.39.1: clear backdrops (Dec 31, 2026)
- No fog or haze at any park: the Fog weather is gone, and so are the distance fog (which rain and overcast drew closer) and the haze on city backdrops. A game that would have drawn fog is played on a clear day.
- San Francisco: the bay and bridge have their own twilight colours (they were drawing with the night ones), and at night the water is lit, the bridge floodlit and the far shore shows.
- Play is unchanged: fingerprints match.
- Not verified: a real phone or GPU.

## 0.39.0: Prime Time Games intro (Dec 30, 2026)
- On opening: tap, the four sports' balls form Prime Time Games, then an animated logo for this game. A tap or key moves on. About 6 seconds, with sound.
- Skipped by ?nosplash, ?intro=off, ?autostart and automated browsers; ?intro=on forces it.
- Play is unchanged.
- Not verified: a real phone, sound, and smoothness while the 3D scene loads.

## 0.38.1: a new logo (Dec 30, 2026)
- A ballpark sign over a diamond, on the opening screen, the README banner and the link preview (over Northside Grounds by day), and a matching tab and home-screen icon.
- The logo's letters are our own shapes, written by `tools/logo.mjs`.
- Play is unchanged.
- Not verified: a real phone, and how other sites show the new link preview (they may keep the old one for a while).

## 0.38.0: change the time of day (Dec 30, 2026)
- **L**, or **Time** in the pause menu, changes between day, twilight and night during a game. Only the picture changes; a copied game link keeps the hour you are on.
- Play is unchanged: fingerprints match.
- README: the park screenshots are removed (afterwards, no version change).
- Not verified: a real phone or GPU (the park is rebuilt on each change, which may pause a slow phone briefly).

## 0.37.0: sim inning (Dec 30, 2026)
- **Sim inning** (button by Camera and Menu, or O): the computer plays the rest of the half-inning for both sides, on the same simulation as a watched game, with a score card and nothing else drawn or heard. It takes a second or two, then the between-innings break plays. Space, Esc or Stop ends it after the pitch in progress. The button needs a second tap.
- Both sides are played at the chosen difficulty's computer level, and the computer may pinch hit or change pitchers for your side. A simmed game counts in your record and in a series or cup.
- Not offered in the lesson, batting practice or challenges.
- A watched or played game is unchanged: fingerprints match.
- Not verified: a real phone.

## 0.36.2: seven landmarks brought out (Dec 30, 2026)
- At Arroyo, Limestone, Foothill, Riverbend, Songbird, Capitol Mill and Rosewood the landmark was hard to make out. Each is now drawn clear of the city's haze, in stronger colours, and floodlit at night.
- README pictures remade.
- Play is unchanged.
- Not verified: a real phone or GPU, and these parks in rain or fog.

## 0.36.1: far players are easier to see (Dec 30, 2026)
- A player more than 22 m from the camera is drawn taller and thicker, up to about half as much again at 70 m. After a hit the fielders and runners can be followed more easily. Waiting for a pitch, the pitcher, batter and catcher keep their true size.
- Play is unchanged: fingerprints match.
- Not verified: a real phone, and how the size change looks as the camera eases.

## 0.36.0: the ball comes back in (Dec 30, 2026)
- **Inside-the-park home runs** were one in every 3 computer games; now about one in 250. An outfielder with nobody to get out held the ball while the runners circled: they now throw it to second. The batter is also held at third unless they would clearly beat the throw.
- **Errors:** 0.61 to 0.54 per team per game.
- **Fixed:** after a loose throw, a fielder who had touched the ball earlier could take it again from across the park.
- This changes play: new fingerprint and balance baselines, and build 0.36.0 (today's daily game differs, and older links say they were made by another version).
- Computer against computer over 1,500 games: 4.33 runs per team (was 4.55), home runs 2.8% (was 3.2%, which counted the inside-the-park ones).
- Not verified: how the throws back look in play.

## 0.35.2: a replay no longer freezes the game (Dec 30, 2026)
- **Fixed:** a replay left to finish on its own stopped the screen updating. Ending it early with R or the button was not affected. The fault dates from the first version.
- The browser check now lets one replay play out, and has 20 minutes on CI instead of 12.
- Play is unchanged.
- Not verified: on a real device.

## 0.35.1: left-handers throw left-handed (Dec 30, 2026)
- A left-handed pitcher is now the same figure mirrored: throwing arm, glove, stance and stride. Before, the ball left from the left side while the figure threw right-handed.
- Play is unchanged: fingerprints match.
- Not verified: in motion on a real device.

## 0.35.0: sound and calls (Dec 30, 2026)
- **Umpire:** synthesised shouts for strike, ball, out, safe, foul and a called strike three, in place of the buzz. They are shaped like the words but are not real speech.
- **Bat and glove:** a new crack with a wooden ring, and a leather snap for the mitt and gloves, each varying slightly.
- **Crowd:** a murmur of voices under the bed, and voices in the cheer, ooh, gasp and groan.
- **Organ:** a fuller organ tone, with new short tunes for a strikeout, a double play and extra bases.
- The Announcer voice setting is unchanged. All sound is still drawn in code, with no files.
- Play is unchanged.
- Approved by ear by the owner on Dec 30. Not verified: speed on an older phone.
- Docs: README pictures now show six parks beside Crown Field; README and state docs brought up to date.

## 0.34.0: every park gets its own view (Dec 30, 2026)
- The other 27 parks are built from short recipes in `src/parks/recipes.js`: an open centre field, one landmark beyond it, their own wall face, their scoreboard moved to left field, and a town, water, trees, palms or cactus round the sides.
- Landmarks are shared shapes (bridges, arch, domes, mountains, towers, mills and so on), so some parks look alike. Bayfront, Northside and Crown Field are unchanged.
- These parks watch a home run from the field side, like the other three.
- Fences and play are unchanged: fingerprints match.
- Not verified: a real phone or GPU, frame rate, the fly-over, replays, home-run and crowd shots, and the parks in rain or fog by eye. On an upright phone the score bar covers the tops of landmarks.

## 0.33.0: learn it, practise it, keep coming back (Dec 29, 2026)
- **New players:** a "New to baseball?" card, a guided first at-bat (hit, leave a ball, throw a strike), plain-words help after each call (on for Rookie) and a 1-inning quick game.
- **Batting practice:** pick the pitch, speed, location and batting help; a swing readout, a tally and your longest hit.
- **Charts:** spray chart and pitch map on the final card, in the pause menu and in practice; a spray chart at each half-inning break.
- **Reasons to return:** five challenges, a win-loss record, a daily-game streak and nine badges, saved on the device.
- **Fly-over:** it looks out at the city, sweeps the field and settles into the play camera.
- README, quick start, playtest guide, roadmap, handoff and the README pictures brought up to date; `tools/make_art.cjs` gets past the splash screen.
- **Fixed:** on a 360 px phone with wider fonts, the home tiles ran off the right of the screen.
- Play in a normal game is unchanged: fingerprints and the daily game are the same as 0.32.0 (the build constant stays 0.32.0).
- Not verified: a real phone or laptop, frame rate, sound, touch feel, and how the fly-over, lesson pacing and practice feel in motion. The welcome card also shows to players from earlier versions until they answer it or finish a game.

## 0.32.0: a league, a world, and a new menu (Dec 29, 2026)
- **Menu:** a splash screen, home tiles, a match setup screen with club cards, a ballpark picker with painted cards, search and filters, a fly-down map to the picked city, and separate Settings and How to play screens.
- **International:** 16 national teams with their own names and kits, a tour series (best of 3 or 5), an 8-nation knockout and a 16-nation World Cup. A competition is saved on the device; a game left half way records nothing.
- **League:** 30 fictional clubs and 30 parks. The daily game still draws from the first 14 clubs.
- **TV graphics:** a bottom score bar, player cards, exit speed, launch angle and distance, the matchup and a final card with the top bat and arm.
- **Camera:** the centre-field TV view is back as a third setting. Behind the plate stays the default.
- **Fixed:** the final card was timed to appear about 53 minutes after the game ended. Small parks could build seats with no position.
- Game links and the daily game now carry build 0.32.0, so today's daily game differs from the one in 0.31.0 and an older link says it was made by another version.
- Fingerprints: new entries for the new clubs only.
- Not verified: frame rate on a real phone or laptop GPU, sound, the feel of touch, and how the menu, map and graphics look in motion. The 15 new parks use plain backdrops. The map outlines of the United States and Canada are rough.

## 0.31.0: Bayfront and Northside, parks of their own (Dec 29, 2026)
- **Bayfront Park:** a brick arcade with seats on top in right, low seats in centre, and across the water the grey suspension bridge with the East Bay hills, port cranes, boats and palms.
- **Northside Grounds:** a leaf-covered wall with no ads on it, open bleachers, the tall green scoreboard with its clock and flags, brick flats with seats on their roofs, a church tower, the lake and the downtown towers far off.
- Both cities now show from the play camera, on a wide screen and an upright phone.
- At these two parks a home run is watched from the field side, so no stand or board is in the way.
- `docs/Venue graphics plan.md` has the plan for all the parks, from a scan of each city's skyline.
- Fences, rules and fingerprints are unchanged. Draw calls on the home view are slightly lower than 0.30.0 at these parks.
- Not verified: frame rate on a real phone, how the water and flags look in motion, and a home run at these parks in a live game (the camera was checked with the ball placed by hand). The lake at Northside is seen only from high cameras.

## 0.30.0: a brighter ballpark, seen from behind the plate (Dec 29, 2026)
- **Camera:** pitching, batting and watching are now seen from high behind the plate, so the outfield, scoreboard and city are in the picture. The centre-field camera is gone. The close "gameplay" camera is still a setting.
- **Colour:** tone mapping at every graphics level, brighter light at each hour, and greener turf. The painted turf, sky and signs were read in the wrong colour space, which greyed them.
- **Shadows** from the sun or the lights on Standard and High.
- **Ad boards** with invented sponsors along every outfield wall, and on the second deck of the bigger parks.
- **Stands** are stepped, with aisles, at every park on Standard and High; a small park's outfield is a lawn. Distances are painted on every wall.
- **Spectators** have heads on Standard and High, and arms on High, where there are also more of them.
- The depth of field at Crown Field is removed.
- With a mouse, the hints and play-by-play are at the top of the screen, clear of the batter.
- Low keeps its single-box crowd, plain stands and no shadows.
- Cost: the camera sees more of the park, so while waiting for a pitch Low draws about 120 to 185 calls (before: 81 to 86), about the same as after a hit. High draws about 300 to 375 calls (before: 85 to 210) and 1.0 to 1.3 million triangles (before: 0.3 to 0.5 million).
- Time to draw a pitching view on the Mac (1440x800 at Retina size, Bayfront by day): Low 3.5 to 2.9 ms, High 5.0 to 6.8 ms.
- The simulation is unchanged.
- **Not verified:** frame rate on a phone or a high-resolution computer screen, and how aiming and batting feel from the new camera.

## 0.29.3: a shared kit for parks (Dec 29, 2026)
- What parks of their own share (seating, roof, wall distances, light towers, the line-score board, the skyline's materials and trees) moved from `src/parks/charlotte.js` to `src/parks/kit.js`.
- Crown Field is unchanged: a hash of its geometry, instances, materials and painted textures is the same before and after, on all three graphics levels and at all three hours.
- `docs/Venue graphics plan.md`: what makes the venues look plain or hidden, and the order of work.
- **Not verified:** a real device.

## 0.29.2: a sharper banner (Dec 29, 2026)
- The banner was still soft: a hazy dusk view under a dark fade, at 1280 px wide. It is now the city at night, at 2560x1280, with a shorter fade. The link preview matches it at 1280x640.
- The README shows Crown Field by day, batting, pitching and the menu under the banner.
- The game is unchanged.
- **Not verified:** how the link preview looks in a messaging app.

## 0.29.1: sharper pictures (Dec 29, 2026)
- The README's screenshots, the banner and the link preview looked out of focus: they were taken with the depth of field on. They are retaken with it off.
- The README shows two screenshots under the banner, not seven.
- The game is unchanged.
- **Not verified:** how the link preview looks in a messaging app.

## 0.29.0: Crown Field, the first park of its own (Dec 29, 2026)
- Charlotte's park is built to its own plan: a two-deck stand with a roof behind the plate, a low open outfield (a lawn, and a small bleacher in right), distances on the wall, new light towers and a big scoreboard with the line score.
- Beyond it is Uptown as seen from the plate, in simple shapes with no names or logos: the crowned tower as the landmark, its neighbours, the trees of the park across the street and the football stadium off the right-field corner. Where each tower sits is approximate.
- The city is built in layers: a low town in front, the towers, and faint shapes behind, each further one softer and paler, with haze at street level, darker bases, piers and parapets on the towers, clumped trees and warm lit windows after dark.
- On High on a computer, this park also has a depth of field (the engine's screen pass, with a little bloom): the city softens and the play stays sharp. It held 60 frames a second in a 1280×720 window at Retina size on the Mac, about 17 more draws. `?flat` turns it off. Phones and Standard do not use it.
- The home run camera at this park sees the field and the seats; before, it sat under the back of a stand and was almost black.
- Draw calls, Standard, upright, at dusk (before to after): pitching views 83 to 83, after-hit 227 to 215, wide field 228 to 215, menu 192 to 172, home run 182 to 183. In landscape the home run shot goes from 60 to 181, because it now has the field in it, and the game-over shot from 123 to 129.
- Triangles rise by about 3% in the pitching views and 11 to 13% in the wide ones. Time to draw a frame on the Mac: unchanged in the pitching views and on Low, up to about 10% longer in the wide views on Standard (about 3.6 to 3.9 ms).
- A logo (also the tab icon), a banner, screenshots and a link preview, made from the game by `tools/make_art.cjs`. The README is rewritten in the other games' shape, with `QUICKSTART.md`, `ASSET_MANIFEST.md` and `docs/PLAYTEST.md`.
- The other 14 parks and the simulation are unchanged: fingerprints did not move.
- **Not verified:** a real phone (frame rate or looks), the look in motion, and the tower layout against the real view.

## 0.28.0: pitching changes (Dec 29, 2026)
- Every club has three relievers: a long one, a set-up one and a closer. Rosters and daily matchups are unchanged.
- Pitchers tire with their pitch count: slower, wilder, with less movement. A starter is good for 76 to 93 pitches in 9 innings and about 32 to 39 in 3.
- When you pitch, **N** or BULLPEN opens the bullpen. The button shows the pitch count and says when your pitcher is tiring. A pitcher must face three batters first, and the one taken out cannot come back. Nobody changes your pitcher for you.
- The computer manages its own: it takes out a tired or a battered pitcher, and brings its closer in to hold a small lead in the last inning. About 2.0 changes per team in 9 innings and 1.2 in 3 (`node tools/bullpen.mjs`).
- A new pitcher jogs in, in a close shot with their card. Cutscenes Off shows the card only.
- Suggested plays can now suggest a pitching change.
- Phone: STEAL sits 4 px further right, clear of the radar on a 360 px screen.
- Computer against computer, 1,500 games of 9 innings:

| | 0.27.0 | 0.28.0 | Target |
|---|---|---|---|
| Runs per team per 9 | 4.56 | 4.55 | 4.48 |
| Strikeouts | 21.7% | 21.7% | 22.1% |
| Walks | 9.0% | 9.1% | 8.9% |
| Home runs | 3.2% | 3.2% | 3.0% |

- What you meet in a 3-inning game (`node tools/difficulty.mjs 200`), changing pitchers as the computer would. `KEEP=1` leaves your starter in:

| | Rookie | Pro | All-Star | Legend |
|---|---|---|---|---|
| Computer runs against you, 0.27.0 | 1.48 | 2.05 | 2.32 | 2.87 |
| 0.28.0, you change pitchers | 1.41 | 1.97 | 2.17 | 2.79 |
| 0.28.0, starter left in | 1.57 | 2.13 | 2.18 | 2.83 |
| Your strikeouts at bat, 0.27.0 to 0.28.0 | 9% to 9% | 25% to 26% | 43% to 45% | 49% to 49% |

- Fingerprints, the balance baseline and the simulation build moved, so daily games and old share links play differently.
- **Not verified:** a real device, how the jog looks in motion, and whether tiredness is strong enough to feel by hand. A left-handed pitcher is still drawn throwing right-handed, as before.

## 0.27.0: the balance targets are met (Dec 29, 2026)
- The computer batter mistimes more, so it strikes out more, and meets the ball squarer when it does connect. The computer pitcher misses the zone a little more often.
- Computer against computer, 1,500 games of 9 innings, against the targets (MLB 2026):

| | 0.26.0 | 0.27.0 | Target |
|---|---|---|---|
| Runs per team per 9 | 3.81 | 4.56 | 4.48 |
| Strikeouts | 14.1% | 21.7% | 22.1% |
| Walks | 5.9% | 9.0% | 8.9% |
| Home runs | 3.1% | 3.2% | 3.0% |

- Your swing, timing window and aim circle are unchanged. When you pitch, the computer strikes out more (13% to 22% on Pro), gets about as many hits, and scores more (`node tools/difficulty.mjs 200`):

| Computer batting against you | Rookie | Pro | All-Star | Legend |
|---|---|---|---|---|
| Strikeouts | 19% to 27% | 13% to 22% | 11% to 18% | 9% to 15% |
| Runs in a 3-inning game | 1.07 to 1.48 | 1.40 to 2.05 | 1.88 to 2.32 | 2.90 to 2.87 |

- **The balance check now measures the computer against itself.** Before, it put a stand-in person on both sides, with a person's wider timing window and aim circle, so the "computer on both sides" figures in earlier entries (runs about 5, strikeouts about 10%) are not comparable with these.
- Fingerprints and the simulation build moved, so daily games and old share links play differently.
- **Not verified:** a real device, and whether pitching and batting feel right by hand.

## 0.26.0: pinch hitters (Dec 29, 2026)
- Every club has three bench bats, one each strong on power, contact and eye. Rosters and daily matchups are unchanged.
- When you bat, late in the game (the 3rd of 3 innings, from the 7th of 9) and before the batter's first pitch, **H** or PINCH HIT opens the bench. The game waits while it is open, and the computer pitcher gives you 3 seconds to press it.
- The player taken out cannot come back. The pinch hitter takes their place in the order and in the field.
- The computer sends up a bat late in a close game, for a clearly weaker hitter: about 1 per team per game.
- Suggested plays can now suggest a pinch hitter.
- Balance, computer on both sides, 1,500 games of 9 innings, 0.25.0 to 0.26.0: runs per team per 9 5.01 to 5.16, strikeouts 9.8% to 9.6%, walks 4.8% unchanged, home runs 3.9% to 4.0%. `node tools/pinch.mjs` counts the computer's pinch hitters.
- Fingerprints and the simulation build moved, so daily games and old share links play differently.
- **Not verified:** a real device, and whether 3 seconds is enough to reach the button.

## 0.25.0: bunts (Dec 29, 2026)
- When you bat, **B** or BUNT holds the bat out. There is no timing: keep the gold ring on the ball. Press again (PULL BACK) to take the pitch, up to just before it arrives.
- A bat under the ball pops it up, a poor aim goes foul, and a foul bunt with two strikes is strike three.
- The computer bunts to move a runner when a weak hitter is up in a close game, mostly late, and now and then a fast one bunts for a hit: about 0.3 bunts per team per game.
- The other runners go on a bunt on the ground, and the defence takes the sure out unless the lead runner is clearly beaten.
- A closer camera for a bunt: on the ball, then on the base it is thrown to.
- Measured with the computer forced to bunt: a sacrifice moves a runner on first up about 85% of the time; a slow batter beats one out about 10% of the time and a fast one about 40%.
- Balance, computer on both sides, 1,500 games of 9 innings, 0.24.0 to 0.25.0: runs per team per 9 4.95 to 5.01, strikeouts 9.8% and walks 4.8% unchanged, home runs 3.9% unchanged.
- Fingerprints and the simulation build moved, so daily games and old share links play differently.
- **Not verified:** a real device, how the pose, the play and the cuts look in motion, and whether bunting feels too easy by hand.

## 0.24.0: pickoffs, and a slide into the base (Dec 29, 2026)
- When you pitch with a runner on first or second, **T** or "Pick 1st / 2nd" throws over, up to twice a batter. A runner who was about to steal is about four times easier to catch, and each throw makes them break a little later.
- The computer throws over too, more to a fast runner and seldom to second. A runner you have told to steal can be picked off.
- The runner slides feet first on a steal and dives back head first on a throw over. The fielder stands just past the bag and puts the tag down.
- A new close camera on the base: on a throw over, and on a steal once the catcher has let go.
- The runner who can be sent now takes the lead the simulation already used (3.7 m off first, 6 m off second), so they no longer jump forward when they break.
- Balance, computer on both sides, 1,500 games of 9 innings, 0.23.0 to 0.24.0: runs per team per 9 4.99 to 4.95, strikeouts 10.0% to 9.8%, walks 4.9% to 4.8%, home runs 3.9% to 3.9%. Steals per team per game 0.58 to 0.53, safe 76% to 72%, picked off 0.08 (300 games).
- The 30-game baseline moved by more than that (home runs 3.26% to 4.25%): that is the sample, not the game.
- Fingerprints and the simulation build moved, so daily games and old share links play differently.
- **Not verified:** a real device, how the throw, dive and slide look in motion, and whether there is time to react to a throw over. Runners do not yet slide on batted balls.

## 0.23.0: stolen bases (Dec 29, 2026)
- With a runner on and the next base open, press G or STEAL before the pitcher starts. The runner goes on the pitch, the catcher throws down, and the call waits for the tag. Second and third only; with two runners, the lead one who can go. No steal of home and no double steal.
- The runner's speed, the time of the pitch to the plate, a pitch in the dirt and the catcher's arm decide it.
- A ball put in play finds the runner part of the way there, and they have to go back on a caught fly.
- The computer steals too: about 0.8 attempts per team per 9 innings, safe 76% of the time (`node tools/steals.mjs`).
- Suggested plays can now suggest a steal.
- Fixed: after a home run, a later strikeout or walk could show no banner.
- Balance baseline (computer on both sides, Pro): runs per team 4.78 to 4.55, strikeouts 9.5% to 9.54%, walks 4.35% to 4.23%, home runs 3.68% to 3.26%. Fingerprints and the simulation build moved.
- Not yet: pickoffs, a slide into the base, a pitchout.
- **Not verified:** a real phone or laptop, how the runner and the throw look in motion, whether the button gives enough time, and a runner going on a ball put in play (no frame of it).

## 0.22.1: engine v0.24.0 (Dec 29, 2026)
- The engine pin moves from v0.23.0 to v0.24.0. That release adds cricket gear a game has to ask for, so nothing here looks or plays differently: fingerprints, balance, smoke and the phone layout are unchanged.
- **Not verified:** a real device.

## 0.22.0: every player on the new body, and a Graphics setting (Dec 28, 2026)
- Fielders and runners have the smooth body: they run, lead off, throw, dive, reach up for a fly and get down to a grounder. The old box figures are only behind `?rig=old`.
- Graphics setting in the menu (Auto, Low, Standard, High). Auto is High on a computer (before this it was Standard) and Low on a phone. Low draws fielders and runners barest, Standard with a plain face, High in full with a sculpted face. Changing it reloads the page.
- Cost on a full field, processor slowed 4 times: 214 draw calls at Low (0.20.0: 204), about 1 ms more posing, replay memory 26 to 40 MB, and about 0.6 s more to build at load.
- No change in play: determinism and fingerprints are unchanged.
- **Not verified:** the frame rate and load time on a real phone, a slower computer on High, how the motion looks on a device.

## 0.21.0: easier to hit on Rookie and Pro, a better computer batter (Dec 28, 2026)
- Your aim can be further off on Rookie (1.6 times) and Pro (1.25 times). Before, difficulty only changed the timing window, and the aim circle was the same on every level. Rookie's timing window is a little wider too.
- The computer batter is better on every level, most on Rookie, where it could hardly hit.
- `node tools/difficulty.mjs` measures both (60 games a level, a stand-in player with sloppy aim):

| | Rookie | Pro | All-Star | Legend |
|---|---|---|---|---|
| Your swings that touch the ball | 63% to 92% | 56% to 70% | 53% to 51% | 47% to 47% |
| Your strikeouts | 30% to 9% | 41% to 25% | 45% to 47% | 51% to 51% |
| Computer's swings that touch the ball | 58% to 72% | 71% to 79% | 77% to 82% | 83% to 87% |
| Computer's strikeouts | 37% to 21% | 24% to 15% | 17% to 13% | 13% to 9% |
| Computer runs a 3-inning game | 1.05 to 1.55 | 1.40 to 1.95 | 2.00 to 2.15 | 2.45 to 2.72 |

- Balance baseline (computer on both sides, Pro, 30 games of 9 innings): runs per team 2.32 to 4.78, strikeouts 21.93% to 9.5%, walks 5.33% to 4.35%, home runs 2.23% to 3.68%. Runs are now near real baseball; strikeouts are well under it.
- Fingerprints and the simulation build moved, so daily games and old share links play differently.
- **Not verified:** how it feels by hand, which is what decides these numbers.

## 0.20.0: following the ball, closer batting on an upright phone (Dec 28, 2026)
- After a hit there is one high shot for the whole play. It is framed on the diamond and where the ball will come down, so it hardly moves; there is no second cut when the ball is fielded.
- The ball is marked with a ring of one size, a line to the ground under it and a circle where it will land. A ball out of the picture gets a ring at the edge.
- The batter card and the "why" line clear at contact.
- Upright phone, batting: about a quarter closer.
- No change in play: determinism and fingerprints are unchanged.
- **Not verified:** how it moves on a real device.

## 0.19.0: a new menu, pressure and momentum (Dec 28, 2026)
- Menu: a matchup card for the two clubs with contact, power and pitching out of five, one-tap choices for length, difficulty and side, the other settings folded away, and a How to play section. Play is on the first screen of a phone on its side.
- Score bug: a row showing who has the momentum and how tense the moment is (Calm, Building, Tense, Clutch).
- A tense at-bat is called out (bases loaded, the tying or winning run, full count), and a play that moves the win probability by 15 points or more says so.
- Desktop: the caption no longer covers the pitch buttons.
- No change in play: determinism and fingerprints are unchanged.
- **Not verified:** a real phone or laptop, and whether the momentum bar feels right over a full game.

## 0.18.0: help with batting, and turning the phone (Dec 28, 2026)
- A line at the bottom says what to press or tap right now (menu: Control hints).
- A white ring closes on your aim at the moment to press, and turns green (menu: Swing timing ring; on for Rookie and Pro).
- After a swing: early or late, and whether the aim was high, low, inside or outside.
- Fixed wording that said to press as the ball reaches the plate. The bat takes 0.15 s to get there, so on Pro that press missed.
- Turning a phone: the page is put back and measured again, to fix PITCH not answering after landscape to portrait. `?fps=1` now also shows what the last tap landed on.
- Fixed a broken style rule that left the "why" line in the wrong place on a landscape phone.
- No change in play: determinism and fingerprints are unchanged.
- **Not verified:** the turning fix on a real phone (it did not happen in emulation), and whether batting now feels fair.

## 0.17.0: the catcher on the shared rig, camera distances (Dec 28, 2026)
- The catcher has the smooth body, a squat, a mitt that goes to where the pitch arrives, a chest protector, mask, helmet and shin guards. Brought forward from step 6; fielders and runners are still the old figures.
- Batting (broadcast camera): the view is pulled back, on wide and upright screens.
- After a hit the camera stays high and on the field, leaning toward the ball instead of swinging after it.
- Desktop: the SWING or PITCH button no longer covers Sound and Menu.
- Held upright, a phone gets a slightly closer view in the pitching, fielding and replay shots.
- No change in play: determinism and fingerprints are unchanged.
- **Not verified:** the frame rate on a phone (draw calls in a pitch view rose by about a fifth), and how the motion looks on a device.

## 0.16.0: cameras and phone controls (Dec 28, 2026)
- Pitching: the centre-field camera rises and widens to show the mound, the batter and more of the ground (broadcast camera only; the close gameplay camera is unchanged).
- A field radar shows the park, fielders, runners and ball.
- The camera holds on the plate for 0.35 s after contact, and the batter stays for the follow-through.
- Side replay camera moved off the dugout; the REPLAY tag no longer covers buttons; the home run banner clears when a replay starts.
- Strikeouts and walks cut to a middle-distance shot of the batter (the old close shot could never trigger).
- Phones: every control is at least 44 px with no overlaps (`tools/mobile.known.json` is now empty), small buttons at the top, pitches and the big button at the bottom.
- Touch aim: drag anywhere and the ring moves with your thumb; buttons respond while the other thumb is aiming.
- The pitch tracker is drawn from the same end as the camera, and shows your aim while you pitch.
- The pitcher and batter use the approved smooth body by default. `?rig=old` shows the earlier figures, `?rig=parts` the stacked-part body.
- Fixed: a game started just after the page loaded could show no players.
- No change in play: determinism and fingerprints are unchanged.
- **Not verified:** a real phone, laptop or GPU; touch with real thumbs (emulated only); a full inning by hand; how the motion looks on a device.

## 0.15.0: figure sample, one pitcher and one batter on the shared rig (Dec 28, 2026)
- `?rig=new` puts the pitcher and batter on the engine's rig with the smooth body: a full delivery, and a stance, load, swing and follow-through with the bat in both hands. `?rig=parts` uses the stacked-part body. Without the option the game looks as before.
- Engine v0.23.0 (planted feet, carried momentum, baseball props, elbow and knee directions, cap colour).
- New: `tools/motion.mjs`, `tools/figurecost.cjs`, `docs/Figure sample.md`.
- No change in play: determinism and fingerprints are unchanged.
- **Not verified:** a real phone or GPU, how the motion looks by eye on a device, touch.

## 0.14.0: the Charlotte Lynxes (Dec 28, 2026)
- A fifteenth club, the Charlotte Lynxes (CLT), Triple-A, with a generated roster and their own park, Crown Field.
- Added at the end, so other rosters, matches and share links are unchanged. The daily game still draws from the first 14 clubs.
- Crown Field uses the existing skyline and stadium builders; its signature stadium is step 7.
- **Not verified:** the new colours and park on a real phone.

## 0.13.0: the "why" line, suggested plays and the rules guide (Dec 28, 2026)
- A short line explains a surprising call (force out, tag-up, infield fly, dropped third strike, foul tip, a run that did not count). Menu: Explain calls, All, Surprising only (default) or Off.
- Suggested plays: on for Rookie, off above (menu: Suggested plays). Only actions the game can perform are offered, which today is the intentional walk; steals, bunts and substitutions follow in the depth step.
- The rules engine now also covers steals, caught stealing, pickoffs, wild pitches, passed balls, substitutions, the three-batter minimum and no re-entry, lists the legal actions, and has MLB and Triple-A profiles.
- New: `docs/Baseball rules guide.md`.
- No change in play: fingerprints are identical.
- **Not verified:** where the "why" line sits on a real phone during a game.

## 0.12.0: foul tips, dropped third strikes, infield flies and intentional walks (Dec 28, 2026)
- A foul tip (the catcher holds a nicked ball) is a strike, so it can be strike three.
- A third strike the catcher does not hold lets the batter run, if first base is empty or there are two out.
- Infield fly: with runners on first and second and fewer than two out, an easy infield pop-up puts the batter out at once.
- Intentional walk: the Walk button (or I) when you pitch. The computer uses it late in close games.
- The rules engine also handles a foul bunt with two strikes; bunting itself arrives in a later step.
- Balance baseline (30 games of 9 innings): strikeouts 16.9% to 21.93%, walks 5.95% to 5.33%, runs per team 2.41 to 2.32, home runs 1.95% to 2.23%.
- On narrow phone screens the pitch buttons now sit above PITCH and the tool buttons, so they no longer overlap them.
- **Not verified:** the Walk button and the new banners on a real phone. A dropped third strike is shown as a result, with no animation of the throw.

## 0.11.0: scoring a play by the rules (Dec 28, 2026)
- A hit stays a hit when another runner is thrown out going for an extra base, or the batter is thrown out stretching ("Single, out at second"). It is a fielder's choice only when the defence forces a runner, or an infielder cuts one down.
- Errors are recorded with runners on: a fumble or bad throw that saves an out, or gives away a base. Hard or stretching chances count as hits.
- A game-ending hit that is not a home run counts only the winning run.
- Plays are named: sacrifice fly, double play (catches included), triple play, inside-the-park home run.
- A third-out strikeout is credited to the right team, and a run walked in gets the run sound and cheer.
- Over 1,500 computer games of 3 innings: errors recorded on 910, reached on error 526 (395 before), fielder's choice 1,683. Balance baseline: runs per team 2.45 to 2.41, home runs 1.59% to 1.95% (inside-the-park homers now count as home runs).
- Inside-the-park home runs turn up about once in 11 games, far more than real baseball. They happened before and were called triples; the running and fielding tuning is for step 5.
- **Not verified:** the new captions on a real phone.

## 0.10.0: running the bases by the rules (Dec 28, 2026)
- A forced runner stays forced until they reach the next base, even after the batter passes first.
- Two runners can no longer end up on one base (one used to vanish), and nobody passes the runner in front.
- After any caught fly, runners who left their base must go back, and a throw there puts them out. Foul flies are now live: runners may tag up.
- The player who walks or is hit by a pitch is the one who goes to first (it was the next batter), and walked runners are now drawn on their base.
- A caught third out never lets a run count.
- Play has changed, so links shared from earlier versions show the "different version" note and today's daily game changes.
- Over 1,500 computer games of 3 innings: force outs 5,535 to 6,386, tag outs 853 to 670, runs 3,767 to 3,639. Balance baseline (30 games of 9 innings): runs per team 2.87 to 2.45, strikeouts 17.11% to 16.9%, walks 5.81% to 5.95%, home runs 2.1% to 1.59%. The small sample swings more than the large one.
- **Not verified:** how runners turning back looks, and anything on a real phone. Computer runners rarely leave early or tag up on a foul, so those two calls are covered by tests more than by play.

## 0.9.5: the Chicago Gales (Dec 28, 2026)
- The Chicago Lynx are now the Chicago Gales, so the coming Charlotte Lynxes have the name to themselves. Only the name changes: the roster, links, daily games and fingerprints are the same.
- **Not verified:** nothing on a real phone.

## 0.9.4: the rules move into one module (Dec 28, 2026)
- Step 2, first part. `src/rules/` now holds the score book, the force rule and the scoring of a ball in play. `apply(state, event)` returns the new state, what happened, a rule id and a plain-English reason. **No change in play:** fingerprints are identical and balance is unchanged.
- Known faults are carried over unchanged and fixed in later parts. Two were found in this move: a walk or hit by pitch puts the next batter on first, and a strikeout that ends a half is counted for the wrong team.
- **Not verified:** nothing on a real phone.

## 0.9.3: logs from failed browser checks (Dec 28, 2026)
- A failed browser job now uploads logs with its screenshots: the check's own output, the page's console and failed requests, and the preview server's output. **No game change.**
- **Not verified:** nothing further on a real phone or GPU.

## 0.9.2: CI and a frame-rate readout (Dec 28, 2026)
- CI runs its jobs side by side, with one `gate` check over all of them. Docs-only changes skip the browser jobs. `npm run check` runs the same locally.
- `?fps=1` shows frames a second, the longest frame, the graphics tier and draw calls. Off by default; no other change to the game.
- **Not verified:** the readout on a real phone.

## 0.9.1: test tools (Dec 28, 2026)
- New checks: determinism, sim fingerprints, balance against a baseline (`tools/balance.mjs --check`), a browser smoke run and a phone layout check. **No game change.**
- Baselines are today's numbers, untuned: 2.87 runs per team per 9 innings, strikeouts 17.11%, walks 5.81%, home runs 2.1%.
- The phone check records today's faults in `tools/mobile.known.json`: in a game on a phone the controls overlap each other and several are under 44 px; menu selects are under 44 px.
- **Not verified:** a real phone or GPU, audio, touch.

## 0.9.0: engine v0.22.0 and the flagship plan (Dec 28, 2026)
- Engine pin v0.11.0 to v0.22.0. **No game change:** baseball imports nothing that changed, and the built bundle is byte for byte the same as before the bump. Replays and the crowd checked in headless Chromium.
- New: `HANDOFF.md`, `PROJECT_STATE.md`, `docs/Baseball roadmap.md`, and the flagship plan, session prompts and rig upgrade guide. The old finer output plan is removed.
- **Not verified:** a real phone or GPU, audio by ear, touch.

## Unreleased: engine pin v0.9.0 to v0.11.0 (Dec 24, 2026)
- `package.json` and the lock now pin engine v0.11.0 (v0.10.0 added the shared figure rig, v0.11.0 improved its face). Baseball imports neither the rig nor anything else that changed, so nothing should look different. `npm test` 20 pass. Not verified: the game in a browser (no smoke or look run here).

## Unreleased: figure-size report (camera standard, phase 1)
- New `test/figuresize.test.js`: lists every shot in `src/director.js` and prints the tallest a player appears (px at 1080p, 16:9 and portrait) against cricket's Broadcast figure (110 to 130 px). Report only; it does not fail on size yet (`CAP` is `Infinity` until set by eye). **No game change, no shot edited.**
- Pinned to engine v0.9.0 (`camera/figuresize.js`); the test now runs.
- Subject is the nearest of 16 sample figures (batter, catcher, umpire, pitcher, infield, outfield, runners) that is in frame, so `tv` reports the pitcher (about 430 px), not the batter the plan quotes (about 310 px).
- **Not verified:** the table was produced against the tagged engine v0.9.0; numbers are maths from the shot definitions, not measured from a rendered frame; figure positions are my sample, not the live stage.

## 0.8.0: own repo
- Baseball moved out of the monorepo into this repo. It depends on `@prime-time/engine` v0.8.0 (git tag) and publishes alone to GitHub Pages. **No game change.**
- **Not verified:** the live site on a real browser, audio, a real GPU and touch devices.

# Earlier history (shared monorepo changelog; entries for other games included)


## 0.8.0: cricket brought up to v9.7.0
- `games/cricket` moves from v9.2.0 to v9.7.0 (polish parts one to three: ball look, whites and kits, floodlight shadows, secondary motion, screen finish, flags and bunting, tower lights, city glow, light beams, ball-tracking line, colour-blind cues, simguard, non-striker side). Done as a three-way merge (v9.2.0 base, this fork, v9.7.0) so the engine binders were kept; the standalone cricket repo was only read, never changed.
- **Engine changes (ports of upstream display changes):** `render/fxclock.js` `scaleProfile` (Reduced motion now turns hit-stop, slow motion, shake and punch fully off); `render/fxrender.js`, `render/glguard.js` (`createRenderer`), `render/post.js` (split-tone grade, depth of field); `scenery/backdrop.js`, `cities.js`, `skylife.js` (warm windows, floodlit landmarks, tower lights, city glow); `stadium/grounddress.js` and `stadium/stadium.js` (rim flags, light beams). The cricket binder `render/connect.js` gained `grassProfile` and `SIX_NUDGE`.
- Tests: engine 23, cricket 742 (the upstream suite is 755; 13 of its tests are the engine-owned `frame_pacing`, `layout`, `safe` and `turf` files that already live in `packages/engine/test`), template 2, golf 27, baseball 19, tennis 37. `npm run site` builds.
- **Not verified:** the cricket smoke, determinism and fingerprint tools (browser, not run); how the new looks render here (the engine ports are text merges, so a stadium or backdrop frame should be compared by eye with the standalone build); the engine test count was not raised for the new engine code.

## 0.7.1: one GitHub Pages site for every game
- `npm run site` builds every game and `scripts/assemble-site.mjs` puts them in `site/<game>/` with a landing page; `pages.yml` now publishes `site/` instead of the cricket build. The result is `https://<user>.github.io/<repo>/` with `/tennis/`, `/baseball/`, `/golf/` beside it.
- New games are one line in the `GAMES` list of the script. Cricket is only linked from the landing page (it keeps its own repo and site); remove its `url` and add a build to publish a copy here instead.
- `checks.yml` runs the tests and `npm run build:all`, so a game that does not build fails the check before deploy. The cricket-only browser jobs (smoke run, determinism, balance) and the "skip the browser checks" option are removed from the workflows; the cricket tools stay in `games/cricket/tools` and can be run by hand. Cricket's unit tests still run.
- New: `DEPLOY.md`, the deployment plan, and `CLAUDE.md`, the repo rules and commands for Claude Code sessions.
- Games already use relative asset paths and per-game storage keys (`tennis-*`, `baseball-*`, `cricket-*`), so they do not clash on one site. New games must prefix their keys.
- **No engine or game change.**

## 0.7.0: Tennis doubles, Grand Slam tour, two players, challenges
- **Doubles:** you and an AI partner against two AI players. Exactly one human; the partner and both opponents are AI. Four figures on court, wide doubles alleys, serve rotation across all four players, the server's partner at the net, partners kept apart, partner kit matches the team leader, names merged on the score bug (e.g. FER/MOR). You can take a ball off your partner by getting to it before they swing.
- **Two human players** on one keyboard (singles only): P1 WASD with F G H T Y and X, P2 arrows with J K L I O and Enter, one shared camera, gold and cyan rings under the players.
- **Line-call challenges:** 3 per set. Close calls (within 0.3 m of a line) can be wrong. Press X (Enter for P2) after a call to review it: slow-motion replay, a ball-mark graphic with millimetres and an IN or OUT verdict. An overturn is free, a wrong challenge costs one. Overturned faults replay the serve, overturned out calls give the point or a replay, overturned aces and winners are handled. The AI challenges too. A CHALLENGES row sits on the score bug.
- **Grand Slam tour** (`src/tour.js`, pure and tested): a calendar year of four slams, each an 8-player draw (quarter-final, semi-final, final) in your draw, seeded by points. You play your own matches, the rest are settled from ratings with a seeded RNG. Points 180 / 360 / 720 / 1300 carry over, losing plays out the slam, season table and summary (calendar slam, year-end No. 1). Progress is saved in localStorage.
- Menu: match type select (singles, doubles, two players) with partner and second opponent pickers, and a Grand Slam tour button. Tests: tennis 37.
- **No engine change.**
- **Not verified:** audio, a real GPU, how any of it feels to a person (play was driven by scripts through key events), touch devices, the browser announcer voice. Share links do not carry the doubles line-up. The challenge rate is a little high (about 2 per match) and has not been tuned by play.

## 0.6.0: Prime Time Tennis
- New game `games/tennis` on the engine: singles against an AI opponent, one set, a quick set or best of 3, at four Grand Slam venues in real cities with generic names and no real logos: Melbourne (hard, retractable roof), Paris (clay), London (grass, roof) and New York (hard, roof). Each has its own court surface and painted markings, a stadium bowl with crowd, umpire chair, line judges, ball kids, player chairs and parasols, a retractable roof that closes in rain, and a procedural city skyline in the right style.
- 16 fictional players (8 men, 8 women) with distinct styles and ratings per surface (baseline grinder, big server, serve and volley and so on). Easy, standard and pro assist and rookie, pro and champion difficulty.
- Controls: arrows or WASD move you and aim the shot; J topspin, K flat, L slice, I lob, O drop shot. Serving is a two-press toss and timing meter (J flat, K slice, L kick). Touch stick and buttons are included but untested on a device.
- Sim: fixed-step (120 Hz) seeded physics with spin, bounce by surface, net tape, line calls, a shot solver, a human-error model and an AI that plans intercepts. Full scoring (deuce, tie-breaks, sets), serve rotation and ends swapping, and a win-probability model. Tuned with `tools/balance.mjs` to tennis-like numbers (about 70% first serves in, 3 to 7% aces, 8 shots a point).
- TV presentation: fly-over and city shots, venue and matchup bumpers, player cards, a score bug with serve marker and a win-probability bar, serve speed tag, break and set point banners, a line-call close-up, commentary captions (optional browser voice), changeover and set-break scenes with stat cards, instant replays (automatic for aces, winners and long rallies) from the side and from above, and a trophy ceremony with confetti and final stat card.
- Sound is synthesised: racket and bounce by surface, net cord, line calls, rain, roof motor, fanfare.
- Daily match and share links (`#tennis=...`). Uses engine rng, states, esc, quality, glguard, fxclock, crowd mood and sides, replay, replayrig, audio and share. **No engine change.**
- Also fixed in baseball: the banner, bumper, replay tag and wipe lost their `position: fixed` when the script reset their class, so they could draw in the page flow instead of over the screen. The CSS now sets the position on those elements.
- Tests: tennis 17 (rules, win probability, full seeded matches at every venue, determinism, tennis-like statistics, view construction for every venue, camera shots, stage and broadcast). Whole workspace adds `npm test -w games/tennis`.
- **Not in the first cut:** player-chosen serve direction beyond holding a direction key. (Doubles, the tour, two players and challenges arrived in 0.7.0.)
- **Not verified:** audio (never heard, headless only), the look and speed on a real GPU (checked with headless software rendering, so the frame rate was never measured), real touch devices, how the controls feel to a person (play was only driven by a scripted bot through key events), the browser announcer voice.

## 0.5.0: Prime Time Baseball
- New game `games/baseball` on the engine. Full 3 or 9 inning game: you pitch and bat, an AI opponent does the other half, fielders and baserunners are all AI. Balls, strikes, outs, walks, errors, force and tag plays, runs scoring, extra innings, walk-off, a result screen.
- 14 ballparks in real US cities with generic names and no real stadium brands or logos: 8 major league (San Francisco, Chicago, St. Louis, New York, Atlanta, Denver, Phoenix, Houston) and 6 minor league (Raleigh and Omaha and Salt Lake City at Triple-A, Chattanooga at Double-A, Eugene and Dayton at Single-A). Each has its own fence shape, turf colours, crowd size and procedural city skyline (metropolis, lakefront, arch, bay, peaks, mesa, sunbelt, small town, grain, river bridge, pines, steeple). 14 clubs with real cities and fictional nicknames.
- Day, dusk and night with clear, overcast, rain and fog; stadium lights come on, rain streaks and thunder, fog and sky change with the choice. Menu has "auto" for time and weather (seeded).
- TV broadcast presentation: centre-field camera with named shots and cuts, score bug with count and bases, win-probability bar, strike-zone pitch tracker, pitch speed and type, batter and pitcher lower-thirds, line score, bumper cards, instant replay with tag and wipe, optional browser-speech announcer.
- Cutscenes: opening fly-over with LIVE, venue and matchup bumpers; half-inning orbit with line score; home-run sequence (bleachers then crowd, horn, organ); final card with Rematch, New game, Copy link. All skippable and switchable in the menu.
- Sound, all synthesised: bat crack, mitt pop, umpire calls, organ riffs, crowd (reacts to pressure), rain, thunder, chimes. Touch controls and portrait layout.
- Daily game and share links (`?a=&h=&i=&p=&t=&w=`). Uses engine rng, states, esc, quality, glguard, fxclock, crowd, replay, replayrig, audio and share. **No engine change.**
- Tests: baseball 19 (park data, geometry, flight, rules, win probability, determinism, 30 seeded full games, view construction for every park, time and weather, camera shots). Whole workspace: engine 23, cricket 714, template 2, golf 27, baseball 19. Seeded-sim balance over 30 nine-inning games: about 2.9 runs per team, 17% strikeouts, 6% walks, 2% home runs.
- **Not in the first cut:** stealing, bunting, pitching changes, pinch hitters, fielding or baserunning control, Home Run Derby.
- **Not verified:** audio (never heard; headless only), the look on a real GPU (checked with headless software rendering at low quality), real touch devices, the browser announcer, the home-run cutscene, replay, rain and human pitching and batting flows were only exercised in part. Cricket smoke, determinism and fingerprint tools were not run.

## 0.4.0: realistic golf courses
- Golf courses rebuilt. The ground has real elevation (a height function with fall, rolling hills, mounds, plateaus, bunker bowls, carved lakes, tilted and humped greens). The ball now follows it: bounces use the surface normal, rolling accelerates down slopes, putts break.
- Natural hole shapes: curved fairway ribbons with first cut, dogleg paths, irregular greens, fringe, kidney bunkers, ponds, creeks, island greens. A hole designer (`design.js`) turns a short spec into the shapes, a 2 m surface grid, trees and a validator (slopes, surfaces, length).
- Three courses of six holes, each with its own look and wind: Meridian Links (links), Cedar Ridge (parkland), Mesa Verde (desert). Tree kinds are pine, oak, palm, cactus, rock and shrub; trees are solid and stop low shots.
- New view: a 3D terrain mesh with a baked texture (mown stripes, fringe, bunker edges, shallow-water rings), water planes, instanced trees with shadow blobs, a sky dome with clouds, theme lighting and fog, a minimap, and a predicted-shot line.
- New HUD and controls: pin height above or below the ball, lie and slope, surface, a caddie on C (suggests a club, aim and power), course choice in the menu, best score per course, share links carry the course.
- Tests: golf 27 (was 16): terrain, slopes, trees, predicted shots, a caddie playing every hole of every course, view construction. Whole workspace: engine 23, cricket 714, template 2, golf 27. No engine change.
- Not run here: the game in a real browser (none available), so the look in 3D and the feel of the controls are unchecked. The painted ground textures and top-down layouts were rendered to images and checked by eye. Cricket smoke, determinism and fingerprint tools were not run.

## 0.3.0: Prime Time Golf
- New game `games/golf` on the engine: six holes (Meridian Links), four clubs, seeded wind, sand, water and out-of-bounds, sloped greens, a scorecard, a daily round and share links. Playable with keyboard, mouse drag or touch.
- Pure sim in `src/sim.js` (ball flight with drag and wind, bounce and roll by surface, cup capture, strokes and penalties, a flat-ground distance guide) and course data in `src/course.js`.
- Browser layer in `src/main.js` and `src/view.js`: the ground is painted from the hole's shapes onto one canvas texture, nothing is a file.
- Uses engine `rng`, `states`, `esc`, `quality`, `glguard`, `lens`, `audio` and `share`. No engine change was needed.
- Tests: golf 16 (physics, determinism, every hole finished by a computer player over 40 seeds, water, slope, putting, scoring, course data, view construction). Whole workspace: engine 23, cricket 714, template 2, golf 16.
- Not run here: the game in a real browser (none available), so the look and the feel of the controls are unchecked. The six holes were painted to an image and the layout checked by eye.

## 0.2.0: more extraction, a thinner game layer
- Engine grows from 26 to 48 modules. Game files that mixed generic code and cricket data now keep a thin binder with the same exports, so callers and tests are unchanged.
- Venues and stadium: `venueregistry`, `stadium` (scoreboard, celebration and sight-screen options), `groundprofile` generator, `grounddress`, `rural`, `crowd` base, `mapzoom`.
- Core: `eventlog`, `states`, `input`, `pad`, `touchlog`, `bugreport`.
- Presentation: `audio` synth base, `fxclock`, `replay`, `replayrig`, `lens`.
- Modes: `competition`, `series`, `savecode`, `share`.
- Tests: engine 23 (was 16), cricket 714, template 2; no cricket test edited.
- Differential checks against the original repo are identical except the order of validation messages for a broken venue entry (details in ENGINE.md).
- Not run here: smoke, determinism and fingerprint tools (no browser available).

## 0.1.0: engine extraction
- Forked from prime-time-cricket v9.2.0 (the original repo is untouched).
- npm workspaces: `packages/engine` (26 modules), `games/cricket` (the game, version unchanged at 9.2.0), `games/_template`.
- 119 imports rewritten to `@prime-time/engine/...`; no behavior change intended or made.
- Added `packages/engine/test/boundary.test.js` (the engine may not import a game), the template game and ENGINE.md.
- Tests: 727 before the split (714 + 13 moved to the engine), 732 now with the new boundary and template tests. Three tests changed paths only (esc, landmarks, release/version).
- CI: workflows run the browser tools from `games/cricket` and publish `games/cricket/dist`.
- Not run here: smoke, determinism and fingerprint tools (no browser available).
