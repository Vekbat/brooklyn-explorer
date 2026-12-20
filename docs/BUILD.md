# Working with the model

Start with [the launch guide](../README.md). Preserve a copy of the original build and its source manifest before regenerating assets. All commands below run from the project root.

## Edit and build the viewer

The reference environment is an Apple M3 Pro Mac with 18 GB of unified memory, Node.js 24.14.0, npm and Python 3.10.1. The built application in `dist/` can run with Node alone using `node scripts/serve.mjs`. Source development uses the locked npm packages.

```sh
npm ci
npm run dev
```

Vite serves [the development version](http://127.0.0.1:5178/). To produce and serve a release, stop Vite or switch terminals and run

```sh
npm run build
npm start
```

The build type-checks the project, validates the binary sources, emits the app, tests the outputs again and writes compressed variants. The [release server](../scripts/serve.mjs) listens at [127.0.0.1:4178](http://127.0.0.1:4178/). Set `PORT` to use a different port. It only serves files inside `dist`. Normal operation needs no network access beyond that server. The source links lead to external websites when opened.

## Where edits belong

| Change | Files |
| --- | --- |
| Scene assembly, shared materials, grading and GPU pacing | [main.ts](../src/main.ts), [kit.ts](../src/kit.ts), [facade.ts](../src/facade.ts), [light.ts](../src/light.ts), [optics.ts](../src/optics.ts), [pacing.ts](../src/pacing.ts) |
| City Point towers, plaza, 7 DeKalb and surrounding storefronts | [citypoint.ts](../src/citypoint.ts), [fleet.ts](../src/fleet.ts), [albee.ts](../src/albee.ts), [towerDetails.ts](../src/towerDetails.ts), [retail.ts](../src/retail.ts) |
| Wallabout to Williamsburg | [Survey](../scripts/wburg_survey.py), [terrain](WILLIAMSBURG-GROUND.md), [buildings](../scripts/wburg_city.py), [walks](../scripts/williamsburg.py), [navigation](../src/north.ts), [Navy Yard](../src/wallabout.ts), [Domino](../src/domino.ts), [bridge](../src/williamsburgBridge.ts), [Bedford](../src/bedford.ts) |
| Ordinary streets | [architecture.ts](../src/architecture.ts), [lowrise.ts](../src/lowrise.ts), [trees.ts](../src/trees.ts), [streets.ts](../src/streets.ts), [ground.ts](../src/ground.ts) |
| Destinations, routes, input, map and saved views | [navigation.ts](../src/navigation.ts), [routes.py](../scripts/routes.py), [hud.ts](../src/hud.ts), [chart.ts](../src/chart.ts), [style.css](../src/style.css) |
| Neighborhood envelope and skyline | [coverage.ts](../src/coverage.ts), [street.py](../scripts/street.py), [backdrop.py](../scripts/backdrop.py), [buildings.ts](../src/buildings.ts) |
| Rides, skating and photo outings | [rides.ts](../src/rides.ts), [ferry.ts](../src/ferry.ts), [buses.ts](../src/buses.ts), [rink.ts](../src/rink.ts), [lastLight.ts](../src/lastLight.ts) |
| D train, walking routes for pedestrians, lamps and audio | [train.ts](../src/train.ts), [walkers.ts](../src/walkers.ts), [lamps.ts](../src/lamps.ts), [sound.ts](../src/sound.ts) |
| Weather, local shops and gardens | [weather.ts](../src/weather.ts), [foliage.ts](../src/foliage.ts), [neighborhoods.ts](../src/neighborhoods.ts), [shopfronts.ts](../src/shopfronts.ts), [backyards.ts](../src/backyards.ts) |
| Discover and its collections | [discover.ts](../src/discover.ts), [field notes](FIELD-NOTES.md), [photography.ts](../src/photography.ts), [history.ts](../src/history.ts), [interiors.ts](../src/interiors.ts) |
| Curated height, construction, terrain and skyline controls | [overrides](../data/overrides.json), [changes](../data/changes.json), [grade](../data/grade-control.json), [horizon](../data/horizon.json), [east bank](../data/eastbank.json) |

See [source notes](SOURCES.md) for the district modules and their references. The shared coordinate frame is east, up, south in metres about (−73.983°, 40.691°). The [GIS helpers](../scripts/geo.py) transform source geometry. The [asset decoder](../src/data.ts) describes the compact record fields. Most world arrays are zlib-compressed JSON, with mobile variants of larger artwork. Rendered landmarks are code plus those processed assets. Do not edit files in `dist` directly.

## Rebuild the city data

Skip this section to work with the shipped viewer or change TypeScript. For a survey refresh, use a working copy, the npm install above, Python 3.10, curl, a POSIX shell, several gigabytes of free space and internet access. The raw cache and research images are excluded from the distribution. Portal snapshots change. A new download can require reviewing the building IDs, unit conversions and construction overrides before the tests will pass.

```sh
python3.10 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python scripts/rebuild.py --list
.venv/bin/python scripts/rebuild.py
npm run build
```

The [orchestrator](../scripts/rebuild.py) orders acquisition, ground, model, street, Williamsburg, materials, mobile assets and validation. Completed inputs stay in `cache/`. Resume with `--start` and the failed stage name, such as `--start ground`. Use `--through model` to stop after creating the base volumes. Keep the pinned neighborhood files, manual controls and `public/mark.svg` in place. Some separately curated district surveys have their own update commands in the linked notes. Review [construction overrides](../scripts/changes.py) before replacing old GIS records or adding new estimates. Keep the acquisition and observation dates in [the manifest](manifest.json) accurate when refreshing.

Verify that a copy still has the reference assets with

```sh
python3 scripts/rebuild.py --hashes /tmp/brooklyn-assets.json
cmp docs/asset-sha256.json /tmp/brooklyn-assets.json
```

The [reference hashes](asset-sha256.json) cover files under `public/` and `data/`. Third-party terms and source credits are in [SOURCES.md](SOURCES.md), [THIRD-PARTY.txt](THIRD-PARTY.txt) and [BOUNDARIES.md](../data/BOUNDARIES.md).

When a survey changes, rebuild the affected packs and review the asset diff before refreshing the reference with `python3 scripts/rebuild.py --hashes docs/asset-sha256.json`. The offline release check compares every included public asset and data file with the manifest.

## Recheck the release

The tests use local Chrome when available and fall back to Playwright Chromium. Set `BUNDLED_CHROMIUM=1` to select it explicitly. Leave `npm start` running in a separate terminal. Default tests use the release server. Set `APP` if using another address. These tests write captures and logs into `evidence/`. Use a copy if you want to retain the original evidence.

```sh
npm run check:release
node tests/playback.mjs
npx playwright install chromium webkit
# Williamsburg routes, rotation and streaming
node tests/fullWilliamsburg.mjs
node tests/fullWilliamsburg.mjs phone
node tests/duoViewport.mjs
node tests/williamsburgSoak.mjs
npm test
APP=http://127.0.0.1:4178 .venv/bin/python scripts/bridges.py --check
node tests/release.mjs --soak --measure
# Optional full address sweep in both engines
node tests/boundary.mjs --addresses
node tests/boundary.mjs wk --addresses
node tests/scenes.mjs prefix=final
node tests/screens.mjs
node tests/screens.mjs wk
node tests/scenes.mjs wk phone ui prefix=phone-final 'match=^00|^02|^09|^07|^49|^52'
```

The [playback check](../tests/playback.mjs) compares every uncompressed and negotiated response with the local distribution. It checks gzip decoding and repeat visits with ETags. It works with Node alone, including in an extracted folder without npm dependencies. The matrix adds the optional Playwright checks with external requests blocked in both browser engines. Run the [photo test](../tests/lastLight.mjs) with `node tests/lastLight.mjs wk motion realtime` to verify the shutter while the ferry moves and watch a full 90-second sunset in simulated touch WebKit.

The [test matrix](../tests/release.mjs) includes long-running tests with both flags. Those include [curated place links](../tests/placeLinks.mjs), [the Fleet entrance](../tests/fleet.mjs), [missing or rejected bitmap decoding](../tests/images.mjs), [reflection refreshes](../tests/reflections.mjs) and [timed travel with a moving camera](../tests/traverse.mjs). Use `node tests/fleet.mjs` and `node tests/fleet.mjs wk` to recheck just the entrance. A short run omits `--soak --measure`. For a selected check, try `node tests/release.mjs 'match=flyovers|recovery'`. Use a quiet GPU during performance runs. [QA.md](QA.md) separates simulation results from device evidence.

For reproducible lighting comparisons, pass local time in minutes after midnight. The default is 790 (1:10 PM). The following runs use 1110 (6:30 PM).

```sh
node tests/perf.mjs full minute=1110 name=night-desktop
node tests/perf.mjs full wk phone minute=1110 name=night-touch
```

The two runs write JSON under `evidence/logs/`. Compare frame intervals, render widths and triangle counts together. `submitP95ms` measures main-thread time from the frame pacing decision through render submission. It excludes the GPU time needed to finish drawing. On a 60 Hz display, frame intervals of 16.7 ms alone cannot establish how much capacity is left.

The [ground check](../tests/groundBudget.mjs) inspects the linked near-ground shader in the browser and enforces a 16-unit texture budget. For photo export tests, serve the built viewer with `npm start`. Both the [local server](../scripts/serve.mjs) and [Vercel configuration](../vercel.json) must allow `blob:` in `media-src` for recorded movies to play in the photo roll.

## Regenerate the illustrated guide

The guide (`Brooklyn-guide.pdf`, a separate release download) links the 53 original viewer renders to their public viewpoints. The [generator](../scripts/guide.py) reads the release poses, full-resolution captures and [place names](PLACES.md). It verifies the page count, internal page references, visible names and link destinations. Rebuild it after changing a camera or regenerating the renders. A separate Python environment was used for this optional step. Use `--out path/to/guide.pdf` to keep a previous copy.

```sh
python3 -m venv .guide
.guide/bin/python -m pip install reportlab==4.4.9 pypdf==6.21.4
.guide/bin/python scripts/guide.py
```

## Render the film or assemble a copy

The [tour script](../scripts/tour.mjs) runs the scene in Chrome and advances its camera and animation at fixed time steps. It takes an FFmpeg executable with libx264 on the path, or set `FFMPEG` to the full executable path. The output is a separate silent H.264 file with a chapter for each shot. Use `node scripts/tour.mjs --boards` first to preview the shot choices in `cache/boards/`.

```sh
node scripts/tour.mjs out=Brooklyn-tour.mp4
python3 scripts/package.py --check
python3 scripts/package.py
```

The [archive builder](../scripts/package.py) checks project links and the local asset hashes, selects the distributable files and verifies the ZIP. It includes the built viewer, editable source and the five README images. The raw cache, dependencies, scratch work, other captures and logs, PDF and movie stay outside the archive.

## Release attachments

Build the viewer and run the full checks above. Regenerate the guide and film after changing cameras or scenery. On the GitHub Release for that version, attach `Brooklyn-tour.mp4` and `output/pdf/Brooklyn-guide.pdf` as separate downloads and include a link to [data credits](../DATA-LICENSES.md). Both attachments, `dist/` and generated QA captures are excluded from source control. Run `npm run check:release` to check Git file sizes and local Markdown targets before publishing.
