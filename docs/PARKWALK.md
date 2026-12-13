# Fort Greene Park on foot

The west entrance is beside Brooklyn Hospital on DeKalb Avenue at about 40.689888° N, 73.977110° W. Follow the two short flights uphill. The left fork leads to the monument. The right fork winds through a planted elbow toward the tennis courts. [The new detail](../src/parkwalk.ts) follows about 4,205 m² of paths. The existing [landmark module](LANDMARKS.md) supplies the monumental staircase, upper terrace, visitor center, six tennis courts, posts and rails. [Canopy](CANOPY.md) supplies the trees.

## Evidence and interpretation

The following sources were consulted December 13, 2026. [NYC Open Data terms](https://opendata.cityofnewyork.us/overview/#termsofuse) apply to the city records. Individual field dates can predate database updates.

- [NYC Parks project 9990](https://data.cityofnewyork.us/resource/4hcv-tc5r.json?trackerid=9990) reported 5% procurement and 0% construction on December 10, 2026. The [Capital Project Tracker](https://data.cityofnewyork.us/d/4hcv-tc5r) and [Fort Greene Park Conservancy](https://www.fortgreenepark.org/all-initiatives/upcoming-capital-work-in-fort-greene-park) identify the reconstruction scope. The model retains the existing stair arrangement. Proposed accessibility upgrades, new lights and the redesigned plaza have no confirmed completion here. Temporary closures and localized repairs on December 13 remain unknown.
- The city’s [sidewalk](https://data.cityofnewyork.us/d/52n9-sdep) polygon 19380004286.0 and [open space](https://data.cityofnewyork.us/d/y6ja-fw4f) B032 set the walk edges and park outline. Their local metadata records April 24 and 25, 2024 updates respectively. [NYC OTI orthophotos](https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_2024/MapServer) from March 14–24, 2024, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), were reprojected at zooms 19 and 20 to check the path network, bench groups, beds, court enclosure and triangular island.
- [NYC OTI LiDAR](https://data.cityofnewyork.us/d/7sc8-jtbz) from May 2017, [NOAA tile 990190](https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/9306/20170504_990190.copc.laz), resolves two steeper bands near local Z 113.4–110.5 and 100.1–97.6 m. Returns near X 689.55, Z 30.3 rise roughly 1.3 m above the island. The 2024 image shows a pale object there, interpreted as a boulder. Its shape is estimated. The walking surface uses the [2017 bare-earth DEM](https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/dem/NYC_topobathy_BE_DEM_2017_9307/be_NYC_020.tif), resampled on the city’s 2 m mesh. [Coordinate conversion](../scripts/geo.py) uses local metres east and south with NAVD88 heights.
- [NYC Parks site photos, Figure A-15](https://a002-ceqraccess.nyc.gov/Handlers/ProjectFile.ashx?file=MjAyMlwyMkRQUjAwOUtcZWFzXDIyRFBSMDA5S19FQVNfMDYwMjIwMjMucGRm0&signature=d0dfde990e6a7bda91772edaf967bf5c608dd19a#page=42) show the stair cheeks and hospital-side ironwork. [West Park Landscape photos, pages 8–12](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20210622/Fort-Greene-Park.pdf#page=8) show the asphalt, lamps, seating and chain-link court enclosure. [NYC Parks’ forest plan](https://www.nycgovparks.org/pagefiles/15/Ft-Greene-Urban-Forest-Management-Plan.pdf#page=9) describes the perimeter stone wall. The reports inform the geometry. Photograph capture dates are unknown. No report photographs are packaged in the scene.

The two sets of eight and seven treads, the cheek widths, the roughly 157 m stretch of stone wall, gate opening in the wire fabric and furniture designs are estimates. Twelve of the 20 benches use candidate positions from imagery. Eight more seats, 17 lamps and seven bins follow observed patterns with approximate positions. The 12 planting clusters, worn grass, leaf litter and paving variation are illustrative. Exact winter conditions, fixture inventory and the remainder of the park perimeter are unverified.

## Checks

Run these from the project root after preparing the city caches and walking routes. The final two commands use the preview on port 5178. Set APP to use another address.

```sh
.venv/bin/python scripts/parkwalk.py
npx tsc --noEmit
node tests/parkwalk-audit.mjs
node tests/parkwalk-audit.mjs phone
node tests/parkwalk-mobile.mjs
node tests/render.mjs parkwalk-entry:497.9,123.4,1.72,354,7 parkwalk-lane:498,63,1.72,357,3 parkwalk-island:666.54,19.87,1.72,105,1
```

[The generator](../scripts/parkwalk.py) fits the rough centers to unoccupied ground. Its fixture footprints clear the three route lines by at least 1.97 m. It tests each grass strip against the entire walkway and excludes the monument, principal steps and court envelope. Only leaf litter can drift over a curb. The model leaves navigation and collision geometry unchanged. Small furnishings, edging and the wire fabric are visual details.

The [geometry check](../tests/parkwalk-audit.mjs) raycast the park approach through 1,829 positions spaced at most 15 cm apart. Every sample hit a walk surface. The largest positive difference from the walking slope was 26.3 cm at the first flight. At a 1.72 m camera setting the smallest visual eye clearance was 1.46 m. The treads use a slight skew and crossfall to fit the hillside. Highlights on the nosings can shimmer when viewed at a distance.

| Local detail at normal zoom | Desktop | Touch |
| --- | ---: | ---: |
| Stored triangles | 91,200 | 73,396 |
| Conservative maximum before frustum culling | 55,936 | 48,038 |
| Maximum draws before frustum culling | 48 | 39 |
| Geometry and instance buffers | 5.43 MB | 3.99 MB |

The sweep expands the distance threshold by half the grid diagonal and ignores altitude. These are counts for this module in one pass. They exclude shared textures, driver allocations, other city geometry and additional render passes. They do not measure device frame rates.

### Render checks

Desktop Chrome used 1,280 × 800. Camera values give X, Z, eye height above ground, compass heading and pitch. [Simulated WebKit](../tests/parkwalk-mobile.mjs) repeated the entrance, island and wire views with touch enabled at 390 × 844 and 844 × 390, device scale 2. The six mobile views reported no page errors, warnings or failed requests. These checks cover the scene with the overlay hidden. A physical iPhone was unavailable for this check.

| Camera | View | Desktop check | Simulated WebKit layouts |
| --- | --- | --- | --- |
| 497.9, 123.4, 1.72, 354, 7 | Entrance | Both versions | Portrait · Landscape |
| 497.75, 116.3, 1.72, 355, −8 | Lower stairs | Uphill | |
| 496.7, 94.5, 1.72, 174, −19 | Hospital edge | Downhill | |
| 498, 63, 1.72, 357, 3 | West walk | Both versions | |
| 497, −55, 1.72, 51, 3 | Upper bend | Both versions | |
| 609, 1.3, 1.72, 115, 1 | Tennis path | Both versions | |
| 641, 23.5, 1.72, 185, −5 | Court fabric | Court | Portrait · Landscape |
| 666.54, 19.87, 1.72, 105, 1 | Lawn and benches | Island | Portrait · Landscape |
| 684.5, 33.7, 1.72, 50, −5 | Worn patch | Boulder | |
| 562.66, 84.27, 1.72, 49, −3 | Planted elbow | Winter stems | |
| 538.6, 127.5, 1.72, 291, 0 | DeKalb Avenue | Wall | |
| 560, 232, 142, 14, −34 | Overview | Aerial | |
