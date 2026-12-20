import {curbCuts,type Ramp} from './ramps'
import laneCodes from '../data/lanes.json'
import plaza from '../data/plaza.json'
import {albee} from './albee'
import * as T from 'three'
import {HeightField,Streets,clamp,touch} from './data'
import {Front,Kit,random,Finishes,recycle,V,XZ} from './kit'
import {Tree} from './trees'
type Road=[number,number,number,number,number,number,number,number,number,number,string,number,number]
type Fixture=[string,number,number,number,string]
type Steps=[number,number,number,string,string]
export interface Furnishing {
 a:number[][];c:number[][];u?:Ramp[];s:Steps[];f:Fixture[];r:Road[];
 v:[number,number,number,number][];p:[number,number,number,number][]
}
const iron=0x34383a,aluminum=0x959898,black=0x191c1d,walk=0xc2bdb0,white=0xebe8d8,yellow=0xe7ae32
const axis=new T.Vector3(0,0,1)
function yawFace(k:Kit,x:number,z:number,angle:number){
 return k.face([x,z],[x+Math.cos(angle),z-Math.sin(angle)])
}
function onGround(k:Kit,a:XZ,b:XZ,width:number,depth:number,c:number,shift:number){
 const x=b[0]-a[0],z=b[1]-a[1],u=k.terrain.at(...a),v=k.terrain.at(...b),dy=v-u
 const delta=new T.Vector3(x,dy,z)
 const len=delta.length()
 if(len<.02)return
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(x,z))
 q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.asin(dy/len)))
 k.put('box',a[0]+x*.5,(u+v)*.5+shift,a[1]+z*.5,width,depth,len+.018,c,depth>.1?'road':'paint',q)
}
function roadway(k:Kit,r:Road){
 const [x,z,x2,z2,left,right,lanes,way,major,pid,name,start,end]=r
 if(name==='FLEET ST'&&x<72&&x2<72&&Math.max(z,z2)>35)return
 const [granite,alongLeft,alongRight]=(laneCodes as Record<string,number[]>)[pid]??[0,0,0]
 const f=k.face([x,z],[x2,z2])
 const w=right-left,mid=(right+left)*.5
 const crossing=major?4.39:3.28
 const d=major?9.1:7.55
 const mm=0.023
 const bar=(a:number,b:number,t:number,width:number,c=white)=>onGround(k,f.xz(a,t),f.xz(b,t),width,.012,c,mm)
 const cross=(u:number,side:number)=>{
  if(granite){
   // Cut granite strips and closely spaced curb transitions across historic paving.
   const span=Math.ceil(w/.923)
   for(let j=0;j<span;j++){
    const offset=left+w/span*(j+.5)
    bar(u-crossing*.38,u+crossing*.38,offset,w/span-.024,j%3===0?0xafa89a:0xaea99f)
   }
   for(const a of [-1,1])onGround(k,f.xz(u+a*crossing*.4,left),f.xz(u+a*crossing*.4,right),.154,.016,0xccc8bb,.032)
   return
  }
  const count=Math.max(4,Math.round((w-.41)/.76))
  const span=w/count
  for(let j=0;j<count;j++){
   const offset=left+span*(j+.5)
   bar(u-crossing*.5,u,offset,span*.445,0xe1e0d5)
   bar(u,u+crossing*.5,offset,span*.445,0xe1e0d5)
  }
  const a=u+(crossing*.5+1.15)*side
  if(way===0||way===-side){
   const bl=way===0?(side>0?left:mid):left
   const br=way===0?(side>0?mid:right):right
   for(let v=bl;v<br;v+=1.8)onGround(k,f.xz(a,v),f.xz(a,Math.min(v+1.8,br)),.31,.01,white,mm)
  }
 }
 if(start)cross(d,1)
 if(end)cross(f.l-d,-1)
 const lo=start?d+crossing:1.2,hi=f.l-(end?d+crossing:1.2)
 if(hi<=lo+1.5||granite)return
 // DOT data identifies the type and direction. Widths and painted offsets are estimates.
 const bike=(side:number,code:number)=>{
  if(!code||w<5.34)return
  const conventional=code===1&&w>7.9
  const width=code===3?1.98:1.59
  const gap=conventional?2.12:.26
  const off=(side>0?left:right)+(gap+width*.5)*side
  for(let u=lo;u<hi;u+=2.24){
   const next=Math.min(hi,u+2.24)
   if(code===3)onGround(k,f.xz(u,off),f.xz(next,off),width,.008,0x478873,.018)
   bar(u,next,off+side*width*.5,.114)
   if(conventional)bar(u,next,off-side*width*.5,.107)
   if(code===3)bar(u,next,off+side*(width*.5+.48),.098)
  }
  for(let i=lo+5.8;i<hi-2.7;i+=32){
   const dir=side>0?-1:1
   const pos=(u:number,d:number)=>f.xz(i+u*dir,off+d)
   const stroke=(u:number,d:number,v:number,b:number,w=.081)=>onGround(k,pos(u,d),pos(v,b),w,.011,white,.034)
   stroke(.155,0,1.83,0,.104)
   for(const k of [-1,1])stroke(1.13,.316*k,1.86,0,.12)
   for(const wheel of [-1.59,-.58])for(let j=0;j<9;j++){
    const a=j*.698132,b=a+.698132
    stroke(wheel+Math.cos(a)*.292,.071+Math.sin(a)*.16,wheel+Math.cos(b)*.292,.071+Math.sin(b)*.16,.055)
   }
   stroke(-1.59,.071,-1.35,-.265);stroke(-1.35,-.265,-.57,.071);stroke(-.57,.071,-.81,-.349)
   stroke(-1.59,.071,-1.02,.067);stroke(-1.02,.067,-1.35,-.265)
  }
 }
 bike(1,alongLeft);bike(-1,alongRight)
 for(let u=lo;u<hi;u+=3.1){
  const next=Math.min(hi,u+3.1)
  if(!way&&w>6.3&&major){
   bar(u,next,mid+.1,.093,yellow);bar(u,next,mid-.1,.093,yellow)
  }
  if(major&&w>9.8){
   if(!alongLeft)bar(u,next,left+2.22,.114);if(!alongRight)bar(u,next,right-2.22,.114)
  }
 }
 if(lanes>1&&(way!==0||lanes>2))for(let i=1;i<lanes;i++){
  if(!way&&i===lanes/2)continue
  const tw=Math.min(lanes*3.11,w)
  for(let u=lo;u<hi;u+=7.22)bar(u,Math.min(hi,u+2.72),mid+tw*(i/lanes-.5),.106,0xc8c6bb)
 }
}
function light(k:Kit,item:Fixture,sign:boolean){
 const [which,x,z,a,name]=item,f=yawFace(k,x,z,a)
 const y=f.h(0)
 if(which==='hydrant'){
  k.pole(x,y,z,.28,.72,0x212427)
  k.pole(x,y,z,.38,.121,0x191d20)
  k.pole(x,y+.58,z,.356,.084,aluminum)
  k.put('dome',x,y+.69,z,.325,.255,.325,aluminum)
  k.pole(x,y+.795,z,.086,.094,0x656a6c)
  k.beam(f.at(-.226,y+.38,0),f.at(.225,y+.38,0),.155,0x26282b)
  k.beam(f.at(0,y+.32,.11),f.at(0,y+.32,.218),.198,0x22262a)
  return
 }
 const signal=which==='signal'
 const h=signal?6.85:8.95
 k.pole(x,y,z,.16,h,aluminum)
 k.pole(x,y,z,.372,.37,0x636866)
 k.pole(x,y+.37,z,.254,.74,0x777b75)
 k.pole(x,y+1.07,z,.29,.093,0x666d6b)
 if(!signal){
  k.beam(f.at(0,y+h-.4),f.at(0,y+h+.45,1.6),.093,aluminum)
  k.beam(f.at(0,y+h+.45,1.6),f.at(0,y+h+.46,2.32),.094,aluminum)
  k.beam(f.at(0,y+h-1.06),f.at(0,y+h+.32,1.42),.057,aluminum)
  f.box(0,y+h+.46,2.62,.43,.162,1.15,0x848883,'metal')
  f.box(0,y+h+.37,2.68,.335,.065,.781,0xebebde,'dusk')
 }else{
  const amber=0xd79321
  k.beam(f.at(0,y+6.1),f.at(0,y+6.05,4.61),.107,aluminum)
  k.beam(f.at(0,y+6.8),f.at(0,y+6.05,4.61),.041,aluminum)
  for(const [u,d] of [[.18,4.48],[-.16,1.03]]){
   f.box(u,y+5.41,d,.254,1.103,.355,amber,'metal')
   f.box(u,y+5.963,d,.226,.184,.165,0x6c726e,'metal')
   f.box(u*.5,y+6.041,d,.301,.116,.142,aluminum,'metal')
   const ns=u>0?1:-1
   for(let i=0;i<3;i++){
    const sy=y+5.78-i*.364
    f.box(u+ns*.103,sy,d,.121,.338,.326,0xcc8c27,'metal')
    k.beam(f.at(u+ns*.16,sy,d),f.at(u+ns*.208,sy,d),.309,0x462f13,'matte','tube')
    k.beam(f.at(u+ns*.207,sy,d),f.at(u+ns*.238,sy,d),.269,black,'matte','tube')
    f.box(u-ns*.132,sy,d,.026,.237,.228,0xb98022,'metal')
    for(let j=-2;j<=2;j++){
     const angle=j*.519,shift=.15*Math.sin(angle)
     const up=.15*Math.cos(angle)
     k.beam(f.at(u+ns*.183,sy+up,d+shift),f.at(u+ns*(.43-.026*Math.abs(j)),sy+up,d+shift),.031,0x383526,'matte','box',.083)
    }
    const c=((-x+z)%3>0?2:0)===i?(i?0x2bd8a4:0xf22b0f):0x271c18
    k.beam(f.at(u+ns*.239,sy,d),f.at(u+ns*.253,sy,d),.222,c,c===0x271c18?'matte':'lit','tube')

   }
  }
  f.box(0,y+2.88,.217,.481,.51,.213,amber)
  f.box(0,y+2.88,.341,.407,.422,.068,black)
  f.box(0,y+2.87,.391,.133,.133,.044,0xff610d,'lit')
  for(let i=0;i<4;i++)f.box(-.056+i*.035,y+2.957,.391,.02,.11,.05,0xff710e,'lit')
  f.box(-.074,y+2.89,.39,.039,.071,.05,0xf76309,'lit')
  if(sign&&name){
   const label=name.toLowerCase().replace(/(^| )([a-z])/g,x=>x.toUpperCase()).replace('Extension','Ext')
   const w=Math.min(3.256,Math.max(1.41,.14*label.length+.29)),u=w*.5+.05
   f.box(u,y+3.91,0,w,.42,.057,0x165e43)
   for(const d of [-.187,.187])f.box(u,y+3.91+d,.031,w-.024,.012,.016,0xf2f1eb)
   k.text(f,u,y+3.917,.043,w-.022,.372,label,'#fff',null,'600 119px Arial')
  }
 }
}
function subway(k:Kit,[x,z,ang,name,routes]:Steps){
 const f=yawFace(k,x,z,ang),y=f.h(0)
 f.box(0,y+.014,0,4.44,.058,1.92,0x262b27)
 for(const s of [-1,1]){
  f.box(0,y+.141,s*.89,4.47,.238,.131,0x214539)
  for(let i=0;i<=27;i++)f.box(-2.19+i*.162,y+.626,s*.91,.037,.89,.047,0x214137,'metal')
  f.box(0,y+1.079,s*.91,4.5,.069,.089,0x17392e,'metal')
  f.tube(-2.24,y,s*.91,.122,2.87,0x1d4132,'metal')
  k.put('ball',...f.at(-2.24,y+2.93,s*.91),.365,.365,.365,0xc8e7ca)
  k.put('dome',...f.at(-2.24,y+2.93,s*.91),.38,.38,.38,0x20863a)
 }
 f.box(0,y+1.047,.939,3.18,.735,.081,0x171919)
 k.text(f,-.21,y+1.193,.993,2.5,.382,name+' Station','white',null,'bold 114px Arial')
 const rr=routes.split(' ')
 for(let i=0;i<Math.min(rr.length,9);i++){
  const v=rr[i]
  const c='BDFM'.includes(v)?'#e96a22':'NQRW'.includes(v)?'#f7c435':'ACE'.includes(v)?'#0959a8':'456'.includes(v)?'#009854':'G'.includes(v)?'#77b94a':'#d63832'
  k.text(f,-1.325+i*.353,y+.861,.998,.285,.276,v,'white',c)
 }
}
function planter(k:Kit,x:number,z:number,rot:number,length=2.35){
 const y=k.terrain.at(x,z),f=yawFace(k,x,z,rot),rand=random(Math.round(x*55+z))
 f.box(0,y+.36,0,length,.66,1.03,0x85847d)
 f.box(0,y+.699,0,length+.096,.108,1.129,0xa29c90)
 f.box(0,y+.755,0,length-.14,.057,.94,0x322a23)
 for(let i=0;i<31;i++){
  const h=.27+rand()*.49
  k.put('hedge',...f.at((rand()-.5)*(length-.17),y+.797+h*.28,(rand()-.5)*.777),.43,h,.42,[0x565d31,0x484f27,0x474f32,0x394123,0x677338][i%5],'foliage',rand()*6)
 }
}
function furniture(k:Kit){
 albee(k)
 // Slim plaza lanterns along the edges of the Albee Square planting beds.
 // Keep the centre line from the opening viewpoint to the signs clear.
 for(const [x,z] of [[-33.7,107.84],[-23.68,113.63],[-8.48,114.58],[3.76,101.77],[8.45,72.31]]){
  const y=k.terrain.at(x,z)
  k.palette.lanterns.push([x,z])
  k.pole(x,y-.045,z,.32,.28,iron,'metal')
  k.pole(x,y+.23,z,.136,3.91,iron,'metal')
  k.pole(x,y+4.076,z,.322,.127,iron,'metal')
  k.pole(x,y+4.2,z,.293,.64,0xf4e5c6,'dusk','tube')
  k.pole(x,y+4.826,z,.426,.113,iron,'metal')
  for(const side of [-1,1])k.pole(x+side*.144,y+4.18,z,.023,.677,iron,'metal')
 }
 for(const [x,z,a,w] of plaza.boxes)planter(k,x,z,a,w)
 for(const [x,z] of plaza.bins){
  const y=k.terrain.at(x,z)
  k.pole(x,y,z,.587,1,0x414542,'matte','tube')
  k.pole(x,y+.94,z,.64,.096,0x727574,'metal','tube')
  k.pole(x,y+1.02,z,.481,.03,0x181c19,'matte','tube')
 }
 const edge=k.face([-38.3,116.66],[-10.16,131.42])
 for(let i=1;i<=16;i++){
  const u=edge.l*i/16
  if(i>6&&i<11)continue
  const y=edge.h(u)
  edge.tube(u,y,0,.141,.83,0x5d625f,'metal')
  edge.tube(u,y+.69,0,.148,.067,0xbcbbb5,'metal')
 }
 for(let i=0;i<5;i++){
  const f=k.face([-6.41+2.12*i,128.5],[1.4+2.12*i,128.98])
  const y=f.h(0)
  k.put('ring',...f.at(0,y+.496),.83,1.08,.8,0x80827f,'metal',1.32)
  f.tube(0,y,0,.084,.729,0x777b79,'metal')
 }
}
type Region={c:number[][],u:Ramp[],r:Road[],s:Steps[],f:Fixture[],trees:Tree[]}
export class Streetscape {
 group=new T.Group()
 cells=new Map<string,Region>()
 active=new Map<string,T.Group>()
 constructor(public palette:Finishes,public streets:Streets,data:Record<string,Furnishing>,trees:Tree[]){
  const cell=(x:number,z:number)=>{
   const key=Math.floor(x/148)+'_'+Math.floor(z/148)
   if(!this.cells.has(key))this.cells.set(key,{c:[],u:[],r:[],f:[],s:[],trees:[]})
   return this.cells.get(key)!
  }
  for(const d of Object.values(data)){
   for(const u of d.u??[])cell(u[1],u[2]).u.push(u)
   for(const a of d.c){
    for(let n=0;n<a.length-2;n+=10){
     const row=a.slice(n,n+12)
     cell(row[0],row[1]).c.push(row)
    }
   }
   for(const r of d.r)cell((r[0]+r[2])*.5,(r[1]+r[3])*.5).r.push(r)
   for(const f of d.f)cell(f[1],f[2]).f.push(f)
   for(const s of d.s)cell(s[0],s[1]).s.push(s)
  }
  for(const t of trees)if(t[4])cell(t[0],t[1]).trees.push(t)
  const k=new Kit(palette,streets.heights);furniture(k);this.group.add(k.flush('Albee Square'))
 }
 build(data:Region){
  const k=new Kit(this.palette,this.streets.heights)
  for(const a of data.c)for(let n=0;n+3<a.length;n+=2){
   const x=a[n],z=a[n+1],u=a[n+2],v=a[n+3]
   onGround(k,[x,z],[u,v],.179,.157,0xb2b0a6,.002)
  }
  curbCuts(k,data.u)
  for(const r of data.r)roadway(k,r)
  let count=0
  for(const f of data.f){
   light(k,f,f[0]==='signal'&&count++<(touch?2:4))
  }
  for(const t of data.s)subway(k,t)
  for(const [x,z,dbh,,,seed] of data.trees){
   const y=k.terrain.at(x,z)
   k.put('tube',x,y+.008,z,1.03,.11,1.03,0x3a352a,'road')
   k.put('tube',x,y+.025,z,.77,.101,.77,0x28291e,'road')
  }
  return k.flush('Streets')
 }
 update(x:number,z:number,y:number){
  let changed=false
  const r=touch?184:232
  for(const [key,group] of this.active){
   const [i,j]=key.split('_').map(Number)
   if(Math.hypot(x-(i+.5)*148,z-(j+.5)*148,Math.max(0,y-68))>r+62){
    recycle(group);this.active.delete(key);changed=true
   }
  }
  const i=Math.floor(x/148),j=Math.floor(z/148)
  const q=[]
  for(let u=i-2;u<=i+2;u++)for(let v=j-2;v<=j+2;v++){
   const key=u+'_'+v,cell=this.cells.get(key)
   if(!cell||this.active.has(key))continue
   const d=Math.hypot(x-(u+.5)*148,z-(v+.5)*148,Math.max(0,y-68))
   if(d<r)q.push({key,cell,d})
  }
  for(const {key,cell} of q.sort((a,b)=>a.d-b.d).slice(0,2)){
   const group=this.build(cell)
   this.group.add(group);this.active.set(key,group);changed=true
  }
  return changed
 }
}
