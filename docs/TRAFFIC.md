# Moving traffic

Open **Help → Traffic and ferry** to switch the cars on or off. The application starts with traffic off when the browser requests reduced motion. Opening a panel pauses the cars. To see the paths meet, go to **Flatbush & DeKalb**, turn toward Brooklyn Paramount, then rise above the crossing. From City Point, look east toward Bond Street to see the turn alongside Albee Square.

The positions, speeds, stop times and mix of cars are illustrative. The three paths cover **3,874.70 lane-metres**. The two Flatbush paths share part of the same road. The model has no live traffic connection. It does not predict actual signal phases, closures or travel times.

| Direction | Length | Fleet | Padded body positions checked |
| --- | ---: | ---: | ---: |
| West on DeKalb, south on Bond, west on Livingston | 1,337.65 m | 13 compact sedans | 13,378 |
| South on Flatbush Avenue Extension and Flatbush Avenue | 1,415.75 m | 16 vehicles | 14,159 |
| North on Flatbush Avenue and its extension, ending before Myrtle Avenue | 1,121.30 m | 13 vehicles | 11,215 |

## Evidence and limits

The city datasets below were acquired December 13, 2026. Dates here describe the portal metadata stored with the extract. Individual source observations may be older.

- [NYC Street Centerline](https://data.cityofnewyork.us/d/inkn-q76z) supplies physical segment IDs and direction codes. The cached update date is December 13, 2026. The script follows the appropriate travel direction and derives the lateral offsets in the local metric projection.
- [Roadbeds](https://data.cityofnewyork.us/d/i36f-5ih7), [sidewalks](https://data.cityofnewyork.us/d/52n9-sdep), [medians](https://data.cityofnewyork.us/d/ees7-4ufv) and [pedestrian plazas](https://data.cityofnewyork.us/d/ue2e-9jm2) have an April 24, 2024 data update. The script checks the projected pavement and the model's curbs. It also screens the paths against modeled [building footprints](https://data.cityofnewyork.us/d/5zhs-2jue), [street trees](https://data.cityofnewyork.us/d/hn5i-inap), fixtures, subway entrances, parked cars, plaza barriers and stationary people.
- The model estimates the painted strip positions using the [NYC bicycle network](https://data.cityofnewyork.us/d/mzxg-pwib), updated July 24, 2026. Four generated parked cars on Bond Street occupied the curbside bike strip. The placement filter omits those four with either setting of the motion control. The lane widths and offsets remain estimates. [The city announced the start of construction on DeKalb and Lafayette on November 5, 2026](https://www.nyc.gov/mayors-office/news/2026/11/fast-buses--mayor-mamdani-breaks-ground-on-project-to-speed-up-b). Work in progress east of Flatbush may differ from this model.
- [NYC DOT's Livingston Street redesign](https://www.nyc.gov/html/dot/html/pr2024/nyc-dot-livingston-st-redesign.shtml) places westbound general traffic on the north side, with the south side reserved for two-way bus travel. The animated route uses the north side. The model's general road striping approximates this street and omits some bus infrastructure.
- The eight [Mint CC0 vehicle models](https://mint.gg/free-3d-models/category/cars) are already part of the parked vehicle set. Exact slugs are in [props.json](../data/props.json). The asset script checks each model's CC0 declaration and caches the terms beside the source GLB. The orientation check shows the fronts facing local +Z after normalization. These low-detail meshes are rigid, so the wheels have no independent rotation. No pedestrians were animated.

## Runtime

[traffic.py](../scripts/traffic.py) rounds control points in metres and resamples the exported paths, testing the oriented rectangular body every 10 cm or less. The test envelopes include at least 8 cm extra on each side and end. The smallest measured turning radius was 6.26 m. New data that changes a direction, the four displaced cars, or modeled clearances can cause the generator to stop before replacing [traffic.json](../data/traffic.json).

[Traffic](../src/traffic.ts) simulates 42 positions across the three paths. Every vehicle has a preferred speed. Drivers anticipate lower speed limits, the next vehicle and illustrative stop intervals. The crossing at Flatbush and DeKalb alternates between the two travel axes. A car that has committed to crossing can finish before the other axis proceeds. The visual signal fixtures remain static, so their colors may disagree with the simulation. Vehicles wait for a low camera ahead of them. Navigation remains free. Flying directly through a car fades its body near the camera. A sudden jump into the road can force an immediate stop.

An approaching car waits near the route end if the endpoint is in view. A slot can reappear at the start only while the entry is outside the view. Watching an endpoint for a long time can therefore produce a queue or a quieter approach. At a distance, cars fade over 37 m before the 151 m touch or 205 m desktop cutoff. The layer also culls by camera frustum and tests broad building occlusion. High and distant views suspend the layer.

The runtime reuses StreetLife geometry, textures, materials and the soft ground-contact shadow. The moving layer uses up to eight body batches plus one contact batch. It receives the scene's sunlight and shadowing. It stays out of the cached shadow passes so a moving vehicle never leaves a fixed shadow behind. The result approximates contact under the vehicle and omits the longer directional shadow. Body tint is stable per instance.

## Verification

After the street and bike data have been prepared, regenerate the routes and type-check the client. Rebuild and restart the preview following the project README, then run the integrated audit. The development server ignores changes under `data/` until restarted. The audit checks the served path lengths against the files on disk.

```sh
.venv/bin/python scripts/traffic.py
npx tsc --noEmit
APP=http://127.0.0.1:4178 node tests/traffic-audit.mjs
```

The production audit ran a 20-minute simulation in 50 ms steps and a further five minutes with variable steps. Neither run produced simultaneous reservations on conflicting axes or a mismatch between car and shadow counts. Same-lane center spacing stayed at least 7.4 m. Peak speed was 8.68 m/s, about 19.4 mph. Acceleration ranged from −2.85 to +1.63 m/s² in the ordinary flows. Separate tests held a vehicle center about 5.05 m before a stationary viewer, confirmed resumption, checked both endpoint guards, verified asset sharing, sampled body alignment and confirmed that disabled, high and distant states remain inactive.

Desktop Chrome and simulated touch WebKit at 390 × 844 and 844 × 390 CSS pixels exercised the switch, panel pause and motion preference. The production checks reported no page errors, warnings or failed requests. The phone checks used a 2× simulated display. They do not establish physical iPhone performance. Each reference frame below freezes the simulation at a known elapsed time to make the comparison repeatable.

- DeKalb approaching Bond and the Bond Street turn
- Flatbush at street level and the junction from above
- Touch portrait and touch landscape
