import * as T from 'three'
import {Room,pi,tau,both,type View} from './room'
import {marble,glazing,windowBay,clock,dial,doors,grain,tiles} from './finishes'

// Architectural cues from NYC LPC interior designations LP-1908 and LP-1909.
// Original, simplified geometry and ornament, especially peripheral rooms.
function honeycomb(r:Room,ceiling:boolean){
 return r.stone(r.paint(592,512,c=>{
  c.fillStyle='#614638';c.fillRect(0,0,592,512)
  for(let i=0;i<=4;i++)for(let j=-1;j<=4;j++){
   c.save();c.translate(i*148,(j+(i%2)/2)*128)
   const colors=ceiling?['#ad8152','#f2daae','#937252','#c39257','#ffdf9d','#744b37','#b69373']:
    ['#d7be94','#f8ebce','#943d2b','#f3dfbc','#344342','#ead6b5','#e4ccac']
   for(const [idx,radius] of [96,88,82,74,69,62,57].entries()){
    c.beginPath()
    for(let k=0;k<6;k++)c.lineTo(Math.cos(k*tau/6)*radius,Math.sin(k*tau/6)*radius*.747)
    c.fillStyle=colors[idx];c.fill()
   }
   if(ceiling){
    for(let k=0;k<8;k++){
     c.rotate(pi/4);c.fillStyle='#e6bc7f';c.beginPath();c.ellipse(0,17,6,16,0,0,tau);c.fill()
    }
   }
   c.restore()
  }
  grain(c,r.random,24)
 },ceiling?4:8,ceiling?5:9),!ceiling)
}
export function dime(r:Room):View{
 const red=marble(r,'#743f38',1,3,false),black=marble(r,'#302b2b',1,1,true)
 const cream=marble(r,'#dbc6a3',4,2),window=glazing(r,'#aac9de','#fff3d2')
 red.userData.castsShadow=true
 r.sky(0xfff6e7,0xffdec0,1.26,0xffe0ac,2.36,[-30,29,-18],0xefd2ac,.013)
 r.light(0,9,0,0xaccfff,225,25)
 r.light(0,4,8,0xffcd81,45,13)
 r.light(-11,5,-7,0xffd592,94,18)
 r.bounds(14.55,14.55)
 r.panel(0,0,0,33,33,honeycomb(r,false),true)
 for(const [radius,w,f] of [[1.9,1.5,black],[3.4,.13,r.gold],[3.53,.65,cream],[4.18,.21,black],[7.38,.22,black],[7.65,1.88,cream],[9.57,.25,black]] as const)
  r.ring(0,.007,0,radius,w,f)
 // Open centre so the blue cap can be seen all the way to the cornice.
 const ceiling=honeycomb(r,true)
 ceiling.map!.repeat.set(.125,.145)
 r.shape(r.geometry('coffered soffit',()=>{
  const s=new T.Shape()
  s.moveTo(-16,-16);s.lineTo(-16,16);s.lineTo(16,16);s.lineTo(16,-16);s.closePath()
  s.holes.push(new T.Path().absarc(0,0,8.44,0,tau,false))
  return new T.ShapeGeometry(s,64)
 }),0,10.45,0,1,1,1,ceiling,0,pi/2)
 const dome=r.lit(0xffffff,r.paint(16,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#3575a7');g.addColorStop(.69,'#80aed0');g.addColorStop(.955,'#d3e4dc');g.addColorStop(1,'#fff0bb')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }))
 r.shape(r.geometry('cupola',()=>new T.SphereGeometry(1,96,24,0,tau,0,pi/2)),0,10.75,0,8.2,5.6,8.2,dome)
 r.orbit(4,0,()=>{
  r.box(0,5.22,-16.25,32.5,10.5,.5,cream)
  for(const h of [.25,3.44,9.04,9.93,10.22])r.box(0,h,-15.8,32,.29,.41,h<1?black:0xd0b489)
  for(let i=-2;i<=2;i++){
   r.at(i*5.95,3.65,-15.93,0,()=>windowBay(r,4.6,5.2,window,false))
   if(i===0){r.at(0,0,-15.52,0,()=>doors(r,3.55,3.1));continue}
   r.box(i*5.95,1.54,-15.79,4.65,2.76,.18,black)
   r.box(i*5.95,1.57,-15.66,4.48,2.57,.11,cream)
   r.box(i*5.95,.52,-15.32,5.9,1.04,1.04,cream)
   r.box(i*5.95,1.05,-15.28,5.9,.11,1.26,black)
   r.box(i*5.95,.97,-14.73,5.9,.046,.14,r.gold)
   for(const s of both){
    r.box(i*5.95+s*2.92,5,-15.76,.52,10,.51,cream)
    r.tube(i*5.95+s*1.8,1.38,-15,.045,.57,r.bronze)
    r.ball(i*5.95+s*1.8,1.74,-15,.18,.18,.18,r.bulb)
   }
  }
 })
 // Twelve dark red fluted shafts, acanthus leaves and silver coin bosses.
 r.orbit(12,8.55,()=>{
  r.obstacle(0,0,1.05);r.contact(0,0,4.5,4.5)
  r.box(0,.41,0,1.89,.82,1.89,black)
  r.box(0,.85,0,2,.13,2,r.bronze)
  r.tube(0,4.55,0,.708,6.89,red,40,.9)
  r.orbit(20,.663,()=>r.tube(0,4.55,0,.065,6.78,red,8))
  for(const [y,rad,h,f] of [[1,1,.18,black],[1.18,.88,.21,r.gold],[1.29,.79,.12,r.bronze],[7.86,.738,.11,r.gold],[8.05,.764,.24,r.bronze],[8.6,.85,.95,r.gold]] as const)
   r.tube(0,y,0,rad,h,f,32)
  r.orbit(12,.81,i=>{
   r.ball(0,8.41,0,.161,.41,.136,i%2?r.gold:r.bronze)
   r.ball(0,8.83,.14,.2,.295,.19,r.gold)
   r.ball(0,8.97,.29,.147,.141,.135,0xffdb91)
   if(i%3===0)r.ball(0,8.57,.22,.24,.24,.064,0xe5e3d6)
  })
  r.box(0,9.135,0,2.25,.21,2.25,r.bronze)
  r.box(0,9.29,0,2.39,.15,2.39,r.gold)
 },pi/12)
 for(const [y,w,h,m] of [[9.48,1.8,.24,cream],[9.66,2,.12,r.gold],[10.05,1.66,.68,red],[10.47,2,.19,cream],[10.62,2.2,.13,r.gold],[10.76,1.6,.17,r.bulb]] as const)
  r.shape(r.geometry('frieze'+w,()=>{
   const s=new T.Shape().absarc(0,0,8.55+w/2,0,tau,false)
   s.holes.push(new T.Path().absarc(0,0,8.55-w/2,0,tau,true))
   return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:64})
  }),0,y+h/2,0,1,1,h,m,0,pi/2)
 r.orbit(144,7.56,()=>r.box(0,10.33,0,.146,.21,.22,r.gold))
 r.orbit(36,7.72,()=>{
  r.ball(0,10.045,0,.29,.29,.117,r.gold)
  r.ball(0,10.045,-.096,.222,.222,.096,0xd5c8ae)
  for(const s of both)r.ball(s*.439,10.047,-.029,.25,.08,.098,r.gold,s*.42)
 })
 r.obstacle(0,0,2.03);r.contact(0,0,6,6)
 r.tube(0,.34,0,1.96,.68,r.bronze,64)
 r.tube(0,.675,0,2.035,.156,black,64)
 r.orbit(80,1.948,()=>r.box(0,.34,0,.05,.52,.077,r.gold))
 r.orbit(47,1.37,i=>{
  r.ball(0,.76,.18*r.random(),.14,.28+r.random()*.295,.16,i%2?0x43502a:0x536332,r.random()-.5)
 })
 const face=dial(r)
 r.box(0,1.83,0,.94,2.45,.94,r.bronze)
 r.orbit(4,0,()=>{
  for(let i=-4;i<=4;i++)r.tube(i*.101,1.86,.48,.036,1.88,r.gold,8)
  r.box(0,3.61,.65,1.39,1.48,.093,r.bronze)
  r.at(0,3.64,.67,0,()=>clock(r,.633,face))
 })
 for(const h of [.91,1.03,2.79,2.92,4.42])r.box(0,h,0,1.47,.117,1.47,r.gold)
 r.tube(0,4.57,0,.93,.26,r.bronze,4,.25)
 r.ball(0,4.85,0,.15,.24,.15,r.gold)
 return {x:.53,z:7.41,yaw:.07,pitch:.205}
}

function mosaic(r:Room,map:boolean){
 return r.stone(r.paint(768,768,c=>{
  c.fillStyle=map?'#285d69':'#174055';c.fillRect(0,0,768,768)
  if(map){
   // An imagined cartouche of the harbour and borough, with the clock tower
   // drawn out of scale as the focus of the mosaic.
   c.beginPath();c.moveTo(30,560);c.lineTo(187,370);c.lineTo(283,339);c.lineTo(382,123)
   c.lineTo(646,140);c.lineTo(736,528);c.lineTo(683,661);c.lineTo(332,643);c.lineTo(172,712)
   c.fillStyle='#b89856';c.fill()
   c.save();c.clip();c.strokeStyle='#ffe4a4';c.lineWidth=2
   for(let i=0;i<50;i++){
    c.beginPath();c.moveTo(i*25-420,0);c.lineTo(i*25,768);c.stroke()
    c.beginPath();c.moveTo(0,i*25);c.lineTo(768,i*25-414);c.stroke()
   }
   for(let i=0;i<480;i++){
    const x=r.random()*768,y=r.random()*768
    c.fillStyle=i%2?'#a1442b':'#466252';c.fillRect(x,y,12,14)
    c.fillStyle='#fff1bd';c.fillRect(x+5,y,12,9)
   }
   c.restore()
   c.fillStyle='#e7ce87'
   for(let i=0;i<7;i++){
    c.fillRect(295+i*11,524-i*54,178-22*i,55)
    c.fillStyle='#754534'
    for(let k=0;k<6-i;k++)c.fillRect(309+i*11+k*26,535-i*54,11,41)
    c.fillStyle='#ffe6a5'
   }
   c.beginPath();c.arc(384,200,23,0,tau);c.fill()
   c.font='bold 44px Georgia';c.textAlign='center';c.fillStyle='#172e34';c.fillRect(203,585,362,64)
   c.fillStyle='#f6df9b';c.fillText('B R O O K L Y N',384,632)
   for(const s of both){
    c.save();c.translate(384+s*287,650)
    c.fillStyle='#e9bf76';c.beginPath();c.arc(0,0,52,0,tau);c.fill()
    c.fillStyle='#8b3323'
    for(let i=0;i<8;i++){c.rotate(pi/4);c.beginPath();c.moveTo(0,-52);c.lineTo(-10,0);c.lineTo(9,0);c.fill()}
    c.restore()
   }
  }else{
   for(let i=0;i<260;i++){
    const x=r.random()*768,y=r.random()*768
    c.fillStyle='#ecbe63';c.fillRect(x-1,y-4,2,8);c.fillRect(x-4,y-1,8,2)
   }
   for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    c.save();c.translate(128+i*256,128+j*256)
    c.strokeStyle='#d7a152';c.lineWidth=5;c.beginPath();c.arc(0,0,79,0,tau);c.stroke()
    for(let k=0;k<16;k++){
     c.fillStyle=k%2?'#ae6639':'#ffda75'
     c.rotate(pi/8);c.beginPath();c.moveTo(0,-70);c.lineTo(11,0);c.lineTo(-11,0);c.fill()
    }
    c.fillStyle='#ffd97c';c.beginPath();c.arc(0,0,22,0,tau);c.fill();c.restore()
   }
  }
  for(let x=0;x<768;x+=5)for(let y=0;y<768;y+=5){
   c.fillStyle=r.random()<.31?'#ffdf992f':'#19070622';c.fillRect(x,y,4,4)
  }
  grain(c,r.random,39)
 },map?1:2,map?1:3))
}
function chandelier(r:Room,x:number,y:number,z:number,roof:number,size:number){
 r.at(x,y,z,0,()=>{
  r.tube(0,(roof-y)/2,0,.055,roof-y,r.bronze)
  r.ball(0,.64,0,.23,.42,.23,r.gold)
  for(const [rad,dy,n] of [[size,0,16],[size*.62,-.53,10]]){
   r.tube(0,dy,0,rad,.18,r.bronze,32)
   r.tube(0,dy+.107,0,rad+.018,.035,r.gold,32)
   r.orbit(n,rad,()=>{
    r.tube(0,dy+.442,0,.1,.652,r.bulb,8)
    r.tube(0,dy+.78,0,.119,.053,r.gold,8)
    r.ball(0,dy-.131,0,.075,.145,.075,r.glow)
   })
  }
  r.orbit(5,size*.96,()=>r.rod([0,0,0],[0,1.94,-size*.96],.03,r.gold))
  r.ball(0,-.88,0,.25,.333,.25,r.bulb)
 })
}
export function hanson(r:Room):View{
 const limestone=marble(r,'#d5bf9c',2,2),onyx=marble(r,'#ca8d43',2,1,true),ink=marble(r,'#373635')
 const pane=glazing(r,'#73a0ba','#fff2cf'),mural=mosaic(r,true),starry=mosaic(r,false)
 r.bounds(13.52,17.65)
 r.sky(0xd8eaff,0xf9c79d,1.04,0xffdda4,2.68,[-47,22,-9],0xc8aea0,.013)
 r.light(0,10,-13,0xffd383,294,23)
 r.light(0,10,1,0xffc86c,207,20)
 r.light(0,10,13,0xffcb88,195,20)
 r.panel(0,0,0,28,38,tiles(r,8,10,['#d8b998','#ead7b5','#bd9b74','#ecd6b3'],'#4b3431',false,true),true)
 for(const s of both){
  for(const [x,w,f] of [[5.7,.19,ink],[5.39,.35,onyx],[5.1,.08,ink]] as const)
   r.panel(s*x,.006,0,w,37,f,true)
  for(let i=-24;i<=24;i++)r.at(s*5.39,.012,i*.74,pi/4,()=>r.panel(0,0,0,.237,.237,ink,true))
 }
 for(const z of [-12,0,12]){
  for(const [rad,width,finish] of [[.01,1.34,ink],[1.35,.25,onyx],[1.6,1.79,limestone],[3.39,.44,ink],[3.83,.27,onyx],[4.1,.11,ink]] as const)
   r.ring(0,.009,z,rad,width,finish)
  r.at(0,0,z,0,()=>{
   r.orbit(40,3.62,()=>r.panel(0,.012,0,.32,.29,limestone,true))
   r.orbit(16,2.61,()=>r.at(0,.012,0,pi/4,()=>r.panel(0,0,0,.66,.66,onyx,true)))
  })
 }
 r.vault(0,12.2,0,7.1,37.6,starry)
 for(const z of [-18,-6,6,18]){
  r.arch(0,12.2,z,6.69,.48,.71,0xcbab7e)
  for(const s of both){
   r.arch(0,12.2,z+s*.38,6.91,.08,.14,r.gold)
   const x=s*7.12
   r.obstacle(x,z,1.28);r.contact(x,z,4.9,4.9)
   r.at(x,0,z,0,()=>{
    r.box(0,5.84,0,1.51,11.68,1.51,0xd8c5a2)
    r.orbit(4,.66,()=>{
     r.tube(0,6.04,0,.594,9.96,limestone,24)
     for(const y of [1.22,10.33,10.58,11.12])r.tube(0,y,0,.666,.153,0xae8963,24)
    })
    for(const [y,h,width,f] of [[.53,1.06,2.5,onyx],[1.11,.15,2.66,ink],[11.38,.43,2.57,0xba926d],[11.76,.29,2.84,limestone],[12.08,.32,3,0xcdaf87]] as const)
     r.box(0,y,0,width,h,width,f)
    r.orbit(4,1.323,()=>{
     for(let j=-4;j<=4;j++)r.box(j*.27,11.38,0,.17,.187,.12,r.gold,pi/4)
    })
   })
  }
 }
 for(const s of both){
  r.at(-s*14.05,0,0,s*pi/2,()=>{
   r.box(0,6.22,-.25,38,12.5,.5,limestone)
   for(const z of [-12,0,12]){
    r.at(z,0,0,0,()=>{
     r.vault(0,6.66,3.5,5.6,7.2,limestone)
     r.opening(0,6.66,6.97,5.04,5.76,1.25,0xd2b38a)
     r.arch(0,6.66,7.61,5.04,.29,.21,0xb08c60)
     r.arch(0,6.66,7.656,5.37,.09,.12,r.gold)
     for(let i=-1;i<=1;i++)r.at(i*3.15,1.26,.075,0,()=>windowBay(r,2.74,4.18,pane))
     r.at(0,6.25,.066,0,()=>windowBay(r,8.68,5.26,pane))
     r.box(0,.61,.16,12,1.22,.32,onyx)
    })
   }
   for(const x of [-18,-6,6,18])r.box(x,6,3.1,1.38,12,6.2,limestone)
  })
  for(const z of [-18,-6,6,18])r.block(-s*10.93,z,6.37,1.44)
  for(const z of [-12,0]){
   r.block(-s*7.18,z,1.45,10.29)
   r.at(-s*7.18,0,z,s*pi/2,()=>{
    r.box(0,.55,0,10.22,1.1,1.21,onyx)
    r.box(0,1.135,0,10.36,.15,1.44,ink)
    r.box(0,2.04,-.04,10.12,1.75,.047,r.glass)
    for(let i=0;i<6;i++){
     const x=(i-2.5)*1.68
     r.box(x,1.525,0,1.6,.65,.094,r.bronze)
     r.box(x,1.496,.065,.79,.46,.042,r.dark)
     r.arch(x,2.19,0,.718,.101,.14,r.bronze)
     for(const sign of both)r.tube(x+sign*.768,1.67,0,.065,1.07,r.gold,8)
     for(let k=-5;k<=5;k++)r.box(x+k*.125,2.131,.034,.025,.715,.032,r.bronze)
     r.box(x,2.478,0,1.37,.061,.12,r.gold)
     r.ball(x,2.98,0,.111,.19,.096,r.gold)
    }
   })
  }
  for(const z of [-11.46,11.46])chandelier(r,s*3.85,7.51,z,18.2,.87)
 }
 chandelier(r,0,9.8,0,19.3,1.64)
 const face=dial(r)
 for(const s of both)r.at(0,0,-s*18.51,s===1?0:pi,()=>{
  r.box(0,10,-.27,29,20,.54,limestone)
  for(const x of [-4.28,0,4.28]){
   r.at(x,0,.22,0,()=>doors(r,3.19,3.35))
   r.arch(x,3.48,.32,1.72,.35,.32,0xb49061)
   for(const a of both)r.tube(x+a*1.92,1.74,.32,.23,3.48,onyx,18)
  }
  r.box(0,5.85,.17,14,.43,.99,0xc5a476)
  r.box(0,6.89,.23,14,.22,.85,ink)
  for(let i=-16;i<=16;i++)r.tube(i*.386,6.4,.37,.091,.94,onyx,8)
  r.at(0,6.47,.77,0,()=>clock(r,.893,face))
  if(s===1){
   r.panel(0,12.62,.05,13.52,11.07,mural)
   r.opening(0,12.17,.115,6.57,7.69,.11,0xc6ac83)
   r.arch(0,12.17,.23,6.36,.21,.24,r.gold)
  }else r.at(0,7,.07,0,()=>windowBay(r,12.98,11.62,pane))
 })
 return {x:0,z:15.31,yaw:0,pitch:.27}
}
