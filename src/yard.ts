/** A game visitor circuit through the Navy Yard. All distances are in metres. */
import * as T from 'three'
import {Kit,type XZ,type Finishes} from './kit'
import type {HeightField} from './data'
import {touch} from './data'
import {yardWest} from './wallabout'
import {loadingFace,yardSigns} from './yardAccess'
import {homeport,pierEdges,pierHardware} from './yardHarbor'
import {yardActivity} from './yardLife'
import access from '../data/yardAccess.json'

const steel=0x45515a,navy=0x243644,white=0xe9e2cc,amber=0xf2ad36,iron=0x28292b
const rust=0x993f2f

function local(group:T.Group,part:T.Group,[x,z]:XZ,reach:number){
 const lod=new T.LOD()
 lod.position.set(x,0,z)
 part.position.set(-x,0,-z)
 lod.addLevel(part,0)
 lod.addLevel(new T.Group(),reach,.06)
 group.add(lod)
}

// Paint the route on the paving so players can leave it at any point.
function lanes(group:T.Group,materials:Finishes,height:HeightField){
 const cells=new Map<number,{k:Kit,center:XZ}>()
 function cell(x:number,z:number){
  const a=Math.floor(x/220),b=Math.floor(z/220),id=a*64+b
  if(!cells.has(id))cells.set(id,{k:new Kit(materials,height),center:[a*220+110,b*220+110]})
  return cells.get(id)!.k
 }
 // Reflective teal and ivory pavement ticks trace the continuous route.
 for(const path of access.lines as XZ[][])for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],l=Math.hypot(u-x,v-z)
  const dx=(u-x)/l,dz=(v-z)/l
  for(let j=4;j<l-2;j+=12){
   const a=x+j*dx,b=z+j*dz,k=cell(a,b)
   for(const t of [0,1.5]){
    const point=(s:number)=>{
     const px=a+s*dx,pz=b+s*dz
     return new T.Vector3(px,height.at(px,pz)+.027,pz)
    }
    const p=point(t),q=point(t+(t?.42:1.42)),delta=q.clone().sub(p)
    const center=p.lerp(q,.5),size=delta.length()
    const heading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(-dz,dx))
    const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.asin(delta.y/size))
    k.put('box',center.x,center.y,center.z,size,.012,.24,t?white:0x168e7f,'matte',heading.multiply(tilt))
   }
  }
 }
 for(const {k,center} of cells.values())local(group,k.flush('Yard · route markings',false),center,touch?280:390)
}

// Short route signs beside each fork.
function wayfinding(k:Kit,[a,b,top,lower,exit,street]:typeof yardSigns[number]){
 const f=k.face(a,b),y=f.h(f.l/2),m=f.l/2
 for(const u of [.17,f.l-.17])f.box(u,y+1.43,0,.095,3.12,.11,steel)
 f.box(m,y+2.32,0,f.l,1.32,.14,navy)
 for(const [face,title,sub] of [[f,top,lower],[k.face(b,a),exit,street]] as const){
  face.box(m,y+2.92,.08,f.l,.115,.07,0x38af9f)
  k.text(face,m,y+2.54,.08,f.l-.19,.455,title,'#fff3c7',null,undefined,0,64)
  k.text(face,m,y+1.98,.08,f.l-.2,.37,sub,'#a1ead5',null,undefined,0,64)
 }
 k.palette.lanterns.push(f.xz(m,1.1))
}

// The gatehouses are existing municipal footprints. Face both booths toward
// the entry lane and keep their glass outside the clear walking envelope.
function gatehouses(k:Kit){
 // Continue the service windows and cornice around the two Yard-facing
 // returns. These faces follow the surveyed corners, not axis-aligned boxes.
 for(const [a,b,label] of [
  [[242.06,-972.15],[242.39,-978.78],'SANDS  ·  01'],
  [[240.79,-954.65],[241.14,-961.43],'SANDS  ·  02']
 ] as [XZ,XZ,string][]){
  const f=k.face(a,b),m=f.l/2,y=f.h(m)
  f.box(m,y+2.1,.03,f.l,5.31,.18,0xb8ad98)
  f.box(m,y+.46,.12,f.l,1.05,.16,0x777168)
  f.box(m,y+2.14,.15,f.l-.54,1.95,.12,navy)
  for(let j=0;j<4;j++){
   const u=.32+(j+.5)*(f.l-.64)/4
   f.box(u,y+2.15,.23,(f.l-.64)/4-.11,1.7,.065,0x375363,'glass')
   f.box(u,y+2.7,.28,1.36,.086,.05,white,'dusk')
  }
  f.box(m,y+1.13,.24,f.l-.42,.15,.37,steel)
  f.box(m,y+3.24,.36,f.l+.28,.21,.94,navy)
  f.box(m,y+4.8,.2,f.l+.3,.25,.62,steel)
  f.box(m,y+4,.14,5.34,.97,.14,navy)
  k.text(f,m,y+4,.23,4.94,.63,label,'#ffe1a2',null,undefined,3,80)
  for(const u of [.48,f.l-.48])f.box(u,y+3.24,.85,.61,.1,.06,amber,'dusk')
 }
 for(const [a,b] of [
  [[229.95,-972.76],[242.06,-972.15]],[[241.14,-961.43],[229.39,-961.62]]
 ] as [XZ,XZ][]){
  const f=k.face(a,b),y=f.h(f.l*.5)
  f.box(f.l/2,y+2.09,.19,f.l,5.38,.43,0xc6b69c)
  f.box(f.l/2,y+2.09,.51,f.l-.35,1.89,.27,navy)
  for(let j=0;j<7;j++){
   const u=(j+.5)*f.l/7
   f.box(u,y+2.1,.67,1.49,1.65,.078,0x385460,'glass')
   f.box(u,y+2.72,.78,1.45,.095,.075,white,'dusk')
  }
  f.box(f.l/2,y+3.28,.47,f.l+.22,.25,1.08,navy)
  f.box(f.l/2,y+4.81,.36,f.l+.24,.27,.88,steel)
  f.box(f.l/2,y+.56,.55,f.l,.82,.59,0x847f77)
 }
}

function loadingCourt(k:Kit){
 const f=k.face(...loadingFace)
 f.box(f.l/2,6,.25,f.l,7.4,.62,0xb8b7ac)
 f.box(f.l/2,9.71,.84,f.l+1,.35,2.61,steel)
 for(let i=0;i<7;i++){
  const u=f.l*(i+.5)/7,y=f.h(u,1)
  f.box(u,y+2.2,.64,5.49,4.92,.27,navy)
  for(let j=0;j<14;j++)f.box(u,y+.9+j*.26,.817,4.74,.236,.11,0x757e7d)
  f.box(u,y+.22,1.37,5.66,.84,2.34,0x8c8983)
  for(const d of [-1,1]){
   f.box(u+d*2.66,y+1.07,2.47,.21,1.92,.21,amber)
   f.box(u+d*2.66,y+1.25,2.47,.22,.25,.22,navy)
  }
  f.box(u,9.44,1.34,2.41,.17,.25,white,'dusk')
 }
 f.box(8.15,12,.4,13.5,3.7,.5,navy)
 k.text(f,8.15,12,.67,12,2.34,'77   LOADING','#f6eee1')
}

// Dock 72's pier has an exposed bollard line and a small rescue station.
function landing(k:Kit){
 const f=k.face([791,-1169],[830,-1179])
 for(let i=0;i<6;i++){
  const u=2+7*i,y=f.h(u,1)
  f.box(u,y+.045,1,1.34,.23,.98,steel)
  for(const t of [-.32,.32]){
   f.tube(u+t,y+.15,1,.26,.39,navy)
   f.tube(u+t,y+.52,1,.35,.098,amber)
  }
 }
 const y=f.h(7,1)
 f.tube(7,y,1,.22,6.4,steel)
 f.tube(7,y+6.26,1,.42,.72,0xf9af40,'dusk')
 f.box(7,y+3,1,5.1,1.37,.29,navy)
 k.text(f,7,y+3,1.16,4.68,.95,'DOCK 72','#ffeed3')
 for(const u of [6,8])f.box(u,y+.81,1,.14,1.67,.14,navy)
 k.put('ring',...f.at(7,y+1.17,1.2),1.17,1.17,1.17,0xed6525,'matte',f.yaw)
 for(const t of [-.52,.52]){
  f.box(7+t,y+1.17,1.21,.16,.17,.19,white)
  f.box(7,y+1.17+t,1.21,.17,.16,.19,white)
 }
}

// Small harbour tug in the flooded slip. A lofted hull narrows to the
// bow, with a dark fender belt and an oxide waterline.
function tug(k:Kit){
 const f=k.face([653,-1013],[697,-1097])
 const hull=[
  [-1,0,.45],[0,4,.53],[1.4,5.1,.6],[12,5.5,.65],[20,5.45,.73],[27,4.7,1.07],
  [30,3.5,1.39],[32,1.7,1.54],[33,.03,1.65]
 ]
 const pts:number[]=[],col:number[]=[]
 for(let i=1;i<hull.length;i++){
  const [a,w,y]=hull[i-1],[b,v,z]=hull[i]
  const tri=(q:number[],r:number[],s:number[],c:number)=>{
   pts.push(...q,...r,...s)
   const tint=new T.Color().setHex(c,T.NoColorSpace)
   for(let j=0;j<3;j++)col.push(...tint.toArray())
  }
  for(const side of [-1,1]){
   const wall=[[y,z,1],[y-.38,z-.38,1.01],[-1.24,-1.24,.93],[-2,-2,.78]]
   for(let j=1;j<wall.length;j++){
    const [u,t,p]=wall[j-1],[m,n,o]=wall[j],color=[0,iron,0x254556,rust][j]
    const A=f.at(a,u,side*w*p),B=f.at(b,t,side*v*p),C=f.at(a,m,side*w*o),D=f.at(b,n,side*v*o)
    tri(A,B,C,color);tri(C,B,D,color)
   }
   const A=f.at(a,y,side*w),B=f.at(b,z,side*v),C=f.at(a,y,0),D=f.at(b,z,0)
   tri(A,B,C,0x5e6864);tri(C,B,D,0x5e6864)
   k.beam(f.at(a,y+.6,side*w*.97),f.at(b,z+.6,side*v*.97),.083,white,'matte','box')
   f.box(a,y+.29,side*w*.97,.083,.64,.083,white)
  }
 }
 // The loft is a single mesh. Use its vertex colours in place of the
 // instance palette, preserving the same light and haze as the cabin.
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.computeVertexNormals()
 const base=k.palette.get('matte')
 const m=new T.ShaderMaterial({uniforms:k.palette.lights,defines:base.defines,vertexColors:true,
  side:T.DoubleSide,fragmentShader:base.fragmentShader,
  vertexShader:base.vertexShader.replace('albedo=vec3(1.);','albedo=color;')})
 const hullMesh=new T.Mesh(g,m)
 hullMesh.name='Yard · tug hull'
 k.group.add(hullMesh)
 f.box(17,2.18,0,13,3.2,7.2,white)
 f.box(17,3.85,0,14.2,.35,8.12,rust)
 for(const side of [-1,1]){
  for(let i=0;i<5;i++)f.box(12+i*2.41,2.7,side*3.61,1.1,.89,.16,navy)
  for(let i=0;i<4;i++)f.box(16+i*1.7,5.51,side*2.95,1.5,1.47,.095,0x203443,'glass')
  for(let i=0;i<5;i++){
   const u=3.5+i*4.4
   k.put('ring',...f.at(u,-.36,side*5.45),1.92,1.92,1.92,iron,'matte',f.yaw)
  }
  f.box(21,6.73,side*2.97,.38,.38,.45,side<0?0xb9f86c:0xff6743,'dusk')
 }
 f.box(18.5,5.23,0,7.43,2.65,5.84,white)
 f.box(18.5,6.69,0,8.23,.3,6.73,rust)
 for(const u of [14.78,22.22])for(const d of [-1.98,0,1.98])f.box(u,5.51,d,.11,1.47,1.75,navy)
 f.tube(17,6.74,0,.24,6.4,white)
 f.box(17,10.4,0,.19,.18,4.1,white)
 f.tube(17,13.04,0,.32,.29,0xff6730,'dusk')
 for(const d of [-2,2]){
  f.tube(12,4,d,1.38,3.23,rust)
  f.tube(12,7.22,d,1.43,1.06,iron)
 }
}

export function yard(materials:Finishes,height:HeightField,floor:(x:number,z:number)=>number|undefined){
 const group=new T.Group()
 group.name='Brooklyn Navy Yard · visitor circuit'
 const perimeter=new Kit(materials,height)
 yardWest(perimeter)
 local(group,perimeter.flush('Yard · west gates'),[550,-1120],touch?720:930)
 const gate=new Kit(materials,height),court=new Kit(materials,height),pier=new Kit(materials,height)
 gatehouses(gate);loadingCourt(court);landing(pier)
 local(group,gate.flush('Yard · Sands gatehouses'),[235,-967],240)
 local(group,court.flush('Yard · 77 loading court'),[1005,-897],245)
 local(group,pier.flush('Yard · landing'),[815,-1168],255)
 lanes(group,materials,height)
 for(const sign of yardSigns){
  const signs=new Kit(materials,height)
  wayfinding(signs,sign)
  local(group,signs.flush('Yard · wayfinding'),sign[0],touch?110:185)
 }
 const fleet=new Kit(materials,height)
 homeport(fleet)
 local(group,fleet.flush('Yard · ferry homeport'),[550,-1400],touch?610:990)
 for(const edge of pierEdges){
  const fittings=new Kit(materials,height)
  pierHardware(fittings,floor,edge)
  local(group,fittings.flush('Yard · quay hardware'),edge[0],touch?185:315)
 }
 const boat=new Kit(materials,height)
 tug(boat)
 local(group,boat.flush('Yard · dry dock tug'),[662,-1038],750)
 return {group,...yardActivity(group,materials,height)}
}
