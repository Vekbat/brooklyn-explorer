/** Roebling Rink, Emily Warren Roebling Plaza. See docs/RINK.md for site fit.
 * All public-facing detail is illustrative. 2024 plan + 2026 seasonal opening.
 */
import * as T from 'three'
import {Finishes,Kit,Front,type V,type XZ,random} from './kit'
import {clamp,touch,type Block,type HeightField} from './data'
import {common} from './light'
import {Skin} from './bridges'
import type {StreetLife} from './life'

// The bridge survey frame uses metres toward Brooklyn and southwest.
const scale=Math.hypot(.6917,.7222),dx=.6917/scale,dz=.7222/scale
const ox=-960.25,oz=-1454.4,th=-Math.atan2(dz,dx)
const world=(u:number,d:number):XZ=>[ox+u*dx-d*dz,oz+u*dz+d*dx]
const point=(u:number,y:number,d:number):V=>[ox+u*dx-d*dz,y,oz+u*dz+d*dx]
const face=(k:Kit)=>k.face([ox,oz],world(1,0))
const begin=23.92,end=56.84,left=-19.08,right=7.75,level=3.54
const hallEnd=end+10,west=4.46,east=-20.54,tail=91.84
const pale=0xe4e2d9,ivory=0xf3f2e9,azure=0x1579af,navy=0x134775
const iron=0x33373b,steel=0x909698,pipe=0xc1cacb,vinyl=0x23323c,wood=0xa88a66
const trusses=[[begin+4.54,left-.51],[end-1.46,left-.51],[begin+4.54,right+.51],[end-1.46,right+.51]]
const booth=[68.63,-29.34],stairs=[[west,1],[east,-1]],steps=5,run=.347,landing=61.46
const stairsEnd=landing+steps*run
const top=(u:number)=>level-.146*clamp(Math.ceil((u-landing)/run),0,steps)
const gateA=-16.54,gateB=-14.39,gateC=-6.19,gateD=-4.04

// Navigation queries use the upper pedestrian deck first. Under the bridge,
// the open ice has a separate, horizontal level. Stairs descend to both plaza edges.
export function rinkFloor(x:number,z:number,ref=Infinity):number|undefined{
 if(x< -961||x> -878||z< -1466||z> -1389||ref<level-2.5)return
 const u=(x-ox)*dx+(z-oz)*dz,d=(z-oz)*dx-(x-ox)*dz
 if(u>=begin&&u<=end&&d>=left&&d<=right)return level
 if(u>=end&&u<=hallEnd&&d>=east&&d<=west)return level
 for(const [side,sign] of stairs){
  const away=(d-side)*sign
  if(u>=end+.86&&u<landing+.01&&away>=0&&away<=3.09)return level
  if(u>=landing&&u<=stairsEnd&&Math.abs(away-2.21)<.88)return top(u)
 }
}
export function rinkCollisions(){
 const rows:Block[]=[]
 const rect=(u:number,U:number,d:number,D:number,hi:number,lo=1.72,ground=1)=>{
  const a=[world(u,d),world(U,d),world(U,D),world(u,D)].flat()
  rows.push([-24500-rows.length,14,lo,hi,1,0,0,[a],'',ground])
 }
 // Allow eye height over the boards. Keep a walking observer off the barrier.
 const rail=level+1.54
 rect(begin-.087,begin+.087,left-.083,right+.083,rail)
 for(const d of [left,right])rect(begin,end,d-.078,d+.078,rail)
 for(const [a,b] of [[left,gateA],[gateB,gateC],[gateD,right]])rect(end-.086,end+.086,a,b,rail)
 for(const [u,d] of trusses)rect(u-.33,u+.33,d-.33,d+.33,9.18)
 rect(18.36,begin-.12,4.97,10.87,7.72)
 rect(18.78,begin-.16,-1.61,4.96,4.94)
 rect(booth[0]-1.5,booth[0]+1.5,booth[1]-1.5,booth[1]+1.5,6.36)
 // The broad canopy is open for a virtual crossing. Back-of-house tents close.
 rect(hallEnd-.12,tail,-16.33,-9.39,8.17)
 rect(hallEnd,76.5,-9.39,-6.78,6.25)
 rect(hallEnd-.15,hallEnd+.055,east,west,6.66)
 for(const [side,sign] of stairs){
  const across=(q:number)=>side+sign*q
  const wall=(u:number,v:number,d:number,e:number,h=rail)=>
   rect(u,v,Math.min(across(d),across(e)),Math.max(across(d),across(e)),h)
  wall(end,end+1.52,-.09,.09,6.66)
  wall(landing-.23,hallEnd,-.09,.09,6.66)
  wall(end+.74,end+1,0,3.15)
  wall(end+.85,stairsEnd,3,3.15)
  wall(landing,stairsEnd,1.25,1.41)
  wall(landing,landing+.15,0,1.41)
 }
 rect(end,hallEnd,east,west,8.72,6.71,0)
 // Both paths through the seating area align with the gate positions.
 for(let j=0;j<4;j++){
  const u=end+1.68+j*1.921
  for(const [a,b] of [[-18.93,-17.2],[-13.69,-10.36],[-9.86,-6.86],[-3.34,.12]]){
   rect(u-.22,u+.22,a,b,level+1.46)
  }
 }
 // Tower foot fence stops before the deck and after the river-side walk.
 rect(-10.34,10.34,-22.54,22.54,32.85)
 for(const [u,d] of parkLights)rect(u-.166,u+.166,d-.166,d+.166,12.82)
 for(const [u,d] of bollards)rect(u-.107,u+.107,d-.107,d+.107,4.51)
 return rows
}
function lod(root:T.Group,content:T.Group,distance:number,u=40,d=-5){
 const g=new T.LOD()
 g.name=content.name+' range'
 g.position.set(...point(u,level,d))
 content.position.copy(g.position).negate()
 g.addLevel(content,0)
 g.addLevel(new T.Group(),touch?distance*.79:distance,.085)
 root.add(g)
}

// Draw thin, curving skate tracings in metres. This is an original procedural
// monochrome roughness map. Mips keep the hairlines from shimmering at range.
function scores(){
 const rnd=random(23091),c=document.createElement('canvas')
 c.width=c.height=touch?512:1024
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#161616';ctx.fillRect(0,0,c.width,c.height)
 ctx.scale(c.width/(end-begin),c.height/(right-left))
 ctx.globalCompositeOperation='lighter'
 for(let i=0;i<4200;i++){
  const u=rnd()*(end-begin),d=rnd()*(right-left),a=rnd()*Math.PI*2
  const r=.4+Math.pow(rnd(),2)*11.8,b=a+(.3+rnd()*2.55)/r
  ctx.lineWidth=.009+rnd()*.028
  ctx.strokeStyle='rgba(255,255,255,'+(.074+rnd()*.23)+')'
  for(const offset of [0,.163]){
   ctx.beginPath()
   ctx.arc(u,d,r+offset,a,b)
   ctx.stroke()
  }
 }
 const t=new T.CanvasTexture(c)
 t.flipY=false;t.anisotropy=touch?2:5
 return t
}
function ice(k:Kit){
 const g=new T.BufferGeometry()
 const a=[point(begin,level,left),point(end,level,left),point(end,level,right),point(begin,level,right)]
 g.setAttribute('position',new T.Float32BufferAttribute(a.flat(),3))
 g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
 g.setIndex([0,2,1,0,3,2])
 const material=new T.ShaderMaterial({
  vertexShader:`varying vec3 p;varying vec2 v;
   void main(){
    v=uv;p=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:common+`
   varying vec3 p;
   varying vec2 v;
   uniform sampler2D marks;
   uniform samplerCube envTex;
   uniform vec3 probeCenter;
   uniform float reflectOn;
   void main(){
    vec3 eye=normalize(cameraPosition-p);
    float frost=texture2D(marks,v).r;
    float wav=valueNoise(p.xz*vec2(.802,1.07));
    float grain=valueNoise(p.xz*vec2(12.,20.));
    vec3 n=normalize(vec3((grain-.5)*.022,1.,(wav-.5)*.017));
    vec3 r=reflect(-eye,n);
    float fres=.058+.415*pow(1.-sat(dot(eye,n)),4.5);
    vec3 sheen=skyColor(r);
    if(probe<.5&&reflectOn>.5){
     vec3 projected=normalize(r+(p-probeCenter)*.024);
     sheen=textureCube(envTex,projected,1.1+.9*frost).rgb;
    }
    vec2 nearEdge=min(v,1.-v)*vec2(32.92,26.83);
    float edge=min(nearEdge.x,nearEdge.y);
    float vis=visibility(p,n);
    vec3 tint=mix(vec3(.683,.775,.822),vec3(.941,.968,.989),.176+.32*wav+frost*.69);
    tint*=.965+.053*grain;
    vec3 cold=illuminate(tint,p,n,.98,vis);
    vec3 reflected=mix(cold,sheen,fres*(1.-.694*frost));
    reflected*=.62+.38*smoothstep(.0,.49,edge);
    reflected+=vec3(.075,.08,.083)*smoothstep(.31,.71,frost);
    gl_FragColor=vec4(finish(reflected,p),1.);
   }`,
  uniforms:{...k.palette.lights,marks:{value:null}}
 })
 const mesh=new T.Mesh(g,material)
 mesh.name='Scored ice'
 // Avoid drawing thousands of curved marks before this plaza can be seen.
 mesh.onBeforeRender=()=>{material.uniforms.marks.value??=scores()}
 k.group.add(mesh)
}


// Translucent acrylic panels with original typographic marks on the fascia.
// All sections share a single material. Low curbs and posts are solid 3D parts.
function boards(k:Kit,fine:Kit){
 const f=face(k)
 const positions:number[]=[],uv:number[]=[],index:number[]=[]
 const section=(a:number,b:number,d:number,e:number,count:number)=>{
  const g=k.face(world(a,d),world(b,e))
  const h=fine.face(g.a,g.b)
  const n=positions.length/3
  for(const [u,y] of [[0,0],[g.l,0],[g.l,1],[0,1]]){
   positions.push(...g.at(u,level+.147+y*.943,0))
   uv.push(u/g.l*count*.5,y)
  }
  index.push(n,n+1,n+2,n,n+2,n+3)
  g.trim(level+.115,0,.253,.111,pale)
  g.trim(level+1.119,0,.084,.14,0x5592aa,'metal')
  h.trim(level+1.167,0,.015,.114,pipe,'metal')
  h.trim(level+.278,0,.043,.093,0xc5c9cc,'metal')
  for(let i=0;i<=count;i++){
   const u=g.l*i/count
   g.box(u,level+.564,0,.073,1.168,.113,pipe,'metal')
   h.box(u,level+.186,0,.123,.316,.154,steel,'metal')
  }
 }
 section(begin,end,left,left,14)
 section(end,begin,right,right,14)
 section(begin,begin,right,left,12)
 for(const [d,D,n] of [[left,gateA,1],[gateB,gateC,4],[gateD,right,5]])section(end,end,d,D,n)
 const boardGeo=new T.BufferGeometry()
 boardGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 boardGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 boardGeo.setIndex(index);boardGeo.computeVertexNormals()
 const c=document.createElement('canvas');c.width=512;c.height=128
 const ctx=c.getContext('2d')!
 ctx.font='italic 900 29px Arial'
 ctx.fillStyle='#156797';ctx.textAlign='center'
 ctx.fillText('ROEBLING RINK',129,73,191)
 ctx.fillStyle='#226891'
 for(let j=0;j<3;j++){
  const x=382+j*10
  ctx.fillRect(x,51-j*4,6,22+j*4)
 }
 const map=new T.CanvasTexture(c)
 map.wrapS=T.RepeatWrapping;map.anisotropy=4
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{...k.palette.lights,words:{value:map}},
  vertexShader:`varying vec3 n;varying vec3 p;varying vec2 v;
   void main(){n=normal;v=uv;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:common+`
   varying vec3 n,p;varying vec2 v;
   uniform sampler2D words;
   void main(){
    vec3 eye=normalize(cameraPosition-p);
    float f=pow(1.-abs(dot(n,eye)),3.);
    vec4 sign=texture2D(words,vec2(gl_FrontFacing?v.x:-v.x,v.y));
    vec3 sky=skyColor(reflect(-eye,n));
    vec3 color=mix(vec3(.778,.87,.898),sky,.22+.37*f);
    color=mix(color,sign.rgb,sign.a);
    gl_FragColor=vec4(finish(color,p),mix(.255+.332*f+.27*(1.-smoothstep(.17,.319,v.y)),.87,sign.a));
   }`
 })
 material.forceSinglePass=true
 const glass=new T.Mesh(boardGeo,material)
 glass.name='Clear rink boards';glass.renderOrder=2;k.group.add(glass)
 f.box((begin+end)/2,level-.656,(left+right)/2,end-begin+.216,1.28,right-left+.22,0x232c32)
 for(const d of [left-.171,right+.171]){
  f.box((begin+end)/2,level-.039,d,end-begin+.21,.078,.41,vinyl)
  f.box((begin+end)/2,level-.147,d,end-begin+.27,.147,.376,navy)
 }
}

function lighting(k:Kit,fine:Kit){
 const f=face(k),small=face(fine)
 for(const [u,d] of trusses){
  const h=f.h(u,d)
  f.box(u,h+.4,d,.7,1.05,.7,vinyl)
  for(const x of [-.159,.159])for(const z of [-.159,.159])
   f.box(u+x,(9.027+h)*.5,d+z,.046,9.027-h,.046,iron,'metal')
  for(let j=0;j<14;j++)for(const z of [-.159,.159]){
   const y=h+.676+j*.383
   const s=j%2===0?1:-1
   fine.beam(small.at(u+s*.159,y,d+z),small.at(u-s*.159,y+.383,d+z),.024,steel,'metal','box')
   fine.beam(small.at(u+z,y,d+s*.159),small.at(u+z,y+.383,d-s*.159),.024,iron,'metal','box')
  }
  f.box(u,8.905,d,.492,.124,.47,steel,'metal')
  for(const [sign,y] of [[1,8.35],[-1,8.67]]){
   const v=d+(d<0?.396:-.396)
   f.box(u+sign*.18,y,v,.29,.273,.248,iron)
   f.box(u+sign*.18,y,v+(d<0?.13:-.13),.236,.177,.03,0xffe7b1,'lit')
  }
 }
 const cable=(a:number,b:number,d:number,e:number,drop:number,offset:number)=>{
  const t=Math.round(Math.hypot(b-a,e-d)/1.25)
  const pt=(j:number,l=0)=>{
   const r=j/t
   return small.at(a+(b-a)*r,8.38-offset-drop*4*r*(1-r)-l,d+(e-d)*r)
  }
  for(let j=0;j<t;j++){
   fine.beam(pt(j),pt(j+1),.026,0x373932,'matte','box')
   if(j===0)continue
   fine.beam(pt(j),pt(j,.131),.038,iron,'matte','box')
   fine.put('hedge',...pt(j,.163),.106,.124,.106,0xffda97,'lit',.37*j)
  }
 }
 for(let i=0;i<4;i++){
  const [u,d]=trusses[i],[v,e]=trusses[[1,3,0,2][i]]
  cable(u,v,d,e,1.106,0)
 }
 for(const j of [0,2]){
  const [u,d]=trusses[j],[v,e]=trusses[3-j]
  cable(u,v,d,e,1.35,.32+j*.116)
 }
}

function shed(f:Front,u:number,d:number,length:number,width:number,eave:number,rise:number,along=false){
 const k=f.kit
 // Ridge direction follows the long dimension. Sloping fabric and narrow
 // welt rails share the frame, with a separate rain flap at each edge.
 const r=along?f:k.face(f.xz(u,d),f.xz(u,d+1))
 const l=along?length:width,w=along?width:length
 const x=along?u:0,z=along?d:0
 const fold=r.at(x,eave+rise*.5,z)
 const pitch=Math.atan2(rise,w*.5)
 for(const side of [-1,1]){
  const p=r.at(x,fold[1],z+side*(w*.25+.036))
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),r.yaw)
   .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),side*pitch))
  k.put('box',...p,l+.23,.104,Math.hypot(w*.5,rise)+.24,ivory,'matte',q)
  r.box(x,eave-.097,z+side*(w*.5+.033),l+.17,.237,.083,pale)
  const bays=Math.ceil(l/4.89)
  for(let i=0;i<=bays;i++){
   const a=x-l*.5+l*i/bays
   k.beam(r.at(a,eave+.053,z+w*.5*side),r.at(a,eave+rise+.053,z),.052,pipe,'matte','box')
   r.box(a,(level+eave)/2,z+side*w*.5,.104,eave-level,.112,pipe,'metal')
  }
 }
 r.box(x,eave+rise+.046,z,l+.22,.08,.115,pale)
 const verts:number[]=[]
 for(const s of [-1,1]){
  const a=x+s*l*.5
  verts.push(...r.at(a,eave-.04,z-w*.5),...r.at(a,eave+rise,z),...r.at(a,eave-.04,z+w*.5))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.computeVertexNormals()
 const wing=new T.Mesh(g,new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:k.palette.lights,
  vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:common+`varying vec3 p;void main(){
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    vec3 c=illuminate(vec3(.884,.88,.837),p,n,.91,visibility(p,n));
    gl_FragColor=vec4(finish(c,p),1.);
   }`
 }))
 wing.layers.enable(1);k.group.add(wing)
}


function facilities(k:Kit,fine:Kit){
 const f=face(k),s=face(fine)
 const x=(end+hallEnd)*.5,d=(west+east)*.5
 f.box(x,level-.603,d,hallEnd-end+.031,1.207,west-east+.06,vinyl)
 shed(f,x,d,10,west-east,6.76,1.866)
 // Raised, open-sided skate changing canopy. The two aisles match the gates.
 for(const z of [east,west]){
  const low=f.h(hallEnd,z)
  const size=hallEnd-landing
  const center=hallEnd-size*.5
  f.box(center,level+.48,z,size,1.053,.08,pale)
  f.box(end+.732,level+.48,z,1.468,1.053,.08,pale)
  f.box(center,6.284,z,size,.906,.095,ivory)
  for(let j=0;j<=Math.ceil(size/1.251);j++){
   const u=hallEnd-size*j/Math.ceil(size/1.251)
   f.box(u,(level+6.76)/2,z,.077,6.76-level,.094,pipe,'metal')
  }
  f.box(hallEnd,low+.75,z,.174,1.575,.171,steel)
 }
 for(const z of [east+2.81,west-3.186]){
  f.box(hallEnd,5.069,z, .173,3.19,6.419,pale)
  for(let j=0;j<11;j++){
   s.box(hallEnd-.207,4.639,z+(j-5)*.492,.19,1.992,.471,0x889ca5,'metal')
   for(const y of [4.17,5.114])s.box(hallEnd-.319,y,z+(j-5)*.492,.037,.031,.284,iron)
  }
 }
 f.box(hallEnd,5.12,-8.09,.143,3.16,13.13,pale)
 for(let j=0;j<4;j++){
  const u=end+1.68+j*1.921
  for(const [a,b] of [[-18.93,-17.2],[-13.69,-10.36],[-9.86,-6.86],[-3.34,.12]]){
   for(const q of [-.124,0,.124])f.box(u+q,level+.452,(a+b)/2,.112,.052,b-a,wood)
   for(const z of [a+.281,b-.281])for(const q of [-.104,.104])s.box(u+q,level+.215,z,.048,.437,.044,iron,'metal')
  }
 }
 for(const z of [1,-11,-17.43]){
  f.box(x,6.491,z,9.789,.087,.076,0xfad296,'lit')
  f.box(x,6.544,z,9.927,.074,.153,steel)
 }
 // Both stair landings align with the seating aisle and are open to the plaza.
 for(const [side,sign] of stairs){
  const stair=side+sign*2.21,edge=stair+sign*.838
  f.box((end+.81+landing)/2,level-.682,side+sign*1.5385,landing-end-.81,1.363,3.077,vinyl)
  for(let j=0;j<steps;j++){
   const u=landing+run*(j+.5),h=top(u)
   f.box(u,h-.417,stair,run,.828,1.743,0x747577)
   s.box(u,h-.014,stair,run+.021,.025,1.744,0xc9c4b4)
  }
  for(const q of [-.83,.83]){
   for(const [u,h] of [[landing,level],[stairsEnd,level-.732]])f.tube(u,h-.068,stair+q,.069,1.172,steel,'metal','rod')
   for(const h of [.57,1.053])fine.beam(s.at(landing,level+h,stair+q),s.at(stairsEnd,level-.73+h,stair+q),.05,steel)
  }
  for(const [a,b,v,e] of [[end+.84,landing,edge,edge],[end+.84,end+.84,side,edge],[landing,landing,side,stair-sign*.82]]){
   const w=fine.face(f.xz(a,v),f.xz(b,e))
   for(const h of [.59,1.041])w.trim(level+h,0,.057,.063,steel,'metal')
   for(let j=0;j<=3;j++)w.box(w.l*j/3,level+.521,0,.054,1.041,.062,steel,'metal')
  }
 }
 // A canvas-covered access and rental hall follows the two planted islands.
 const c=(hallEnd+tail)/2
 f.box(c,4.319,-12.86,tail-hallEnd,3.802,6.94,pale)
 for(const sign of [-1,1]){
  const z=-12.86+sign*3.5
  f.box(c,3.241,z,tail-hallEnd,.61,.093,navy)
  for(let i=0;i<10;i++){
   const a=hallEnd+(i+.5)*2.5
   f.box(a,4.92,z,2.165,1.603,.086,0x58666b,'glass')
   for(const q of [-.738,0,.738])s.box(a+q,4.92,z+sign*.052,.044,1.622,.036,ivory)
   s.box(a,5.018,z+sign*.052,2.15,.049,.038,ivory)
  }
 }
 shed(f,c,-12.86,25,6.94,6.238,1.294,true)
 f.box(71.62,4.383,-8.1,9.4,3.36,2.55,0xbabcbb)
 f.box(71.62,6.12,-8.1,9.48,.17,2.699,steel)
 const front=k.face(world(tail,-9.39),world(tail,-16.33))
 front.trim(5.818,.114,.977,.156,navy)
 front.kit.text(front,3.47,5.814,.209,5.93,.663,'ROEBLING RINK','#f6f6ed',null,'italic 900 127px Arial',4)
 for(const n of [1.8,5.13]){
  front.box(n,4.068,.096,2.11,2.53,.109,0x293b46)
  front.box(n,4.03,.164,1.951,2.416,.043,0x334c5a,'glass')
  for(const sign of [-1,1])front.box(n+sign*.94,4.05,.227,.076,2.495,.076,pipe,'metal')
  front.box(n,3.12,.493,2.16,.38,.898,iron)
  front.box(n,2.858,1.07,2.161,.338,.369,steel)
 }
 // Small ticket enclosure to the lawn side and the white rink service shelter
 // next to the tower are offset from pedestrian circulation.
 const [u,z]=booth,y=f.h(u,z)
 f.box(u,y+1.565,z,3.02,3.12,3.02,pale)
 f.box(u,y+3.092,z,3.24,.428,3.25,navy)
 for(const sign of [-1,1]){
  f.box(u+1.537*sign,y+1.815,z,.151,1.48,2.512,0x2e464e,'glass')
  f.box(u+1.689*sign,y+1.089,z,.41,.091,2.576,azure)
  f.box(u,y+1.81,z+1.528*sign,2.548,1.47,.157,0x425563,'glass')
 }
 const label=k.face(f.xz(u+1.566,z+1.47),f.xz(u+1.566,z-1.47))
 k.text(label,1.47,y+3.1,.089,2.534,.33,'TICKETS','#ffffff',null,'800 122px Arial',12)
 f.box(21.11,4.596,7.922,5.413,4.207,5.821,0xe1e0da)
 f.box(23.833,5.118,7.878,.161,3.127,4.928,0xceccc9)
 for(let i=0;i<14;i++)s.box(23.93,level+.127+i*.215,7.884,.025,.018,4.89,0xafada8)
 shed(f,21.11,7.923,5.51,5.899,6.707,1.017,true)
 f.box(21.211,3.012,1.675,5.124,1.067,6.677,vinyl)
 for(let j=0;j<4;j++)f.box(21.21,3.86,-1.6+j*.072,4.92,.073,.052,steel)
}



// Sidewalk polygons stop at the posts on the Brooklyn side of the tower.
// The prior-season photographs show paving continuing up to its foot fence.
// Stay close to the underlying grade, which falls toward the promenade.
function apron(skin:Skin){
 const pt=(i:number,j:number):V=>{
  const u=8.95+i*.901,d=-30.43+j*41.43/47
  return [u,skin.f.h(u,d)+.032,d]
 }
 for(let i=-21;i<10;i++){
  const rows=i<0?10:47
  for(let j=0;j<rows;j++){
   skin.quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),0xb9b3a9,4)
  }
 }
}

// Continue the bridge's own cut-stone courses down the three battered
// buttresses visible from the ice. The first cornice meets the deck seat.
function abutment(k:Kit,fine:Kit){
 const f=face(k),s=face(fine),rnd=random(2376),skin=new Skin(f)
 apron(skin)
 for(const [d,w] of [[-16.52,6.74],[0,4.85],[16.52,6.74]]){
  const section=(u:number,y:number,width:number):V[]=>[
   [u-1.34,y,d-width/2],[u,y,d-width/2],[u,y,d+width/2],[u-1.34,y,d+width/2]
  ]
  skin.block(9.43,d,2.25,3.15,1.51,w+.2,0x938b80)
  skin.solid(section(10.096,3.15,w),section(8.628,32.87,w-.47),0xafa695)
  skin.block(7.98,d,32.87,33.45,1.62,w-.383,0xafa697,1.745,w-.205)
 }
 skin.finish('Brooklyn tower · buttresses and plaza')
 // Fence at the tower foot. End returns follow its public promenade.
 for(const [a,b,c,d] of [[10.34,-22.48,10.34,22.48],[-10.34,-22.48,10.34,-22.48],[-10.34,22.48,10.34,22.48]]){
  const h=fine.face(f.xz(a,b),f.xz(c,d)),n=Math.ceil(h.l/2.247)
  for(let j=0;j<n;j++){
   const u=h.l*j/n,v=h.l*(j+1)/n
   const g=Math.max(h.h(u),h.h(v))
   h.box(u,g+.92,0,.087,2.018,.093,iron)
   for(const y of [.246,1.781])h.box((u+v)*.5,g+y,0,v-u,.056,.056,iron)
   for(let i=1;i<14;i++)h.box(u+(v-u)*i/14,g+1.049,0,.028,1.693,.028,iron)
  }
 }
 // The planted verge bounds the southwest side of the ice.
 for(let i=0;i<134;i++){
  const u=26+rnd()*26
  const edge=8.58+.0114*(u-38.25)**2
  const d=edge+.81+rnd()*3.68
  const h=f.h(u,d),size=.462+rnd()*.912
  const color=[0x8e7243,0x75713a,0x4a552c,0x8a583f,0x525937][i%5]
  fine.put('hedge',...s.at(u,h+size*.32,d),1.79*size,1.44*size,1.74*size,color,'foliage',rnd()*3)
  if(i%2===0){
   fine.put('taper',...s.at(u,h+size*.68,d),.066,size*1.59,.061,0x674936,'bark')
   fine.put('hedge',...s.at(u,h+size*1.27,d),.913*size,.78*size,.91*size,color,'foliage',rnd()*3)
  }
 }
}


// Repeated transverse members in bridges.ts set this soffit's rhythm.
// Keep the under-deck bracing local to the sightline from the plaza.
function soffit(k:Kit){
 const f=face(k)
 const knots=[8.52,17,26,...Array.from({length:6},(_,j)=>26+(j+1)*(930*.3048-26)/17)]
 const height=(u:number)=>37.35-u*9.75/270
 const brace=(a:number,b:number,d:number,e:number,h:number,r:number,c:number)=>{
  k.beam(f.at(a,height(a)-h,d),f.at(b,height(b)-h,e),r,c,'matte','box')
 }
 const oxide=0x745d4f,flange=0x947869
 for(let j=1;j<knots.length;j++){
  const a=knots[j-1],b=knots[j],m=(a+b)*.5
  for(const z of [0,2.05,4.1,6.15,8.2,10.25,12.3]){
   for(const q of z===0?[1]:[-1,1]){
    const d=z*q
    brace(a,b,d,d,1.15,.228,oxide)
    brace(a,b,d,d,1.273,.096,flange)
   }
  }
  for(let i=1;i<=5;i++){
   const u=a+(b-a)*i/6
   f.box(u,height(u)-1.094,0,.1,.145,25.19,0x726055)
  }
  for(const q of [-1,1]){
   for(const z of [0,1.35]){
    const d=q*(2.1+z)
    brace(a,b,d,d,1.52,.16,0x846b5b)
    f.box(m,height(m)-1.267,d,.087,.55,.083,flange)
   }
   for(const [u,v] of [[a,m],[m,b]]){
    brace(u,v,q*3.46,q*12.16,1.371,.145,oxide)
    brace(u,v,q*12.16,q*3.46,1.393,.153,oxide)
    f.box(u,height(u)-1.469,q*7.87,.156,.14,9.36,flange)
   }
  }
 }
}

const parkLights=[[47.76,-24.54],[24.43,12.23]]
const bollards=Array.from({length:21},(_,j)=>[17.35,-29.27+1.377*j])
function plazaDetails(k:Kit){
 const f=face(k),brite=0xffebc3
 for(const [u,d] of parkLights){
  const h=f.h(u,d),paint=0x7e8065
  f.tube(u,h-.123,d,.245,9.761,paint,'matte','rod')
  f.tube(u,h-.035,d,.427,.495,0x666650,'matte','rod')
  for(let j=0;j<3;j++){
   const y=h+9.234-j*.427
   f.box(u,y,d,1.53,.087,.091,0x797975,'metal')
   for(const side of [-1,1]){
    f.box(u+.676*side,y+.069,d,.57,.183,.53,steel,'metal')
    f.box(u+.689*side,y-.031,d,.49,.03,.376,brite,'lit')
   }
  }
 }
 for(const [u,d] of bollards){
  const g=f.h(u,d)
  f.tube(u,g-.049,d,.198,.935,iron,'matte','rod')
  f.tube(u,g+.829,d,.215,.05,0x696763,'matte','rod')
 }
 // Low learner supports parked clear of the aisles. Silhouette and moulded
 // colors follow the park's earlier-season public gallery.
 for(const [u,d,c] of [[33.5,7.18,0x3095c9],[34.33,7.19,0xe9ad34],[35.1,7.19,0x3095c9],[55.91,-17.83,0xe4ad34]]){
  const body=(x:number,y:number,z:number,w:number,h:number,l:number,color=c)=>{
   k.put('ball',...f.at(u+x,level+y,d+z),w,h,l,color,'matte',th)
  }
  body(0,.189,0,.381,.377,.645)
  body(0,.171,-.305,.274,.226,.31)
  body(0,.145,-.465,.183,.103,.143)
  for(const q of [-1,1]){
   body(.098*q,.188,-.384,.031,.032,.031,iron)
   body(.178*q,.088,.225,.119,.094,.383)
  }
  k.put('taper',...f.at(u,level+.477,d+.212),.155,.695,.164,c,'matte',th)
  f.box(u,level+.838,d+.212,.37,.054,.055,c)
 }
}

const peopleName='Roebling Rink · on the ice'
export function rink(materials:Finishes,terrain:HeightField){
 const root=new T.Group()
 root.name='Roebling Rink'
 const k=new Kit(materials,terrain),fine=new Kit(materials,terrain)
 ice(k);boards(k,fine);lighting(k,fine);facilities(k,fine);abutment(k,fine)
 soffit(fine);plazaDetails(fine)
 lod(root,k.flush('Roebling Rink · plaza'),396)
 lod(root,fine.flush('Roebling Rink · fittings'),147)
 const people=new T.Group()
 people.name=peopleName
 lod(root,people,touch?119:98)
 return root
}


// Reflect existing triangles through the horizontal ice. The ray's actual
// intersection with the sheet supplies its depth and the footprint clip.
// Desktop only, at skate level. No additional render target or scene pass.
function mirroredSkaters(root:T.Group,people:Map<number,T.InstancedMesh>){
 if(!people.size)return
 const reflected=new T.Group()
 reflected.name='Roebling Rink · soft reflections'
 const program={
  vertexShader:`
   varying vec2 st;
   varying vec3 hit;
   varying float ht;
   uniform float iceY;
   void main(){
    st=uv;ht=position.y;
    vec3 mir=(instanceMatrix*vec4(position,1.)).xyz;
    mir.y=iceY*2.-mir.y;
    if(cameraPosition.y<iceY+.015){
     gl_Position=vec4(2.,2.,2.,1.);
     return;
    }
    float t=(cameraPosition.y-iceY-.006)/(cameraPosition.y-mir.y);
    hit=mix(cameraPosition,mir,t);
    vec4 plane=projectionMatrix*viewMatrix*vec4(hit,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(mir,1.);
    gl_Position.z=plane.z*gl_Position.w/plane.w;
   }`,
  fragmentShader:`
   varying vec2 st;
   varying vec3 hit;
   varying float ht;
   uniform sampler2D decal;
   uniform vec4 bounds;
   uniform vec4 axis;
   void main(){
    vec2 p=hit.xz-axis.xy;
    vec2 uv=vec2(dot(p,axis.zw),dot(p,vec2(-axis.w,axis.z)));
    if(any(lessThan(uv,bounds.xy))||any(greaterThan(uv,bounds.zw)))discard;
    float drift=fract(sin(dot(floor(hit.xz*vec2(21.,57.)),vec2(23.21,2.919)))*412.12);
    vec3 src=texture2D(decal,st,1.4).rgb;
    float dist=length(cameraPosition-hit);
    float graze=1.-clamp(abs(cameraPosition.y-hit.y)/max(.01,dist),0.,1.);
    float fade=(1.-smoothstep(21.,45.,dist))*(1.-smoothstep(.54,1.28,ht));
    float alpha=fade*graze*(.133+.098*drift);
    gl_FragColor=vec4(src*.65+vec3(.14,.19,.215),alpha);
   }`
 }
 for(const mesh of people.values()){
  const uniforms=(mesh.material as T.ShaderMaterial).uniforms
  const m=new T.ShaderMaterial({...program,transparent:true,side:T.BackSide,depthWrite:false,
   uniforms:{decal:uniforms.decal,iceY:{value:level},bounds:{value:new T.Vector4(begin,left,end,right)},
    axis:{value:new T.Vector4(ox,oz,dx,dz)}}})
  const copy=new T.InstancedMesh(mesh.geometry,m,mesh.count)
  copy.instanceMatrix=mesh.instanceMatrix
  copy.boundingSphere=mesh.boundingSphere!.clone()
  const sphere=copy.boundingSphere!
  sphere.center.y=2*level-sphere.center.y
  reflected.add(copy)
 }
 lod(root,reflected,54)
}

// Share the existing normalized CC0 figures and their textures. This is an
// illustrative gathering, independent of current attendance or opening times.
export function fillRink(root:T.Group,life:StreetLife){
 const group=root.getObjectByName(peopleName)
 if(!group||group.children.length)return
 const k=new Kit(new Finishes(life.lights),life.streets.heights)
 // Along, across, facing relative to +d, source figure, stature, gentle lean.
 const poses=[
  [30.81,-3.04,94,1,1.69,3],[32.06,-3.3,-71,0,1.81,0],
  [39.14,-15.19,104,6,1.68,4],[43.82,-8.48,-56,9,1.82,5],
  [42.39,-1.09,-27,1,1.63,2],[42.02,-.06,156,5,1.84,0],
  [27.88,-10.32,21,9,1.78,3],[47.99,2.89,-87,6,1.58,4],
  [51.12,-12.8,160,0,1.77,2],[37.47,6.93,-133,0,1.79,0],
  [52.98,-17.6,20,5,1.8,0]
 ].slice(0,touch?6:11)
 const shoes:Record<number,number[]>={
  0:[.086,.018,.169,.074],1:[.054,.014,.15,.06],5:[.096,.01,.174,.084],
  6:[.089,.026,.172,.077],9:[.079,.017,.164,.078]
 }
 const people=new Map<number,T.InstancedMesh>()
 const shade=new T.InstancedMesh(life.contact.geometry,life.contact.material,poses.length)
 shade.count=0;shade.renderOrder=1
 const up=new T.Vector3(0,1,0),side=new T.Vector3(1,0,0)
 const m=new T.Matrix4()
 const skaters:{mesh:T.InstancedMesh,index:number,home:T.Matrix4}[]=[]
 for(const [u,d,degrees,id,h,lean] of poses){
  const src=life.meshes[id]
  if(!src)continue
  if(!people.has(id)){
   const mesh=new T.InstancedMesh(src.geometry,src.material,poses.filter(row=>row[3]===id).length)
   mesh.name='On ice · '+src.name
   mesh.count=0;mesh.layers.enable(1)
   group.add(mesh);people.set(id,mesh)
  }
  const mesh=people.get(id)!
  const theta=th+degrees*Math.PI/180
  const q=new T.Quaternion().setFromAxisAngle(up,theta)
  const [x,z]=world(u,d)
  const home=new T.Matrix4().makeRotationY(theta).setPosition(x,0,z).invert()
  skaters.push({mesh,index:mesh.count,home})
  shade.setMatrixAt(shade.count++,m.compose(new T.Vector3(x,level+.009,z),q,new T.Vector3(1.019,1,.864)))
  q.multiply(new T.Quaternion().setFromAxisAngle(side,lean*Math.PI/180))
  mesh.setMatrixAt(mesh.count++,m.compose(new T.Vector3(x,level+.051,z),q,new T.Vector3(h,h,h)))
  const [half,center,l,w]=shoes[id]
  for(const sign of [-1,1]){
   const px=x+h*(Math.cos(theta)*sign*half+Math.sin(theta)*center)
   const pz=z+h*(Math.cos(theta)*center-Math.sin(theta)*sign*half)
   k.put('box',px,level+.033,pz,.017,.066,h*l*1.065,steel,'metal',theta)
   k.put('box',px,level+.078,pz,h*w*.936,.056,h*l,id%2?0x145b9d:0xc86931,'matte',theta)
  }
 }
 if(!shade.count)return
 const skates=k.flush('Roebling Rink · skates')
 const blades=skates.children as T.InstancedMesh[]
 const center=new T.Vector3(...point((begin+end)/2,level,(left+right)/2))
 for(const mesh of [...people.values(),shade,...blades]){
  mesh.boundingSphere=new T.Sphere(center.clone(),17)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 }
 mirroredSkaters(root,people)
 group.add(shade,skates)
 // Store each body, both skates and the contact shadow in the skater's local
 // frame once. Reflections share instanceMatrix with the upright figures.
 const dancers=skaters.map(({mesh,index,home},i)=>{
  const local=(item:T.InstancedMesh,j:number)=>{
   const offset=new T.Matrix4()
   item.getMatrixAt(j,offset);offset.premultiply(home)
   return {item,j,offset}
  }
  return [local(mesh,index),local(shade,i),...blades.flatMap(b=>[local(b,i*2),local(b,i*2+1)])]
 })
 let seconds=0
 const frame=new T.Matrix4()
 const arrange=()=>{
  for(let i=0;i<dancers.length;i++){
   const phase=seconds*.207+i*2*Math.PI/dancers.length
   const a=phase+.045*Math.sin(phase*3+i)
   const lane=(i%3)*1.27
   const ru=13.32-lane,rd=10.31-lane
   const u=(begin+end)/2+ru*Math.cos(a),d=(left+right)/2+rd*Math.sin(a)
   const [x,z]=world(u,d)
   const yaw=th+Math.atan2(-ru*Math.sin(a),rd*Math.cos(a))
   frame.makeRotationY(yaw).setPosition(x,0,z)
   for(const {item,j,offset} of dancers[i]){
    item.setMatrixAt(j,m.multiplyMatrices(frame,offset))
    item.instanceMatrix.needsUpdate=true
   }
  }
 }
 arrange()
 return (camera:T.Vector3,dt:number)=>{
  if(camera.distanceToSquared(center)>90*90||dt<=0)return false
  seconds+=Math.min(dt,.07)
  arrange()
  return true
 }
}
