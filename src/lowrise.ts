/** One-storey shops, garages and outbuildings. Geometry scales to both ends
 * of each individual public-facing wall. No businesses or units are inferred.
 * See scripts/lowrise.py and docs/LOWRISE.md for the eligibility criteria. */
import * as T from 'three'
import {clamp,type Block} from './data'
import {Front,Kit,random} from './kit'
import faces from '../data/lowrise.json'

const selection=new Map<number,Map<number,number>>()
for(const [,id,seed,j,kind] of faces){
 const key=id*65536+seed
 if(!selection.has(key))selection.set(key,new Map())
 selection.get(key)!.set(j*2,kind)
}
export const finishes=(id:number,seed:number)=>selection.get(id*65536+seed)

// The mesh shader and the nearby architectural detail share the same bay
// counts. The outer ring of the footprint runs in reverse to a Kit frontage.
export function indexLowRise(k:Kit,blocks:Block[],excluded:Set<number>,visit:(b:Block,f:Front,kind:number,d:number)=>void){
 for(const [idx,id,seed,j,kind,d] of faces){
  const b=blocks[idx]
  if(excluded.has(id)||b[1]!==14)continue
  if(id!==b[0]||seed!==b[5])throw Error('Refresh low-rise controls for '+id)
  const a=b[7][0],s=j*2,t=(s+2)%a.length
  visit(b,k.face([a[t],a[t+1]],[a[s],a[s+1]]),kind,d)
 }
}
const metal=0x373a3b,iron=0x2b2d2c,bronze=0x947858,glass=0x18232b
const cloth=[0x344339,0x6a3035,0x374956,0x764130,0x162d31,0x4e5049,0xc7bca7,0x292d31]
const paint=[0xc1bdb1,0x565d5c,0x898c88,0x503d35,0x474b47,0x384a4c,0x9b9992]
const pick=(palette:number[],rng:()=>number)=>palette[Math.floor(rng()*palette.length)]
function awning(f:Front,u:number,h:number,span:number,cloth:number,depth:number,drop:number){
 const rotation=new T.Quaternion().setFromEuler(new T.Euler(Math.atan2(drop,depth),f.yaw,0,'YXZ'))
 f.kit.put('box',...f.at(u,h-drop*.5,depth*.5),span,.06,Math.hypot(depth,drop),cloth,'matte',rotation)
 f.box(u,h-drop-.093,depth,span,.224,.06,cloth)
 f.box(u,h-drop-.207,depth+.009,span,.029,.065,0xafa99a)
 for(const s of [-1,1])f.kit.beam(f.at(u+s*span*.46,h-drop-.18,.092),f.at(u+s*span*.46,h-drop-.058,depth-.015),.028,metal,'metal','box')
}

function retail(f:Front,top:number,seed:number,layer:number){
 const count=Math.max(2,Math.round(f.l/1.53)),pitch=f.l/count
 const units=Math.max(1,Math.round(count/5))
 for(let i=0;i<units;i++){
  const first=Math.round(i*count/units),last=Math.round((i+1)*count/units)
  const rng=random((seed+293042*i)>>>0)
  const x=(first+last)*pitch*.5,w=(last-first)*pitch
  const frame=pick([0x343231,0x272b2a,0x393d3e,0x463732,0x384641,0x314445,0x46342f],rng)
  const textile=pick(cloth,rng),display=pick([0x835934,0x68604c,0x405258,0x563e2f,0x816649,0x4f433c],rng)
  const index=rng()<.36?first:rng()<.64?last-1:Math.floor(x/pitch),door=(index+.5)*pitch
  const base=f.h(door,.096)
  const peak=Math.max(f.h(first*pitch),f.h(last*pitch),base)
  const head=clamp(top-.86,peak+2.58,peak+3.35)
  const doorH=Math.min(head-.115,base+2.39)
  const visor=rng()
  if(!layer){
   f.box(x,(top+head)*.5,.025,w-.022,top-head+.035,.147,frame)
   f.box(x,head+.015,.105,w-.06,.109,.208,metal,'metal')
   f.box(x,top-.043,.119,w,.123,.282,frame,'metal')
   for(let j=first;j<last;j++){
    const c=(j+.5)*pitch,ground=f.h(c,.104),sill=ground+.23+rng()*.19
    const basePanel=j===index?ground+.036:sill
    const paneTop=j===index?doorH:head-.03
    f.box(c,(ground+basePanel)*.5-.19,.042,pitch-.008,basePanel-ground+.38,.168,j===index?0x858584:frame)
    if(j!==index){
     f.kit.put('display',...f.at(c,(paneTop+basePanel)*.5,.068),pitch-.06,paneTop-basePanel,1,display,'glass',f.yaw)
    }else{
     f.box(c,(ground+doorH)*.5,.121,pitch-.105,doorH-ground,.11,frame,'metal')
     f.box(c,(ground+doorH)*.5+.088,.181,pitch-.29,doorH-ground-.33,.024,glass,'glass')
    }
    const u=j*pitch
    f.box(u+.028,(ground+head)*.5-.095,.133,j===first?.166:.075,head-ground+.19,.16,frame,'metal')
    if(j===last-1)f.box((j+1)*pitch-.062,(ground+head)*.5-.095,.13,.131,head-ground+.19,.164,frame,'metal')
   }
   if(visor<.57){
    const drop=Math.min(.57,top-peak-2.72)
    awning(f,x,Math.min(top-.142,head+.37),w-.128,textile,1.01,.78*drop)
   }
  }else if(layer===1){
   for(let j=first;j<last;j++){
    const c=(j+.5)*pitch,g=f.h(c,.14)
    if(j!==index){
     f.box(c,doorH,.139,pitch,.062,.16,frame,'metal')
     f.box(c,g+.16,.153,pitch-.09,.056,.14,0x7e7a71,'metal')
    }else{
     f.box(c,doorH+.036,.123,pitch,.12,.213,frame,'metal')
     f.box(c,g+.05,.18,pitch-.06,.072,.22,0xb4ada1)
     const post=c+Math.min(.48,pitch*.29)
     f.box(post,g+1.23,.244,.042,.62,.045,0xc7c0af,'metal')
     for(const s of [-1,1])f.box(post,g+1.23+s*.249,.215,.038,.045,.076,0xada899,'metal')
    }
   }
   if(visor>.73)for(let j=first;j<last;j+=3){
    const u=(j+.5)*pitch
    f.kit.beam(f.at(u,top-.155,.072),f.at(u,top-.07,.491),.034,metal)
    f.tube(u,top-.18,.46,.195,.113,metal,'metal','drum')
    f.tube(u,top-.19,.46,.14,.022,0xe7cba2,'matte','drum')
   }
  }else if(visor>=.57){
   for(let j=0;j<w/.94;j++){
    const u=first*pitch+j*.94+.05
    f.box(u,(top+head)*.5,.12,.022,top-head-.059,.041,iron)
   }
  }
 }
}

export function lowFront(f:Front,b:Block,type:number,layer:number){
 const top=b[3],seed=(Math.imul(b[0],2654435761)^Math.imul(b[5],1597334677))>>>0
 if(type===1){retail(f,top,seed,layer);return}
 const rng=random(seed),factory=type===3,ancillary=type===4
 const tint=pick(paint,rng),edge=pick([metal,0x48423b,0x4a4644,0x4a504d],rng)
 const panel=!factory&&rng()<.55
 const masonry=pick([0x896f5d,0x866653,0x777167,0x776557,0x807968,0x655c54],rng)
 if(!layer){
  f.trim(top-.048,.06,.117,.213,edge,'metal')
  f.trim(top-.17,.02,.111,.114,masonry)
 }
 const count=Math.max(1,Math.round(f.l/(ancillary?8.75:factory?6.5:4.63)))
 const pitch=f.l/count
 for(let j=0;j<count;j++){
  const x=(j+.5)*pitch,base=f.h(x,.075),left=f.h(x-pitch*.415),right=f.h(x+pitch*.415)
  const g=Math.max(left,right,base)
  const door=ancillary||factory&&j===0&&count>=3
  const w=door?Math.min(1.23,pitch*.51):Math.min(factory?5.8:5.22,pitch*.826)
  const head=Math.min(top-.33,g+(door?2.27:factory?3.84:2.69))
  const h=head-Math.min(left,right,base)+.105
  if(h<1.62)continue
  if(!layer){
   f.box(x,head-h*.5,.04,w+.108,h+.046,.11,iron)
   f.box(x,head-h*.5-.035,.091,w-.08,h-.084,.046,door?edge:tint,'metal')
   for(const s of [-1,1])f.box(x+s*w*.5,head-h*.5,.114,.113,h,.172,edge,'metal')
   f.box(x,head+.115,.081,w+.37,.196,.245,masonry)
   f.box(x,head-h+.116,.119,w,.167,.148,iron,'metal')
  }else if(layer===1){
   f.box(x,head+.007,.135,w+.08,.091,.156,iron,'metal')
   if(door){
    f.box(x+w*.31,base+.983,.181,.088,.194,.069,bronze,'metal')
    f.box(x,base+.215,.129,w-.162,.234,.033,0x595a54,'metal')
    if(w>.88&&h>2.)for(let i=0;i<7;i++)f.box(x,head-.308-i*.052,.141,w*.53,.023,.062,iron,'metal')
   }else if(panel){
    const rows=Math.max(3,Math.round(h/.569)),len=(h-.16)/rows
    for(let r=1;r<rows;r++)f.box(x,head-.069-r*len,.124,w-.066,.022,.031,edge,'metal')
    for(const s of [-1,1]){
     const u=x+s*w*.213
     f.box(u,head-.37,.134,w*.347,.312,.046,edge)
     f.box(u,head-.37,.166,w*.347-.094,.214,.027,glass,'glass')
    }
   }else{
    f.box(x,head-.01,.214,w+.148,.223,.274,edge,'metal')
    for(let r=0;r<5;r++)f.box(x,head-.19-r*.024,.303,w-.042,.014,.022,tint,'metal')
   }
  }else if(layer===2){
   if(!panel&&!door)for(let i=0;i<Math.min(68,(h-.39)/.066);i++)f.box(x,head-.268-i*.066,.123,w-.104,.025,.017,0x535451,'metal')
   if(j===0||j===count-1){
    const u=x-pitch*.47
    f.box(u,base+1.38,.117,.127,.226,.138,iron,'metal')
    f.box(u,base+1.43,.193,.061,.073,.017,0xb1aaa1,'metal')
    f.box(u,(head+base+1.42)*.5,.075,.026,head-base-1.42,.037,metal,'metal')
   }
  }
 }
}

