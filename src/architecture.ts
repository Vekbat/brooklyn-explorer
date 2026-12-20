import * as T from 'three'
import {indexLowRise,lowFront} from './lowrise'
import {Atlas, Block, HeightField, clamp, contains, extents, touch} from './data'
import {Coating, Finishes, Front, Kit, random} from './kit'
import {common} from './light'

/**
 * Inferred details on ordinary buildings. Coordinates are metres in the same
 * projection and vertical datum as WallBatch. Front's +z points into the street.
 * The three street layers are additive, so each switch keeps the same openings.
 */
type Layer = 0 | 1 | 2 | 3
type Site = {key:number,block:Block,x:number,z:number,f?:Front,setback:number,large:boolean,district?:string,low?:number}
type Request = {site:Site,layer:Layer,priority:number}
type Part = {target:T.InstancedMesh,matrices:Float32Array,colors:Float32Array}
type Packet = {parts:Part[],triangles:number}
const sides=[-1,1]
const iron=0x262825,brass=0xb89153,steel=0x505658,glass=0x152029
const wood=[0x522e20,0x392522,0x723828,0x283833,0x282928,0x38524d,0x33424b,0x654136]
const cloth=[0x30473c,0x244047,0x612a2d,0x33393e,0x4c403a,0x253044,0x182f25,0x973f2b,0xc5b396]
const cap=[0x403733,0x444a45,0x434c44,0x7a665b,0x57605a,0x887364,0x373531,0x3b4b48]
const sandstone=[0x987157,0x846050,0xab8469,0x795746,0xba9883,0x967666,0x996851,0xbdab95]
const limestone=[0xaaa093,0xb1a28e,0xc9bba5,0xbeae9a,0xa69887,0x90837a,0xb0aa9e,0xa28c78]
const pick=(values:number[],seed:number)=>values[seed%values.length]
const choose=(seed:number,count:number)=>Math.floor(random(seed)()*count)
const fade=(c:number,f:number)=>Math.round((c>>16)*f)*65536+Math.round((c>>8&255)*f)*256+Math.round((c&255)*f)
const seedOf=(b:Block)=>(Math.imul(b[0],2654435761)^Math.imul(b[5],1597334677))>>>0

// Keep the module and the clear opening ratios in sync with facade.ts. The
// surface shader measures from the opposite corner, but the bays are symmetric.
const modules:Record<number,number[]> = {
 0:[2.15,.49,.60],1:[2.48,.55,.59],2:[3.26,.75,.692],3:[2.9,.775,.778],
 4:[1.54,.955,.948],7:[2.65,.83,.91],10:[2.05,.79,.747],11:[1.54,.955,.948],
 12:[2.65,.491,.615],16:[2.9,.769,.75]
}
function layout(site:Site){
 const f=site.f!,b=site.block,style=b[1],base=b[2],top=b[3],height=top-base
 const seed=seedOf(b),shop=!!b[6],old=style<=2||style===12,warehouse=style===2
 const row=(style===0||style===1)&&f.l<12&&height<23
 const heights=site.district==='Brooklyn Heights',vinegar=site.district==='Vinegar Hill'
 const mill=site.district==='DUMBO'&&(warehouse||style===1&&f.l>12)
 const federal=row&&((heights&&seed%3!==0)||(vinegar&&seed%5!==0)||(site.district==='Cobble Hill'&&seed%4===1))
 const ornate=row&&!federal&&(site.district==='Boerum Hill'||site.district==='Fort Greene'||site.district==='Clinton Hill'||seed%4===0)
 const [spacing,wr,hr]=modules[style]
 const count=Math.max(1,Math.round(f.l/spacing)),pitch=f.l/count
 const storey=shop?Math.min(height*.97,5.2):0
 const first=shop&&height>7?base+storey:base
 const floors=Math.max(1,b[4]-(first>base?1:0)),unit=(top-first)/floors
 const entry=row?(seed%2?0:count-1):Math.floor(count*.5)
 const trim=pick((style===0||vinegar)&&!(heights&&seed%3===2)?sandstone:limestone,seed>>>7)
 const cornice=old?pick(cap,seed>>>13):0x888987
 const window=pitch*wr,opening=unit*hr
 return {f,style,base,top,height,seed,shop,old,warehouse,row,count,pitch,storey,first,
  floors,unit,entry,trim,cornice,window,opening,setback:site.setback,federal,ornate,mill,vinegar}
}
type Layout=ReturnType<typeof layout>

// Used for projecting fabric, steel roofs and striped canopies in the face frame.
const rot=new T.Quaternion(),tilt=new T.Quaternion(),up=new T.Vector3(0,1,0),across=new T.Vector3(1,0,0)
function canopy(f:Front,x:number,wallY:number,w:number,depth:number,fall:number,c:number,m:Coating,thick=.065){
 rot.setFromAxisAngle(up,f.yaw).multiply(tilt.setFromAxisAngle(across,Math.atan2(fall,depth)))
 f.kit.put('box',...f.at(x,wallY-fall*.5,depth*.5),w,thick,Math.hypot(depth,fall),c,m,rot)
}
function link(f:Front,x:number,y:number,d:number,x2:number,y2:number,d2:number,size=.044,c=iron){
 f.kit.beam(f.at(x,y,d),f.at(x2,y2,d2),size,c,'metal','box')
}

function entrySteps(a:Layout,layer:Layer,x:number,w:number){
 const {f,row,style,setback,seed,base,unit,opening,trim}=a
 // 'setback' is the first sample ON the sidewalk, not the exact curb line.
 // Keep flights inside the last clear interval. Close lots get a single sill.
 const run=style===0?.276:.29
 const available=setback>=8?4.03:setback>=6?3.68:setback>=4?2.32:setback>=2?1.2:.24
 const landing=Math.min(available,available>2?.96:.67)
 const maxN=Math.floor((available-landing)/run)
 const wanted=a.federal?3+(seed>>>4)%4:style===0?5+(seed>>>4)%6:2+(seed>>>4)%5
 const limit=base+unit*1.5-opening*.5-.24-f.h(x,.2)-2.22
 let n=row?clamp(Math.floor(limit/.17),0,Math.min(wanted,maxN)):0
 let pad=n?landing:.24
 let back=f.h(x,.05)
 let foot=f.h(x,pad+n*run)
 if(Math.abs(foot-back)>.13*Math.max(1,n)){n=0;pad=.24;foot=f.h(x,pad)}
 const rise=.167,deck=Math.max(back+.075,foot+rise*n+.065)
 const stone=style===0?trim:0xa89987
 const width=Math.min(a.pitch-.08,Math.max(1.24,w+.23))
 const end=pad+n*run
 const bed=Math.min(foot,back,f.h(x-width*.5,end),f.h(x+width*.5,end))-.24
 if(layer===0){
  f.box(x,(bed+deck)/2,pad*.5,width,deck-bed,pad+.035,stone)
  for(let i=0;i<n;i++){
   const h=deck-(i+1)*rise
   f.box(x,(bed+h)*.5,pad+(i+.5)*run,width,h-bed,run+.003,stone)
  }
 }else if(layer===2&&n){
  for(let i=0;i<=n;i++)f.box(x,deck-rise*i-.023,pad+i*run-.025,width+.046,.047,.116,fade(stone,1.1))
 }
 if(n>0)for(const sign of sides){
  const u=x+sign*(width*.5-.082),finish=deck-n*rise
  if(layer===0){
   // The rake runs between newels, with a separate horizontal landing rail.
   f.box(u,deck+.44,pad-.032,.074,.91,.074,iron,'metal')
   f.box(u,finish+.46,end-.061,.10,.99,.10,iron,'metal')
   f.box(u,deck+.885,pad*.5,.064,.065,pad,iron,'metal')
   link(f,u,deck+.886,pad-.047,u,finish+.886,end-.047,.064)
  }else if(layer===1){
   f.box(u,finish+.155,end-.076,.184,.32,.18,stone)
   f.box(u,finish+.97,end-.061,.15,.082,.155,iron,'metal')
   link(f,u,deck+.116,pad-.048,u,finish+.116,end-.048,.039)
   for(let i=1;i<n;i++)f.box(u,deck-rise*i+.449,pad+run*i-.05,.031,.9,.031,iron,'metal')
   for(let d=.29;d<pad-.12;d+=.145)f.box(u,deck+.44,d,.029,.90,.029,iron,'metal')
  }else if(layer===2){
   f.box(u,finish+1.035,end-.061,.086,.082,.086,iron,'metal')
   for(let i=0;i<n;i++){
    const cy=deck-rise*(i+.5)+.492,d=pad+run*(i+.5)-.05
    if(a.ornate&&n>1){
     for(const s of sides){
      link(f,u,cy+.334,d,u,cy-s*rise*.43,d+s*run*.46,.028)
      link(f,u,cy-.322,d,u,cy-s*rise*.43,d+s*run*.46,.028)
     }
    }else f.box(u,cy,d,.024,.77,.024,iron,'metal')
   }
  }
 }
 // An areaway rail belongs to the house, behind the mapped walking surface.
 if(row&&n>=3&&a.count>1&&layer>0&&seed%6!==0){
  const left=a.entry===0,start=left?x+width*.5+.16:.11,stop=left?f.l-.11:x-width*.5-.16
  const d=Math.min(available-.14,end-.04),span=stop-start
  if(span>1){
   const pieces=Math.ceil(span/2.15)
   for(let i=0;i<pieces;i++){
    const u=start+span*i/pieces,v=start+span*(i+1)/pieces,h=f.h((u+v)/2,d),q=v-u
    if(layer===1){
     f.box((u+v)*.5,h-.025,d,q,.39,.225,stone)
     f.box((u+v)*.5,h+.91,d,q+.04,.049,.055,iron,'metal')
     f.box((u+v)*.5,h+.29,d,q,.038,.042,iron,'metal')
     for(const pos of i?[v]:[u,v])f.box(pos,h+.49,d,.066,1.055,.066,iron,'metal')
     for(let j=1;j<7;j++)f.box(u+q*j/7,h+.555,d,.026,.805,.026,iron,'metal')
    }else for(let j=0;j<7;j++)f.box(u+q*(j+.5)/7,h+.555,d,.023,.805,.023,iron,'metal')
   }
  }
 }
 return deck
}

function doorway(a:Layout,layer:Layer){
 const {f,entry,pitch,base,unit,opening,seed,window,old,trim,style,warehouse}=a
 const x=(entry+.5)*pitch,w=Math.max(1.03,Math.min(pitch-.22,window+.13))
 const y=entrySteps(a,layer,x,w)
 const tall=base+(unit+opening)*.5-y
 const total=clamp(tall+.08,2.18,Math.min(4.6,a.top-y-.22))
 const leaf=Math.min(total-.04,2.29+((seed>>>5)%3)*.07)
 const top=y+total,heads=y+leaf
 const paint=old?pick(wood,seed>>>8):steel
 const frame=old?trim:0x777b78,openingW=Math.min(w-.04,old?1.42:2.06)
 const double=openingW>1.24||warehouse
 const arch=old&&total>leaf+.4&&(a.ornate||seed%3!==0)
 if(layer===0){
  f.box(x,y+total*.5,.052,w+.10,total+.09,.123,0x272323)
  f.box(x,y+leaf*.5,.123,openingW,leaf,.067,paint)
  for(const s of sides)f.box(x+s*(w*.5+.043),y+total*.5,.12,.153,total+.13,.27,frame)
  f.box(x,top+.089,.131,w+.41,.197,.327,frame)
  if(!old||!a.row){
   const depth=Math.min(1.88,a.setback+.25)
   canopy(f,x,top+.215,w+.76,depth,.02,0x567686,'glass',.088)
   f.box(x,top+.204,depth,w+.8,.106,.092,steel,'metal')
   for(const s of sides)link(f,x+s*w*.47,top+.215,depth-.02,x+s*w*.47,top+.93,.036,.041,steel)
  }
 }else if(layer===1){
  const panel=openingW/(double?2:1)
  for(const u of double?[x-panel/2,x+panel/2]:[x]){
   // Upper lights, lower recessed panels, rails and true projecting pulls.
   const inset=old?.99:.24
   f.box(u,y+(leaf+inset-.13)*.5,.161,panel-.162,leaf-inset-.13,.035,glass,'glass')
   if(old){
    f.box(u,y+.51,.161,panel-.16,.68,.034,fade(paint,.64))
    f.box(u,y+.51,.186,panel-.23,.584,.037,paint)
   }
   f.box(u+(double?Math.sign(x-u):1)*(panel*.5-.082),y+1.04,.211,.042,.25,.084,brass,'metal')
  }
  if(total>leaf+.115){
   f.box(x,(top+heads)*.5,.137,w-.02,total-leaf,.043,glass,'glass')
   f.box(x,heads,.168,w,.082,.12,paint)
  }
  for(const side of sides){
   const u=x+side*(w*.5+.052)
   f.box(u,y+.14,.146,.221,.293,.33,frame)
   f.box(u,top-.052,.146,.25,.12,.355,frame)
  }
  f.box(x,top+.21,.186,w+.53,.089,.429,frame)
 }else if(layer===2){
  if(arch){
   const rise=total-leaf-.032
   f.kit.put('arch',...f.at(x,heads,.199),w+.105,2*rise,.108,frame,'matte',f.yaw)
   for(const angle of [-.96,-.48,0,.48,.96])link(f,x,heads,.177,x+Math.sin(angle)*(w*.5-.02),heads+Math.cos(angle)*rise,.177,.025,brass)
  }else if(total>leaf+.18)for(const side of sides)f.box(x+side*w*.185,(top+heads)*.5,.18,.033,total-leaf,.055,paint)
  if(old){
   const panel=openingW/(double?2:1)
   for(const u of double?[x-panel/2,x+panel/2]:[x]){
    f.box(u,y+1.57,.19,panel-.12,.036,.041,paint)
    if(!double)f.box(u,y+(leaf+.86)*.5,.19,.033,leaf-1.10,.037,paint)
    f.box(u,y+.077,.176,panel-.095,.092,.029,brass,'metal')
    if(!double)f.box(u,y+.882,.195,.251,.048,.036,brass,'metal')
   }
   if(a.federal&&top+.582<a.top){
    for(const s of sides)link(f,x,top+.508,.212,x+s*(w*.5+.24),top+.232,.212,.088,frame)
   }else if(a.ornate){
    for(const s of sides){
     const u=x+s*(w*.5+.042)
     f.box(u,top-.11,.306,.164,.401,.14,trim)
     f.box(u,top+.013,.381,.205,.114,.111,frame)
    }
   }
   const lamp=x+(entry===0?1:-1)*(w*.5+.053),level=y+1.83
   f.box(lamp,level,.328,.14,.248,.153,0xe3c095,'dusk')
   f.box(lamp,level+.145,.323,.204,.055,.208,iron,'metal')
   f.box(lamp,level-.145,.323,.155,.055,.182,iron,'metal')
  }
 }
}

function storefront(a:Layout,layer:Layer){
 const {f,seed,base,storey,old}=a
 const bays=Math.max(1,Math.round(f.l/1.53)),pitch=f.l/bays
 const units=Math.max(1,Math.round(bays/(old?5:8)))
 for(let segment=0;segment<units;segment++){
  const first=Math.round(segment*bays/units),last=Math.round((segment+1)*bays/units)
  const count=last-first,x=(first+last)*pitch*.5,w=count*pitch-.09
  const r=random((seed+segment*721387)>>>0)
  const trim=pick([0x3a3732,0x282b28,0x586363,0x44413f,0x58534f],Math.floor(r()*5))
  const c=pick(cloth,Math.floor(r()*cloth.length))
  const index=first+(r()<.37?0:r()<.45?count-1:Math.floor(count*.5))
  const door=(index+.5)*pitch,h=f.h(door,.15)
  const y=Math.max(base+storey*.67,h+2.84),aw=old?r():.53
  const display=r()<(old?.78:.51)?pick([0x835934,0x756b57,0x3b5857,0x563e2f],Math.floor(r()*4)):0
  if(layer===0){
   f.box(x,base+storey-.175,.091,w+.065,.285,.23,trim)
   f.box(door,h+1.254,.069,pitch-.086,2.54,.152,trim,'metal')
   f.box(door,h+1.315,.152,pitch-.29,2.21,.051,glass,'glass')
   f.box(door,h+.05,.181,pitch,.18,.42,0xa89f92)
   for(let j=first;j<=last;j++){
    const u=j*pitch,low=f.h(u),end=base+storey-.13
    if(j===last&&j!==bays)continue
    f.box(u,(end+low)*.5-.079,.104,j===first||j===bays?.173:.072,end-low+.158,.245,trim,'metal')
   }
   if(aw<.49){
    canopy(f,x,y+.42,w-.051,1.12,.63,c,'matte')
    f.box(x,y-.305,1.106,w-.04,.207,.055,c)
   }else if(aw<.75){
    const span=Math.min(w-.08,old?4.5:6.4),pos=clamp(door,x-(w-span)*.5,x+(w-span)*.5)
    canopy(f,pos,y+.048,span,1.46,.01,0x425c65,'glass')
    f.box(pos,y,1.455,span+.02,.113,.092,trim,'metal')
    for(const s of sides)link(f,pos+s*span*.415,y+.012,1.43,pos+s*span*.415,y+.79,.029,.037,steel)
   }
  }else if(layer===1){
   f.box(x,y+.424,.137,w,.428,.31,trim)
   f.box(x,y+.69,.201,w,.105,.438,fade(trim,1.27))
   f.box(door,h+1.301,.209,.051,2.29,.087,trim,'metal')
   for(const side of sides)f.box(door+side*.095,h+1.11,.254,.037,.63,.097,0xb2aa97,'metal')
   for(let j=first;j<last;j++){
    if(j===index)continue
    const u=(j+.5)*pitch,g=f.h(u,.16)
    const edge=Math.max(g+.27,base+.425)
    f.box(u,(g+edge)*.5-.09,.107,pitch-.034,edge-g+.18,.211,trim)
    f.box(u,edge+.018,.133,pitch-.042,.061,.285,0x868076)
    const head=h+2.485
    f.box(u,head,.105,pitch,.085,.172,trim,'metal')
    if(display&&head-edge>1.12){
     f.kit.put('display',...f.at(u,(head+edge)*.5,.059),pitch-.074,head-edge-.052,1,display,'glass',f.yaw)
    }
   }
  }else if(layer===2&&aw<.49){
   for(const s of sides)link(f,x+s*w*.45,y-.26,1.078,x+s*w*.45,y-.41,.09,.036)
   if(aw<.12){
    const stripes=Math.max(2,Math.round(w/.56))
    for(let j=0;j<stripes;j++){
     const u=x+((j+.5)/stripes-.5)*w
     canopy(f,u,y+.441,.213,1.128,.63,0xd2c9b1,'matte',.068)
     f.box(u,y-.305,1.114,.213,.205,.057,0xd2c9b1)
    }
   }
  }
 }
}

function escape(a:Layout,layer:Layer){
 const {f,count,pitch,seed,style,floors,unit,opening,first,base,shop,row}=a
 const rate=style===0?(shop?31:8):style===1?(row?18:45):style===2?22:13
 if((seed>>>6)%100>=rate||count<2||(!shop&&floors<3)||floors>10||unit<2.4||unit>5.5)return
 const bay=choose(seed+142,count-1),center=(bay+1)*pitch
 const w=Math.min(pitch*1.83,4.88),run=w*.67
 const color=pick([0x2a2926,0x262c2a,0x352f2a,0x3a3633,0x3e4240],seed>>>15)
 let previous=0
 for(let j=shop?0:1;j<floors;j++){
  const y=first+(j+.5)*unit-opening*.5-.196
  if(y<base+3.05||y<f.h(center)+3.02||y>a.top-.8)continue
  if(layer===0){
   f.box(center,y-.045,.52,w,.094,1.085,color,'metal')
   f.box(center,y+.916,1.017,w,.049,.058,color,'metal')
   for(const side of sides){
    const u=center+side*w*.493
    f.box(u,y+.46,1.017,.069,.97,.066,color,'metal')
    f.box(u,y+.92,.509,.042,.043,1.04,color,'metal')
   }
   if(previous)for(const d of [.28,.856])link(f,center-run*.5,previous,d,center+run*.5,y,d,.072,color)
  }else if(layer===1){
   f.box(center,y+.18,1.017,w,.035,.044,color,'metal')
   const pickets=Math.round(w/.21)
   for(let i=1;i<pickets;i++)f.box(center+(i/pickets-.5)*w,y+.47,1.017,.027,.894,.027,color,'metal')
   for(const s of sides){
    const u=center+s*w*.44
    link(f,u,y-.649,.022,u,y-.083,.941,.047,color)
   }
   if(previous){
    const treads=Math.round((y-previous)/.246)
    for(let i=1;i<treads;i++)f.box(center+run*(i/treads-.5),previous+(y-previous)*i/treads,.562,run/treads+.014,.041,.61,color,'metal')
    link(f,center-run*.5,previous+.855,.87,center+run*.5,y+.855,.87,.041,color)
   }
  }else if(layer===2){
   for(const s of sides){
    const u=center+s*w*.493
    for(let i=1;i<6;i++)f.box(u,y+.47,.169*i,.026,.921,.026,color,'metal')
   }
   if(!previous){
    const pos=center+run*.5,d=1.12,low=Math.max(y-1.18,f.h(pos,d)+2.28),high=y+1.34
    const steps=Math.ceil((high-low)/.27)
    for(const side of sides)f.box(pos+side*.256,(high+low)*.5,d,.04,high-low,.052,color,'metal')
    for(let k=0;k<steps;k++)f.box(pos,low+(k+.5)*(high-low)/steps,d,.519,.035,.039,color,'metal')
    for(const side of sides)link(f,pos+side*.256,y+.935,d,pos+side*.256,y+.935,1.006,.04,color)
   }
  }
  previous=y
 }
}

function loadingBay(a:Layout,layer:Layer,bay:number){
 const {f,pitch,base,opening,unit,window,seed}=a
 const x=(bay+.5)*pitch,ground=f.h(x,.11),head=base+(unit+opening)*.5
 const w=Math.min(pitch-.148,window+.302),h=head-ground
 if(h<2.28||w<2.12)return false
 const paint=pick([0x424b4a,0x4b4e54,0x444542,0x61645f,0x504e49],seed>>>9)
 if(layer===0){
  f.box(x,(head+ground)*.5-.07,.065,w,h+.15,.159,paint,'metal')
  f.box(x,head+.102,.116,w+.161,.241,.33,steel,'metal')
  for(const s of sides)f.box(x+s*(w*.5-.056),(head+ground)*.5,.152,.11,h+.123,.206,iron,'metal')
 }else if(layer===1){
  for(let i=0;i<4;i++)f.box(x+w*.214*(i-1.5),head-.585,.158,w*.182,.299,.042,glass,'glass')
  f.box(x,ground+.072,.162,w,.103,.171,iron,'metal')
 }else if(layer===2){
  for(let v=.18;v<h;v+=.127)if(Math.abs(h-v-.585)>.182)f.box(x,ground+v,.15,w-.19,.027,.036,fade(paint,.79))
 }
 return true
}

function masonry(a:Layout,layer:Layer){
 const {f,count,pitch,seed,unit,top,opening,window,entry,shop,first,floors,trim,cornice,row,warehouse,style}=a
 if(layer===0){
  f.trim(top+.041,.086,.203,.525,cornice)
  f.trim(top-.125,.03,.181,.331,fade(cornice,.78))
  if(warehouse){
   for(let i=0;i<=count;i++){
    const u=clamp(i*pitch,.12,f.l-.12),low=shop?first-.05:f.h(u)-.167
    f.box(u,(low+top)*.5,.046,.235,top-low,.194,0x846353)
   }
  }
 }else if(layer===1){
  f.trim(top+.18,.122,.083,.614,fade(cornice,1.19))
  f.trim(top-.31,.071,.061,.296,cornice)
  if(row&&floors>1)f.trim(first+unit-.037,.034,.093,.144,trim)
  const n=Math.min(20,Math.round(f.l/(row?.78:2.16)))
  for(let i=0;i<=n;i++){
   const u=.21+(f.l-.42)*i/n
   f.box(u,top-.18,.168,.127,.282,.283,cornice)
  }
 }else if(layer===2&&row){
  const n=Math.round(f.l/.248)
  for(let j=0;j<n;j++)f.box((j+.5)*f.l/n,top-.009,.267,.107,.115,.168,fade(cornice,1.12))
 }
 const candidate=!shop&&warehouse&&count>=3&&(a.mill||seed%3===1)?(seed%2?0:count-1):-1
 const load=candidate>=0&&loadingBay(a,layer,candidate)?candidate:-1
 if(!layer)return
 // The fragment shader still supplies the recessed glass and sash. Model the
 // projecting stone, projecting jambs and occasional street-facing equipment.
 const shutters=row&&pitch-window>.95&&(a.federal?seed%3===0:seed%11===3)
 const grille=row&&!shop&&(a.vinegar||seed%5===2)
 const horizontal=count*floors>152||warehouse
 const heads=warehouse?0x6c5146:trim
 const hasKeystone=!warehouse&&seed%4===2
 for(let j=0;j<Math.min(floors,12);j++){
  const center=first+(j+.5)*unit,sill=center-opening*.5,head=center+opening*.5
  if(shop&&center<a.base+a.storey||head>=top-.062)continue
  if(horizontal&&layer===1&&j>0)f.trim(sill-.099,.044,.139,.183,trim)
  for(let i=0;i<count;i++){
   const u=(i+.5)*pitch
   if(j===0&&!shop&&(i===entry||i===load))continue
   if(sill<f.h(u)+(shop?.062:.448))continue
   if(layer===1){
    if(!horizontal||!j)f.box(u,sill-.081,.068,window+.31,.139,.204,trim)
    if(!horizontal||j<5)f.box(u,head+.11,.048,window+.38,.19,.168,heads)
    // The inset sash is in the facade shader. Exterior jambs sit at the
    // opening edges so they won't double the sash from oblique viewpoints.
    if(warehouse&&j<4)for(const sign of sides)f.box(u+sign*window*.5,center,.037,.063,opening,.087,steel,'metal')
   }else if(j<5){
    if(warehouse||a.mill){
     if(j===floors-1||a.mill&&seed%2===1&&j<=2)f.kit.put('arch',...f.at(u,head-.084,.121),window+.28,.532,.179,heads,'matte',f.yaw)
     if(warehouse)f.box(u,sill+.025,.057,window,.059,.106,steel,'metal')
     if(i>0&&j<4&&a.mill&&(i+j+seed)%2===0){
      const tie=u-pitch*.5
      f.box(tie,sill-.08,.131,.112,.329,.081,0x373431,'metal')
      f.box(tie,sill-.08,.146,.303,.102,.077,0x373431,'metal')
     }
    }else if(hasKeystone){
     f.box(u,head+.116,.094,.177,.243,.198,fade(trim,1.12))
    }else if(row&&seed%3){
     f.box(u,head+.227,.089,window+.42,.068,.219,trim)
    }
    if(row||style===12&&j<3)for(const sign of sides){
     f.box(u+sign*(window*.5+.018),center,.025,.063,opening,.078,0x423c35)
     if(shutters){
      const pos=u+sign*(window*.5+.232)
      f.box(pos,center,.087,.33,opening,.092,0x3d4941)
      if(j<3)for(const panel of sides)f.box(pos,center+panel*opening*.241,.139,.24,opening*.39,.027,0x303932)
     }
    }
    if(grille&&!j){
     const h=Math.min(opening-.083,1.075)
     for(const y of [sill+.09,sill+h-.107])f.box(u,y,.132,window+.11,.041,.074,iron,'metal')
     for(let p=0;p<7;p++)f.box(u+window*(p-3)/6.75,sill+h*.5,.143,.022,h,.035,iron,'metal')
    }
    const cell=(Math.imul(i+481,9383)^Math.imul(j+227,283)^seed)>>>0
    if(j>0&&!warehouse&&cell%13===1){
     f.box(u,sill+.142,.178,.63,.341,.427,0xc7c2b7)
     for(let q=0;q<4;q++)f.box(u,sill+.045+q*.065,.398,.55,.029,.022,steel)
    }
   }
  }
 }
}

function modern(a:Layout,layer:Layer){
 const {f,style,count,pitch,first,unit,floors,top,shop,entry,seed}=a
 const frame=style===10?0x786456:style===4||style===11?0x596066:0xb4b0a8
 const gap=style===4||style===11?2:1
 if(layer===0){
  f.trim(top,.046,.241,.325,frame)
  for(let i=0;i<=count;i+=gap){
   const u=clamp(pitch*i,.052,f.l-.052)
   const low=shop?first:f.h(u)-.16
   f.box(u,(low+top)/2,.069,style===7?.227:.098,top-low,.219,frame,'metal')
  }
 }else if(layer===1){
  for(let j=1;j<floors;j++)f.trim(first+j*unit,.076,style===7?.15:.084,.199,frame,'metal')
 }else if(layer===2&&(style===3||style===10)&&pitch>2&&seed%3===1){
  // Projecting balcony stacks only on some newer, wider residential façades.
  for(let i=0;i<count;i+=3){
   if(i===entry&&!shop)continue
   const u=pitch*(i+.5),w=pitch*.91
   for(let j=1;j<Math.min(8,floors);j++){
    const y=first+j*unit
    f.box(u,y,.534,w,.123,1.139,frame)
    f.box(u,y+.558,1.048,w,.969,.045,0x466164,'glass')
    f.box(u,y+1.05,1.048,w,.045,.055,frame,'metal')
    for(const s of sides)f.box(u+s*w*.49,y+.539,.52,.05,.995,1.063,frame)
   }
  }
 }
}

function frontage(site:Site,layer:Layer){
 if(site.low){lowFront(site.f!,site.block,site.low,layer);return}
 const a=layout(site)
 if(a.old){
  masonry(a,layer)
  escape(a,layer)
 }else modern(a,layer)
 if(a.shop)storefront(a,layer)
 else doorway(a,layer)
}

// Require a complete disk inside a single roof polygon, including courtyard
// checks. A bounding-box midpoint alone may be in the air over a lightwell.
function fits(b:Block,x:number,z:number,radius:number){
 if(!contains(b[7],x,z))return false
 for(const ring of b[7])for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
  const dx=ring[i]-ring[j],dz=ring[i+1]-ring[j+1],u=x-ring[j],v=z-ring[j+1]
  const t=clamp((u*dx+v*dz)/(dx*dx+dz*dz||1),0,1)
  if((u-t*dx)**2+(v-t*dz)**2<radius*radius)return false
 }
 return true
}
function waterTower(f:Front,u:number,d:number,y:number,seed:number){
 const size=3.41+(seed>>>4)%6*.125,h=size*1.082,legs=1.45+(seed>>>8)%5*.31
 const c=pick([0x7d6755,0x897666,0x766458,0x63574b,0x726053],seed>>>11)
 const span=size*.309
 for(const s of sides){
  for(const t of sides)f.box(u+s*span,y+legs*.5,d+t*span,.172,legs+.065,.172,steel,'metal')
  link(f,u+s*span,y+.04,d-span,u-s*span,y+legs,d-span,.077,steel)
  link(f,u+s*span,y+.04,d+span,u-s*span,y+legs,d+span,.077,steel)
  link(f,u-span,y+.04,d+s*span,u-span,y+legs,d-s*span,.077,steel)
  link(f,u+span,y+.04,d+s*span,u+span,y+legs,d-s*span,.077,steel)
  f.box(u+s*span,y+legs,d,.198,.21,span*2+.37,steel,'metal')
 }
 f.box(u,y+legs*.5,d,.189,legs,.193,steel,'metal')
 const bottom=y+legs+.065
 f.tube(u,bottom,d,size,h,c,'matte','drum')
 for(const fraction of [.04,.2,.42,.68,.938])f.tube(u,bottom+h*fraction,d,size+.054,.055,0x393532,'metal','drum')
 f.tube(u,bottom+h,d,size+.37,size*.29,0x56514b,'matte','peak')
 const front=d+size*.5+.094
 for(const side of sides){
  f.box(u+side*.228,bottom+h*.485,front,.04,h*1.25,.051,iron,'metal')
  for(const v of [bottom+.1,bottom+h-.11])f.box(u+side*.228,v,front-.097,.054,.042,.209,steel,'metal')
 }
 for(let i=0;i<=14;i++)f.box(u,bottom+h*(i/14*1.18-.106),front,.493,.037,.044,steel,'metal')
}

function roof(k:Kit,site:Site){
 const b=site.block,r=b[7][0],seed=seedOf(b),y=b[3]
 let length=0,offset=0
 for(let i=0;i<r.length;i+=2){
  const j=(i+2)%r.length,len=(r[j]-r[i])**2+(r[j+1]-r[i+1])**2
  if(len>length){length=len;offset=i}
 }
 const end=(offset+2)%r.length
 const f=k.face([r[end],r[end+1]],[r[offset],r[offset+1]])
 const spot=(u:number,d:number,rad:number)=>fits(b,...f.xz(u,d),rad)
 // Shallow ledges return across party walls. Taller masonry parapets have
 // a separate light coping. Restrict tiny edges on irregular rooftop tiers.
 const wall=pick([0x857b70,0x8b8178,0x827569,0x89837b,0x7d6e67],seed>>>9)
 const parapet=site.large?.39+(seed>>>11)%4*.086:.203
 for(let i=0;i<r.length;i+=2){
  const j=(i+2)%r.length
  const edge=k.face([r[j],r[j+1]],[r[i],r[i+1]])
  if(edge.l<2.4||r.length>44&&edge.l<7.2)continue
  const u=edge.l*.5
  if(!contains(b[7],...edge.xz(u,-.105)))continue
  edge.box(u,y+parapet*.5-.018,-.116,edge.l-.131,parapet+.035,.209,wall)
  if(site.large)edge.box(u,y+parapet,-.113,edge.l-.133,.077,.254,0xb9b4ac)
 }
 if(!site.large){
  // A chimney is usually close to a party wall. Occasional skylights and
  // low condenser boxes break up the long, narrow roof plates.
  const u=f.l*(.19+(seed%61)*.01)
  if(seed%7!==2&&spot(u,-.65,.56)){
   const c=pick([0x7f5143,0x896051,0x704c3d,0x725649,0xa28670],seed>>>11),h=.73+(seed>>>10)%7*.119
   f.box(u,y+h*.5,-.65,.82,h+.04,.449,c)
   f.box(u,y+h+.049,-.65,.906,.127,.544,0x908276)
   if(seed%3===1)f.box(u-.173,y+h+.24,-.65,.236,.28,.236,0x785849)
  }
  if(seed%4<2&&spot(f.l*.52,-2.7,1.16)){
   const skylight=seed%4===0
   f.box(f.l*.52,y+.212,-2.7,1.59,.44,1.16,0x8c8982)
   f.box(f.l*.52,y+.447,-2.7,1.42,.086,1,skylight?0x617379:0x454640,skylight?'glass':'matte')
  }
  return
 }
 const tank=(b[1]<=2||b[1]===12)&&y-k.terrain.at(site.x,site.z)>20.5&&y<79&&seed%7<2
 const c=pick([0x938d85,0xbcb5a7,0x928d81,0x86847d,0x848682],seed>>>9)
 const height=1.07+(seed>>>13)%6*.247
 const a=f.l*(.29+(seed>>>17)%39*.01)
 let added:number|null=null
 for(const [u,d] of [[a,-4.53],[f.l*.5,-7.33],[f.l*.334,-3.96],[f.l*.7,-3.82]]){
  if(!spot(u,d,3.11))continue
  if(tank)waterTower(f,u,d,y,seed)
  else{
   f.box(u,y+height*.5,d,4.11,height+.031,2.85,c)
   f.box(u,y+height,d,4.31,.18,3.12,0x69675f)
   for(const side of sides){
    f.box(u+side*.965,y+height+.119,d,1.61,.135,1.695,0x3b3f3d)
    f.box(u+side*.965,y+height+.207,d,.982,.058,1.01,0x646664)
    f.box(u,y+height*.51,d+side*1.432,3.61,height*.62,.065,steel)
   }
  }
  added=u
  break
 }
 if(added===null||f.l>20){
  for(const u of [f.l*.17,f.l*.82]){
   if(!spot(u,-2.216,1.32)||added!==null&&Math.abs(added-u)<5)continue
   f.box(u,y+.552,-2.216,1.82,1.131,1.66,c)
   f.box(u,y+1.13,-2.216,2.01,.143,1.691,0x545651)
   f.box(u,y+1.29,-2.216,1.25,.206,.957,0x87898a)
  }
 }
}

// One thin instanced pane per display. Project the viewing ray onto the rear
// shelves, lamps and front counter at different depths behind the real frame.
// No logos, lettering, downloaded imagery or assumed occupants.
function displayGlass(palette:Finishes){
 const glass=palette.get('glass')
 return new T.ShaderMaterial({
  uniforms:glass.uniforms,vertexShader:/*glsl*/`
   varying vec3 wp,wn,albedo;
   varying vec2 st,origin;
   void main(){
    mat4 m=modelMatrix*instanceMatrix;
    wp=(m*vec4(position,1.)).xyz;
    wn=normalize(mat3(m)*normal);
    albedo=instanceColor;
    origin=m[3].xz;
    st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:common+/*glsl*/`
   varying vec3 wp,wn,albedo;
   varying vec2 st,origin;
   uniform samplerCube envTex;
   uniform vec3 probeCenter;
   uniform float reflectOn;
   void main(){
    vec3 n=normalize(wn),eye=normalize(cameraPosition-wp);
    float facing=max(dot(n,eye),.074);
    vec2 dir=vec2(dot(eye,vec3(n.z,0.,-n.x)),eye.y)/facing;
    vec2 ray=dir*vec2(.61,.46);
    vec2 rear=st-ray*1.72;
    vec2 mid=st-ray*.91;
    vec2 nearPane=st-ray*.33;
    // Recessed retail wall. Its display rhythm continues into the next bay.
    float bay=hash(floor(origin*10.)*.017);
    float seed=albedo.r*337.+bay*3.;
    float variant=hash(vec2(albedo.g*337.,1.4));
    vec3 room=albedo*(.42+.24*smoothstep(-.2,.8,rear.y));
    vec3 lamp=vec3(1.,.805,.552);
    if(albedo.r>.41){
     vec2 cell=vec2(rear.x*(7.+variant*4.),rear.y*(3.27+variant*.81)+.1);
     vec2 pos=fract(cell),id=floor(cell);
     float key=hash(id+seed);
     float plank=1.-smoothstep(.049,.086,abs(pos.y-.066));
     float goods=step(abs(pos.x-.5),.23+key*.21)*step(.12,pos.y)*step(pos.y,.39+key*.47);
     float hue=hash(id+2.44+seed);
     vec3 objects=mix(vec3(.191,.161,.114),vec3(.759,.643,.482),hue);
     objects=mix(objects,vec3(.482,.243,.194),.57*step(.924,key));
     objects*=.78+.22*smoothstep(.08,.27,pos.x);
     room=mix(room,objects,goods*.72)+plank*vec3(.178,.121,.07);
     room*=.65+.45*pos.y;
     room+=lamp*.34*exp(-20.*abs(pos.y-.944));
    }else{
     float u=abs(fract(rear.x*2.)-.5);
     room*=.82+.24*smoothstep(.425,.458,u);
     room+=lamp*.19*exp(-7.*abs(rear.y-.83));
    }
    if(rear.y>1.)room=vec3(.192,.166,.123);
    if(rear.y<0.)room=.28*albedo;
    // Suspended lights and a warm pool of light on the worktop.
    vec2 light=vec2(fract(mid.x+variant)-.5,mid.y-.785-.071*variant);
    float r=length(light*vec2(.78,1.));
    if(bay>.3){
     room+=lamp*(.135*exp(-9.*r)+.64*(1.-smoothstep(.021,.032,r)));
     room*=1.-.64*step(.026,light.y)*step(abs(light.x),.006);
    }
    float edge=.32+.156*variant;
    if(nearPane.y<edge){
     float band=abs(fract(nearPane.x*4.)-.5);
     room=albedo*(.345+.276*nearPane.y+.128*smoothstep(.4,.485,band));
     room+=lamp*.33*exp(-75.*abs(nearPane.y-edge));
    }
    float border=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
    room*=.48+.52*smoothstep(0.,.092,border);
    vec3 rdir=reflect(-eye,n);
    vec3 sky=skyColor(rdir)*(.45+.55*smoothstep(-.08,.4,rdir.y));
    if(reflectOn>.5&&probe<.5){
     vec3 p=wp-probeCenter;
     sky=textureCube(envTex,normalize(rdir+p/max(38.,length(p)*1.6))).rgb;
    }
    float fres=.38+.53*pow(1.-facing,2.6);
    vec3 color=mix(room,sky*vec3(.763,.865,.923),fres);
    gl_FragColor=vec4(finish(color,wp),1.);
   }`
 })
}

function tankWood(palette:Finishes){
 const matte=palette.get('matte')
 return new T.ShaderMaterial({
  uniforms:matte.uniforms,vertexShader:matte.vertexShader,
  fragmentShader:common+/*glsl*/`
   varying vec3 wp,wn,albedo;
   varying vec2 st;
   void main(){
    vec3 n=normalize(wn);
    float u=st.x*74.;
    float aa=fwidth(u);
    float seam=1.-smoothstep(.012,.046+aa*.51,min(fract(u),1.-fract(u)));
    float variation=hash(vec2(floor(u),.1))-.5;
    float grain=valueNoise(st*vec2(278.,9.))-.5;
    float textureScale=(1.-smoothstep(.21,.94,aa))*(1.-abs(n.y));
    vec3 wood=albedo*(1.+(.208*variation+.096*grain-.22*seam)*textureScale);
    wood*=.86+.14*smoothstep(0.,.43,st.y);
    vec3 c=illuminate(wood,wp,n,.94,visibility(wp,n));
    gl_FragColor=vec4(finish(c,wp),1.);
   }`
 })
}

// All packets use one set of shared primitive meshes. Finishes is shared with
// the rest of the world, so shadows, probe reflections and haze agree.
function geometry(type:string){
 if(type==='display')return new T.PlaneGeometry()
 if(type==='arch'){
  const shape=new T.Shape()
  shape.absarc(0,0,.5,0,Math.PI,false)
  shape.absarc(0,0,.412,Math.PI,0,true)
  shape.closePath()
  return new T.ExtrudeGeometry(shape,{depth:1,curveSegments:6,bevelEnabled:false}).translate(0,0,-.5)
 }
 if(type==='drum'||type==='peak'){
  const shape=new T.CylinderGeometry(type==='peak'?.025:.5,.5,1,16).toNonIndexed()
  shape.computeVertexNormals()
  return shape
 }
 return new T.BoxGeometry()
}
const gridSize=72,limit=touch?49500:99000
const streetRange=touch?[77,43,23]:[110,64,35]
const roofRange=touch?206:283
const grid=(x:number)=>Math.floor(x/gridSize)

export class Architecture{
 group=new T.Group()
 private kit:Kit
 private sectors=new Map<number,Site[]>()
 private batches=new Map<string,T.InstancedMesh>()
 private cache=new Map<number,Packet>()
 private last=new T.Vector3(Infinity,0,0)
 private lastShadow=this.last.clone()
 private maxHalf=0
 triangles=0
 constructor(palette:Finishes,terrain:HeightField,blocks:Block[],fronts:number[][],excluded:Set<number>,zones:Atlas['zones']={}){
  this.group.name='Inferred architecture'
  const k=this.kit=new Kit(palette,terrain)
  const areas=Object.entries(zones).flatMap(([name,polygons])=>polygons.map(rings=>({name,rings,...extents(rings[0])})))
  const index=(item:Site)=>{
   if(item.f)for(const zone of areas){
    if(item.x<zone.l||item.x>zone.a||item.z<zone.t||item.z>zone.b)continue
    if(contains(zone.rings,item.x,item.z)){item.district=zone.name;break}
   }
   const key=grid(item.x)*4096+grid(item.z)
   let sector=this.sectors.get(key)
   if(!sector){sector=[];this.sectors.set(key,sector)}
   sector.push(item)
  }
  const allowed=(b:Block)=>!!modules[b[1]]&&!excluded.has(b[0])
  let key=0
  for(const [i,x,z,u,v,setback] of fronts){
   const block=blocks[i]
   if(!block||!allowed(block)||!block[9])continue
   const f=k.face([x,z],[u,v])
   if(f.l<3.2)continue
   this.maxHalf=Math.max(this.maxHalf,f.l*.5)
   index({key:key++,block,f,x:(x+u)*.5,z:(z+v)*.5,setback,large:false})
  }
  indexLowRise(k,blocks,excluded,(block,f,low,setback)=>{
   this.maxHalf=Math.max(this.maxHalf,f.l*.5)
   const [x,z]=f.xz(f.l*.5)
   index({key:key++,block,f,low,x,z,setback,large:false})
  })
  // Use both the BIN and footprint seed. Placeholder BINs can be shared by
  // many unrelated buildings. Only dress the highest recovered roof section.
  const highest=new Map<number,Block>()
  for(const b of blocks){
   const id=b[0]*65536+b[5]
   if(!highest.has(id)||highest.get(id)![3]<b[3])highest.set(id,b)
  }
  for(const block of highest.values()){
   if(!allowed(block)||block[3]-block[2]<3.5)continue
   const {x,z,l,t,a,b}=extents(block[7][0])
   const large=(block[1]!==0&&(a-l)*(b-t)>340)||block[3]-block[2]>20
   index({key:key++,block,x,z,setback:0,large})
  }
 }

 private mesh(key:string,type:string,mat:Coating){
  const existing=this.batches.get(key)
  if(existing)return existing
  const g=geometry(type)
  // Every display also requires at least three regular framing boxes.
  const cost=type==='display'?36:(g.index?.count??g.attributes.position.count)/3
  const max=Math.floor(limit/cost)
  const palette=this.kit.palette
  const finish=type==='display'?displayGlass(palette):key==='drum_matte'?tankWood(palette):palette.get(mat)
  const mesh=new T.InstancedMesh(g,finish,max)
  mesh.name='Architecture '+key
  mesh.count=0
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  if(type!=='display')mesh.layers.enable(1)
  mesh.frustumCulled=false
  this.batches.set(key,mesh)
  this.group.add(mesh)
  return mesh
 }

 private build(site:Site,layer:Layer){
  if(layer===3)roof(this.kit,site)
  else frontage(site,layer)
  const parts:Part[]=[]
  let triangles=0
  for(const [key,part] of this.kit.pending){
   const target=this.mesh(key,part.type,part.mat)
   const g=target.geometry
   triangles+=((g.index?.count??g.attributes.position.count)/3)*(part.colors.length/3)
   parts.push({target,matrices:new Float32Array(part.data),colors:new Float32Array(part.colors)})
  }
  this.kit.pending.clear()
  return {parts,triangles}
 }

 update(x:number,z:number,y:number):boolean{
  if((x-this.last.x)**2+(y-this.last.y)**2+(z-this.last.z)**2<16)return false
  this.last.set(x,y,z)
  const requests:Request[]=[]
  const range=Math.max(roofRange,streetRange[0]+this.maxHalf)
  for(let i=grid(x-range);i<=grid(x+range);i++)for(let j=grid(z-range);j<=grid(z+range);j++){
   const sites=this.sectors.get(i*4096+j)
   if(!sites)continue
   for(const site of sites){
    const dx=x-site.x,dz=z-site.z,f=site.f,b=site.block
    if(f){
     const along=clamp(dx*f.dx+dz*f.dz,-f.l*.5,f.l*.5)
     const ground=Math.max(0,y-b[2]-5)
     const dist=Math.hypot(dx-f.dx*along,dz-f.dz*along,ground)
     // A small penalty on the back faces reserves detail for the visible side
     // of the street, even on closely packed blocks.
     const behind=dz*f.dx-dx*f.dz<-.75
     for(const layer of [0,1,2] as const){
      const priority=(dist+1.6)*(behind?1.8:1)/streetRange[layer]
      if(priority>1)break
      requests.push({site,layer,priority})
     }
    }else{
     const range=site.large?roofRange:roofRange*clamp(.58+(y-b[3])*.021,.34,.68)
     const priority=Math.hypot(dx,dz,(y-b[3])*.67)/range+(y<b[2]+5?.134:0)
     if(priority<1)requests.push({site,layer:3,priority})
    }
   }
  }
  requests.sort((a,b)=>a.priority-b.priority)
  for(const mesh of this.batches.values())mesh.count=0
  this.triangles=0
  const keep=new Map<number,Packet>()
  for(const {site,layer} of requests){
   const id=site.key*4+layer
   if((layer===1||layer===2)&&!keep.has(id-1))continue
   const packet=this.cache.get(id)??this.build(site,layer)
   if(this.triangles+packet.triangles>limit)continue
   keep.set(id,packet)
   this.triangles+=packet.triangles
   for(const {target,colors,matrices} of packet.parts){
    target.instanceMatrix.array.set(matrices,target.count*16)
    target.instanceColor!.array.set(colors,target.count*3)
    target.count+=colors.length/3
   }
   if(this.triangles>limit-12)break
  }
  this.cache=keep
  for(const mesh of this.batches.values()){
   mesh.visible=mesh.count>0
   if(!mesh.visible)continue
   for(const att of [mesh.instanceMatrix,mesh.instanceColor!]){
    att.clearUpdateRanges()
    att.addUpdateRange(0,mesh.count*att.itemSize)
    att.needsUpdate=true
   }
  }
  // Small trim switches shouldn't force a full shadow pass at walking cadence.
  if(this.lastShadow.distanceToSquared(this.last)<18*18)return false
  this.lastShadow.copy(this.last)
  return true
 }
}
