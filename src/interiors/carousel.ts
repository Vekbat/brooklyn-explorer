import * as T from 'three'
import {Room,pi,tau,both,type Point,type View} from './room'
import {tiles,grain,glazing} from './finishes'

// A dusk waterline beyond the transparent shell. Deliberately separate
// from the street renderer, with original simplified skyline and bridge.
function riverfront(r:Room){
 const sunset=r.lit(0xffffff,r.paint(8,512,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#10283c');g.addColorStop(.39,'#5771a0')
  g.addColorStop(.62,'#f2a48a');g.addColorStop(.73,'#ffdaab');g.addColorStop(1,'#ba7664')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }))
 r.shape(r.geometry('twilight',()=>new T.CylinderGeometry(152,152,151,64,1,true)),0,43,0,1,1,1,sunset)
 const water=r.lit(0xffffff,r.paint(512,512,c=>{
  c.fillStyle='#435977';c.fillRect(0,0,512,512)
  for(let i=0;i<4600;i++){
   c.fillStyle=i%7?'#18284569':'#ffc3807a'
   c.fillRect(r.random()*512,r.random()*512,1+r.random()*28,r.random()*3)
  }
 },10,12))
 r.panel(0,-1.56,0,259,259,water,true)
 const towers=['#1d2b47','#324560','#495269'].map(color=>r.lit(0xffffff,r.paint(128,256,c=>{
  c.fillStyle=color;c.fillRect(0,0,128,256)
  for(let j=0;j<32;j++)for(let i=0;i<13;i++){
   c.fillStyle=r.random()<.22?(r.random()>.5?'#ffd784':'#a1c1cc'):'#1f2b42'
   c.fillRect(i*10+1,j*8+2,6,4)
  }
 })))
 r.orbit(93,101,i=>{
  const h=6+Math.pow(r.random(),2)*30
  r.box(0,h/2-1.32,0,7.5,h,8+r.random()*13,towers[i%3])
  if(i%4===0){
   r.box(0,h-1.32,0,4.22,4.2,5,towers[i%3])
   r.tube(0,h+2.4,0,.102,7.03,0x1f2943,6)
  }
 })
 const cable=0x15263b,tower=0x635350
 r.at(-40,-1.4,0,pi/2-.09,()=>{
  r.box(0,7.56,0,159,.95,6.3,cable)
  for(const x of [-36,27]){
   r.box(x,3.86,0,10.36,7.72,5.64,tower)
   r.box(x,23.1,0,10.26,3.5,4.66,tower)
   for(const dx of [-4.24,0,4.24])r.box(x+dx,15.64,0,1.63,16.97,4.63,tower)
   for(const j of both){
    for(const q of both)r.box(x+j*2.12+q*.94,19.68,0,.86,4.42,4.61,tower,q*.37)
    r.box(x,24.93,j*.14,10.43,.44,4.69,tower)
   }
  }
  for(const s of both){
   const rope=(j:number):Point=>[j,9.49+14.35*((j+4.5)/31.5)**2,2.74*s]
   for(let j=-36;j<27;j++){
    r.rod(rope(j),rope(j+1),.13,cable)
    r.rod(rope(j),[j,7.99,2.74*s],.042,cable)
    if(s===1&&j%3===0)r.ball(j,8.18,2.93,.1,.112,.1,r.bulb)
   }
   for(let j=0;j<10;j++)r.rod([-4.5+31.5*s,23.03,2.7],[s*(29-j*1.8)-4.5,8.13,2.7],.061,cable)
   r.rod([-4.5+31.5*s,23.82,2.7],[-4.5+72*s,7.94,2.7],.16,cable)
  }
 })
 r.box(0,-.28,0,32,.52,32,0x6b6664)
 r.orbit(4,15.61,()=>{
  for(let i=-15;i<=15;i++)r.box(i,.47,0,.047,.99,.064,cable)
  r.box(0,1.01,0,31.22,.072,.082,cable)
  r.box(0,.57,0,31.22,.031,.052,cable)
 })
}

function horse(r:Room,index:number,row:number){
 const coat=[0xf9ead1,0xb06031,0x332d2e,0xfff4ce,0xba8656,0xe8dfcf][index%6]
 const tack=[0xbc1d34,0x007471,0x294776,0x932652,0x307875][index%5]
 const mane=index%3===2?0x261b19:index%3===1?0x44231c:0xbf8145
 const hoof=0x2d1c1e,jewel=0x14acc5
 const step=Math.sin(index*1.78)
 // Rump, ribcage, withers, neck, cheek and tapered muzzle.
 r.ball(-.355,.021,0,.362,.35,.266,coat,.17)
 r.ball(.018,.005,0,.593,.325,.244,coat,.076)
 r.ball(.365,.05,0,.294,.349,.235,coat,.11)
 r.ball(.467,.398,0,.242,.456,.192,coat,-.34)
 r.ball(.621,.759,0,.228,.216,.16,coat,-.25)
 r.ball(.788,.664,0,.293,.146,.136,coat,-.57)
 r.ball(.961,.554,0,.127,.123,.121,coat)
 r.ball(.941,.491,0,.149,.043,.118,hoof,-.35)
 for(const side of both){
  r.ball(.604,.96,side*.079,.057,.16,.041,coat,-.22)
  r.ball(.736,.801,side*.138,.043,.049,.032,hoof)
  r.ball(1.002,.58,side*.094,.037,.023,.019,hoof,.43)
  // Limbs articulate at knee or hock. The two sides use opposing strides.
  const z=side*.149,k=.67+.19*step*side
  const knee:Point=[k,-.304+.12*side*step,z],heel:Point=[k-.21+.167*side*step,-.633+.147*side*step,z]
  const hock:Point=[-.621,-.284,z],fetlock:Point=[-.655-side*step*.246,-.725+.087*side,z]
  r.rod([.36,0,z],knee,.106,coat);r.ball(...knee,.092,.096,.088,coat)
  r.rod(knee,heel,.064,coat);r.ball(...heel,.076,.081,.074,coat)
  r.ball(heel[0]+.012,heel[1]-.087,z,.095,.083,.082,hoof,-.32)
  r.rod([-.397,-.059,z],hock,.124,coat);r.ball(...hock,.103,.13,.106,coat)
  r.rod(hock,fetlock,.071,coat);r.ball(...fetlock,.081,.083,.079,coat)
  r.ball(fetlock[0]+.037,fetlock[1]-.078,z,.104,.072,.083,hoof,.26)
  r.rod([.573,.926,z],[.639,.59,z],.021,tack)
  r.rod([.639,.59,z],[.902,.521,z],.023,tack)
  r.rod([.836,.738,z],[.943,.476,z],.028,tack)
  r.ball(.646,.624,z*1.12,.054,.054,.034,r.gold)
  r.rod([.918,.528,z],[.352,.336,z*1.66],.012,r.bronze)
  r.rod([.352,.336,z*1.66],[.084,.431,z*.47],.013,r.bronze)
  r.ball(.465,.196,z*1.37,.099,.123,.028,r.gold,.38)
  r.ball(.466,.2,z*1.52,.051,.063,.015,jewel)
 }
 r.ball(-.108,.182,0,.361,.324,.301,r.gold,.091)
 r.ball(-.101,.212,0,.351,.285,.312,tack,.091)
 r.ball(-.123,.416,0,.336,.116,.231,0x58311e)
 r.ball(-.377,.46,0,.079,.137,.225,0x533125,.44)
 for(let j=0;j<6;j++){
  const t=j/5
  r.ball(.147+.372*t,.427+.436*t+.069*Math.sin(t*pi),0,.12,.183,.185,mane,.61)
 }
 for(const side of both){
  r.ball(-.789,.037,side*.043,.269,.105,.102,mane,.53)
  r.ball(-.946,-.2,side*.053,.118,.345,.087,mane,-.29)
  r.ball(-1.071,-.472,side*.031,.181,.072,.066,mane,.4)
  if(row===2){
   r.ball(-.097,.178,side*.307,.121,.125,.025,r.gold)
   r.ball(-.097,.178,side*.333,.07,.067,.026,jewel)
   r.rod([-.023,.378,side*.225],[.001,-.237,side*.302],.021,0x462321)
   r.box(.017,-.244,side*.299,.17,.04,.069,r.gold)
   r.ball(.738,.815,side*.163,.016,.016,.011,r.bulb)
  }
 }
}

// Three rows and two chariots inside the clear pavilion, following the
// proportions of the outdoor model in bridges.ts and Jane's Carousel history.
export function carousel(r:Room):View{
 const red=0xa62831,cream=0xf7d180,blue=0x175265
 r.sky(0xc1dfff,0xffca99,1.28,0xffd1a4,1.74,[-33,16,-8],0x9aa2c7,.005)
 r.bounds(10.62,10.62);r.obstacle(0,0,8.05)
 riverfront(r)
 const stone=tiles(r,9,9,['#8f8378','#8f8987','#b3aa9d'],'#5e524e',false,true)
 const boards=tiles(r,5,13,['#a85f34','#ca7c3b','#b16433','#d69557'],'#653518',true)
 r.panel(0,0,0,22.2,22.2,stone,true)
 r.contact(0,0,21.8,21.8)
 r.orbit(4,10.75,()=>{
  for(let i=-5;i<=5;i++)r.box(i*2.15,4.13,0,.05,8.26,.115,0xa8b5be)
  for(const y of [.095,8.02,8.34])r.box(0,y,0,21.6,.154,.184,0x8792a0)
  r.panel(0,4.21,0,21.52,8.34,r.glass)
  r.tube(9.11,4.12,-1.64,.171,8.24,0xc4c4c3)
  r.obstacle(9.11,-1.64,.22)
 })
 r.shape(r.geometry('roof',()=>{
  const s=new T.Shape()
  s.moveTo(-11,-11);s.lineTo(-11,11);s.lineTo(11,11);s.lineTo(11,-11);s.closePath()
  s.holes.push(new T.Path().absarc(0,0,8.06,0,tau,false))
  return new T.ShapeGeometry(s,48)
 }),0,8.18,0,1,1,1,0xc0b197,0,pi/2)
 r.orbit(32,8.12,()=>r.rod([0,8.22,0],[0,8.96,-8.12],.049,0x586171))
 r.orbit(4,7.52,()=>r.light(0,2.98,0,0xffbe73,26,11),pi/4)
 const mirror=glazing(r,'#2a4651','#c9a96f')
 const fabric=r.stone(r.paint(640,192,(c,w,h)=>{
  for(let i=0;i<40;i++){
   c.fillStyle=i%2?'#b8392a':'#fff1b4';c.fillRect(i*16,0,16,h)
  }
  grain(c,r.random,20)
 }))
 const spiral=r.stone(r.paint(64,128,c=>{
  c.fillStyle='#b7813b';c.fillRect(0,0,64,128)
  c.strokeStyle='#ffe193';c.lineWidth=7
  for(let i=-2;i<6;i++){
   c.beginPath();c.moveTo(0,i*32);c.lineTo(64,i*32+32);c.stroke()
  }
 },1,7),true)
 r.rotate(()=>{
  r.tube(0,.144,0,7.89,.28,red,96)
  r.tube(0,.312,0,7.93,.099,r.gold,96)
  r.tube(0,.38,0,7.88,.054,boards,96)
  r.tube(0,2.08,0,3.32,3.43,red,48)
  r.tube(0,4.026,0,7.87,.34,red,96)
  r.tube(0,5.482,0,7.876,2.59,fabric,96,.076)
  r.tube(0,6.97,0,.7,.42,r.gold,24,.5)
  r.ball(0,7.3,0,.21,.28,.21,r.glow)
  for(const y of [3.89,4.199])r.tube(0,y,0,7.93,.073,r.gold,96)
  r.orbit(20,3.34,i=>{
   r.box(0,2.12,0,1.038,3.03,.17,r.gold)
   r.box(0,2.12,.09,.937,2.94,.1,i%2?blue:red)
   r.panel(0,2.09,.151,.792,2.41,mirror)
   r.tube(.463,2.1,.17,.067,3.2,r.gold)
   r.ball(0,3.42,.213,.152,.152,.079,r.glow)
   r.rod([0,3.36,0],[0,3.864,4.57],.098,cream)
   for(let j=1;j<=6;j++)r.ball(0,3.291+j*.074,j*.65,.056,.056,.056,r.bulb)
  })
  r.orbit(32,7.88,i=>{
   r.ball(0,3.92,.034,.799,.512,.123,r.gold)
   r.ball(0,3.924,.102,.726,.454,.119,i%2?blue:red)
   r.ball(0,3.921,.2,.382,.325,.074,cream)
   r.ball(0,3.914,.248,.304,.254,.049,i%2?red:blue)
   r.ball(0,3.919,.281,.18,.166,.082,r.gold)
   for(const a of both){
    r.ball(a*.497,3.948,.197,.227,.051,.043,cream,a*.479)
    r.ball(a*.507,3.841,.191,.193,.043,.041,r.gold,-a*.39)
   }
   for(let j=-3;j<=3;j++){
    const x=j*.206
    r.ball(x,3.438+.71*x*x,.108,.065,.065,.065,r.bulb)
   }
   r.ball(.756,3.87,.103,.098,.099,.098,r.glow)
  })
  for(let j=0;j<3;j++)r.orbit(16,4.32+j*1.284,i=>{
   r.tube(0,2.088,0,.048,3.5,spiral,10)
   for(const y of [.515,3.731])r.tube(0,y,0,.088,.21,r.gold,10)
   r.contact(0,0,2.27,.929,.417)
   r.at(0,1.43+.226*(.9+Math.sin(i*5+j*3)),0,0,()=>horse(r,i+5*j,j))
  },j*.058)
  for(const a of [pi/16+.043,pi+pi/16+.043])r.at(Math.sin(a)*5.85,0,Math.cos(a)*5.85,a,()=>{
   r.box(0,.77,0,.92,.66,2.19,blue)
   r.box(0,1.13,0,1,.19,2.3,r.gold)
   r.box(-.41,1.47,0,.21,.72,2.3,red)
   r.box(-.41,1.85,0,.24,.102,2.32,r.gold)
   for(const j of both){
    r.ball(0,1.11,j*1.13,.659,.474,.13,red,.28)
    r.ball(0,1.11,j*1.18,.536,.376,.122,r.gold,.28)
    r.ball(0,1.11,j*1.224,.474,.298,.11,blue,.28)
    r.ball(.092,1.126,j*1.274,.231,.161,.085,cream,.28)
    for(const s of both){
     r.ball(s*.415,.667,j*1.25,.239,.24,.044,r.gold)
     r.ball(s*.415,.667,j*1.279,.163,.163,.044,red)
     r.ball(s*.415,.667,j*1.301,.098,.098,.046,r.gold)
    }
   }
  })
 })
 return {x:6.22,z:10.07,yaw:.735,pitch:.058}
}
