/** Additional street and rooftop work on the City Point skyline.
 * Names and dimensions in docs/SOURCES.md. Fine detailing and colors are estimates.
 */
import {Kit,Front,random,type Finishes,type XZ} from './kit'
import {type Block,type HeightField,touch} from './data'
const matte=0xbcbab1, silver=0x939997, steel=0x51585a, quartz=0xb0aeaa
const limestone=0xd8d6ca, zinc=0x556571, black=0x2b3034, dark=0x172228

/** The main roof decks stay horizontal under the angled mechanical screens.
 * Keep the collision top at the maximum surveyed height using the original envelopes. */
export function sculptRoof(original:Block):Block{
 const [id,s,b]=original
 if(id===3397861&&s===6&&b>99)return [...original.slice(0,3),102,...original.slice(4)] as Block
 if(id===3396962&&b>233)return [...original.slice(0,3),235.05,...original.slice(4)] as Block
 return original
}
function rails(k:Kit,a:XZ,b:XZ,y:number){
 const p=k.face(a,b),n=Math.ceil(p.l/1.8)
 for(let j=0;j<=n;j++)p.tube(p.l*j/n,y,0,.041,1.16,steel)
 for(const h of [.12,.59,1.16])p.trim(y+h,0,h>1?.055:.034,.042,silver,'metal')
}
function louver(f:Front,y:number,depth:number,dz:number){
 const n=Math.ceil(f.l/1.57)
 f.box(f.l/2,y+dz*.5,0,f.l,dz,depth,steel)
 for(let i=0;i<=n;i++)f.box(f.l*i/n,y+dz*.5,depth/2,.06,dz,.166,silver,'metal')
 for(let j=.1;j<dz;j+=.18)f.trim(y+j,depth/2+.04,.051,.105,0x87918c,'metal')
}
function mech(k:Kit,x:number,z:number,y:number,angle:number,w=3.1,dep=3.17,h=2.16,fan=true){
 const f=k.face([x,z],[x+Math.cos(angle),z+Math.sin(angle)])
 // Weatherproofing under a cabinet is darker than the exposed membrane.
 f.box(0,y+.012,0,w+.24,.035,dep+.162,0x404545)
 for(const s of [-1,1])f.box(0,y+.152,dep*.409*s,w+.21,.304,.181,steel,'metal')
 f.box(0,y+.21+h/2,0,w,h,dep,0x979e9b,'metal')
 f.box(0,y+.22+h,0,w+.083,.153,dep+.094,quartz,'metal')
 for(const s of [-1,1]){
  f.box(0,y+.205+h*.5,s*dep*.5,w-.21,h-.23,.036,0x464e51)
  for(let a=.151;a<h-.11;a+=.173)f.box(0,y+.235+a,s*dep*.51,w-.184,.071,.062,0x7b8282,'metal')
  for(let a=-w*.45;a<w*.48;a+=1.13)f.box(a,y+.231+h*.49,s*dep*.51,.057,h-.2,.091,silver,'metal')
 }
 if(fan){
  const d=Math.min(dep,w)
  f.tube(0,y+.289+h,0,d*.842,.211,steel,'metal','tube')
  f.tube(0,y+.477+h,0,d*.785,.036,dark,'matte','tube')
  f.tube(0,y+.531+h,0,d*.14,.098,matte)
  for(let j=0;j<7;j++){
   const a=j*.8976
   const r=d*.32
   k.beam(f.at(0,y+.551+h,0),f.at(r*Math.cos(a),y+.531+h,r*Math.sin(a)),.084,0x9a9a91,'metal','box',d*.091)
  }
 }
}
function rake(f:Front,y:number,ha:number,hb:number,depth:number,palette:number[],panel=.36){
 const n=Math.max(1,Math.round(f.l/panel)),l=f.l/n
 for(let j=0;j<n;j++){
  const x=l*(j+.5),height=ha+(hb-ha)*(j+.5)/n
  f.box(x,y+height*.5,depth,l+.002,height,.19,palette[(j*17+37)%palette.length],'metal')
  f.box(x-l*.5,y+height*.5,depth+.107,.024,height,.079,0x505757,'metal')
  if(j%5===1)f.box(x,y+height*.5,depth-.12,.071,height,.15,steel)
 }
 f.kit.beam(f.at(0,y+ha,depth),f.at(f.l,y+hb,depth),.155,0x303839,'metal','box',.197)
}
function foldedRoof(k:Kit,poly:XZ[],y:number,heights:number[],m:number[],l=.36){
 for(let j=0;j<poly.length;j++){
  const i=(j+1)%poly.length
  const face=k.face(poly[i],poly[j])
  rake(face,y,heights[i],heights[j],.037,m,l)
 }
}
function pointFrames(k:Kit,b:Block){
 const [,,base,top,floors,,,rings]=b
 const r=rings[0],unit=(top-base)/floors
 const colors=[0xe4e6df,0xc6cece,0xb4c0c9]
 for(let i=0;i<r.length;i+=2){
  const j=(i+2)%r.length
  const f=k.face([r[j],r[j+1]],[r[i],r[i+1]])
  const cols=[11,7,14,6][i/2]
  const width=f.l/cols
  const reveal=i===0||i===4?1:0
  f.trim(base+.15,.17,.304,.582,limestone,'metal')
  for(let a=0;a<floors;a+=2){
   const start=a*unit+base
   for(let m=0;m<cols;m++){
    const open=m===0&&reveal||m===cols-1&&!reveal
    if(open)continue
    const u=(m+.5)*width
    const stagger=(m+a*.5+i)%3
    const d=.339+stagger*.116
    const style=colors[stagger]
    const y=start+unit
    f.box(u,y,.07,width-.15,.132,.19,0x7c888c,'metal')
    f.box(u,start+unit*2-.058,d*.46,width+.006,.458,d+.152,style,'metal')
    for(const sign of [-1,1]){
     const x=u+sign*width*.447
     f.box(x,y,d*.465,width*.118,2*unit-.42,d+.06,style)
     f.box(x+sign*width*.048,y,d+.016,width*.022,2*unit-.43,.062,colors[(stagger+1)%3],'metal')
    }
    f.box(u,y,.093,.059,2*unit-.41,.106,0x77858d,'metal')
   }
  }
  const xx=reveal?0:f.l
  f.box(xx,(top+base)*.5,.12,.341,top-base,.32,0x43565f,'metal')
  f.box(reveal?width:f.l-width,(top+base)*.5,.321,.29,top-base,.843,0xdde1dd,'metal')
 }
}
function pointRoof(k:Kit){
 const y=235.05
 // Parapet height varies across the long axis. Pool lies behind the low return.
 const p:XZ[]=[[-19.66,-101.02],[19.18,-99.29],[28.65,-78.08],[-20.88,-80.52]]
 foldedRoof(k,p,233.9,[6.98,1.24,.66,6.31],[0xd4d8d7,0xa9bbbf,0xbac8ce,0xc5d0d4],.58)
 const f=k.face([12.11,-88.04],[14.11,-87.94])
 f.box(.05,y+.08,0,13.2,.16,13.63,0x967456)
 f.box(1.81,y+.29,-3.35,8.97,.527,4.51,0xbbbbc0)
 f.box(1.81,y+.562,-3.35,8.26,.113,4,0x346873,'glass')
 for(let i=0;i<5;i++){
  f.box(-2.22+i*1.54,y+.253,1.2,.824,.17,2.03,0x78604e)
  f.box(-2.22+i*1.54,y+.367,1.2,.815,.088,2.033,0xe1d7c5)
  f.box(-2.22+i*1.54,y+.482,1.81,.752,.143,.571,0xc6beaf)
 }
 k.box(-8.1,y+1.28,-90.33,15.99,2.56,13.3,0xb2b5b1,-.051)
 for(const x of [-13.8,-9.6])mech(k,x,-90.6,y+2.57,.05,3.91,4.05,1.66)
 louver(k.face([-14.23,-82.3],[1.15,-81.59]),y,.35,3.61)
 for(let i=0;i<p.length;i++)rails(k,p[i],p[(i+1)%p.length],y+.22)
}
function flash(k:Kit,ring:XZ[],y:number,h=.27){
 for(let j=0;j<ring.length;j++){
  const f=k.face(ring[(j+1)%ring.length],ring[j])
  f.trim(y+.03,h*-.62,.065,h*1.24,0x444749)
  f.trim(y+h*.44,-.082,h,.18,0x747777)
  f.trim(y+h,-.071,.06,.26,0xb2b4b0,'metal')
  f.trim(y+h-.05,.042,.051,.065,0x686761,'metal')
  const count=Math.ceil(f.l/2.4)
  for(let m=1;m<count;m++)f.box(m*f.l/count,y+h+.025,-.062,.033,.032,.267,0x60696a,'metal')
 }
}
function bankRoof(k:Kit){
 // A hexagonal curb around the central drum is legible in the 2024 ortho.
 const ring=Array.from({length:6},(_,j):XZ=>[39.65+13.45*Math.cos(j*Math.PI/3+.039),81.25+13.45*Math.sin(j*Math.PI/3+.039)])
 flash(k,ring,32.2,.44)
 const edge:XZ[]=[[15.7,88.4],[21.36,73.63],[28.23,63.94],[43.95,65.31]]
 for(let i=1;i<edge.length;i++){
  const f=k.face(edge[i-1],edge[i])
  f.trim(32.406,0,.445,.284,0xaca298)
  f.trim(32.65,0,.079,.384,0x847a6d,'metal')
 }
 const ledge=k.face([17.43,101.21],[70.5,103.83])
 ledge.trim(32.29,-1.73,.203,1.066,0xb5aea0)
 ledge.trim(32.397,-1.296,.056,.087,0x878576,'metal')
 for(let i=1;i<=12;i++){
  const u=i*4.075
  ledge.box(u,32.399,-1.81,.047,.028,1.1,0x625e54)
  if(i%4===0){
   ledge.box(u,32.36,-3.23,.169,.337,2.465,0x978e85)
   ledge.box(u,32.56,-3.23,.236,.088,2.464,0xb7b1a8)
  }
 }
 k.pole(39.65,32.21,81.25,22.47,.13,0x515154,'matte','disc')
 k.pole(39.65,32.361,81.25,22.15,.097,0xb5b09e,'metal','disc')
 // Radial glazing bars and a small bronze ventilator above the circular oculus.
 for(let i=0;i<16;i++){
  const a=Math.PI*i/8
  k.beam([39.65,44.442,81.25],[39.65+2.67*Math.cos(a),44.2,81.25+2.67*Math.sin(a)],.052,0x796e5d,'metal','box',.061)
 }
 k.pole(39.65,44.2,81.25,.861,.286,0x716553,'metal','disc')
 k.pole(39.65,44.474,81.25,1.05,.095,0x93836b,'metal','disc')
}
function pointPodium(k:Kit){
 const f=k.face([-32.91,97.95],[-14.19,99.09])
 const left=k.face([-30.7,66.9],[-32.91,97.95])
 const warm=[0xadaba4,0xb1afa6,0xa59f95,0xc2bdb7]
 // Folded screen behind the Albee Square sign, high at the west corner.
 rake(f,39.49,6.56,.32,-1.148,warm,.215)
 rake(left,39.49,1.45,6.56,-.86,warm,.25)
 const back=k.face([-14.58,97.93],[-.65,74.69])
 rake(back,39.48,.41,2.59,-.25,warm)
 const crown:XZ[]=[[-27,69],[-8,70],[-9,79],[-28,78]]
 flash(k,crown,44.5,.219)
 const bay=k.face(crown[3],crown[2])
 bay.trim(44.324,.045,.27,.241,0xa3a3a1,'metal')
 bay.trim(39.77,.058,.37,.24,0x615f58)
 for(let j=1;j<12;j++)bay.box(j*bay.l/12,42.15,.016,.044,4.42,.081,0x726e64,'metal')
 // The upper room has a nearly uninterrupted pale lid, with equipment on the lower deck.
 louver(k.face([-24.84,78.29],[-15.29,78.79]),40.63,.192,2.52)
 for(const x of [15.34,16.53]){
  bay.box(x,40.961,.129,1.178,2.561,.185,0x565b5b,'metal')
  bay.box(x,41.37,.237,.752,.713,.081,0x1b2325,'glass')
  bay.box(x+(x<16?.43:-.43),40.84,.292,.052,.398,.084,0xbabbb6,'metal')
 }
 bay.box(15.91,39.661,.48,2.76,.131,.922,0x656463)
 for(let i=0;i<9;i++)bay.box(1.16+i*2.06,44.529,-4.43,.026,.055,8.62,0x858687)
 for(const sign of [-1,1])for(const z of [83.2,87.41]){
  const x=-25.36+sign*2.46
  k.pole(x,39.62,z,.20,1.03,0x6e7474)
  k.pole(x,40.61,z,.354,.146,0x999b95)
 }
 flash(k,[[-22.3,49.4],[-9.6,49.9],[6,58],[.8,68.5],[-23,67.3]],81.8,.346)
 for(const z of [83.2,87.41])mech(k,-25.36,z,39.68,.068,4.18,3.55,1.49)
 // Seven DeKalb's stainless mechanical roof silhouette behind the lower zinc volume.
 foldedRoof(k,[[-11.35,52.42],[-1.51,36.49],[14.39,46.4],[4.51,62.28]],100.25,[2.2,3.89,9.61,8.73],[0x516475,0x546473,0x4e5d6a,zinc],.373)
 for(const z of [44.38,48.24])mech(k,2,z,102.11,.58,3.62,3.86,2.1)
 for(const z of [52.64,56.9,61.16])mech(k,-15.65,z,81.81,.05,3.39,3.8,1.39)
}
function winterGarden(k:Kit,x:number,z:number,y:number,w:number,d:number,angle:number,seed:number){
 const rng=random(seed)
 k.put('disc',x,y+.079,z,w+.33,.246,d+.33,quartz,'matte',-angle)
 k.put('disc',x,y+.206,z,w,.101,d,0x616032,'foliage',-angle)
 const f=k.face([x,z],[x+Math.cos(angle),z+Math.sin(angle)])
 for(let n=0;n<Math.min(56,w*d*.65);n++){
  const theta=rng()*6.28,r=.39*Math.sqrt(rng())
  const color=[0x645942,0x68532f,0x414939,0x505535][n%4]
  const c=f.at(Math.cos(theta)*r*w,y+.37,Math.sin(theta)*r*d)
  k.put('hedge',...c,.98+rng()*.31,rng()*.8+.26,.72+rng(),color,'foliage',theta)
  if(n%11||touch)continue
  const top=c[1]+2.81+rng()*.763
  k.pole(c[0],y+.18,c[2],.113,top-y-.58,0x564333,'bark','twig')
  for(let j=0;j<7;j++){
   const a=j*.898+theta,s=Math.sin(a),t=Math.cos(a)
   const yy=top-1.34+rng()*.51,xx=c[0]+s*1.02,zz=c[2]+t
   k.beam([c[0],yy,c[2]],[xx,top,zz],.043,0x483427,'bark','twig')
   if(j%2===1)k.beam([xx,top,zz],[xx+.272*s,top+.54,zz+.22*t],.027,0x483427,'bark','twig')
  }
 }
}
function gardens(k:Kit){
 for(const [x,z,w,d] of [[-201,137,14,10],[-191,143,9,7],[-192,118,12,15],[-185,106,9,8],[-147,158,11,13],[-137,149,9,11],[-132,132,15,9],[-143,118,12,5]]){
  winterGarden(k,x,z,26.01,w,d,.455,839-x)
 }
 const b:XZ[]=[[-165.1,112],[-139.7,124.8],[-166.6,165.1],[-181.65,157.8]]
 for(let i=0;i<4;i++)k.face(b[i],b[(i+1)%4]).trim(203.334,.154,.75,.39,0xbebeb5)
 const angle=.458
 for(const x of [-171.9,-168.15])mech(k,x,152+(x+171.9)*.49,203.09,angle,3.64,4.43,1.31)
 k.box(-158.15,204.25,130.18,10.1,2.48,12.03,0xa6aba9,-angle)
 for(const x of [-160.07,-156.33])mech(k,x,129.76+(x+160.07)*.48,205.52,angle,3.46,5.26,1.03)
 for(const [x,z,w,d] of [[-10,-65,11,6.41],[.8,-63,13.06,8.35],[13,-61,11,6],[23,-59.75,9,7.5],[-11,-49,8.99,6],[-15,-37,3.64,9]])winterGarden(k,x,z,51.426,w,d,.09,Math.round(x*7-z))
}
function crown(k:Kit,top:Block){
 const r=top[7][0]
 for(let j=0;j<r.length;j+=2){
  const m=(j+2)%r.length
  const f=k.face([r[m],r[m+1]],[r[j],r[j+1]]),n=Math.round(f.l/1.4)
  for(let i=0;i<=n;i++){
   const h=1.02+(i%3===0?.896:0)+(i===0||i===n?1.832:0)
   f.box(i*f.l/n,335.337+h*.5,.172,.295,4.038+h,.779,0x35291e,'metal')
   f.box(i*f.l/n,335.32+h*.5,.62,.136,4.105+h,.147,0x836045,'metal')
  }
  f.trim(337.26,.05,.26,.617,0x4c3d31,'metal')
 }
 k.box(63,338.15,49.22,10.74,1.51,12.85,0x373838,-.061)
 for(const x of [59.8,64.89])mech(k,x,54.67,337.47,.049,4.5,4.6,1.343)
 for(const x of [55,65.35])k.pole(x,337.45,49.41,.078,4.45,silver)
 const dark=0x35393d
 const f=k.face([26.45,98.48],[62.66,100.17])
 for(let i=0;i<20;i++){
  f.box(i*1.87,32.84,0,.076,1.092,.075,dark,'metal')
  f.box(i*1.87+.91,33.41,0,1.879,.068,.091,dark,'metal')
 }
}
export function towerDetails(materials:Finishes,height:HeightField,blocks:Block[]){
 const k=new Kit(materials,height)
 pointPodium(k)
 bankRoof(k)
 const group=k.flush('City Point screens')
 const upper=new Kit(materials,height)
 const tower=blocks.find(b=>b[0]===3396962&&b[2]===54)
 if(tower){pointFrames(upper,tower);pointRoof(upper)}
 group.add(upper.flush('Brooklyn Point folded frames'))
 const top=blocks.find(b=>b[0]===3000370&&b[1]===13)
 if(top){const b=new Kit(materials,height);crown(b,top);group.add(b.flush('Bronze fins and rooftop'))}
 const p=new Kit(materials,height);gardens(p)
 group.add(p.flush('Courtyard terraces'))
 return group
}
