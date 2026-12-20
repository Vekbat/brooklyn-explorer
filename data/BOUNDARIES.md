# Brooklyn coverage notes

These are approximate neighborhood boundaries. The map is one reproducible interpretation. It does not establish legal boundaries.

[NYC Neighborhood Boundaries, pinned revision](https://github.com/chriswhong/nyc-neighborhood-boundaries/tree/a14c924b16ce659d034ab15a8f45229b05a1f1f5) © NYC Neighborhood Boundaries contributors, derived from the Zillow Neighborhood Boundary Shapefile for New York State ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)). Both supplied GeoJSON files are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Retain this credit, link the license, identify changes and share adapted boundary data under the same license.

I selected nine features from dist/nyc-neighborhood-boundaries.geojson, reduced the properties to name and role, and retained their WGS84 longitude and latitude coordinates. In EPSG:32618 the top-level neighborhoods with a shared boundary segment with Downtown Brooklyn are Fort Greene, Brooklyn Heights, Boerum Hill and DUMBO. Each shares more than 300 m of exact edges. Tiny coordinate mismatches along other stretches do not change membership. The union of these four plus Downtown Brooklyn covers approximately 5.08 km².

Cobble Hill and Vinegar Hill are additional coverage to accommodate differing maps, bringing the union to about 5.62 km². Bridge Plaza and Fulton Ferry are overlapping sub-neighborhoods for navigation. Avoid double-counting buildings. The context polygon is the union of the seven main areas buffered by 300 m in EPSG:32618 and transformed back to WGS84. It includes the main areas. Subtract their union to isolate the outer strip.

Use the neighborhood polygons for coverage and navigation. Use independent street, shoreline, parcel and building datasets for physical geometry.

## Wallabout to Williamsburg

The boundaries in [williamsburg.json](williamsburg.json) and [northWalks.json](northWalks.json) and the additional distance field in `public/world/wburg-coredist.bin` adapt the same pinned neighborhood data under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). © NYC Neighborhood Boundaries contributors, derived from Zillow. The three new district labels describe partial areas. The edited envelope follows Flushing Avenue, the Navy Yard fence, the BQE, Kent and Bedford avenues, Broadway and Driggs Avenue as far as North 7th Street, including the Marcy station approach. The [route compiler](../scripts/williamsburg.py) subtracts the Yard and dissolves the shared edge with Fort Greene. Its output is in metres east and south of the project origin. The original neighborhood and context GeoJSON remain unchanged.

## Navy Yard and Clinton Hill

The [east extension](../docs/EAST.md) reprojects and clips Clinton Hill and joins the South Williamsburg street boundary, the Navy Street seam and NYC's Yard coastline to the earlier survey. [eastWalks.json](eastWalks.json), [yardAccess.json](yardAccess.json) and the resulting distance field retain the neighborhood attribution above. © NYC Neighborhood Boundaries contributors, derived from Zillow, adapted under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Williamsburg and South Williamsburg

[fullWalks.json](fullWalks.json) and the distance field in `public/world/full-coredist.bin` adapt the pinned NYC Neighborhood Boundaries data above, © NYC Neighborhood Boundaries contributors, derived from Zillow, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [The boundary compiler](../scripts/full_boundary.py) clips the two named neighborhoods to the union of Brooklyn's NYC 2020 Neighborhood Tabulation Areas. It adds only the remainder to the previous envelope, dissolves shared edges and retains the connected mainland. It excludes a detached 152 m² fragment. The game uses local metres east and south of the origin.
