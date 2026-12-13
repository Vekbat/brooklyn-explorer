# The Archway and Pearl Street Plaza

Choose **The Archway** in Places. Walk straight ahead from the Anchorage Place sidewalk, across the lane and through the market to Adams Street. **Pearl Street Plaza** starts in the outdoor aisle facing the holiday tree. To walk between the two starting points, follow the sidewalk along the brick factory and turn into the plaza east of the tree.

The scene represents the scheduled afternoon of Sunday, December 13, 2026. Geometry and materials are procedural. Older photographs informed architectural details and the seasonal arrangement. No reference photographs, vendor artwork, character designs or projection assets are embedded.

## What fixes the geometry

- The [city street centerline](https://data.cityofnewyork.us/d/inkn-q76z) anchors Water Street at the Brooklyn end of the Manhattan Bridge. The modeled vault center is at 40.703116° N, 73.988323° W, local X −450.093 m and Z −1345.377 m. The largest perpendicular offset at six nearby centerline vertices is 0.523 m. The old skewed support footprint would have put stone in the walking path. The scene replaces that support and preserves the separate bridge deck.
- The [September 8, 2008 NYC DOT reopening notice](https://www.nyc.gov/html/dot/html/pr2008/pr08_035.shtml) gives a 46 ft width, 152 ft length and 45 ft height. This gives a 14.02 m span, 46.33 m length and 13.72 m rise from modeled ground to the crown. The [2018 concession plan, Attachment A, printed page 8](https://a856-cityrecord.nyc.gov/Search/GetFile?documentId=21506&requestId=20180221024&requestStatus=Archived&sectionId=6#page=9) shows a narrower 42 ft 8 in opening and approximately 26 ft 11 in road strip. We interpret these as 13.00 m portal returns around a wider barrel, with roughly 8.2 m between the old walks.
- City of New York [May 2017 first returns](https://www.fisheries.noaa.gov/inport/item/64728/full-list) and [bare earth](https://www.fisheries.noaa.gov/inport/item/64732/full-list) via NOAA place ground near 4.30 m NAVD88. Returns sampled along the upper side galleries reach about 44.6 m centrally and 45.7–45.9 m farther out. The modeled cornice is 44.95 m and the end caps reach 45.94 m. Airborne measurements cannot resolve the interior. The semicircle, spring elevation of 11.015 m, pier profiles, decorative rings, underside and lighting are reconstructions. See the [district's Archway archive](https://dumbo.nyc/dumboarchway/) and [city plaza description](https://www.nyc.gov/site/cecm/permitting/pearl-street-archway.page).
- The [March 2024 city orthophoto](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f) and April 2024 OTI [plaza](https://data.cityofnewyork.us/d/ue2e-9jm2), [sidewalk](https://data.cityofnewyork.us/d/52n9-sdep) and [roadbed](https://data.cityofnewyork.us/d/i36f-5ih7) polygons inform the public approaches. NYC's [November 2025 restoration report](https://www.nyc.gov/site/ddc/about/press-releases/2025/pr-111925-DUMBO.page) describes the granite plaza, lighting and furniture. The custom surface covers the main pedestrian triangle. Some edge details and furniture are simplified.
- The [December 2026 footprint extract](https://data.cityofnewyork.us/d/5zhs-2jue) retains the original solid shell for BIN 3000026. The [Landmarks Preservation Commission report, PDF page 99](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=99) identifies 56 Pearl Street, also 155–167 Water Street, as a six-story 1891 mill. Four bays on Water, seven on Pearl, five on Anchorage Place and six to the rear follow that record. [NYC's plaza photograph](https://home4.nyc.gov/assets/sbs/images/content/neighborhoods/dumbo-pearl-street-plaza.jpg) informed the brick hood shapes, wide western brick panel and sills. Window shades, closures and exact heights of the bands are estimates.

## December installation

The Dumbo Improvement District lists the [December 13 Brooklyn Flea](https://dumbo.nyc/event/the-brooklyn-flea-holiday-market/2026-12-13/) from 10 am to 5 pm. Its [2026 holiday guide](https://dumbo.nyc/holidays/) locates the tree and mailbox in the plaza. A [2024 holiday photograph](https://www.timeout.com/newyork/news/heres-the-full-list-of-nyc-christmas-light-switch-on-dates-for-2024s-holiday-season-112624) informed their relationship to the mill. The scene uses 18 interior display groups and 12 outside tents to suggest a larger advertised market. Each outer canopy fits inside the city plaza polygon. Decorations, the estimated 7 m evergreen, kiosk, displays and people are illustrative. The actual setup, crowd, operating status and weather were not verified on site. Changing daylight leaves the market in place.

## Checks

From the repository root with the populated survey cache and dev server on port 5178, run the following commands.

```sh
.venv/bin/python scripts/archway.py
npx tsc --noEmit
node tests/archway-audit.mjs chrome webkit
```

- The [survey check](../tests/fixtures/archway-survey.json) places the first camera 1.40 m inside the sidewalk and the second 5.72 m inside the plaza. A 34.97 m test walk connects them on those polygons. Both ends of the 76 m through walk are outside the vault.
- The Chrome report and WebKit report cover forward and reverse walking, the connecting path, physical collision checks at 1,893 street and 6,006 upper deck points, and overlap checks against four existing guided routes. Both upper paths remain visible beside the colonnades. See the Adams and Pearl sides.
- Both Places, movement, turning, mode switching and return home were exercised in desktop Chrome and simulated touch WebKit at 390 × 844 and 844 × 390 CSS pixels. WebKit runs on the development Mac with touch emulation, taps and scripted pointer drags. Physical iPhone and iOS Safari performance are unverified. See the portrait entrance, portrait plaza, landscape passage and aerial view.
- The distance tiers remove the market at 108 m on touch devices, the detailed pavement at 145 m and the added mill facade at 221 m. Beyond 384 m a simpler perforated anchorage preserves its silhouette. Desktop thresholds are 165, 222, 355 and 582 m. Full nearby scene geometry here contributes about 57,300 touch or 71,400 desktop triangles before view culling, excluding shared people and the existing bridge. Small trim, cables, lights, branch tips and clothes have simplified or absent individual collisions. The walk tests cover this simulation only.

Data and links were checked December 13, 2026. See [source terms and coordinate conventions](SOURCES.md) and [bridge geometry](BRIDGES.md).
