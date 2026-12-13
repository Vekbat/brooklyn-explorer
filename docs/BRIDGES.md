# East River crossings and Brooklyn waterfront

The geometry in `src/bridges.ts` is a reconstruction for exploration. The strongest controls are published span lengths, the positions of the two Brooklyn towers, aerial outlines and the elevated decks visible in the 2017 laser returns. Colors, repeated details, minor slopes and the state of work on December 13, 2026 have lower confidence. The model is unsuitable for navigation, engineering measurements or determining public access.

Later work includes the [Canal Street arch and approach](CANAL.md), [Fulton Ferry Landing](LANDING.md), [waterfront paving](QUAYS.md), [walking surfaces](QUAYWALK.md) and [East River ferry](FERRY.md). The following captures also document earlier stages.

## Where to look

The app's DUMBO view looks up Washington Street at the Manhattan Bridge. On the Brooklyn Bridge, walk toward the arches and follow either side of the central stone pier through the wider wooden plaza. The Promenade faces north with the park and river to the left. These are reproducible `bk.place(x,z,h,bearing,pitch)` poses in the running app. Height is above the chosen surface, bearing is clockwise from north, and positive pitch looks up.

| View | Pose | Capture to check |
| --- | --- | --- |
| Brooklyn Bridge boardwalk | `-915.28,-1407.46,1.72,316.2,14` | Desktop · Portrait |
| Manhattan Bridge from Washington Street | `-557.3,-1346.8,1.72,3.7,9` | Street |
| Manhattan Bridge from the East River | `-693,-1719,57,125,-6` | Air |
| Both bridges looking toward Brooklyn | `-1600,-1800,195,111,-15` | Air |
| Promenade | `-1192.6,-774.4,1.72,12,0` | Desktop · Landscape |
| Empire Fulton Ferry lawn | `-785,-1454,1.72,306,6` | Carousel and bridge |
| Fulton Ferry Landing | `-1040,-1363,1.72,28,13` | Portrait |
| Pier 5 and the marina | `-1382,-567,55,268,-21` | Air |

## Coordinates, scale and surfaces

`scripts/geo.py` converts WGS84 longitude and latitude to NAD83 New York Long Island, EPSG 2263. Local coordinates subtract the projected origin at −73.983°, 40.691°, convert US survey feet to metres and reverse northing. World x points east, y up and z south. The bridge model normalizes a local axis along each crossing. Distance along it increases from the Brooklyn tower toward Brooklyn. A positive perpendicular offset points southwest. Tower locations below are model control points, rounded for reproducibility.

| Crossing | Brooklyn tower x, z | Manhattan tower x, z | Tower spacing | Modeled roadway y at towers / midspan |
| --- | --- | --- | --- | --- |
| Brooklyn | −960.25, −1454.40 | −1296.63, −1805.61 | 486.3084 m | 37.35 / 43.03 m |
| Manhattan | −542.55, −1565.26 | −716.22, −1978.29 | 448.056 m | 42.35 / 46.20 m lower deck |

The horizontal fit uses the city road and structure axes, tower footprints and known main spans. Road profiles interpolate selected NAVD88 first returns along the carriageways. A smooth curve spans the river. The Brooklyn Bridge center crossbeam ends around 41.6 m NAVD88, compared with a published clearance of 135 ft (41.1 m) above high water. These are different vertical references. The terrain's −1.6 m river is a rendering convention with no tide model. Horizontal positions and local heights can differ from survey by several metres. The full modeled approaches run into the city context beyond the official suspended spans.

`bridgeFloor(x,z,referenceY?)` returns an elevation in metres for the following surfaces. Omitting the third argument finds the upper pedestrian surface for a landing query. Walking supplies the current elevation so an underpass stays below the deck. The navigation layer uses the higher of the eligible surface and the local ground.

- **Brooklyn Bridge** has a 4.16 m timber walk that widens around the towers. The central masonry is excluded. The walk rises from about 42.35 m at the tower plazas to 46.22 m midspan. It extends from −1291.31 to +558 m on the local axis and then follows the curved Brooklyn approach to (−477.3, −810.2).
- **Manhattan Bridge** has two paths centered 17.38 m either side of the axis, from −1172.06 to +658 m. The southwest path represents the pedestrian side. Both paths are available in the simulation. The upper road is about 6.17 m above the lower road over the river.
- **Brooklyn Heights Promenade** runs 485.5 m on its straight alignment with a turn toward the northern overlook, rounded ends and a separate sloping Montague Street connection. It rises from 19.08 to 20.39 m. The bare-earth terrain represents Furman Street below. Separate highway decks run about 5.44 and 10.95 m below the promenade.
- **Sports areas** use dedicated slabs at Pier 2 (3.255 m) and Pier 5 (3.55 m). The two ordinary building shells for the Pier 2 open sheds and the glass carousel pavilion, BINs 3423335 and 3413769, are suppressed in the scene. This leaves the source records intact.

`adjustMarina(height)` runs before the ground meshes are built. It restores river elevations inside a bounded slip basin, removing a jagged copy of the narrow docks from the 2 m terrain. A separate 309-vertex mesh follows a clipped section of city hydrographic structure 19280000197.0. Small floating docks and boats are scenery. They have no landing surface. Nearby park paths and sports fields retain their ground or slab elevations.

## Source record

Consulted or acquired December 13, 2026. The observation and update dates below serve different purposes. The public reference pages informed dimensions and design only. Their photography, drawings and text are not bundled as assets. All modeled components use original geometry.

| Source and vintage | Coverage and use |
| --- | --- |
| NYC OTI [2024 orthophotos](https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_2024/MapServer), March 14–24, 2024, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Reprojected Web Mercator imagery for Brooklyn-side tower axes, shoreline, planting envelopes, piers and roof positions. |
| [NYC 2017 topobathymetry](https://data.cityofnewyork.us/d/7sc8-jtbz) via [NOAA Digital Coast](https://coast.noaa.gov/htdata/raster1/), May 2017 | Dataset 9306 first returns on a 0.5 m grid and dataset 9307 bare earth resampled to 2 m. The build converts the DEM from feet to NAVD88 metres. Laser maxima can represent poles, branches or suspended equipment. |
| NYC [centerline](https://data.cityofnewyork.us/d/inkn-q76z) updated December 13, 2026 and [building outlines](https://data.cityofnewyork.us/d/5zhs-2jue) updated December 6, 2026 | Road alignment, plaza connections, park pavilions and waterfront frontages. Individual capture dates unknown. |
| NYC [transportation structures](https://data.cityofnewyork.us/d/r9cu-9r7b), [hydrography structures](https://data.cityofnewyork.us/d/6hbv-tek4) and [parks](https://data.cityofnewyork.us/d/y6ja-fw4f), rows updated April 25, 2024 | Planimetric limits, including Promenade feature 21233000002.0, piers and marina. Individual capture dates unknown. The city vectors were converted from WGS84 to local metres. |
| [NYC DOT Brooklyn Bridge](https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml), [HAER NY-18](https://tile.loc.gov/storage-services/master/pnp/habshaer/ny/ny1200/ny1234/data/ny1234data.pdf) and [1883 construction account](https://en.wikisource.org/wiki/Popular_Science_Monthly/Volume_23/July_1883/Constructive_Elements_of_the_East_River_Bridge) | Main span 1,595.5 ft, tower height 276.6 ft, pointed portals, five current vehicle lanes and the separate 2021 cycleway. |
| [NYC DOT Manhattan Bridge](https://www.nyc.gov/html/dot/html/infrastructure/manhattan-bridge.shtml), [ASCE historical record](https://www.asce.org/about-civil-engineering/history-and-heritage/historic-landmarks/manhattan-bridge) and [tower reference](https://en.wikipedia.org/wiki/Manhattan_Bridge#Towers) | Main span 1,470 ft, two 725 ft suspended side spans, blue steel tower proportions, four main cables, seven vehicle lanes and four tracks. |
| [NYC DOT BQE Central](https://www.nyc.gov/html/dot/html/infrastructure/bqecentral.shtml) and [2017 bridge report](https://www.nyc.gov/html/dot/downloads/pdf/dot_bridgereport17.pdf#page=86) | Existing triple cantilever beneath Brooklyn Heights. Proposed reconstruction is excluded. |
| [Jane’s Carousel history](https://janescarousel.com/history/) and [Brooklyn Bridge Park pavilion](https://brooklynbridgepark.org/places-to-see/janes-carousel/) | The 1922 ride and modern pavilion informed the static horses, chariots, canopy and glass enclosure. |
| Brooklyn Bridge Park [Pier 2](https://brooklynbridgepark.org/places-to-see/pier-2/), [reused steel](https://brooklynbridgepark.org/articles/10-old-is-new-features-of-bbp/) and [Pier 3 opening](https://brooklynbridgepark.org/press-releases/brooklyn-bridge-park-opens-pier-3/) | Sports shed layout, reused frames and vegetation. Pier 3 opened July 2018, after the laser survey. |
| [Park maintenance notice](https://brooklynbridgepark.org/park-alert-closures/) and [Bargemusic directions](https://www.bargemusic.org/info-directions/) | The park announced work at the former Bargemusic slip in 2026. A work platform represents this activity. Its actual presence, equipment and position on December 13 are unverified. |

The cached city vector records do not specify individual license identifiers. See [NYC Open Data terms](https://opendata.cityofnewyork.us/overview/#termsofuse) and [NYC terms of use](https://www.nyc.gov/home/terms-of-use.page). NOAA source products retain their published metadata and use constraints. The tree script found 163 candidate crowns in selected park envelopes, using height, neighborhood variation and distance from mapped trees and structures. It estimates scale. Species and current condition are unknown. Additional Pier 3 trees follow seeded planting bands seen in the orthophoto.

## Rebuild and checks

Use the project's Python environment and existing building, pier, tree, LiDAR and bare-earth caches. The first command reports control elevations and geometry counts. The second updates only the three marked arrays inside `src/bridges.ts`. Consecutive refreshes with the same inputs produced the same file hash. The app requires no Python or additional network requests at runtime for these structures.

```sh
.venv/bin/python scripts/bridges.py
.venv/bin/python scripts/bridges.py --refresh
npx tsc --noEmit
```

With Vite serving the project on localhost port 5178, run the regression checks and recapture examples.

```sh
.venv/bin/python scripts/bridges.py --check
node tests/render.mjs bridge-bb65:-915.28,-1407.46,1.72,316.2,14 bridge-dum2:-557.3,-1346.8,1.72,3.7,9
node tests/render.mjs wk phone ui bridge-webkit-prom:-1192.6,-774.4,1.72,12,0
```

The local Chrome run sampled both directions at intervals of at most 0.25 m. It used the integrated floor, building collision and 0.63 m walking step checks with a 1.72 m eye. All 59,442 sample positions passed, including a new Canal Street connection. See the test output. The largest step was 0.0533 m on the Brooklyn Bridge, 0.1585 m on the Manhattan Bridge, 0.0269 m approaching the Promenade via Montague, 0.0007 m on the straight Promenade and zero on the two tested court routes. The test also checks two underpasses, the central stone pier exclusion and an open-water marina sample. It samples traversability directly and does not exercise user inputs.

Desktop Chromium and simulated WebKit at 390 × 844 and 844 × 390 were inspected. The initial landscape view showed broken stays. The revised view uses projected pixel coverage for thin wires. See also the earlier stair-stepped marina edges and the clipped dock mesh. These checks do not establish real iPhone Safari performance.

## Remaining limits

The detailed work concentrates on the river and Brooklyn. Manhattan approach roads fade into simplified surroundings. The Canal Street portal has a walkable opening. Several ramps and connections through the interchanges are omitted. The BQE retaining walls and road transitions are approximate. Deck furnishings use distance-based detail, so fences, road markings and light poles can appear or disappear. The bridge surfaces and paths are continuous through the tested lines, but decorative rails, equipment and some piers and underpasses lack individual collision geometry. Other Promenade entrances have less verification than Montague. Moored craft, seasonal vegetation, flags, lamp positions, masonry joints, cable sag and paint colors are illustrative. Newer elevation surveys, dated close-range street views and as-built approach drawings would improve these areas.
