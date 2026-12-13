# The harbor beyond the piers

Choose **New York Harbor** in Places and turn west from the Brooklyn waterfront. Governors Island is to the left, Lower Manhattan to the right, with the Statue of Liberty and Jersey City farther away. The harbor outside the detailed Brooklyn area is background scenery. Flying is bounded, and walking and map landings are limited to the Brooklyn model and its modeled deck surfaces.

## Islands

The [NYC OTI building layer](https://data.cityofnewyork.us/d/5zhs-2jue) contributes 117 building features from the Governors Island selection and 22 from the Liberty and Ellis Island selection. In [the acquisition manifest](manifest.json) look for `island-buildings` and `liberty-buildings`. [Borough land polygons](https://data.cityofnewyork.us/d/gthc-hcne) locate the coast. The map uses the shore and pier polygons to distinguish the river, the harbor and the adjacent land.

The smoothed hills of Governors Island use the [2017 city elevation model](https://www.fisheries.noaa.gov/inport/item/64732/full-list) resampled every eight metres. At the much greater viewing distance to Ellis and Liberty, the island surfaces use nominal elevations of 3.15 and 4.88 m. The statue's outline is original geometry over the mapped footprint of Fort Wood. Its base, robe, crown, raised arm and torch use the [National Park Service dimensions](https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm) of about 93 m in total and 46 m for the sculpture, and its [southeast orientation](https://www.nps.gov/stli/planyourvisit/frequently-asked-questions-statue-of-liberty.htm). The silhouette is intended for views from Brooklyn. Fine sculpture, vegetation and the condition of the island buildings are unresolved.

## Across the Hudson

[USGS post-Sandy New Jersey LiDAR](https://www.fisheries.noaa.gov/inport/item/49867/full-list) from [NOAA Digital Coast product 4921](https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/4921/index.html) supplies the older portion of the Jersey City horizon. The three filenames carry March 26, 2014. The [manifest](manifest.json) records URLs, file dates, acquisition dates and hashes. These are open historical measurements subject to NOAA's temporal and accuracy caveats.

[harbor.py](../scripts/harbor.py) converts the horizontal positions from NAD83(2011) UTM 18N to EPSG 6539 and then scene metres. Vertical values are NAVD88 metres. It filters high first returns on a one-metre grid, rejects narrow shapes, extracts contours above 23 m and repeats at higher levels to separate tower crowns and podiums. This yields 248 segments. They can merge adjoining buildings or include tall machinery. The shore is generalized from [March 2024 OTI imagery](https://finder.nyc.gov/nyc-lib/tiles/index.html), © City of New York, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Render IDs in the 9,400,000 range identify synthetic pieces.

Nine modeled volumes add the approximate profiles of 99, 55 and 50 Hudson Street. Height checks use the [Council on Vertical Urbanism](https://www.skyscrapercenter.com/city/jersey-city), [Jersey City's site documents for 55 Hudson](https://data.jerseycitynj.gov/api/datasets/1.0/p2024-0040-55-hudson-st/attachments/staff_memo_p2024_0040_pdf/#page=1), an [August 2026 construction review](https://jerseydigs.com/downtown-jersey-city-construction-update/) and the [September 2026 topping out of 50 Hudson](https://www.desimone.com/newsroom/50-hudson-street-tops-out). Visible construction heights are estimates. These additions leave other changes since 2014 unresolved.

## Rendering limits

[Backdrop generation](../scripts/backdrop.py) packs the distant buildings separately. [Horizon geometry](../src/horizon.ts) adds spires and the statue. [The river shader](../src/river.ts) combines reflected geometry, sky and simulated waves. The waterline is fixed. Wave patterns, water color, wakes, wind and visibility are artistic choices. The east bank, piers and overpasses have [separate source notes](EASTBANK.md). Expect simplified textures, terrain, reflections and gaps beyond the seven neighborhoods, especially near the flight boundary.

