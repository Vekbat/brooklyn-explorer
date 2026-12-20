/** Original outdoor sculpture garden. World coordinates in metres. */
import * as T from 'three'
import {type HeightField,type Block,touch} from './data'
import {type Finishes,Kit,type XZ,random} from './kit'

const sites:XZ[]=[[1550,-37],[1576,19.6],[1635,23],[1677,-36]]
const iron=0x2d3839,ivory=0xd7cfb7,bronze=0x957054,oxide=0xb04929

export function gardenSolids(h:HeightField):Block[]{
 const plinths=sites.map<Block>(([x,z],i)=>{
  const y=h.at(x,z),r=i===1?2.45:1.94
  const ring=Array.from({length:12},(_,j)=>[x+r*Math.cos(j*Math.PI/6),z+r*Math.sin(j*Math.PI/6)]).flat()
  return [-86200-i,14,y-.4,y+6.7,1,0,0,[ring],'',1]
 })
 const y=h.at(1545,-76.8)
 plinths.push([-86204,14,y-.46,y+1.8,1,0,0,[[1547.2,-77.41,1542.78,-76.78,1542.9,-75.98,1547.32,-76.61]],'',1])
 return plinths
}

export function pratt(materials:Finishes,h:HeightField){
 const k=new Kit(materials,h)
 // Follow the grade across the quad. Leave the diagonal pedestrian paths open.
 for(const [i,[x,z]] of sites.entries()){
  const y=h.at(x,z),r=i===1?2.45:1.94
  k.pole(x,y-.42,z,r*2,.68,0x978b79,'matte','disc')
  k.pole(x,y+.26,z,r*2.02,.09,0xb3ada0,'matte','disc')
  if(i===0){
   // A folded fan of weathering steel around a narrow vertical slot.
   for(let j=-4;j<=4;j++){
    const a=j*.33,side=Math.sign(j)||1
    k.beam([x+Math.sin(a)*.78,y+.34,z+Math.cos(a)*.5],
     [x+side*(1.14+.26*Math.cos(a)),y+5.7-Math.abs(j)*.51,z+j*.43],
     .16,j%2?0xb84c2c:0x893824,'metal','box',.54)
   }
  }else if(i===1){
   k.pole(x,y+.33,z,.61,.85,iron)
   for(let j=-2;j<=2;j++){
    const q=new T.Quaternion().setFromEuler(new T.Euler(.14*j,.57*j,.29*j))
    k.put('ring',x,y+3.05,z,4.9,4.9,2.2,j%2?0xd97232:0xe6ac43,'metal',q)
   }
  }else if(i===2){
   for(let j=0;j<19;j++)k.box(x,y+.49+j*.285,z,3.22,.27,.87,j%2?0xbec4ae:ivory,j*.16,'matte')
  }else{
   for(const j of [-1,1]){
    k.beam([x-j*.8,y+.35,z],[x+j*.9,y+5.49,z+j*.84],.43,iron,'metal','box',.65)
    k.put('ball',x+j*.9,y+5.9,z+j*.84,1.2,1.2,1.2,j>0?bronze:oxide,'metal')
   }
  }
  const f=k.face([x-1,z+r+.18],[x+1,z+r+.18])
  f.box(1,y+.47,0,.09,1.14,.09,iron)
  f.box(1,y+.94,0,.56,.3,.075,bronze)
  for(let j=0;j<3;j++)f.box(.95,y+1.02-j*.065,.04,.32-.04*j,.021,.01,ivory)
 }
 // Raised planted beds sit outside the diagonal crossing. Model in
 // short sections so the stone coping stays flush with the sloping quad.
 const rand=random(3511)
 for(const [a,b] of [
  [[1542,-41],[1544,-31]],[[1545,-19],[1547,-8]],
  [[1575,10],[1595,16]],[[1575,29],[1589,27]],
  [[1616,38],[1639,37]],[[1656,18],[1658,34]],[[1660,-54],[1662,-34]]
 ] as [XZ,XZ][]){
  const f=k.face(a,b),n=Math.ceil(f.l/1.6),w=f.l/n
  for(let j=0;j<n;j++){
   const u=(j+.5)*w,y=f.h(u)
   f.box(u,y-.04,0,w+.012,.43,1.48,0x91897a)
   f.box(u,y+.178,0,w,.06,1.25,0x534435)
   for(const d of [-.65,.65])f.box(u,y+.25,d,w+.015,.14,.16,0xb4ad9a)
   for(let h=0;h<2;h++){
    const [x,z]=f.xz(u+(h-.5)*.72,(rand()-.5)*.44)
    k.shrub(x,y+.52,z,1.15,.69+rand()*.43,1.16,rand()>.48?0x505b32:0x657040,rand()*6)
   }
   if(j%8===3){
    f.tube(u,y+.22,0,.09,2.73,iron)
    f.box(u,y+2.97,0,.38,.13,.38,iron)
    f.box(u,y+2.84,0,.31,.16,.31,0xffce89,'dusk')
    materials.lanterns.push(f.xz(u))
   }
  }
 }
 // Park seats, timber slats and cast side frames along the garden walks.
 for(const [x,z] of [[1546,-43],[1548,-14],[1576,31],[1581,30],[1659,16],[1665,16],[1682,-21]]){
  const f=k.face([x,z],[x+2.1,z-.31]),y=f.h(1)
  for(const u of [.21,1.89]){
   f.box(u,y+.19,0,.085,.57,.57,iron)
   f.box(u,y+.57,-.23,.09,.7,.09,iron)
  }
  for(let j=0;j<5;j++)f.box(1.05,y+.47,j*.112-.19,2.1,.068,.094,0x906341)
  for(let j=0;j<3;j++)f.box(1.05,y+.64+j*.12,-.19,2.1,.098,.061,0x9e714d)
 }
 // Low winter planting frames the sculptures but leaves the diagonal
 // paths and the approach from Ryerson Street clear.
 for(const [x,z,r] of [[1549,-73,1.5],[1545,-59,2.1],[1556,-14,1.55],[1557,24,1.72],
  [1596,3,1.65],[1599,37,1.7],[1603,38,2.35],[1634,12,1.4],[1662,24,2.2],
  [1667,-49,1.9],[1682,-42,1.65],[1678,-12,2.3]]){
  const y=h.at(x,z)
  k.pole(x,y-.25,z,.16,r,0x574133,'bark','rod')
  for(let i=0;i<5;i++){
   const d=r*(1.29-i*.197)
   k.put('hedge',x,y+r*(.46+i*.325),z,d,r*.87,d,0x334636,'foliage',i*2.25)
   if(!touch||i%2===0)k.shrub(x,y+r*(.46+i*.325),z,d*1.22,r,d*1.22,0x4b5c39,i*2.25)
  }
 }
 // Open steel frame on a limestone sill. Both approaches get a face
 // without a second lettering texture or a mirrored inscription.
 const a:XZ=[1547.2,-77],b:XZ=[1542.9,-76.39]
 const sign=k.face(a,b),back=k.face(b,a),mid=sign.l/2,y=sign.h(mid)
 sign.trim(y-.1,0,.61,.77,0xa89376)
 sign.trim(y+.22,0,.102,.86,ivory)
 for(const u of [.26,sign.l-.26]){
  sign.box(u,y+.98,0,.12,1.54,.18,bronze,'metal')
  sign.box(u,y+.34,0,.24,.155,.3,iron)
 }
 sign.box(mid,y+1.24,0,sign.l-.73,.89,.16,iron)
 sign.box(mid,y+1.71,0,sign.l-.44,.065,.23,bronze,'metal')
 sign.box(mid,y+.81,0,sign.l-.69,.042,.18,oxide)
 const label=k.text(sign,mid,y+1.25,.09,3.44,.53,'PRATT   /   SCULPTURE GARDEN','#fff1cd',null,'600 104px Arial')
 const reverse=label.clone()
 reverse.position.set(...back.at(mid,y+1.25,.09));reverse.rotation.y=back.yaw
 k.group.add(reverse)
 for(const side of [-1,1])for(let j=0;j<7;j++){
  const [x,z]=sign.xz(.32+j*.61,side*(.62+.15*rand()))
  k.shrub(x,h.at(x,z)+.26,z,.94,.66+rand()*.33,.89,j%3?0x53613b:0x7d7a42,rand()*6)
 }
 const g=k.flush('Clinton Hill · Pratt sculpture garden')
 const lod=new T.LOD()
 lod.position.set(1610,17,0)
 g.position.copy(lod.position).negate()
 lod.addLevel(g,0);lod.addLevel(new T.Group(),touch?250:390,.08)
 return lod
}
