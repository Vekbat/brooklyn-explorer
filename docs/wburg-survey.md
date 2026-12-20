# Williamsburg street and building survey

The extension follows the public side of the Brooklyn Navy Yard into South Williamsburg and Williamsburg. The model includes a 300 m band around the walking area. The building and street compiler reads the original city packs without rewriting them. The viewer needs only the packed assets.

## Coverage

The 20 December 2026 extraction found 5,000 NYC footprint features touching the new area and its surround. The original detailed city already contained 740. Five additional buildings have separate construction evidence. The resulting 4,265 new building identifiers occupy 4,438 model rows, including upper levels. Before scene construction the viewer removes 135 matching distant silhouettes. Each building keeps its original address or lot association when available in the walking area. A shared lot address can refer to more than one building.

The 743,925-byte [survey pack](../public/world/williamsburg.bin) includes 4,450 sidewalk-facing wall segments, 929 map lines, 36 park polygons, 674 dressed roadway segments, 134 bicycle route codes, 1,690 ramp placements, 4,896 tree records and 2,083 address approaches. The street dressing includes 1,520 lamps, 548 signals, 924 hydrants, 3,450 pedestrian starts and 2,864 parked vehicles before site-specific filtering. These are reconstruction counts. The positions of people, cars and lights are estimates. Sight lines, terrain and graphics budgets further restrict what appears in any one view.

[extendCity](../src/williamsburgData.ts) appends new rows and maps local frontage indices to the combined list. Negative references encode an original row as minus its index minus one. This preserves original model indices and allows previously bare edges at the seam to gain detail. Search uses projected sidewalk approaches and the public walking boundary. The shared Navy Yard address and private Yard approaches are suppressed. Neither the Marcy Avenue nor the Bedford Avenue entrances use generic subway models. The existing architecture system supplies the recurring window bays, cornices, doors, fire escapes and shop glazing. The expansion adds no fictional business directory or shop names.

After the landmark passes and the collision index are ready, `reserveNorth` removes conflicts with the custom greenway, bridge, Marcy stairs, Bedford station and Domino Park. The dedicated two-way greenway has no generic bike-lane paint. New parked cars stay off Flushing Avenue, Williamsburg Street West and Kent Avenue. The street-level positions and access rules are for visualization only.

## Source register

The table lists source counts before clipping and the portal update dates reported by the downloader. These dates do not establish when each individual feature was surveyed. NYC Open Data is provided under [the City's terms](https://www.nyc.gov/main/terms-of-use). See the [project's source and coordinate notes](SOURCES.md) and [data licenses](../DATA-LICENSES.md) for the original survey and the CC BY-SA 4.0 attribution for the adapted neighborhood boundaries.

| NYC Open Data source | Rows | Portal date |
| --- | ---: | --- |
| [OTI building footprints](https://data.cityofnewyork.us/d/5zhs-2jue) | 8,956 | 2026-12-14 |
| [PLUTO lots](https://data.cityofnewyork.us/d/64uk-42ks) | 8,379 | 2026-11-24 |
| [Address points](https://data.cityofnewyork.us/d/uf93-f8nk) | 10,509 | 2026-07-07 |
| [Street centerlines](https://data.cityofnewyork.us/d/inkn-q76z) | 1,857 | 2026-12-20 |
| [Tree points](https://data.cityofnewyork.us/d/hn5i-inap) | 15,927 | 2026-12-10 |
| [Roadbeds](https://data.cityofnewyork.us/d/i36f-5ih7) | 1,509 | 2024-04-25 |
| [Sidewalks](https://data.cityofnewyork.us/d/52n9-sdep) | 600 | 2024-04-25 |
| [Parking](https://data.cityofnewyork.us/d/7cgt-uhhz) | 228 | 2024-04-25 |
| [Medians](https://data.cityofnewyork.us/d/ees7-4ufv) | 314 | 2024-04-25 |
| [Plazas](https://data.cityofnewyork.us/d/ue2e-9jm2) | 21 | 2024-04-25 |
| [Parks](https://data.cityofnewyork.us/d/y6ja-fw4f) | 234 | 2024-04-25 |
| [DOT ramps](https://data.cityofnewyork.us/d/ufzp-rrqu) | 3,350 | 2021-10-27 |
| [Bicycle routes](https://data.cityofnewyork.us/d/mzxg-pwib) | 875 | 2026-07-24 |
| [Selected tax lot polygons](https://data.cityofnewyork.us/d/i38t-6if2) | 5 | 2026-12-01 |

The additional [DOB NOW jobs](https://data.cityofnewyork.us/d/w9ak-ipjd) query retrieved 2,255 new-building and demolition filings and amendments. For the completed supplemental models, the compiler checks the filing and the lot before deriving a street-facing portion of the parcel. A certificate of occupancy supports the building's existence. The filing heights, rear walls and setbacks remain approximate.

| Location | DOB filing | Evidence used |
| --- | --- | --- |
| 79 South 2nd Street | B00707875-I1 | CO issued September 2026. Base tax lot 43 corresponds to the condominium lot. |
| 107 South 3rd Street | B00739268-I1 | CO issued March 2026. |
| 88 North 1st Street | B00688688-I1 | CO issued June 2024. |
| 66 South 6th Street | B00785354-I1 | CO issued April 2025. |
| 184 Bedford Avenue | B00563137-I1 | PLUTO records a two-storey commercial building. [Mc Gowan](https://mcgowanbuilders.com/projects/184-192-bedford-avenue/) lists a July 2025 completion date. The job still showed a permit. |

The Sixth at 127 Kent follows six storeys and 75 ft from B00624212-I1, consistent with the [property listing](https://streeteasy.com/building/the-sixth) on floor count. The taller OTI height conflicts with this record. At 333 Bedford, B00850624-I1 supplies a height for the mapped shell. Recent Wharf Way towers use the city footprints. The B4 triangle at 1 Division remains marked for construction, so its temporary low mass is an estimate. The [construction financing report](https://www.williamsburg365.com/news/naftali-group-gets-334-million-chase-loan-for-new-218-unit-condo-tower-in-williamsburg/) does not establish that the proposed tower reached full height. Demolition permits alone do not remove buildings.

### Roof profiles

[NYC 2017 LiDAR via NOAA, product 9306](https://www.fisheries.noaa.gov/inport/item/64728/full-list) supplied first returns from 17 tiles. The converter rasterizes to half-metre cells, reuses the original roof-break detector and assigns tiers to 108 buildings. Seven further profiles use interpreted roof controls. High returns suggest narrow upper levels at 1 North 4 Place, 34 North 7 Street and 330 Wythe. [March 2024 orthophotography](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f), © City of New York, NYC Office of Technology and Innovation, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), informed simplified upper outlines. The profiles retain no photographic pixels.

- [ODA](https://oda-architecture.com/projects/420-kent/) and [KCI](https://www.kci.com/projects/416-and-420-kent-avenue/) inform the three glazed towers and shared lower floors at 416–420 Kent. The model approximates alternating setbacks.
- [Fogarty Finger](https://fogartyfinger.com/work/the-dime) describes the commercial base and rounded residential tower at the Dime on South 5th Street.
- [Watermark Capital](https://wmcap.com/property/321-wythe-avenue/) identifies the 19-storey mixed-use building at 321 Wythe.

## Rebuild and check

Use the repository Python environment from [BUILD.md](BUILD.md) and the current compiled Williamsburg terrain. The original building, skyline, address, tree, street and atlas packs must remain available. For a fresh terrain build, run the terrain step after the survey download. The ground masks are a separate build. A normal app build uses bundled assets and skips these network steps.

```sh
.venv/bin/python scripts/wburg_survey.py
.venv/bin/python scripts/wburg_city_sources.py
.venv/bin/python scripts/wburg_city.py
node tests/wburg-survey.mjs
node tests/wburg-survey.mjs phone
```

The first command stores only the eleven requested raw layers in `cache/wburg`. It can resume by layer, for example `scripts/wburg_survey.py roads walks`. The second uses `tmp/wburg-survey` for extra data, metadata, pages and the LiDAR surface. Existing NOAA cloud tiles are reused read-only. The envelope spans X 380 to 2800 and Z −3980 to −80 in game metres. Live public extracts can change. Rebuild with a consistent dated snapshot and review any changed BIN, parcel, roof or coverage checks.

The last two commands bundle the actual client merge in memory and exercise it against the local assets. They check frontage references and winding, old and new overlap, station and path clearances, searchable approaches, street life in each district and architecture budgets. The phone option exercises the coarse-pointer branch in Node. Rendering, actual touch interaction and physical iPhone performance require separate checks.
