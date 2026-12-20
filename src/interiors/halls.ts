import {Room,both,pi,tau,type View} from './room'
import {marble,tiles,windowBay,glazing,doors,textPanel,grain} from './finishes'

// One interpretive chamber of the high brick halls, with cross passages
// and a maintenance walk. See Creative Time's Art in the Anchorage archive.
// The lamps, metalwork and positions of openings are imagined.
export function vault(r:Room):View{
 const iron=0x384049,rust=0x7d4b30
 const reds=['#ab563a','#b36144','#833f32','#8f4f42','#ae6750','#975445']
 const brick=tiles(r,9,10,reds,'#5a433b',true)
 const pier=tiles(r,1,3,reds,'#634032',true)
 const archBrick=tiles(r,7,15,reds,'#5a433b',true)
 const stone=tiles(r,4,5,['#86705f','#756b5c','#947a63'],'#413930',true)
 const paving=tiles(r,4,12,['#736365','#65534b','#595357','#80695d'],'#382924',false,true)
 r.sky(0x9ab6cb,0xc58972,.52,0x97e6ff,.79,[-6,12,-41],0x36404c,.022)
 r.bounds(7.52,19.32)
 r.panel(0,0,0,16,41,paving,true)
 r.vault(0,8.35,0,6.12,40,archBrick)
 const blue=glazing(r,'#6291a4','#caf6fd')
 for(const s of both){
  r.at(s*6.06,0,0,-s*pi/2,()=>{
   r.box(0,4.32,-1.87,40,8.66,.26,brick)
   for(const x of [-16,-8,0,8,16]){
    r.opening(x,3.48,0,2.51,5.06,1.1,0x88503c)
    r.arch(x,3.48,.55,2.47,.49,.28,0xa76c50)
    r.arch(x,3.48,.62,2.99,.102,.14,0x684332)
    r.at(x,0,-1.66,0,()=>{
     r.box(0,3.04,.01,5.17,6.1,.1,r.dark)
     for(let i=-11;i<=11;i++)r.box(i*.215,3.13,.21,.051,6.21,.061,iron)
     for(const y of [.31,1.59,3.17,4.79])r.box(0,y,.24,5.08,.085,.072,rust)
     for(const side of both){
      r.box(side*2.46,1.77,1.42,.19,3.54,2.6,0x896552)
      r.box(side*2.59,3.45,1.86,.47,.31,1.13,0xb19474)
     }
    })
    r.panel(x,3.44,-.73,5,6,r.pool)
   }
   r.box(0,8.21,.04,40,.38,.53,stone)
   for(const y of [5.95,6.39,6.75])r.rod([-19.86,y,1.27],[19.86,y,1.27],y===6.39?.17:.086,iron)
   for(let i=-19;i<=19;i+=2)r.rod([i,6.19,1.27],[i,6.62,1.27],.203,rust)
  })
  for(const z of [-20,-12,-4,4,12,20]){
   r.block(s*6.27,z,2.7,3.28)
   r.box(s*6.53,4.22,z,2.84,8.44,3.01,stone)
   r.box(s*5.73,4.15,z,1.43,8.3,1.63,pier)
   r.contact(s*5.14,z,4.75,7.26)
   for(const y of [.41,1.01,7.7,8.17])r.box(s*5.68,y,z,1.83,y===.41?.82:.29,2.05,0x987862)
   if(Math.abs(z)===20)continue
   r.box(s*4.81,2.49,z,.19,.9,.31,iron)
   r.rod([s*4.87,2.84,z],[s*4.34,2.84,z],.041,rust)
   r.tube(s*4.37,2.71,z,.256,.18,iron,12,.36)
   r.tube(s*4.37,2.46,z,.142,.36,r.bulb,8)
   r.tube(s*4.37,2.26,z,.154,.047,iron,8)
   r.panel(s*3.97,.023,z,5.53,6.62,r.pool,true)
   r.at(s*4.728,2.5,z,-s*pi/2,()=>r.panel(0,0,0,2,5.21,r.pool))
  }
  // Cast-iron drains catch the side lamps.
  r.box(s*3.44,.015,0,.216,.038,39.5,iron)
  for(let j=-119;j<=119;j++)r.box(s*3.44,.036,j*.165,.164,.012,.083,r.dark)
 }
 for(const z of [-19.66,-12,-4,4,12,19.66]){
  r.arch(0,8.35,z,5.2,.94,1.45,0x955d46)
  for(let j=0;j<29;j++){
   const a=pi*(j+.5)/29
   r.box(5.54*Math.cos(a),8.35+5.54*Math.sin(a),z,.775,.57,1.54,j%3===0?0xaa7354:0x985e43,a)
  }
  for(const s of both)r.arch(0,8.35,z+s*.77,5.17,.11,.16,0xca9774)
 }
 // Cool daylight at the ends of the vault.
 for(const s of both)r.at(0,0,s*19.62,s===-1?0:pi,()=>{
  r.box(0,7,-.48,16,15,.87,brick)
  r.at(0,.09,0,0,()=>windowBay(r,6.15,11.8,blue))
  for(let i=-13;i<=13;i++)r.box(i*.216,2.7,.24,.064,5.41,.08,iron)
  for(const y of [.18,2.04,4.21,5.39])r.box(0,y,.27,6.08,.116,.1,iron)
  r.arch(0,8.815,.13,3.15,.54,.45,0xa87658)
  for(const side of both){
   r.box(side*3.43,4.42,.11,.55,8.84,.71,stone)
   r.rod([0,.21,.31],[side*2.96,4.21,.31],.071,iron)
  }
 })
 for(const z of [-9.81,10.44]){
  r.box(0,6.25,z,10.89,.154,1.37,iron)
  for(const side of both){
   r.box(0,6.08,z+side*.647,10.96,.29,.113,rust)
   for(const y of [6.79,7.34])r.rod([-5.8,y,z+side*.647],[5.8,y,z+side*.647],.041,iron)
   for(let i=-5;i<=5;i++){
    r.box(i,6.87,z+side*.647,.047,1.09,.047,iron)
    r.rod([i,5.72,z+side*.647],[i+.53,6.04,z+side*.647],.044,iron)
    r.rod([i,5.72,z+side*.647],[i-.53,6.04,z+side*.647],.044,iron)
   }
   r.box(0,5.721,z+side*.647,11,.076,.09,iron)
   r.rod([side*3.04,6.29,z],[side*3.04,13.75,z],.041,iron)
  }
 }
 for(const q of both)for(let j=0;j<40;j++){
  const y=(i:number)=>9.4+q*.14+.88*Math.cos(i*pi/10)
  r.rod([3.47*q,y(j),j-20],[3.47*q,y(j+1),j-19],.032,iron)
 }
 for(const z of [-8,0,8]){
  r.tube(0,9.32,z,.028,10.44,iron,8)
  r.tube(0,4.29,z,.5,.34,rust,16,.26)
  r.tube(0,4.089,z,.438,.053,r.bulb)
  r.ball(0,4.04,z,.18,.156,.18,r.bulb)
  r.light(0,3.83,z,0xff914c,95,12)
 }
 r.light(0,5,-17.83,0x56cfff,259,15)
 r.light(4.06,2.53,4,0xff8536,56,9)
 r.light(-4.06,2.53,-4,0xff8536,58,9)
 return {x:-1.04,z:14.8,yaw:-.095,pitch:.174}
}

// The theatre wayfinding and floor monogram reference BAM's Peter Jay Sharp
// Building. The posters are original studies, not an event programme.
function poster(r:Room,i:number){
 const colors=['#fb492d','#915ed1','#05acc9','#f1ae2c','#df2863']
 return r.lit(0xffffff,r.paint(384,640,(c,w,h)=>{
  c.fillStyle=colors[i];c.fillRect(0,0,w,h)
  c.fillStyle='#150d1e';c.font='1000 131px Arial';c.fillText('BAM',10,114)
  c.save();c.translate(172,322);c.rotate(i*.86)
  for(let k=0;k<12;k++){
   c.rotate(.23+i*.09);c.beginPath()
   if(i===2)c.arc(18,22,163-k*12,0,tau)
   else if(i%2)c.rect(-108,-131,201-k*7,41+i*7)
   else c.ellipse(69,18,132-k*4,36,0,0,tau)
   c.fillStyle=k%2?'#fff3d0':'#19162a';c.fill()
  }
  c.restore()
  c.fillStyle='#181021';c.font='bold 54px Arial'
  c.fillText(['OPERA','DANCE','CINEMA','MUSIC','THEATER'][i],19,598,350)
  grain(c,r.random,22)
 }))
}
export function bam(r:Room):View{
 const velvet=0x861635,mahogany=0x4d201e,cream=0xe9d3b1
 const stone=marble(r,'#e7d1b6',2,2),oxblood=marble(r,'#702927',1,2),smoke=marble(r,'#35312f',2,2,true)
 const floor=tiles(r,11,10,['#bfa88f','#e1c5a1','#d1b69c','#bdae9a'],'#7d6556',false,true)
 const lobby=textPanel(r,'H O W A R D    G I L M A N    O P E R A    H O U S E','#ffdaa0','#311d1d')
 const tickets=textPanel(r,'B O X    O F F I C E','#ffe5ac','#4c1722')
 const upper=textPanel(r,'B A M c a f é','#fff3c4','#272027')
 const sky=glazing(r,'#2d446c','#de8682')
 const prints=Array.from({length:5},(_,i)=>poster(r,i))
 r.bounds(12.39,10.64)
 r.sky(0xffeee1,0xffb39d,.84,0xffdbac,1.12,[-19,28,36],0x733826,.014)
 r.light(0,5.68,-1,0xffc072,93,19)
 r.light(0,2.51,-6.52,0xffc88c,41,8)
 for(const s of both)r.light(s*7.3,5.35,4,0xffc386,82,14)
 r.panel(0,0,0,25,21.74,floor,true)
 r.box(0,9.61,0,26,.3,22,stone)
 for(const s of both){
  r.box(s*12.69,4.79,0,.52,9.58,22,stone)
  r.box(0,4.75,s*11.1,25,9.55,.56,stone)
  for(const h of [.32,1.29,8.73,9.2]){
   r.box(s*12.35,h,0,.45,h<1?.64:.16,21.67,h<2?mahogany:cream)
   r.box(0,h,s*10.59,25,h<1?.64:.16,.45,h<2?mahogany:cream)
  }
  for(const z of [-3,1,5,9]){
   r.at(s*12.09,0,z,-s*pi/2,()=>{
    r.box(0,3.3,-.04,2.55,4.1,.16,mahogany)
    r.box(0,3.3,.063,2.41,3.97,.084,r.gold)
    r.panel(0,3.3,.11,2.25,3.83,prints[((z+3)/4+(s+1)*2)%5])
    r.box(0,5.47,.37,1.58,.12,.44,r.bronze)
    r.box(0,5.391,.37,1.44,.044,.37,r.bulb)
   })
  }
 }
 // Plaster coffers and pendant fittings.
 for(let i=-2;i<=2;i++){
  const x=i*4.93
  r.at(x,0,10.31,pi,()=>{
   r.at(0,3.36,0,0,()=>windowBay(r,4.19,5.17,sky))
   r.at(0,0,.06,0,()=>doors(r,3.88,3.19))
  })
  for(let j=-2;j<=2;j++){
   const z=j*4.3
   for(const s of both){
    r.box(x+s*2.42,9.19,z,.18,.36,4.34,cream)
    r.box(x,9.18,z+s*2.12,4.84,.37,.19,cream)
    r.box(x+s*2.12,9.31,z,.065,.16,3.72,r.gold)
    r.box(x,9.31,z+s*1.84,4.3,.17,.06,r.gold)
   }
   r.tube(x,9.36,z,.68,.14,cream,16)
   r.tube(x,9.28,z,.44,.07,r.gold)
   if(i%2||j%2){
    r.tube(x,9.2,z,.23,.1,r.bulb)
   }else{
    const y=i?6.46:6.06
    r.at(x,y,z,0,()=>{
     r.tube(0,(9.24-y)/2,0,.043,9.24-y,r.bronze)
     r.ball(0,0,0,.43,.5,.43,r.bulb)
     r.orbit(10,1.13,()=>{
      r.rod([0,.04,-.98],[0,.35,0],.037,r.gold)
      r.ball(0,.57,0,.162,.26,.162,r.bulb)
      r.tube(0,.34,0,.16,.08,r.bronze)
     })
    })
   }
  }
 }
 // Mezzanine and two walkable flights. The parapet collision is continuous
 // except at the two stair mouths. Interpolate height over each riser.
 r.box(0,4.14,-8.28,24.89,.52,5.01,oxblood)
 r.box(0,4.36,-5.74,24.89,.105,.16,r.gold)
 r.box(0,3.894,-5.74,24.89,.145,.17,r.gold)
 r.box(0,3.317,-8.219,24.88,1,5.01,stone)
 r.box(0,3.212,-5.682,10.75,.858,.174,mahogany)
 r.panel(0,3.212,-5.58,10.49,.765,lobby)
 r.block(0,-5.765,13.63,.196)
 for(const s of both)r.block(s*11.34,-5.765,2.28,.196)
 const flight=(x:number)=>Math.abs(Math.abs(x)-8.49)<1.65
 r.height=(x,z)=>flight(x)?Math.min(4.4,Math.max(0,(2.07-z)*4.4/7.9)):z<-5.765?4.4:0
 r.barriers.push((x,z)=>z< -9.89||Math.abs(z+5.975)<.835&&Math.abs(Math.abs(x)-6.04)<.855)
 for(const [x,w] of [[0,13.72],[-11.31,2.29],[11.31,2.29]]){
  for(let i=0;i<=Math.floor(w/.21);i++)r.box(x-w*.5+i*.21,4.94,-5.775,.034,1.08,.045,r.bronze)
  r.box(x,5.48,-5.775,w,.076,.147,r.gold)
  r.box(x,5.19,-5.775,w,.05,.08,r.gold)
 }
 for(const s of both){
  const x=s*8.49
  r.at(x,0,0,0,()=>{
   for(let i=0;i<24;i++){
    const y=(i+1)*4.4/24,z=2.07-(i+.5)*7.9/24
    r.box(0,y/2,z,3.42,y,.332,stone)
    r.box(0,y-.073,z+.014,2.4,.191,.349,velvet)
    r.box(0,y-.006,z+.184,2.41,.023,.025,r.gold)
    for(const a of both)r.tube(a*1.65,y+.485,z,.036,.97,r.bronze,8)
   }
   for(const a of both){
    r.rod([a*1.65,1.062,2.073],[a*1.65,5.495,-5.83],.064,r.gold)
    r.tube(a*1.65,.667,2.11,.133,1.33,r.bronze)
    r.ball(a*1.65,1.49,2.11,.226,.225,.226,r.bulb)
   }
   r.at(0,4.4,-10.34,0,()=>doors(r,3.15,3.18))
  })
  for(const a of both)r.block(x+a*1.65,-1.897,.14,8.08)
  r.at(s*6.04,0,-5.975,0,()=>{
   r.box(0,1.84,0,.99,3.68,.97,oxblood)
   r.box(0,.28,0,1.18,.56,1.24,smoke)
   r.box(0,3.78,0,1.4,.26,1.23,r.gold)
  })
  for(const z of [-4.16,.19,4.54]){
   const x=s*4.96
   r.obstacle(x,z,.68);r.contact(x,z,3,3)
   r.tube(x,4.77,z,.431,8.07,stone,24,.88)
   r.tube(x,.49,z,.579,.98,oxblood,24)
   for(const h of [.13,.96,1.13,8.13,8.59])r.tube(x,h,z,.584,.106,r.gold,24)
   r.tube(x,8.78,z,.571,.513,cream,16,1.24)
   r.box(x,9,z,1.44,.25,1.44,stone)
   r.rod([x,2.35,z],[x-s*.61,2.58,z],.049,r.bronze)
   r.ball(x-s*.61,2.76,z,.215,.221,.215,r.bulb)
  }
 }
 // Carved ticket grille beneath the gallery, framed by opera doors.
 for(const x of [-4.21,4.21])r.at(x,0,-7.77,0,()=>doors(r,2.41,2.6))
 r.box(0,1.465,-8.26,13.72,2.93,.6,mahogany)
 r.box(0,.558,-7.28,5.43,1.116,1.39,oxblood)
 r.box(0,1.118,-7.22,5.66,.123,1.75,smoke)
 r.panel(0,2.631,-6.6,5.28,.47,tickets)
 for(const x of [-1.71,0,1.71]){
  r.box(x,1.77,-6.96,1.6,1.18,.036,r.glass)
  for(let i=-6;i<=6;i++)r.box(x+i*.124,1.86,-6.876,.02,1,.035,r.gold)
  r.box(x,1.44,-6.84,1.62,.051,.07,r.gold)
  for(const s of both)r.tube(x+s*.81,1.79,-6.86,.066,1.2,r.gold,8)
 }
 for(let i=-16;i<=16;i++)r.ball(i*.314,2.833,-5.55,.044,.044,.044,r.bulb)
 for(let i=-2;i<=2;i++)r.panel(i*2.38,6.67,-10.31,2.14,3.56,prints[i+2])
 r.box(0,4.962,-5.717,4.72,.694,.073,r.bronze)
 r.panel(0,4.962,-5.67,4.64,.62,upper)
 r.box(0,.008,.44,5.61,.016,13.71,velvet)
 for(const s of both)for(const x of [2.51,2.66])r.box(s*x,.021,.44,.048,.009,13.71,r.gold)
 const medallion=r.stone(r.paint(512,512,c=>{
  c.fillStyle='#e6c598';c.fillRect(0,0,512,512)
  c.translate(256,256);c.fillStyle='#611c24';c.font='bold 155px Georgia';c.textAlign='center';c.fillText('BAM',0,53,363)
  for(let i=0;i<64;i++){
   c.rotate(tau/64);c.fillStyle=i%2?'#8c3630':'#34303a';c.fillRect(-8,211,16,36)
  }
  grain(c,r.random,42)
 }))
 r.at(0,0,.086,pi/2,()=>r.tube(0,.021,0,2.1,.027,medallion,64))
 return {x:0,z:9.61,yaw:0,pitch:.089}
}
