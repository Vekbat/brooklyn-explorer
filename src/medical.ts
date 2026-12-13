/** The public forecourt at DeKalb Avenue. Layout follows the 2024 orthophoto.
 * Architectural dimensions are estimates. See docs/ROOFLINES.md. */
import * as T from 'three'
import {Finishes,Kit,Front,random,type XZ} from './kit'
import {type Block,type HeightField,touch} from './data'
import type {Tree} from './trees'
const stone=0xc5bdb3,dark=0x313a3f,alum=0x969da1,brick=0x845548,frame=0x403e39,light=0xe0ddd4
const center:XZ=[426.42,87.8]
const ring=(r:number,a:number):XZ=>[center[0]+r*Math.cos(a),center[1]+r*Math.sin(a)]
export const campusTrees:Tree[]=[
 [418.27,97.84,12,0,0,1549],[421.33,105.3,11,0,0,2473],[433.71,102.8,14,0,0,2762],
 [429.15,88.27,9,0,0,2753],[435.01,110.12,9,0,0,2731],[421.98,109.02,8,0,0,502],
 [410.33,99.52,14,0,0,8416],[407.59,87.62,15,0,0,1301],[444.2,98.88,9,0,0,4403],
 [402.9,107.63,18,0,0,1799],[412.28,111.3,9,0,0,7841]
]
export function campusBarriers():Block[]{
 const island=Array.from({length:36},(_,i)=>ring(7.76,Math.PI*i/18)).flat()
 const west=(u:number,d:number)=>[513.33+u*.14533-d*.98938,148.92+u*.98938+d*.14533]
 const iron=[...west(0,0),...west(0,1.355),...west(137.53,1.355),...west(137.53,0)]
 return [[-18401,14,12,14.51,1,0,0,[island],'',1],[-18402,14,10,14.91,1,0,0,[iron],'',1]]
}
function glazedPavilion(k:Kit){
 const f=k.face([449.82,111.85],[475.75,109.09])
 const h=11.65,y=17.14,L=f.l
 f.box(L*.5,h+1.67,.157,L,3.76,.404,0x263431,'glass')
 const panel=L/17
 for(let i=0;i<=17;i++){
  const u=i*panel
  f.box(u,h+1.781,.385,.082,3.79,.131,0x383d40,'metal')
  f.box(u,h+1.782,.451,.026,3.78,.018,0xafa9a1,'metal')
  if(i===17)continue
  f.box(u+panel*.5,h+3.19,.381,panel-.074,.032,.091,0xbab7b3,'metal')
  f.box(u+panel*.5,h+3.49,.375,panel-.08,.034,.058,0xe7d295,'lit')
  f.box(u+panel*.5,h+.134,.385,panel-.087,.136,.131,stone)
 }
 for(const a of [.82,10.88,14.28,20.64,24.81]){
  f.box(a,h+1.714,.581,.47,3.944,.671,0xc1c0b9)
  f.box(a+.2,h+1.71,.931,.03,3.68,.035,0x767670,'metal')
 }
 f.trim(16.056,.49,2.079,1.793,dark)
 for(let i=0;i<17;i++){
  f.box((i+.5)*panel,16.454,1.403,panel-.047,1.134,.119,i%2?0xcbc9c1:0xdad7cd,'metal')
  f.box((i+.5)*panel,15.433,1.386,panel-.022,.768,.152,0xc2c1bc)
 }
 f.trim(y-.052,.53,.144,2.035,0x8b9194,'metal')
 f.trim(15.76,1.422,.14,.243,alum,'metal')
 f.trim(15.083,.563,.147,1.578,light)
 f.box(9.43,14.783,2.471,8.164,.341,4.096,0xcdcdc9)
 f.box(9.43,14.953,2.431,8.363,.105,4.238,alum,'metal')
 for(const u of [6.247,12.61]){
  f.box(u,13.176,3.915,.172,3.44,.229,alum,'metal')
  f.box(u,13.101,1.414,.219,3.226,1.976,stone)
 }
 for(let i=0;i<6;i++){
  const u=6.66+i*1.083
  f.box(u,h+1.43,2.167,1.087,2.965,.102,0x384548,'glass')
  f.box(u-.51,h+1.435,2.247,.087,2.87,.087,alum,'metal')
  for(const p of [.086,1.119,2.622])f.box(u,h+p,2.251,1.092,.062,.08,light)
 }
 k.text(f,8.211,15.365,1.494,5.856,.684,'EMERGENCY','#b61623',null,'800 123px Arial',3)
 for(const [w,z] of [[.614,.174],[.174,.614]])f.box(4.764,15.387,1.531,w,z,.12,0xc02328)
 for(let i=0;i<11;i++){
  const x=1.268+i*2.343
  if(x>7.4&&x<12.12)continue
  const g=f.h(x,5.77)
  f.tube(x,g-.05,5.77,.219,1.12,0x9c9ea0,'metal','tube')
  f.tube(x,g+1.041,5.77,.231,.036,light,'metal','tube')
 }
 // The eastern bay spans a recessed opening, in line with the 2024 roof.
 f.box(32.393,16.986,-4.426,12.67,1.418,11.45,0xccc9bc)
 f.box(32.396,17.73,-4.424,12.795,.073,11.62,alum,'metal')
 f.box(32.392,16.211,.477,12.642,.534,1.88,alum)
 f.box(38.262,14.395,.212,.918,5.943,1.551,0xccc7bc)
 k.text(f,31.012,16.446,1.469,4.901,.503,'AMBULANCE','#bb1b28',null,'800 115px Arial',4)
 for(let x=27;x<38;x+=1.25)f.box(x,16.953,1.316,.024,1.39,.056,0x6d7071,'metal')
}

function masonry(f:Front,n:number){
 const bottom=10.068,top=22.42,w=f.l/n
 f.trim((bottom+top)*.5,.169,top-bottom+.1,.424,brick)
 f.trim(bottom+1,.288,2.16,.384,0x966853)
 for(const ne of [bottom+.49,14.83,18.33,21.82,22.391]){
  f.trim(ne,.454,.157,.278,0xb5a997)
  f.trim(ne-.159,.428,.104,.227,0x563d34)
 }
 for(let i=0;i<n;i++){
  const x=w*(i+.5)
  for(const y of [12.267,16.484,20.22]){
   const tall=y<13?2.121:1.962
   f.box(x,y,.426,1.374,tall+.246,.193,0x563e36)
   f.box(x,y,.558,1.216,tall,.084,0x222d31,'glass')
   f.box(x,y,.609,.061,tall,.068,frame,'metal')
   f.box(x,y+.291,.614,1.216,.058,.073,frame,'metal')
   f.box(x,y-tall/2-.067,.601,1.46,.129,.369,stone)
   f.box(x,y+tall/2+.132,.522,1.597,.198,.271,0x946953)
  }
 }
}
function approach(k:Kit){
 const f=k.face([379.42,109.51],[393.68,107.99])
 masonry(f,5)
 masonry(k.face([393.68,107.99],[392.39,95.84]),4)
 // This edge ends at a lower wing. The blue wayfinding gantry is at DeKalb.
 masonry(k.face([402.65,94.75],[400.51,74.64]),6)
 const h=14.02
 for(const u of [14.78,30.56]){
  const base=f.h(u,.148)
  f.box(u,(h+base)*.5,.148,1.054,h-base+.61,1.297,brick)
  f.box(u,h-.277,.148,1.212,.207,1.404,stone)
 }
 f.box(22.71,h+1.101,.183,17.421,2.266,1.107,0x263f6b)
 f.box(22.71,h+.296,.744,17.391,.661,.102,0xe3e2d9)
 f.box(22.71,h+2.291,.223,17.626,.119,1.36,light)
 k.text(f,22.6,h+1.48,.755,12.268,1.173,'The Brooklyn Hospital Center','#eef3ee',null,'600 102px Georgia',3)
 k.text(f,22.56,h+.296,.812,5.195,.496,'MAIN ENTRANCE','#132944',null,'600 121px Arial')
 for(const u of [17.028,28.33])k.text(f,u,h+.296,.821,4.13,.501,'EMERGENCY','#ffffff','#a7212d','700 110px Arial')
 // Recessed center below the existing taller building wings.
 const north=k.face([410.66,63.99],[444.32,60.25])
 for(let i=0;i<10;i++){
  const u=2.011+3.259*i
  north.box(u,24.09,.331,3.28,9.019,.975,0x6a493e)
  north.box(u,23.622,.836,2.87,5.27,.096,0x252b30,'glass')
  north.box(u,24.75,.933,2.881,.084,.116,0x675249,'metal')
 }
 north.box(16.451,28.05,.832,32.71,.55,.323,0x978878)
 k.text(north,17.734,27.061,1.1,14.66,1.265,'The Brooklyn Hospital Center','#ffffff',null,'italic 115px Georgia',3)
}
function island(k:Kit){
 const rand=random(86)
 const y=14.097
 k.pole(center[0],12.057,center[1],15.568,2.049,0x5f4934,'matte','disc')
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24,b=a+Math.PI/24
  const f=k.face(ring(7.76,b),ring(7.76,a))
  const ground=f.h(.4,.2)
  f.box(f.l*.5,(ground+y)*.5-.089,0,f.l+.025,y-ground+.311,.19,0x985e49)
  f.trim(y+.082,0,.159,.422,0xb49279)
  if(i>24&&i<44)continue
  f.box(f.l*.5,y+.217,0,f.l-.011,.184,.373,0x934f3a)
  f.trim(y+.347,0,.128,.41,0xc0846c)
 }
 for(let i=0;i<87;i++){
  const theta=rand()*Math.PI*2
  const [x,z]=ring(1.48+Math.sqrt(rand())*5.34,theta)
  k.put('hedge',x,y+.281,z,1.481,.305+.791*rand(),1.3,[0x414627,0x424d28,0x384126,0x504e33][i%4],'foliage',theta)
 }
 k.pole(429.15,y,88.27,4.213,.297,0xb17f64,'matte','disc')
 k.pole(429.15,y+.274,88.27,3.832,.042,0x624931,'matte','disc')
}
export function medical(palette:Finishes,height:HeightField){
 const k=new Kit(palette,height)
 glazedPavilion(k);approach(k);island(k)
 const lod=new T.LOD()
 lod.name='DeKalb Avenue public frontage'
 lod.position.set(426,17,91)
 const detail=k.flush('The Brooklyn Hospital Center · street and circular drive')
 detail.position.copy(lod.position).multiplyScalar(-1)
 lod.addLevel(detail,0);lod.addLevel(new T.Group(),touch?242:330,.081)
 return lod
}
