# Domino Park and the Refinery

Walk from South 5th Street to the esplanade, north along the rail past the syrup tanks and water plaza, then back to Grand Street under the elevated walk. The two [Places](../src/navigation.ts) stops sit on the waterfront. Both use a 1.72 m eye height. The [walk data](../data/northWalks.json) and [clearance test](../tests/domino.mjs) contain the turns.

| Place | Game X, Z in metres | Longitude, latitude | Bearing, pitch |
| --- | --- | --- | --- |
| Domino Park | 1254.89, −2627.01 | −73.9681426, 40.7146534 | 116°, 29.5° |
| Domino cranes | 1304.06, −2768.72 | −73.9675601, 40.7159293 | 45°, 20° |

## Survey and interpretation

The [site frame](../src/dominoSite.ts) puts the refinery near the origin of a grid aligned to River Street. The site axes run inland toward Kent Avenue (u) and south toward the bridge (v). In [project metres](../scripts/geo.py), rotate (u, v) by 0.334 radians and add (1324.8, −2602.75) to get east and south coordinates. Heights use NAVD88. Numeric precision preserves alignment in the model. Current construction and public access may differ.

[NYC building footprints](https://data.cityofnewyork.us/d/5zhs-2jue), [street centerlines](https://data.cityofnewyork.us/d/inkn-q76z) and [piers](https://data.cityofnewyork.us/d/6hbv-tek4) anchor the plans, roads and waterfront. They come from NYC Open Data under the [City's terms](https://www.nyc.gov/main/terms-of-use). A rotated survey grid over [March 2024 orthophotography](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f), © City of New York, NYC Office of Technology and Innovation, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), informed the locations of lawns, machinery and circulation. The reference tiles were reprojected, resampled and cropped for inspection. This landmark adds no photographic textures or online requests. The underlying [Williamsburg ground tiles](WILLIAMSBURG-GROUND.md) have separate imagery and terrain credits.

[NYC 2017 LiDAR via NOAA](https://www.fisheries.noaa.gov/inport/item/64728/full-list) supplies the historic elevations. The [May 4 cloud tile](https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/9306/20170504_992197.copc.laz) has 15,885,680 points. For a 120 × 130 m crop the project rasterizer took the highest first return in each 0.5 m cell, excluding noise. Chimney returns over 79 m spanned u = −25.49 to −19.96, v = −3.35 to 5.03 and peaked at 84.8 m. Sections across the two historic rooflines informed brick parapets around 50.6 m and 39.4 m. These heights approximate the surviving shell. The scan predates the glass vault, park and several towers.

| NYC BIN | Source footprint m² | Interpretation in the scene |
| --- | ---: | --- |
| 3335796 | 3,051 | The Refinery. Pierced masonry with a separate recessed glass enclosure, flue and illuminated river sign. [PAU](https://pau.studio/work/the-domino-sugar-refinery-reimagined/) and [Field Condition's photographs](https://www.fieldcondition.com/blog/2023/9/27/construction-update-domino-sugar-refinery-pau) informed the gap and openings. The [reported 235 ft height](https://newyorkyimby.com/2022/08/construction-rises-on-domino-sugar-refinery-redevelopment-at-292-kent-avenue-in-williamsburg-brooklyn.html) plus grade suggests a crown near 75.5 m. [Sign installation photos](https://newyorkyimby.com/2022/12/domino-sugar-signage-installed-atop-the-refinery-at-292-kent-avenue-in-williamsburg-brooklyn.html) informed the south offset and supporting steel. |
| 3425049 | 2,291 | [One South First and Ten Grand](https://cookfox.com/projects/one-south-first/). The upper bridge spans an opening between the wings. |
| 3425050 | 2,429 | [One Domino Square](https://www.dominopark.com/properties-apartments). Offset porcelain-clad towers over a common base. |
| 3425051 | 3,880 | [280 Kent Avenue in December 2026](https://newyorkyimby.com/2026/12/280-kent-avenues-north-tower-climbs-higher-over-williamsburg-brooklyn.html). The north tower, exposed floors, orange screens, low south mass and crane are a construction snapshot. Exact progress and crane position are estimates. |
| 3424711 | 5,184 | [325 Kent](https://www.dominopark.com/properties-apartments). Stepped sides, courtyard, elevated link and copper base. |
| 3426897 | 2,798 | [Domino Square](https://www.dominopark.com/domino-square). The mapped polygon covers the plaza, so three smaller volumes on the Kent side preserve the open centre and approaches. |
| 3426634 | 76 | The Tacocina kiosk, canopy and outdoor tables by the south end of the elevated walk. |

[TYLin](https://www.tylin.com/work/projects/domino-park) documents the two 80 ft gantries, screw conveyors and four 36 ft syrup tanks. The [ASLA New York project account](https://www.aslany.org/awards/domino-park/) describes the 21 salvaged columns and 88 fountain jets. The model lays out those columns and a 4 × 22 grid of nozzles. The [playground](https://www.dominopark.com/plan-your-visit/playground) and [Fog Bridge](https://www.dominopark.com/plan-your-visit/fog-bridge) are simplified landmarks. Park furniture, planting, lighting, lettering and façade rhythms are interpretations. Walk mode follows the reconstructed grade at the esplanade and passes beneath the Artifact Walk. The elevated deck, skating, fountain and misters are scenery. There are no interiors.

## Integration and checks

[The scene](../src/domino.ts) uses [batched façades](../src/dominoFacades.ts) and [park geometry](../src/dominoPark.ts). Apply `adjustDomino` after appending the Williamsburg rows and before constructing the collision index. It reuses existing row positions so frontage indices remain valid. Exclude `dominoBins` from both generic building passes. Append `dominoSolids` to the collision index and `dominoTrees` to the seasonal tree pass. Keep the building and park lights in the shared palette. The street reservation in [williamsburgData.ts](../src/williamsburgData.ts) prevents generic dressing from repopulating the esplanade.

Run from the repository root with the packed city available. The optional Python audit uses the [Williamsburg survey cache](wburg-survey.md) and checks the roof if it finds the tile in the local LiDAR cache, Williamsburg scratch data or `tmp/domino`. Supply `--lidar` with the downloaded tile path to require a particular file. No survey download is needed to run the game or JavaScript tests.

```sh
.venv/bin/python scripts/domino_survey.py
node_modules/.bin/tsc --noEmit
node tests/domino.mjs
node tests/dominoViews.mjs
```

The [geometry check](../tests/domino.mjs) exercises the packed ground, reversed waterfront route, Kent, River, South 3rd, Grand, plaza and refinery approaches. It covers row stability, major obstacles, bridge clearance and the tower openings. The [browser check](../tests/dominoViews.mjs) builds in memory, tests the complete navigation layer, searches for both stops and exercises walk and turn. It saves captures under `tmp/domino`. WebKit uses simulated touch at 390 × 844 and 844 × 390 with taps and pointer drags. Chromium uses a desktop viewport and keyboard movement.

The Domino group at the refinery stop counted 28 mesh batches with 107,203 triangles on desktop or 95,879 on touch before frustum culling. At the city origin the distant model counted 8 batches and 8,361 triangles. These counts exclude the shared city systems such as trees and shadows. Physical phone frame rates require device testing.
