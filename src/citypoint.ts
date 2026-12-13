import {shops} from './retail'
import {fleetEntry} from './fleet'
import * as T from 'three'
import {Kit,Front,Finishes,random,XZ} from './kit'
import {HeightField,Block} from './data'
const stone=0xcec6b9,light=0xdad5c8,shadow=0x73695e,bronze=0x685341,dark=0x23282a, teal=0x49877b
function pillar(f:Front,x:number,y:number,d:number,h:number,w:number,fluted=true){
 const k=f.kit
 f.box(x,y+.44,d,w*1.53,.9,w*1.52,0xa09889)
 f.tube(x,y+.89,d,w*1.49,.15,light)
 f.tube(x,y+1.04,d,w*1.25,.18,stone)
 f.tube(x,y+1.22,d,w*1.34,.105,light)
 f.tube(x,y+1.32,d,w,h-2.25,stone)
 if(fluted)for(let i=0;i<17;i++){
  const a=i*Math.PI*2/17
  f.tube(x+Math.sin(a)*w*.487,y+1.33,d+Math.cos(a)*w*.487,w*.09,h-2.25,light,'matte','rod')
 }
 f.tube(x,y+h-.98,d,w*1.09,.21,light)
 f.tube(x,y+h-.76,d,w*1.21,.22,stone)
 f.tube(x,y+h-.54,d,w*1.41,.3,light)
 f.box(x,y+h-.12,d,w*1.59,.25,w*1.52,light)
 for(const s of [-1,1]){
  const pt=f.at(x+s*w*.58,y+h-.47,d+w*.55)
  k.put('ring',...pt,w*.52,w*.52,w*.65,0xe4dbcb,'matte',f.yaw)
  k.put('ball',...pt,w*.31,w*.32,w*.28,stone,'matte')
 }
}
function entablature(f:Front,y:number,depth:number){
 f.trim(y-.12,depth*.5,.39,depth+.28,0xbeb5a7)
 f.trim(y+.18,depth*.5,.28,depth+.58,light)
 f.trim(y+.503,depth*.5,.37,depth+.15,stone)
 f.trim(y+1.05,depth*.5,.88,depth+.31,light)
 f.trim(y+1.56,depth*.5,.17,depth+.38,shadow)
 f.trim(y+1.77,depth*.5,.25,depth+.51,light)
 const count=Math.round(f.l/.53)
 for(let i=0;i<count;i++)f.box((i+.5)*f.l/count,y+1.975,depth+.28,.24,.23,.22,stone)
 f.trim(y+2.29,depth*.5,.45,depth+1.14,light)
 f.trim(y+2.57,depth*.5,.12,depth+.95,shadow)
 f.trim(y+2.78,depth*.5,.32,depth+1.3,0xe0dbd1)
}
function bank(k:Kit){
 // DeKalb and Fleet faces, return masonry and colonnades, then short diagonal portico
 const south=k.face([17.43,101.21],[70.5,103.83])
 const west=k.face([43.81,35.52],[10.95,87.71])
 const east=k.face([70.5,103.83],[71.48,78.48])
 const front=k.face([8.47,88.9],[14.7,101.89])
 for(const f of [south,west,east]){
  const e=f===west?18:0
  const n=f===west?9:f===south?11:5,space=(f.l-e-4)/n
  f.trim(21.1,.074,17.51,.29,stone)
  f.trim(13.04,.32,1.6,.73,0x9f9486)
  f.trim(14.25,.41,.22,.93,light)
  f.trim(14.5,.21,.26,.74,0xc1b6a2)
  f.trim(27.46,.32,.41,.75,shadow)
  for(let i=0;i<n;i++){
   const a=2+e+space*(i+.5)
   f.box(a,20.82,.3,space-.61,11.62,.19,0x675c52)
   f.box(a,20.85,.42,space-1.02,11.24,.09,0x1e2928,'glass')
   for(let j=1;j<5;j++)f.box(a+(space-1.02)*(j/5-.5),20.85,.5,.058,11.22,.095,bronze,'metal')
   for(let j=0;j<8;j++)f.box(a,15.52+j*1.53,.488,space-1,.065,.07,bronze,'metal')
   if(i%3===1){
    f.box(a,23.57,.51,space-.84,.62,.16,bronze)
    f.box(a,23.58,.592,space-.86,.095,.15,0x997649,'metal')
   }
  }
  for(let i=0;i<=n;i++){
   const x=2+e+space*i
   if(i%4===0||i===n){
    f.box(x,21,.67,1.25,13.1,1.04,0xc7c0b3)
    f.box(x,27.22,.68,1.52,.47,1.25,light)
   }else pillar(f,x,14.18,.93,13.46,.89)
  }
  for(let y=14.4;y<27;y+=.66){
   for(const u of [1+e,f.l-1])f.box(u,y,.28,2,.624,.28,0xd0c9bd)
  }
  entablature(f,27.73,1.33)
  f.trim(31.31,.145,1.38,.55,stone)
  f.trim(32.08,.32,.21,.9,light)
  f.trim(32.44,-.13,.64,.31,teal,'metal')
  f.trim(32.84,-.12,.14,.43,0x63a694,'metal')
  f.trim(32.97,-.1,.073,.5,teal,'metal')
  if(e>0) {
   f.box(e*.5,21,.36,e,15,.5,0x392e28,'metal')
   for(let u=.36;u<e;u+=1.44)f.box(u,21,.68,.2,14,.46,0x8b6949,'metal')
   f.box(e*.5,17,.7,e-.4,7,.3,dark,'glass')
   for(let u=1;u<e;u+=1.53)f.box(u,17,.92,.1,7,.18,bronze,'metal')
  }
 }
 // Dime Savings Bank entrance
 const f=front,w=f.l
 f.trim(20.15,.21,16.7,.62,stone)
 for(let j=0;j<5;j++)f.box(w*.5,12.24+j*.135,1.96-j*.17,w+.25,.18,3.94-j*.36,0xb6ada1)
 f.box(w*.5,18.97,.54,6.47,12.61,.45,shadow)
 f.box(w*.5,18.4,.79,5.61,11.6,.38,0x24241f,'metal')
 f.box(w*.5,18.55,1.01,4.91,10.62,.09,0x151917,'glass')
 for(let j=-4;j<=4;j++)f.box(w*.5+j*.51,19.2,1.08,.047,8.86,.075,0x8d7753,'metal')
 for(let j=0;j<3;j++)f.box(w*.5,24.6+j*.32,.87,6.57+j*.38,.25,.75+j*.17,light)
 f.box(w*.5,15.4,1.13,4.5,5.01,.22,0x1f2325,'glass')
 for(let j=-2;j<=2;j++)f.box(w*.5+j*1.1,15.4,1.27,.07,5,.18,bronze,'metal')
 for(const u of [.91,4.65,w-4.65,w-.91])pillar(f,u,12.82,2.32,14.94,1.07)
 entablature(f,27.73,3.09)
 k.text(f,w*.5,28.78,3.32,13,.87,'THE DIME SAVINGS BANK OF BROOKLYN','#63594e',null,'500 110px Georgia',6)
 for(let j=0;j<18;j++)f.box(w*.5,30.73+j*.196,2.52,w*(1-j/18),.214,1.82,0xc8bdad)
 for(let j=0;j<3;j++)for(const side of [1,-1]){
  const u=side>0?-.5:w+.5
  k.beam(f.at(u,30.58+.24*j,3.47),f.at(w*.5,34.44+.24*j,3.47),.26,[stone,shadow,light][j],'matte','box',.34)
 }
 const clock=f.at(w*.5,32.46,3.54)
 k.put('ring',...clock,2.35,2.35,2.2,light,'matte',f.yaw)
 k.put('ball',...clock,1.9,1.9,.23,0x8c9d90,'dusk',f.yaw)
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6
  f.box(w*.5+.73*Math.sin(a),32.46+.73*Math.cos(a),3.715,.07,.12,.08,dark)
 }
 f.hands(w*.5,32.46,3.73,.874,dark)
 k.pole(15.35,32,91,.09,11,0xacaeae)
 // Drum and skylight measured from the 2017 scan and 2024 true ortho
 const cx=39.65,cz=81.25
 for(const [h,dia,len,c] of [[32.1,22,.71,shadow],[32.8,21.3,1.21,teal],[34,21.6,.37,light],[34.3,20.82,1.15,stone],[35.4,20.9,.31,light]]){
  k.pole(cx,h,cz,dia,len,c,'matte','crown')
 }
 k.put('dome',cx,35.61,cz,19.8,16.3,19.8,0xddd0b2)
 for(let j=0;j<24;j++){
  const a=2*Math.PI*j/24
  for(let i=0;i<8;i++){
   const point=(v:number):[number,number,number]=>[cx+9.91*Math.sin(a)*Math.cos(v),35.65+8.19*Math.sin(v),cz+9.91*Math.cos(a)*Math.cos(v)]
   k.beam(point(i*.173),point((i+1)*.173),.093,0xbdb597,'metal')
  }
 }
 k.pole(cx,43.47,cz,5.61,.62,bronze,'matte','disc')
 k.pole(cx,44,cz,5.33,.2,0x343836,'glass','disc')
}
export function glazing(f:Front,center:number,bottom:number,offset:number,w:number,h:number,spacing:number,floorHeight:number,tone:number=0x364b52,trim=dark){
 f.box(center,bottom+h*.5,offset,w,h,.066,tone,'glass')
 const n=Math.max(1,Math.round(w/spacing)),floors=Math.max(1,Math.round(h/floorHeight))
 for(let i=0;i<=n;i++)f.box(center+w*(i/n-.5),bottom+h*.5,offset+.11,.078,h+.12,.157,trim,'metal')
 for(let i=0;i<=floors;i++)f.box(center,bottom+h*i/floors,offset+.106,w+.13,.073,.16,trim,'metal')
}
function entrance(f:Front,x:number,h:number,depth:number,w:number,title:string,brand=false){
 const k=f.kit
 f.box(x,h+2.58,depth,w,5.17,.32,0x222728,'metal')
 glazing(f,x,h+.1,depth+.21,w-.4,4.32,1.25,3,0x14212a,0x54595a)
 for(const j of [-1,1]) {
  f.box(x+j*(w-.35)*.5,h+2.51,depth+.27,.29,5,.56,0x8b8a85,'metal')
  f.box(x+j*1.15,h+1.58,depth+.43,.083,3.16,.09,0xa6aaad,'metal')
  f.box(x+j*1.69,h+1.31,depth+.45,.076,1.01,.082,0xb4a084,'metal')
 }
 f.box(x,h+3.12,depth+.48,w-.8,.125,.29,0x95978f,'metal')
 f.box(x,h+4.23,depth+1.52,w+.71,.128,3.42,0x7c8d8d,'glass')
 f.box(x,h+4.26,depth+3.2,w+.77,.19,.092,0xb6b6ad,'metal')
 for(let j=-2;j<=2;j++){
  f.box(x+j*w/5,h+4.17,depth+1.67,.053,.093,3.21,0x989589,'metal')
  k.beam(f.at(x+j*w/5,h+4.29,depth+3.15),f.at(x+j*w/5,h+5.94,depth+.02),.038,0xa7a8a9)
  f.box(x+j*w/5,h+4.05,depth+1.03,.48,.052,.105,0xffdea1,'lit')
 }
 f.box(x,h+4.91,depth+.22,w,.85,.16,0x282b2c,'metal')
 k.text(f,x,h+4.94,depth+.315,w*.85,.74,title,'#f9f9ea',null,brand?'400 112px Arial':'600 108px Arial',brand?16:10)
}
function podium(k:Kit){
 const front=k.face([-32.91,97.95],[-14.19,99.09]),east=k.face([-14.19,99.09],[4.46,69.11])
 const sidewalk=k.face([4.48,69.12],[50.07,-4.14])
 const flat=k.face([50.9,-26.47],[40.84,-52.14])
 const west=k.face([-23.36,-72.66],[-28.07,19.23])
 // The two-storey display cuts are set into ribbed light terra cotta panels
 for(const f of [front,east]){
  const top=39.64
  f.trim(top,.075,.31,.4,0x3e3d3b,'metal')
  f.trim(18.2,.12,.42,.62,dark)
  for(let i=0;i<f.l;i+=2.05)f.box(i,28.96,.028,.032,20.8,.055,0x736f6a)
  const y=f.h(f.l/2)
  glazing(f,f.l*.5,y,.17,f.l-.09,6.08,1.48,3.03,0x293332,0x343637)
 }
 const display=(f:Front,c:number,y:number,w:number,h:number)=>{
  f.box(c,y,.19,w+.37,h+.45,.51,dark,'metal')
  glazing(f,c-w*.002,y-h*.5,.49,w,h,1.46,2.3,0x455764,0x2f3638)
  f.box(c,y-h*.5,.41,w+.42,.29,1.27,0x21242b,'metal')
 }
 display(front,15.66,28.81,5.34,12.25)
 display(front,4.65,24.19,8.2,4.47)
 display(east,9.75,24.62,13.31,5.09)
 display(east,25.93,27.6,11.65,9.9)
 // Parapet wordmark elevated above the plaza, laid out in physical units
 for(let j=0;j<9;j++)front.box(2.04+j*1.83,40.33,-.34,.047,1.77,.05,0x525452,'metal')
 k.text(front,9.49,40.66,-.235,15.41,2.05,'CITY POINT','#ede7d6',null,'600 118px Arial',24)
 entrance(front,10.06,12.27,.36,6.98,'CITY POINT')
 for(let u=1;u<sidewalk.l;u+=5.71){
  sidewalk.box(u,20.7,.085,.18,16.79,.265,0x979995,'metal')
 }
 glazing(sidewalk,sidewalk.l*.5,12.45,.032,sidewalk.l-.08,13.94,1.6,3.45,0x263e4b,0x383e3f)
 sidewalk.trim(26.49,.09,.42,.63,0x555553,'metal')
 sidewalk.trim(19.58,.2,.52,.64,0x303638,'metal')
 sidewalk.trim(41.94,.11,.37,.57,0x3b4245,'metal')
 sidewalk.trim(12.46,.13,.6,.42,0x343834)
 for(const j of [4.15,30.6,56.2,81.5])sidewalk.box(j,33.27,.15,2.74,12.83,.41,0x4b5354,'metal')
 // Fleet Street address frontage
 fleetEntry(sidewalk)
 for(const j of [5.9,52.6]){
  sidewalk.box(j,17.64,1.13,7.3,.33,2.21,0x202829,'metal')
  sidewalk.box(j,17.51,2.29,7.29,.13,.1,0xbbbbb3,'metal')
 }
 const wall=k.face([52.23,-15.31],[48.11,-25.59])
 glazing(wall,wall.l*.5,13,.17,wall.l,26,1.8,3.71,0x45666c,0x879191)
 entrance(wall,wall.l*.5,13,.25,7.6,'CITY POINT')
 glazing(flat,flat.l*.5,13.1,.2,flat.l-.21,28.2,2.13,3.57,0x688087,0x6c6865)
 for(let i=0;i<=4;i++)flat.box(flat.l*i/4,27,.41,.57,28,.76,0xd1c6b9)
 for(let i=0;i<=4;i++)flat.trim(13.47+i*6.86,.51,.4,.83,0xddd6cc)
 flat.box(5.62,23.3,.89,9.23,9.48,.19,0xb7141f)
 for(const [scale,c,d] of [[7.28,0xffffff,1.01],[4.81,0xc11622,1.11],[2.38,0xffffff,1.21]]){
  const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),flat.yaw).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI*.5))
  k.put('disc',...flat.at(5.62,23.32,d),scale,.1,scale,c,'matte',rot)
 }
 const entry=k.face([40.84,-52.14],[29.95,-70.91])
 entry.box(entry.l*.5,28,.93,entry.l,29,2.12,dark)
 glazing(entry,entry.l*.5,14,2.1,entry.l-1,26.2,2.4,3.7,0x40565e,0x343639)
 entrance(entry,entry.l*.5,14,2.25,11.4,'CITY POINT')
 // Albee Square storefront rhythm
 west.trim(28,.13,28,.49,0x3f4547,'metal')
 for(let i=0;i<7;i++){
  const cx=(i+.5)*west.l/7
  for(let y=0;y<3;y++){
   const y0=13.3+y*8.93
   const offset=(i+y)%2===0?.4:.82
   west.box(cx,y0+4.2,offset,west.l/7-.03,8.79,.89,(i+y)%2===0?0x777875:0xd2cabb,'metal')
   glazing(west,cx,y0+.1,offset+.56,west.l/7-1.4,4.7,1.9,2.34,0x384750,0x333437)
  }
 }
}
export function cityPoint(palette:Finishes,terrain:HeightField,blocks:Block[]){
 const k=new Kit(palette,terrain)
 bank(k);podium(k);shops(k)
 for(const [id,s,b,t,floors,seed,retail,rings] of blocks){
  if(![3000370,3397861,3396962,3430107].includes(id)||s===5||s===9||s===6&&b>99||id===3396962&&b>53)continue
  const r=rings[0]
  for(let i=0;i<r.length;i+=2){
   const j=(i+2)%r.length
   const f=k.face([r[j],r[j+1]],[r[i],r[i+1]])
   if(f.l<.9)continue
   if(s===8||s===13){
    const nb=Math.max(1,Math.round(f.l/1.36)),c=s===13?0x322e2b:0x4b4037
    for(let m=0;m<nb;m++){
     const x=m*f.l/nb
     f.box(x,(b+t)/2,.15,.18,t-b+.7,.56,c,'metal')
     f.box(x,(b+t)/2,.447,.131,t-b+.76,.076,0x97704f,'metal')
    }
    f.trim(t,.07,.39,.5,0x836349,'metal')
    if(s===13)for(let j=0;j<6;j++)f.trim(t-1.33-j*.53,.09,.12,.35,dark,'metal')
   }else if(s===6){
    for(let j=1;j<=floors;j++)f.trim(b+(t-b)*j/floors,.079,.086,.227,0x334751,'metal')
    const bays=Math.max(1,Math.round(f.l/3.48)),w=f.l/bays
    // The material has fine standing seams. Keep raised ribs only on
    // opaque piers, well away from the glass and its recessed return.
    for(let j=0;j<=bays;j++){
     const x=j*w
     f.box(x,(b+t)*.5,.037,.104,t-b,.134,0x42525b,'metal')
     for(const sign of [-1,1]){
      if(x+.244*sign<=0||x+.244*sign>=f.l)continue
      f.box(x+.244*sign,(b+t)*.5,.031,.024,t-b,.067,0x76858e,'metal')
     }
    }
    for(let level=0;level<floors;level++){
     const unit=(t-b)/floors,cy=b+unit*(level+.5)+.12
     for(let i=0;i<bays;i++){
      const x=f.l-(i+.5)*w+.062*Math.sin(4.3*i+level*.73)
      f.box(x,cy-.326*unit-.063,.018,.782*w,.093,.197,0x4f5c64,'metal')
      f.box(x,cy+.326*unit+.024,.044,.785*w,.079,.161,0x263943)
      f.box(x-.1382*w,cy,.017,.061,unit*.651,.089,0x303f45,'metal')
     }
    }
   }else{
    f.trim(t,.03,.34,.22,0x989994,'metal')
    if(s===11||s===7){
     const bays=Math.round(f.l/(s===11?4.55:2.65))
     for(let i=0;i<bays;i++)f.box(f.l*i/bays,(b+t)*.5,.123,s===11?.365:.221,t-b,.34,s===11?0xa8b6b9:0xe0dbd0,'matte')
    }
   }
  }
 }
 return k.flush('City Point')
}
