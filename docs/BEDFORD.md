# Bedford Avenue and Broadway

Choose **Williamsburg** for the sidewalk on the south side of North 7th Street. Look west from the open end of the L entrance toward Bedford Avenue. The **175 Broadway** stop is across the street from the Williamsburgh Savings Bank at Driggs Avenue. The other Williamsburgh Savings Bank tower in the explorer stands at One Hanson Place.

## Street controls

Coordinates below are local metres east and south. Angles are the explorer's yaw and pitch in degrees, with a walking eye height of 1.72 m.

| View | X | Z | Yaw | Pitch |
| --- | ---: | ---: | ---: | ---: |
| Williamsburg, stair at North 7th | 2150.30 | −2958.60 | −51 | 1 |
| Elevator facing down Bedford | 2143.60 | −2981.20 | 30 | 5 |
| 175 Broadway from the opposite sidewalk | 1742.50 | −2094.40 | −12 | 23 |

The [station](../src/bedford.ts) uses all nine [MTA 2024 entrance records](https://data.ny.gov/d/i9wp-a4ja) for GTFS stop L08, station 120. The Bedford end has four stairs and one street elevator. The Driggs end has four stairs. The local origin is the shared endpoint of NYC street segments 38288, 38289, 38579 and 38580. The heading follows Bedford toward North 8th Street. The [street survey](wburg-survey.md) supplies the footprints, roads, sidewalk polygons, addresses, heights and tree locations.

The MTA inventory supplies points. The centers of the visible railings and kiosk differ from those points by 0.35–2.74 m to accommodate the width of the entrances, the curb and the adjacent building lines. All nine modeled footprints clear the building and roadbed polygons in the source extract. Several sidewalk polygons have cutouts at the entrances. These are approximate placements for the explorer. They provide no assurance about real-world accessibility or current service.

The [street elevator photograph](https://commons.wikimedia.org/wiki/File:BedfordAveElevator.jpg), [Electric Railroaders’ Association bulletin, November 2020, pp. 4–5](https://erausa.org/pdf/bulletin/2020s/2020/2020-11-bulletin.pdf) and [Bedford street scene](https://www.welt.de/reise/staedtereisen/article253113824/New-York-Williamsburg-zeigt-eine-andere-Seite-der-Stadt.html) informed the curved glass eyebrow, entrance panel, elevator surrounds, bollards and pole. The [older stair photograph](https://commons.wikimedia.org/wiki/File:Bedford_Avenue_Entrance.jpg) helps establish the relationship between the railing, handrails and beam light. The green globes, grey route bullets, railings, street blades, lights and anonymous display panels are reconstructed. The stair opening shades the visible treads against a closed surface. Navigation stops at the railing and at the lift. There is no station interior or ride.

## Buildings

The [corner façades](../src/bedfordBlocks.ts) use the live OTI footprint endpoints. The two-storey commercial corner at 176–180 Bedford has large divided windows and brick piers, following the [leasing photographs](https://images4.loopnet.com/d2/rf2jHzdiAOiu3gO4MLZQP8h3pdUqIivZkScx5HxT2V8/document.pdf) and [neighborhood reporting](https://greenpointers.com/2019/10/22/glitzy-dental-startup-joins-chase-bank-at-former-williamsburg-salvation-army/). The three other corners at 182, 183 and 185 Bedford have individually modeled window bays, cornices, fire escapes and shop glass. The [247 Bedford storefront](https://www.apple.com/retail/williamsburg/) at North 3rd uses a three-arch elevation, divided upper lights and a brick return, based on [Bohlin Cywinski Jackson's project photographs](https://architizer.com/projects/apple-store-williamsburg/). Fenestration, fire escapes, cornices, materials, fixtures and awnings are interpretations. The corner storefronts use street numbers to avoid implying current business occupancy.

The [bank exterior](../src/bedfordBank.ts) follows BIN 3063558 at 173–175 Broadway and 834 Driggs Avenue. The [Landmarks Preservation Commission presentation](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20190219/175-broadway.pdf), [Historic Districts Council](https://hdc.org/buildings/williamsburgh-savings-bank-2/) and [2015 exterior view](https://commons.wikimedia.org/wiki/File:Williamsburgh_Savings_Bank,_Brooklyn,_NY_2015.jpg) informed the recessed annex, carved classical bays, entrance steps, lattice heads, fence, lamps, marquee and main pediment. A [view of the dome](https://commons.wikimedia.org/wiki/File:Billyb_Sav_Bank_dome_bright_jeh.JPG) informed the clerestory and lantern.

The [2017 LiDAR returns](https://www.fisheries.noaa.gov/inport/item/64728/full-list) over this footprint show a roof shelf around 36 m NAVD88, a small dome around 40 m, the main drum around 43 m, the main dome near 52 m and upper returns around 64 m. These controls guide the stepped flight envelope. The [2024 city orthophoto](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f) fixes the two dome positions and relative widths. See [survey attribution](SOURCES.md) for City of New York, NYC OTI, NOAA and data terms. No external photographs are bundled with these models. Ornament, metalwork, lights and final contours are estimated.

## Integration and checks

Keep BINs 3063558, 3061937, 3062094, 3062079, 3425153 and 3421593 in the collision and address rows. Exclude the exported bedfordBins set from generic façades, building meshes and distant massing. Apply adjustBedford after the survey merge. Include bedfordSolids when building Streets, then run reserveNorth before placing street furniture. Add bedfordEntrances to the chart once. Omit L08 from generic street entrance assets. Each end of the station shares a sign atlas and a single group of stair openings. Distance culling separates the two ends, the North 3rd storefront and the fine work on the bank.

From the project root, the first command checks both flat route traces, all nine search approaches, duplicate station assets, the six base buildings and bank clearance. The optional survey check needs the cached city and MTA extracts. For the scene checks set APP to the running viewer. CAPTURE=1 saves frames to tmp/bedford. NO_HMR=1 isolates the test tab from Vite reloads during concurrent edits.

```sh
node tests/bedford.mjs --survey
.venv/bin/python scripts/bedford.py
APP=http://127.0.0.1:5178 node tests/bedfordScene.mjs
APP=http://127.0.0.1:5178 node tests/bedfordScene.mjs wk
```

The browser checks exercise place selection, the station search, walking, turning, the blocked descent, daylight, snow after dark, twilight fog and summer. The WebKit viewports simulate touch input at 390 × 844 and 844 × 390. They do not measure physical iPhone performance.
