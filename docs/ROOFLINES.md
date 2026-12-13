# Ground and roof corrections

The city footprint table gives a single roof height for many sites. That value can turn a podium into a full-height tower or make most of a hospital disappear. A separate issue affects terrain. An elevation survey records the bottom of a building excavation when a site is under construction. Without a correction the viewer can descend into that old pit while walking along the present sidewalk.

## Roofs

[The roof tool](../scripts/rooflines.py) uses the 2017 NOAA first-return surface in [Sources](SOURCES.md) and the 2024 OTI aerial for large roof plates. It clips additional volumes to the city footprint and verifies supporting area and overlaps. [The component file](../data/rooflines.json) replaces the corresponding blocks at load time in [rooflines.ts](../src/rooflines.ts). Heights are absolute metres in NAVD88. Heights of railings, antennas and small mechanical details are separate.

| Building | BIN | Parts | Original top | Highest modeled roof | Mean absolute difference before and after |
| --- | --- | ---: | ---: | ---: | ---: |
| Brooklyn Technical High School | 3058752 | 8 | 83.40 | 76.80 | 32.26 → 2.74 m |
| The Brooklyn Hospital Center | 3058410 | 14 | 19.29 | 65.66 | 15.90 → 3.79 m |
| 503 Fulton Street | 3413889 | 5 | 30.88 | 55.65 | 13.18 → 2.46 m |
| 351 Jay Street | 3319418 | 6 | 126.68 | 125.78 | 50.28 → 3.01 m |
| 29 Flatbush Avenue | 3412935 | 7 | 148.12 | 149.10 | 70.80 → 4.19 m |

[The counts and residuals](rooflines.json) come from 27,761 interior samples on a one-metre grid. The weighted mean absolute difference fell from 30.31 m to 3.18 m across those five sites. This measures the fit to the same survey that informed the profiles. It does **not** measure error against independent 2026 observations or across Brooklyn. Equipment, trees and highly localized peaks such as the school's mast remain in the returns.

### Brooklyn Technical High School

The city address point lies along Fort Greene Place, south of the center of the long façade. The detailed west portal follows the [Fort Greene Place entrance photograph](https://commons.wikimedia.org/wiki/File:BrooklynTechEntrance.jpg) and a [2016 view of the bronze arches](https://bklyner.com/newsweeks-top-public-high-schools-2016-brooklyn-technical-hs-makes-the-list-fortgreene/). The [school directory](https://www.bths.edu/places.jsp) and [published open house guidance](https://myemail.constantcontact.com/Accepted-Student-Open-House---Brooklyn-Tech.html?aid=4kO1Dp4MEDE&soid=1115465292566) help distinguish west and east openings. The model preserves the court, skylight, tower, communications mast and lower wings. The arch sections, surrounds, medallions, glass, railings and lettering are original approximations.

### The Brooklyn Hospital Center

The lot register lists 117 DeKalb Avenue while the main public address is 121 DeKalb. The [2019 entrance view](https://bklyner.com/the-brooklyn-hospital-center-kicks-off-175th-anniversary-celebration/), [hospital account of completion](https://www.tbh.org/news/double-ribbon-opening-brooklyn-hospital-center-emergency-room-and-cancer-center-completions) and [NK Architects project photographs](https://www.nkarchitects.com/brooklyn-hospital-center-ed-expansion-renovation) show the interface between the older wings, the newer glazed pavilion and the drive. Parts of the frontage postdate the height survey. The drive, island and canopy are interpreted from the later evidence. Panel spacing, signs and precise paving limits are uncertain. This is a public exterior model.

## Terrain

The [grade controls](../data/grade-control.json) identify 36 sites for repair. [The algorithm](../scripts/grade.py) fits a robust plane to the surrounding 5.2–9.1 m band of plausible elevations, caps the tilt at 6.2% and constrains its center within 0.60 m of the recorded base elevation. A smooth blend raises local depressions while retaining higher measured ground. The largest fill is in the former Brooklyn Point excavation. One separate edit lowers the old surface by at most 4.16 m across 139 grid samples beside the hospital's newer entrance. [The grade report](grade.json) records all the changes.

[The frontage check](../scripts/grade_check.py) samples five positions on each of 5,278 street-facing segments with close sidewalk approaches. For each segment it measures the median change in height going five metres outward from the wall. [Before and after](grade-check.json), the number rising over one metre dropped from 28 to 1. The number falling over one metre dropped from 2 to 1. Two steeper segments remain by 18 Sixth Avenue and Pacific Street at the southeast edge. There is insufficient evidence to flatten these. Other sidewalks, stairs, driveways and embankments can still be imperfect. Neither the elevation surface nor the guided routes should be used for access or wayfinding decisions.

Photographs cited above served as visual references only. All checks and source reviews were performed on December 13, 2026.
