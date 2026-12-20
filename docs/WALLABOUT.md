# Wallabout and the Brooklyn Navy Yard

From Vanderbilt Avenue look northwest across Flushing Avenue for the white piers, factory windows and round corner number of Building 77. Head east past the Clinton and Steiner gates and follow the greenway around the hospital grounds. Turn north beside the BQE onto Williamsburg Street West, then northwest on Kent toward Clymer. The [east extension](EAST.md) opens seven gates for free exploration, including Sands, Cumberland, Clinton and Kent. Building 77's forecourt is public in the game and its doors stop the player. Actual access and opening times are on the [Yard's visitor page](https://www.brooklynnavyyard.org/directions-map/).

## Ground controls

- [The perimeter line](../data/yardFence.json) is a single open trace from west to east and then north to the Kent gate at the Barge Basin. Coordinates use the game's local metres east and south. The public side is on the right as you follow the trace. The 1,685.93 m line includes the forecourt returns, gate openings and a 58.40 m extension from Kent Gate to the bulkhead. It follows the [NYC sidewalk survey](https://data.cityofnewyork.us/d/52n9-sdep), [March 2024 city orthophoto](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f) and [July 2026 Yard map](https://www.brooklynnavyyard.org/wp-content/uploads/2026/07/Tear-Off-Map-07162026-w-Legacy-Numbers.pdf). Along the 1,627.53 m street frontage the median distance to a mapped sidewalk is 0.98 m at 1 m intervals. The 90th percentile is 2.38 m. This is an estimated game boundary, with no claim to legal or survey precision. The line meets the frontage of BIN 3335143 and locally passes through the footprints of 3348100 and 3335125 for 12.64 m and 4.62 m. Those buildings also block walking.
- West of Kent Avenue the March 2024 orthophoto shows rows of parked trailers. The model places 43 trailers along the street-facing side of the lot. Their spacing, colors and hardware are estimates. A separate [game fence](../data/kentLot.json) follows the parcel side of the sidewalk. Walk or land on the asphalt and use the north and south driveways to reach Kent Avenue. The fence is an interpretation of the scene and makes no claim about present-day access.
- [NYC Building Footprints](https://data.cityofnewyork.us/d/5zhs-2jue) lists Building 77 as BIN 3335143 with a 228 ft roof height. [NYC Address Points](https://data.cityofnewyork.us/d/uf93-f8nk) locates 141 Flushing Avenue on this footprint. The existing nine-part model rises 69.49 m from its 3.13 m base to the center bulkhead at 72.62 m NAVD88. A 5 m square over the bulkhead has a median 2017 return elevation of 72.79 m. The frontage references [Marvel's exterior photograph](https://urbannext.net/building-77/) and [the renovation scope](https://www.plazaconstruction.com/projects/details/brooklyn-navy-yard-building-77/). The window divisions, sign sizes, ledges, booth details, trailers and colors are interpretations. No interiors are included.
- The [National Register district inventory](https://npgallery.nps.gov/pdfhost/docs/NRHP/Text/14000261.pdf#page=49) informed the transitions from chain link to masonry, including the hospital's stone base. The [NYC DOT greenway description, page 16](https://www.nyc.gov/html/dot/downloads/pdf/adopt-a-greenway-segments.pdf#page=16) and [city bike route data](https://data.cityofnewyork.us/d/mzxg-pwib) inform the two-way path. Its roughly 3 m riding surface bends around tree and fixture positions from both city packs. Markings, tapered edges and driveway crossings are illustrative.
- The BQE follows the [city street centerlines](https://data.cityofnewyork.us/d/inkn-q76z). The [May 2017 NYC point cloud](https://www.fisheries.noaa.gov/inport/item/64728/full-list) and [bare-earth DEM](https://www.fisheries.noaa.gov/inport/item/64732/full-list) distinguish the Park Avenue viaduct and street openings from the elevated embankments. The largest residual at the 32 profile controls is 0.045 m against the same median samples used to set the profile. This only measures the fit to those observations. The rendered surface has a 0.12 m offset to avoid flickering on the fill. The approach ends, deck width, girders, lights, abutments and column locations are approximations. Highway traffic, ramps and the rest of the BQE are outside this model.

| Crossing | Deck sample, m NAVD88 | Game ground, m NAVD88 | Deck minus ground, m |
| --- | ---: | ---: | ---: |
| Vanderbilt | 16.96 | 9.92 | 7.04 |
| Flushing | 11.56 | 5.34 | 6.22 |
| Kent | 9.82 | 3.12 | 6.70 |
| Wythe | 10.27 | 4.20 | 6.07 |

These differences include the thickness of the deck. They cannot be used as traffic clearances. See [survey credits and terms](SOURCES.md).

## Verification

From the repository root run the following commands. The Python check requires the local Williamsburg extracts, including the surface from `scripts/wburg_city_sources.py`. The browser checks use the development app at port 5178 by default. Set `APP` to select a different local build.

```sh
.venv/bin/python scripts/wallabout.py
node tests/wallabout.mjs
node tests/wallaboutScene.mjs
node tests/wallaboutScene.mjs wk
```

- The offline test uses the runtime height field and collision index. It checks the entire perimeter at a maximum spacing of 12 cm, both sides and center of the bike path, the shared outward route, Clymer Street and three BQE crossings. It also measures the nearest trunk or fixture to the greenway centerline.
- The scene test walks both ways from Vanderbilt to Clymer, about 3.06 km in total, through the live navigation code. It also walks another 725 m through the Steiner and hospital gates and across the freight lot, checks landing positions, visits eight daylight, snow and night views, and exercises walking and turning. Chrome was tested at 1360 × 840. Playwright WebKit simulated touch at 390 × 844 and 844 × 390 with synthetic pointer events. Physical iPhone and iOS Safari performance remain unverified.
- The custom group has 38 meshes and 110,838 triangles before view and distance culling. Seven fence sections share instanced trim and analytic wire coverage. Building detail, freight, the greenway and viaduct have independent distance limits. The floor and obstacle checks stay active at every viewing distance.
