# Local verification

Run the [test matrix](../tests/release.mjs) against the built copy using the [reproduction steps](BUILD.md). The project keeps test scripts, inputs and a few [sample views](../README.md) in Git. Browser runs recreate screenshots and logs under `evidence/`. The district notes describe earlier survey comparisons and name captures from those local runs.

## South Williamsburg and Williamsburg

The connected map covers 13.585 km². The two new routes appear first in the route picker. They retain IDs 9 and 10 so existing routes keep their original IDs.

- [District walks](../tests/fullWilliamsburg.mjs) checks all 20 new starts and follows Lee Avenue to Broadway and Bedford to Montrose both ways in 20 cm steps. It also tests search, map fit and starting a reverse walk.
- [Expressway checks](../tests/bqe.mjs) compare deck heights with reference grades, follow five paths across the cut, check that walkers cannot reach the roadbed, and exercise traffic and pause. [City assembly](../tests/east-city.mjs) also checks for street props left over the openings.
- [Ground streaming](../tests/wburgGround.mjs) exercises the northern strip of the road mask and repeatedly enters and leaves the eastern overview. To check the horizon in Fly, use `window.bk.place(3850,-2200,140,90,-25)` in the local viewer console. The aerial imagery should fade into haze with no stretched rays at the right edge of the survey.
- The [ten-minute WebKit run](../tests/williamsburgSoak.mjs) starts in a fresh touch context, follows both walks at 4× with a rotation on each, then jumps between districts. It checks for reloads, lost graphics contexts and excess ground tiles. On a physical iPhone, repeat both walks in Safari, rotate during playback and roam for at least ten minutes. Watch for a tab reload or a graphics recovery prompt.

## Williamsburg extension

The [December 20 checks](WILLIAMSBURG.md) cover the expanded 7.238 km² world, new terrain, stations, six reversible routes and 61 named stops. The following notes record the earlier releases and their original test inventories.

## Test environments

Chrome and touch-enabled Playwright WebKit run on a Mac. WebKit emulates phone layouts and gestures using the Mac GPU. Physical iPhone frame rate, memory pressure, battery use and startup over cellular have not been measured. Previous simulator observations do not establish mobile Safari performance on hardware.

## After-dark source build

The [release matrix](../tests/release.mjs) lists 70 standard checks. Adding `--soak --measure` brings the total to 79. Run the full set before packaging a new archive. A selected run writes a separate report and leaves the full results intact.

The first full run passed 78 of 79 checks. In simulated phone WebKit, a field note prompt briefly overlapped the Dime Savings Bank card. The fix hides the prompt as soon as the card opens. After rebuilding, all six playback, identification and field note checks passed across the two browsers. The compiled JavaScript was byte-identical, and the only change to the compiled CSS was the prompt rule.

- [Light and sound](../tests/daylight.mjs) checks the clock through 6:30 PM, verifies that audio starts only after opt-in and measures the signal before muting. A saved night view keeps its exact minute and a 4:25 PM fallback for older viewers.
- [Street life](../tests/streetLife.mjs) follows moving vehicles from normal arrival views. [Night materials](../tests/nightMaterials.mjs) compares lit surfaces with nearby gaps on both bridges. [Ground rendering](../tests/groundBudget.mjs) counts active texture samplers in the linked shader against the device limit and a ceiling of 16.
- [The D train](../tests/train.mjs) covers boarding late in the crossing, getting off on the walkway and restoring traffic preferences. [Field notes](../tests/fieldNotes.mjs) checks all 67 markers. [Building identification](../tests/identify.mjs) checks that the nearby marker prompt disappears in the same interaction that opens the building card.
- [Photography](../tests/photography.mjs) checks image content and the change from daylight to night in a recorded clip. Run it with `fallback` to exercise animated PNG export. The WebKit test inspects the file passed to a simulated share API. It cannot establish that a physical phone saves or shares the file successfully.

On the development Mac, four circuits of all 53 viewpoints per browser completed without a lost WebGL context. The peak geometry, texture and shader program counts were unchanged from the second through the fourth circuit in each browser.

The table covers five scenes per run on December 20, 2026, before the prompt visibility fix. Each range spans the averages of the five scenes. The last column is the highest 95th-percentile frame interval across those scenes. All runs used the Mac GPU.

| Browser and render width | 1:10 PM fps | 6:30 PM fps | Longest p95 |
| --- | ---: | ---: | ---: |
| Chrome, 1,440 px | 60.0 | 60.0 | 16.8 ms |
| Chrome, 2,306 px | 60.0 | Unmeasured | 16.7 ms |
| WebKit simulated touch, 604 px | 59.9–60.0 | 60.0 | 18 ms |

## Original release verification

For v1.0.0, the [local playback check](../tests/playback.mjs) tested 443 resources, 24 compressed representations and 443 conditional requests. Both browser engines loaded the opening scene, the rink, the ferry and Boerum Hill with external requests blocked. Neither attempted a remote request.

Before the final bus, daylight and hosting changes, all 57 checks passed, including the 50 standard checks, both repeated-travel runs and five performance runs. The final build received focused regression checks. The repeated-travel and performance figures below come from the earlier run. A separate run using Playwright’s bundled Chromium passed 14 browser suites, including [ride controls](../tests/ride.mjs), [the photo outings](../tests/lastLight.mjs) and [boundary and search behavior](../tests/boundary.mjs). The [release check](../tests/releaseFiles.mjs) validates local Markdown targets, named viewer links, image selection and Git file sizes. It includes untracked files eligible for a first commit.

## Geometry and geographic coverage

The [area calculation](area-check.json) compares the selected neighborhood polygons against all 55 Brooklyn shapes in the pinned map. No part of the seven-area union or its 300 m buffer falls outside the selected tiles or camera bounds. [District counts and uncertainties](SOURCES.md) distinguish 11,521 source records from render parts. This does not imply that every door, interior, distant street, active site or source omission is represented.

- [Binary tests](../tests/geometry.mjs) checked 12,174 local components, 7,184 distant parts, 10,064 frontage references, 15 site overrides and the three ground paths. Zero reversed rings, near-zero rings under the test threshold or mismatched frontage references. The street pack contains 12,900 tree records. Landmark trees and exclusions alter the rendered count. There are 11,338 address records. The index includes 12,382 entries with aliases before filtering for walkable destinations inside the seven-neighborhood union.
- The bridge and waterfront check covered 59,442 positions in both directions, with 0 errors and a maximum sampled vertical step of 15.85 cm. See the [corrected Manhattan approach](CANAL.md), [water versus deck tests](../tests/decks.mjs) and [gangway clearance](LANDING.md).
- The [shoreline test](QUAYWALK.md) sampled all 51,280 mapped surface triangles after an independent review found differences between the visible paving and the collision floor. [Grade checks](grade-check.json) across 5,278 fronts leave two elevation changes over 1 m within 5 m, at 18 Sixth Avenue and Pacific Street. [Low-rise comparisons](LOWRISE.md) illustrate the 297 revised frontages.
- An isolated local copy regenerated the street stage and the skyline and height field from retained data. The 450 processed files and controls matched the original manifest byte for byte. The [release manifest](asset-sha256.json) now also covers the license notices, robots file and social preview image. This checks repeatability with the same inputs. Re-downloading from live city endpoints can yield different records.

The 512 × 512 distance field occupies 31,074 bytes compressed. At all 262,144 pixel centers the decoded value agreed with the seven-neighborhood geometry to within one metre after the 510 m cap. All 56,270 interior samples were zero. This checks distance encoding at the centers. The shader interpolates across ten-metre pixels. Walking and flying use polygon distances directly.

The [boundary checks](../tests/boundary.mjs) cover the 28 m allowance for border streets, the 160 m flight margin around the seven neighborhoods, orbit pivots, deck-only walks and older bookmarks. The [shore check](../tests/shore.mjs) compares both parts of the flight area with the Manhattan and Governors Island coast polygons and flies toward Manhattan until the camera stops. The closest river edges are 10.56 m from Manhattan and 607.23 m from Governors Island. The [ferry check](../tests/ferry-browser.mjs) samples the boat, passenger and chase camera every 10 cm or less around the loop in both moving and stationary views.

Twelve typed queries per engine covered search aliases and the edge cases at MetroTech Roadway and First Avenue. An additional sweep checked all 176 named streets and paths in the search index, ten station names, 13 train lines and 539 sampled addresses or aliases. All 704 returned locations per browser were walkable and inside the model. The full address sweep then queried all 12,382 index entries per browser and checked 8,540 returned results, including aliases. None were obstructed or outside the seven neighborhoods.

Submitting the additional 1,721 distant forms used the same 91 skyline groups. A comparison of six inland views in Chrome found the same draw counts and 10,693 to 17,204 more triangles per view.

## Travel and interaction

[Desktop](../tests/trace.mjs) and [WebKit](../tests/trace.mjs) both sampled the following route lines forward and backward using the navigation controller. Intervals were at most 20 cm while walking and 52 cm while flying. There were no blocked positions, clipping samples, excessive route steps or invalid poses. A separate continuous simulated W-key walk crossed the Downtown–Fort Greene boundary and displaced the camera about 333 m. Use these routes only to explore the model.

| Route | Length | Intervals per direction |
| --- | ---: | ---: |
| DeKalb Avenue to Fort Greene Park | 901.43 m | 4,508 |
| Fulton Mall and Borough Hall to the Promenade | 1,517.47 m | 7,588 |
| Downtown, Boerum Hill and Cobble Hill | 1,270.91 m | 6,355 |
| East River, DUMBO, Vinegar Hill and Bridge Plaza | 3,304.79 m | 6,356 |

An early duration cap made long cross-city transfers move up to 59.88 m in a 1/90 s simulated step. After adjusting flight duration, every ordered pair of different destinations was tested, 2,756 per browser. [Chrome](../tests/flyovers.mjs) and [WebKit](../tests/flyovers.mjs) reported no blocked jumps, collision samples or steps above the 55 m test threshold. The largest step was 48.20 m. This test advances the controller at a fixed interval. It does not measure rendered frame rate.

- [Chrome](../tests/smoke.mjs) and [WebKit touch](../tests/smoke.mjs) tested reset, mode changes, movement, landing, water rejection, searching, map gestures, address aliases, route controls, saved views, visibility and camera recovery. The Fort Greene landing returned to Walk at a 1.72 m eye height.
- Both [Chrome](../tests/placeLinks.mjs) and [touch WebKit](../tests/placeLinks.mjs) opened the [53 links in the guide](PLACES.md) at their target points. Back to an empty fragment restored City Point. An unknown place, a saved view name, raw coordinates and four other invalid fragments were ignored. Only the named public viewpoints have launch links.
- The [Fleet Street study](FLEET.md) checks the entrance at 13 screen sizes, including rotation and a manual turn. It covers 1,203 sidewalk samples, a 19.4 m walk in both directions and 12 vertical flight tests per browser. Review caught a canopy collision skipped at high speed and a cropped sign after rotation. Both were corrected and retested.
- The [mouse test](../tests/lock.mjs) verified capture, the aiming mark, identification, landing and release. An earlier unlock could cancel a new drag. A real release and a delayed event now both left a subsequent test drag free to rotate 30.45°. The [notebook test](../tests/notebook.mjs) checks two open tabs and storage failure. Saved views fall back to the current session when persistence is unavailable. The [bookmark reload check](../tests/boundary.mjs) verifies that renamed City Point views retain the wide portrait lens, flight views north of the Manhattan Bridge approach survive a reload, and older walks beyond the new boundary reopen at a safe flight height.
- [Daylight](../tests/daylight.mjs) checks the simulated sun and restored times. [Building identification](../tests/identify.mjs) distinguishes City Point towers by the surface selected. The [Chrome](../tests/recovery.mjs) and [WebKit](../tests/recovery.mjs) failure tests deliberately cause 503 responses and interrupt graphics. The resulting console errors are expected in those logs.

## Navigation, rides and winter light

- The [smoke test](../tests/smoke.mjs) projects the edges of the City Point signs and Dime clock at 1440 × 900 and 390 × 844. It also checks clearance from the nearest traffic signal. Route checks cover free look, **Face path**, leaving and rejoining at the saved distance, and Home undo.
- [Boarding checks](../tests/ride.mjs) covered six rides per browser, including the upper deck, both bus routes, direct vehicle taps, ride speeds, full turns, keyboard exits, the terminus and switching traffic off. The [curb survey](../scripts/buses.py) found 608 sidewalk or plaza positions. Both browsers checked 1,690 exits at half-metre intervals. All were walkable on the correct side of Fulton. The largest distance along the street from the front door to the exit was 11.34 m.
- [Daylight checks](../tests/daylight.mjs) for v1.0.0 verified the original 4:25 PM limit, clock hands, NYC time, the three original light presets, saved light and movement while the controls remain open. During a slider drag, the far shadow map refreshed at intervals of at least 65 ms. The [rink check](../tests/boundary.mjs) compared 11 desktop and six mobile skaters with their reflections, including a static interval under reduced motion. Touch FXAA was enabled at render scale 0.75 and disabled at 0.74.
- Both [Last Light](../tests/lastLight.mjs) outings produced three framed photos with reduced motion and with normal traffic, including a shutter lock on the moving ferry. The test checks exit and restored light, save and recall, and a three-photo result without pressing the shutter. A full WebKit run took 89.84 seconds from the first post-start observation to the contact sheet. The test used 390 × 844, 844 × 390 and 667 × 375, with twelve checks of the viewfinder and contact sheet against the simulated safe areas.

## Phone interaction

[Chrome touch](../tests/touch.mjs) and [Playwright WebKit](../tests/touch.mjs) exercise stick movement, camera drag, zoom, elevation, map movement and interruption. They use browser taps, Chrome touch input and synthetic pointer sequences in WebKit. [Rotation results](../tests/rotation.mjs) cover 13 viewport and safe-area combinations per browser, including 320 × 480, 466 × 678, 678 × 466, 390 × 844 and 844 × 390. Each browser sampled 2,236 control points and performed 52 speed selections during a paused flight. At 844 × 390, the active flight left 79.7% of the vertical center clear after the controls faded. A tap restored them without interrupting the route. Changes from independent review fixed speed overlap, rotation state and unwanted P or B characters in text fields.

Some headless WebKit windows on this Mac applied a scale and offset to mouse coordinates. The [pointer test helper](../tests/pointer.mjs) measures two trusted clicks on a temporary full-window button, checks two additional points within 2.6 CSS pixels, then removes it. Only automated mouse coordinates are adjusted. The viewer and native taps use the browser's normal inputs.

## Still images, movement and lighting

The illustrated guide (`Brooklyn-guide.pdf`, a separate release download) groups the 53 full-resolution 1440 × 900 viewpoint captures into nine outings. The pictures on pages 2 through 10 open the corresponding views on the default Mac server. [The generator](../scripts/guide.py) checked all 53 distinct destinations against the launch guide and the release pose list, including their visible names. Each page was inspected after rendering. Some PDF readers ask for confirmation before opening a local web address.

The separate **Brooklyn-tour.mp4** is a silent 1920 × 1080 H.264 film with 13 chapters. The [recording script](../scripts/tour.mjs) advanced the same running scene at fixed 30 Hz. The renderer waited for terrain loads without advancing the simulation. No recorded frame had a blocked camera or pending ground tile. All 1,653 frames decoded over 55.1 seconds. Chapter names and boundaries matched the recording script. A frame from each chapter was inspected. The film illustrates controlled motion. Use the browser timings below to judge interactive performance.

A fallback decoder needs to preserve the orientation of aerial imagery and other textures. The [Chrome](../tests/images.mjs) and [WebKit](../tests/images.mjs) tests decoded five textures each with the native decoder, an unavailable decoder and forced rejection. All dimensions and vertical orientations matched, all 18 prop models loaded and the largest mean channel difference from the native result was under one unit on a 0–255 scale.

The [reflection renderer](../src/reflections.ts) now draws one cube face per displayed frame during normal exploration. It retains the previous complete image until the new six faces and their capture center can switch together. Lighting changes restart a partial capture. [Chrome](../tests/reflections.mjs) and [WebKit](../tests/reflections.mjs) checks cover partial updates, interrupted captures, changes in lighting, tile arrivals and views outside the main terrain. Glass can still take a moment to catch up after a jump.

## Mac benchmarks and repeated travel

The [motion test](../tests/perf.mjs) measured five 7.5-second movements in each fresh headless browser on an Apple M3 Pro Mac. The cameras turned at City Point, above downtown and in Fort Greene Park, walked on the bridge and flew above the river. Startup covers navigation to a running scene with at least one detailed terrain tile. Other textures and street details can arrive later.

| Browser, viewport and scale | Initial buffer | Startup | Frame intervals | Mean fps across scenes | Highest 95th percentile | Longest interval |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Chrome, 1440 × 900 at 1× | 1440 × 900 | 2.372 s | 2,255 | 60 | 16.8 ms | 16.8 ms |
| Chrome, 1696 × 1104 at 2× | 2306 × 1501 | 2.267 s | 2,255 | 60 | 16.8 ms | 16.8 ms |
| WebKit touch, 390 × 844 at 3× | 604 × 1308 | 2.246 s | 2,250 | 59.9 to 60 | 18 ms | 31 ms |

The [frame controller](../src/pacing.ts) adjusts the drawing buffer under sustained load and lowers the refresh rate at rest. The averages describe frames submitted by the renderer. The test does not measure display or input latency. Simulated touch WebKit uses the Mac GPU. Physical iPhone frame rate, battery use, cellular startup and thermal behavior remain unmeasured.

The [travel test](../tests/traverse.mjs) recorded separate 13.2-second trips along Brooklyn Bridge, DeKalb Avenue at 2× and the waterfront flight at 2×. The last column counts intervals longer than 50 ms, including those during terrain streaming and reflection refreshes.

| Browser | Path | Distance | Mean fps | 95th percentile | Longest interval | Over 50 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Chrome | Bridge | 44.1 m | 60 | 16.8 ms | 16.8 ms | 0 |
| Chrome | Avenue | 100.6 m | 59.8 | 16.7 ms | 50 ms | 0 |
| Chrome | Waterfront | 1,667.3 m | 60 | 16.7 ms | 16.8 ms | 0 |
| WebKit touch | Bridge | 44.1 m | 59.8 | 18 ms | 42 ms | 0 |
| WebKit touch | Avenue | 100.4 m | 60 | 18 ms | 18 ms | 0 |
| WebKit touch | Waterfront | 1,667.0 m | 59.2 | 18 ms | 52 ms | 1 |

The [repeated travel check](../tests/soak.mjs) opened each of the 53 destinations four times, settling geometry before sampling. All 212 visits per engine completed without graphics errors, lost contexts, warnings or failed requests. The paired counts show peaks in rounds two and four. They describe objects tracked by the renderer. Total GPU allocations and system memory limits were not measured.

| Browser | Geometries | Textures | Shader programs | Peak detailed tiles / limit |
| --- | ---: | ---: | ---: | ---: |
| Chrome | 887 / 887 | 234 / 234 | 75 / 75 | 15 / 15 |
| WebKit touch | 847 / 847 | 197 / 197 | 73 / 73 | 7 / 8 |

## Where the reconstruction differs from the street

| Area | What remains uncertain | What would improve it |
| --- | --- | --- |
| Fleet Street and City Point | The tower identities and street side have multiple references. Door position within the bay, glass, two tree cuts, planter dimensions, surface seams, shop displays and reflections are estimates. Brooklyn Point's published and mapped roof heights differ. | Measured elevations, calibrated public sidewalk photos and a dated roof survey. |
| Albee Square and 9 DeKalb | The sidewalk shed can be toggled from the Dime Savings Bank card or Help. Its precise state on December 13 is unknown. Pools around the dome were left out because the completion date could not be confirmed. Some façade ornament and plaza furniture are simplified. | A same-week view around the bank, a roof photograph and confirmed completion dates. |
| Current development | One Third Avenue uses an October observation, with a frame about 51 m tall. The amount of fabric remaining at 120 Court, the fence line at 555 Fulton and activity at 95 Rockwell Place may differ. | New aerial coverage, dated construction photographs and subsequent signed-off records. See the [site audit](site-changes.json). |
| Ordinary streets and river | Some windows, masonry, doors, fire escapes and vehicles repeat. Some background roads, ramps, piers and low roofs rely on aerial color. Vehicles, pedestrians, buses, the ferry and the market are staged. They do not reproduce a particular moment. | Rights-cleared oblique photographs or a survey mesh, updated shore and street elevations and more street-level reference coverage. |
| Distant skyline | Selected silhouettes, two bridge spans and their approaches are modeled. Farther blocks are simplified. Aerial shadows, changes in detail, fine-line shimmer, sparse distant foliage and the edge of the detailed area can become visible in flight. | Contiguous newer terrain and imagery at several distances. Review any licensed mesh for sidewalk quality and coverage before replacing authored landmarks. |

This is an exterior model for exploration. It contains no navigable private interiors, precise unit views, live construction monitoring, live weather or real-world wayfinding guarantees. The [source record](SOURCES.md) separates dates of observation and publication and describes where inference was necessary.


## Rebuilding and delivery

The build checks the world geometry in both `public/` and `dist/`. [HTTP playback](../tests/playback.mjs) verifies each resource, gzip representation, ETag and conditional response. [Graphics recovery](../tests/recovery.mjs) deliberately causes 503 responses and a lost graphics context, then verifies a new document, scene frames, travel and Home. The [archive builder](../scripts/package.py) also checks the asset hashes, test bundle, captures, archive integrity and executable launcher. See [release attachments](BUILD.md#release-attachments) for the film and PDF.
