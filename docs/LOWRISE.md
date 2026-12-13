# Shopfronts, garages and service buildings

Several small buildings along Atlantic Avenue and Myrtle Avenue looked like blank outbuildings, even where they fronted a sidewalk. The new pass adds entrances and depth to **297 exposed sides of 279 buildings**. It keeps each mapped outline and roof elevation. The materials and openings are estimates.

| Street and building identifier | Before | After | Simulated phone |
| --- | --- | --- | --- |
| 357 Atlantic Avenue · 3000693 | Original | Retail | Portrait |
| 126 Hoyt Street · 3378524 | Original | Garages | Portrait |
| 402 Myrtle Avenue · 3054787 | Original | Retail | Portrait |
| 304 Water Street · 3000112 | Original | Frontage | Portrait |
| 51 Washington Avenue · 3054149 | Original | Frontage | Portrait |

## Evidence and interpretation

The [OTI building dictionary](https://github.com/CityOfNewYork/nyc-geo-metadata/blob/main/Metadata/Metadata_BuildingFootprints.md) distinguishes structures coded 2100 and garages coded 5110. The [Department of Finance classification guide](https://www.nyc.gov/assets/finance/jump/hlpbldgcode.html) helps interpret classes in [MapPLUTO](https://data.cityofnewyork.us/d/64uk-42ks), including K for retail, E for warehouses, F for industrial premises and G for garages. These are records for buildings and lots. They cannot determine every door style or the occupant in December 2026. See [source dates](SOURCES.md).

[The selector](../scripts/lowrise.py) tests walls for sidewalk access on three rays out to 7.15 m and rejects walls behind other buildings. It samples terrain at seven points and rejects excessive slope, too little headroom and ambiguous corners. The selected sides comprise 102 shopfronts, 93 garage fronts, 34 industrial fronts and 68 service fronts. An additional corner side is possible on a shop. These are **visual categories**.

[Geometry](../src/lowrise.ts) adds hardware, frames, awnings, mullions, sills and shutter slats with variations seeded by OTI feature. Display windows have no invented business names. A shared frontage index keeps openings aligned between the near mesh and the wall shader. The parked vehicle close to the camera at 51 Washington Avenue also exposed a near-plane clipping issue. Approaching the camera now fades the occluding vehicle.

## Checks

Run these from the project root with the local preview running. The Python test needs the GIS cache. The Node tests use the included assets.

```sh
.venv/bin/python scripts/lowrise.py
node tests/lowrise.mjs check
node tests/lowrise.mjs prefix=low-final
node tests/lowrise.mjs wk phone prefix=low-phone
```

The desktop and touch WebKit runs sampled 12 sites. The phone checks use a browser viewport. Physical phone testing remains open.
