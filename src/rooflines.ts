import * as T from 'three'
import {technicalEntry} from './technical'
import source from '../data/rooflines.json'
import {Finishes,Kit,Front,type XZ,type V} from './kit'
import {type Block,type HeightField,touch,rad} from './data'

// All values are world coordinates in metres. See scripts/rooflines.py.
const rooflines=source as unknown as Record<number,Block[]>
const school=3058752,hospital=3058410,jay=3319418,flatbush=3412935
export const rooflineBins=new Set([school,hospital,jay,flatbush])
export function adjustRooflines(rows:Block[]){
 for(const [key,parts] of Object.entries(rooflines)){
  const i=rows.findIndex(b=>b[0]===Number(key)&&b[9])
  if(i<0)throw Error('Missing footprint '+key)
  rows[i]=parts[0];rows.push(...parts.slice(1))
 }
}
const exterior=(k:Kit,r:Block,work:(f:Front,i:number)=>void)=>{
 const a=r[7][0]
 for(let i=0;i<a.length;i+=2){
  const j=(i+2)%a.length
  work(k.face([a[j],a[j+1]],[a[i],a[i+1]]),i/2)
 }
}
function frame(k:Kit,x:number,z:number,degrees:number){
 const c=Math.cos(degrees*rad),s=Math.sin(degrees*rad)
 const at=(i:number,j:number):XZ=>[x+i*c-j*s,z+i*s+j*c]
 return {at,wall:(a:number,b:number,d:number,e:number)=>k.face(at(a,b),at(d,e))}
}
const limestone=0xc3b7a0,stone=0xa8967b,dark=0x393832,steel=0x777977
function technical(k:Kit){
 const a=frame(k,513.16,148.95,-8.43)
 const main=rooflines[school]
 // Preserve the original north light court and recessed southern skylight.
 const deck=a.wall(19.51,85.23,39.46,85.23)
 deck.box(9.88,37.37,16.44,19.7,.341,32.81,0x7c8d84,'glass')
 for(let j=0;j<12;j++)deck.box(1.79*j,37.62,16.44,.098,.139,32.87,0x4f5952,'metal')
 for(let j=0;j<=5;j++)deck.box(9.88,37.62,6.55*j,19.73,.146,.16,0x495452,'metal')
 for(const b of main.slice(0,6)){
  exterior(k,b,(f,i)=>{
   const low=b[2],high=b[3],n=Math.max(1,Math.round(f.l/2.65))
   if(b[9])f.trim(low+1.28,.058,3.84,.31,0x9a907f)
   if(high===55.64||high===76.8||high===30.24){
    f.trim(high-.485,.161,.81,.54,limestone)
    f.trim(high+.044,.219,.27,.742,0x999082)
    f.trim(high+.273,.124,.236,.53,0x666354,'metal')
    f.trim(high-1.22,.165,.157,.411,0x927e5e)
   }
   const w=f.l/n
   if(f.l<6)return
   const heavy=(b[9]||i===0)&&f.l>30
   for(let j=0;j<=n;j++){
    const x=w*j,large=j===0||j===n||j%4===0
    if(touch&&!large)continue
    f.box(x,(low+high)*.5,large?.097:.049,large?.64:.245,high-low,large?.35:.23,large?0xb5a68e:0xa8987d)
    if(large){
     f.box(x,high-.67,.268,.807,.918,.322,limestone)
     f.box(x,high-.185,.292,.868,.158,.455,0x887559)
     if(!touch)f.box(x,(low+high)*.5,.274,.107,high-low-.57,.061,stone)
    }
    if(heavy&&!touch&&j<n){
     for(let a=1;a<4;a++)f.box(x+w*.5,low+(high-low)*a/4,.133,w*.693,.181,.284,0x9e8c73)
    }
   }
  })
 }
 // The school lists two entrances on its east side along South Elliott Place.
 const fg=k.face([594.92,306.42],[572.02,151.85])
 for(const x of [24.71,138.2]){
  const y=fg.h(x,.72)
  fg.box(x,y+3.16,.331,9.6,6.87,.701,0xa79985)
  fg.box(x,y+3.53,.71,8.39,5.75,.18,0x433e37)
  fg.box(x,y+6.92,.57,10.16,.416,1.23,limestone)
  for(let n=-1;n<=1;n++){
   const u=x+n*2.86
   fg.box(u,y+2.24,.82,2.23,3.96,.17,0x574334,'metal')
   fg.box(u,y+4.86,.823,2.21,1.512,.138,0x26312f,'glass')
   fg.box(u,y+2.26,.921,.08,3.98,.119,0x3f342c)
   for(const side of [-1,1]){
    fg.box(u+.551*side,y+2.841,.952,.753,1.51,.04,0x13232b,'glass')
    fg.box(u+side*1.373,y+3.068,.933,.447,6.56,.564,limestone)
   }
  }
  for(let j=0;j<3;j++)fg.box(x,y+.32-j*.136,1.14+j*.33,8.937,.376,.487,0x8b867e)
 }
 // Massing and structure of the radio mast. Plan centre and highest point
 // follow 2017 returns. Red and pale paint bands are an interpretation.
 const point=(j:number,i:number):V=>{
  const t=j/23
  const v=2*Math.PI*i/3-.55
  const w=5.6*Math.pow(1-t,2.33)+.72
  return [545.05+w*Math.sin(v),60.74+t*112.91,175.32+w*Math.cos(v)]
 }
 for(let j=0;j<23;j++){
  const color=Math.floor(j/3)%2===0?0xa2442a:0xe4e2d4
  for(let i=0;i<3;i++){
   const p=point(j,i),q=point(j,i+1),u=point(j+1,i+1)
   k.beam(p,point(j+1,i),j<9?.283:.19,color,'metal','box')
   k.beam(p,q,.154,color,'metal','box')
   k.beam(p,u,j<7?.156:.118,color,'metal','box')
   if(j<14)k.beam(q,point(j+1,i),.112,color,'metal','box')
  }
 }
 for(let i=0;i<3;i++)k.beam(point(23,i),[545,176.6,175.4],.183,0xb6573a,'metal','box')
 k.pole(545.04,173.15,175.4,.408,10.67,0xc04b32)
 k.pole(545.04,183.82,175.4,.24,13.32,0xc4c7c4)
 k.pole(545.04,196.91,175.4,.387,.374,0xd4492a,'lit')
}
export function mastEnvelope():Block[]{
 // Invisible, stepped collision volumes keep flights clear of the lattice.
 return [[60.55,92.26,5.67],[92.26,146.2,3.09],[146.2,197.37,1.41]].map(([lo,hi,r],i)=>{
  const x=545.1,z=175.32
  return [-17641-i,14,lo,hi,1,0,0,[[x-r,z-r,x+r,z-r,x+r,z+r,x-r,z+r]],'',0]
 })
}
function campus(k:Kit){
 const a=frame(k,364.38,-15.53,-6.1)
 for(const b of rooflines[hospital]){
  exterior(k,b,f=>{
   if(f.l<5.1)return
   const top=b[3],lo=b[2]
   f.trim(top-.075,.072,.178,.293,0xbdb5a7)
   f.trim(top+.156,.053,.274,.176,0x98958d)
   if(b[1]===14&&top>25.){
    for(let i=.61;i<top-lo-.22;i+=.384)f.trim(lo+i,.081,.154,.203,steel,'metal')
   }
   if(b[1]===1&&top>=45){
    const n=Math.round(f.l/2.48)
    for(let j=0;j<=n;j+=3)f.box(j*f.l/n,(top+lo)*.5,.13,.417,top-lo,.301,0x9e7a64)
    for(let j=1;j<b[4];j++)f.trim(lo+j*(top-lo)/b[4],.031,.194,.154,limestone)
   }
  })
 }
 const f=a.wall(37.64,84,71.32,84)
 const h=f.h(f.l/2)
 f.box(16.76,h+2.219,.219,28.66,4.719,.773,0x1f343e,'glass')
 for(let j=0;j<=17;j++)f.box(2.42+j*1.702,h+2.264,.661,.112,4.525,.14,0xb4b8b7,'metal')
 f.box(16.8,h+4.781,3.58,30.7,.931,8.98,0xc1bba9)
 f.box(16.8,h+4.4,8.098,30.89,.167,.288,0x506774,'metal')
 for(const i of [3.15,10.75,22.85,30.45]){
  const y=f.h(i,7.01)
  f.tube(i,y-.16,7.01,.551,h+4.736-y,0xaea89a,'metal')
  f.box(i,h+4.114,4.3,.615,.4,7.248,0x817c73)
 }

}
function stepped(k:Kit,group:number){
 const warm=group===jay
 for(const b of rooflines[group]){
  exterior(k,b,f=>{
   if(f.l<1.86)return
   const top=b[3],lo=b[2],steelTone=warm?0x605445:0x586068
   f.trim(top-.138,.115,.318,.293,steelTone,'metal')
   if(b[1]===14){
    for(let j=1;j<=15;j++)f.trim(lo+.5*j,.103,.2,.245,steelTone,'metal')
    return
   }
   if(b[1]===4){
    const n=Math.max(1,Math.round(f.l/1.54))
    for(let i=0;i<=n;i+=touch?3:2)f.box(i*f.l/n,(lo+top)*.5,.073,.151,top-lo,.195,steelTone,'metal')
    const unit=(top-lo)/b[4]
    for(let j=0;j<b[4];j++){
     f.trim(lo+unit*j+.19,.04,warm?.641:.298,.126,steelTone,'metal')
     if(!touch&&warm)f.trim(lo+unit*j+.55,.108,.079,.113,0xa59476,'metal')
    }
   }else if(warm&&b[9]&&f.l>12){
    f.trim(lo+6.43,.186,1.107,1.039,stone)
    const n=Math.round(f.l/5.8)
    for(let i=0;i<=n;i++)f.box(i*f.l/n,lo+2.83,.375,.895,6.83,.947,0x857566)
   }
  })
 }
}
export function contours(palette:Finishes,height:HeightField){
 const group=new T.Group()
 group.add(technicalEntry(palette,height))
 for(const [name,fn] of [['Brooklyn Tech',technical],['DeKalb campus',campus],['Jay Street',(k:Kit)=>stepped(k,jay)],['Flatbush bend',(k:Kit)=>stepped(k,flatbush)]] as const){
  const k=new Kit(palette,height);fn(k);group.add(k.flush(name))
 }
 return group
}
