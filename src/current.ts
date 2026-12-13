/** Exterior site details reconstructed from sources in docs/SOURCES.md and data/changes.json. */
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Finishes,Kit} from './kit'

const dark=0x23272a,iron=0x56585b,aluminum=0x929697

function face(k:Kit,row:Block,i:number){
 const r=row[7][0],j=i*2,u=(j+2)%r.length
 return k.face([r[u],r[u+1]],[r[j],r[j+1]])
}
function livingston(k:Kit,rows:Block[]){
 // The long Livingston elevation and chamfered Flatbush corner share an
 // alternating rhythm of inset black steel bays and projecting light balconies.
 const tiers=rows.filter(b=>b[0]===3335900)
 for(const [t,row] of tiers.entries()){
  const b=row[2],h=row[3],rise=t?0:5.2,lo=b+rise
  if(t>1){
   const r=face(k,row,0)
   for(let i=0;i<10;i++)r.trim(b+.34+i*.234,.13,.094,.23,iron,'metal')
   for(let i=1;i<=8;i++)r.box(i*r.l/9,b+1.37,.14,.12,2.78,.18,0x363637,'metal')
   continue
  }
  for(let j=0;j<5;j++){
   const f=face(k,row,j)
   const count=row[4]-(t?0:1)
   const floor=(h-lo)/count,cols=Math.max(2,Math.round(f.l/1.54)),size=f.l/cols
   const bay=(first:number,width:number)=>[(first+width*.5)*size,width*size-.28]
   const balconies=j===0?(t?[[0,2],[5,3],[11,3],[17,3],[23,1],[26,3]]:
    [[0,3],[5,1.5],[7,1.5],[12,1.5],[17,4],[24,1.5],[26,1.5],[31,1.5],[34,1.5],[38,2]]):
    j===1?[[0,1.5],[cols-2,2]]:j===2?[[0,2],[cols-2,2]]:j===4?[[cols-2,2]]:[]
   f.trim(h+.055,.114,.208,.31,iron,'metal')
   for(let a=0;a<=cols;a+=t?2:1){
    const heavy=a%3===0||a===cols
    f.box(size*a,(lo+h)*.5,.104,heavy?.194:.082,h-lo,.19+(heavy?.197:0),heavy?0x131a1e:dark,'metal')
   }
   for(let i=0;i<count;i++){
    const y=lo+i*floor
    f.trim(y+.061,.077,.284,.183,dark,'metal')
    if(!t&&!i)continue
    for(const [first,width] of balconies){
     const [x,w]=bay(first,width)
     f.box(x,y,.658,w,.207,1.52,0xb7b4a9)
     f.box(x,y+.136,1.342,w-.066,.067,.134,iron,'metal')
     f.box(x,y+.63,1.344,w-.131,.995,.047,0x293c45,'glass')
     f.box(x,y+1.146,1.34,w,.049,.068,aluminum,'metal')
     for(const s of [-1,1]){
      if(!touch)f.box(x+s*(w-.124)*.5,y+.639,.76,.05,1.009,1.14,0x374543,'glass')
      f.box(x+s*(w-.057)*.5,y+1.142,.75,.055,.052,1.22,aluminum,'metal')
     }
     if(!touch)for(let i=1;i<width;i++)f.box(x-w*.5+i*size,y+.64,1.36,.04,1.014,.05,iron,'metal')
    }
   }
   if(t||j===3)continue
   // Temporary overhead protection seen in summer, duration unknown.
   const bays=Math.max(2,Math.ceil(f.l/3.34))
   f.trim(b+3.52,1.08,.263,2.46,0x454846,'metal')
   f.trim(b+3.725,2.181,.682,.117,0x23483d)
   for(let i=0;i<bays;i++){
    const x=(i+.48)*f.l/bays,bottom=f.h(x,2.08)
    f.tube(x,bottom-.12,2.08,.106,b+3.48-bottom+.12,0x898d8d,'metal','rod')
    f.box(x,b+3.337,1.044,.132,.144,2.2,steel,'metal')
    f.box(x,b+2.065,.302,.181,4.26,.53,0x292e32,'metal')
    f.box(x,b+3.253,1.202,.724,.04,.112,0xe8d9ad,'lit')
    for(const s of [-1,1])k.beam(f.at(x,b+2.414,2.08),f.at(x+s*.85,b+3.38,2.08),.076,0x787c7b,'metal','box')
   }
  }
 }
}
const steel=0x8b8f93
function alloy(k:Kit,rows:Block[]){
 const shell=rows.find(b=>b[0]===3430062&&b[1]===18)!,podium=rows.find(b=>b[0]===3430062&&b[9])!
 for(let i=0;i<shell[7][0].length/2;i++){
  const f=face(k,shell,i)
  const n=Math.max(1,Math.floor(f.l/4.38)),step=f.l/n
  for(let j=0;j<shell[4];j++){
   const y=shell[2]+(shell[3]-shell[2])*(j+1)/shell[4]
   f.trim(y-.119,.04,.235,.45,0xaba99e)
   f.trim(y+.692,.163,1.121,.048,j===7?0xcb6034:0x96442c)
   f.trim(y+1.245,.186,.056,.075,0x7c7975)
   for(let a=0;a<n;a++){
    f.box(a*step,y-1.59,.116,.385,3.26,.338,0xaaa79f)
    f.box(a*step+.04,y+.63,.229,.051,1.286,.052,0x55504b,'metal')
   }
  }
 }
 const end=face(k,shell,3)
 for(let i=0;i<5;i++)for(let j=0;j<6;j++){
  end.tube(3.6+i*3.44,shell[3],-4.48-j*4.32,.111,1.6+(j+i)%3*.39,0x7b5345,'metal','box')
 }
 for(let i=0;i<podium[7][0].length/2;i++){
  const f=face(k,podium,i)
  f.trim(podium[3],.083,.306,.37,steel,'metal')
  const n=Math.ceil(f.l/1.52)
  for(let j=0;j<n;j++)f.box(f.l*j/n,(podium[2]+podium[3])*.5,.105,.147,podium[3]-podium[2],.32,0x282b2e,'metal')
 }
 // Concrete core and top deck. The level reached by December is uncertain.
 end.box(9.44,shell[3]+1.276,-16.07,7.6,2.55,8.7,0x9a9b95)
 end.box(9.45,shell[3]+2.65,-16.03,7.94,.216,9.13,0xd07336)
}
function site(k:Kit,row:Block){
 const y=row[3],back=row[7][0].length/2
 for(let a=0;a<back;a++){
  const f=face(k,row,a),count=Math.ceil(f.l/2.43)
  if(f.l<1.23)continue
  f.trim(y-.058,.031,.146,.148,0x253b35,'metal')
  for(let j=0;j<count;j++){
   const x=j*f.l/count,b=f.h(x),top=y-b
   f.box(x,b+top*.5-.11,.051,.083,top+.24,.125,0x204736)
   if(j%4===2&&f.l>8.){
    f.box(x+.54,b+1.54,.046,.68,.49,.097,0xa29f96,'metal')
    f.box(x+.54,b+1.55,.101,.62,.38,.014,0xd2cab4)
    f.box(x+.54,b+1.68,.113,.61,.091,.012,0x7b4430)
    for(let l=0;l<3;l++)f.box(x+.54,b+1.572-l*.061,.113,.50,.017,.012,0x5c5f62)
   }
  }
 }
 if(row[0]===3000364){
  // Two site trailers and stored material occupy the vacant Bond corner.
  const f=face(k,row,3)
  for(let a=0;a<2;a++){
   const x=9.31+a*6.37
   const floor=f.h(x,-3.9)
   f.box(x,floor+1.4,-4.,6.17,2.77,2.39,0xacaaa2)
   f.box(x,floor+2.816,-4.,6.36,.212,2.56,0x505459,'metal')
   for(const n of [-1,1]){
    f.box(x+n*1.44,floor+1.694,-2.799,1.48,1.112,.097,0x3a4e56,'glass')
    f.box(x+n*1.44,floor+1.694,-2.741,.065,1.112,.079,0x222728,'metal')
   }
  }
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)f.box(7+i*1.726,f.h(7+i*1.726,-8)+.17+j*.326,-8.73,1.46,.292,1.21,j%2===0?0xc4baa7:0xa69983)
 }
}
function court(k:Kit,b:Block){
 for(const i of [0,2]){
  const f=face(k,b,i),lo=b[2],hi=b[3]
  f.trim(lo+1.437,.096,3.54,.193,0x124938)
  f.trim(lo+3.612,1.29,.305,2.72,0x595a58,'metal')
  f.trim(lo+3.979,2.522,.79,.156,0x175340)
  const n=Math.ceil(f.l/3.34)
  for(let h=lo+3.68;h<hi+.4;h+=1.89)f.trim(h,.832,.065,.089,steel,'metal')
  for(let j=0;j<n;j++){
   const x=(j+.5)*f.l/n
   f.tube(x,lo-.53,2.432,.139,4.15,steel,'metal','rod')
   f.tube(x,lo+3.64,.832,.098,hi-lo-3.17,steel,'metal','rod')
   for(const s of [-1,1])k.beam(f.at(x,lo+2.11,2.43),f.at(x+s*1.28,lo+3.55,2.43),.071,iron,'metal','box')
  }
 }
}
export const currentBins=new Set([3335900,3430062,3002800])
export function currentSites(palette:Finishes,height:HeightField,rows:Block[]){
 const group=new T.Group()
 const sub=(name:string,draw:(k:Kit)=>void)=>{
  const k=new Kit(palette,height);draw(k);group.add(k.flush(name))
 }
 sub('Livingston corner',k=>livingston(k,rows))
 sub('Third Avenue construction',k=>alloy(k,rows))
 sub('Court Street shed',k=>court(k,rows.find(r=>r[0]===3002800)!))
 for(const b of rows)if(b[1]===17)sub('Temporary enclosure '+b[0],k=>site(k,b))
 return group
}
