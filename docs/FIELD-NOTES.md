# Architectural field notes

Discover → Field notes opens a checklist of 67 stops, grouped by the seven neighborhoods on the model's map. **Nearest new story** picks the closest uncollected marker by horizontal distance. The list works offline once the app is loaded. Only the source links need a network connection.

## On the street

- Pick an uncollected place to stand 14 m from its marker. Tap the prompt or press **N** to face the marker. Walk forward with the stick or **W**. You can also find a marker while exploring on foot.
- Within 5.5 m on the same level, the brass stamp disappears and the story joins the notebook. Tap the prompt or press **N** to read. Walking on leaves the camera free.
- **See the view** returns to the collected spot and aims at the subject. A neighborhood's list stays open when you go back from a story.
- Progress uses stable marker IDs in the local storage key `brooklyn.city.fieldnotes.v1`. It is separate from saved views. Unknown IDs are ignored. If storage is unavailable, discoveries stay in memory until the page closes or reloads.

## Model and sources

[The catalogue](../src/fieldNotes/catalogue.ts) gives each marker's position in local metres, viewing angles, approach bearing, original text and source. The district is the map's label at the **viewpoint**. For example, the Brooklyn Bridge deck stop belongs to DUMBO and the fireboat house stop to Brooklyn Heights. These are virtual walks. The directions apply only to the model.

The historical notes describe the real places. A historic survey can record details since altered or lost. Individual windows, shopfronts and ornament may be simplified or absent in the model, especially on procedural residential blocks. Where a place matches [the building guide](../src/names.ts), **What to look for** adds a separate cue about the model.

For geometry and placement, see the [data sources](SOURCES.md), [architecture](ARCHITECTURE.md), [Fleet](FLEET.md), [Ashland](ASHLAND.md), [rooflines](ROOFLINES.md), [terminal](TERMINAL.md), [Willoughby](WILLOUGHBY.md), [civic buildings](CIVIC.md), [Commons](COMMONS.md), [parks](PARKWALK.md), [landmarks](LANDMARKS.md), [DUMBO](DUMBO.md), [Fulton Ferry](FULTON.md), [Archway](ARCHWAY.md), [landing](LANDING.md), [brownstones](BROWNSTONES.md), [bridges](BRIDGES.md) and [Vinegar Hill](VINEGAR.md).

## Implementation and checks

- Add the [controller](../src/fieldNotes.ts) with `new FieldNotes(hud, () => hud.show('notes'))`, add its `group` to the scene, call `update()` after navigation and HUD updates, and call `render(area)` for the Notes panel. The one-argument constructor sends the HUD action `notes`. Read `count` and `total` for the Discover tab.
- The controller uses normal Places navigation and checks the destination against the walking collision map. [Brass sprites](../src/fieldNotes/markers.ts) share one lazy texture, obey depth testing and fade out by 51 m. Standing still reuses the last proximity scan. Flight, rides, paused panels, photo mode, hidden controls and transitions skip the scan and hide the markers.
- With the integrated app running, use `APP=http://127.0.0.1:5178 node tests/fieldNotes.mjs` for Chromium and append `wk` for simulated touch WebKit. Change the URL to match the server. Set `FIELD_NOTES_SHOTS` to an output directory for screenshots. [The test](../tests/fieldNotes.mjs) walks every approach in 20 cm steps using the navigation controller, checks slopes, collisions, districts and the boundary, then exercises discovery, reading, revisiting, reload and denied saves. Touch coverage uses simulated taps and a held pointer on the stick.

## Evidence by marker

PDF numbers count from the first page of the file. Each link also appears in its story.

### Downtown Brooklyn

| Marker | Site | Evidence |
| --- | --- | --- |
| `dime` | Dime Savings Bank | [NYC Landmarks · LP-1907, PDF 12](https://s-media.nyc.gov/agencies/lpc/lp/1907.pdf#page=12) |
| `fleet` | 7 DeKalb Avenue | [COOKFOX](https://cookfox.com/projects/city-point/) |
| `tower` | The Brooklyn Tower | [SHoP Architects](https://www.shoparc.com/projects/9-dekalb/) |
| `paramount` | Brooklyn Paramount | [Arcadis](https://www.arcadis.com/en-us/news/north-america/united-states/2024/4/arcadis-redesigns-historic-brooklyn-paramount-theater) |
| `point` | Brooklyn Point | [KPF](https://www.kpf.com/project/brooklyn-point) |
| `offerman` | Offerman Building | [NYC Landmarks · LP-2169, PDF 7](https://s-media.nyc.gov/agencies/lpc/lp/2169.pdf#page=7) |
| `namm` | A. I. Namm & Son | [NYC Landmarks · LP-2170, PDF 7](https://s-media.nyc.gov/agencies/lpc/lp/2170.pdf#page=7) |
| `wheeler` | The Wheeler | [Perkins Eastman](https://perkinseastman.com/projects/the-wheeler/) |
| `hoyt` | 11 Hoyt | [Studio Gang](https://studiogang.com/projects/11-hoyt/) |
| `hall` | Brooklyn Borough Hall | [NYC DCAS](https://www.nyc.gov/site/dcas/business/dcasmanagedbuildings/brooklyn-borough-hall.page) |
| `mail` | Brooklyn General Post Office | [US General Services Administration](https://www.gsa.gov/real-estate/explore-historic-buildings/find-a-historic-federal-building/conrad-b-duberstein-us-courthouse-brooklyn) |
| `memorial` | Brooklyn War Memorial | [Cadman Park Conservancy](https://www.cadmanpark.org/brooklyn-war-memorial) |
| `dibner` | NYU Dibner Building | [NYU Tandon](https://cse.engineering.nyu.edu/~tehila/csaw/where.shtml) |
| `grove` | Brooklyn Commons Park | [Streetlife](https://streetlife.com/en/projects/brooklyn-commons-metrotech) |

### Fort Greene

| Marker | Site | Evidence |
| --- | --- | --- |
| `steps` | DeKalb park entrance | [Fort Greene Park Conservancy](https://www.fortgreenepark.org/park-map) |
| `martyrs` | Prison Ship Martyrs’ Monument | [NY Landmarks Conservancy](https://nylandmarks.org/explore-ny/the-prison-ship-martyrs-monument/) |
| `tech` | Brooklyn Technical High School | [Brooklyn Tech](https://www.bths.edu/school_history.jsp) |
| `hospital` | The Brooklyn Hospital Center | [NK Architects](https://www.nkarchitects.com/brooklyn-hospital-center-ed-expansion-renovation) |
| `bam` | Brooklyn Academy of Music | [BAM Hamm Archives](https://www.bam.org/about/history/bam-hamm-archives/bam-buildings) |
| `hanson` | Williamsburgh Savings Bank | [NYC Landmarks · LP-0971, PDF 1](https://s-media.nyc.gov/agencies/lpc/lp/0971.pdf#page=1) |
| `rail` | Atlantic Terminal | [di Domenico + Partners](https://ddp-ny.com/projects/atlantic-terminal-atlantic-avenue-barclays-center-station/) |
| `liu` | LIU athletic fields | [Perkins Eastman](https://perkinseastman.com/projects/rxr-realty-liu-brooklyn/) |
| `class` | 89 DeKalb Avenue | [RXR](https://rxr.com/rxr-celebrates-the-grand-opening-of-eighty-nine-dekalb/) |
| `everly` | The Everly | [Construction photographs](https://newyorkyimby.com/2024/12/98-dekalb-avenues-facade-nears-completion-in-fort-greene-brooklyn.html) |

### DUMBO

| Marker | Site | Evidence |
| --- | --- | --- |
| `bridge` | Brooklyn Bridge | [NYC DOT](https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml) |
| `carousel` | Jane’s Carousel | [Jane’s Carousel](https://janescarousel.com/history/) |
| `empire` | Empire Stores | [Perkins Eastman](https://perkinseastman.com/projects/empire-stores/) |
| `clock` | Clocktower | [NYC Landmarks · LP-2279, PDF 80](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=80) |
| `washington` | Washington Street | [NYC DOT](https://www.nyc.gov/html/dot/html/infrastructure/manhattan-bridge.shtml) |
| `gair` | Robert Gair Building | [NYC Landmarks · LP-2279, PDF 128](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=128) |
| `olympia` | Olympia | [Hill West Architects](https://hillwest.com/project/olympia/) |
| `arch` | The Archway | [NYC DOT](https://www.nyc.gov/html/dot/html/pr2008/pr08_035.shtml) |
| `mill` | 155 Water Street | [NYC Landmarks · LP-2279, PDF 99](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf#page=99) |
| `blocks` | Main Street | [NYC DOT](https://www.nyc.gov/html/dot/html/pr2025/city-completes-historic-street-restoration-dumbo.shtml) |

### Brooklyn Heights

| Marker | Site | Evidence |
| --- | --- | --- |
| `boat` | Fulton Ferry Fireboat House | [Brooklyn Bridge Park](https://brooklynbridgepark.org/articles/meet-the-architects-who-restored-the-fulton-fireboat-house/) |
| `deck` | Brooklyn Heights Promenade | [Historic district survey](https://s-media.nyc.gov/agencies/lpc/arch_reports/251.pdf#page=21) |
| `hotel` | Hotel St. George | [St. George Tower](https://stgeorgetower.com/history/) |
| `clinton` | One Clinton | [Marvel Architects](https://marveldesigns.com/project/one-clinton/) |
| `pierrepont` | One Pierrepont Plaza | [Exterior photographs](https://commons.wikimedia.org/wiki/Category:One_Pierrepont_Plaza) |
| `willow` | 70 Willow Street | [Historic district survey](https://s-media.nyc.gov/agencies/lpc/arch_reports/251.pdf#page=21) |
| `middagh` | 55–59 Middagh Street | [Historic district survey](https://s-media.nyc.gov/agencies/lpc/arch_reports/251.pdf#page=21) |
| `montague` | Montague Street | [NYC Landmarks · LP-0099, PDF 2](https://s-media.nyc.gov/agencies/lpc/lp/0099.pdf#page=2) |
| `mews` | Willow Place | [NYC Landmarks · LP-0099, PDF 2](https://s-media.nyc.gov/agencies/lpc/lp/0099.pdf#page=2) |
| `hicks` | 38–40 Hicks Street | [Historic district survey](https://s-media.nyc.gov/agencies/lpc/arch_reports/251.pdf#page=21) |

### Cobble Hill

| Marker | Site | Evidence |
| --- | --- | --- |
| `oval` | Cobble Hill Park | [Cobble Hill Association](https://cobblehill.nyc/knowledge_base/cobble-hill-park/) |
| `stables` | Verandah Place | [NYC Landmarks · LP-0320, PDF 69](https://s-media.nyc.gov/agencies/lpc/lp/0320.pdf#page=69) |
| `strong` | 51 Strong Place | [NYC Landmarks · LP-0320, PDF 66](https://s-media.nyc.gov/agencies/lpc/lp/0320.pdf#page=66) |
| `queen` | 33–43 Strong Place | [NYC Landmarks · LP-0320, PDF 66](https://s-media.nyc.gov/agencies/lpc/lp/0320.pdf#page=66) |
| `homes` | Home Buildings | [NYC Landmarks · LP-0320, PDF 56](https://s-media.nyc.gov/agencies/lpc/lp/0320.pdf#page=56) |
| `limestone` | Clinton & Amity | [NYC Landmarks · LP-0320, PDF 29](https://s-media.nyc.gov/agencies/lpc/lp/0320.pdf#page=29) |
| `corner` | 300 Clinton Street | [NYC Landmarks · LP-0320, PDF 24](https://s-media.nyc.gov/agencies/lpc/lp/0320.pdf#page=24) |
| `grain` | 345 Clinton Street | [NYC Landmarks · LP-0320, PDF 35](https://s-media.nyc.gov/agencies/lpc/lp/0320.pdf#page=35) |

### Boerum Hill

| Marker | Site | Evidence |
| --- | --- | --- |
| `church` | Primera Iglesia Bautista | [Brownstoner](https://www.brownstoner.com/architecture/building-of-the-day-301-305-pacific-street/) |
| `temple` | 144 Hoyt Street | [NYC Landmarks · LP-2599, PDF 208](https://s-media.nyc.gov/agencies/lpc/lp/2599.pdf#page=208) |
| `shop` | 394 Atlantic Avenue | [NYC Landmarks · LP-2599, PDF 68](https://s-media.nyc.gov/agencies/lpc/lp/2599.pdf#page=68) |
| `pacific` | 365 Pacific Street | [NYC Landmarks · LP-2599, PDF 222](https://s-media.nyc.gov/agencies/lpc/lp/2599.pdf#page=222) |
| `wyckoff` | 209 Wyckoff Street | [NYC Landmarks · LP-2599, PDF 236](https://s-media.nyc.gov/agencies/lpc/lp/2599.pdf#page=236) |
| `frieze` | 198 Wyckoff Street | [NYC Landmarks · LP-2599, PDF 258](https://s-media.nyc.gov/agencies/lpc/lp/2599.pdf#page=258) |
| `mansard` | 103–109A Bergen Street | [NYC Landmarks · LP-2599, PDF 89](https://s-media.nyc.gov/agencies/lpc/lp/2599.pdf#page=89) |
| `flats` | 120–122 Bergen Street | [NYC Landmarks · LP-2599, PDF 111](https://s-media.nyc.gov/agencies/lpc/lp/2599.pdf#page=111) |
| `alloy` | 505 State Street | [Alloy](https://www.thealloyblock.com/first-tower) |

### Vinegar Hill

| Marker | Site | Evidence |
| --- | --- | --- |
| `wood` | 51 Hudson Avenue | [NYC Landmarks · LP-1952, PDF 65](https://s-media.nyc.gov/agencies/lpc/lp/1952.pdf#page=65) |
| `twins` | 57–59 Hudson Avenue | [NYC Landmarks · LP-1952, PDF 68](https://s-media.nyc.gov/agencies/lpc/lp/1952.pdf#page=68) |
| `grocery` | 70 Hudson Avenue | [NYC Landmarks · LP-1952, PDF 79](https://s-media.nyc.gov/agencies/lpc/lp/1952.pdf#page=79) |
| `pipes` | 312 Water Street | [NYC Landmarks · LP-1952, PDF 82](https://s-media.nyc.gov/agencies/lpc/lp/1952.pdf#page=82) |
| `gold` | 69 Gold Street | [NYC Landmarks · LP-1952, PDF 52](https://s-media.nyc.gov/agencies/lpc/lp/1952.pdf#page=52) |
| `steps-row` | 237 Front Street | [NYC Landmarks · LP-1952, PDF 36](https://s-media.nyc.gov/agencies/lpc/lp/1952.pdf#page=36) |
