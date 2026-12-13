# 275 Atlantic Avenue • exterior under construction

This block between Atlantic Avenue, Boerum Place, State Street and Smith Street was missing a current structure in the local footprint extract. The December model adds an exterior construction shell, the stepped glass and pale folded fins, portions of exposed framing, orange weather covering, two tower cranes and a covered sidewalk. It should appear substantially enclosed with construction still visible.

## Evidence through December 13, 2026

All sources below were checked on December 13, New York time. The model uses the city data under [NYC’s terms](https://www.nyc.gov/home/terms-of-use.page). News photography was used for visual comparison only. No reference photographs, website images or design renderings are included in the app.

| Source | Recorded date | What it supports |
| --- | --- | --- |
| [New York City Department of Finance tax lots](https://data.cityofnewyork.us/resource/i38t-6if2.geojson?bbl=3001750001) and [dataset](https://data.cityofnewyork.us/City-Government/TAX_LOT_POLYGON/i38t-6if2) | Dataset updated Dec 1, individual survey date unknown | The four block corners are projected from longitude and latitude. Lot 3001750001 measures 5,807.25 m². These are high-confidence parcel controls. The exact foundation line is estimated. |
| [DOB NOW job application filings](https://data.cityofnewyork.us/Housing-Development/DOB-NOW-Build-Job-Application-Filings/w9ak-ipjd) | B00939362-I1 filed Oct 6, 2023, first permit May 6, 2025, dataset updated Dec 12, 2026 | BIN 3000605 and 339 ft proposed height. This establishes the design height. Construction status comes from the field reports and the city bulletins below. |
| [New York YIMBY](https://newyorkyimby.com/2026/11/brooklyn-jails-facade-progresses-at-275-atlantic-avenue-in-boerum-hill-brooklyn.html) and [Field Condition](https://www.fieldcondition.com/blog/2026/11/17/construction-update-275-atlantic-avenue) | Published Nov 16 and 17. The latter’s photo filenames suggest Nov 4, exact capture dates unconfirmed | Multi-storey glass bands, twisted pale uprights, bronze and dark recessed bays, an unfinished base, upper wrapping, two white cranes and a sidewalk shed. High confidence in overall appearance in November, medium confidence in remaining December works. |
| [NYC DDC bulletin for Dec 7](https://www.nyc.gov/assets/borojails/downloads/pdf/brooklyn/weekly-construction-bulletin/2026/BBJ-BK-FAC-WeeklyLookAheadBulletin-12072026.pdf) and [bulletin for Dec 14](https://www.nyc.gov/assets/borojails/downloads/pdf/brooklyn/weekly-construction-bulletin/2026/DDCBBJ-WeeklyLookAheadBulletin-12142026.pdf) | Issued Dec 4 and 11 | Both schedule glass curtain-wall installation. These are anticipated work schedules. Completed panel counts and the precise December 13 crane configuration remain unknown. |

The press accounts describe 15 stories, MapPLUTO 26v3 has 17, and DOB filing B00939362-I1 lists 22. The shared height and the photographed vertical groupings guide the exterior. The eight collision sections are a site perimeter and seven changes in the outer envelope. They do not count floors. At the estimated 11.51 m NAVD88 grade reference the 103.33 m shell reaches 114.84 m NAVD88. The terrain slopes by about 2.6 m across the lot. Setbacks, panel pitch, exposed areas, wrapping, temporary supports, crane placement and roof equipment are artistic estimates. There is no interior model.

## Implementation and checks

[Edit the exterior](../src/atlantic.ts) in the parcel-relative profile. The node inserts one site base and seven upper sections without moving an existing record. It yields to a future source footprint with BIN 3000605. Review that footprint and the two suppressed tree locations when refreshing city data. The two conflicting tree points beside the State Street shed are excluded because their positions fall within 1.2 m of the parcel. Small decorative projections, shed supports and crane arms are outside the collision envelope. As distance increases the small hardware disappears first, followed by the detailed skyline beyond 2,300 m on desktop or 1,270 m on touch. The simpler mass remains visible.

After installing the project dependencies from the root, run the checks from the project directory.

```sh
.venv/bin/python scripts/atlantic.py
# Optional check against the current municipal parcel. Only the local cache is written.
.venv/bin/python scripts/atlantic.py --refresh
# With npm run dev already running, or set APP to a current production preview.
.venv/bin/python scripts/atlantic.py --live
```

The offline audit and live browser audit agree. The eight valid sections fall inside the parcel, have contiguous height intervals and clear neighboring buildings. At least 95.7% of every upper section sits above the tier below. The closest guided walking route passes 81.78 m from the site. The two distance groups together use ten detail meshes, 46,912 triangles on desktop and 40,640 on touch, in addition to the simple shell. These are geometry measurements. Frame rate on a physical phone remains unverified.

- Boerum Place corner, Atlantic frontage, under the shed and Smith Street.
- Aerial showing the two cranes and wider context.
- WebKit portrait, landscape and flight at emulated phone dimensions. No physical device was used for these images.
