# Brooklyn Explorer · December 21, 2026

The [hosted viewer](https://brooklyn-explorer-3bhkj.vercel.app/) (or local copy at `http://127.0.0.1:4178/`) opens on Albee Square. [7 DeKalb](https://brooklyn-explorer-3bhkj.vercel.app/#7-dekalb) opens at the public Fleet Street entrance. Use the illustrated guide (separate release attachment) to choose a view by sight.

## Source build

The [Wallabout to Williamsburg expansion](docs/WILLIAMSBURG.md) connects Fort Greene Park to Domino Park and the Bedford Avenue L station on foot. The connected 13.59 km² map includes the [Navy Yard and Clinton Hill](docs/EAST.md), [South Williamsburg](docs/southWilliamsburg.md) and [Williamsburg through Montrose Avenue](docs/northWilliamsburg.md). There are 92 named stops and 11 reversible routes. Open Routes to start the 2.37 km Lee Avenue to Broadway walk or the 3.65 km Bedford to Montrose walk. The original release downloads below retain the December 13 survey.

The sun menu now reaches 6:30 PM EST. Use it to turn on city sounds or change the weather. The location menu includes **Discover** for the [field notes](docs/FIELD-NOTES.md) and photo roll. Try **Manhattan Bridge path** to board the Brooklyn-bound D train.

The 300 m survey surround supplies scenery. Fly has a maximum 160 m margin at the edge of the connected districts and a 500 m altitude ceiling. Flight over the East River stops before Manhattan and Governors Island. The bridge paths have separate walking limits.

## Original survey and release

- Seven neighborhoods and a 300 m surround. The audit covers 11,521 mapped footprint records including another 60 m along the edge. Both bridge spans, parts of the East River and a distant skyline extend beyond it.
- 53 named stops, street, address and subway search, a visited-neighborhood map, four reversible routes with detours, bus and ferry rides, saved views, touch controls, live winter lighting and two optional Last Light photo outings.
- The [source record](docs/SOURCES.md) explains coverage, attribution and uncertainty. [QA](docs/QA.md) includes street and aerial captures for each neighborhood, simulation limits, browser tests and checks of the data and release builds.
- The [test matrix](tests/release.mjs) exercises the built viewer in Chromium and WebKit. The [asset manifest](docs/asset-sha256.json) covers processed inputs and controls. The film and PDF are separate [release attachments](docs/BUILD.md#release-attachments).

## Reproduce

On a fresh checkout run `npm ci && npm run build && npm start`. A prebuilt copy needs only `npm start`. [Launch instructions](README.md) cover the Mac launcher and iPhone access on trusted Wi-Fi. With the server running, run `node tests/playback.mjs` and `node tests/release.mjs --soak --measure`. See the [build guide](docs/BUILD.md) for prerequisites, rebuilding the data, refreshing captures and preparing the ZIP.

## Remaining uncertainty

New work, precise storefronts, glazing and ordinary façades are inferred in places. The model combines 2017 elevation data, March 2024 imagery, 2026 records and dated observations. Mobile checks use simulated touch WebKit on a Mac. Physical iPhone performance, battery life and cellular startup remain unmeasured.

For a future survey update, preserve the current build and start with dated public exterior views of Fleet Street, the Albee Square shed, One Third Avenue, 95 Rockwell Place, 555 Fulton Street and 120 Court Street. Compare them with the [site records](docs/site-changes.json) before changing the curated [overrides](data/changes.json).
