# Hudson Avenue in Vinegar Hill

Open **Places → Vinegar Hill**. The walk camera stands on the west sidewalk just south of Plymouth Street, facing the white clapboard house and its neighbors. The original camera looked down the block through the center of a streetlight. The new location is about 0.80 m inside the mapped curb. In local coordinates the camera is at (157.30, −1383.82), 1.72 m above grade, bearing 128° with a 13° upward pitch.

**December 13, 2026 is the evidence cutoff.** This is an exterior reconstruction made from city records and dated photographs. Its colors and small details can differ from the buildings on that day. The 2026 city polygons fix the lot geometry. The surface survey is older. Photographs constrain the visible elevations at their respective dates. No reference photograph, business name or private interior was imported.

## What changed

The nine fronts in this pass occupy 1,071.6 m² of mapped footprints. The east side covers Plymouth to Evans Street. The west side covers the three facing buildings at the Plymouth end. The rest of Vinegar Hill retains the wider model's coverage.

| Hudson Avenue | BIN | Evidence used for the frontage |
| --- | --- | --- |
| 49 | 3000068 | Exposed red brick, weathering, cast lintels, angled entry, corner post, projecting wood cornice |
| 51 | 3325896 | Narrow wood-clad house with dark surrounds, white storefront, brick steps and iron fire escape |
| 53 | 3000067 | Later three-story buff elevation, corner blocks, bracketed cornice and green shopfront with wood doors |
| 55 | 3000066 | Painted masonry, rose trim, ornamental cornice, shallow platform, transom lights and inset double doors |
| 57 | 3000065 | Four stories and attic, stepped parapet, pale lintels, dark green entry and large central display |
| 59 | 3000064 | Companion attic roof, pale green brick, paired doors, sealed openings and escape on Evans Street |
| 50 | 3000059 | Painted brick, diagonal corner doorway, overhanging eave, iron post, guarded window and tie plates |
| 52 | 3000060 | Exposed brick piers, multiple-light sashes, blue doors, planters and a lowered rear wing |
| 54 | 3000061 | Red dentil cornice, green projecting storefront, glazed double doors, brownstone base and blank south wall |

The figures for roof height are absolute NAVD88 metres. The section profiles include six distinctly stepped rear levels at 49, 50, 52, 53, 54 and 59. The roofs at 57 and 59 climb to about 25.6 m at the ridge behind the brick parapets. The court at 49 follows the mapped ring. Upper windows on Hudson sit in cut openings, with sash rails and separate projecting sills and heads. The simulated environment appears in the glazing. The brick uses the project's [CC0 Poly Haven material](https://polyhaven.com/a/red_brick) with a course pattern, normal map and local weathering. Timber, metal, glass and roof details use original geometry or shaders.

## Records and references

- The [NYC Landmarks Preservation Commission designation report, January 14, 1997](https://s-media.nyc.gov/agencies/lpc/lp/1952.pdf#page=63) describes these addresses in Area III, printed pages 57–67, PDF pages 63–73. It identifies materials, paired attic houses, steps, commercial fronts, ironwork, extensions and party walls. The [district map](https://www.nyc.gov/assets/lpc/downloads/pdf/maps/HistoricDistrictMaps/Brooklyn/vinegar_hill.pdf) locates the protected rows.
- The winter street sequence in [Brooklyn Relics, March 2015](https://brooklynrelics.blogspot.com/2015/03/vinegar-hill-historic-district.html), Area III photographs 7–12, informed the bay positions, proportions and neighboring colors. [Brownstoner, September 2015](https://www.brownstoner.com/architecture/vinegar-hill-brooklyn-50-hudson-ave-building-of-the-day/) shows the west row, including the angled corner approach at 50 and the green display at 54. [Forgotten New York, November 2009](https://forgotten-ny.com/2009/11/vinegar-hill-part-2-brooklyn/) shows the entry treatments. The [City Tech field notes on 55 Hudson](https://openlab.citytech.cuny.edu/almeidamontgomerylib2205arch2205sp2016/files/2016/04/siterep4-10-16.pdf#page=4) provide a separate study of this frontage.
- June 2025 photographs show [49 and 51 Hudson](https://commons.wikimedia.org/wiki/File:Vinegar_Hill_Brooklyn_June_2025_014.jpg), [50 and 52 Hudson](https://commons.wikimedia.org/wiki/File:Vinegar_Hill_Brooklyn_June_2025_013.jpg) and [59 from Evans Street](https://commons.wikimedia.org/wiki/File:Vinegar_Hill_Brooklyn_June_2025_010.jpg). Article dates above refer to publication. Visible seasonal furnishings may have changed.
- At **53 Hudson**, the 1997 report describes a two-story building with a sealed ground floor and missing roof cornice. The later photos clearly show two upper window rows, a cornice and a new display. The model follows those photos and the later surface record. The exact construction date of the change is uncertain.
- The [building footprints](https://data.cityofnewyork.us/d/5zhs-2jue) and [address points](https://data.cityofnewyork.us/d/uf93-f8nk) follow the project's December 6 and July 7, 2026 snapshots. The [2017 city lidar](https://www.fisheries.noaa.gov/inport/item/64728/full-list) and [bare-earth terrain](https://www.fisheries.noaa.gov/inport/item/64732/full-list) inform the section heights. [Sources and temporal limits](SOURCES.md) describe the wider data pipeline.
- A targeted [DOB NOW job application](https://data.cityofnewyork.us/d/w9ak-ipjd) query for the nine BINs covering January 1, 2020 through December 13, 2026 returned eleven filings and revisions. Nine concern 54, including commercial space alterations, mechanical systems, plumbing and minor structural work. Two concern 59, including plumbing. Four entries include both existing and proposed height. Those four show no change. The filing audit includes the exact query and record identifiers. Filings cannot establish the finish, tenant, completion status or temporary works present on a particular day.

Exact opening measurements, joinery, roof finishes, chimney placement, side and rear openings, blind positions, hanging lines, plantings, utility poles, guard details and small fixtures remain interpretive. This pass does not model occupied rooms or infer present-day businesses. The base collision rings and address lookup remain on the city footprints. Higher volumes use conservative maximum elevations for each clipped section. The viewer can pass through minor visual details such as rails and stoop edges.

## Rebuild and verify

Run the following from the repository root after the standard data pipeline has produced its GIS cache. The first command checks the compiled file. Add `--write` after reviewing any intentional changes to the profiles.

```sh
.venv/bin/python scripts/vinegar.py --report
npx tsc --noEmit
node tests/vinegar-audit.mjs
```

The browser check uses the running development server at `http://127.0.0.1:5178` or the supplied `APP` base URL. The survey report compares 3,642 interior samples at 0.5 m spacing with the same historical first-return raster used to tune the profiles. Mean absolute deviation fell from 2.168 m to 0.460 m. These are in-sample residuals. They do not measure accuracy against a 2026 scan. At 53 the residual remains 1.151 m, the highest on this row.

The browser report covers desktop Chrome at 1360 × 840 and Playwright WebKit with touch at 390 × 844, 844 × 390 and 340 × 700. This was a simulation. No physical iPhone or iOS Safari was available for this check. Both engines opened the named place and picked 53 Hudson from its façade. The WebKit check switched between Fly and Walk. Both engines checked all nine footprint and front-roof lookups, finite vertex and instance values and 13,990 half-metre locations across the four existing routes. No route met a new collision volume, and the local named destination remained traversable. Both runs ended with no page errors, console warnings or failed requests.

At street distance the group has 35,024 triangles across 12 visible meshes before frustum culling. The small fitting and main detail bands recede at 79 and 154 m on touch, 115 and 225 m on desktop. At 252 m the permanent skin has 1,026 triangles in one mesh. Material batching uses the existing Kit. The pack introduces no new package or external runtime fetch.

The [Vinegar Hill audit](../tests/vinegar-audit.mjs) records both rows, the rooflines, Evans Street and Plymouth Street. Open [Hudson Avenue](http://127.0.0.1:4178/#vinegar-hill) to inspect the façades from the sidewalk.
