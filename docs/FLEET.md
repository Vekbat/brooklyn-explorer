# Fleet Street entrance

Open [7 DeKalb at street level](http://127.0.0.1:4178/#7-dekalb) to stand on the Fleet Street sidewalk. The revolving door and frosted address panel belong to the City Point podium. Compare [the tower above the entrance](http://127.0.0.1:4178/#7-dekalb-from-above) with [9 DeKalb](http://127.0.0.1:4178/#the-brooklyn-tower) over Dime Savings Bank. **City Point** on the control bar takes you back to the Albee Square approach.

![The public Fleet Street approach](../evidence/final-02-7DeKalb.jpg)

## Where the details came from

- The [city address point](https://data.cityofnewyork.us/d/uf93-f8nk), [Fleet Street alias](https://documents.dps.ny.gov/public/Common/ViewDoc.aspx?DocRefId=%7B4058D98B-0000-C41D-A6D1-1EF05BE15F40%7D#page=1) and [public facade photographs](https://www.7dekalbavanath.com/) establish the street side. [COOKFOX](https://cookfox.com/projects/city-point/) and [September 2016 photographs](https://fieldcondition.com/blog/2016/9/20/7-dekalb) help distinguish the towers over the shared base. See [City Point sources and limitations](SOURCES.md).
- The modeled glass, address lettering, stainless framing, planter seams, clipped shrubs, concrete slabs, louvres and canopy fasteners are individually drawn from observation. The source photographs are not bundled or mapped onto the building. The appearance of the glass combines reflections from the rendered street, translucent door leaves and an estimate of the light behind the glass. No private interior is modeled.
- The photograph shows two rectangular tree cuts. I found no matching full live tree records in the city forestry extract along this part of the frontage. The two small winter trees and their positions are an interpretation. The photo's capture date is unknown. Its sun, landscaping and surrounding construction differ from the winter scene. Street furniture, entrance dimensions and the extent of the metal service wall also remain approximate.
- The projected area uses [street geometry](../scripts/routes.py), [entrance detail and collision bounds](../src/fleet.ts), [glazing](../src/fleetglass.ts) and [terrain shading](../src/ground.ts). The two camera points were checked against the selected sidewalk polygon and nearby structures. Their respective distances from the mapped exterior are about 3.9 m and 4.4 m. The door coordinates have not been surveyed.

## Visual and movement checks

| View | Earlier pass | Current |
| --- | --- | --- |
| Desktop | Broad glass panels and small paving units | [Reflected windows, canopy, planting and sidewalk](../evidence/final-02-7DeKalb.jpg) |
| Narrow portrait | Door cropped at right | Both sign and doorway in frame in simulated touch WebKit |

The [entrance test](../tests/fleet.mjs) checks the projected edges of the address and revolving door across 13 screen shapes. The selected view adapts to a narrow window or rotation until you move, change mode, zoom or turn. Manually composed and saved views retain their camera. [Chrome](../tests/fleet.mjs) and [touch WebKit](../tests/fleet.mjs) also sample 1,203 points along the building, trace a 19.4 m walk in both directions and check climbing and descending beneath and beside the canopy.

A fast ascent previously stepped through the canopy in a single frame. Flight now samples movement in increments no larger than 30 cm. The twelve vertical tests per browser cover normal ascent, accelerated flight, slow frames and sprinting, in both directions. The overhead slab blocks a vertical rise directly underneath it. Step out toward the street before rising above the roof.

