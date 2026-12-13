# December canopy

At Fort Greene Park, walk toward the Prison Ship Martyrs' Monument, look west across the evergreens, then rise above the lawn. Five bare broadleaf forms and three evergreen forms model a clear December afternoon. The tree locations have stronger evidence than the crowns. Heights, spread, color, pruning and individual branches are estimates.

## Source and scope

The city's Department of Parks and Recreation supplies [Forestry Tree Points](https://data.cityofnewyork.us/d/hn5i-inap) through NYC Open Data. The local metadata records a December 10, 2026 dataset update. The project acquired it on December 13. A given tree's last field inspection can be earlier or unknown. The model cannot confirm the condition of every planting on December 13.

`scripts/fetch.py` obtains the points. `scripts/street.py` retains full trees outside buildings on land in the study area, skips records marked dead and exports location, diameter, foliage group, sidewalk flag and a deterministic seed. The diameter at breast height is interpreted as inches, with a 6-inch default and limits of 2.4 and 55 inches. A tapered model approximates this gauge within the constraints of its crown size. The render shares the city's local metric coordinates described in [the waterfront notes](BRIDGES.md).

| Prepared records | Count | Model |
| --- | ---: | --- |
| Other or unknown genus | 12,735 | Bare branches, five size-dependent forms |
| Pinus, Picea, Cedrus | 118 | Branches in spreading tiers with needles |
| Juniperus, Thuja | 21 | Narrow, upright sprays |
| Ilex | 26 | Rounded crown with small broad leaves |

Genus is a coarse seasonal proxy. Some species can retain or shed leaves differently. The inventory omits private gardens and much unmapped park vegetation. The landmark filter removed seven conflicting points around the monument and courts. Three modeled plaza plantings and 204 [supplemental waterfront trees](BRIDGES.md) bring the audited scene to **13,100 instances**. Those 207 additions are separate from the Parks records.

## Rendering

- `src/foliage.ts` constructs eight reusable meshes. Shared rings continue through the bends of trunks and branches. Secondary leaders, smaller forks, buds and small fixed planes with fine twig or foliage coverage fill out the tips. Both coverage textures are drawn by code at startup. They use no external images.
- `src/trees.ts` keeps each tree's base, angle, tint, height and spread consistent across distances. Roots extend into the terrain. Along the Promenade, elevated walking surfaces take precedence over the terrain below them. The audit found 70 bases raised more than 10 cm above the terrain. A small shaded patch follows the local slope near the roots and skips elevated decks. Paved pits are in `src/streets.ts`.
- Close wood receives directional light, bark grain and shadows. Evergreen foliage casts an approximate shadow through small opaque shapes along the boughs. Very fine translucent twigs and distant crowns do not cast individual shadows. Branch geometry in the shadow pass uses the standard trunk gauge for its form.
- Each distant tree takes six triangles. Two side views and a top view come from the same 3D branch graph. Their coverage occupies the red, green and blue channels of a shared 1,408 × 704 atlas. View direction controls the blend. The top view keeps branches visible when looking straight down. In between views, flat projections can overlap and fine branches soften.
- `Canopy.update(x,z,absoluteY)` receives the camera's world height. The two-argument form defaults to ground plus 1.72 m. A 96 m grid limits close searches. Up to 37 nearby models fit within 67 m on desktop, or 15 within 44 m on touch. The blend distance shortens in dense stands. A separate, buffered list covers the surroundings. Its visible radius grows from 746 m to 1,084 m in desktop flight and from 455 m to 667 m on touch. Crowd limits, blends and changes in shadow detail can still be visible during movement.

## Checks

With the local preview running on port 5178, run these commands from the project root.

```sh
npx tsc --noEmit
node tests/foliage-audit.mjs
node tests/render.mjs foliage-final-park:610,-68,1.72,46,24 foliage-final-evergreens:546,-79,1.72,305,16 foliage-final-top:610,-68,133,22,-86
```

The audit output covers desktop Chrome and simulated touch WebKit at 390 × 844 and 844 × 390 CSS pixels with a device scale factor of 3. Both phone layouts switched from Walk to Fly and back by tapping the controls. The render checks used the same public viewpoints in both orientations. They produced no reported page errors, warnings or failed requests. No physical iPhone was tested here.

| Canopy geometry across 1,440 test locations | Desktop | Touch |
| --- | ---: | ---: |
| Previous peak triangle count | 171,724 | 73,604 |
| Current peak, all meshes including shadow proxies | 131,518 | 59,946 |
| Current peak, color pass | 130,994 | 59,946 |
| Distant trees submitted at 133 m over the park, including range buffer | 4,674 | 2,513 |

The sweep sampled 48 columns by 30 rows at an absolute eye elevation of 20 m. These counts describe the canopy geometry before clipping. They exclude other city geometry and repeated rendering passes. At 133, 280 and 520 m above Fort Greene Park, only distant models remained active. A 1,800-step walking simulation advanced 5.2 cm at a time. The close list changed 36 times on desktop and 27 on touch. Timings in the JSON include selection and CPU bookkeeping on the test Mac. They cannot establish physical phone frame rates.

The unique typed geometry and instance arrays occupied about 1.8 MB. The two RGBA textures accounted for another 5.73 MB before mipmaps. These figures exclude scene objects, temporary canvases, driver allocations and copies in graphics memory.

| Area | Desktop views checked | Simulated WebKit layouts |
| --- | --- | --- |
| City Point and Vinegar Hill | City Point · Vinegar Hill | |
| Fort Greene Park | Monument · Slope | Portrait · Landscape |
| Evergreen forms | Spreading · Columnar and rounded | Portrait · Landscape |
| Promenade | Deck | Portrait · Landscape |
| Aerial | Fort Greene · Overhead · Heights | Portrait · Landscape |
