# DUMBO and the Vinegar Hill shoreline

Open **Places → Olympia** to see the stepped sail, turn toward the Manhattan Bridge, then choose **Clocktower** for the waterfront. **Washington Street** frames the bridge at eye level. The path north of Empire Stores is another good spot to look back at the Clocktower.

## Evidence and dates

The working date is December 13, 2026. The exterior model in [dumbo.ts](../src/dumbo.ts) is reconstructed from city observations and architectural references. No field scan was available for that date. The following sources were consulted on December 13, 2026.

| Input | Observation or publication | Use and limits |
| --- | --- | --- |
| [NYC OTI building footprints](https://data.cityofnewyork.us/d/5zhs-2jue) | Dataset updated December 6, 2026 | Footprints, building identification numbers and starting heights. Individual feature survey dates vary. [NYC Open Data terms](https://opendata.cityofnewyork.us/overview/#termsofuse) apply. |
| [NYC OTI true orthophotography](https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_2024/MapServer) | March 14–24, 2024 | Roof boundaries, setbacks, tennis court, roof equipment and waterfront silhouettes. © City of New York, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The inspection images were reprojected, cropped and annotated. See [NYC aerial imagery metadata](https://github.com/CityOfNewYork/nyc-geo-metadata/blob/main/Metadata/Metadata_AerialImagery.md). |
| [NYC topographic LiDAR](https://data.cityofnewyork.us/d/7sc8-jtbz) via [NOAA project 9306](https://www.fisheries.noaa.gov/inport/item/64728) | May 3–17, 2017 | Highest returns in 0.5 m cells support the older roof elevations. Tree crowns and rooftop equipment can raise measurements. This survey predates Olympia. |
| [Poly Haven Red Brick](https://polyhaven.com/a/red_brick) | Capture date unknown | The project's CC0 brick texture is combined with procedural mortar and color variation. |

All coordinates use the project's local frame from [geo.py](../scripts/geo.py), with X east, Z south and elevations in metres above NAVD88. Subtract grade to obtain above-ground height. The code retains the original building row order, edits the affected ground shells and appends upper sections for rendering and collision detection. The geometry and shader treatment are original. The project pages below are references for the architecture. Their photos and drawings are not bundled.

## Seven building footprints

### Olympia, 30 Front Street · BIN 3426503

The 2024 aerial image establishes the triangular podium, the positions of the pool and tennis court, and the narrow upper roof. Curved upper plates retire progressively to the southeast. The terrace edges advance beyond the glass, with modeled guardrails, exposed slabs and a pleated screen above the upper glass. The [architect, Hill West](https://hillwest.com/project/olympia/), lists completion in 2023, 26 stories and a height of 401 ft. [DeSimone](https://www.desimone.com/projects/olympia-dumbo) lists 26 stories and 450 ft. A [September 2022 construction account](https://olympiadumbo.com/wp-content/uploads/2023/10/YIMBY-article.pdf) reports 33 stories and 401 ft. The model follows the architect's dimensions, with a crest near 127.6 m elevation above grade around 6.2 m. The three podium levels, 23 upper bands, terrace interpolation and crown slope are estimates. Floor numbering is unresolved. The [development's building page](https://olympiadumbo.com/building/) also informed the exterior treatment.

### The Clocktower, 1 Main Street · BIN 3346104

The original single extrusion reached about 83 m across the entire lot. LiDAR separates a low east connector, a main roof near 54.7 m, a tower cornice near 75 m and a lantern near 87 m. The roof, clock surrounds, four dials, dormers and glazed lantern are separate modeled elements. The clocks are fixed at 1:10 pm to match the scene's simulated sunlight. The Main, Plymouth and Water elevations use eleven, six and seven bays respectively. Upper openings, paneled spandrels and the rusticated base follow the [DUMBO designation report, page 80](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=80) and [June 27, 2025 window replacement presentation](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20250708/1-Main-Street.pdf). The latter includes historical views. A window proposal alone does not establish that work was completed. The approximate 14 ft dial size follows [published descriptions of the clock windows](https://www.boredpanda.com/old-clock-tower-transformed-into-penthouse/).

### Empire Stores, 55 Water Street · BIN 3000019

The [Fulton Ferry Historic District report, page 19](https://s-media.nyc.gov/agencies/lpc/lp/0956.pdf#page=19) distinguishes four-story 1870 warehouses in the west from the five-story 1885 extension to the east. The seven ranges are expressed through brick arches, smaller flanking windows, shutter leaves, hoist beams and corbel courses. The lower and upper masonry roofs are near 16.9 m and 21.0 m. The stepped rooftop volumes reach approximately 26.2 m. [Perkins Eastman's project description](https://perkinseastman.com/projects/empire-stores/) and the 2024 orthophoto inform the contemporary glazed additions, green roof and skylight. The precise shutter positions, rooftop furniture and shop entrances are artistic details. The central passage and interior spaces are closed in the collision model.

### Washington and Water streets · BINs 3344163, 3388012, 3329425 and 3000088

The [DUMBO designation report](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf) documents the narrow arches of the northern pair and the reinforced concrete bays of the two southern blocks.

| Site | Model interpretation |
| --- | --- |
| [Robert Gair Building, 26–38 Washington](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=128) · 3344163 | Fifteen Washington bays, eight Water bays, small iron ties, stepped spandrels and a dated pediment. The main roof is approximately 28.5 m. |
| [121 Water, also 31–39 Washington](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=150) · 3388012 | Ten Washington bays, six Water bays, a blind bay, a narrow stack and two iron stair runs. The survey and six-story historical description support a main roof near 29.1 m instead of the 46.8 m footprint peak. |
| [40–58 Washington](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=137) · 3329425 | Broad concrete framing and a partial tenth floor. The two main roof sections reach about 43.2 and 46.3 m. |
| [41–49 Washington](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=131) and [51–59 Washington](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=134) · 3000088 | Two six-bay frontages share one footprint. The model uses rusticated piers, glazed storefronts, raised parapets and pediments, with a roof near 42.2 m. |

Bay counts and the main changes in silhouette have stronger support than glazing, trim, fire escape dimensions, materials, lettering, storefronts and hidden elevations. Those details are approximations. Building collision follows the solid volumes. A camera can still pass through shallow trim or a projecting canopy.

## Vinegar Hill

Ten visible cylindrical roof forms are common to the 2017 surface and 2024 waterfront aerial image. Their plain exterior silhouettes use negative internal IDs, separate from city BINs. A larger structure visible in the old survey was absent from the 2024 imagery and the recent footprints, so the model keeps that part of the waterfront open. Smaller equipment, current activity and interiors are omitted. The Hudson Avenue view uses the city's existing street, tree and building layers.

## Verification

The [inspection script](../scripts/dumbo.py) reads the local geospatial cache. Run these commands from the project directory after preparing the source data.

```sh
.venv/bin/python scripts/dumbo.py olympia --ortho
.venv/bin/python scripts/dumbo.py main --surface
.venv/bin/python scripts/dumbo.py empire --ortho
.venv/bin/python scripts/dumbo.py washington --surface
.venv/bin/python scripts/dumbo.py shore --ortho
```

With the local app running, these commands recreate representative views.

```sh
npx tsc --noEmit
node tests/render.mjs dumbo-desktop-olympia:-736,-1171,80,48,-2 dumbo-desktop-clock:-681,-1506,83,159,-12 dumbo-desktop-empire:-781,-1452,1.72,142,16 dumbo-desktop-washington:-557.3,-1346.8,1.72,3.7,9
node tests/render.mjs wk phone ui dumbo-portrait-washington:-557.3,-1346.8,1.72,3.7,9
```

Recorded checks cover desktop Chrome at 1280 × 800 and simulated touch WebKit at 390 × 844 and 844 × 390. The test verified that all mesh coordinates are finite, running the geometry adjustment twice leaves the row count unchanged and a probe inside each of the seven buildings encounters solid geometry. All 964 sampled positions across four short segments on Washington, Water, Main and Hudson passed the navigation clearance test in each engine. These are point samples. They do not establish continuous accessibility along the entire streets. In both touch orientations a tap on **Places → Clocktower** reached the intended flying viewpoint. The checks recorded no page or console errors. Physical iPhone Safari performance remains untested.

Inspect the sail from above, clock face, Empire Stores arches, bridge framing, Hudson Avenue, shoreline, portrait view and landscape view. The near detail groups use shorter visibility ranges on touch devices. The recorded array sizes exclude shared textures, reusable primitives, the parent city's shells and graphics-driver allocations.
