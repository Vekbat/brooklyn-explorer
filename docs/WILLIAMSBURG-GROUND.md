# Williamsburg ground and street grade

The expansion uses the same local east/south metres, vertical datum and 256 m tile grid as the [original survey](SOURCES.md). A second height raster covers x = 384 to 2,688 and z = −3,968 to −128. It contains 1,153 × 1,921 signed 16-bit samples, 2 m apart, in 2 cm units. The renderer, walkers and building compiler all sample that grid. Inside the original core and its walking margin, the height difference stays within 6 cm. The west join can differ by 32 cm under the East River. Existing Brooklyn, harbor and Manhattan files remain usable independently.

## Inputs and interpretation

* City of New York, Quantum Spatial and Applied Geographics, [2017 bare-earth DEM via NOAA Digital Coast](https://www.fisheries.noaa.gov/inport/item/64732/full-list). Sheet [020](https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/dem/NYC_topobathy_BE_DEM_2017_9307/be_NYC_020.tif) was reused locally. Only the necessary block range of [025](https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/dem/NYC_topobathy_BE_DEM_2017_9307/be_NYC_025.tif) was acquired. The code converts US survey feet to metres and uses the project's NAVD88 frame. Open water gaps are filled before filtering and the [borough coastline](https://data.cityofnewyork.us/d/gthc-hcne) and [OTI piers](https://data.cityofnewyork.us/d/6hbv-tek4) then determine the land mask. Survey date, shoreline changes and local smoothing limit precision.
* © City of New York, NYC Office of Technology and Innovation. [2024 orthophotography](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with [NYC tile attribution](https://finder.nyc.gov/nyc-lib/tiles/index.html). March 2024 imagery was retrieved December 20, 2026 at Web Mercator level 19, cropped, reprojected, resampled, compressed to WebP and mixed with the original surface materials. Each new image and its mask cover 256 m at 1,024 pixels per side.
* [NYC streets](https://data.cityofnewyork.us/d/inkn-q76z), [roadbeds](https://data.cityofnewyork.us/d/i36f-5ih7), [sidewalks](https://data.cityofnewyork.us/d/52n9-sdep), [medians](https://data.cityofnewyork.us/d/ees7-4ufv), [plazas](https://data.cityofnewyork.us/d/ue2e-9jm2), [parks](https://data.cityofnewyork.us/d/y6ja-fw4f), [structures](https://data.cityofnewyork.us/d/r9cu-9r7b) and [building footprints](https://data.cityofnewyork.us/d/5zhs-2jue) are public records from NYC Open Data under the [city's terms](https://www.nyc.gov/main/terms-of-use). Source queries, city layer versions and counts are stored in each local extract. Road markings use the same one-metre coverage grid that pedestrians consult.
* The [local boundary](../data/williamsburg.json) is rasterized into a distance field at 10 m spacing with 2 m codes up to 510 m. Credit for adapted neighborhood geometry goes to NYC Neighborhood Boundaries contributors, derived from Zillow, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The derived distance field shares these terms. See the [boundary record](../data/BOUNDARIES.md).

The DEM sees the trench beneath Broadway and South 9th Street. The walkable surface uses NYC structure IDs 19230000024.0 and 19230000023.0 with a fitted grade around 12.5 m on Broadway. This single-height representation does not model travel through the trench under those decks. At Domino the 2017 survey predates the park. The reconstructed promenade follows surviving quay elevations with a narrow edge allowance to keep the railing on dry terrain. At the South Williamsburg landing, pier 19280000172.0 supplies the dock height. The waterfront corrections and slope filtering are visual estimates. The model cannot establish access, safety or current site conditions.

## Rebuilding the addition

Use the project's Python environment and run from the repository root. Keep the existing base assets and survey cache. A fresh cache first needs the original DEM from `sh scripts/dem.sh`, the borough land polygons from [other.py](../scripts/other.py), and the original road, walk, plaza, park, median and footprint extracts from [fetch.py](../scripts/fetch.py). The second pass over the shared tiles needs those original polygons to preserve sidewalks that cross a query boundary.

```sh
python scripts/wburg_survey.py
python scripts/wburg_terrain.py
python scripts/wburg_ground.py
python scripts/williamsburg.py
python scripts/wburg_ground_check.py
node tests/wburgGround.mjs
node tests/wburgGround.mjs phone
```

Rebuild the city's Williamsburg survey after changing terrain because foundations and street objects use the delivered heights. The [ground builder](../scripts/wburg_ground.py) accepts `photos`, `ground` and `masks` separately. It reuses cached source imagery and existing tile pairs. To force a new tile render, move only the affected new pairs out of `public/world/ground` before running the ground stage. The [tile manifest](../data/wburg-ground.json) identifies the 80 new pairs and four additional shared masks. Original photographs are reused at shared locations.

## Verification

The [Python check](../scripts/wburg_ground_check.py) decodes each ground pair in the new survey, checks the entire 365 m margin and samples the route, mapped ground streets and paths at intervals of at most 20 cm. It excludes nonpedestrian roads and mid-river routes. The observed maximum rises or drops were 11.09 cm on 36.52 km of ground streets and paths, and 9.90 cm across the two connected walks. The test fails above 16 cm. The check also covers the two deck approaches and three lines across the length of the promenade.

The [runtime check](../tests/wburgGround.mjs) imports the actual samplers and exercises tile loading, disposal, street masks and fog with local assets and stub image decoders. The original 182 tile pairs plus 80 new pairs share a single cache. A touch client normally loads six tiles and retains up to two more during transitions. The desktop policy is 13 plus two. The road mask uses three 4,096 × 2,048 R8 pages in a single WebGL 2 array texture. Two pages overlap the original survey by two rows and the third stores Williamsburg with transposed axes. The east survey fits into two unused strips on the first and third pages. The two strips overlap by one texel on each side of the split to preserve linear filtering. The lamp map keeps its 2 m pitch and covers 2,496 × 2,880 texels. The detailed ground shader still uses 16 fragment samplers. Check the linked count with [groundBudget.mjs](../tests/groundBudget.mjs) in browser QA.
