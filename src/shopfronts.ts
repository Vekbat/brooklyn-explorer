import * as T from 'three'
import {Block,clamp,Streets,touch} from './data'
import {Finishes,Front,random} from './kit'
import {common,un} from './light'
import type {Furnishing} from './streets'

// Illustrative names, never address records. Each row cycles through print,
// food, produce and craft displays. Reserve a different palette for each walk.
const shops=[
 ['Folio & Finch','Plum Tea','Elm Orchard','Wren & Weft','Foxed Pages','The Crumb','Quince Pantry','Blue Cameo','Alder Press','Tea & Toast','Pip & Pear','Lark Studio','Margin Books','Amber Spoon','Hearth Goods','Ivy & Gold'],
 ['The Inkwell','Pane e Sale','Red Fig','Clay & Lace','Broadside','Luna Oven','Olive Cart','Terra Tile','Bell Books','Copper Pot','Basil Basket','Saddle Stitch','Courtyard LP','Flour Tin','Lemon Leaf','Fine Twine'],
 ['Needle Drop','Juniper Pie','Fieldfare','North Stitch','Minor Third','Miso Moon','Wild Plum','Pocket Kiln','Offbeat','Supper Club','Tiny Grocer','Oat & Loom','Ink Relay','Bean Motel','Fern House','Indigo Bench'],
 ['Coda Records','Brick Oven','Sage Pantry','Spin Studio','Blue Octave','Brown Sugar','Greene Root','Bower Cloth','Encore LP','Maple Honey','Poppy Market','Canvas Cut','Side B','Moon Toast','Pear Tree','Tempo Clay'],
 ['Loop Tapes','Hot Pepper','Citron Mart','Needle Guild','Metro Print','Three Slices','Lucky Sprout','Glass Thread','Top Note','Rice Pot','Corner Crop','Color Loom','Book Bus','Toast Box','Fresh Mint','Gold Knot'],
 ['Slip Editions','Quay Roast','Plank & Pine','Foundry Clay','Proof House','Loft Kitchen','Barrel & Bay','Mill Studio','Grain Press','Rivet Cafe','Spice Pier','Cut & Fold','Proof LP','Steel Kettle','Tide Pantry','Beam Works']
]
const paints=[
 [0x21483f,0x772e39,0x2b3e55,0x4a382b],[0x952e27,0x285039,0x733c2f,0x873934],
 [0x175566,0x3a3835,0x9b452c,0x4b3447],[0x294769,0x915027,0x275848,0x5d2c39],
 [0xba3728,0x205875,0x1b644d,0x512e43],[0x252f34,0x4b504e,0x784531,0x233d49]
]
const streets=['MONTAGUE ST','COURT ST','SMITH ST','DEKALB AVE','MYRTLE AVE']
const fortGreene=['FULTON ST','LAFAYETTE AVE','VANDERBILT AVE']
const mills=['MAIN ST','WATER ST','FRONT ST','JAY ST','WASHINGTON ST','PEARL ST','ADAMS ST']
export const retailStreets=new Set([...streets,...fortGreene,...mills])
export function shopStreet(f:Front,roads:Furnishing['r'],dumbo:boolean,greene:boolean){
 const [x,z]=f.xz(f.l*.5)
 let best=26,area=-1
 for(const [ax,az,bx,bz,,,,,,,name] of roads){
  if(x<Math.min(ax,bx)-26||x>Math.max(ax,bx)+26||z<Math.min(az,bz)-26||z>Math.max(az,bz)+26)continue
  const dx=bx-ax,dz=bz-az
  const dot=dx*f.dx+dz*f.dz
  if(dot*dot<.927*(dx*dx+dz*dz))continue
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1)
  const u=ax+t*dx-x,v=az+t*dz-z,dist=Math.hypot(u,v)
  if(dist>=best||v*f.dx-u*f.dz<.935*dist||dist<5)continue
  best=dist
  area=streets.indexOf(name)
  if(greene&&fortGreene.includes(name))area=3
  if(dumbo&&mills.includes(name))area=5
 }
 return area
}

// Spread repeated names apart on both sides of the street. When a block is
// saturated borrow a name from another set, retaining the local trim colors.
export function shopSigns(){
 const used=shops.flat().map(()=>[] as number[][]),types=Array.from({length:4},()=>[] as number[][])
 return (area:number,x:number,z:number,seed:number)=>{
  let best=-1,pick=0
  const recent=types.map(points=>points.some(([u,v])=>(x-u)**2+(z-v)**2<13**2))
  for(let i=0;i<used.length;i++){
   const id=((area+Math.floor(i/16))%shops.length)*16+((seed+7*i)%16)
   let clear=120**2
   for(const [u,v] of used[id])clear=Math.min(clear,(x-u)**2+(z-v)**2)
   if(recent[id%4])clear*=.51
   if(clear>best){best=clear;pick=id}
   if(clear>=120**2||i===15&&best>=85**2)break
  }
  used[pick].push([x,z]);types[pick%4].push([x,z])
  return pick
 }
}

// Original single-stroke shop alphabet, in a 6 × 9 grid. Slight irregularities
// in the baselines and brush widths are seeded once, not redrawn on a frame.
const brush:Record<string,string>={
 A:'M0 9L3 0 6 9M1 6H5',B:'M0 9V0H3C6.5 0 6.5 4 3 4H0H3C7 4 7 9 3 9Z',
 C:'M6 1Q0 -2 0 4.5T6 8',D:'M0 9V0Q6 -1 6 4.5T0 9',E:'M6 0H0V9H6M0 4H4.5',
 F:'M6 0H0V9M0 4H5',G:'M6 1Q0 -2 0 4.5T6 8V5H3.5',H:'M0 0V9M0 4H6M6 0V9',
 I:'M1 0H5M3 0V9M1 9H5',J:'M1 0H6V6Q6 9 3 9T0 6',K:'M0 0V9M0 5L6 0M2.5 3L6 9',
 L:'M0 0V9H6',M:'M0 9V0L3 5 6 0V9',N:'M0 9V0L6 9V0',O:'M3 0C-1 0 -1 9 3 9S7 0 3 0',
 P:'M0 9V0H3C7 0 7 5 3 5H0',Q:'M3 0C-1 0 -1 9 3 9S7 0 3 0M4 7L6 10',
 R:'M0 9V0H3C7 0 7 4.6 3 4.6H0M3 4.6L6 9',S:'M6 1C2 -2 -3 2 3 4S6 11 0 8',
 T:'M0 0H6M3 0V9',U:'M0 0V6Q0 9 3 9T6 6V0',V:'M0 0L3 9 6 0',W:'M0 0L1 9 3 4 5 9 6 0',
 X:'M0 0L6 9M6 0L0 9',Y:'M0 0L3 5 6 0M3 5V9',Z:'M0 0H6L0 9H6',
 '&':'M6 9C0 3 0 0 3 0Q7 1 2 5C-3 9 4 12 6 5'
}
const names=shops.flat()
// The four trade symbols each have two related displays. Keep every window
// in one unit on the same theme, including its entrance.
function theme(id:number){
 const variant=[
  /LP|Loop Tapes|Needle Drop|Minor Third|Top Note|Coda Records|Side B|Blue Octave|Offbeat/,
  /Pie|Oven|Slices|Bread|Crumb|Flour|Toast|Pane e Sale/,
  /Market|Pantry|Olive|Grocer|Orchard|Basket|Pip|Citron|Crop|Fig|Plum|Pear|Goods/,
  /Thread|Stitch|Loom|Weft|Lace|Fold|Studio|Cloth|Twine|Canvas|Guild|Knot/
 ]
 return id%4+(variant[id%4].test(names[id])?4:0)
}
function lettering(){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')!
 const size=touch?192:320,h=size/4
 c.width=size*8;c.height=h*(names.length/8+1)
 names.forEach((name,id)=>{
  const r=random(id*17863),style=id%5
  ctx.save()
  ctx.translate((id%8+.5)*size,(Math.floor(id/8)+.5)*h)
  ctx.scale(h/80,h/80)
  ctx.fillStyle=ctx.strokeStyle='#fff'
  if(style===1||style===3){
   ctx.font=style===1?'bold italic 45px Georgia, serif':'bold 41px Georgia, serif'
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.fillText(style===3?name.toUpperCase():name,0,3,288)
  }else{
   const s=Math.min(4.15,281/(name.length*9-3))
   ctx.scale(s,3.69)
   ctx.lineCap=ctx.lineJoin='round'
   ctx.translate(-(name.length*9-3)*.5,-4.5)
   for(const char of name.toUpperCase()){
    if(char!==' '){
     ctx.save()
     ctx.translate(0,r()*.29-.145)
     ctx.transform(1,0,style===2?-.106:0,1,0,0)
     ctx.lineWidth=(style===4?1.94:1.39)+r()*.14
     ctx.stroke(new Path2D(brush[char]))
     ctx.restore()
    }
    ctx.translate(9,0)
   }
  }
  if(style===1||style===3){
   for(const y of [-29,29])for(const x of [-133,12])ctx.fillRect(x,y,121,1.35)
   for(const y of [-28,30]){ctx.save();ctx.translate(0,y);ctx.rotate(.785);ctx.fillRect(-3,-3,6,6);ctx.restore()}
  }
  ctx.restore()
 })
 // Compact double-sided trade marks for perpendicular shop blades.
 const icons=[
  'M-29 -20 Q-14 -23 0 -15 Q14 -23 29 -20 V19 Q13 16 0 24 Q-13 16 -29 19 Z M0 -15 V24',
  'M-23 -5 H17 Q17 18 -3 18 T-23 -5 M17 -3 C34 -9 32 11 11 10 M-27 25 H22 M-9 -12 Q-2 -16 -9 -23 M2 -12 Q9 -16 2 -23',
  'M0 26 V-7 C1 -25 16 -27 27 -26 Q26 -9 0 -5 M0 10 Q-27 8 -27 -14 Q-4 -14 0 10',
  'M-28 2 L0 -23 28 2 0 26 Z M-16 2 L0 -11 16 2 0 14 Z',
  'M-10 17 V-18 L20 -25 V10 M-10 -10 L20 -17 M-10 17 A8 6 0 1 1 -26 17 A8 6 0 1 1 -10 17 M20 10 A8 6 0 1 1 4 10 A8 6 0 1 1 20 10'
 ]
 icons.forEach((icon,index)=>{
  ctx.save()
  ctx.translate((index+.5)*size,c.height-h*.5)
  ctx.scale(h/20,h/80)
  ctx.strokeStyle='#fff';ctx.lineWidth=4.8;ctx.lineJoin=ctx.lineCap='round'
  ctx.stroke(new Path2D(icon))
  ctx.restore()
 })
 const texture=new T.CanvasTexture(c)
 texture.anisotropy=touch?2:4
 return texture
}

// The illustrated shop interiors are projected behind the window by
// the glass shader. Separate near counters and hanging lights shift with view.
function stock(){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')!
 const size=touch?160:256
 c.width=4*size;c.height=2*size
 for(let j=0;j<8;j++){
  const r=random(j*87689+571),kind=j%4
  ctx.save();ctx.translate(j%4*size,Math.floor(j/4)*size);ctx.scale(size/256,size/256)
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  const colors=['#cb903f','#86432b','#455d52','#ba6345','#d4ad7b','#644635','#c5b99a','#374141']
  const pick=()=>colors[Math.floor(r()*colors.length)]
  rect(0,0,256,256,j<4?'#bd9768':'#8e6245')
  const gradient=ctx.createLinearGradient(0,0,0,256)
  gradient.addColorStop(0,'#291a14');gradient.addColorStop(.24,'#a9682933');gradient.addColorStop(1,'#221810cc')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256)
  if(kind===1||kind===3){
   for(let k=0;k<3;k++){
    const x=k*84+7,y=45+r()*13
    rect(x,y,72,81,'#503728');rect(x+3,y+3,66,75,'#e3cb9e');rect(x+9,y+9,54,63,kind===1?'#344039':pick())
    if(kind===1)for(let a=0;a<8;a++)rect(x+14,y+15+a*6.9,14+r()*30,a===0?3:1.3,'#eddebe')
    else{
     ctx.fillStyle=pick();ctx.beginPath();ctx.arc(x+37,y+34,18,0,Math.PI*2);ctx.fill()
     rect(x+9,y+47,54,25,pick())
    }
   }
  }
  for(let y=231;y>=(kind===1||kind===3?168:66);y-=47){
   rect(0,y-43,256,44,kind===0?'#513b2b':'#674d39')
   for(let x=0;x<256;){
    const w=j===4?41:j===5?45:kind===0?4+8*r():11+16*r(),h=18+21*r()
    const color=pick()
    const disc=(a:number,b:number,rx:number,ry:number,paint:string)=>{
     ctx.fillStyle=paint;ctx.beginPath();ctx.ellipse(a,b,rx,ry,0,0,Math.PI*2);ctx.fill()
    }
    if(j===4){
     rect(x,y-39,39,39,color)
     disc(x+19,y-19,16,16,'#221f1e');disc(x+19,y-19,6,6,pick())
     disc(x+19,y-19,1.4,1.4,'#eed0a2')
    }else if(j===5){
     for(let a=0;a<2;a++)disc(x+22,y-6-a*11,20,6+a,a?'#c37b35':'#e1a554')
     for(let a=0;a<4;a++)rect(x+9+a*8,y-22,3,8,'#e6ba76')
    }else if(j===6){
     for(let a=0;a<9;a++)disc(x+w*.47+r()*8-4,y-11-r()*15,6,6,
      ['#ac402d','#db9a37','#98a248','#ac5c33'][Math.floor(x/58)%4])
     rect(x,y-11,w-1,11,color)
    }else if(j===7){
     for(let a=0;a<4;a++)rect(x,y-a*9-8,w-1,8,pick())
    }else if(kind===0){
     rect(x,y-h,w-1,h,color);rect(x,y-h+5,w-1,1.6,'#eac17e')
     rect(x+1,y-6,w-3,2,'#2c2015')
    }else if(kind===2){
     for(let a=0;a<8;a++){
      ctx.fillStyle=a%2?'#434e29':'#697435'
      ctx.beginPath();ctx.ellipse(x+w*.5,y-h*.73,2.5,12,r()*3-1.5,0,Math.PI*2);ctx.fill()
     }
     rect(x+1,y-h*.43,w-3,h*.43,color)
    }else{
     rect(x+w*.3,y-h,w*.35,h*.36,color)
     rect(x+2,y-h*.7,w-4,h*.7,color)
     rect(x+3,y-h*.54,w-6,h*.33,'#d7bc88')
    }
    x+=w
   }
   rect(0,y,256,4,'#261b13');rect(0,y,256,1.6,'#c69758')
  }
  ctx.restore()
 }
 const texture=new T.CanvasTexture(c)
 texture.wrapS=T.RepeatWrapping
 return texture
}
export function shopMaterial(palette:Finishes,key:string){
 const sign=key==='sign'
 return new T.ShaderMaterial({
  uniforms:{...palette.lights,illustration:un(sign?lettering():stock())},
  vertexShader:palette.get('matte').vertexShader,
  fragmentShader:common+/*glsl*/`
   varying vec3 wp,wn,albedo;
   varying vec2 st;
   uniform sampler2D illustration;
   uniform samplerCube envTex;
   uniform vec3 probeCenter;
   uniform float reflectOn;
   void main(){
    vec3 n=normalize(wn);
    vec3 code=floor(albedo*255.+.5);
    float id=code.r;
  `+(sign?/*glsl*/`
    vec2 uv=vec2(mod(id,8.),${names.length/8}.-floor(id/8.));
    float ink=texture2D(illustration,(uv+st)/vec2(8.,${names.length/8+1}.)).a;
    if(ink<.19)discard;
    vec3 paint=mix(vec3(1.,.925,.742),vec3(.971,.691,.336),code.g/255.);
    vec3 c=illuminate(paint,wp,n,1.,visibility(wp,n));
    c+=uDusk*paint*(.47+.36*code.b/255.);
    gl_FragColor=vec4(finish(c*(.68+.32*ink),wp),1.);
  `:/*glsl*/`
    vec3 eye=normalize(cameraPosition-wp);
    float facing=max(dot(n,eye),.074);
    vec2 ray=vec2(dot(eye,vec3(n.z,0.,-n.x)),eye.y)/facing;
    vec2 back=st-ray*vec2(.86,.56);
    float seed=code.g/255.;
    bool door=id>=8.;
    vec2 uv=vec2(mod(id,4.)+clamp(fract(back.x*.87+seed),.008,.992),
      1.-step(3.5,mod(id,8.))+clamp(back.y,.01,.99));
    vec3 room=texture2D(illustration,uv/vec2(4.,2.)).rgb;
    vec2 nearUV=st-ray*vec2(.22,.14);
    float top=.21+.13*seed;
    if(door){
     room*=.48+.24*smoothstep(.15,.67,st.y);
     if(back.y<.08)room=vec3(.122,.101,.092);
    }else if(nearUV.y<top){
     room=vec3(.25,.159,.108)*(.82+.18*step(.07,fract(nearUV.x*6.)));
     room+=vec3(.657,.436,.189)*exp(-68.*abs(nearUV.y-top));
    }
    vec3 lamp=vec3(1.,.78,.432);
    vec2 cord=vec2(fract(st.x-ray.x*.48+seed*.3)-.5,st.y-ray.y*.32-.765-.096*seed);
    float r=length(cord*vec2(.78,1.));
    if(!door&&seed>.27){
     if(cord.y>.02&&abs(cord.x)<.006)room*=.31;
     if(cord.y>0.&&cord.y<.069&&abs(cord.x)<.1-cord.y*.87)room=vec3(.24,.135,.073);
     room+=lamp*(.34*exp(-9.*r)+.94*(1.-smoothstep(.022,.034,r)));
    }
    room*=.56+.32*smoothstep(0.,.135,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
    room*=mix(.78,.39+1.02*code.b/255.,uDusk);
    vec3 dir=reflect(-eye,n);
    vec3 outside=skyColor(dir)*(.51+.49*smoothstep(-.08,.36,dir.y));
    if(reflectOn>.5&&probe<.5){
     vec3 p=wp-probeCenter;
     outside=textureCube(envTex,normalize(dir+p/max(38.,length(p)*1.6))).rgb;
    }
    vec3 c=mix(room,outside*vec3(.72,.854,.96),.32-.169*uDusk+.53*pow(1.-facing,2.8));
    gl_FragColor=vec4(finish(c,wp),1.);
  `)+`}`
 })
}

// Mirror the 1.53 m shader bays and seeded choices in Architecture.storefront.
// Existing canopies, doors and fire escapes stay in place. Extra textile roofs
// only occupy bays without a roof. Glass sits behind the projecting jambs.
export function shopfront(face:Front,b:Block,area:number,streets:Streets,signs:ReturnType<typeof shopSigns>){
 const sites=[]
 const seed=(Math.imul(b[0],2654435761)^Math.imul(b[5],1597334677))>>>0
 const old=b[1]<=2||b[1]===12,base=b[2],storey=Math.min(5.2,(b[3]-base)*.97)
 const bays=Math.max(1,Math.round(face.l/1.53)),pitch=face.l/bays
 const units=Math.max(1,Math.round(bays/(old?5:8)))
 for(let segment=0;segment<units;segment++){
  const first=Math.round(segment*bays/units),last=Math.round((segment+1)*bays/units)
  const f=face.kit.face(face.xz(first*pitch),face.xz(last*pitch))
  const count=last-first,u=f.l*.5,w=f.l-.19
  const r=random((seed+segment*721387)>>>0)
  r();r() // trim and cloth in Architecture
  const index=r()<.37?0:r()<.45?count-1:Math.floor(count*.5)
  const door=(index+.5)*pitch,ground=f.h(door,.15),y=Math.max(base+storey*.67,ground+2.84)
  const aw=old?r():.53,top=base+storey-.315
  if(top-y<1.12||Math.max(Math.abs(f.h(.1)-ground),Math.abs(f.h(f.l-.1)-ground))>.45)continue
  let clear=true
  for(let i=0;i<=count;i++)if(streets.solid(...f.xz(clamp(i*pitch,.32,f.l-.32),.51),ground+2,.235)){clear=false;break}
  if(!clear)continue
  const [x,z]=f.xz(u),id=signs(area,x,z,Math.floor(r()*65536))
  const display=theme(id),icon=display===4?4:id%4
  const color=paints[area][(id+Math.floor(r()*3))%4]
  const brass=id%3===1?0xd0b882:0xb58b49
  const lit=r()<.16?22:136+Math.floor(r()*120)
  const cloth=aw>=.75&&area!==5&&r()<.81,striped=r()<.54
  const signH=Math.min(.93,top-y-.742)
  const signW=Math.min(w-.18,signH*(4.7+Math.min(1.8,names[id].length*.14)))
  const center=top-signH*.5
  // Keep the hanging signs out of the fire escape ladder envelope.
  const escape=old&&(seed>>>6)%100<(b[1]===0?31:b[1]===1?45:b[1]===2?22:13)
  const blade=!escape&&(area===2||area===4?id%3!==0:id%4===1)&&w>4.2
  const mill=area===5&&units>2&&segment%2===1
  const paint=area===5?0x293436:color
  const build=(fine:boolean)=>{
   const k=f.kit
   if(!fine){
    // A stepped enamel fascia and a centrally set, gilt or ivory legend.
    f.box(u,center,.156,w,signH,.334,paint)
    f.box(u,top,.217,w+.078,.074,.47,0x343731)
    if(!mill)k.put('sign',...f.at(u,center,.346),signW,signH,1,id*65536+(id%3===2?199:16)*256+lit,'matte',f.yaw)
    if(blade&&!mill){
     const a=door<u?f.l-.34:.34
     f.box(a,top+.047,.802,.056,.091,1.55,0x232725)
     f.box(a,center-.203,1.146,.112,.744,.728,color)
     for(const side of [-1,1]){
      f.box(a,top-.137,1.146+side*.24,.034,.365,.034,brass)
      k.put('sign',...f.at(a+side*.071,center-.203,1.146),.719,.731,1,(names.length+icon)*65536+lit,'matte',f.yaw+side*Math.PI*.5)
     }
    }
    for(let i=0;i<count;i++){
     const pos=pitch*(i+.5),sill=Math.max(f.h(pos,.16)+.27,base+.425),head=ground+2.485
     const code=(display+(i===index?8:0))*65536+((seed%256+73*i)%256)*256+lit
     if(area===5&&mill)f.box(pos,center,.336,.067,signH,.055,0x566062)
     if(i===index){
      k.put('pane',...f.at(pos,ground+1.315,.189),pitch-.307,2.195,1,code,'matte',f.yaw)
     }else{
      k.put('pane',...f.at(pos,(head+sill)*.5,.083),pitch-.07,head-sill-.064,1,code,'matte',f.yaw)
      f.box(pos,head+.014,.172,pitch-.04,.054,.098,color)
     }
    }
    if(cloth){
     const q=new T.Quaternion().setFromEuler(new T.Euler(Math.atan2(.556,1.21),f.yaw,0,'YXZ'))
     k.put('box',...f.at(u,y+.068,.663),w,.058,1.332,color,'matte',q)
     if(striped){
      const n=Math.round(w/.64)
      for(let j=0;j<n;j++)k.put('box',...f.at((j+.5)*w/n+.095,y+.104,.68),.235,.014,1.32,0xe2d4ab,'matte',q)
     }
     f.box(u,y-.297,1.26,w,.212,.071,color)
    }
   }else{
    f.box(u,center-signH*.5+.023,.333,w-.066,.039,.061,brass)
    f.box(door,ground+.165,.192,pitch-.214,.093,.042,brass)
    if(aw<.49||cloth){
     const depth=cloth?1.308:1.152
     f.box(u,y-.385,depth,w-.024,.026,.022,brass)
     if(cloth&&striped){
      const n=Math.round(w/.64)
      for(let j=0;j<n;j++)f.box((j+.5)*w/n+.095,y-.29,depth-.008,.235,.154,.019,0xe2d4ab)
     }
    }
    // Restore a legible rebate and brass sills from oblique views. All low
    // trim stays within the same .31 m shell clearance as walking.
    for(let j=0;j<count;j++){
     if(j===index)continue
     const a=pitch*(j+.5),sill=Math.max(f.h(a,.16)+.27,base+.425)
     f.box(a,sill+.05,.223,pitch-.073,.052,.062,brass)
     if(area===5||id%5===0)f.box(a,(ground+2.485+sill)*.5,.135,.043,ground+2.485-sill,.097,color)
     for(const end of [-1,1])f.box(a+end*(pitch*.5-.054),(ground+2.485+sill)*.5,.137,.048,ground+2.485-sill,.133,color)
    }
    if(!escape&&id%3!==1&&!mill&&!blade)for(const s of [-1,1]){
     const a=u+s*w*.373
     f.box(a,top+.068,.4,.046,.049,.774,0x302e2c)
     f.box(a,top+.018,.756,.203,.103,.207,0x2a302e)
     f.box(a,top-.043,.756,.152,.026,.156,0xf2c694,'dusk')
    }
   }
  }
  sites.push({x,z,y:ground+2,garden:false,face:f,build})
 }
 return sites
}
