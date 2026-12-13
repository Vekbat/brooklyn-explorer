# Civic and cultural landmarks

The exteriors in [landmarks.ts](../src/landmarks.ts) combine surveyed footprints and elevations with original modeled detail. They represent an interpretation of available evidence on December 13, 2026. There was no field survey on that date. The strongest evidence is for location, orientation and the main changes in roof height. Window dimensions, materials, colors, lettering, sculptures, accessories and concealed sides are estimates. Clock faces show 1 pm to match the simulated early afternoon. Interiors and live event listings are omitted.

## Placement and evidence

The project acquired the following local data on December 13, 2026. NYC Open Data's [terms of use](https://opendata.cityofnewyork.us/overview/#termsofuse) apply to the city records. The stated update dates describe the datasets as a whole. Capture dates for individual address and building records are unknown.

- [Building footprints](https://data.cityofnewyork.us/d/5zhs-2jue) updated December 6, [address points](https://data.cityofnewyork.us/d/uf93-f8nk) updated July 7 and [MapPLUTO](https://data.cityofnewyork.us/d/64uk-42ks) updated November 23, all 2026. Building identification numbers (BINs) join the entrances to the correct shells even where the lot uses a different address.
- [NYC OTI orthophotography](https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_2024/MapServer), March 14–24, 2024, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Zoom 19 tiles were reprojected and rotated for inspection of roof outlines, terrace edges, paths and tennis courts.
- [NYC OTI topographic LiDAR](https://data.cityofnewyork.us/d/7sc8-jtbz) captured May 3–17, 2017, via the [NOAA project 9306 tile index](https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/9306/tileindex_2017_nyc_topobathy_m9306.zip). The 0.5 m grid in [lidar.py](../scripts/lidar.py) records highest first returns. It also picks up tree crowns, aerials and other equipment. The 2 m walking surface in [terrain.py](../scripts/terrain.py) comes from the separate bare-earth elevation raster.

[geo.py](../scripts/geo.py) sets the origin at 73.983° W, 40.691° N and converts Long Island State Plane US survey feet to metres. X increases eastward and Z southward. All elevations below are approximate metres above NAVD88, including the spires. Subtract the ground elevation to obtain a height above the sidewalk. Small differences between raw and median-filtered peaks are expected.

The following public pages and photographs were consulted December 13, 2026 for proportions and visible features. Dates beside photographs are capture dates where known. Publication dates on reports do not date the individual images. The landmark assets contain no copies of these images or third-party models.

### Brooklyn Borough Hall · BIN 3000256

The address point at 209 Joralemon Street identifies the building despite a different lot address. The full-footprint extrusion reached 60.75 m. The new eaves at 37.16 m, pitched roof at about 38–40 m and square clock tower allow the central cupola to rise separately. The gilded figure reaches about 65 m. The six-column portico has open space between its columns, fluted shafts, stepped landing and rails. The figure, capitals and copper roof ornament are simplified.

References include [NYC DCAS](https://www.nyc.gov/site/dcas/business/dcasmanagedbuildings/brooklyn-borough-hall.page), the [public façade](https://commons.wikimedia.org/wiki/File:Bkborohalljeh.JPG) of unknown capture date and a [cupola detail from October 11, 2009](https://commons.wikimedia.org/wiki/File:Boro_Hall_Cupola_back_jeh.jpg).

### Fort Greene Park · BINs 3388339 and 3388341

The Prison Ship Martyrs Monument has no separate building footprint in this extract. The shaft center at X 631.29, Z −87.68 follows the LiDAR peak near 75 m above a 31.33 m terrace. The square terrace and staircase align independently at 41.08° and 43.83° from the positive X axis. The model depicts a tapered granite column with twenty flutes, joints between drums, a bronze urn, a railing and eagle reliefs. The roughly 30.5 m wide approach has 100 modeled treads. The division into flights of 33, 33 and 34 steps, the rail details and the exact relief of the crypt entrance are estimates.

BIN 3388339 identifies the crypt and 3388341 the visitor center. The internal value `-3388341` identifies added monument collision geometry only. Six courts near X 636.98, Z 48.39 have individually marked playing surfaces. Seven conflicting tree positions were filtered from the shaft and court enclosure in this data revision. The park destination at X 610, Z −68 remains on the approach.

References include [NYC Parks](https://nycgovparks.org/parks/fort-greene-park/monuments/1222), the [New York Landmarks Conservancy](https://nylandmarks.org/explore-ny/the-prison-ship-martyrs-monument/), the [southwest elevation](https://commons.wikimedia.org/wiki/File:Prison_Ship_Martyrs%27_Monument_from_southwest.jpg) and [urn](https://commons.wikimedia.org/wiki/File:Prison_Ship_Martyrs%27_Monument_top_from_southwest.jpg) photographed February 14, 2013, a [bronze eagle](https://commons.wikimedia.org/wiki/File:Eagle_by_Prison_Ship_Martyrs%27_Monument.jpg) and the [park house photographed October 11, 2009](https://commons.wikimedia.org/wiki/File:Fort_Greene_Parkhouse_jeh.JPG).

### Brooklyn Academy of Music · BIN 3059185

The Peter Jay Sharp Building at 30 Lafayette Avenue has a lower foyer at 32.29 m and upper volumes at 35.35, 37.33 and 40.61 m. Five arched bays, radial glazing, polychrome cornices, entrance steps and the curved steel and glass canopy define the Lafayette frontage. Ornamental panels and lettering are approximate.

References include the [restoration project](https://architizer.com/projects/brooklyn-academy-of-music-peter-jay-sharp-building-restoration/), a [west view from September 27, 2013](https://commons.wikimedia.org/wiki/File:2013_BAM_Peter_Jay_Sharp_Building_from_west.jpg) and an [east view from July 7, 2019](https://commons.wikimedia.org/wiki/File:Brooklyn_Academy_of_Music_%28BAM%29_%2848228024996%29.jpg).

### Brooklyn Paramount · BIN 3338887

The 385 Flatbush Avenue Extension address point shares a building with Long Island University. The corner and its street walls follow the three roof levels at 40.38, 51.38 and 57.75 m. The office ribs, LIU name, ticket kiosk, blue and brass marquee, bulbs and crest reflect the restored venue. The marquee uses the venue name. Its layout, lighting and booth details are illustrative.

References include the [Arcadis restoration account published April 23, 2024](https://www.arcadis.com/en-us/news/north-america/united-states/2024/4/arcadis-redesigns-historic-brooklyn-paramount-theater) and a [street view from April 23, 2026](https://commons.wikimedia.org/wiki/File:Brooklyn_Paramount_%2855268324816%29.jpg).

### One Hanson Place · BIN 3059183

The former Williamsburgh Savings Bank rises in setbacks at 41.48, 83.72, 94.66, 101.56, 131.51 and 155.57 m. The clock stage is offset from the banking hall. Its four dials, paired belfry arches, drum and gilded dome rise to about 171 m, with the aerial reaching 174 m. This follows the median-filtered peak at 171.24 m and raw returns up to 174.49 m. The Hanson Place entrance and Ashland Place arches receive the most detail.

References include the [LPC designation](https://s-media.nyc.gov/agencies/lpc/lp/0971.pdf), existing conditions in the [June 9, 2026 LPC application](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20260609/1-Hanson-Place.pdf), a [clock view from February 14, 2013](https://commons.wikimedia.org/wiki/File:Williamsburgh_Savings_Bank_Tower_from_Hanson_Place.jpg) and the [exterior photographed April 23, 2026](https://commons.wikimedia.org/wiki/File:One_Hanson_Place_%2855268724945%29.jpg). Proposed work was excluded.

## Integration and checks

`adjustLandmarks` modifies the measured shells in place and appends upper volumes and collision shapes, preserving the row indexes used by street frontages. Keep the BIN exclusions in [main.ts](../src/main.ts) synchronized when refreshing the data. The model uses instancing for repeated pieces and batches custom stonework by site. Fine detail switches off at 345–510 m, scaled to 72% of that distance for touch screens. The principal silhouettes stay in view. `landmarkFloor` supplies smooth walking surfaces over visible treads. Small trim, benches and individual rails have no separate collision.

With the project caches built and the preview running on port 5178, the following commands reproduce the measurements and checks. Set `APP` to use another preview URL. The optional ortho mode writes a rectified JPEG to standard output.

```sh
.venv/bin/python scripts/landmarks.py
.venv/bin/python scripts/landmarks.py hall --ortho > /tmp/brooklyn-hall.jpg
npx tsc --noEmit
.venv/bin/python scripts/landmarks.py --verify
```

The December 13 checks drove the navigation controller forward and back on 14 routes at 1.72 m eye height in desktop Chrome at 1280 × 800 and simulated touch WebKit at 390 × 844 and 844 × 390. Every sampled position was valid. Horizontal travel and return errors were below 1 cm. The shaft and crypt blocked movement and the requested park landing stayed at its exact coordinates. Use either side of the crypt on the middle flight. The underlying terrain partly covers the lower treads at One Hanson Place and the visitor center, so the measured climb at each threshold is shallow. These checks measure camera behavior in simulated environments. Physical iPhone Safari remains unverified.

| Walk | Distance (m) | Rise (m) | Largest vertical change per 9.5 cm sample (m) |
| --- | ---: | ---: | ---: |
| Fort Greene stair flights, four lines flanking the crypt | 91 | 14.684–14.821 | 0.176 |
| Borough Hall portico | 12 | 3.305 | 0.047 |
| BAM, all five entrances | 4.35 | 0.714–1.275 | 0.192 |
| Monument plinth | 9 | 1.152 | 0.074 |
| Approach to park destination | 17 | 0.610 | 0.009 |
| One Hanson Place | 4.35 | 0.064 | 0.034 |
| Fort Greene visitor center | 3.75 | 0.277 | 0.041 |

The camera arguments are local X, Z, eye height above ground in metres, compass heading and elevation angle in degrees. Views are saved in evidence.

```sh
node tests/render.mjs landmark-steps:569,-150,1.72,135,13 landmark-park:610,-68,1.72,46,24 landmark-parkaerial:680,-15,92,326,-49 landmark-visitor:681,-116,1.72,41,9
node tests/render.mjs landmark-bam:444,448,1.72,185,16 landmark-paramount:116,125,1.72,49,20 landmark-hall:-611,-256.05,1.72,184,18
node tests/render.mjs landmark-hanson:350,683,68,55,10 landmark-entrance:448,658,1.72,5,23
node tests/render.mjs wk phone landmark-park-phone:610,-68,1.72,46,24 landmark-paramount-phone:116,125,1.72,49,20 landmark-hall-phone:-611,-256.05,1.72,184,18
```
