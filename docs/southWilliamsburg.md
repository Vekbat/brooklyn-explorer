# South Williamsburg

Choose **Lee Avenue to Broadway** for a two-way walk from the [Bedford loop](EAST.md) near Taylor Street to Wallabout Street at Broadway. Pass Roebling Playground and the numbered shop windows on Lee, cross the BQE above its trench, then take Middleton Street toward Union Avenue. Follow Harrison Avenue past De Hostos Playground and turn up Bartlett Street. The last leg takes Throop Avenue and Wallabout Street to the Lorimer Street elevated station.

The walk measures 2,374 m. Of this, 2,336 m lie in the part of South Williamsburg added after the Navy Yard release. The first point (1675.03, −1647.47) is shared with the earlier loop. The last point (3097, −1358) is on the approach to Broadway. Walk remains at street level. Station stairs, the elevated line and the fenced edges of the Lee and Division overpasses are scenery. These game routes make no claim about real access.

## Viewpoints

Local metres east and south of the explorer origin. All eight views use a 1.72 m walking eye height.

| Place | X | Z | Look for |
| --- | ---: | ---: | --- |
| Roebling Playground | 1763 | −1709 | Two pairs of back-to-back handball courts |
| Lee Avenue | 1946 | −1627 | Numbered awnings, upper windows and iron escapes |
| Lee Avenue crossing | 2000 | −1562 | Paired safety screens on the BQE crossing |
| Middleton Playground | 2353 | −1055 | Two basketball courts beside the play area |
| Hewes Street | 2513 | −1747 | Broadway girders and the edge of the station |
| De Hostos Playground | 2829 | −1268 | Play towers, tennis and handball |
| Lindsay Triangle | 2916 | −1480 | The stairs at the west end of Lorimer Street station |
| Bartlett Playground | 3119 | −1142 | A play structure and basketball court |

## Evidence and interpretation

- The [city survey sources](wburg-survey.md#source-register) include NYC OTI building outlines and heights, address points, street centerlines, roadbeds, sidewalks, trees and park polygons. These are NYC Open Data under the [City's terms](https://www.nyc.gov/main/terms-of-use). The [neighborhood credit and license](../data/BOUNDARIES.md) apply to the shared boundary. The [district data](../data/southWilliamsburg.json) contains local controls, paths and reservations. It requires no additional runtime requests.
- The nine exteriors at 63–79 Lee Avenue follow the ground rows for BINs 3060077 down to 3060069. The renderer uses the actual wall rings, roof heights and storey counts. Brickwork, storefronts, fire escapes, signs, lighted transoms and awning colors are interpretations. Numbers refer to address records without identifying occupants.
- [NYC parks and recreation features](https://data.cityofnewyork.us/d/y6ja-fw4f) constrain the handball walls at Roebling, Middleton and De Hostos, the basketball courts at Middleton and De Hostos, three tennis layouts at De Hostos, and the extent of Project Roots. [NYC Parks](https://nycgovparks.org/parks/bartlett-playground/facilities/bathrooms) lists basketball and play facilities at Bartlett. [NYC OTI 2024 imagery](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) informed placement of the Bartlett court, play areas, roof colors and station access. Park fittings, planting beds, garden trellis, signs, painted lines and play structures are illustrative. The imagery and park inventories can differ in date.
- [Transportation structures](https://data.cityofnewyork.us/d/r9cu-9r7b) 19230000021.0 and 19230000022.0 supply the Lee and Division deck edges. The shared terrain supplies the walkable grades. The [Broadway model](../src/southWilliamsburg/rail.ts) starts at the last rail joint of the [existing approach](WILLIAMSBURG_BRIDGE.md), 288 m along the Marcy axis. It follows Broadway through a short, 28 m scenery segment beyond the Flushing intersection. This preserves the walking boundary. The [2017 NYC LiDAR survey via NOAA](https://www.fisheries.noaa.gov/inport/item/64728/full-list) shows center-track returns around 18 m NAVD88 at Hewes, 12 m at Lorimer and 18 m near Flushing. The model interpolates between selected samples. Supports are positioned clear of cross streets and station approaches. The steelwork, spans, stairs, screens and platform ends are approximations.
- The [MTA entrance inventory](https://data.ny.gov/d/i9wp-a4ja) supplies four street points each at Hewes (M14) and Lorimer (M13), and one in-bounds stair at Flushing (M12). The stair mouths move up to 2.81 m to fit curb and wall clearances. The north Flushing stair climbs west toward Broadway. G train entrances belong to the other district and shared city assets. The [Jamaica Line description](https://www.nycsubway.org/wiki/BMT_Nassau_Street-Jamaica_Line) informs the three tracks and side platforms. The model does not simulate station service, access restrictions or interiors.

## Reproduce and verify

With the cached full city extracts and MTA inventory, the first command checks the shipped data without rewriting it. Omit `--check` to regenerate the district controls before compiling the shared city pack. The other commands use the bundled assets.

```sh
.venv/bin/python scripts/southWilliamsburg.py --check
node tests/southWilliamsburg.mjs
node tests/southWilliamsburg.mjs phone
./node_modules/.bin/tsc --noEmit
```

The source check finds 2,092 m on mapped sidewalks, with the remainder on roadbed polygons and at least 1.08 m to surveyed buildings. The runtime check samples the walk in both directions in steps of at most 20 cm, verifies deck crossings, nearby routes and station arrivals, checks for duplicate stairs and building conflicts, and constructs the scene at desktop and touch draw distances. The phone option simulates coarse input in Node. It does not measure performance on a physical iPhone.
