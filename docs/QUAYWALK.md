# Walking along the Brooklyn waterfront

Walking and landing now use the [shoreline mesh](QUAYS.md) in the 2,790 squares where it replaces the terrain grid. At both photographed locations the old elevation would have put the camera below the visible surface. The slip shows the opposite error. All elevations are local NAVD88 metres.

| Location | Local x, z (m) | Terrain grid | Visible ground or water | Walking eye |
| --- | --- | ---: | ---: | ---: |
| Near the carousel | −771.4567, −1492.6667 | 0.172 | 2.283 | 4.003 |
| Pier edge | −1171.2767, −1071.9 | 0.178 | 2.910 | 4.630 |
| Open slip | −1166.5, −1081.5 | 2.341 | −1.600 | Walking blocked |

## How the floor is selected

[`quayFloor`](../src/quaywalk.ts) reuses the positions and triangle indices from `quays.bin`. The generator clips each 2 m square before triangulating, so each face needs just one entry. An 8 m cell lookup leads to one of 16 lists of faces. The current asset has at most ten faces per list. The typed arrays take 447,416 bytes, excluding map overhead. The query creates no arrays or objects per step.

The query interpolates the triangle height using barycentric coordinates. A point in a replaced square with no dry face gets the river elevation of −1.6 m. On an exact grid line, a dry face in the neighboring square can supply the edge height. Unaffected squares return `undefined` so the existing terrain lookup still applies. Navigation keeps higher accessible decks, including the gangway and pontoon over water. The existing height reference still distinguishes the Brooklyn Bridge walkway from the rink below it.

Nearby and distant terrain draw identical clipped faces. The index stays valid while textures and terrain resolutions change. The unedited terrain outside the patch still uses the existing bilinear height field for navigation. Its coarser distant mesh can differ between samples. Of 5,875 tile-local join vertices, 5,866 agree with the 2 m elevation grid. Nine differ by 0.31–2.878 m at the ends of the mapped area near x = 652–656 m and z = 480 m. The renderer closes those joins with vertical faces. A step exceeding the existing 0.63 m walking limit remains blocked there.

## Verification

With the local development server running, run these from the project root.

```sh
node_modules/.bin/tsc --noEmit
APP=http://127.0.0.1:5178 node tests/quaywalk.mjs
APP=http://127.0.0.1:5178 node tests/quaywalk.mjs wk
```

The [Chrome log](../tests/quaywalk.mjs) and [WebKit log](../tests/quaywalk.mjs) cover all 51,280 triangle centers, the midpoint and both sides of all 8,726 exposed wall segments, all cell centers in the 31 affected tiles, and ten deck checks. Three 8 m approaches continue into the edge until movement stops. Independent downward rays through both terrain draw buffers verify the height of every sampled step in a replaced square. Clicks and taps in Fly mode land on the two dry edges and reject the slip.

WebKit ran with simulated touch at 390 × 844 and 844 × 390 CSS pixels. The test sends synthetic pointer events to the movement stick and uses Playwright touchscreen taps to land. No physical iPhone was tested.
