# South Williamsburg expressway

From Bedford Avenue to Borinquen Place the BQE has a separate road surface below the walking surface. Walkers can cross on Lee Avenue, Division Avenue, South 9th Street, Broadway, South 5th, South 4th, South 3rd and Borinquen Place. The trench is closed to pedestrians. Moving traffic follows the existing traffic, pause and reduced-motion settings.

## Geometry

The [NYC transportation structure polygons](https://data.cityofnewyork.us/d/r9cu-9r7b) define skew bridge edges. Structure 19230000020.0 supplies the existing Bedford deck. Structures 21 through 29 and 38 in that series define the rest of the crossings. The shared Broadway and South 9th platform and the split structures at South 3rd and Borinquen are treated as continuous walking surfaces. The surface between individual spans in each group is an approximation.

The bare-earth elevation model follows the pavement under bridges. The terrain compiler interpolates the deck grades from surrounding streets and blends them back into both sidewalks. The road beneath follows a separate profile sampled between crossings. Wall setbacks, lane markings, crossfalls, railings and vehicle speeds are illustrative. The two carriageways flare towards the bridge approach. Vehicles stay in their through lanes, three in each direction. The scene does not simulate individual ramp merges or live traffic.

## Rebuilding and checking

Run `python scripts/full_terrain.py` after the survey, source and earlier elevation stages. It writes `public/world/full-terrain.bin` and `data/bqeCut.json` together. Rebuild the city pack when terrain changes. The two outputs share the existing Bedford reference frame. The same six projected openings drive the ground shader, walls and walking exclusion.

Run `node tests/bqe.mjs` and `node tests/bqe.mjs phone` for the two draw distances. The checks use the shipped height grid and test crossing elevations, both Borinquen branches, pedestrian exclusion, guardrail collisions, lane clearance and motion with stand-in meshes. Use the application for visual checks with the actual car models.
