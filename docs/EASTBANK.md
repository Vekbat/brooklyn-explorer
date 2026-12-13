# Lower Manhattan from Brooklyn

In **Places**, choose **Lower Manhattan**. From this Brooklyn Heights overlook, turn slightly to the right and zoom toward the East River between the ferry landing and Brooklyn Bridge. Look for the thin elevated road, a three-masted ship and a pale glass building on the pier. In Fly mode, rise above the bridge for the late-afternoon view.

The December 13, 2026 scene includes a continuous bulkhead, Whitehall ferry slips, the Battery Maritime Building, an elevated stretch of the FDR, and Piers 6, 11, 15, 16 and 17. This is distant scenery outside the seven-neighborhood walking area. It adds no Manhattan street network, indoor space, navigation limit or real-time service.

| Comparison | Original terrain and skyline | With the modeled bank |
| --- | --- | --- |
| Brooklyn Heights, zoomed | Across the East River | Visible waterfront line |
| South Street Seaport | Gridded land and building shells | Pier decks, channel glass and the museum ship |
| Other viewpoints | Whitehall and Battery Maritime | Brooklyn Bridge lookout · Pier 15 · Pier 6 |

## Survey and attribution

All sources were consulted or retrieved December 13, 2026. Portal dates describe publication or refresh. Capture dates for individual vector features are generally unknown. The survey record includes the query polygons, selected attributes, retrieval dates, dataset updates, feature counts and hashes. The four small extracts are stored beside that record.

| Source and vintage | Contribution and confidence |
| --- | --- |
| NYC Department of City Planning [Borough Boundaries](https://data.cityofnewyork.us/d/gthc-hcne), updated Nov 2, 2026, and OTI [Hydrography Structures](https://data.cityofnewyork.us/d/6hbv-tek4), Apr 25, 2024 | Mainland plan, pier margins and seven ferry slip structures. The subset contains 35 hydrographic features. It is strongest for fixed outlines. Timberwork, the elevation of individual floats and the rendered water level are estimates. |
| OTI [Transportation Structures](https://data.cityofnewyork.us/d/r9cu-9r7b), Apr 25, 2024, and [Centerline](https://data.cityofnewyork.us/d/inkn-q76z), Dec 13, 2026 | 21 structure features and 91 street records intersect the study strip. The elevated road follows the FDR through alignment and transportation outline 21230000025. Supports, lamps, parapets, pavement markings and ramp transitions are simplified. |
| OTI [Building Footprints](https://data.cityofnewyork.us/d/5zhs-2jue), Dec 6, 2026 | Existing projected walls and roofs for the five pier buildings. Battery Maritime has its own 5,237 m² footprint in this layer. Its OTI record, last edited in August 2017, reports ground at −1 ft and roof height of 71 ft. The roof after redevelopment is approximate. |
| © City of New York, OTI [2024 orthophotos](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f), captured [March 14–24, 2024](https://github.com/CityOfNewYork/nyc-geo-metadata/blob/main/Metadata/Metadata_AerialImagery.md), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Projected, cropped, resampled and compressed reference frames for Whitehall, Piers 6 and 11, the market and the two bridges. In the scene, the existing regional imagery provides underlay color. |
| City of New York, Quantum Spatial and Applied Geographics via NOAA Digital Coast, May 2017 [point cloud](https://www.fisheries.noaa.gov/inport/item/64728/full-list) and [bare-earth elevation](https://www.fisheries.noaa.gov/inport/item/64732/full-list) | Half-metre return cells guide road elevation and Pier 15's raised lawns. The existing bare-earth surface is sampled every 2 m. These surveys predate the current Pier 17 and the latest coastal work. See [source notes](SOURCES.md) for vertical datum, transformations and data limitations. |

NYC vector and boundary data are adapted under [NYC Open Data terms](https://opendata.cityofnewyork.us/overview/#termsofuse) and [NYC.gov terms](https://www.nyc.gov/home/terms-of-use.page). See the southern, Seaport and Two Bridges QA plots. Blue indicates water, ochre marks pier records, mauve denotes transportation structures, red traces road lines and the numbered dark polygons show existing skyline footprints. The ticks give metres east and south relative to the project origin.

## Architectural interpretation

* [NYC DOT](https://www.nyc.gov/html/dot/html/ferrybus/sif-traveler-info.shtml) locates the Staten Island Ferry at Whitehall. The three gates are fitted to BIN 1085792. The neighboring [Battery Maritime restoration](https://marveldesigns.com/project/battery-maritime-building-arch/) informed the copper-toned frontage, cupolas and glass setback. BIN 1000003 is the only new building footprint. The other five buildings remain in the skyline file.
* Pier 6 retains BIN 1075697. The T-shaped apron and simplified painted circles follow the orthophoto. The [Wall Street landing](https://www.nyc.gov/assets/planning/download/pdf/data-maps/maps-geography/waterfront-access-map/mn_wall_st_ferry.pdf) retains BIN 1087760 and adds a fixed shelter. No schedule, boat occupancy or parking layout is implied.
* [NYCEDC’s esplanade description](https://edc.nyc/project/east-river-waterfront-esplanade) and [Pier 15 opening photographs](https://www.dnainfo.com/new-york/20111220/downtown/doubledecker-pier-15-opens-on-east-river-waterfront-financial-district/) inform the two elevated lawns, red soffits and glazed pavilions. At the next pier, the [South Street Seaport Museum](https://southstreetseaportmuseum.org/wavertree/) and [NYC DDC restoration record](https://www.nyc.gov/site/ddc/about/press-releases/2016/pr-092416-wavertree.page) identify Wavertree, the 270 ft three-masted cargo ship. Its approximately 82 m hull is moored at the museum. Rigging, spars, deck equipment and the exact berth are interpretive.
* The [Pier 17 channel-glass system](https://bendheim.com/project/south-street-seaport/) and [open rooftop venue](https://theseaport.nyc/the-rooftop-at-pier-17-venue/) guide the exterior treatment on BIN 1090548. The [reconstructed Tin Building](https://www.plazaconstruction.com/projects/details/tin-building-exterior/) informs the lighter metal bays on BIN 1090738. Commercial images informed observation only. The procedural surfaces and geometry are original.
* The [2026 FiDi project description](https://edc.nyc/sites/default/files/2026-05/FiDi-FORGE-Additional-Project-Information-05-26-2026.pdf) and [Brooklyn Bridge to Montgomery Street coastal work](https://www.nyc.gov/site/lmcr/progress/brooklyn-bridge-montgomery-coastal-resilience.page) limit how closely older data can represent December 2026. Temporary fencing, site equipment, event staging and changing construction fronts are omitted. An updated ground survey and dated, licensed oblique views would improve the bank.

## Model and verification

[The conversion script](../scripts/eastbank.py) projects WGS84 coordinates through EPSG:2263 with [geo.py](../scripts/geo.py). Scene coordinates are metres east, up and south from −73.983°, 40.691°, with heights relative to NAVD88. The 428-vertex shore is a simplified mainland and deck union. The vertical walls extend below the model’s −1.58 m river plane. This is a fixed visual level.

The 2,513.6 m highway has 145 sections. About 96.4% of its plan overlaps the selected OTI structure. Of the cross sections, 135 lie within 0.5 m of the corresponding historical return-grid medians. The median absolute difference is 0.044 m. These are fit diagnostics against the inputs used to derive the model. They cannot establish present-day accuracy. The under-deck kiosk at BIN 1087761 nearly reaches the girder level. The two adjacent supports are omitted to preserve its shell. Bridge structures remain in [the bridge module](BRIDGES.md).

[The Three.js module](../src/eastbank.ts) builds one indexed mesh, one material, 29,034 positions and 14,744 triangles. It adds one draw per visible render pass and 1,220,790 bytes of geometry buffers. A renderer-only height view masks the old sloped shoreline in a narrow strip around the piers. It shares the original elevation array and preserves all navigation heights. A comparison of every 2 m grid sample found 4,849 changes inside the Lower Manhattan rectangle, including 305 at the coarser 8 m spacing, and zero changes outside. Original building shells can fall within one camera depth sample of applied glass from the Promenade. A small depth offset on cladding prevents their windows from showing through.

From the project directory, run the following after installing the project's dependencies. The first check uses the included [projected geometry](../data/eastbank.json). The second requires the land, skyline, imagery and LiDAR caches from the project rebuild. It verifies an exact match and regenerates survey evidence. To update the model intentionally, add `--write`. To refresh all four NYC extracts, add `--refresh`. Review source changes before replacing the pinned data.

```sh
.venv/bin/python scripts/eastbank.py --check
.venv/bin/python scripts/eastbank.py --report --maps
npx tsc --noEmit
APP=http://127.0.0.1:5178 node tests/eastbank-audit.mjs
```

[Browser checks](../tests/eastbank-audit.mjs) and the 22-view report used local Chrome at 1440 × 900 and simulated touch WebKit at 390 × 844 and 844 × 390 with device scale 2. They exercised place search, tap or click, ascent, descent, reset, zoom and rotation. Diagnostic poses test the Seaport and terminals from the river. Both comparison views temporarily restore the original grid when the mesh is hidden. The run reported no HTTP request failures, console errors, invalid indices, zero-area triangles or WebGL errors. Portrait and landscape checks are browser simulations. Physical iPhone and iOS Safari performance remain unverified.
