# Williamsburg Bridge and Marcy Avenue

Choose **Williamsburg Bridge** to see the Brooklyn tower from Domino Park. Switch to blue hour for the cable lights. **Marcy Avenue** looks along Broadway near the stairs. Search for **Marcy Av Station** to face a nearby entrance.

The crossing and elevated line are scenery. Walk stays at street level, including under the approaches. The model adds no deck landing, train ride, ferry, flight area or station interior.

## Geometry

The axis runs east and south from the Brooklyn tower in local metres, with direction proportional to (1, 0.3986). A positive offset points toward South 6th Street. Broadway uses its own direction (1, 0.4475) from (2120, −1937). Coordinates use the project's [survey convention](BRIDGES.md#coordinates-scale-and-surfaces).

| Control | Local position or distance | Elevation in metres |
| --- | --- | --- |
| Manhattan tower | (690.98, −2597.27) | 38.98 road, 102.1 cable saddle |
| Brooklyn tower | (1144.00, −2416.70) | 38.98 road, 102.1 cable saddle |
| Main span midpoint | 243.84 m west of Brooklyn tower | 43.59 road, about 41.7 to the bottom flange |
| Kent Avenue | 143.2 m east | 33.8 road, 37.2 rail bed |
| Bedford Avenue | 538.2 m east | 22.3 road, 28.1 rail bed |
| Driggs Avenue | 681.2 m east | 18.5 road, 26.4 rail bed |
| Marcy Avenue | (2119.43, −1935.72) | 20.12 rail bed, 21.47 platform |

The two tower legs each have four posts, battered upper shafts, diagonal bracing, a lower arch and separate saddle housings. The 487.68 m span divides into 80 bays. Four cables converge in pairs toward midspan. Only the middle span carries suspenders. The short side spans have intermediate steel supports. The Brooklyn anchorage takes the place of the generic shell for BIN 3400004. The lower adjacent premises remain.

The elevated rail bed rises clear of the descending roadway and follows a reverse curve across the plaza. The two tracks spread toward the three tracks at Marcy Avenue. Both side platforms have stepped canopies, street stairs, elevators and entrance signs. The six subway search records use the stair mouths. Three stair positions shift across Broadway by 0.26, 1.07 and 2.91 m from the published points to fit the curb and neighboring walls.

## Evidence and limits

- [NYC DOT bridge facts and contract history](https://www.nyc.gov/html/dot/html/infrastructure/williamsburg-bridge.shtml) and [ASCE landmark record](https://www.asce.org/about-civil-engineering/history-and-heritage/historic-landmarks/williamsburg-bridge) supply the 1,600 ft main span, 135 ft center clearance, four cables, four paired roadways, rail configuration and steel construction. The [historic engineering record](https://tile.loc.gov/storage-services/master/pnp/habshaer/ny/ny1200/ny1263/data/ny1263data.pdf) gives additional context. The [tower and truss description](https://en.wikipedia.org/wiki/Williamsburg_Bridge#Description) and [Tony Hisgett's tower photograph](https://commons.wikimedia.org/wiki/File:Williamsburg_Bridge_3.jpg) inform the bracing, cable spacing, portal and pier details.
- [NYC transportation structures](https://data.cityofnewyork.us/d/r9cu-9r7b), feature 12230000004.0, [centerlines](https://data.cityofnewyork.us/d/inkn-q76z), [building footprints](https://data.cityofnewyork.us/d/5zhs-2jue), [roadbeds](https://data.cityofnewyork.us/d/i36f-5ih7) and [sidewalks](https://data.cityofnewyork.us/d/52n9-sdep) constrain the approaches and cross streets. March 2024 [NYC OTI orthophotos](https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_2024/MapServer) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) informed the track bend, roof extents and alignment.
- The [2017 NYC survey](https://data.cityofnewyork.us/d/7sc8-jtbz) via [NOAA dataset 9306](https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/9306/tileindex_2017_nyc_topobathy_m9306.zip) gives heights in NAVD88 metres. Both modeled tower centers lie within 0.5 m of the centroids of 0.5 m cells above 101 m in the sampled tower windows. This measures agreement with the sampled cells. Absolute survey accuracy is less certain. High points include equipment. The observed peaks are 105.76 and 107.85 m. DOT's nominal 310 ft tower height and the published clearance have different reference conventions from a geodetic elevation. The modeled river sits at −1.6 m without tides.
- The [MTA entrance inventory](https://data.ny.gov/d/i9wp-a4ja) supplies stop M16, opening types and J/M/Z service labels. The [Domino environmental review](https://www.nyc.gov/assets/planning/download/pdf/applicants/env-review/domino_sugar/18_feis.pdf) and [station description](https://en.wikipedia.org/wiki/Marcy_Avenue_station#Station_layout) informed platform access and finishes. [NYC DOT's annual report](https://www.nyc.gov/html/dot/downloads/pdf/dot_bridgereport19.pdf#page=91) documents the cable lights.

There is a gap in the first returns over open water. The center profile, cable sag and some support spacings are interpolated or estimated. The road blends down to local terrain at Roebling Street. The modeled road endpoints span about 2,207 m of DOT's 2,227 m crossing. The far Manhattan road and rail portal, highway ramps, track switches, rail extension beyond the survey, pier details, lighting, paint and station fit-out are simplified. The brief Broadway section beyond Marcy supplies context. There is no construction staging or moving bridge traffic. The source images and drawings are reference only.

## Runtime and checks

`src/williamsburgBridgeLayout.ts` shares the axes, profiles, bent positions and stair controls between rendering, street furniture exclusions and collisions. `src/williamsburgBridge.ts` uses instanced sections with distance limits for fine detail, one cable mesh, one lamp batch and one shared station sign texture. The daylight, fog, snow and night uniforms come from the existing lighting system. Elevated collision blocks carry explicit lower and upper limits. The collision envelope includes the main decks, piers, columns, anchorages, stairs and station masses. Thin cables, braces, fences and lamps have no separate collision tests.

With the project dependencies installed and the app running on the development port, run

```sh
npx tsc --noEmit
node tests/williamsburgBridge.mjs
node tests/williamsburgBridge.mjs wk
```

Use `APP` to target another viewer and `CAPTURE=1` to save views in `tmp/wburg-bridge`. The integration check exercises 4,126 walking steps, including both directions at Kent, Wythe, Berry, Bedford, Driggs, Havemeyer and Marcy. It checks Roebling and Broadway, selected solid heights, the six searchable stair positions, the elevator sites, weather, night rendering and actual Places selection. The scene contains 24 drawable batches and 177,128 mesh triangles before culling. The test counts geometry across all detail levels. It does not measure physical phone performance.

For an independent offline check after the Williamsburg source harvest and base MTA download, run `.venv/bin/python scripts/williamsburgBridge.py`. It samples the cached return grid and prints MTA controls. Rendering requires no external data calls.
