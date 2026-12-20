import type {Block} from './data'

// Public landmark labels for the modeled volumes, keyed by building ID. A lot
// address can describe several structures. It is never used as a door number.
const names:Record<number,string>={
 3000274:'NYU Dibner Building',3000265:'NYU Rogers Hall & Jacobs',3348771:'115 Myrtle Avenue',3255603:'100 Myrtle Avenue',
 3396776:'City Point',3396962:'Brooklyn Point',3000369:'Junior’s',3000242:'Brooklyn General Post Office',
 3001937:'One Pierrepont Plaza',3335928:'Hotel St. George',3335882:'Brooklyn War Memorial',
 3430107:'The Brook',3329438:'11 Hoyt',3429996:'The Fleet',3430016:'The Fleet',
 3426190:'One Willoughby Square',3335899:'The Wheeler',3000605:'275 Atlantic Avenue',
 3058752:'Brooklyn Technical High School',3058410:'The Brooklyn Hospital Center',
 3000860:'Primera Iglesia Bautista',3319418:'1 MetroTech Center',3397720:'388 Bridge Street',
 3424451:'Avalon & AVA Willoughby Square',3430308:'55 Willoughby Street',3427523:'111 Willoughby Street',
 3421378:'One Clinton',3426503:'Olympia',[-3426503]:'Olympia',3346104:'Clocktower',
 3000019:'Empire Stores',3344163:'Robert Gair Building',3429327:'625 Fulton Street',3429595:'The Everly',
 3424477:'The Paxton',3429537:'505 State Street',3429042:'LIU athletic fields',3426373:'The Willoughby',
 3429317:'89 DeKalb Avenue',3000256:'Brooklyn Borough Hall',3059185:'Brooklyn Academy of Music',
 3059183:'Williamsburgh Savings Bank',3338887:'Brooklyn Paramount',3388341:'Fort Greene Park Visitor Center',
 [-3388341]:'Prison Ship Martyrs’ Monument',3398156:'Barclays Center',3798063:'Atlantic Terminal',
 3348849:'Atlantic Terminal Mall',3057470:'Atlantic Center',3795025:'Atlantic Center walkway',
 3430062:'One Third Avenue',3335900:'362–372 Livingston Street',3000026:'155 Water Street'
}

export function identify(b:Block,x:number,z:number,y:number){
 const [id,style]=b
 if(id===3335143)return ['Building 77','141 Flushing Avenue']
 if(id===3335796)return ['Domino Sugar Refinery','Domino Park']
 if(id===3426897)return ['Domino Square','Kent Avenue']
 if(id===3424711)return ['325 Kent Avenue','Williamsburg']
 if(id===3063558||id<=-72900&&id>-73000)return ['Williamsburgh Savings Bank · Broadway','175 Broadway']
 if(id<=-72800&&id>-72900)return ['Bedford Av Station','North 7th Street · L']
 if(id<=-42000&&id>-44000)return x>2010?['Marcy Av Station','Broadway · J M Z']:['Williamsburg Bridge','East River']
 if(id<=-76000&&id>-76400)return ['Brooklyn Navy Yard','Perimeter fence']
 if(id<=-78000&&id>-79000)return ['Freight lot','Kent Avenue']
 if(id<=-79000&&id>-79100)return ['Clymer loading area','Brooklyn Navy Yard']
 if(id<=-79500&&id>-79508)return ['Shipping containers','Brooklyn Navy Yard']
 if(id<=-79508&&id>-79516)return ['Building 77','Loading docks']
 if(id<=-80000&&id>=-80006)return ['Visitor loop','Navy Yard wayfinding']
 if(id===-80010||id===-80011)return ['Dry dock crane','Brooklyn Navy Yard']
 if(id<=-80100&&id>-80200)return ['Moored ferry','Navy Yard homeport']
 if(id<=-81000&&id>-82000)return ['Yard shuttle','Brooklyn Navy Yard']
 if(id<=-82000&&id>-83000)return ['Yard service area','Brooklyn Navy Yard']
 if(id<=-77000&&id>-77100)return ['Parked trailer','Kent Avenue']
 if(id<=-76400&&id>-77000)return ['Brooklyn–Queens Expressway','Wallabout']
 if(id<=-294000&&id>-295000)return ['Domino Park','East River']
 // Non-building IDs refer to the detailed collision solids at these sites.
 if(id<=-18000&&id>=-18002)return ['Junior’s','Flatbush & DeKalb']
 if(id<=-24500&&id>-24600)return b[3]>30?['Brooklyn Bridge','Brooklyn tower']:['Roebling Rink','Brooklyn Bridge Park']
 if(id<=-33930&&id>-34100)return b[3]>16?['The Archway','Manhattan Bridge']:['Brooklyn Flea','DUMBO']
 if(id===3397861){
  if(style===6||(style===5&&x>4&&x<19&&z>=50&&z<64&&y<19))return ['7 DeKalb Avenue',style===6?'City Point':'Fleet Street entrance']
  if(style===7&&z<19)return ['City Tower','City Point']
  return ['City Point','Downtown Brooklyn']
 }
 if(id===3000370){
  if(style===9&&z>62&&x<73)return ['Dime Savings Bank','Albee Square']
  return ['The Brooklyn Tower','9 DeKalb Avenue']
 }
 if(id===1087221)return ['Manhattan Bridge arch','Canal Street']
 if(id===3395552)return ['Fulton Ferry Fireboat House','1 Water Street']
 if(id===3335853)return ['Smokestack Building','Luke’s Lobster']
 if(id===-16202)return ['High Tide','Fulton Ferry Landing']
 if(id===3396776)return [names[id],'Fulton Street']
 if(id===3058410)return [names[id],'121 DeKalb Avenue']
 if(names[id])return [names[id]]
}

// Short field notes drawn from the district studies indexed in docs/SOURCES.md.
// Keep these keyed to the picked surface when several names share a building ID.
export const buildingNotes:Record<string,string>={
 '7 DeKalb Avenue':'The Fleet Street entrance sits in the podium shared with City Tower.',
 'City Tower':'This tower and 7 DeKalb rise from the same City Point podium.',
 'City Point':'Look for the two tower footprints above the broad retail podium.',
 'Brooklyn Point':'An angular white frame wraps the glass tower on Willoughby Street.',
 'The Brooklyn Tower':'The bronze tower and the former Dime Savings Bank share one site.',
 'Dime Savings Bank':'A clock crowns the portico. Rise above the columns to see the dome.',
 'Junior’s':'The orange storefront wraps the corner of Flatbush and DeKalb.',
 'NYU Dibner Building':'A red entrance truss breaks the pale grid facing Brooklyn Commons.',
 'NYU Rogers Hall & Jacobs':'Glass opens the masonry base onto the campus at 6 MetroTech.',
 '115 Myrtle Avenue':'Brick bands turn the corner above a pale base at the former 15 MetroTech.',
 '100 Myrtle Avenue':'Stone trim outlines the promenade piers at the former 2 MetroTech.',
 'Brooklyn General Post Office':'Look for the turret above two roof levels and the central courtyard.',
 'One Pierrepont Plaza':'The diagonal tower ends in a notched roof with patinated metal slopes.',
 'Hotel St. George':'Look across the stepped roofs of the hotel complex in Brooklyn Heights.',
 'Brooklyn War Memorial':'The memorial faces the paths through Cadman Plaza Park.',
 'The Brook':'This recent addition to the Fulton Street skyline stands at 567 Fulton.',
 '11 Hoyt':'Projecting window bays ripple across the façade.',
 'The Fleet':'Two mapped building footprints share this Downtown Brooklyn address.',
 'One Willoughby Square':'Look for the setbacks above Willoughby Square.',
 'The Wheeler':'A modern upper volume rises above cast-iron and Art Deco storefronts.',
 '275 Atlantic Avenue':'The model shows a construction stage along Atlantic Avenue.',
 'Brooklyn Technical High School':'Look above Fort Greene Place for the rooftop mast and stepped roofline.',
 'The Brooklyn Hospital Center':'Several roof levels step back from DeKalb Avenue.',
 'Primera Iglesia Bautista':'The church at 301 Pacific interrupts a block of narrow row houses.',
 '1 MetroTech Center':'The tower anchors the western end of the MetroTech campus.',
 '388 Bridge Street':'Two turbines crown the stepped, cross-shaped shaft.',
 'Avalon & AVA Willoughby Square':'The long upper floors narrow beneath a screened roof and two tanks.',
 '55 Willoughby Street':'Dark mullions and a pale end wall frame a projecting east face.',
 '111 Willoughby Street':'Offset white bars cross the dark glass above a charcoal podium.',
 'One Clinton':'A limestone and bronze wedge rises over the library podium.',
 'Olympia':'The curved terraces step back like a sail over a triangular podium.',
 'Clocktower':'A lantern tops the waterfront clock faces at 1 Main Street.',
 'Empire Stores':'The four-story western warehouses predate the taller eastern extension.',
 'Robert Gair Building':'Count 15 bays on Washington Street and eight on Water Street.',
 '625 Fulton Street':'Compare the shorter dark slab with the taller bronze lattice.',
 'The Everly':'A white vertical strip runs up the tower at 98 DeKalb Avenue.',
 'The Paxton':'Two-story bronze frames rise above a stepped commercial base.',
 '505 State Street':'Four triangular volumes stack above the podium at Flatbush Avenue.',
 'LIU athletic fields':'The playing surface sits above a garage on Ashland Place.',
 'The Willoughby':'Concrete columns lift the tower above the campus.',
 '89 DeKalb Avenue':'This DeKalb tower combines academic space with apartments.',
 'Brooklyn Borough Hall':'A cupola rises above the pitched roof and columned entrance.',
 'Brooklyn Academy of Music':'The Lafayette Avenue entrance opens beneath a row of arches.',
 'Williamsburgh Savings Bank':'Look for the clock faces under the dome at One Hanson Place.',
 'Brooklyn Paramount':'The restored theater shares its block with Long Island University.',
 'Fort Greene Park Visitor Center':'Follow the hill paths from the visitor center toward the monument.',
 'Prison Ship Martyrs’ Monument':'The column stands above the broad stairs and crypt in Fort Greene Park.',
 'Barclays Center':'Weathering steel curves around the open canopy above the plaza.',
 'Atlantic Terminal':'The rail pavilion faces Hanson Place near the arena.',
 'Atlantic Terminal Mall':'The shopping center meets the rail pavilion on Flatbush Avenue.',
 'Atlantic Center':'Look for the elevated walkway connecting the two shopping centers.',
 'Atlantic Center walkway':'The enclosed skyway links Atlantic Center and Atlantic Terminal Mall.',
 'One Third Avenue':'The model shows an unfinished frame based on an October 2026 observation.',
 '362–372 Livingston Street':'A connected envelope joins the two Livingston Street addresses.',
 '155 Water Street':'This Water Street frontage sits among DUMBO’s warehouse blocks.',
 'Manhattan Bridge arch':'The arch and colonnade mark the Manhattan end at Canal Street.',
 'Fulton Ferry Fireboat House':'This small waterfront building stands at the foot of Old Fulton Street.',
 'Smokestack Building':'The tall chimney marks the low roof beside the ferry landing.',
 'High Tide':'Look for the low waterfront pavilion by the gangway.',
 'Roebling Rink':'The ice sits beneath the Brooklyn Bridge beside the ferry landing.',
 'Brooklyn Bridge':'The pedestrian deck passes between the arches of the stone tower.',
 'The Archway':'A vaulted passage carries the Manhattan Bridge over Water Street.',
 'Brooklyn Flea':'The market spreads between the bridge supports at Pearl Street Plaza.'
}
