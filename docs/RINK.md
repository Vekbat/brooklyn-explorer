# Roebling Rink at Emily Warren Roebling Plaza

Open **Places → Roebling Rink** to stand just inside the ice and look toward the Brooklyn tower. Turn around to see two open gates to the changing canopy. Both aisles lead past benches to steps on the plaza sides. The existing **Brooklyn Bridge** destination remains on the upper boardwalk.

## December 13, 2026

The [park’s October 26 announcement](https://brooklynbridgepark.org/press-releases/ice-skating-season-at-roebling-rink-at-brooklyn-bridge-park-returns-november-14/) and the [rink operator](https://www.roeblingrink.com/) place this season under the Brooklyn Bridge from November 14, 2026 through January 31, 2027. This supports the seasonal model. The exact layout, equipment, attendance and operating status on December 13 were not independently observed. The visitors are static illustrative figures. Model access is independent of real admission, hours and closures.

## Site fit and sources

Sources consulted December 13, 2026. The geometry in [rink.ts](../src/rink.ts) uses the [bridge survey frame](BRIDGES.md). The origin is the modeled Brooklyn tower center at x −960.25 m, z −1454.40 m. The u axis points toward Brooklyn along the deck. Positive d points southwest. Elevations use metres in the viewer’s NAVD88 frame.

| Evidence | Interpretation |
| --- | --- |
| [Brooklyn Bridge Park’s July 31, 2024 RFP](https://a856-cityrecord.nyc.gov/RequestDetail/20240726122), [site description pp. 3–4](https://a856-cityrecord.nyc.gov/Search/GetFile?documentId=38510&requestId=20240726122&requestStatus=Archived&sectionId=6#page=3) | The roughly 31,000 ft² concession extends between the bridge footing, planted berm, lawn and Water Street. It includes circulation and support areas. |
| [Exhibit A pp. 15–18](https://a856-cityrecord.nyc.gov/Search/GetFile?documentId=38511&requestId=20240726122&requestStatus=Archived&sectionId=6#page=16) | The previous plan establishes the long axis, ice location, service shelter, edge stairs, changing benches, narrow entrance hall and separate box office. Scaling against dimensioned spans including 14 ft on p. 16 suggests about 33 × 27 m of ice. A historic plan cannot establish the precise 2026 arrangement. |
| [Brooklyn Bridge Park gallery](https://brooklynbridgepark.org/things-to-do/ice-skating/), [park oblique view](https://brooklynbridgepark.org/wp-content/uploads/2023/10/Ice-Rink-Brooklyn-Bridge-Beauty-updated-2024-1-scaled.jpg), [Alexa Hoyer, December 27, 2024](https://brooklynbridgepark.org/wp-content/uploads/2023/11/Roebling-Rink-12.27.24-Alexa-Hoyer-13-scaled.jpg) | Reference for the relationship to the masonry, tower apron, boards, service shelter, light supports, festoons and skating aids. These images and the procurement drawings are visual references only. The distributed model contains no copies or extracts from them. |
| © City of New York, OTI [2024 orthophoto service](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f), [CC BY 4.0](https://finder.nyc.gov/nyc-lib/tiles/index.html) | Reprojected March 14–24, 2024 imagery checks the crossing, shoreline and lawn edge. The deck obscures most of the site, and the flight predates the modeled season. |
| NYC Open Data [sidewalks](https://data.cityofnewyork.us/d/52n9-sdep), [building footprints](https://data.cityofnewyork.us/d/5zhs-2jue), [city terms](https://www.nyc.gov/main/terms-of-use) | April 2024 planimetrics and building records updated December 6, 2026 set the paved footprint and neighboring structures. Site measurement dates vary. |
| NYC [2017 bare-earth DEM via NOAA](https://www.fisheries.noaa.gov/inport/item/64732/full-list) | The local terrain samples this older elevation survey on a 2 m grid. It predates the completed plaza. Current levels and step details are estimates. |
| [Mint everyday people](https://mint.gg/free-3d-models/collection/everyday-people), [project source record](SOURCES.md) | Existing simplified CC0 figures, scaled and posed on original blade geometry. No new downloaded model or texture is needed. |

The modeled ice covers u 23.92–56.84 m and d −19.08–7.75 m. Its center is about 40.70387° N, 73.99398° W. The 883 m² surface sits at y 3.54 m, about 0.62–0.86 m above the sampled terrain. The 13.58 m gap between the fence and ice includes a small service area. The ice, shelter, changing canopy, steps, rental hall and booth all fit the cached sidewalk polygons. Their combined plan has zero measured overlap with mapped building footprints. The cache check found no trees, parked vehicles or pedestrians within 0.7 m of those plan footprints. The extra strip of paving adjoining the tower uses the park photographs where the sidewalk polygon stops at the bollard line.

The model uses original geometry, generated blade tracings, clear panel shaders, environment reflections and modeled rail caps. The nearby ice reflects the skaters. Bodies, blades, and contact shadows glide on three nested oval lanes within 90 m of the camera. Reflections use the same transforms. The animation pauses in dialogs and with reduced motion. Touch devices use a smaller scratch texture and six figures instead of eleven. Fine fixtures and figures disappear at distance. The underside bracing, masonry joints, colors, plants, signage, exact bulb spacing and each temporary structure are estimates. Collision follows the main rails, equipment, seating, steps and tower. Some small visual details and figures can be passed through. The support tents beyond the changing area have no explorable interior.

## Reproduce the checks

With the project’s geospatial caches prepared, run the spatial check and TypeScript compiler from the project root. For the browser check, start the local viewer on port 5178 with `npm run dev` in a separate terminal.

```sh
.venv/bin/python scripts/rink.py
npx tsc --noEmit
node tests/rink-check.mjs
```

[Spatial check](../scripts/rink.py) · [Browser check](../tests/rink-check.mjs)

The browser check uses the actual Places search and integrated navigation. It tests walking, turning, switching modes, landing on ice, returning to the rink and leaving it. Chrome uses a keyboard and mouse. Touch WebKit uses Playwright taps, a synthetic joystick gesture and a captured pointer drag. The checks ran in local desktop Chrome at 1360 × 840 and simulated WebKit at 390 × 844 and 844 × 390 CSS pixels. The phone checks used 2× scale. They do not establish performance or input behavior on a physical iPhone. The local test ignores Vite hot reloads so that a concurrent edit cannot return the camera to City Point during a gesture.

Each viewport passed 7,112 position and clearance samples at intervals up to 0.125 m. These cover both stairs, both gates, a plaza route around the northeast stair, the tower cross passage, the ice beneath the bridge and the upper boardwalk in both directions. The largest step was 0.146 m. At u 42 m and d 0 m, the modeled ice is at y 3.54 m and the pedestrian deck is at y 39.476 m. The collision checks also covered closed areas. No rink collision overlapped the 7,188 sampled positions on the three guided walks and flight. Returning to City Point hid all rink detail levels.
