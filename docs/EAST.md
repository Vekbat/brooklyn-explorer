# From Vinegar Hill to Kent Gate

Open **Places → Routes → Through the Navy Yard**. Walk from Hudson Avenue via Navy Street and Sands Gate, past the loading courts behind Building 77 and out onto Kent Avenue. Turn around at any point or take **The Bedford loop** to pass under the BQE on Kent and cross it on Bedford. The third walk, **Clinton Hill to the Yard**, follows Clinton Avenue, Willoughby and Myrtle north from Fulton Street.

## On the ground

- Choose **Yard shuttle** in Places to face the signed stop. The teal bus waits for nine seconds on each circuit. With reduced motion enabled, it waits for you to board. Look around, change speed or step off anywhere along the loop.
- **Dry Dock** overlooks the crane and tug. Follow the waterfront northwest to the ferry berths. The moored ferries are scenery. At **Container yard**, follow the delivery vans between the loading bays or return after dusk to see the floodlights. A smaller crew remains after the shifts change at 7:30–9 AM and 4–5:30 PM.
- Explore the outdoor campus through seven gates and the Kent freight lot through two signed driveways. Walk or land on open ground, including the piers and cargo apron. Pale map lines and painted pavement markers show optional paths. The signs show directions on both sides. Water, buildings, parked trucks, container stacks, fences and the moving crane’s track area block walking. These gates, paths and activities are fictional and do not describe real access.
- **Clinton Hill** faces the columned homes of Clinton Avenue. **Pratt campus** opens among sculptures and lawns. The Naval Cemetery Landscape gate leads to a meadow loop. **Myrtle Avenue** starts by the storefronts. Architectural trim, artwork, plantings and business names are interpretations. The model adds outdoor scenes only.

## Coverage and sources

The [district compiler](../scripts/east_boundary.py) joins the previous 7.238 km² outline to the land and piers of [NYC 2020 Neighborhood Tabulation Area BK0261](https://data.cityofnewyork.us/d/9nt8-h7nd), the remaining Clinton Hill blocks and the South Williamsburg blocks between the BQE, Flushing Avenue and Bedford Avenue. At the western edge the outlines leave about 8,806 m² along Navy Street uncovered. The model assigns that strip to Vinegar Hill. The resulting 9.53 km² envelope includes buildings and waterfront edges. It measures the map extent rather than unobstructed pavement.

The [neighborhood boundary credits and license](../data/BOUNDARIES.md) apply to the additional clipped, projected and joined boundaries. The [Wallabout](WALLABOUT.md) and [Williamsburg](WILLIAMSBURG.md) notes cover the existing surveys. The eastern extension reuses the [city, elevation, MTA and aerial imagery sources](SOURCES.md). Lawn edges, the meadow trail, shuttle service and dock activity are artistic interpretations. The terrain compiler smooths the Kent entrance to Steiner Studios to connect the street and apron. The Bedford deck follows city structure 19230000020.0. Its fitted street surface is distinct from the BQE trench beneath it.

## Rebuilding and verification

Run the app directly with the bundled packs. For a data rebuild after the Williamsburg stage, run the following from the repository root with the Python environment and source cache described in the project documentation.

```sh
python scripts/wburg_terrain.py
python scripts/rebuild.py --start east --through east
npm run check:release
npm run build
```

With the compiled server running on port 4178, run the checks below. The east test walks all three routes both ways and checks the map, free walking, shuttle and disembarkation. The WebKit pass uses simulated touch in portrait and landscape.

```sh
node tests/east.mjs
node tests/east.mjs wk
node tests/wburgGround.mjs
node tests/wburgGround.mjs phone
APP=http://127.0.0.1:4178 node tests/yardScene.mjs
APP=http://127.0.0.1:4178 node tests/yardScene.mjs wk
node tests/yardService.mjs
node tests/yardService.mjs wk
node tests/trace.mjs
node tests/flyovers.mjs
```
