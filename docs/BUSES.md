# Fulton Mall buses

Select **Fulton Mall buses** in Places to look west from Hoyt Street. Choose **Board B25** or **Board B52**, or tap a visible coach, for the view through its windshield. Boarding starts traffic if it was paused. Drag to look around, cycle the speed between 1×, 2× and 4× and use **Disembark**, WASD or Escape to step onto the curb. Traffic off and the end of the line also return to Walk. Reduced motion keeps the camera level. The [curb survey](../scripts/buses.py) checks 296 B25 and 312 B52 exit points on sidewalks and plazas. At an intersection the camera goes to the nearest verified point on the same side of Fulton. The eastbound B25 and westbound B52 serve two stops each along a 422 m section of [Fulton Mall](FULTON.md). The guide shows the B25 during its opening stop at Hoyt Street. The separate passing study captured both buses 20.25 simulated seconds into the animation. Arrivals, traffic, passengers, paint schemes and boarding times are illustrative. The explorer has no live vehicle feed.

## What was checked

The [MTA Brooklyn GTFS](https://rrgtfsfeeds.s3.amazonaws.com/gtfs_b.zip) linked from [MTA developer resources](https://www.mta.info/developers) gives stop coordinates, destinations and trip order. Feed 20261009 covers October 12, 2026 through January 2, 2027. The [route check](../scripts/buses.py) applies Sunday service plus exceptions for December 13, 2026. Counts include the selected destination and both listed stops. The vehicle signs abbreviate the scheduled destinations. Temporary detours and actual fleet assignments are unknown.

| Service | Direction of travel | Stops in order with GTFS IDs | Scheduled trips |
| --- | --- | --- | ---: |
| B25 | Toward Broadway Junction | Smith St 302945 → Hoyt St 307491 | 66 |
| B52 | Toward Downtown Brooklyn | Duffield St 307492 → Jay St 302433 | 84 |

The model follows seven two-way [NYC street segments](https://data.cityofnewyork.us/d/inkn-q76z) from the December 13 extract. It uses [city roadbeds](https://data.cityofnewyork.us/d/i36f-5ih7) and [sidewalks](https://data.cityofnewyork.us/d/52n9-sdep) updated April 24, 2024. The [DOT shelter records](https://data.cityofnewyork.us/d/t4f2-8md7) and [stop assets](https://data.cityofnewyork.us/d/gkb8-hn5i) were updated October 1 and December 7, 2026 respectively. The western approach shifts the B52 toward the north curb by 0.345 m over 38 m. Other lane positions are straight.

The two original [bus models](../src/buses.ts) use [New Flyer Xcelsior dimensions, page 3](https://www.newflyer.com/site-content/uploads/2023/04/NF-Xcelsior-Brochure.pdf#page=3) for a 12.50 m bumper span, 2.60 m body width, 7.21 m wheelbase and 305/70R22.5 tires. Visual references include Kidfly182’s Downtown Brooklyn views of [a B25 on August 13](https://commons.wikimedia.org/wiki/File:MTA_New_Flyer_XD40_7159.jpg) and [a blue and gold bus on August 8](https://commons.wikimedia.org/wiki/File:MTA_New_Flyer_XD40_7925.jpg), [the front on September 10, 2026](https://commons.wikimedia.org/wiki/File:MTA_New_Flyer_XD40_7145.jpg), and Tdorante10’s [curb-side view from July 2, 2018](https://commons.wikimedia.org/wiki/File:Gateway_Bus_Term_31_-_New_Flyer_XDE40_No._9501.jpg). The vehicle geometry, glass, lighting, amber lettering, interiors and abstract paintwork are generated locally. The buses carry no transferred photos, logos, advertisements or fleet numbers.

## Behavior and limits

Wheels rotate with distance. Both doors swing inward during an 8.5 second boarding interval. Each coach follows the terrain measured under its four tire positions. People inside are static silhouettes. Entering the roadway can stop an approaching bus. Free movement directly through a vehicle fades the body. A bus reaching the end of the modeled section waits while the endpoint remains visible. Reentry requires the origin to be outside the view. [Car traffic](TRAFFIC.md) uses separate paths. Traffic lights are static.

Each visible bus requires three draws and 9,584 triangles including tinted windows and a soft ground shadow. Geometry is created on first visibility. An open-door hold leaves the viewer at its normal idle refresh rate unless another object moves. Bodies receive sun and ambient lighting and stay out of cached reflection and shadow passes. The ground shadow approximates contact without projecting a long moving silhouette. Fading ends at 196 m on desktop and 149 m on touch devices.

## Verification

Run from the project root after preparing the city data, traffic and Fulton Mall. The default generator writes [buses.json](../data/buses.json). Add `--verify` for a read-only comparison. Add `--schedule` when the original GTFS archive is available at `cache/buses-gtfs.zip`. The public URL rotates. The checked archive has SHA-256 `d3d1113cbb4038d89982e97956a3891c748f8611ec7fdc8e22492ed7a9e4ed32`.

```sh
.venv/bin/python scripts/buses.py --verify
npx tsc --noEmit
APP=http://127.0.0.1:5178 node tests/buses-audit.mjs
APP=http://127.0.0.1:5178 node tests/buses-audit.mjs wk
```

The geometry check covers 16,884 padded body and mirror positions, one sample per 10 cm in both directions. The minimum separation of the opposing mirror envelopes is 0.208 m. The check includes curbs, trees and guards, fixtures, shelters, building footprints, modeled people, guided paths, parked cars and moving traffic lanes. The buses cross bicycle markings transversely. Neither scheduled dwell occupies a painted crossing. Each front door lies within 1.03 m along the curb of its scheduled stop coordinate. Estimated lateral door gaps range from 0.54 to 0.65 m. Each doorway has a 1.10 m wide path clear of fixed obstacles through the first 0.61 m of sidewalk.

The [browser audit](../tests/buses-audit.mjs) exercises Places, traffic controls, pause and resume, disabled and distant views, both dwell sequences, wheel angle, body dimensions, terminal visibility, idle rendering during the open-door hold and 6,500 variable frame intervals with three complete route resets per vehicle. Peak speed reached 5.54 m/s. The front bumper stopped 1.85 m short of a stationary low observer. Chrome and simulated touch WebKit passed on the development server. The 390 × 844 portrait and 844 × 390 landscape checks used a simulated 2× display. Physical iPhone Safari and device performance remain unverified.
