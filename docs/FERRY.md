# East River ferry

Open **Places → NYC Ferry** to fly beside the vessel. Tap the hull or **Board LUNCH BOX** here or at **Ferry gangway** to ride the upper deck. Drag to look around. Cycle through 1×, 2× and 4×, then use **Disembark**, WASD or Escape to leave in Fly. Repeat that search to find it farther along the river. The camera accounts for the boat's current position and heading, leaves room ahead while underway and keeps the flight controls free. For a longer look, switch off **Help → Traffic and ferry**. Opening a panel freezes the passage. With reduced motion enabled, the ferry starts still and remains visible. Boarding or switching traffic on explicitly starts the passage. Reduced motion keeps the passenger camera level.

## Sources and uncertainty

Checked December 13, 2026. The view is an artistic reconstruction. Vessel appearance, passenger count, movements, sky and water are illustrative. No vessel was tracked and the route does not convey real-world navigation, access, tide or traffic conditions.

- [Incat Crowther’s IC16019 profile](https://www.incatcrowther.com/ships/ferries/commuter/ic16019/) identifies the NYC fleet, including Lunchbox, and describes the in-service aluminum catamaran. Its principal dimensions are 26 m overall, 23.9 m at the waterline, 8 m beam and 1.9 m maximum draft. The designer lists 150 passengers. Those dimensions informed the exterior proportions. The hull beneath the water, interior, trim, exact paint and seating layout are estimates.
- The designer's photographs, [NYCEDC’s July 2024 release](https://edc.nyc/press-release/amidst-record-ridership-nycedc-announces-new-initiatives-support-nyc-ferry-forward) and [Michael Appleton’s 2017 photo reproduced by WorkBoat](https://www.workboat.com/passenger-vessels/nyc-ferry-will-get-bigger-boats) informed the name, livery, glazing, stern and deck silhouette. All meshes, lettering, markings, shaders and six bundled-up upper-deck riders are original work for this scene. No source photograph is packaged or used as a texture.
- [NYC Ferry East River routes](https://www.ferry.nyc/routes-and-schedules/east-river/) and [NYC 311’s landing locations](https://portal.311.nyc.gov/article/?kanumber=KA-02376) establish Wall Street/Pier 11 and DUMBO/Fulton Ferry as stops. The [NYC hydrographic structures](https://data.cityofnewyork.us/d/6hbv-tek4) polygons for the two landings have centroids 881.62 m apart in the model's local projection. This is a straight centroid measurement. The passage, speeds and turning points are authored solely for the rendered scene. The ferry stays clear of both landings.
- The project's cached [borough outlines](https://data.cityofnewyork.us/d/gthc-hcne), [shoreline and terrain](SOURCES.md), [bridge, marina and pier geometry](BRIDGES.md) and modeled Manhattan waterfront constrain the route. Source imagery and surveys predate the model date.

## Rendering and movement

[The ferry module](../src/ferry.ts) places the waterline at local Y = −1.58 m, matching the renderer's reflection plane. The terrain beneath is −1.60 m. The hull rocks gently about that waterline. The near mesh includes twin tapered hulls, a tunnel, railings, gates, fenders, life rings, a forward stair, deck furniture, a canted pilothouse, radar and a waving flag. The hull and fittings share one indexed draw. A second draw renders bow waves, twin propeller wash, turbulence and the broken reflection. This reflection intersects simplified volumes of the moving vessel in the water shader. A curved strip samples earlier points on the track to keep the receding wake behind the stern during turns.

An earlier local performance sample timed 3,600 JavaScript updates at each viewing range. Active near updates averaged about 0.006 ms on desktop Chrome and 0.004 ms in the touch WebKit simulation. Paused samples fell below timer resolution. These numbers exclude GPU rendering. The two hull meshes contain 12,340 and 2,082 triangles. The wake has 108 triangles on desktop and 64 on touch devices. Near detail appears inside 285 m on desktop or 178 m on touch, with hysteresis on exit. The reflection fades by 211 m. The distant hull fades before culling at 2,510 m or 2,130 m respectively.

The 4,895.295 m closed curve begins playback 409 m into the circuit. The ferry decelerates to a five-second pause near Fulton, then continues upriver and turns back along a different curve. Both the hull and wake wrap continuously. A circuit takes about 15 minutes at 1×. It advances while traffic is on, even when the camera is inland. The pause stays offshore. There is no timetable, ticketing or cabin access.

## Verification

[The route check](../scripts/ferry.py) evaluates the viewer's cubic interpolation every quarter metre or closer, covering 19,583 locations. The survey results include clearance to mapped land and piers, modeled landing platforms, the Wall Street apron, the maritime museum, tower buffers and marina. The smallest centerline gap was 59.247 m. Allowing a 14 m radius for the rotating vessel leaves at least 45.247 m in this model. Both suspended spans are crossed twice. A conservative model check allowing 6 m for beams below the road leaves 27.52 m vertically beneath Brooklyn Bridge and 30.83 m beneath Manhattan Bridge. These figures validate the scene geometry only.

The [browser checks](../tests/ferry-browser.mjs) use the actual Places and Help controls. They verify reduced motion, explicit opt-in, pause, recall, water height, wake placement, levels of detail, distant culling and a full lap, stop, restart and loop seam using accelerated stepping of the normal integrator. The [ride checks](../tests/ride.mjs) exercise vehicle selection and exit controls. The [moving check](../tests/ferry-motion.mjs) repeats the location search twice under normal motion. Chrome desktop and simulated touch WebKit passed at the following sizes. The phone tests emulate a mobile browser and do not establish real-device frame rate or native iOS Safari behavior.

| Browser and CSS pixels | Reduced motion and route | Running and recall |
| --- | --- | --- |
| Chrome 1600 × 900 | Passed | Passed |
| WebKit 390 × 844 at 2× | Passed | Passed |
| WebKit 844 × 390 at 2× | Passed | Passed |

At the opening position the vessel can be seen from the Heights Promenade, just offshore at Fulton Ferry Landing, through the truss from the Brooklyn Bridge walk, and in the East River view. The ferry later passes Fulton Ferry more closely. The [detail captures](../tests/ferry-capture.mjs) also sample the profile, stern, turn and return. The profile and nearby detail captures use an earlier station in the opening wake segment.

Run from the project directory with source GIS caches present and the app running at port 5178. Set `APP` to use another local build.

```sh
.venv/bin/python scripts/ferry.py --report
npx tsc --noEmit
node tests/ferry-browser.mjs
node tests/ferry-browser.mjs wk
node tests/ferry-browser.mjs wk wide
node tests/ferry-motion.mjs
node tests/ferry-motion.mjs wk
node tests/ferry-motion.mjs wk wide
node tests/ferry-capture.mjs
node tests/ferry-budget.mjs
```

To regenerate the route after a deliberate change, run `.venv/bin/python scripts/ferry.py --write --report`. The script validates the new geometry before writing [the route data](../data/ferry.json).
