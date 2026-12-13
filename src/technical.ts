/** The stone and bronze Fort Greene Place frontage. Dimensions are estimates
 * within the west face of BIN 3058752, see docs/ROOFLINES.md. */
import * as T from 'three'
import {Kit,type Front,type Finishes} from './kit'
import {type HeightField,touch} from './data'
const buff=0xb6aa96,ashlar=0xc8bdaa,cream=0xd6c9b3,dress=0x968979
const bronze=0x745136,edge=0xa38153,shadow=0x372f2c,rail=0x292c2a,glass=0x182420
const axes=new T.Vector3(0,1,0)
function bronzeDoor(f:Front,x:number,y:number,width:number,n:number,high:number,d=.66){
 const k=f.kit,half=width/2,head=high-.243*width
 const top=(u:number)=>y+high-width*(.115*Math.abs(u)+.128*u*u)
 f.box(x,y+head*.5,d,width+.07,head+.15,.098,shadow)
 const count=n*4,step=width/count
 for(let i=0;i<count;i++){
  const s=i*2/count-1,t=s+2/count,c=step*(i+.5)+x-half
  const p=(a:number,h:number,z:number)=>f.at(x+half*a,top(a)+h,d+z)
  const h=top((s+t)*.5)-y
  f.box(c,y+(h+2.64)*.5,d+.055,step+.002,h-2.64,.064,glass,'glass')
  k.beam(p(s,.18,.146),p(t,.18,.146),.326,dress,'matte','box',.308)
  k.beam(p(s,.238,.238),p(t,.238,.238),.164,cream,'matte','box',.133)
  k.beam(p(s,.016,.143),p(t,.016,.143),.10,bronze,'metal','box',.106)
  if(i){
   f.box(c-step*.5,y+(top(s)-y+2.811)*.5,d+.137,.034,top(s)-y-2.838,.057,edge,'metal')
  }
  if(n>2&&!touch){
   const lower=p(s,-.689,.183),peak=p((s+t)*.5,-.426,.184)
   k.beam(lower,peak,.029,edge,'metal')
   k.beam(peak,p(t,-.689,.183),.029,edge,'metal')
  }
 }
 f.box(x,y+2.76,d+.123,width+.084,.134,.193,bronze,'metal')
 if(n>1){
  f.box(x,y+3.396,d+.168,width+.081,.123,.224,bronze,'metal')
  f.box(x,y+3.484,d+.191,width+.032,.051,.189,edge,'metal')
 }
 for(let j=0;j<n;j++){
  const size=width/n,u=x-half+size*(j+.5)
  for(const s of [-1,1]){
   const v=u+s*size*.25
   f.box(v,y+1.41,d+.131,size*.5-.025,2.656,.074,bronze,'metal')
   f.box(v,y+.189,d+.184,size*.5-.044,.177,.045,0x608378,'metal')
   f.box(v,y+1.974,d+.176,size*.354,.764,.03,0x111917,'glass')
   if(!touch){
    f.box(v,y+1.067,d+.179,size*.36,.645,.048,0x573c2a,'metal')
    f.box(v,y+1.076,d+.207,size*.295,.528,.043,0x735135)
    f.box(v-s*.159,y+1.16,d+.254,.041,.347,.043,edge,'metal')
    f.box(v,y+1.456,d+.196,size*.459,.056,.079,edge,'metal')
   }
  }
  const u0=j*2/n-1
  if(j)f.box(u-size/2,y+(top(u0)-y+2.72)*.5,d+.166,.124,top(u0)-y-2.724,.132,bronze,'metal')
 }
 for(const s of [-1,1]){
  const u=x+s*(half+.17)
  f.box(u,y+head*.5,d+.131,.33,head+.187,.231,ashlar)
  f.box(u,y+head*.5,d+.282,.088,head+.179,.1,cream)
  f.box(u,y+head-.01,d+.156,.467,.185,.441,cream)
  f.box(u,y+.413,d+.198,.397,.899,.38,dress)
 }
 f.box(x,y+high-.197,d+.237,.516,.088,.346,0xb9a275,'metal')
 f.box(x,y+high-.244,d+.24,.342,.032,.212,0xfed494,'lit')
}
function roundel(f:Front,x:number,y:number,r:number){
 const q=new T.Quaternion().setFromAxisAngle(axes,f.yaw)
 q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI*.5))
 const k=f.kit
 k.put('disc',...f.at(x,y,.73),r*2,.203,r*2,dress,'matte',q)
 k.put('ring',...f.at(x,y,.849),r*1.915,r*1.915,.977,cream,'matte',f.yaw)
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5
  k.beam(f.at(x+.21*r*Math.sin(a),y+.21*r*Math.cos(a),.857),f.at(x+.704*r*Math.sin(a),y+.704*r*Math.cos(a),.86),.062,buff)
 }
 k.put('disc',...f.at(x,y,.863),r*.92,.071,r*.89,ashlar,'matte',q)
}

function ironwork(f:Front,lo:number,hi:number){
 const n=Math.ceil((hi-lo)/1.954),w=(hi-lo)/n,d=1.355
 for(let i=0;i<n;i++){
  const u=lo+w*i,y=f.h(u,d),next=f.h(u+w,d)
  f.box(u,y+.968,d,.079,2.13,.079,rail,'metal')
  f.box(u,y+1.979,d,.13,.142,.13,0x373730,'metal')
  for(const l of [.167,1.56,1.862])f.kit.beam(f.at(u,y+l,d),f.at(u+w,next+l,d),.053,rail,'metal','box',.064)
  const div=touch?8:12
  for(let j=1;j<div;j++)f.box(u+w*j/div,y+.92+(next-y)*j/div,d,.024,1.993,.025,rail,'metal')
 }
 f.box(hi,f.h(hi,d)+.992,d,.083,2.113,.083,rail,'metal')
}
export function technicalEntry(materials:Finishes,height:HeightField){
 const k=new Kit(materials,height)
 const f=k.face([513.33,148.92],[533.32,285.01])
 const center=75.73,y=f.h(center,1.18),top=y+8.574
 f.trim((10.39+top)*.5,.31,top-10.39,.277,buff)
 f.trim(top,.36,.222,.455,dress)
 f.trim(top-.274,.38,.316,.494,ashlar)
 f.trim(top-.131,.41,.117,.531,cream)
 f.trim(y+3.04,.39,.131,.288,cream)
 for(let j=0;j<18;j++)f.trim(top-.526-j*.498,.445,.019,.027,0xa79a84)
 for(let j=0;j<6;j++)f.trim(y+1.924-j*.529,.449,.024,.049,dress)
 for(let j=0;j<f.l/.368;j++)f.box(j*.368,top-.349,.51,.117,.196,.148,0xb8a891)
 const portals=[8.25,center,127.84]
 for(let j=0;j<52;j++){
  const u=f.l*(j+.5)/52
  if(portals.some(v=>Math.abs(v-u)<(v===center?9.8:3.53)))continue
  const w=j%5===0?1.307:1.756
  const ground=f.h(u,1.28)
  for(const [h,hi] of [[ground+.381,y+2.416],[y+3.506,top-1.073]]){
   if(hi-h<.418)continue
   const cy=(h+hi)*.5
   f.box(u,cy,.452,w+.289,hi-h+.195,.113,cream)
   f.box(u,cy,.524,w+.089,hi-h+.084,.095,shadow)
   f.box(u,cy,.578,w,hi-h,.064,glass,'glass')
   f.box(u,h-.067,.519,w+.332,.118,.39,ashlar)
   f.box(u,cy,.63,.046,hi-h,.077,steel,'metal')
   for(let l=1;l<4;l++)f.box(u,h+l*(hi-h)/4,.631,w,.046,.068,steel,'metal')
  }
 }
 for(const x of [portals[0],portals[2]]){
  const y=f.h(x,1)
  f.box(x,(top+y)/2-.36,.501,6.654,top-y+.724,.305,ashlar)
  bronzeDoor(f,x,y,3.72,3,6.31)
  for(const s of [-1,1])roundel(f,x+s*1.312,y+6.982,.324)
 }
 f.box(center,y+4.132,.482,18.36,9.416,.323,ashlar)
 for(let i=0;i<17;i++)f.box(center,y+.423+i*.499,.646,18.28,.019,.021,0xae9e86)
 bronzeDoor(f,center,y,6.19,5,6.24)
 for(const side of [-1,1]){
  const u=center+side*6.823
  bronzeDoor(f,u,y,2.12,2,4.528)
  roundel(f,u,y+6.37,.825)
  const x=center+side*4.262
  f.box(x,y+4.56,.688,1.582,9.658,.36,buff)
  f.box(x,y+4.265,.828,1.332,8.717,.305,ashlar)
  for(const l of [.482,.76,6.239,6.411])f.box(x,y+l,.865,1.684,.151,.568,dress)
  for(const s of [-1,1]){
   f.box(x+.57*s,y+8.934,.943,.112,5.231,.292,cream)
   k.beam(f.at(x+.638*s,y+9.541,1.074),f.at(x,y+10.31,1.074),.159,cream,'matte','box',.24)
   k.beam(f.at(x+.449*s,y+9.485,1.014),f.at(x,y+10.02,1.014),.086,dress,'matte','box',.157)
  }
  f.tube(x,y+6.562,1.15,.347,2.95,buff,'matte','tube')
  f.box(x,y+8.962,1.154,.546,.518,.317,dress)
  f.box(u,y+.05,1.06,2.714,.242,1.22,0x9d9589)
 }
 f.box(center,y+.042,1.046,7.471,.231,1.366,dress)
 f.box(center,y+7.91,.802,6.739,.774,.174,dress)
 f.box(center,y+7.931,.895,6.628,.592,.043,ashlar)
 k.text(f,center,y+7.936,.932,6.341,.443,'BROOKLYN TECHNICAL HIGH SCHOOL','#857968',null,'600 110px Georgia',6)
 for(const [a,b] of [[.56,5.86],[10.61,center-8.064],[center-5.52,center-3.81],[center+3.81,center+5.52],[center+8.06,125.54],[130.25,137.06]])ironwork(f,a,b)
 const lod=new T.LOD()
 lod.name='Fort Greene Place bronze and limestone'
 lod.position.set(...f.at(center,21))
 const detail=k.flush('Brooklyn Technical High School · Fort Greene Place')
 detail.position.copy(lod.position).multiplyScalar(-1)
 lod.addLevel(detail,0);lod.addLevel(new T.Group(),touch?176:266,.086)
 return lod
}
const steel=0x59584e
