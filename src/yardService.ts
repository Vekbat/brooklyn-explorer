import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Kit,type Finishes,type XZ} from './kit'
import type {StreetLife} from './life'

// Local +X is the forward direction. Keep the loading bays and floodlight
// footings outside the teal trail, the lift circuit and the shuttle's sweep.
type Site=[number,number,number]
const navy=0x243946,steel=0x515b60,rubber=0x232628,amber=0xe5a338,cream=0xdddccc
const trucks:[...Site,number][]=[
 [989,-900.62,-87,navy],[1012,-899.32,-87,0xa84834],[1028,-898.42,-87,steel],
 [1031,-970,90,0x2b6971],[1043,-970,90,amber],[1120,-974,91,navy],
 [619,-1024,-64,cream],[646,-1081,116,0x34716d],
 [1312,-1084,183,0x3e5c66],[1316,-1148,182,amber],[1316,-1154,182,navy]
]
const lights:Site[]=[
 [1048,-973,18],[1070,-989,55],[1114,-963,-148],[1091,-962,-88],
 [615,-1016,-87],[630,-1053,-87],[651,-1094,-88],[677,-1146,140],
 [1004,-899,-95],[1258,-1114,11],[1308,-1159,165]
]
const radians=Math.PI/180
export function yardServiceSolids(h:HeightField):Block[]{
 const blocks:Block[]=[]
 function add([x,z,a]:Site,w:number,d:number,top:number){
  const c=Math.cos(a*radians),s=Math.sin(a*radians),y=h.at(x,z)
  const point=(u:number,v:number)=>[x+c*u-s*v,z+s*u+c*v]
  const ring=[...point(-w,-d),...point(w,-d),...point(w,d),...point(-w,d)]
  blocks.push([-82000-blocks.length,14,y-.45,y+top,1,0,0,[ring],'',1])
 }
 for(const [x,z,a] of trucks)add([x,z,a],3.37,1.17,3.37)
 for(const site of lights)add(site,.42,.42,14.5)
 return blocks
}

function boxTruck(k:Kit,[x,z,a,cab]:typeof trucks[number]){
 const f=k.face([x,z],[x+Math.cos(a*radians),z+Math.sin(a*radians)]),y=f.h(0)
 const axle=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,f.yaw,0,'YXZ'))
 f.box(0,y+.62,0,6.63,.44,1.98,steel)
 f.box(-.95,y+2.07,0,4.7,2.54,2.31,cream)
 f.box(2.34,y+1.23,0,1.89,.86,2.18,cab)
 f.box(2.31,y+2.02,0,1.8,.82,2.08,navy,'glass')
 f.box(2.3,y+2.51,0,1.94,.21,2.2,cab)
 f.box(3.3,y+1.17,0,.09,.52,1.24,rubber)
 for(let i=0;i<4;i++)f.box(3.36,y+1+i*.115,0,.04,.044,1.15,steel)
 for(const s of [-1,1]){
  for(const u of [-2.07,2.24]){
   const hub=f.h(u,s*.97)+.47
   k.put('rod',...f.at(u,hub,s*.97),.96,.38,.96,rubber,'matte',axle)
   k.put('rod',...f.at(u,hub,s*1.16),.56,.05,.56,steel,'matte',axle)
   k.put('rod',...f.at(u,hub,s*1.2),.26,.045,.26,cream,'matte',axle)
  }
  for(const u of [1.51,3.14])f.box(u,y+2.04,s*1.04,.11,.86,.1,cab)
  f.box(3.06,y+1.96,s*1.19,.13,.39,.18,rubber)
  f.box(3.31,y+1.29,s*.854,.07,.23,.36,cream)
  f.box(-3.33,y+.76,s*.93,.09,.15,.33,0xb32923)
  f.box(-3.33,y+2.08,s*.54,.074,2.43,.069,steel)
  for(const v of [1.07,3.31])f.box(-.95,y+v,s*1.16,4.76,.093,.05,steel)
  f.box(-.95,y+1.6,s*1.16,4.71,.31,.054,cab)
  for(let i=0;i<3;i++)f.box(-2.74+i*.4,y+2.43,s*1.16,.31,.45+i*.18,.06,i===2?amber:navy)
 }
}

function mast(k:Kit,[x,z,a]:Site){
 const f=k.face([x,z],[x+Math.cos(a*radians),z+Math.sin(a*radians)]),y=f.h(0)
 f.box(0,y+.39,0,.84,1.05,.84,0x89857d)
 f.tube(0,y+.85,0,.32,13.22,steel,'matte','rod')
 for(let i=0;i<5;i++)f.tube(0,y+.92+i*.21,0,.44,.21,i%2?rubber:amber,'matte','rod')
 f.box(0,y+13.45,0,.21,.24,3.5,steel)
 const tilt=new T.Quaternion().setFromEuler(new T.Euler(0,f.yaw,-.87,'YXZ'))
 for(const s of [-1,1]){
  k.beam(f.at(0,y+12,0),f.at(0,y+13.45,s*1.56),.098,steel,'matte','box')
  f.box(0,y+13.9,s*.87,.17,.81,.17,steel)
  k.put('box',...f.at(.18,y+14.03,s*.87),.39,.92,1.41,navy,'matte',tilt)
  k.put('box',...f.at(.313,y+13.87,s*.87),.05,.75,1.24,cream,'dusk',tilt)
  // Fan the lenses out in the existing dusk light map. The ground, cargo,
  // people and parked trucks all receive the same wash with no shadow pass.
  for(const u of [6,12,18])k.palette.lanterns.push(f.xz(u,s*(1+u*.2)))
 }
}

export function yardFixtures(group:T.Group,palette:Finishes,h:HeightField){
 const k=new Kit(palette,h)
 for(const site of trucks)boxTruck(k,site)
 for(const site of lights)mast(k,site)
 const works=k.flush('Yard · floodlights and parked trucks')
 group.add(works)
 return (p:T.Vector3)=>{
  works.visible=p.y<530&&p.x>180&&p.x<1770&&p.z> -1610&&p.z< -460
 }
}

// Pairs by the dispatch bays, gate and pier. A smaller night team stays
// with the working apron and crane. Angles here are from +Z, like StreetLife.
const pairs:Site[]=[[1061,-962,41],[1107,-988,100],[620,-1033,76],[646,-1099,32],
 [1015,-899,12],[984,-903,122],[323,-971,22],[1317,-1420,83],
 [1254,-1126,-135],[814,-1154,149],[1128,-862,57],[1175,-948,36]]
export const serviceWalks:[XZ,XZ][]=[
 [[1073,-960],[1108,-959]],[[619,-1038],[653,-1107]],
 [[1059,-974],[1059,-965]],[[1116,-968],[1116,-980]],
 [[997,-902],[1009,-901]],[[296,-973],[348,-971]],
 [[1314.1,-1414],[1314.1,-1377]],[[807,-1156],[815,-1139]],
 [[1249,-1187],[1245,-1076]],[[1127,-848],[1127,-898]],
 [[1140,-950],[1193,-949]],[[1026,-966],[1049,-965]]
]
// Arc length keeps the delivery vans at yard speed through the bends.
// Each loop follows a service aisle with a dwell at the loading end.
const aisles:XZ[][]=[
 [[1084,-985],[1111,-985],[1125,-982],[1127,-971],[1125,-960],[1114,-956],
  [1067,-956],[1056,-960],[1054,-971],[1057,-982],[1066,-985]],
 [[1302,-1149],[1300,-1100],[1296,-1071],[1283,-1064],[1270,-1069],
  [1267,-1082],[1271,-1154],[1274,-1177],[1287,-1183],[1301,-1176]]
]
export function serviceCrew(group:T.Group,life:StreetLife){
 const depot=new T.Group(),h=life.streets.heights
 const fleet=aisles.map(points=>{
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),true)
  const duration=curve.getLength()/4.4
  return {curve,duration}
 })
 const count=pairs.length*2+serviceWalks.length+fleet.length
 function batch(source:T.InstancedMesh,name:string){
  const mesh=new T.InstancedMesh(source.geometry,source.material,count)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name='Yard · '+name
  mesh.frustumCulled=false;mesh.count=0
  depot.add(mesh)
  return mesh
 }
 const crew=[5,6,9].flatMap(id=>life.meshes[id]?[batch(life.meshes[id],'dock staff')]:[])
 const van=life.meshes[14]&&batch(life.meshes[14],'delivery van')
 const shade=batch(life.contact,'service shadows')
 shade.renderOrder=1
 group.add(depot)
 const matrix=new T.Matrix4(),scale=new T.Vector3(),tint=new T.Color()
 const point=new T.Vector3(),tangent=new T.Vector3()
 return (pos:T.Vector3,time:number,minute:number)=>{
  depot.visible=false
  if(pos.x<110||pos.x>1510||pos.z< -1610||pos.z> -650||pos.y>175)return false
  const night=minute>=1050
  for(const mesh of depot.children as T.InstancedMesh[])mesh.count=0
  const near=(x:number,z:number,range:number)=>(pos.x-x)**2+(pos.z-z)**2+pos.y**2<range**2
  function draw(mesh:T.InstancedMesh,x:number,z:number,theta:number,size:number){
   const y=h.at(x,z),car=mesh===van
   mesh.setColorAt(mesh.count,tint)
   mesh.setMatrixAt(mesh.count++,matrix.makeRotationY(theta).scale(scale.setScalar(size)).setPosition(x,y+.026,z))
   shade.setMatrixAt(shade.count++,matrix.makeRotationY(theta).scale(scale.set(car?2.92:1.08,1,car?5.7:.86)).setPosition(x,y+.049,z))
  }
  const radius=touch?69:110
  let moving=false
  if(crew.length){
   for(let i=0;i<(night?4:pairs.length);i++){
    const [x,z,a]=pairs[i],theta=a*radians
    if(!near(x,z,radius))continue
    for(let j=0;j<2;j++){
     tint.setRGB(.31+.11*((i+j)%6),0,0)
     draw(crew[(i+j)%crew.length],x+j*1.35*Math.sin(theta),z+j*1.35*Math.cos(theta),theta+j*3.04,1.7+.06*((i+j)%3))
    }
   }
   for(let i=0;i<(night?2:serviceWalks.length);i++){
    const [[x,z],[u,v]]=serviceWalks[i],len=Math.hypot(u-x,v-z)
    if(!near((x+u)/2,(z+v)/2,radius+len/2))continue
    const step=(time*1.29+len*((.25+i*.616)%1))%(2*len+6)
    const back=step>=len+3,d=back?step-len-3:step,t=Math.min(1,d/len)
    const turn=T.MathUtils.smoothstep(d,len+1,len+2)
    const theta=Math.atan2(u-x,v-z)+Math.PI*((back?1:0)+turn)
    const height=1.71+.06*(i%3),phase=d*Math.PI/(height*.394)
    const gait=Math.min(1,d*3,Math.max(0,(len-d)*3))
    tint.setRGB(.33+.1*(i%6),.16*gait*Math.sin(phase),gait*Math.cos(phase))
    draw(crew[i%crew.length],x+t*(u-x),z+t*(v-z),theta,height)
    moving=true
   }
  }
  if(van)for(const {curve,duration} of fleet){
   if(!near(curve.points[0].x,curve.points[0].z,touch?222:290))continue
   const elapsed=(time+duration*.46)%(duration+2+9)
   // Two seconds of acceleration/braking, then a stationary unload.
   const remain=Math.max(0,duration+2-elapsed)
   const dist=elapsed<2?elapsed**2/4:remain<2?duration-remain**2/4:elapsed-1
   const t=dist/duration
   curve.getPointAt(t,point);curve.getTangentAt(t,tangent)
   if(!near(point.x,point.z,touch?126:192))continue
   tint.setRGB(.72,1,0)
   draw(van,point.x,point.z,Math.atan2(tangent.x,tangent.z),4.17)
   moving=true
  }
  depot.visible=shade.count>0
  for(const mesh of depot.children as T.InstancedMesh[])if(mesh.count){
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
  return moving
 }
}
