import {Vector3} from 'three'
import {rad} from '../data'
import {destinations,type Navigation} from '../navigation'

// Aim points are world coordinates in metres, measured against the modeled
// façades. The camera station bounds keep similar streets from counting.
function shot(id:string,title:string,hint:string,place:string,x:number,y:number,z:number,
 radius:number,zoom=1,vertical=0,clearance=1.1){
 const station=destinations.find(p=>p.title===place)!
 return {id,title,hint,station,focus:new Vector3(x,y,z),radius,zoom,vertical,clearance}
}
export type Subject=ReturnType<typeof shot>
export const districts=[
 {name:'Downtown Brooklyn',shots:[
  shot('dime','The Dime clock','Put the clock on the upper third','Dime Savings Bank',8.39,32.46,96.92,22,1,.33,8),
  shot('juniors','Neon on Flatbush','Zoom in on the Junior’s sign','Junior’s',105,18.1,106.9,13,1.6)
 ]},
 {name:'DUMBO',shots:[
  shot('bridge','Through the warehouses','Center the bridge on Washington Street','Washington Street',-542.55,48.5,-1565.26,23,1.25,0,30),
  shot('vault','Nested arches','Center the Water Street vault','The Archway',-455.41,17.89,-1343.15,10)
 ]},
 {name:'Brooklyn Heights',shots:[
  shot('skyline','Across the river','Keep the skyline on the lower third','Lower Manhattan',-1934,76,-1516,32,1.15,-.33,15),
  shot('montague','Montague Street','Follow the crosswalk to the vanishing point','Brooklyn Heights',-1139.75,28.53,-500.46,14,1.5)
 ]},
 {name:'Fort Greene',shots:[
  shot('monument','Above the trees','Center the park monument in a wide shot','Fort Greene Park',629.46,44.53,-86.8,12,.82),
  shot('tech','Brooklyn Tech','Zoom in on the school entrance','Brooklyn Technical High School',524.58,18.85,224.52,10,1.65)
 ]},
 {name:'Boerum Hill',shots:[
  shot('bergen','Bergen in brick','Frame the windows at 173 Bergen','Boerum Hill',-326.07,12.7,619.15,6),
  shot('pacific','Pacific Street bell tower','Place the belfry on the upper third','Primera Iglesia Bautista',-464.66,24.3,371.59,12,1,.33)
 ]},
 {name:'Cobble Hill',shots:[
  shot('strong','The Strong Place stoops','Line up the doors at 44 Strong Place','Cobble Hill',-1261.52,14.1,624.13,12,1.3),
  shot('garden','Beyond the garden','Frame Congress Street above the lawn','Cobble Hill Park',-1143.21,17.18,290.69,14,1,.33)
 ]},
 {name:'Vinegar Hill',shots:[
  shot('clapboard','White clapboard','Zoom in on the fire escape at 51 Hudson','Vinegar Hill',168.65,14.8,-1379.7,7,1.65),
  shot('hudson','Shop green','Center the storefront at 53 Hudson','Vinegar Hill',168.42,10.8,-1373.4,7,1.6)
 ]}
]
export const subjects=districts.flatMap(d=>d.shots)

export function nearby(n:Navigation,s:Subject){
 const {x,z}=s.station.point
 return Math.hypot(n.pos.x-x,n.pos.z-z)<=s.radius&&n.h<8
}
export function guide(n:Navigation,s:Subject){
 const p=s.station.point
 if(!n.jump(p,s.station.title,true))return
 n.zoom=s.zoom;n.lens()
 const v=s.focus.clone().sub(n.pos)
 n.yaw=Math.atan2(v.x,-v.z)/rad
 n.pitch=(Math.atan2(v.y,Math.hypot(v.x,v.z))-Math.atan(s.vertical*Math.tan(n.camera.fov*rad*.5)))/rad
 n.sync()
}

/** No credit for being at a waypoint. Check lens, aim, depth and the ray
 * to the subject, leaving room for its own modeled collision envelope. */
export function direction(n:Navigation,s:Subject):string{
 if(!nearby(n,s)||n.tween)return 'Return to the viewpoint'
 const v=s.focus.clone().sub(n.pos)
 if(v.length()<2)return 'Step back'
 const target=s.focus.clone().project(n.camera)
 if(target.z>1||target.z< -1)return 'Turn around'
 const dx=target.x,dy=target.y-s.vertical
 if(Math.abs(dx)>.14||Math.abs(dy)>.12){
  if(Math.abs(dx)>Math.abs(dy))return dx>0?'Look right':'Look left'
  return dy>0?'Tilt up':'Tilt down'
 }
 if(n.zoom<s.zoom-.05)return 'Zoom in to '+s.zoom+'×'
 if(n.zoom>Math.max(1,s.zoom*1.55))return 'Zoom out'
 const limit=v.length()-s.clearance
 if(n.cast(v.normalize(),limit,true))return 'Find a clear sightline'
 return ''
}
