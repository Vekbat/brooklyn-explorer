import * as T from 'three'
import survey from '../../data/southWilliamsburg.json'
import {type Kit,type Front,type Coating} from '../kit'
import {stationY} from '../williamsburgBridgeLayout'
import {District,sides} from './core'

const web=0x435853,flange=0x7b9284,steel=0x959c9b,iron=0x273533,slate=0x514940
const enamel=0x182024,ochre=0xe2ad40
export const entrances=survey.entrances as [number,number,number,string,string][]

// A sloped box in the longitudinal frame. Beams with unequal cross-section
// need a fixed roll around their length to keep the road-facing web upright.
function run(f:Front,a:number,b:number,y:number,Y:number,d:number,h:number,depth:number,c:number,mat:Coating='matte'){
 const q=new T.Quaternion().setFromEuler(new T.Euler(0,f.yaw,Math.atan2(Y-y,b-a),'YXZ'))
 f.kit.put('box',...f.at((a+b)/2,(y+Y)/2,d),Math.hypot(b-a,Y-y),h,depth,c,mat,q)
}

function station(city:District,f:Front,start:number,end:number,y:(u:number)=>number,index:number){
 const mid=(start+end)/2,n=Math.ceil((end-start)/6),pitch=(end-start)/n
 const roof=index===0?0x954339:0x923f36
 for(const side of sides){
  // Hewes' north building line comes within 9.63 m of the track axis.
  const outer=side<0?9.16:9.72,out=side*outer,width=outer-5.84,centre=(outer+5.84)/2
  for(let j=0;j<n;j++){
   const a=start+j*pitch,b=a+pitch,top=y(a)+1.24,next=y(b)+1.24
   const covered=j>=2&&(index===6||j<n-2)
   city.block(f,(a+b)/2,side*centre,pitch,width,Math.min(top,next)-.94,Math.max(top,next),false)
   city.block(f,(a+b)/2,out,pitch,.17,Math.min(top,next),Math.max(top,next)+2.48,false)
   if(covered)city.block(f,(a+b)/2,side*centre,pitch,width+.2,Math.min(top,next)+2.95,Math.max(top,next)+3.32,false)
   if(!city.draw)continue
   const beam=(h:number,d:number,t:number,w:number,c:number)=>run(f,a-.009,b+.009,top+h,next+h,side*d,t,w,c)
   beam(-.46,centre,.92,width,web)
   beam(-.085,centre,.17,width,0xa69d8a)
   beam(.012,6.13,.036,.43,ochre)
   beam(1.26,outer,2.49,.16,j%3?0x637975:0x6d827c)
   beam(2.51,outer,.095,.22,flange)
   f.box(a,top+1.29,out,.15,2.72,.24,iron)
   if(covered){
    beam(3.09,centre,.26,width+.2,roof)
    beam(2.93,5.92,.22,.19,0xd9ccac)
    run(f,a,b,top+2.83,next+2.83,side*7.01,.092,.126,0xffe0af,'dusk')
    f.box(a,top+1.56,side*8.72,.17,3.12,.17,iron)
    f.box(a,top+2.85,side*centre,.17,.22,width+.2,iron)
   }
   if(j%4===2)f.box(a+pitch/2,(top+next)/2+1.63,side*(outer-.13),3.36,.53,.13,enamel)
  }
 }
 if(city.draw){
  const name=index===0?'Hewes St':index===3?'Lorimer St':'Flushing Av'
  for(const side of sides){
   const sign=f.kit.face(f.xz(mid-side*2,side*(side<0?9.32:9.88)),f.xz(mid+side*2,side*(side<0?9.32:9.88)))
   f.kit.text(sign,2,y(mid)+2.5,0,4,.75,name,'#f2eee2','#152122','bold 113px Arial',0,96)
  }
 }
}

function stairs(city:District,k:Kit,index:number,deck:Front,y:(u:number)=>number){
 const [x,z,angle,name]=entrances[index]
 const f=k.face([x,z],[x+Math.cos(angle),z-Math.sin(angle)])
 const h=f.h(0),[X,Z]=f.xz(10.4),s=(X-deck.a[0])*deck.dx+(Z-deck.a[1])*deck.dz
 const landing=y(s)-2.05
 const n=36,rise=(landing-h)/n,runLength=10.4
 // Preserve headroom from the street beneath the elevated cross-passage.
 city.block(f,5.18,0,10.62,2.08,h-.4,landing+1.16)
 city.block(f,11.15,0,1.5,2.14,landing-.46,landing+1.16,false)
 if(!city.draw)return
 const t=runLength/n
 for(let j=0;j<n;j++){
  f.box((j+.5)*t,h+(j+.5)*rise,0,t+.008,rise+.01,1.83,j%2?0x85857d:0x969389)
  f.box(j*t+.028,h+(j+1)*rise,0,.05,.026,1.8,0xc4b9a2)
 }
 run(f,0,10.4,h-.16,landing-.16,0,.38,1.92,web)
 f.box(11.15,landing-.21,0,1.5,.42,2.11,web)
 for(const side of sides){
  const d=side*.951
  run(f,0,10.4,h+.15,landing+.15,d,.77,.16,web)
  run(f,0,10.4,h+1.08,landing+1.08,d,.084,.11,steel)
  for(let j=0;j<=12;j++)f.box(j*t*3,h+j*rise*3+.74,d,.059,.79,.073,web)
  for(const a of [0,10.4]){
   const top=a?landing+1.1:h+3.21,low=f.h(a,d)-.22
   f.box(a,(low+top)/2,d,.145,top-low,.16,iron)
  }
 }
 const sign=k.face(f.xz(-.12,-1.05),f.xz(-.12,1.05))
 sign.box(1.05,h+2.87,0,2.16,.65,.145,enamel)
 sign.box(1.05,h+3.16,.079,2.13,.052,.035,0xf4efe1)
 sign.box(1.05,h+2.49,0,1.79,.064,.12,0xffdead,'dusk')
 k.text(sign,.753,h+2.858,.08,1.36,.34,name,'#fff8e6',null,'bold 115px Arial',0,96)
 for(let j=0;j<2;j++)k.text(sign,1.61+j*.286,h+2.852,.08,.25,.25,j?'M':'J','#ffffff',j?'#cc5829':'#825139','bold 114px Arial',0,64)
}

export function broadway(city:District){
 // Main axis connected to the existing Marcy el. Hold the station grades
 // shallower than the descending road. Stop at the Flushing Avenue boundary.
 const levels=[stationY(288),15,13,12.2,14.8,15.7,18.1,18.6]
 for(const [i,[x,z,X,Z,...posts]] of survey.axis.entries()){
  const k=city.kit(),f=k.face([x,z],[X,Z])
  // NOAA first-return medians over the centre track, in NAVD88 metres.
  const y=(u:number)=>{
   if(i===0)return u<60?levels[0]+(18.12-levels[0])*u/60:
    u<150?18.12-(u-60)*.009:17.31-(u-150)*2.31/(f.l-150)
   if(i===3)return u<60?12.2-u*.005:u<285?11.9:11.9+(u-285)*2.9/(f.l-285)
   return levels[i]+(levels[i+1]-levels[i])*u/f.l
  }
  const n=Math.ceil(f.l/12)
  for(let j=0;j<n;j++){
   const a=j*f.l/n,b=(j+1)*f.l/n,lo=y(a),hi=y(b)
   city.block(f,(a+b)/2,0,b-a+.16,12.4,Math.min(lo,hi)-1.52,Math.max(lo,hi)+.41,false)
   if(!city.draw)continue
   const left=a-(j===0?.68:.1),right=b+(j===n-1?.68:.1)
   const beam=(h:number,d:number,t:number,w:number,c:number)=>run(f,left,right,lo+h,hi+h,d,t,w,c)
   beam(-.62,0,1.08,12.39,iron)
   beam(-.135,0,.22,12.34,slate)
   for(const q of sides){
    beam(-.47,q*6.07,1.57,.26,web)
    beam(-1.21,q*6.07,.12,.41,flange)
    beam(.305,q*6.07,.08,.38,flange)
    beam(-1.21,q*2,.32,.44,web)
    for(const line of [-1,0,1])beam(.128,line*3.62+q*.718,.14,.137,steel)
   }
   for(let u=a;u<b-.2;u+=1)f.box(u,y(u),0,.212,.113,11.43,0x534338)
  }
  for(const u of posts){
   const cap=y(u)-1.83
   city.block(f,u,0,.91,12.64,cap-.51,cap+.82,false)
   if(city.draw){
    f.box(u,cap,0,.85,.98,12.64,web)
    f.box(u,cap-.51,0,.95,.11,12.66,flange)
   }
   for(const q of sides){
    const d=q*5.25,h=f.h(u,d)-.22
    city.block(f,u,d,.78,.72,h,cap)
    if(!city.draw)continue
    f.box(u,(h+cap)/2,d,.39,cap-h,.52,web)
    f.box(u,h+.64,d,.75,1.28,.71,iron)
    f.box(u,h+1.31,d,.8,.13,.75,flange)
    for(const sign of sides)f.box(u,(h+cap)/2,d+sign*.27,.58,cap-h,.069,flange)
    k.beam(f.at(u,cap-2,d),f.at(u,cap,d-q*2.44),.31,web,'matte','box')
   }
  }
  if(i===0||i===3){
   const a=i===0?40:126,b=i===0?221:308
   station(city,f,a,b,y,i)
   // Cull the stair treads and their small letter panels independently
   // of the kilometre-scale viaduct. Keep the side platforms at distance.
   for(const end of [0,1]){
    const detail=city.kit()
    for(const j of [0,1])stairs(city,detail,(i===0?0:4)+end*2+j,f,y)
    city.add(detail,'Broadway · entrance pair '+i+'/'+end,f.xz(end?b:a),255)
   }
   for(const u of [a+11,b-11]){
    const w=i===0&&u>b-20?28:17
    const d=i===0?1.05:0,width=i===0?20.36:20
    city.block(f,u,d,w,width,y(u)-2.72,y(u)-1.45,false)
    if(city.draw){
     run(f,u-w/2,u+w/2,y(u-w/2)-2.34,y(u+w/2)-2.34,d,.61,width,web)
     for(const side of sides){
      run(f,u-w/2,u+w/2,y(u-w/2)-.91,y(u+w/2)-.91,d+side*(width/2-.09),2.2,.15,iron)
      for(let j=1;j<w;j+=2)f.box(u+j-w/2,y(u+j-w/2)-.77,d+side*(width/2+.02),1.78,.84,.13,0x8d9a91)
     }
    }
   }
  }
  if(i===6){
   // A single stair meets the north sidewalk of Flushing Avenue. Its
   // red roof turns west, perpendicular to the edge of the platform.
   station(city,f,3,f.l,y,i)
   const detail=city.kit()
   stairs(city,detail,8,f,y)
   const h=y(1),[px,pz,a]=entrances[8]
   const stair=k.face([px,pz],[px+Math.cos(a),pz-Math.sin(a)])
   city.block(stair,5.38,0,11.23,2.17,stair.h(0)+3.04,h+1.43,false)
   city.block(f,2.5,-7.37,7.54,15.54,h-2.69,h+1.17,false)
   if(city.draw){
    run(stair,-.12,10.97,stair.h(0)+3.23,h+1.22,0,.18,2.16,0x9a4038)
    for(const side of sides){
     run(stair,-.12,10.97,stair.h(0)+3.12,h+1.11,side*1.04,.21,.14,web)
     stair.box(10.4,h-.54,side*.95,.13,3.33,.13,web)
    }
    f.box(2.5,h-2.33,-7.37,7.54,.57,15.54,web)
    for(const side of sides){
     f.box(2.5+side*3.68,h-.51,-6.66,.17,3.17,13.47,iron)
     for(let j=0;j<6;j++)f.box(2.5+side*3.79,h-.49,-1.11-j*2.14,.08,1.21,1.87,0x87948c)
    }
   }
   city.add(detail,'Flushing Avenue · north stair',stair.xz(5),235)
  }
  city.add(k,'Broadway · elevated '+i,f.xz(f.l/2),820+f.l*.57)
 }
}
