import * as T from 'three'
import {type Block,type HeightField} from './data'
import {Kit,type Finishes,type XZ} from './kit'
import {common} from './light'
import {bedfordTrench} from './bedfordCut'

// Midway between the two NYC street centerlines, with deck elevations
// sampled from the 2017 first returns (NAVD88). See scripts/wallabout.py.
const profile=[
 [905,-561,19.06],[978,-557,18.11],[1065,-551.7,16.96],[1110,-550.1,16.61],
 [1236,-543.65,17.22],[1320,-539.3,17.62],[1404,-535,18.05],[1484,-531.2,18.36],
 [1517,-534,18.37],[1547,-541,18.07],[1564,-546,17.79],[1586,-555,17.22],
 [1613,-570,16.34],[1640,-589,15.53],[1667,-617,14.47],[1690,-647,13.45],
 [1708,-682,12.4],[1722,-723,11.56],[1732,-760,11.41],[1740.25,-790.75,11.56],
 [1747,-820,11.51],[1757,-866,11.0],[1765,-900,10.35],[1777,-944,9.8],
 [1783,-966,9.7],[1792,-998.9,9.82],[1804,-1035,10.12],[1814,-1065,10.37],
 [1835,-1122,10.57],[1846,-1154,10.27],[1865,-1199,9.13],[1908,-1300,5.37]
]
const half=13.22
const stations=profile.map(([x,z,y],i)=>{
 const a=profile[Math.max(0,i-1)],b=profile[Math.min(i+1,profile.length-1)]
 const yaw=Math.atan2(a[1]-b[1],b[0]-a[0])
 const side=(d:number):XZ=>[x+Math.sin(yaw)*d,z+Math.cos(yaw)*d]
 return {x,z,y:y+.12,yaw,side}
})

// Park Avenue has paired piers in the median. East of the viaduct the
// highway sits on fill except at the Flushing, Kent and Wythe crossings.
const piers=[
 ...[927,956,996,1021,1046,1084,1110,1135,1169,1194,1219,1253,1278,1303,1337,1362,1387,
  1422,1445,1468,1502,1528,1552,1577,1600,1622].map(x=>[x,6.9]),
 [1782.8,8.4],[1799.9,8.4]
].map(([x,offset])=>{
 const j=stations.findIndex(s=>s.x>x),a=stations[j-1],b=stations[j],t=(x-a.x)/(b.x-a.x)
 const yaw=Math.atan2(a.z-b.z,b.x-a.x)
 return {x,z:a.z+t*(b.z-a.z),y:a.y+t*(b.y-a.y),yaw,offset}
})
const sidePoint=(p:typeof piers[number],d:number):XZ=>[p.x+Math.sin(p.yaw)*d,p.z+Math.cos(p.yaw)*d]
// Skew each abutment to the street below. Keep the retaining wall and
// its collision envelope in one frame rather than using a deck bounding box.
const walls=[
 [1740.25,-790.75,-.21,.25,12.1,11.68],
 [1792,-998.9,.83,.31,30,9.94],
 [1846,-1154,1.18,.394,13.6,10.39]
].flatMap(([x,z,slope,skew,d,top])=>[-1,1].map(sign=>{
 const dx=1/Math.hypot(1,slope),dz=slope*dx
 const halfLength=half*Math.hypot(1,skew)/(dx+skew*dz)
 const offset=sign*d*(dz-skew*dx)/(dx+skew*dz)
 const at=(u:number,v:number):XZ=>[x+dx*(u+offset)-dz*(v+sign*d),z+dz*(u+offset)+dx*(v+sign*d)]
 return {sign,halfLength,at,top}
}))

// Long sides of NYC structure 19230000020.0, projected into the
// same coordinates as the fitted Bedford Avenue terrain patch.
const bedfordRails:[XZ,XZ][]=[
 [[1952.72,-1353.81],[1924.42,-1387.45]],
 [[1943.29,-1330.81],[1914.17,-1364.95]]
]

export function bqeSolids(height:HeightField,out:Block[]){
 const add=(ring:number[],lo:number,hi:number,ground:number)=>{
  out.push([-76400-out.length,14,lo,hi,1,0,0,[ring],'',ground])
 }
 for(const [a,b] of bedfordRails){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])
  const x=.18*(a[1]-b[1])/length,z=.18*(b[0]-a[0])/length
  add([a[0]+x,a[1]+z,b[0]+x,b[1]+z,b[0]-x,b[1]-z,a[0]-x,a[1]-z],
      Math.min(height.at(...a),height.at(...b))-.2,Math.max(height.at(...a),height.at(...b))+2.1,1)
 }
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i]
  // Thin flight obstacles permit passage underneath. Terrain on the filled
  // approaches already supplies the ground, so never treat the deck as land.
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/12)
  for(let j=0;j<n;j++){
   const edge=(q:number,d:number)=>a.side(d).map((v,k)=>v+(b.side(d)[k]-v)*q/n)
   const y=a.y+(j+.5)*(b.y-a.y)/n
   add([...edge(j,-half),...edge(j+1,-half),...edge(j+1,half),...edge(j,half)],y-1.39,y+1.04,0)
  }
 }
 for(const {at,halfLength:w,top} of walls){
  add([...at(-w,-.63),...at(w,-.63),...at(w,.63),...at(-w,.63)],top-9,top-.64,1)
 }
 for(const p of piers)for(const d of [-p.offset,p.offset]){
  const [x,z]=sidePoint(p,d)
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([u,v])=>{
   const [a,b]=sidePoint(p,d+v*.89)
   return [a+u*.75*Math.cos(p.yaw),b-u*.75*Math.sin(p.yaw)]
  })
  if(p.y-height.at(x,z)>2.35)add(ring,height.at(x,z)-1,p.y-.73,1)
 }
}

export function bqe(materials:Finishes,h:HeightField){
 const k=new Kit(materials,h),points:number[]=[],colors:number[]=[],idx:number[]=[],uv:number[]=[]
 for(const [a,b] of bedfordRails){
  const f=k.face(a,b)
  for(let i=0;i<=18;i++){
   const u=f.l*i/18,y=f.h(u)
   f.box(u,y+.68,0,.12,1.4,.13,0x4b5a58,'metal')
   if(!i)continue
   const v=f.l*(i-1)/18
   for(const off of [.14,.57,1.26,1.38]){
    k.beam(f.at(v,f.h(v)+off),f.at(u,y+off),off===.14?.29:.064,off===.14?0xa59e94:0x687776,'metal','box')
   }
   for(let j=1;j<12;j++){
    const x=v+(u-v)*j/12
    f.box(x,f.h(x)+.79,0,.027,.98,.027,0x47504f,'metal')
   }
  }
 }
 const col=new T.Color()
 let length=0
 // Shared cross-sections prevent wedges of daylight at the curved spans.
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i]
  const span=Math.hypot(a.x-b.x,a.z-b.z)
  function strip(u:number,v:number,d:number,t:number,color:number,lanes=false){
   const n=points.length/3
   col.setHex(color,T.NoColorSpace)
   for(const s of [a,b])for(const [offset,y] of [[u,v],[d,t]]){
    const [x,z]=s.side(offset)
    points.push(x,s.y+y,z)
    colors.push(col.r,col.g,col.b)
    uv.push(lanes?offset:30,s===a?length:length+span)
   }
   idx.push(n,n+1,n+2,n+2,n+1,n+3)
  }
  strip(-half,0,half,0,0x565550,true)
  strip(half,-.48,-half,-.48,0x393734)
  for(const sign of [-1,1]){
   const d=half*sign
   strip(d,-.38,d,.98,0xaaa699)
   strip(d,.98,d-sign*.32,.98,0xccc4ae)
   strip(d-sign*.32,.98,d-sign*.63,0,0x9c998c)
   strip(0,.99,sign*.42,0,0xaaa89d)
   strip(d,-.38,d,-.55,0x655f55)
   for(const offset of [1.9,5.2,8.45,11.7]){
    const u=offset*sign
    strip(u,-.48,u,-1.41,0x455652)
    strip(u-.24,-1.41,u+.24,-1.41,0x2f3938)
   }
  }
  length+=span
 }
 bedfordTrench(h,points,colors,uv,idx,length)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 const mat=new T.ShaderMaterial({
  uniforms:materials.lights,vertexColors:true,side:T.DoubleSide,
  vertexShader:/* glsl */`
   varying vec3 wp,pigment;
   varying vec2 st;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    pigment=color;st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:common+/* glsl */`
   varying vec3 wp,pigment;
   varying vec2 st;
   void main(){
    vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
    float u=abs(st.x),d=st.y,detail=1.-smoothstep(60.,265.,distance(wp,cameraPosition));
    vec3 base=pigment;
    if(u<14.){
     float edge=min(abs(u-1.),abs(u-11.8));
     float dash=min(abs(u-4.6),abs(u-8.2));
     float aa=max(.02,fwidth(u)*.54);
     float paint=1.-smoothstep(.045,.078+aa,min(edge,dash+step(.29,fract(d/12.))*2.));
     base=mix(base,u<1.6?vec3(.91,.67,.18):vec3(.84,.83,.76),paint*.07/(.05+aa));
    }else{
     base*=.88+.12*valueNoise(vec2(d*.4,wp.y*.18));
    }
    base*=1.+detail*(valueNoise(wp.xz*16.+wp.y*16.)-.5)*.14;
    gl_FragColor=vec4(finish(illuminate(base,wp,n,.92,visibility(wp,n)),wp),1.);
   }`
 })
 const deck=new T.Mesh(g,mat)
 deck.name='Brooklyn–Queens Expressway · carriageways and girders'
 deck.layers.enable(1)
 k.group.add(deck)
 for(const {at,halfLength:w,top,sign} of walls){
  const f=k.face(at(-w,0),at(w,0))
  f.trim(top-4.5,0,6.9,1.08,0x878477)
  f.trim(top-1.52,0,.39,1.25,0x686456)
  f.trim(top-1.84,0,.17,1.21,0xada896)
  for(let j=1;j<10;j++){
   const u=f.l*j/10
   f.box(u,top-4.48,-sign*.54,.056,5.17,.05,0x545044)
   if(j%3===2){
    f.box(u,top-2.19,-sign*.69,1.24,.15,.32,0x343a37)
    f.box(u,top-2.27,-sign*.71,1.1,.12,.24,0xffdda1,'dusk')
    materials.lanterns.push(f.xz(u,-sign*2.51))
   }
  }
 }
 for(const [j,s] of stations.entries()){
  if(j%2===1)continue
  const d=j%4===0?half:-half
  const f=k.face(s.side(d),s.side(-d))
  f.box(0,s.y+5.26,0,.14,9.07,.14,0x737976)
  f.box(0,s.y+1.32,0,.26,1.19,.26,0x565855)
  k.beam(f.at(0,s.y+8.78),f.at(2.55,s.y+10.53),.1,0x828786,'matte','box')
  f.box(3.08,s.y+10.53,0,1.22,.14,.44,0x555753)
  f.box(3.08,s.y+10.44,0,.91,.079,.36,0xffe0ba,'dusk')
 }
 for(const p of piers){
  const {x,y,z,yaw}=p
  k.box(x,y-1.62,z,1.36,.74,24.6,0x565f56,yaw)
  for(const d of [-p.offset,p.offset]){
   const [u,v]=sidePoint(p,d),floor=h.at(u,v)
   if(y-floor<=2.35)continue
   k.box(u,(floor+y-2.48)/2,v,1.22,y-floor-.9,1.42,0x938d7f,yaw)
   k.box(u,y-2.1,v,1.4,.53,3.13,0x857e70,yaw)
   k.box(u,floor+.15,v,1.5,1.11,1.78,0x6d685f,yaw)
   k.box(u,y-1.99,v,1.49,.11,3.21,0x554e41,yaw)
  }
  k.box(x,y-2.08,z,.34,.16,2.21,0xffe0a4,yaw,'dusk')
  materials.lanterns.push([x,z])
 }
 return k.flush('BQE · Park Avenue viaduct and Wallabout crossings')
}
