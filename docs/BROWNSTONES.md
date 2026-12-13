# Pacific Street and Cobble Hill Park

Two public views use the same terrain, local coordinates, sun and city records as the rest of the explorer. In Boerum Hill, stop on Pacific Street opposite the church and look up at the bell tower. In Cobble Hill, start east of the oval, follow the benches toward the western play court, then turn toward the carriage doors across Verandah Place.

These are exterior reconstructions assembled on December 13, 2026. Source dates vary. A photograph establishes appearance only at capture. The geometry and materials are original. No reference photographs are included.

## Pacific Street, Boerum Hill

[Primera Iglesia Bautista](https://primeraiglesiabautista.us/locations/edificio-principal/) lists 301 Pacific Street. The [city building outline](https://data.cityofnewyork.us/d/5zhs-2jue) locates the church at BIN 3000860. The front elevation, central tower, paired gables, arched openings, green cap and iron entrance take their proportions and color cues from the 2010 and 2012 photographs accompanying [Brownstoner's 2013 account](https://www.brownstoner.com/architecture/building-of-the-day-301-305-pacific-street/). The church name is the only lettering. The exact gate, steps, ramp, finishes and state of repair are estimates. The neighboring property retains its ordinary city geometry.

[NYC's 2024 orthophotography](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f) shows the crossed roof. The [2017 City of New York LiDAR distributed by NOAA](https://www.fisheries.noaa.gov/inport/item/64728/full-list) yields median ridgeline returns of 20.86 and 20.93 m and a tower peak near 29.74 m in NAVD88. The model follows those elevations. The original ground footprint and five upper collision volumes allow flight over the lower roof beside the tower. The modeled fence line clears the walking route by about 12.52 m and the address arrival point by 1.17 m.

## Cobble Hill

NYC OTI's [open-space polygon B326](https://data.cityofnewyork.us/d/y6ja-fw4f) covers about 2,609 m². [Sidewalk polygon 21380000627.0](https://data.cityofnewyork.us/d/52n9-sdep) supplies the 699 m² walk and the two openings for the 414 m² oval and 25 m² Clinton Street bed. The model subdivides the pavement on the same 2 m grid as the terrain. It preserves the 33 local [forestry points](https://data.cityofnewyork.us/d/hn5i-inap) and cuts planting openings near the trunks. Street trees elsewhere are unchanged. See [city data dates, credits and coordinate system](SOURCES.md) and [NYC Open Data terms](https://opendata.cityofnewyork.us/overview/#termsofuse).

- The herringbone walk, curbs, low posts and chains, arc of dark benches, planted center, lamps and fence follow [On the Grid's park views](https://onthegrid.city/brooklyn/cobble-hill-boerum-hill/cobble-hill-park) and [the November 2025 LPC presentation, page 35](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20251125/26-Verandah-Place.pdf#page=35). Individual furniture positions, winter foliage, wear and planting heights are approximate.
- The continuous run of ten stable fronts uses individual footprint edges and roof heights for 22–40 Verandah Place. The photographs on page 35 show the south gate, doors and neighboring bays in particular detail at number 26. The other fronts extrapolate the vocabulary of brick, dressed lintels, divided sashes, carriage doors and window boxes. [DOB NOW permit records](https://data.cityofnewyork.us/d/rbx6-tga4) show work at number 26 during 2026. The reconstruction retains the last photographed façade. It makes no assumption that a proposed alteration was built or a scaffold remained on December 13.
- The western court is traced approximately from the 2024 aerial. Its circular sandpit and dolphin follow [local park photographs](https://patch.com/new-york/carrollgardens/the-origin-of-cobble-hill-park). The spiral slide and spider frame follow the existing-condition images in [the association's 2025 upgrade campaign](https://cobblehill.nyc/help-us-upgrade-the-cobble-hill-park-playground/). The [November 2025 meeting recap](https://cobblehill.nyc/november-2025-annual-meeting-recap/) anticipated spring 2026 installation pending approvals. Completion could not be confirmed. The equipment here may have changed.

The park furniture and ironwork are visual details. They do not constrain walking. The public viewpoints and the original approach records remain available.

## Reproducing the checks

After preparing the city caches and routes, run these from the project root. Use the browser check against an existing preview. The Python script checks the committed survey data. Pass `--write` to regenerate it after reviewing source changes.

```sh
.venv/bin/python scripts/brownstones.py
npx tsc --noEmit
APP=http://127.0.0.1:5178 node tests/brownstones-check.mjs
APP=http://127.0.0.1:5178 node tests/brownstones-places.mjs
```

Survey checks verify the park openings, triangulation areas, ten frontage spans, public sidewalk starts, LiDAR heights and gate clearances. The [browser check](../tests/brownstones-check.mjs) visits both sites and the City Point start, tests Fly, Walk and Orbit, and checks camera placement, ten existing published approaches, finite geometry, WebGL context and distance culling. It uses desktop Chrome at 1280 × 800 and Playwright WebKit with simulated touch at 390 × 844 and 844 × 390. The [Places test](../tests/brownstones-places.mjs) also searched for each destination and tapped through in both orientations. All four visits landed at the expected public positions in Walk mode. The phone checks are simulations. No physical iPhone was tested.

| Local camera, X, Z, height, heading, pitch | Chrome | Touch portrait | Touch landscape |
| --- | --- | --- | --- |
| −464.49, 389.31, 1.72, −0.55, 19 | Pacific | Pacific | Pacific |
| −1077.6, 318.54, 1.72, −67, 3 | Oval | Oval | Oval |
| −1090, 302, 1.72, −65, 2 | Bench walk | Bench walk | Bench walk |
| −1122.5, 307.5, 1.72, −146, 15 | Mews | Mews | Mews |

The west court and aerial view show the two ends of the park. Figures below count this module only, for one normal-zoom pass before frustum culling. The desktop, portrait and landscape summaries include the individual geometry groups.

| View | Desktop triangles | Touch triangles | Desktop and touch draws |
| --- | ---: | ---: | ---: |
| Pacific | 14,160 | 9,668 | 15 and 14 |
| Park including the distant church | 61,732 | 43,737 | 22 and 22 |
| City Point | 82 | 82 | 1 and 1 |

### Matched viewpoints

These pairs keep the camera fixed and hide the navigation overlay. The existing parked car partly obscures the church entrance from the first position. The Pacific Street viewpoint above clears it.

| Local camera | Earlier city geometry | Detailed reconstruction |
| --- | --- | --- |
| −471.75, 385.25, 1.72, 26, 19 | Pacific roof | Tower and gables |
| −1077.6, 318.54, 1.72, −67, 2 | East end | Oval lawn |
| −1090, 302, 1.72, −65, 2 | North path | Herringbone and benches |
| −1118.5, 299, 1.72, −159, 9 | Verandah Place | South gate and carriage fronts |
