# On foot to the Manhattan Bridge arch

Choose **Manhattan Bridge path** to look along the lower deck, or **Manhattan Bridge arch** to start at Canal Street. This extension is included to finish the bridge crossing. The streets beyond are distant scenery.

## Why the path ran into a building

At first the lower deck ran through two city building records in Chinatown, BIN 1066526 and 1081960. The earlier walk hit 393 obstructed samples in each direction. The buildings are still there in the corrected view from the same camera. Correcting the elevation of the Manhattan approach restored clearance.

The local axis in [bridges.ts](../src/bridges.ts) runs from the Brooklyn tower toward Brooklyn. The Manhattan tower is at −448.056 m on that axis. For the approach, distance beyond the Manhattan tower is −448.056 minus the axial coordinate. I checked the profile against the [2017 NOAA Digital Coast survey](https://www.fisheries.noaa.gov/inport/item/64728/full-list), tile `20170504_985197.copc.laz`. The corridor included 2,094,232 first returns within 62 m of the axis. For the lower alignment, the 34th percentile between transverse offsets 19 and 22 m, within 4 m either side of each station, helped separate the surface from railings and the upper roadway.

| Distance into Manhattan (m) | Survey band, approximate NAVD88 (m) | Lower deck model (m) |
| ---: | ---: | ---: |
| 340 | 31.5 | 31.66 |
| 490 | 26.9 | 26.84 |
| 610 | 23.2 | 23.154 |
| 665 | 21.4 | 21.41 |
| 710 | 20.1 | 20.24 |
| 744 | 19.6 | 19.79 |

The two paths lie 17.38 m either side of center and 15 cm above the modeled lower deck on this approach. The distance knots are fit controls. Their precision does not describe survey accuracy. The upper approaches have a separate profile. Transverse ramps and merges use approximations.

## An opening in the stone

The solid footprint of BIN 1087221 blocked the entrance. The [Landmarks Preservation Commission designation report, page 2](https://s-media.nyc.gov/agencies/lpc/lp/0899.pdf#page=2) describes an opening 36 ft wide and 40 ft tall, flanked by pylons and two curving wings. The new portal sits at axial coordinate −1,231.75 m, offset 4.56 m, at grade 19.44 m. It has a two-sided vault, stepped parapets, reliefs, obelisks and six Tuscan columns on each wing. The main opening is about 10.96 m across. Collision solids retain the piers and leave the passage clear. The building record is preserved in the source. The relief, stonework, doors, furnishings and approach lanes are interpretations.

The [terrain extension](../scripts/canal.py) adds 1,280 × 768 m, sampled at 4 m from the [2017 DEM](https://www.fisheries.noaa.gov/inport/item/64732/full-list), and a local apron composed from 96 tiles of the [City's March 2024 orthophoto](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f). See [attribution and processing](SOURCES.md). The app loads the 2,560 × 1,536 surface on approach, at half resolution on the phone. The northern fringe uses extrapolation for 16,692 of 61,953 grid samples and fades toward the background. Modeled paving replaces residual elevated terrain under the arch.

## Repeat the test

With the local build running and the [Python dependencies](../requirements.txt) installed, run

```sh
APP=http://127.0.0.1:4178 .venv/bin/python scripts/bridges.py --check
```

The results include both paths, the transition through the arch, four vertical checks, the ramp edge and the pier and opening tests. The crossing through the arch tests geometry in the simulation. It does not establish legal pedestrian access through traffic lanes.
