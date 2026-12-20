import survey from '../../data/northWilliamsburg.json'
import {Kit,type Front,type V} from '../kit'
import {type Scene,type Add,rect,batch,steel,frame,sides} from './layout'
import {Skin} from './skin'

const [westX,westZ,eastX,eastZ]=survey.meeker[0]
const width=Math.hypot(eastX-westX,eastZ-westZ)
const ax=(eastX-westX)/width,az=(eastZ-westZ)/width
const approachTop=10.48
const grade=(d:number)=>approachTop-d*.017-d*d*.00007

// Walking and landing use the same raised profile as the pavement. Outside
// the wing walls the natural ground still falls away to the side streets.
export function meekerFloor(x:number,z:number){
 const dx=x-(westX+eastX)/2,dz=z-(westZ+eastZ)/2
 if(Math.abs(dx)>52||Math.abs(dz)>52)return
 const d=dz*ax-dx*az
 if(d>=0&&d<=48&&Math.abs(dx*ax+dz*az)<=width/2)return grade(d)
}

// The DEM falls away at Metropolitan. Carry the asphalt across the break
// in grade and bury the retaining wings in the shoulder, rather than letting
// the first deck girder terminate in midair at the edge of the embankment.
function approach(f:Front,w:number,top:number,skin:Skin,add?:Add){
 const foot=f.h(0,-16)-1.2,end=-15,level=top+.26
 // Close the fill behind the abutment and underneath the asphalt. Keep
 // the street on the far side of the headwall open under the next span.
 add?.(rect(f,0,-7.5,2*w-.78,16.32),foot,level,true)
 for(let d=0;d<48;d+=4)add?.(rect(f,0,d+2,2*w,4),foot,grade(d),true)
 if(!add){
  f.box(0,(foot+level)/2,end,2*w-.78,level-foot,1.27,0x84837b)
  f.box(0,level-.68,end,2*w-.28,.86,1.71,0xb6afa0)
  for(let u=-14;u<=14;u+=3.5)f.box(u,(foot+level)/2,end-.69,.24,level-foot-.36,.31,0x99978b)
 }
 for(const s of sides){
  const v=s*(w-.46)
  add?.(rect(f,v,5,.83,40.5),foot,level,true)
  if(!add)f.box(v,(foot+level-.4)/2,5,.81,level-foot-.4,40.5,0x938f83)
 }
 // Transition to the surveyed road surface behind the wing walls. Preserve
 // the crossfall of the road at the south end and taper the traffic barriers.
 const y=(u:number,d:number)=>Math.max(f.h(u,d)+.034,grade(d))
 const point=(u:number,d:number,h=0):V=>f.at(u,y(u,d)+h,d)
 for(let d=0;d<48;d+=2){
  const a=Math.min(1,(48-d)/12),b=Math.min(1,(46-d)/12)
  if(d%6===0)for(const u of [-w+.19,0,w-.19])add?.(rect(f,u,d+3,.42,6.02),top-2,y(u,d)+a*(u===0?.84:1.02),true)
  if(add)continue
  const stripe=(u:number,v:number,h=.024,color=0xd3d0c2)=>
   skin.quad(point(u,d,h),point(u,d+2,h),point(v,d+2,h),point(v,d,h),color)
  for(let i=0;i<18;i++)stripe(w*(i/9-1),w*((i+1)/9-1),0,0x55575a)
  for(const s of sides){
   const barrier=(u:number,v:number,h:number)=>{
    const p=point(u,d,h*a),q=point(u,d+2,h*b),r=point(v,d+2,h*b),t=point(v,d,h*a)
    skin.quad(point(u,d,-.49),point(u,d+2,-.49),q,p,0xb1aba0)
    skin.quad(p,q,r,t,0xd1cbbd)
    skin.quad(t,r,point(v,d+2),point(v,d),0x968e82)
   }
   barrier(s*w,s*(w-.36),1.02)
   barrier(0,s*.18,.84)
   for(const u of [.79,1.16])stripe(s*(w-u),s*(w-u-.11))
   stripe(s*.4,s*.54,.024,0xe3b944)
   if(d%12<6)for(const u of [3.94,7.67])stripe(s*u,s*u+.135)
  }
 }
}

export function meeker(k:Kit,add?:Add,scene?:Scene){
 const sections=survey.meeker.map(([x,z,a,b,...legs],i)=>{
  const f=frame(k,(x+a)/2,(z+b)/2,a-x,b-z)
  // South abutment meets the top of the existing approach embankment.
  // Median first returns over the centreline give ~7 m above street
  // grade, decreasing as the viaduct leaves the district to the east.
  const clearance=i<5?7.01:i<9?6.63:i<58?7.04:Math.max(5.4,7.04-(i-57)*.39)
  // Use absolute LiDAR levels on both sides of the embankment (metres).
  const top=i===0?approachTop:i===1?10.99:f.h(0)+clearance
  return {f,top,w:Math.hypot(x-a,z-b)/2,legs}
 })
 const skin=new Skin()
 approach(sections[0].f,sections[0].w,sections[0].top,skin,add)
 let detail=scene?.kit()
 for(let i=0;i<sections.length;i++){
  const {f,w,top,legs}=sections[i]
  if(i===0)continue
  for(const u of legs){
   const base=f.h(u)-.48
   add?.(rect(f,u,0,1.36,1.47),base,top,true)
   if(!detail)continue
   f.box(u,(base+top-1.9)/2,0,1.08,top-base-1.9,1.21,0x899091)
   f.box(u,base+.71,0,1.36,1.42,1.47,0x696b6b)
   for(const side of sides)detail.beam(f.at(u,top-4.56,0),f.at(u+side*3,top-2.06,0),.5,steel,'matte','box')
   f.box(u,top-2.26,0,2.13,.4,1.48,0x585e5d)
  }
  if(legs.length){
   add?.(rect(f,0,0,2*w-1.2,1.45),top-2.37,top)
   if(detail){
    f.box(0,top-1.78,0,2*w-1.2,.95,1.28,0x656f70)
    f.box(0,top-2.24,0,2*w-1.05,.116,1.42,steel)
    for(const s of sides)f.box(s*w*.64,top-2.33,0,1.96,.092,.29,0xffe9b9,'dusk')
   }
  }
  const p=sections[i-1],low=Math.min(top,p.top)
  add?.([...p.f.xz(-p.w),...p.f.xz(p.w),...f.xz(w),...f.xz(-w)],low-1.42,Math.max(top,p.top)+1.08)
  if(!detail||!scene)continue
  const start=(u:number,y:number):V=>p.f.at(u,p.top+y)
  const end=(u:number,y:number):V=>f.at(u,top+y)
  function strip(u:number,v:number,y:number,U:number,V:number,Y:number,color:number){
   skin.quad(start(u,y),end(v,y),end(V,Y),start(U,Y),color)
  }
  strip(-p.w,-w,0,p.w,w,0,0x55575a)
  strip(-p.w,-w,-.46,p.w,w,-.46,0x827e73)
  for(const s of sides){
   const l=p.w*s,r=w*s
   strip(l,r,-.46,l,r,1.02,0xb1aba0)
   strip(l,r,1.02,l-.32*s,r-.32*s,1.02,0xd1cbbd)
   strip(l-.32*s,r-.32*s,1.02,l-.53*s,r-.53*s,0,0x968e82)
   for(const u of [.79,1.16])strip(s*(p.w-u),s*(w-u),.027,s*(p.w-u-.11),s*(w-u-.11),.027,0xcfcdbf)
   strip(s*.18,s*.18,.84,s*.18,s*.18,0,0xaaa697)
   strip(s*.4,s*.4,.031,s*.54,s*.54,.031,0xe3b944)
   for(const u of [.23,.52,.8,.965]){
    strip(l*u,r*u,-.4,l*u,r*u,-1.37,0x455455)
    strip(l*u-.21,r*u-.21,-1.37,l*u+.21,r*u+.21,-1.37,0x3e4848)
   }
   for(const u of [3.94,7.67])for(const t of [.1,.59]){
    const at=(v:number,time:number):V=>start(v,.028).map((a,j)=>a+(end(v,.028)[j]-a)*time) as V
    const a=s*u
    skin.quad(at(a,t),at(a+.135,t),at(a+.135,t+.274),at(a,t+.274),0xe4dfce)
   }
   detail.beam(start(l-.13*s,.54),end(r-.13*s,.54),.12,0x858c89,'matte','box')
  }
  strip(-.18,-.18,.84,.18,.18,.84,0xc1b7a3)
  if(i%8===0||i===sections.length-1){
   batch(scene.root,detail,'Meeker · underdeck braces',212,false)
   detail=scene.kit()
  }
 }
 if(scene){
  skin.finish(k,'BQE · Meeker Avenue road deck')
  batch(scene.root,k,'Meeker · Metropolitan to the north edge',1400)
 }
}
