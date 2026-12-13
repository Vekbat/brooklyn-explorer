import plaza from '../data/plaza.json'
/** Local reconstruction around the plaza. March 2024 plan and available DBP footage.
 * All café furniture, sparse winter planting and temporary works are interpreted. */
import * as T from 'three'
import {Kit,Finishes,Front,random,XZ} from './kit'
import {HeightField} from './data'
const zinc=0x929692,ash=0xbab4a6,steel=0x454d4c,earth=0x47372d,cedar=0x856a43
const yAxis=new T.Vector3(0,1,0)
const cityGreen=0x154c3c
function seats(k:Kit,x:number,z:number,rx:number,rz:number,start:number,arc:number,ang:number){
 const n=Math.ceil(Math.abs(arc)*Math.max(rx,rz)/.47)
 const f=k.face([x,z],[x+Math.cos(ang),z+Math.sin(ang)])
 const p=(i:number)=>{const a=start+arc*i/n;return f.xz(rx*Math.cos(a),rz*Math.sin(a))}
 for(let j=0;j<n;j++){
  const face=k.face(p(j),p(j+1)),h=face.h(face.l/2)
  face.box(face.l/2,h+.201,0,face.l+.084,.445,.706,0xa49e90)
  face.box(face.l/2,h+.428,0,face.l+.106,.091,.826,ash)
  if(j%4===0){
   const metal=0x706d68
   for(const d of [-.211,.211])face.tube(0,h+.44,d,.033,.151,metal,'metal')
   k.beam(face.at(0,h+.587,-.211),face.at(0,h+.587,.211),.036,metal)
  }
 }
}
function plant(k:Kit,x:number,z:number,r:number,seed:number){
 const rng=random(seed),y=k.terrain.at(x,z)
 k.pole(x,y-.08,z,r*.91,.19,0x595044,'matte','tube')
 k.pole(x,y+.064,z,r,.64,0xc2b6a2,'matte','frustum')
 k.pole(x,y+.68,z,.87*r,.096,0xb7b1a9,'matte','tube')
 k.pole(x,y+.765,z,.76*r,.022,earth,'matte','tube')
 for(let i=0;i<42;i++){
  const a=rng()*6.28,dist=rng()*r*.361
  const u=x+Math.cos(a)*dist,v=z+Math.sin(a)*dist
  const h=rng()*.34+.156
  const c=[0x4f6337,0x42572d,0x525e32,0x4e4832,0x605b3b][i%5]
  k.shrub(u,y+.805+h*.29,v,.187,h,.165,c,a)
  if(i%3===2){
   const top=y+1.05+rng()*.248
   k.beam([u,y+.78,v],[u+.1,top,v+.1],.014,0x6e6545,'matte','box')
   k.put('hedge',u+.10,top,v+.1,.08,.066,.084,[0x9d3730,0xa44d32,0xb6955e][i%3], 'foliage',a)
  }
 }
}
function bistro(k:Kit,x:number,z:number,angle:number,shade:number){
 const y=k.terrain.at(x,z)
 const iron=0x333d42,chair=0x397786
 k.pole(x,y,z,.367,.049,iron)
 k.pole(x,y+.04,z,.064,.661,iron)
 k.pole(x,y+.708,z,.726,.05,0x458694,'metal','tube')
 for(const a of [angle,angle+2.713]){
  const dx=Math.cos(a),dz=Math.sin(a)
  const f=k.face([x+dx*.713,z+dz*.713],[x+dx*.713+dz,z+dz*.713-dx])
  const yy=f.h(0)
  for(const dir of [-1,1]){
   const l=dir*.187
   k.beam(f.at(l,yy,.193),f.at(l,yy+.476,-.169),.028,iron,'metal','box')
   k.beam(f.at(l,yy,-.19),f.at(l,yy+.868,.26),.025,chair,'metal','box')
  }
  for(let i=0;i<5;i++)f.box(0,yy+.472,-.172+i*.086,.417,.025,.073,chair,'metal')
  for(let i=0;i<3;i++)f.box(0,yy+.681+i*.075,.175+i*.044,.427,.061,.037,chair,'metal')
 }
 if(!shade)return
 const azure=0x237aa4
 k.pole(x,y+.715,z,.04,1.97,zinc)
 if(shade===1){
  k.pole(x,y+2.244,z,2.536,.413,azure,'matte','cone')
  for(let j=0;j<8;j++){
   const a=j*Math.PI*.25
   k.beam([x,y+2.625,z],[x+1.254*Math.sin(a),y+2.23,z+1.254*Math.cos(a)],.024,0x1b546c,'matte','box')
  }
 }else{
  k.pole(x,y+1.47,z,.31,1.24,azure,'matte','taper')
  k.pole(x,y+1.838,z,.249,.096,0x144e6a,'matte','tube')
 }
 k.pole(x,y+2.615,z,.075,.135,0x272e2f,'metal')
}
export function albee(k:Kit){
 // Raised garden circles and cast stone curves. Positions measured in the plaza ortho.
 for(const [x,z,rx,rz] of plaza.gardens){
  const y=k.terrain.at(x,z)
  k.put('disc',x,y+.025,z,rx*2.095,.186,rz*2.15,0xa69b83)
  k.put('disc',x,y+.127,z,rx*2,.083,rz*2,earth)
  const rand=random(1386+Math.round(x*10))
  for(let i=0;i<38;i++){
   const a=rand()*6.28,d=.843+rand()*.107
   const px=x+Math.cos(a)*rx*d,pz=z+Math.sin(a)*rz*d
   k.shrub(px,y+.216,pz,.43,rand()*.45+.17,.46,[0x555630,0x383c24,0x354526,0x544332][i%4],a)
  }
 }
 for(const [x,z,rx,rz,start,arc,ang] of plaza.seats)seats(k,x,z,rx,rz,start,arc,ang)
 for(const [u,x,z] of plaza.planters){
   plant(k,x,z,.787+(u%3)*.146,u*117)
 }
 for(const [x,z,a,s] of plaza.cafes){
  bistro(k,x,z,a,s)
 }
 const f=k.face([-6.78,120.16],[-.51,123.62])
 const h=f.h(.3)
 f.box(0,h+.467,0,3.99,.841,1.35,0x6d706a)
 f.box(0,h+.871,0,4.07,.084,1.426,0xa19d92)
 for(let j=0;j<=23;j++)f.box(-1.92+j*.167,h+.475,.69,.153,.81,.045,cedar)
 const rng=random(329)
 for(let i=0;i<80;i++)k.shrub(...f.at(3.82*(rng()-.5),h+.981,(rng()-.5)*1.19),.39,.27+.31*rng(),.287,i%3===0?0x627447:0x425332,6.28*rng())
}
function shed(f:Front,depth:number,top:number){
 const k=f.kit
 const n=Math.ceil(f.l/3.025)
 const l=f.l/n
 f.trim(top-.279,depth*.5,.173,depth+.08,0x63564a)
 f.trim(top-.041,depth*.5,.136,depth+.085,0x353630)
 for(const d of [depth-.37,1.93]){
  f.trim(top-.439,d,.235,.191,0x393b37,'metal')
  for(let j=0;j<=n;j++){
   const u=l*j,h=f.h(u,d)
   f.tube(u,h-.047,d,.084,top-h-.226,zinc,'metal','rod')
   f.box(u,h+.04,d,.32,.11,.23,0x897457)
   f.tube(u,h+.115,d,.122,.166,steel,'metal','rod')
   f.box(u,top-.309,d,.132,.341,.163,steel,'metal')
   if(j<n&&d>2.5){
    const s=j%2?1:-1,x=s>0?u:u+l
    k.beam(f.at(x,top-1.71,d+.051),f.at(x+1.142*s,top-.441,d+.051),.053,zinc)
   }
  }
 }
 for(let j=0;j<n;j++){
  f.box((j+.5)*l,top+.602,depth+.045,l-.016,1.234,.09,cityGreen)
  f.box(j*l,top+.602,depth+.1,.04,1.238,.06,0x092f23)
  f.box(j*l,top-.383,depth*.5,.165,.199,depth+.11,0x43392d)
  if(j%2===0)f.box(l*(j+.5),top-.423,depth*.617,.948,.071,.159,0xffdfa5,'lit')
 }
 for(const h of [-.06,1.18])f.trim(top+h,depth+.119,.087,.096,0x0b392e)
}
export function temporary(palette:Finishes,terrain:HeightField){
 const k=new Kit(palette,terrain)
 // Shown at the bank façade in DBP's 2026 update. Extent is approximate.
 shed(k.face([8.04,87.1],[15.63,102.72]),5.65,16.63)
 shed(k.face([10.04,100.94],[72.64,104.1]),4.26,16.63)
 shed(k.face([29.22,58.62],[9.2,90.321]),3.73,16.63)
 return k.flush('Temporary sidewalk shed')
}
