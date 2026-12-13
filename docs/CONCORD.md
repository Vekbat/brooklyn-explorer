# Bridge Plaza along Concord Street

Open **Places → Bridge Plaza**. The street view starts near Gold Street on the north sidewalk, with the dark green storefront and exterior stairs across the road at 194. Turn toward Duffield Street to see the clapboard house, or turn around to inspect the loading doors and canopy.

## Evidence as of December 13, 2026

**The condition of 185 and 193 Concord is uncertain.** [DOB NOW job filings](https://data.cityofnewyork.us/d/w9ak-ipjd) show approvals for full demolition at 193 on November 23, 2026 (B01440188-I1), and at 185 on December 2, 2026 (B01440186-I1). A related sprinkler filing at 193 was approved October 16. I found no completion record in the project's site checks, which include these filings, [permits](https://data.cityofnewyork.us/d/rbx6-tga4), [city footprints](https://data.cityofnewyork.us/d/5zhs-2jue) and [occupancy records](https://data.cityofnewyork.us/d/pkdm-hqz6). The scene retains both shells with shutters down. A dated street photograph or demolition sign-off would help settle this. Historical business names and contact details are omitted.

The six houses on the other side follow the public address points and oriented footprints. [MapPLUTO](https://data.cityofnewyork.us/d/64uk-42ks) lists alterations in 2022 at 184 and 190. The permit extract also lists work in 2022 at 190. Paint, doors and window details may differ from the current street.

| Concord Street | City BIN | Modeled details |
| --- | --- | --- |
| 184 | 3325929 | Pale yellow siding, molded window trim, tall green paneled doors and short iron rails |
| 186 | 3000234 | Exposed brick, brown lower band, red entrance and window air conditioners |
| 188 | 3000235 | Blue-gray painted brick, dark lintels and guards, dentil band |
| 190 | 3000236 | Green masonry, pale entry, divided sash and planter boxes |
| 192 | 3000237 | Narrower three-storey brick frontage and red door, colors less certain |
| 194 | 3000238 | Four upper bays, iron escape, ornamented cornice, dark storefront and low side wing |
| 185 | 3000200 | Single-storey brick loading bay, corrugated shutters and address fascia |
| 193 | 3000199 | Two-storey corner warehouse, blue canopy, high window band and Gold Street return |

The tax-lot label groups both industrial buildings under 185. [NYC address points](https://data.cityofnewyork.us/d/uf93-f8nk) and the two DOB filings justify a separate 193 label for the corner building. The frontage colors and bay arrangement follow Kevin Walsh's [April 2016 Concord Street walk](https://forgotten-ny.com/2016/04/concord-street-bridge-plaza-brooklyn/), particularly frames P1220065, P1220067, P1220068 and P1220069. The [former supplier's address page](https://dumbobuilding.wixsite.com/info/page4) also identifies 185. Exact photo dates are unknown. All masonry, trim, window surfaces, shutter textures, steps and fixtures are reconstructed. No reference photograph is embedded.

## Roof checks and geometry

The [roof survey](../tests/fixtures/concord-survey.json) covers eight source polygons and 1,475.53 m² of footprint. The eastern 79.16 m² of 194 sits much lower than the four-storey front. Its estimated roof is at 13.33 m NAVD88 while the main eave is about 23.96 m. Ground collision and lot lookup still use the original full polygon. An upper volume steps back from the lower roof. The aerial view shows the split.

Across 5,326 half-metre grid samples inside these footprints, the mean absolute difference between modeled surfaces and [May 2017 lidar](https://www.fisheries.noaa.gov/inport/item/64728/full-list) decreased from 0.936 m to 0.430 m. The same historical returns inform the fitted profiles, so these figures describe fit and cannot establish present-day accuracy. Trees, roof equipment and parapets increase residuals. Approximate roof colors, machinery and the blue canopy also use the [March 2024 OTI orthophoto](https://finder.nyc.gov/nyc-lib/tiles/index.html), © City of New York under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordinate and acquisition details appear in [SOURCES.md](SOURCES.md).

The [model code](../src/concord.ts) holds eight exterior controls, split roof geometry, a common street material and two distance-limited groups. Every address keeps the base wall, glazing and roofs at distance. The selected view uses 33,945 visible triangles across nine batches for these additions. At the distant test camera just one batch with 643 triangles remains. The measurements exclude the rest of the city and additional lighting or reflection passes.

## Repeat the checks

The view audit covers desktop Chrome at 1360 × 840 and touch simulation in WebKit at 390 × 844, 844 × 390 and 340 × 700. Searching for Bridge Plaza placed the camera at (−21.47, −734.77) in local metres with heading 215° and pitch 15°. The sidewalk point sits 2.91 m from the nearest road polygon and 2.57 m from a mapped building. A click or tap correctly identified 194 Concord Street. All eight lot checks passed, with zero intersections against these volumes at 13,990 half-metre samples across four routes. No physical phone was tested for this street.

Compare the original warehouse and rowhouse view with the revised warehouse and revised row. The `--report` step needs the acquired GIS inputs, processed terrain and lidar in the local cache. The browser test only requires the checked-in survey report, Playwright browsers and a running preview.

```sh
.venv/bin/python scripts/concord.py --report
npx tsc --noEmit
APP=http://127.0.0.1:4178 node tests/concord-audit.mjs
```

