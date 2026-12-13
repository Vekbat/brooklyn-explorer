# Bridge Street, Willoughby Street and One Clinton

From City Point, fly northwest toward the two glass towers flanking Bridge Street. The narrow tower on the west has a cross-shaped plan and stepped shoulders. The long east tower has a shorter wing facing south. Continue along Willoughby toward the dark aluminum tower with the pale projecting corner. The limestone wedge farther west overlooks Cadman Plaza.

## What changed

The local [profile definitions](../src/willoughby.ts) keep the five original building IDs, street-level polygons, addresses and array indices. The baseline has nine components for these buildings, including a partially segmented AVA tower. After the profile pass there are 32 components. The additional 23 represent changes in form within the five buildings. The same components feed the building renderer, shadows, collision queries and flight clearances. Each site has three distance ranges for architectural details. The base geometry remains in the tiled scene at all exploration distances.

The position controls use the project’s east, up and south axes in metres. Elevations below are absolute metres in NAVD88. The distance between a street and a roof therefore differs from the roof elevation.

| Building and identifier | Modeled form | Evidence and remaining uncertainty |
| --- | --- | --- |
| 388 Bridge Street · 3397720 | Low recreation deck at 30.42 m. Cross-shaped shaft stepping at 158.17, 172.19 and 183.10 m, with a compact housing and two modeled turbines. | [SLCE](https://www.slcearch.com/project/388-bridge-street/) describes the metal and glass window walls and fifth-floor terrace. [CityRealty](https://www.cityrealty.com/nyc/downtown-brooklyn/388-bridge-street/review/54200) describes the turbine pair. The entrance uses the address point and [builder’s photography](https://www.cauldwellwingate.com/388bridgestreet). LiDAR supports the principal levels. The blades, glazing bands and mechanical screen are approximations. The 2026 state of the turbines is unknown. |
| AVA DoBro and Avalon Willoughby Square · 3424451 | Retained the survey-derived podium and southern wing. The long upper floor plate narrows again at 177.72 m. Main roof around 194.65 m, two water tanks and a screen reaching about 205 m. | [SLCE](https://www.slcearch.com/project/avalon-willoughby-square/) and [CityRealty](https://www.cityrealty.com/nyc/downtown-brooklyn/ava-dobro-100-willoughby-street/review/64392) identify the shared building and two entrances. The northern patchwork panels and trim are procedural. The 2024 roof image and 2017 survey support the massing. |
| 55 Willoughby Street · 3430308 | Low podium, recessed tower, 5.49 m east projection, faceted dark mullions, light end wall and crown. Main occupied volume to 148.14 m, screen to 155.90 m. | [DeSimone](https://www.desimone.com/projects/55-willoughby-street) describes a 469 ft overall height, 18 ft projection and 31 floors above the cantilever. [Architecture Outfit](https://www.architectureoutfit.com/project/55-willoughby/) describes the staggered fins, [Colberg](https://www.colbergarchitecture.com/55-willoughby-street) the entry. The 2024 aerial shows construction. The rear fill, exact setback depths, transfer level and rooftop housing are inferred. |
| 111 Willoughby Street · 3427523 | Charcoal podium, dark curtain wall with offset white bars, mostly blank east panel wall, narrow raised roof enclosure. Main roof 141.44 m and screen 146.86 m. | [December 2024 construction photography](https://newyorkyimby.com/2024/12/111-willoughby-streets-exterior-nears-completion-in-downtown-brooklyn.html) shows the charcoal cladding and simpler crown. [Developer](https://www.triangleequities.com/real-estate-development-portfolio/maxwell-downtown-brooklyn) and [supplier](https://coldspringusa.com/case_study/111-willoughby-street/) identify the project and its overall 437 ft height. The aerial predates completion. Horizontal pattern, western panels and rooftop enclosure are estimated. |
| One Clinton · 3421378 | Low library podium to 42.29 m. Narrow limestone and bronze wedge with the broad upper return, paired tanks and screen. Main roof 150.46 m. | [Marvel’s exterior photography and sketches](https://marveldesigns.com/project/one-clinton/) and [Hudson](https://www.hudsoninc.com/projects/one-clinton/) establish the four-story street frontage, materials and distinctive shape. The aerial shows the roof silhouette. The southern overhang, fourth-floor landscaping, glazing and library entry are approximate. |

## Evidence dates and interpretation

The project retrieved the following local data on December 13, 2026. The agency publication dates do not establish the last date of inspection. The linked architecture and construction pages were consulted for visual reference on that date. Third-party photos and illustrations remain with their respective owners and are excluded from the distributed model.

- [NYC building footprints](https://data.cityofnewyork.us/d/5zhs-2jue), December 6 dataset update, [MapPLUTO](https://data.cityofnewyork.us/d/64uk-42ks), version 26v3, November 23 update, and [address points](https://data.cityofnewyork.us/d/uf93-f8nk), July 7 update. All five sites are within the local NYC Open Data extract. Footprint roof heights are interpreted as feet above ground. Details can conflict with surveyed elevations, especially where rooftop structures exceed the main roof.
- [NYC DOB certificates of occupancy](https://data.cityofnewyork.us/d/pkdm-hqz6) connect PLUTO’s 384 Bridge Street to 388 Bridge Street, and 47 Willoughby Street to 55 Willoughby Street. The latest local CO entries were November 4 for 388 Bridge, November 2 for One Clinton, September 18 for 111 Willoughby and December 1 for 55 Willoughby, all in 2026. These indicate occupancy approvals. They leave the current condition of the exterior and the precise completion dates uncertain. The 100 Willoughby and 214 Duffield address points share BIN 3424451.
- [2017 NYC LiDAR](https://www.fisheries.noaa.gov/inport/item/64728) from NOAA informs 388 Bridge and AVA. The recovered local surface has 0.5 m cells. Newer buildings use city footprints, aerial evidence and dated project information. The three newer towers are independent of the earlier survey surface.
- The four reference overlays in this directory’s links use [NYC OTI aerial imagery](https://finder.nyc.gov/nyc-lib/tiles/index.html), March 14–24, 2024, © City of New York, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reprojected in local metres, with yellow 5 m grid lines and cyan plan outlines. Numbers label easting and southward offset. These are diagnostic views only.
- All five façades use generated or modeled components. Some cornices, windows, terraces, equipment and entrances simplify or differ from their real counterparts. The scene has no modeled interiors at these locations. The collision shapes follow the principal tier outlines. Railings, turbines, canopy projections and similar dressing can pass through the camera.

## Checks

Run from the project root. The first two geometry checks work with the distributed assets. The additional Python verification uses the original acquisition cache.

```sh
npx tsc --noEmit
.venv/bin/python scripts/willoughby.py
node tests/willoughby-audit.mjs
.venv/bin/python scripts/willoughby.py --verify
```

The [profile audit](../scripts/willoughby.py) passes. It checks valid winding, vertical support, disjoint tier interiors, preservation of the original bases and indices, and application of the adjustment twice. There were no added upper-level overlaps with neighboring buildings. Four small overlaps already in the source ground outlines (0.11–1.98 m²) remain. Survey checks at seven representative locations measured elevations of 30.26, 157.78, 172.74, 182.96 and 191.04 m at 388 Bridge, and 101.85 and 193.83 m at Avalon. These are checks against the **same** LiDAR data used in modeling.

The offline geometry audit checks 21 camera positions against the primary building walls. All were clear. It also validates finite instance transforms and culling at 1,216 positions per layout. The five sites together contribute 52,506 detail triangles before culling. The highest retained count in those sweeps was 46,032 for desktop and 44,716 for the narrow touch profile. These are geometry estimates, with no browser or frame-rate measurement.

The 21 poses were inspected in desktop Chrome against the local development server. Example recaptures follow. No separate physical phone result is claimed for this module.

```sh
node tests/render.mjs willoughby-cluster:-50,99,206,315,-31 willoughby-1north:-650,-647,83,207,-3 willoughby-eye388:-198,-69,1.72,282,12
node tests/render.mjs willoughby-111full:-83,-95,68,311,12 willoughby-55cant:-268,-86,88,322,-2
```
