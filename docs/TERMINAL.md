# Atlantic Terminal, Atlantic Center and Barclays Center

Open **Places → Atlantic Terminal** for the curved rail pavilion facing Hanson Place. Walk toward Atlantic Avenue along the broad side of Flatbush to see the corner mall and the planted plaza. Turn into Fort Greene Place to pass below the glazed footbridge. **Places → Barclays Center** opens at the arena plaza in a wide window. In portrait it opens across Atlantic Avenue to fit the entrance sign. Step under the projecting canopy and look up through the oval opening, or fly above the roof.

## Evidence for December 13, 2026

All sources were checked December 13, New York time. The local audit distinguishes the source record edit date, latest occupancy certificate and latest permit in the local extracts. A filing establishes activity. It does not establish an exact exterior condition on the reference day.

| Site and BIN | Evidence and date | Interpretation |
| --- | --- | --- |
| 620 Atlantic Avenue, 3398156 | [SHoP Architects](https://www.shoparc.com/projects/barclays-center/) describes the 2012 arena’s weathering steel. [Metals in Construction, spring 2016](https://siny.org/wp-content/uploads/2016/05/MetalsInConstruction_Spring16_Web_Barclays_Center_Green_Roof.pdf) documents the raised sedum roof. [April 23, 2026 exterior](https://commons.wikimedia.org/wiki/File%3ABarclays_Center_-_2026_%2855268559424%29.jpg). The [October 21, 2026 venue update](https://www.barclayscenter.com/news/detail/brooklyn-sports-entertainment-completes-phase-three-transformation-of-barclays-center) and [entrance plan](https://www.barclayscenter.com/getting-here/entrances) establish a new Flatbush Avenue entrance. Latest local CO November 25, 2026. | High confidence in the roof and main entrance silhouette. The steel tiers, projecting canopy and oculus follow the overhead evidence. Two groups of Flatbush doors and three on Atlantic are schematic. Panel spacing, atrium reflections, supports and the static light pattern around the oculus are estimates. The sloping subway headhouse is a separate ground obstacle. |
| Rail pavilion, 3798063 | [di Domenico + Partners](https://ddp-ny.com/projects/atlantic-terminal-atlantic-avenue-barclays-center-station/) describes the rebuilt station. [April 23, 2026 exterior](https://commons.wikimedia.org/wiki/File%3AAtlantic_Terminal_-_2026_%2855267414247%29.jpg). Its own city polygon was last edited August 10, 2017. | High confidence in curved glass, pale stone, projecting canopy and individual raised letters. Structural spacing, door positions, bollards and skylight pitch are approximate. |
| 139 Flatbush Avenue, 3348849 | [April 23, 2026 mall](https://commons.wikimedia.org/wiki/File%3AAtlantic_Terminal_-_Shopping_Mall_%2855267414307%29.jpg). [Town Square’s October 30, 2023 plaza study](https://www.townsquarecorp.com/blog/2023/10/30/case-study-atlantic-terminal-outdoor-plaza) shows the paving, trees and seating. Latest local CO September 18, 2026. | High confidence in tower and podium position, medium in shopfronts and upper screening. The roughly 94.25 m NAVD88 top includes the upper plant enclosure. The 2026 sidewalk shed permits were signed off. Temporary December coverings and tenant changes remain uncertain. |
| 625 Atlantic Avenue, 3057470 and skyway, 3795025 | [Bklyner’s 2017 street photograph](https://bklyner.com/atlantic-terminal-atlantic-center-malls-sold/) and [March 30, 2019 corner view by Tdorante10](https://commons.wikimedia.org/wiki/File%3AAtlantic_Terminal_td_%282019-03-30%29_019_-_Atlantic_Center.jpg). Latest mall CO October 29, 2026. The skyway footprint was last edited September 2, 2016. | Medium confidence in the red masonry arcades and two pale blind arches flanking the glazed entrance. The observed roofline and bridge location come from city records. The modeled bridge underside at 20.24 m NAVD88 is estimated. Shops, door placements, lighting, awnings and current branding are uncertain. |

### Data and rights

- [NYC building footprints](https://data.cityofnewyork.us/d/5zhs-2jue), [sidewalks](https://data.cityofnewyork.us/d/52n9-sdep), [plazas](https://data.cityofnewyork.us/d/ue2e-9jm2), [DOB NOW occupancy certificates](https://data.cityofnewyork.us/d/pkdm-hqz6) and [permits](https://data.cityofnewyork.us/d/rbx6-tga4) are municipal records under [NYC terms](https://www.nyc.gov/home/terms-of-use.page). The footprint roof heights are feet above grade. Local geometry uses metres east and south and absolute NAVD88 elevations.
- [NYC 2017 LiDAR](https://data.cityofnewyork.us/d/7sc8-jtbz) via [NOAA project 9306](https://www.fisheries.noaa.gov/inport/item/64728), public survey data. [Tile 990187](https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/9306/20170504_990187.copc.laz) covers all five records and is dated May 4, 2017. The project’s [LiDAR importer](../scripts/lidar.py) keeps the highest valid first return in each 0.5 m cell. Local terrain is a separate bare-earth grid.
- [NYC OTI orthophotography](https://finder.nyc.gov/nyc-lib/tiles/index.html), March 14–24, 2024, © City of New York under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The optional inspection maps reproject the imagery and add 10 m grid lines and building outlines. These maps stay in the local cache.
- All three April 2026 photographs are by Ajay Suresh, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The 2019 photograph is [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Other project and news photographs remain with their respective owners. The exterior references informed original geometry and materials. No reference photographs, copied logos or event advertising are packaged. Plain text identifies the venues. The interior, public art, event crowds and temporary equipment are omitted.

## Accuracy and checks

The [editable model](../src/terminal.ts) preserves all existing building identifiers, address records and array indices. It replaces the generic arena, rail pavilion and skyway with independent meshes. It keeps the two malls’ core masses and roof imagery. The short shared edge of 461 Dean is aligned by up to 3 cm to resolve a rounded coordinate overlap. The canopy and skyway are clear at street level. The opening passes through the canopy collision surface. Upper roof collisions approximate the curved skin with stepped volumes. Street furniture and vegetation remain visual details.

The fitted arena roof reaches 58.313 m NAVD88. A rotated fourth-degree surface was checked against 50,192 filtered cells in the central 114 m square, retaining values between 40 m and 59 m. The median absolute residual was 0.097 m and the 90th percentile 0.271 m. These **in-sample** residuals describe the fitted surface against the 2017 grid. They exclude the perimeter and do not measure the accuracy of the rendered triangles, façade or 2026 condition.

The geometry check found 14 valid volumes, no overlaps above 0.03 m² with adjacent blocks or between ground interiors, and passed 12 tests of exterior clearance and solid surfaces on each detail level. The three camera positions lie 0.83–1.52 m inside mapped sidewalks. The detailed groups have up to 29 meshes and 62,485 triangles on desktop, 37,413 on touch. Hardware and furniture cull by group at 595 m on desktop or 368 m on touch. The plaza’s small details cull earlier. The curved surfaces remain visible.

Chrome checks exercise both Places entries and eight additional street and aerial views. Playwright WebKit checks cover tapping both entries, ascent, orientation change and reset at 390 × 844 and 844 × 390. These are simulated touch checks. No physical iPhone performance was measured.

| Before | Current |
| --- | --- |
| Arena from above | Planted roof and canopy |
| Main entrance | Oculus |
| Hanson Place | Curved station glass |
| Atlantic Terminal plaza | Paving, trees and shopfronts |

Run from the project root after the standard dependency setup. Survey metrics and source dates require the GIS caches. The geometry check uses the packaged buildings and terrain.

```sh
npx tsc --noEmit
.venv/bin/python scripts/terminal.py --verify
# Optional GIS inspection after preparing the imagery and elevation caches
.venv/bin/python scripts/terminal.py --maps
# With the local development server running
APP=http://127.0.0.1:5178 .venv/bin/python scripts/terminal.py --live
```
