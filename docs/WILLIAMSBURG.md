# Wallabout to Williamsburg

From **Places → Routes**, start **To Williamsburg** by the Prison Ship Martyrs’ Monument in Fort Greene Park. The walk crosses Myrtle Avenue and takes Vanderbilt Avenue to Building 77. Follow the public side of Flushing Avenue past the Navy Yard gates, turn onto Williamsburg Street West and take Kent Avenue to South 5th Street. The route turns toward the river at Domino Park, passes the refinery and cranes, then follows Grand Street and Bedford Avenue to North 7th Street.

**Back to Fort Greene** leaves from the same corner. It comes south by Bedford Avenue, crosses Broadway and Division Avenue, and turns along Clymer Street to rejoin Kent. Both walks can be reversed. Use the map to follow the green route line or leave it at any time. These are routes for the virtual city only.

| Walk | Length | Detailed ground tiles | Largest change over a 20 cm step |
| --- | ---: | ---: | ---: |
| To Williamsburg | 5.40 km | 23 | 9.9 cm |
| Back to Fort Greene | 4.73 km | 22 | 9.9 cm |

## One connected area

The [walking boundary](../data/northWalks.json) combines the original 5.627 km² core and 1.611 km² of new land into a single 7.238 km² polygon. Wallabout, South Williamsburg and Williamsburg are descriptive labels for the parts of the districts included here. The [survey](wburg-survey.md) counts the surrounding 300 m scenery separately from the walking area.

The Yard fence is a hard limit even inside the usual 28 m allowance for border streets. The viewer rejects attempts to land behind it. [Building 77](https://www.brooklynnavyyard.org/marketat77/) has a public frontage. Access to the rest of the real site varies. The viewer models the [perimeter](WALLABOUT.md) and nearby industrial buildings. The raised Williamsburg Bridge and the elevated tracks at Marcy Avenue are scenery. The two original bridge walks, the East River flight area and the 500 m altitude cap are unchanged. Flights can extend 160 m from the larger core. Camera trips between distant destinations follow bends around the Yard.

[City Planning's waterfront access footprints](https://data.cityofnewyork.us/d/bug9-xeqp) identify Schaefer Landing and 420 Kent south of the bridge and Domino Park north of it. The guided walk stays on Kent through the Southside and turns west at South 5th. The fenced freight lot west of Kent is closed to walking and landing. The public sidewalk runs alongside the fence. Park access, street furniture, construction, building materials and the precise position of fences are approximations.

## Sources and verification

- [Terrain, aerial imagery and road masks](WILLIAMSBURG-GROUND.md) and [street survey](wburg-survey.md)
- [Domino Park and the Refinery](DOMINO.md), [Williamsburg Bridge and Marcy Avenue](WILLIAMSBURG_BRIDGE.md), [Bedford Avenue and Broadway](BEDFORD.md)
- [Boundary attribution](../data/BOUNDARIES.md) and [asset licenses](../DATA-LICENSES.md)

The [route compiler](../scripts/williamsburg.py) uses half-metre sidewalk and road grids, excludes buildings and the Yard, and adds controlled paths on the esplanade and around the Bedford stairs. It steers around street trees, fixtures and standing pedestrians. At tight corners the renderer omits individual placements within half a metre of the camera path. The two street-centre traces in [the planning data](../data/williamsburg.json) provide an independent check of the street connections. To regenerate the addition with the original data cache available, follow [BUILD.md](BUILD.md) and run `.venv/bin/python scripts/rebuild.py --start williamsburg --through williamsburg`.

For the bundled world, run `npm run build` and `npm start`. In another terminal run the checks below. The browser tests require Playwright and WebGL 2.

```sh
node tests/williamsburg.mjs
node tests/williamsburg.mjs wk phone
node tests/trace.mjs
node tests/boundary.mjs --addresses
node tests/flyovers.mjs
```

The [integration test](../tests/williamsburg.mjs) rejects missing tiles, any hidden correction to a walking position, blocked samples and grade changes over 16 cm per 20 cm. It also probes the fence at intervals of at most 50 m and checks station search and refused landings. The [flight test](../tests/flyovers.mjs) checks all 3,660 directed pairs of 61 named viewpoints. Touch WebKit runs emulate phone layouts on a Mac. They do not establish frame rates or memory use on a physical iPhone.
