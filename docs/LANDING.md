# Fulton Ferry Landing

Choose **Fulton Ferry** for the Brooklyn Bridge, **Fireboat House** for the historic station or **Ferry gangway** to walk toward the Manhattan skyline. Look up from the landing to see the separate lookout above the low roof. Click the white station to read its public address.

| Model view | What to look for |
| --- | --- |
| The final dock outline | Earlier stages of the shore correction are documented in the [quay comparisons](QUAYS.md). |
| Before the station correction and after | A tall rectangular mass gave way to the two-storey station with its own tower. |
| Station from the street and river end | Clapboards, deep green sash, entrance gable, shingled hip, chimney and glazed lookout |
| The bridge from the landing and the gangway | Handrails stop at the opening. The timber deck meets the sloped gangway. |
| The tip of the dock | Lower Manhattan and the west end of the Brooklyn Bridge |

## How the station changed

The city footprint for BIN 3395552 is about 17.6 by 7.54 m with a shallow side projection. It shares the broader parcel address of 9 Water Street. The public address point, the [Landmarks Preservation Commission application](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20220712/1-Water-Street.pdf#page=3) and the [park's interview with the architects](https://brooklynbridgepark.org/articles/meet-the-architects-who-restored-the-fulton-fireboat-house/) locate the former marine fire station at **1 Water Street**. The LPC record identifies two floors and construction in 1926. The [restoration architect's photographs](https://www.lisaltzman.com/fulton-ferry-fireboat-house) inform the windows, trim and roof form. [Brooklyn Bridge Park](https://brooklynbridgepark.org/places-to-see/restaurants-cafes/van-leeuwen-ice-cream/) places the ice cream concession here.

An initial interpretation extended the 20.47 m NAVD88 roof level over the entire footprint. The local May 2017 first-return surface shows two distinct scales. The current model uses eaves near 10 m and a ridge near 12.18 m. Only a 4.35 by 4.15 m section on the bridge-facing side rises to the full lookout height. Collision tests check the space above the lower roof separately from the tower. The modeled chimney, stairs, detailed openings, finial and paint are estimates drawn in [fireboat.ts](../src/fireboat.ts). There is no interior.

## Timber deck and ferry slip

The [park's description](https://brooklynbridgepark.org/places-to-see/fulton-ferry-landing/), [landscape architect](https://www.mnlandscape.com/projects/fulton_ferry_landing), [OTI hydrographic structures](https://data.cityofnewyork.us/d/6hbv-tek4) and March 2024 orthophotography inform the deck, ramp, seating and perimeter rails. A 387 m² floating structure was removed from the static shoreline and replaced once with the dock and gangway. The 3.43 m wide ramp begins inland and slopes from a 2.39 m threshold to a 1.12 m floating platform. These fixed elevations are estimates for the rendered water level. The ramp has no simulated tides or boarding service.

The park identifies [Luke’s Lobster](https://brooklynbridgepark.org/places-to-see/restaurants-cafes/lukes-lobster/) in the Smokestack Building. The mapped gable at BIN 3335853 and its position in the orthophoto informed the small kiosk. [High Tide](https://crew.fun/high-tide) identified the seasonal closure when checked. The empty serving counter and open trellis are an interpretation of the canopy footprint. Specific furnishings, temporary lights, bollards, tourists and business signage may have changed. A work platform near the former performance barge is a visual interpretation of the [park's maintenance notice](https://brooklynbridgepark.org/park-alert-closures/). No actual vessel location or operating schedule is implied.

The paving follows the Old Fulton Street forecourt in the 2024 aerial. Sixteen supplementary winter trees are positioned from canopy patterns and plausible heights in 2017 returns. The forecourt, masonry and planting beds are simplified. See [survey and imagery credits](SOURCES.md), [waterline geometry](QUAYS.md), [walking surfaces](QUAYWALK.md) and the [simulated ferry](FERRY.md).

## Verification

Run `node tests/landing.mjs` and `node tests/landing.mjs wk phone` against the local production preview. The [Chrome](../tests/landing.mjs) and [simulated touch WebKit](../tests/landing.mjs) checks take 589 movement steps each way over approximately 57.71 m. They also probe the two roof heights, reject water away from the dock and use a pointer or touchscreen to land from above.
