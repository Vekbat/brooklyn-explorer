# Brooklyn Explorer

Walk out of City Point, fly over the brownstones, then catch the last light on the East River. Explore twelve connected Brooklyn districts in 3D, right in your browser.

**[Explore Brooklyn Live →](https://brooklyn-explorer-3bhkj.vercel.app/)**

[Wallabout to Williamsburg](docs/WILLIAMSBURG.md) · [Navy Yard and Clinton Hill](docs/EAST.md) · [South Williamsburg](docs/southWilliamsburg.md) · [Bedford to Montrose](docs/northWilliamsburg.md) · [92 Starting Views](docs/PLACES.md) · [Sources & Credits](docs/SOURCES.md) · [Releases](https://github.com/Vekbat/brooklyn-explorer/releases) · [Licenses](#licenses)

![City Point and the clock above Dime Savings Bank, seen from Albee Square](evidence/final-00-CityPoint.jpg)

| [7 DeKalb](https://brooklyn-explorer-3bhkj.vercel.app/#7-dekalb) | [City Point aerial](https://brooklyn-explorer-3bhkj.vercel.app/#7-dekalb-from-above) | [Washington Street](https://brooklyn-explorer-3bhkj.vercel.app/#washington-street) | [Brooklyn Heights](https://brooklyn-explorer-3bhkj.vercel.app/#brooklyn-heights) |
| :---: | :---: | :---: | :---: |
| ![7 DeKalb entrance on Fleet Street](evidence/final-02-7DeKalb.jpg) | ![7 DeKalb above the City Point podium](evidence/final-36-7DeKalbfromabove.jpg) | ![The Manhattan Bridge framed by DUMBO warehouses](evidence/final-21-WashingtonStreet.jpg) | ![A street in Brooklyn Heights](evidence/final-A-Heights.jpg) |

## Highlights

- **Explore a 13.59 km² map.** Downtown Brooklyn connects to Fort Greene, Boerum Hill, Brooklyn Heights, DUMBO, Cobble Hill and Vinegar Hill. Walk Clinton Hill’s mansion row, explore the Pratt sculpture garden, ride the Yard shuttle past the floodlit loading bays or cross from Vinegar Hill to Kent Gate on the marked visitor path. Leave the painted path to explore the piers, container stacks and Kent freight lot. Follow Flushing Avenue into South Williamsburg, cross the BQE on Lee Avenue and walk beneath the elevated tracks on Broadway. From Bedford Avenue, head to the waterfront parks, McCarren Park or Graham Avenue. Walk the streets and bridge paths, or fly up to 160 m beyond the neighborhoods. Over the East River, Fly and Orbit stop short of Manhattan and Governors Island.
- **Move the winter sun as you walk.** Open the sun menu and slide from 7:30 AM to 6:30 PM EST. Watch the clocks at Dime Savings Bank, DUMBO’s Clocktower and One Hanson Place follow the time. Try blue hour over the East River, then switch on city sounds for bells, traffic and the ferry horn.
- **Take the D train over the Manhattan Bridge.** Choose Manhattan Bridge path in Places, board the Brooklyn-bound train and look out over the East River. Disembark on the walkway. Flying stays within the same boundary.
- **Ride the river or Fulton Mall.** Board the looping [LUNCH BOX ferry](https://brooklyn-explorer-3bhkj.vercel.app/#nyc-ferry) and head to the upper deck, or catch a [B25 or B52 bus](https://brooklyn-explorer-3bhkj.vercel.app/#fulton-mall-buses) at Hoyt Street.
- **Take a detour.** Eleven guided routes run in both directions. Look sideways and the camera holds your gaze. Step away, then choose **Rejoin** to pick up where you left off. Hit **Home** by accident? You have four seconds to undo it.
- **Find a familiar block.** Search by street, address, subway station or train line. Select a landmark to orbit it, fly over it or save the view. The map shades neighborhoods as you visit them.
- **Try *Chasing Last Light*.** Open **Routes → Last Light** and choose Downtown Sunrise or Waterfront Sunset. You have 90 seconds to frame three photos and save your favorite views.
- **Play offline.** The local build includes the world, textures and fonts. No API keys or telemetry. Saved views, field notes progress and photos stay in your browser. Opening external sources requires a connection.

## Discover Brooklyn

Open the location menu and choose **Discover**. These additions are in the source build. The v1.0.0 downloads below preserve the original experience.

- **Field notes.** Start a short walk to a brass marker. Walk within 5.5 metres to collect its story. Follow all [67 stops](docs/FIELD-NOTES.md) across the original seven neighborhoods, or ask for the nearest unread story.
- **Photo roll.** Frame one of 14 neighborhood shots, or use the free camera to download a PNG. Save a view, then select **Time-lapse** to record the day in six seconds. Depending on browser support, export uses MP4, WebM or animated PNG. Download favorites before they leave the 12-item roll.
- **Walk inside.** Explore the Dime rotunda, Brooklyn Bridge anchorage, BAM lobby, One Hanson Place banking hall and Jane’s Carousel. **Exit** returns you to your outdoor view.
- **History.** Overlay the Fulton and Myrtle elevated railways or the earlier Fulton Ferry crossing on the present-day city.

In the **sun menu**, switch between winter, snow, river fog and June foliage. June changes the trees and lawns. The sun follows December’s path and the rink stays open.

## Controls

| Action | Desktop | Phone |
| --- | --- | --- |
| Move and look | WASD to move, drag or arrow keys to look | Left stick to move, drag to look |
| Walk, Fly, Orbit | 1, 2, 3 | Mode buttons |
| Rise or descend | E or Q | In Fly, hold ↑ or ↓ |
| Zoom and speed | Wheel or + / −, hold Shift to sprint, 1× menu | Pinch, 1× menu |
| Identify a building | Click it or press I at center | Tap it |
| Land in Fly | Click clear ground | Tap clear ground |
| Places, routes, Discover and saved views | P to browse, B to save | Location menu and bookmark |
| Face a brass marker or read a collected story | N | Tap the marker prompt |
| Face the route or return from a detour | F or **Rejoin** | **Face path** or **Rejoin** |
| Return to City Point and undo | R or Home, then Z within 4 seconds | Hold the location or use its menu, then tap **Undo** |
| Reset light without moving | Sun → **Default 1:10 PM** | Sun → **Default 1:10 PM** |
| Board and leave a ride | Click vehicle, then **Disembark** or Esc | Tap vehicle, then **Disembark** |
| Take a Last Light photo | Space or Enter | Shutter |
| Help and hide controls | H for help, U to hide or show | Help menu, then eye button to restore |
| Capture or release the mouse | M to toggle, Esc to release | Drag directly |

## Run locally

Use Node.js 24, npm and a WebGL 2 browser. The repository includes the assets needed for offline playback. From the project directory, run

```sh
npm ci && npm run build && npm start
```

Open [the local viewer](http://127.0.0.1:4178/). Once built, the viewer needs only Node.js. With the [prebuilt ZIP](#release-downloads), extract it and run `npm start`. On macOS, you can also double-click **Open Brooklyn.command**. Leave Terminal open and press Control-C to stop the server.

**On iPhone or another phone**, open the live viewer in your browser, or connect to the computer’s trusted Wi-Fi network. Run `PORT=4179 npm start -- --lan` on the computer and open the printed LAN address in Safari. This shares the build without authentication until you stop the server.

## Deploy on Vercel

Import the repository at its root. The included [vercel.json](vercel.json) selects Vite, runs `npm run build`, serves `dist/` and sets security, license and cache headers. No environment variables are required. See the [build guide](docs/BUILD.md) for asset generation and tests.

## Accuracy, Benchmarks & Limits

The reconstruction targets **December 13, 2026**. It combines 2017 LiDAR, March 2024 NYC OTI aerial imagery and 2026 records with hand-modeled landmarks. Store names are illustrative, courtyards are inferred, and entrances and roof details can differ from the street. The five interiors and historical overlays are interpretive reconstructions. Sounds and traffic are simulated.

[Local benchmarks](docs/QA.md#mac-benchmarks-and-repeated-travel) on an Apple M3 Pro Mac averaged about 60 fps across five moving scenes. Phone checks used simulated touch WebKit on the Mac in portrait and landscape. Physical iPhone frame rate, battery use and cellular startup remain unmeasured.

## Release Downloads

Get the [v1.0.0 release](https://github.com/Vekbat/brooklyn-explorer/releases/tag/v1.0.0) or choose a file below.

- [Brooklyn-Explorer.zip](https://github.com/Vekbat/brooklyn-explorer/releases/download/v1.0.0/Brooklyn-Explorer.zip) includes the built viewer, editable source and offline assets.
- [Brooklyn-guide.pdf](https://github.com/Vekbat/brooklyn-explorer/releases/download/v1.0.0/Brooklyn-guide.pdf) groups the original 53 views into nine outings. Its picture links open the default local server.
- [Brooklyn-tour.mp4](https://github.com/Vekbat/brooklyn-explorer/releases/download/v1.0.0/Brooklyn-tour.mp4) is a silent, 55-second tour in 1080p.
- [SHA256SUMS](https://github.com/Vekbat/brooklyn-explorer/releases/download/v1.0.0/SHA256SUMS) lists checksums for all three downloads.

## Licenses

The original code uses the [MIT license](LICENSE). [Data and imagery terms](DATA-LICENSES.md) apply separately. Third-party software and font notices are available in [docs/THIRD-PARTY.txt](docs/THIRD-PARTY.txt) and in the [hosted viewer’s /licenses.txt](https://brooklyn-explorer-3bhkj.vercel.app/licenses.txt).
