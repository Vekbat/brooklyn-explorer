# Street façades and roofs

`src/architecture.ts` adds original, procedural details to the ordinary building shells. Their positions and styles are estimates. A modeled shop, doorway, window, fire escape or water tank does not establish what was present at that address in December 2026. The shop displays contain no brand names or asserted tenants.

## Inputs and placement

- `scripts/city.py` supplies each footprint, roof tier, base datum, floor count, rough façade family, retail flag and building seed. Dimensions are metres. Elevations share the terrain's vertical datum. The exclusion set in `src/main.ts` reserves individually modeled landmarks and suppresses details on omitted shells.
- `scripts/street.py` tests outward samples against public sidewalk polygons. Each `a` row in `street.bin` holds the block array index, the two frontage endpoints in outward-facing order and the distance to the first sidewalk sample. This gives an approximate setback. The frontage list contains up to two edges per building. Some corners, courtyards and rear walls have only the base façade shader.
- `layout` mirrors the bay spacing, opening ratios, retail head height and storey offsets in `src/facade.ts`. Keep these numbers synchronized when changing window styles. The glass and sash remain in the wall shader. Projecting surrounds, window guards, entry doors, steps and railings use geometry. Stoop height depends on both local terrain and the next window sill. Flights and areaway fences stay short of the preceding sidewalk sample, with just a threshold on close lots.
- The frontage midpoint determines the neighborhood from `atlas.zones`. Neighborhood, footprint proportions, building style and deterministic seed influence shutter panels, ironwork, cornices, mill ties and loading shutters. Theme variations do not identify the style of an individual building. The building seed also determines which commercial windows get a display. A separate glass shader projects the viewer's ray onto shelving, lamps and counters at three depths.
- The combined BIN and footprint seed select the highest available roof section. Equipment needs clearance inside that section's exterior and away from any courtyard. Narrow roofs receive simpler parapets, chimneys or skylights. Some larger masonry blocks support a slatted water tank and steel stand. These additions can disagree with the underlying aerial imagery, particularly where equipment or shadows already appear in the photograph.

## Timing and memory

The renderer indexes candidates in 72 m cells and reevaluates after 4 m of movement in three dimensions. It sorts additive layers by distance to each façade segment, reduces priority behind walls and drops optional layers first. The desktop search distances for the three street layers are 110, 64 and 35 m. The touch equivalents are 77, 43 and 23 m. Larger roof details can reach 283 m on desktop and 206 m on touch. Lower roofs use a shorter distance that grows when flying overhead.

Only selected packets of instance matrices and colors remain cached. Each material and geometry pair reuses a fixed-capacity GPU buffer. The hard limits on this component are 99,000 desktop triangles, 49,500 touch triangles and eight draws per color pass. Other scene components, reflection probes and shadow passes add their own cost. Distance changes can cause visible detail transitions. Collision follows the building shells. Decorative rails and stairs have no separate collision mesh.

## Design references

Consulted December 13, 2026 for form and proportion. Individual image capture dates are unknown unless stated. The project embeds no images, text extracts or geometry from these references. It assumes no redistribution license for the reference materials.

| Public reference | How it informed the model |
| --- | --- |
| NYC Landmarks Preservation Commission [Rowhouse Manual](https://www.nyc.gov/site/lpc/applications/rowhouse-manual.page) | New York row-house proportions, paneled doors, transoms, shutters and stone trim |
| [Boerum Hill Historic District Extension](https://s-media.nyc.gov/agencies/lpc/lp/2599.pdf), June 26, 2018 | Bracketed cornices, high steps, iron yard fences and window grilles |
| [145 Wyckoff Street presentation](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20260224/145-Wyckoff-Street.pdf#page=2), February 24, 2026, including a 2025 street photograph | Relative scale of lintels, a projecting cornice, stoop and window air conditioners |
| [Vinegar Hill Historic District](https://s-media.nyc.gov/agencies/lpc/lp/1952.pdf#page=39), designated [January 14, 1997](https://www.nyc.gov/assets/lpc/downloads/pdf/maps/HistoricDistrictMaps/Brooklyn/vinegar_hill.pdf) | Low-rise brick row houses, simple wood surrounds and ironwork |
| [DUMBO Historic District](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=114), December 18, 2007 | Masonry piers, mill openings, tie rods, loading bays and brick parapets |

## Checks on the December 13 build

The input included 10,056 inferred frontage rows. With the active exclusions, the dry run visited 10,046 eligible edges and 10,968 roof candidates. Of these, 110 received a water tank. A full pass over generated transformations found no nonfinite entries or inverted transforms. Counts describe procedural coverage only.

An in-memory Node check compared the sum of instance counts times triangles per geometry against `architecture.triangles` at 3,575 positions per quality setting. It sampled a 705-point curving transect at 4 m horizontal increments and a 41 × 35 grid at 1.72 m and 34 m above local terrain. Both modes stayed within the triangle caps. Peak cached matrix and color arrays were below 0.61 MiB on desktop and 0.31 MiB in touch mode. These values exclude static indexes, JavaScript object overhead, fixed GPU buffers and the rest of the app.

A clearance check sampled the three supplied walk polylines at intervals of at most 18 cm. None of the 20,702 samples intersected the upright architecture boxes within 24 cm laterally and 0.20–1.85 m above ground. This check excludes angled pieces and arbitrary off-route walking.

Run the local dev server, then reproduce key camera checks from the project directory.

```sh
npx tsc --noEmit
node tests/render.mjs archBoerum:-332.6,624.8,1.72,52.6,16 archStore:-154.4,55.5,1.72,57.2,16
node tests/render.mjs archIndustrial:-665.9,-1288,1.72,2.6,11 archRoof:-629.5,-1332.1,63,36,-8
node tests/render.mjs archIron:-1180.7,-653,1.72,131.6,22 archRange:-1180,644,40,350,-33
node tests/render.mjs wk phone archPortraitRows:-332.6,624.8,1.72,52.6,16 archPortraitShop:-154.4,55.5,1.72,57.2,12
```

Desktop Chromium renders were inspected at 1280 × 800. A Playwright WebKit touch session rotated between 390 × 844 and 844 × 390 and captured portrait and landscape views. The row-house shot used 49,488 architecture triangles and the shop view used 33,942. These were desktop simulations. Real-device iPhone performance remains unverified.
