import * as T from 'three'
import type {HeightField} from '../data'
import {Drawing,enamel,ivory,lamp,type Palette} from './drawing'

const copper:Palette={iron:[0x633b36,.64],paint:[0xc56f44,.54],edge:[0xffc985,.82],wood:[0x974731,.55]}
const patina:Palette={iron:[0x153e48,.62],paint:[0x3d8d89,.54],edge:[0x9ff1d9,.82],wood:[0x235c58,.57]}
const sides=[-1,1]

/** Render only the downtown sample of each line. Station centres are
 * distances along the two street axes, not geolocated engineering plans. */
export function elevated(myrtle:boolean,height:HeightField,material:T.Material){
 const group=new T.Group(),p=myrtle?patina:copper
 const [ox,oz,bearing,count]=myrtle?[-355,-311.4,.0495,66]:[-510,-126.3,.5228,60]
 const dx=1/Math.hypot(1,bearing),dz=dx*bearing
 const grade:number[]=[]
 const bay=17
 for(let i=0;i<=count;i++){
  grade.push(height.at(ox+i*bay*dx,oz+i*bay*dz))
 }
 const drawing=()=>new Drawing((u,v,d)=>{
  const i=Math.min(count-1,Math.max(0,Math.floor(u/bay)))
  return [ox+u*dx-d*dz,v+grade[i]+(grade[i+1]-grade[i])*(u/bay-i),oz+u*dz+d*dx]
 })
 const centres=myrtle?[111,679]:[456]
 // Island platforms split the two tracks. The Fulton station has staggered
 // platforms on the outer sides, so its two tracks can run straight through.
 function offset(u:number){
  if(!myrtle)return 1.78
  const dist=Math.min(...centres.map(c=>Math.abs(c-u)))
  return 1.78+1.7*(1-T.MathUtils.smoothstep(dist,53,108))
 }
 for(let start=0;start<count;start+=6){
  const iron=drawing(),fine=drawing()
  for(let j=start;j<start+6;j++){
   const x=j*bay,a=offset(x),b=offset(x+bay)
   const post=a+1.6
   iron.box(x,5.63,0,.65,.65,post*2+1,p.iron)
   iron.box(x,5.32,0,.75,.086,post*2+1.15,p.edge)
   for(const s of sides){
    const z=s*post
    iron.box(x,2.68,z,.45,5.84,.44,p.paint)
    iron.box(x,.24,z,.67,.72,.69,p.iron)
    iron.box(x,.59,z,.78,.13,.74,p.edge)
    iron.bar(x,3.33,z,x,5.41,z-1.85*s,.27,p.paint)
    fine.box(x,2.98,z+s*.23,.51,4.73,.055,p.edge)
    fine.box(x,3,z+s*.265,.31,4.67,.06,p.iron)
    for(const yy of [1.04,4.84]){
     fine.box(x,yy,z,.6,.52,.65,p.iron)
     for(const i of sides)for(const h of sides)fine.box(x+i*.19,yy+h*.138,z+s*.33,.075,.075,.08,p.edge)
    }
    for(const t of sides){
     fine.bar(x,4.05,z,x+t*2.2,5.94,z,.22,p.iron)
     fine.bar(x,4.7,z,x+t*1.45,5.96,z,.09,p.edge)
    }
    // Graded ties and a lattice between the paired riveted girders.
    for(const t of sides){
     const u=s*a+t*.72,v=s*b+t*.72
     iron.panel([x,5.87,u],[x+bay,5.87,v],[x+bay,6.58,v],[x,6.58,u],p.iron)
     iron.panel([x,6.84,u-.074],[x+bay,6.84,v-.074],[x+bay,6.84,v+.074],[x,6.84,u+.074],ivory)
     iron.panel([x,6.58,u-.21],[x+bay,6.58,v-.21],[x+bay,6.58,v+.21],[x,6.58,u+.21],p.paint)
     fine.panel([x,6.61,u],[x+bay,6.61,v],[x+bay,6.85,v],[x,6.85,u],p.edge)
    }
    for(let i=0;i<20;i++){
     const f=(i+.5)/20
     fine.box(x+bay*f,6.62,s*(a+f*(b-a)),.23,.15,2.62,p.paint)
    }
    if(a===b){
     const rail=s*(a+1.3)
     iron.box(x+bay/2,6.56,rail,bay,.12,.14,p.edge)
     iron.box(x+bay/2,5.87,rail,bay,.11,.14,p.edge)
     for(let i=0;i<12;i++){
      const y=i%2?.63:0
      fine.bar(x+i*bay/12,5.9+y,rail,x+(i+1)*bay/12,6.53-y,rail,.097,p.paint)
     }
    }
   }
  }
  iron.finish(group,material,'Twin tracks and ironwork',850)
  fine.finish(group,material,'Latticework, ties and rivets',165)
 }
 for(const u of centres){
  const station=drawing()
  if(myrtle){
   const first=u===centres[0]
   platform(station,p,u,0,3.66,first?'BRIDGE – JAY STS.':'NAVY STREET',first?-1:1)
  }else{
   platform(station,p,u-18,-4.82,2.96,'DUFFIELD ST.',-1)
   platform(station,p,u+18,4.82,2.96,'ELM PLACE',1)
  }
  station.finish(group,material,'Station, stairs and enamel signs',610,2)
 }
 const cars=drawing()
 for(let i=-1;i<=1;i++)car(cars,p,centres[0]+i*15.7,myrtle?-3.48:1.78,myrtle)
 cars.finish(group,material,'Wooden gate cars',540,3)
 if(!myrtle){
  const wreath=drawing()
  // A florist hung a farewell wreath on a pillar in 1940. Its position is illustrative.
  const x=24*bay,z=3.74
  for(let i=0;i<20;i++){
   const a=i*Math.PI/10
   wreath.box(x+.45*Math.cos(a),2.5+.53*Math.sin(a),z,.22,.23,.15,[0x437965,.83])
   if(i%2===0)wreath.box(x+.44*Math.cos(a),2.5+.53*Math.sin(a),z+.09,.106,.095,.075,ivory)
  }
  for(const s of sides)wreath.bar(x,2.02,z+.12,x+.21*s,1.47,z+.12,.14,enamel)
  wreath.finish(group,material,'A florist’s farewell',108,4)
 }
 return group
}

function platform(g:Drawing,p:Palette,c:number,d:number,width:number,title:'DUFFIELD ST.'|'ELM PLACE'|'BRIDGE – JAY STS.'|'NAVY STREET',exit:number){
 const island=d===0,w=width/2
 g.box(c,7.5,d,82,.34,width,p.wood)
 g.box(c,7.11,d,81,.5,width-.34,p.iron)
 for(const s of sides){
  const edge=d+s*w
  g.box(c,7.67,edge,82,.075,.19,ivory)
  for(let i=-5;i<=5;i++){
   const x=c+7.6*i
   if(s===1)g.box(x,6.33,d,.34,.43,width+1.22,p.paint)
   if(!island&&s===1)g.bar(x,4.82,d-1.5*Math.sign(d),x,6.32,d+1.26*Math.sign(d),.2,p.iron)
   if(Math.abs(i)<=3){
    g.box(x,9,d+s*.36,.14,2.85,.15,p.iron)
    g.bar(x,9.29,d+s*.35,x,10.36,edge,.12,p.paint)
   }else if(s===1){
    g.box(x,8.98,d,.095,2.58,.095,p.iron)
    g.box(x,10.34,d,.36,.49,.36,lamp)
    g.box(x,10.63,d,.43,.11,.43,p.iron)
   }
  }
  g.panel([c-25,10.94,d],[c+25,10.94,d],[c+25,10.35,edge+s*.31],[c-25,10.35,edge+s*.31],p.paint)
  g.box(c,10.3,edge+s*.31,50,.21,.13,p.edge)
  for(const x of [c-16,c+16]){
   g.box(x,9.8,edge,5.99,.98,.11,p.iron)
   g.sign(x,9.8,edge+s*.067,5.85,.87,title,s)
   for(const t of sides)g.box(x+t*2.15,10.31,edge,.06,.55,.06,p.paint)
  }
  if(!island&&Math.sign(d)===s){
   g.box(c,8.64,edge,82,.1,.11,p.edge)
   for(let i=-27;i<=27;i++)g.box(c+1.5*i,8.15,edge,.05,1,.065,p.iron)
  }
 }
 // A stair to the sidewalk, with a transverse landing at the island stops.
 const end=c+exit*41,z=island?exit*6.16:d+exit*.84
 g.box(end,6.88,z/2,2.8,.27,Math.abs(z)+1.85,p.paint)
 for(const s of sides){
  g.bar(end,6.9,z+.83*s,end+exit*11.5,.05,z+.83*s,.18,p.iron)
  g.bar(end,7.96,z+.83*s,end+exit*11.5,1.11,z+.83*s,.1,p.edge)
 }
 for(let i=0;i<38;i++){
  const x=end+exit*11.5*i/38,y=6.93*(1-i/38)
  g.box(x,y,z,.31,.145,1.7,p.wood)
  if(i%3===0)for(const s of sides)g.box(x,y+.52,z+.82*s,.052,1.1,.055,p.paint)
 }
 for(const side of sides)g.sign(end,6.34,z+side*.96,4.86,.82,title,side)
}

function car(g:Drawing,p:Palette,c:number,d:number,myrtle:boolean){
 g.box(c,7.55,d,15.3,.32,2.85,p.iron)
 g.box(c,8.21,d,12.63,1.03,2.79,p.wood)
 g.box(c,9.86,d,12.65,.29,2.8,p.paint)
 g.box(c,10.12,d,15.47,.32,3.01,p.iron)
 g.box(c,10.42,d,13.18,.32,1.97,p.paint)
 g.box(c,10.64,d,13.32,.14,2.12,p.edge)
 for(const s of sides){
  const z=d+1.41*s
  // Roof cornice, clerestory and footboard.
  g.box(c,9.98,z,15.49,.09,.24,ivory)
  g.box(c,7.45,z,15.18,.12,.23,p.edge)
  g.box(c,8.65,z,12.7,.082,.073,p.edge)
  g.box(c,7.76,z,15.26,.07,.08,p.edge)
  for(let i=-5;i<=5;i++){
   const x=c+i*1.12
   g.window(x,9.18,z,s,Math.floor(i+12+c)%6)
   g.box(x+.51,9.18,z,.114,1.14,.11,p.paint)
   g.box(x,9.53,z+.03*s,1.1,.048,.048,p.iron)
   g.box(x,10.43,d+s*.99,.81,.16,.05,ivory)
   g.box(x,8.23,z+s*.025,.927,.68,.04,p.iron)
   g.box(x,8.23,z+s*.049,.845,.6,.04,p.wood)
  }
  g.sign(c,8.14,z+.081*s,3.3,.49,myrtle?'MYRTLE AVE.':'FULTON ST.',s)
  for(const t of sides){
   const x=c+t*6.91
   g.box(c+t*4.76,7.16,d+s*.97,2.83,.54,.46,enamel)
   g.box(c+t*7.43,8.84,z,.1,2.41,.11,p.edge)
   g.box(x,8.68,z,1.29,.075,.1,p.edge)
   for(let i=-1;i<=1;i++)for(const lean of sides){
    g.bar(x+i*.32-.15*lean,7.76,z,x+i*.32+.15*lean,8.66,z,.047,p.paint)
   }
   g.box(c+t*6.33,8.53,d+s*.89,.13,1.61,.97,p.paint)
   g.box(c+t*6.33,9.14,d+s*.86,.09,1.11,.72,lamp)
   g.box(c+t*7.54,8.37,d+s*.84,.18,.4,.4,p.iron)
   g.box(c+t*7.64,8.37,d+s*.84,.14,.27,.29,ivory)
   g.box(c+t*7.43,8.83,d+s*.52,.11,2.3,.08,p.edge)
  }
  g.box(c+6.33*s,8.78,d,.09,2.26,.72,p.iron)
  g.box(c+7.5*s,8.24,d,.118,.98,2.86,p.paint)
  g.box(c+7.53*s,8.76,d,.12,.084,2.87,ivory)
  g.box(c+7.58*s,8.26,d,.13,.72,1.11,p.iron)
  g.box(c+7.64*s,8.28,d,.12,.46,.48,lamp)
  g.box(c+7.52*s,7.14,d,.65,.28,.41,enamel)
 }
}
