/** Inferred architectural trim for the recessed Clinton Avenue fronts.
 * Only edges facing the avenue with no corresponding street-facing door
 * in the three frontage packs. All dimensions in local metres. */
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {type Finishes,type Front,type XZ,Kit,random} from './kit'

// BIN, edge in the outer footprint ring, stone, entry paint, porch type.
// Each selected porch has at least 10 m of setback to the NYC walk layer.
// Number 275 has three collinear wings. Only the centre gets a portal.
const houses=[
 [3055034,14,0xc5b79f,0x344738,2],
 [3055033,19,0xc6b296,0x483326,2],
 [3055032,1,0xbfaa90,0x3e2924,1],
 [3319501,15,0xa38266,0x1e3432,1],
 [3055031,18,0xb69f7c,0,0],
 [3055031,12,0xb69f7c,0x362a22,1],
 [3055031,6,0xb69f7c,0,0],
 [3055025,3,0xa58267,0x43312d,1],
 [3055026,1,0x91644d,0x1b3333,1],
 [3055027,13,0xc4ab8c,0x432621,2],
 [3055028,0,0xcdb99e,0x243e36,2],
 [3055314,1,0x815948,0x272628,1]
]
const iron=0x32332f,brass=0xc29458,slate=0x4b514b
function porch(f:Front,u:number,stone:number,door:number,wide:boolean,storey:number){
 const w=wide?3.94:2.46,depth=wide?1.78:1.13
 const y=f.h(u),steps=wide?4:5
 const base=f.h(u,depth+steps*.285)+.055
 const deck=Math.max(base+steps*.162,y+.16),rise=(deck-base)/steps
 const head=deck+Math.min(3.34,storey*.92)
 const floor=Math.min(base,y)-.43
 f.box(u,(deck+floor)/2,depth/2,w,deck-floor,depth,stone)
 f.box(u,deck-.06,depth/2,w+.12,.12,depth+.11,stone)
 const tread=w-.4
 for(let i=0;i<steps;i++){
  const top=deck-rise*(i+1),d=depth+(i+.5)*.285
  f.box(u,(top+floor)/2,d,tread,top-floor,.286,stone)
  f.box(u,top-.025,d+.14,tread+.04,.05,.067,stone)
 }
 for(const side of [-1,1]){
  const x=u+side*(w/2-.27)
  // A square plinth, narrow shadow joints and a pair of turned collars.
  f.box(x,deck+.24,depth-.28,.42,.48,.42,stone)
  f.tube(x,deck+.48,depth-.28,.278,head-deck-.48,stone,'matte','rod')
  for(const h of [deck+.49,deck+.58,head-.19,head-.13])
   f.tube(x,h,depth-.28,.344,.06,stone,'matte','rod')
  f.box(x,head-.052,depth-.28,.428,.11,.43,stone)
  const rail=u+side*(tread/2-.068)
  f.kit.beam(f.at(rail,deck+.91,depth),f.at(rail,base+.91,depth+.285*steps),.055,iron,'metal','box')
  for(let i=0;i<=steps;i++)f.box(rail,deck+.43-i*rise,depth+i*.285,.047,.96,.047,iron,'metal')
  const d=u+side*.36
  f.box(d,deck+1.18,.106,.71,2.36,.18,door)
  f.box(d,deck+1.55,.216,.49,1.19,.059,0x19212a,'glass')
  f.box(d,deck+.48,.207,.49,.56,.045,door)
  f.box(d-side*.281,deck+1.01,.25,.053,.25,.074,brass,'metal')
  f.box(u+side*.8,deck+1.22,.102,.16,2.44,.25,stone)
  f.box(u+side*.99,deck+1.9,.18,.13,.28,.19,0xffd795,'dusk')
  f.box(u+side*.99,deck+2.07,.18,.19,.07,.25,iron)
 }
 f.box(u,deck+2.45,.093,1.91,.16,.31,stone)
 f.box(u,head+.13,depth*.5,w+.14,.27,depth+.14,stone)
 f.box(u,head+.297,depth*.5,w+.32,.103,depth+.32,slate)
 if(wide){
  // Stepped infill sits behind the diagonal rake boards.
  for(let j=0;j<12;j++)f.box(u,head+.368+j*.054,depth*.5,w*(1-j/12),.057,depth+.1,stone)
  for(const side of [-1,1]){
   const rotation=new T.Quaternion().setFromEuler(new T.Euler(0,f.yaw,-side*.285,'YXZ'))
   f.kit.put('box',...f.at(u+side*1.081,head+.728,depth*.5),2.3,.137,depth+.48,slate,'matte',rotation)
  }
 }
}

// Grade varies by as much as a metre across the two largest front lots.
// Step short planting beds down to a pair of gateposts, leaving the
// walk to each entry clear. Stay 3 m or more inside the surveyed sidewalk.
function garden(f:Front,door:number,depth:number,stone:number){
 for(const side of [-1,1]){
  const inner=door+side*1.64,outer=side===1?f.l-.22:.22
  const span=Math.abs(outer-inner)
  if(span<1.1)continue
  const width=span-.48
  const mid=(inner+outer)*.5
  const foot=f.h(inner,depth)
  f.box(inner,foot+.45,depth,.47,1.83,.47,stone)
  f.box(inner,foot+1.35,depth,.56,.137,.56,stone)
  f.box(inner,foot+1.47,depth,.26,.135,.26,iron)
  f.box(inner,foot+1.68,depth,.187,.31,.187,0xffcf86,'dusk')
  f.box(inner,foot+1.86,depth,.31,.1,.31,iron)
  f.tube(inner,foot+1.9,depth,.26,.15,iron,'matte','cone')
  const n=Math.ceil(span/.167)
  for(let j=1;j<=n;j++){
   const x=inner+(outer-inner)*j/n
   f.box(x,f.h(x,depth)+.55,depth,.032,1.3,.032,iron)
  }
  for(const y of [.22,1.01,1.12]){
   f.kit.beam(f.at(inner,foot+y,depth),f.at(outer,f.h(outer,depth)+y,depth),.05,iron,'matte','box')
  }
  // Trimmed evergreens hold their colour in winter. Use overlapping
  // faceted clumps instead of one expensive leaf spray per branch.
  for(let j=0;j<4;j++){
   const d=depth-1.15-j*1.65
   const ground=f.h(mid,d)
   f.box(mid,ground-.265,d,width,.78,1.62,stone)
   f.box(mid,ground+.127,d,width-.14,.053,1.47,0x574734)
   const n=Math.ceil(width/1.35)
   for(let x=0;x<n;x++){
    const u=mid-width*.5+(x+.5)*width/n
    const h=.67+.3*Math.cos(u*3.05+j*4.3)
    f.kit.put('hedge',...f.at(u,ground+.23,d),width/n*1.3,h*1.64,1.88,
     [0x4f613c,0x3d4d36,0x495638][(j+x)%3],'foliage',u)
   }
  }
  const d=depth-7.7,base=f.h(mid,d)
  f.tube(mid,base-.25,d,.19,2.29,0x584634,'bark','rod')
  for(let j=0;j<4;j++){
   const r=1.94-.27*j
   f.kit.shrub(...f.at(mid,base+1.44+j*.56,d),r*1.2,2.2,r*1.2,j%2?0x445638:0x334b38,j*1.2)
  }
 }
}

// Dress the smaller gardens with pairs of fluted urns or low hedges.
// Keep the cut through each turf plot clear all the way to the stoop.
function border(f:Front,door:number,kind:number,stone:number){
 for(const side of [-1,1]){
  const end=side===1?f.l-.63:.63
  const inner=door+side*(kind===2?2.36:1.94)
  if((end-inner)*side<0)continue
  const ground=f.h(inner,3.25)
  f.box(inner,ground+.05,3.25,.68,.35,.68,stone)
  f.tube(inner,ground+.215,3.25,.39,.22,iron,'metal','rod')
  f.tube(inner,ground+.414,3.25,.64,.31,iron,'metal','frustum')
  f.tube(inner,ground+.7,3.25,.69,.067,slate,'metal','rod')
  f.kit.shrub(...f.at(inner,ground+1,3.25),1,.83,1,0x52613b,side)
  const count=Math.ceil(Math.abs(end-inner)/.81)
  for(let i=0;i<count;i++){
   const u=inner+(end-inner)*(i+.5)/count,d=7.8+.22*Math.sin(i*2)
   f.kit.shrub(...f.at(u,f.h(u,d)+.38,d),1.42,1+Math.sin(i)*.21,1.6,i%3?0x42502d:0x616333,i)
  }
 }
}

function house(f:Front,b:Block,stone:number,door:number,kind:number){
 const style=b[1],count=Math.round(f.l/({0:2.15,1:2.48,2:3.26,12:2.65}[style]??2.65))
 const pitch=f.l/count,unit=(b[3]-b[2])/b[4]
 const width=pitch*(style===2?.75:style===1?.55:.49)
 const opening=unit*(style===2?.692:style===12?.615:style===1?.59:.6)
 const center=Math.floor((count-1)/2)
 f.trim(b[3]-.23,.11,.32,.29,stone)
 f.trim(b[3]+.012,.15,.17,.46,slate)
 for(let i=0;i<=count*2;i++)f.box(.17+i*(f.l-.34)/(count*2),b[3]-.46,.109,.168,.31,.27,stone)
 for(let i=0;i<count;i++){
  const u=(i+.5)*pitch
  for(let floor=0;floor<b[4];floor++){
   if(door&&!floor&&i===center)continue
   const y=b[2]+unit*(floor+.5)
   f.box(u,y-opening/2-.08,.087,width+.36,.147,.239,stone)
   f.box(u,y+opening/2+.1,.1,width+.4,.205,.247,stone)
   if(!floor||kind===2){
    for(const side of [-1,1])f.box(u+side*(width/2+.077),y,.028,.143,opening+.045,.116,stone)
    f.box(u,y+opening/2+.114,.188,.211,.32,.158,stone)
   }
  }
 }
 if(door)porch(f,(center+.5)*pitch,stone,door,kind===2,unit)
 if(b[0]===3055033||b[0]===3055034)garden(f,(center+.5)*pitch,12.6,stone)
 else if(door)border(f,(center+.5)*pitch,kind,stone)
}

// The narrow southeast belfry of 520 Clinton drops out of the broad
// roof segmentation. 2017 first returns rise from the nave at 41.62 m
// to a square shoulder at 51.8 m and a narrow peak at 57.99 m NAVD88.
const cx=1357,cz=942.3,angle=.144
const corner=(u:number,v:number):XZ=>[cx+u*Math.cos(angle)+v*Math.sin(angle),cz-u*Math.sin(angle)+v*Math.cos(angle)]
export function clintonSolids():Block[]{
 return [[-79601,14,32,58,1,0,0,[[...corner(-3.35,-3.35),...corner(3.35,-3.35),
  ...corner(3.35,3.35),...corner(-3.35,3.35)]],'',0]]
}
function belfry(k:Kit){
 const brick=0x866151,trim=0xb59d83
 k.box(cx,42.02,cz,6.1,20.12,6.1,brick,angle)
 for(const y of [39.2,45.35,51.72,52.08])k.box(cx,y,cz,6.51,.28,6.51,trim,angle)
 const corners=[corner(-3.05,3.05),corner(3.05,3.05),corner(3.05,-3.05),corner(-3.05,-3.05)]
 for(let i=0;i<4;i++){
  const f=k.face(corners[i],corners[(i+1)%4])
  for(const x of [.32,5.78])f.box(x,42.14,.098,.48,19.93,.38,brick)
  for(const x of [1.96,4.14]){
   f.box(x,48.33,.06,1.39,3.88,.13,0x242123)
   for(let j=0;j<14;j++)f.box(x,46.52+.253*j,.13,1.37,.104,.17,slate)
   for(const s of [-1,1]){
    f.box(x+s*.777,48.32,.11,.158,3.89,.26,trim)
    k.beam(f.at(x+s*.777,50.24,.11),f.at(x,50.91,.11),.171,trim,'matte','box',.26)
   }
  }
 }
 k.put('cone',cx,54.81,cz,6.73,5.4,6.73,0x455552,'metal')
 k.pole(cx,57.37,cz,.15,.62,brass)
}

// Tawny winter grass and low shrubs flank the Naval Cemetery meadow loop.
// Fixed drifts avoid the diagonal path and leave the drive at z=-863 open.
function meadow(materials:Finishes,height:HeightField){
 const k=new Kit(materials,height),rand=random(392)
 for(const [x,z,length] of [
  [1706,-882,4],[1709,-894,5],[1696,-870,3],[1682,-865,4],
  [1681,-884,5],[1671,-886,4],[1655,-899,6],[1650,-920,8],
  [1669,-937,5],[1686,-909,6],[1690,-923,5],[1702,-928,4],[1720,-945,5]
 ]){
  for(let j=-length;j<=length;j++){
   const a=x+j*.82,b=z+j*.26+rand()*1.6,y=height.at(a,b)
   const size=.72+rand()*.94
   k.shrub(a,y+size*.33,b,1.9,size,2.1,j%3?0x978045:0x646438,rand()*6)
   if(touch&&j%2)continue
   for(let t=0;t<5;t++){
    const xx=a+rand()-.5,zz=b+rand()-.5
    const top=y+size*(.63+rand()*.5)
    k.beam([xx,y,zz],[xx+.21,top,zz+.05],.023,0xa18852,'foliage','box')
    k.put('hedge',xx+.21,top,zz+.05,.09,.29,.09,0xd5b378,'foliage')
   }
  }
 }
 const lod=new T.LOD(),detail=k.flush('Naval Cemetery Landscape · winter meadow',false)
 lod.position.set(1688,6,-910)
 detail.position.copy(lod.position).negate()
 lod.addLevel(detail,0)
 lod.addLevel(new T.Group(),touch?165:255,.08)
 return lod
}

export function clintonFacades(materials:Finishes,height:HeightField,rows:Block[]){
 const group=new T.Group(),k=new Kit(materials,height)
 group.name='Clinton Hill · recessed fronts and belfry'
 const byBin=new Map(rows.filter(b=>b[9]&&b[8].endsWith(' CLINTON AVENUE')).map(b=>[b[0],b]))
 for(const [bin,edge,stone,door,kind] of houses){
  const b=byBin.get(bin)
  if(!b)continue
  const r=b[7][0],i=edge*2,j=(i+2)%r.length
  const f=k.face([r[j],r[j+1]],[r[i],r[i+1]])
  house(f,b,stone,door,kind)
 }
 const lod=new T.LOD()
 lod.position.set(1250,30,120)
 const detail=k.flush('Clinton Avenue · carved stone and colonnades')
 detail.position.copy(lod.position).negate()
 lod.addLevel(detail,0)
 lod.addLevel(new T.Group(),touch?300:425,.06)
 group.add(lod,meadow(materials,height))
 const tower=new Kit(materials,height)
 belfry(tower)
 group.add(tower.flush('Clinton Avenue · bell tower'))
 return group
}
