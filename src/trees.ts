import {bridgeFloor} from './bridges'
import * as T from 'three'
import {HeightField,clamp,touch} from './data'
import {common,un,Uniforms} from './light'
import {random} from './kit'
import {winterGrove,summerGrove,pine,column,holly,span,variants} from './foliage'

export type Tree=[x:number,z:number,diameter:number,evergreen:number,pit:number,seed:number]
type Plant={x:number,z:number,y:number,m:T.Matrix4,index:number,tint:T.Color,d:number,pit:boolean}
const closeLimit=touch?15:37
const cutoff=touch?44:67
const tileSize=96
const tile=(x:number)=>Math.floor(x/tileSize)

// Match the projection cameras in foliage.ts. The top plane sits inside the
// crown. At grazing incidence the side planes carry all of the coverage.
function projections(){
 const geo=new T.BufferGeometry()
 const p:number[]=[],uv:number[]=[],idx:number[]=[],side:number[]=[]
 for(let view=0;view<3;view++){
  const k=p.length/3
  for(const v of [0,1])for(const u of [0,1]){
   const x=(u-.5)*span,y=(v-.056)*span,z=(v-.5)*span
   if(view===0)p.push(x,y,0)
   if(view===1)p.push(0,y,x)
   if(view===2)p.push(x,.668,z)
   side.push(view);uv.push(u,v)
  }
  idx.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('aspectIndex',new T.Float32BufferAttribute(side,1))
 geo.setIndex(idx)
 return geo
}

const transition=/*glsl*/`
 uniform float canopyRange,canopyNear;
 float focus(vec3 d){
  return 1.-smoothstep(canopyNear*.62,canopyNear*.96,length(d));
 }
`
const farVert=transition+/*glsl*/`
 attribute float aspectIndex;
 varying vec2 st;
 varying vec3 wp,channel,rel;
 varying vec3 weight;
 void main(){
  vec3 root=instanceMatrix[3].xyz;
  vec3 d=cameraPosition-root-instanceMatrix[1].xyz*.398;
  vec3 eye=normalize(d);
  float side=aspectIndex;
  vec3 axis=side<.5?instanceMatrix[2].xyz:(side<1.5?instanceMatrix[0].xyz:instanceMatrix[1].xyz);
  float facing=abs(dot(eye,normalize(axis)));
  float fall=1.-smoothstep(canopyRange*.73,canopyRange,length(d.xz));
  float alpha=fall*(1.-focus(d))*facing*smoothstep(.15,.585,facing);
  // Small, distant crowns should not flicker out of existence. Individual
  // branch coverage is prefiltered by the mip chain and kept translucent.
  float haze=smoothstep(52.,465.,length(d));
  weight=vec3(alpha*(1.096+haze*.72),instanceColor.b,instanceColor.g);
  float offset=instanceColor.r;
  st=(uv+vec2(mod(offset,4.),1.-floor(offset/4.)))/vec2(4.,2.);
  channel=side<.5?vec3(1.,0.,0.):(side<1.5?vec3(0.,1.,0.):vec3(0.,0.,1.));
  wp=(instanceMatrix*vec4(position,1.)).xyz;
  rel=wp-root-instanceMatrix[1].xyz*.57;
  gl_Position=alpha<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
// Derive a consistent shade from the per-tree tint shared by both LODs.
// A cooler interior and warm sunlit margins give each crown some relief.
const leafLight=/*glsl*/`
 vec3 green(float tint,vec3 rel,float lightAmount){
  float warm=smoothstep(.87,1.14,tint);
  vec3 base=mix(vec3(.174,.293,.149),vec3(.337,.413,.157),warm);
  float face=dot(sun,normalize(rel+vec3(.013,.26,.017)));
  float key=(.59+.38*face)*daylight*lightAmount;
  vec3 light=mix(vec3(.65,.77,.79),vec3(.19,.24,.36),sqrt(uNight));
  vec3 direct=mix(vec3(.82,.65,.28),vec3(1.1,.49,.15),uDusk);
  return base*(light+direct*key);
 }
`
// Branch sprites have baked daytime shading. Match the cooler light on
// the solid trunks as a tree crosses the near/far transition.
const branchLight=/*glsl*/`
 vec3 branchTint(){
  vec3 dusk=mix(vec3(1.),vec3(.77,.81,.88),uDusk);
  return mix(dusk,vec3(.22,.27,.37),sqrt(uNight));
 }
`
const farFrag=common+leafLight+branchLight+/*glsl*/`
 varying vec2 st;
 varying vec3 wp,channel,weight,rel;
 uniform sampler2D crown,leaves;
 void main(){
  float a=dot(texture2D(crown,st,-.33).rgb,channel)*weight.x;
  float cover=0.;
  if(uSummer>.5)cover=dot(texture2D(leaves,st,-.37).rgb,channel)*(1.-step(.5,weight.z));
  a=max(a,cover*weight.x);
  if(a<.014)discard;
  vec3 color=vec3(.241,.211,.188)*weight.y*(.994+.104*channel.z);
  if(weight.z>.5){
   float face=dot(sun,normalize(rel+vec3(.007,.18,0.)));
   float tone=.897+.291*face+.21*valueNoise(wp.xz*1.83+wp.y);
   color=(weight.z>2.5?vec3(.183,.247,.124):vec3(.156,.222,.172))*tone*weight.y;
  }
  color*=branchTint();
  if(cover>0.){
   vec2 uv=st*vec2(4.,2.);
   float tone=.53+.41*valueNoise(uv*16.)+.35*valueNoise(uv*48.);
   color=mix(color,green(weight.y,rel,.84)*tone,smoothstep(.0,.36,cover));
  }
  gl_FragColor=vec4(finish(color,wp),min(1.,a));
 }`
const treeVert=transition+/*glsl*/`
 varying vec3 wp,wn,albedo;
 varying float detail,reach;
 #ifdef JUNE
  varying vec4 crownData;
 #endif
 #ifdef BRANCHLETS
  varying vec2 st;
 #else
  attribute vec3 radial;
  varying vec2 grain;
 #endif
 void main(){
  vec3 root=instanceMatrix[3].xyz;
  vec3 shape=position;
  #ifdef BRANCHLETS
   st=uv;
  #else
   // Follow the tree's own taper. Sampling a steeply leaning limb in
   // world XZ stretches the grain into broad diagonal bands.
   grain=root.xz*vec2(.033,.027)+radial.xz*length(instanceMatrix[0].xyz)*instanceColor.r;
   shape+=radial*(instanceColor.r-1.);
  #endif
  wp=(instanceMatrix*vec4(shape,1.)).xyz;
  #ifdef JUNE
   crownData=vec4(wp-root-instanceMatrix[1].xyz*.57,instanceColor.b);
   mat3 basis=mat3(instanceMatrix);
   vec3 scale2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
   wn=normalize(basis*(normal/scale2));
  #else
   wn=normalize(mat3(instanceMatrix)*normal);
  #endif
  albedo=color*instanceColor.b;
  reach=wp.y-root.y;
  detail=focus(cameraPosition-root-instanceMatrix[1].xyz*.398);
  gl_Position=detail<=.003?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const barkFrag=common+/*glsl*/`
 varying vec3 wp,wn,albedo;
 varying vec2 grain;
 varying float detail,reach;
 void main(){
  vec3 n=normalize(wn);
  float vis=visibility(wp,n);
  float dist=distance(wp,cameraPosition);
  if(dist<.57&&hash(gl_FragCoord.xy)>=smoothstep(.21,.57,dist))discard;
  vec3 wood=albedo*.963;
  if(dist<28.){
   vec2 p=grain;
   vec2 height=vec2(reach,-reach);
   float ripple=valueNoise(p*3.+.38*height);
   float ridge=valueNoise(p*14.+height*1.76);
   float knot=valueNoise(p.yx*36.-height*3.6);
   vec2 furrow=p*37.+height*.82+vec2(ridge*1.3-.44*knot,ripple+.42*knot);
   float cracks=valueNoise(furrow)*.71+valueNoise(furrow*2.8)*.29;
   float grooves=1.-smoothstep(.24,.414,cracks);
   float fleck=mix(valueNoise(p*189.+height*105.),.5,smoothstep(1.9,6.,dist));
   float tone=.81+.31*ripple+.23*cracks+.252*fleck-.327*grooves;
   float lichen=smoothstep(.68,.86,valueNoise(p*16.+height*7.7)+.15*fleck)*smoothstep(.17,.49,ripple);
   wood=mix(albedo*mix(tone,tone*.83+.65,lichen*.68),wood,smoothstep(10.,28.,dist));
  }
  float ao=.68+.24*smoothstep(-.04,.34,reach);
  gl_FragColor=vec4(finish(illuminate(wood,wp,n,ao,vis),wp),detail);
 }`
const tipFrag=common+branchLight+/*glsl*/`
 varying vec3 wp,wn,albedo;
 varying vec2 st;
 varying float detail;
 uniform sampler2D leaf;
 void main(){
  vec2 cell=fract(st*vec2(4.,3.));
  vec2 box=min(cell,1.-cell);
  float a=texture2D(leaf,st,-.28).a*smoothstep(.009,.057,min(box.x,box.y));
  bool evergreen=st.y<.6667;
  a*=smoothstep(.2,.68,distance(wp,cameraPosition));
  if(a<.016)discard;
  vec3 n=normalize(wn);
  if(!gl_FrontFacing)n=-n;
  vec3 c=evergreen?albedo*(st.y<.3333?vec3(.759,1.116,.687):vec3(.638,1.031,.892)):albedo;
  float vis=visibility(wp,n);
  float sunlit=(.41+.44*abs(dot(n,sun)))*vis;
  c*=evergreen?.72+.54*sunlit:.816+.29*sunlit;
  gl_FragColor=vec4(finish(c*branchTint(),wp),min(1.,a*(evergreen?1.39:1.085))*detail);
 }`

const summerFrag=common+leafLight+/*glsl*/`
 varying vec3 wp,wn,albedo;
 varying vec4 crownData;
 varying vec2 st;
 varying float detail;
 uniform sampler2D leaf;
 void main(){
  vec2 uv=vec2(st.x,st.y*3.-2.);
  vec4 blade=texture2D(leaf,uv,-.35);
  vec3 n=normalize(wn);
  vec3 eye=cameraPosition-wp;
  float facing=abs(dot(eye,n))/max(.001,length(eye));
  float a=blade.a*smoothstep(.31,1.12,length(eye))*smoothstep(.08,.34,facing);
  if(a<.025)discard;
  if(!gl_FrontFacing)n=-n;
  float lightAmount=(.51+.76*abs(dot(sun,n)))*visibility(wp,n);
  vec3 c=green(crownData.w,crownData.xyz,lightAmount);
  c*=(.46+.74*blade.r)*(.45+2.13*albedo.r);
  gl_FragColor=vec4(finish(c,wp),min(1.,a*1.28)*detail);
 }`

// A soft contact term only around the root flare. Its patch follows the
// local terrain gradient and shrinks on steep banks and paved tree pits.
const baseVert=transition+/*glsl*/`
 varying vec2 st;
 varying vec2 amount;
 void main(){
  vec3 p=instanceMatrix[3].xyz;
  st=(uv-.5)*2.;
  amount=vec2(focus(cameraPosition-p-vec3(0.,instanceColor.r,0.)),instanceColor.g);
  gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
 }`
const baseFrag=/*glsl*/`
 varying vec2 st;
 varying vec2 amount;
 void main(){
  float d=dot(st,st);
  float shade=.39*exp(-d*5.7)+amount.y*.216*exp(-d*2.55);
  gl_FragColor=vec4(.029,.026,.021,amount.x*shade*(1.-smoothstep(.53,.975,d)));
 }`

function prepare(m:T.InstancedMesh){
 m.count=0;m.visible=false;m.frustumCulled=false
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 m.setColorAt(0,new T.Color())
 m.instanceColor!.setUsage(T.DynamicDrawUsage)
 return m
}
function submit(m:T.InstancedMesh){
 m.visible=m.count>0
 if(m.count)for(const a of [m.instanceMatrix,m.instanceColor!]){
  a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize)
  a.needsUpdate=true
 }
}

export class Canopy {
 group=new T.Group()
 near:T.InstancedMesh[]=[]
 tips:T.InstancedMesh[]=[]
 far:T.InstancedMesh[]=[]
 trees:Plant[]=[]
 private clusters=new Map<number,T.InstancedMesh>()
 private summer?:ReturnType<Canopy['makeSummer']>
 private contact:T.InstancedMesh
 private cells=new Map<number,Plant[]>()
 private lastClose=new Set<Plant>()
 private range=un(700)
 private edge=un(cutoff)
 private lx=-1e4
 private lz=0
 private ly=0
 private fx=-1e4
 private fz=0
 private fr=0
 constructor(lights:Uniforms,data:Tree[],private heights:HeightField){
  const {shapes,map,foliage}=winterGrove()
  const uniforms={...lights,canopyNear:this.edge,canopyRange:this.range}
  // Blend the matching distant projection first, then the continuous wood
  // with depth writes, and finally the fine translucent sprays.
  const wood=new T.ShaderMaterial({vertexColors:true,uniforms,vertexShader:treeVert,fragmentShader:barkFrag,transparent:true,depthWrite:true})
  const twigs=new T.ShaderMaterial({vertexColors:true,defines:{BRANCHLETS:1},uniforms:{...uniforms,leaf:un(foliage)},
   vertexShader:treeVert,fragmentShader:tipFrag,transparent:true,depthWrite:false,side:T.DoubleSide})
  twigs.forceSinglePass=true
  for(let i=0;i<variants;i++){
   const branches=prepare(new T.InstancedMesh(shapes[i].wood,wood,closeLimit))
   branches.layers.enable(1)
   branches.renderOrder=3
   branches.name=i>=pine?'Evergreen boughs':'Winter branches'
   const sprays=prepare(new T.InstancedMesh(shapes[i].tips,twigs,closeLimit))
   sprays.name=i>=pine?'Evergreen needles':'Winter twigs';sprays.renderOrder=4
   const proxy=shapes[i].shadow
   if(proxy){
    const shadow=prepare(new T.InstancedMesh(proxy,wood,closeLimit))
    shadow.name='Evergreen shadow volume';shadow.layers.set(1)
    this.clusters.set(i,shadow);this.group.add(shadow)
   }
   this.near.push(branches);this.tips.push(sprays)
   this.group.add(branches,sprays)
  }
  const farMat=new T.ShaderMaterial({uniforms:{...uniforms,crown:un(map),leaves:un(null)},vertexShader:farVert,fragmentShader:farFrag,
   transparent:true,depthWrite:false,side:T.DoubleSide})
  farMat.forceSinglePass=true
  const far=prepare(new T.InstancedMesh(projections(),farMat,Math.max(1,data.length)))
  far.name='Distant winter crowns';far.renderOrder=2
  this.far.push(far);this.group.add(far)
  this.contact=prepare(new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
   new T.ShaderMaterial({uniforms,vertexShader:baseVert,fragmentShader:baseFrag,transparent:true,depthWrite:false}),closeLimit))
  this.contact.name='Root contact';this.contact.renderOrder=1;this.group.add(this.contact)
  for(const [x,z,diam,green,pit,seed] of data){
   const rand=random(seed+913)
   const index=green?pine+green-1:diam<=5?seed%2:diam<13?seed%5:2+seed%3
   const height=clamp(2.35+Math.sqrt(diam)*2.21,4.8,20.5)*(.893+.218*rand())*(index===holly?.764:index===column?.886:green?.946:1)
   const width=clamp(2.49+diam*.714,3.75,22.54)*(.90+.19*rand())*(index===holly?.965:index===column?.628:green?.838:1)*(pit?.953:1.045)
   const m=new T.Matrix4().makeRotationY(seed*.015)
   m.scale(new T.Vector3(width,height,width*(.92+.158*rand())))
   const deck=x< -1060&&z> -1005?bridgeFloor(x,z):undefined
   const y=Math.max(heights.at(x,z),deck??-10)-.026
   m.setPosition(x,y,z)
   // Retain plausible trunk gauges at both ends of the diameter distribution.
   // Crown spread and height are estimates, independent of the trunk gauge.
   const radius=clamp(diam*.0127/(width*.01355),.65,1.52)
   const tint=new T.Color().setRGB(radius,green,.868+.27*rand())
   const tree={x,z,y:y+height*.398,m,index,tint,d:0,pit:!!pit}
   this.trees.push(tree)
   const k=tile(x)*256+tile(z)
   if(!this.cells.has(k))this.cells.set(k,[])
   this.cells.get(k)!.push(tree)
  }
 }
 private makeSummer(){
  const {shapes,map,foliage}=summerGrove()
  const twigs=this.tips[0].material as T.ShaderMaterial
  const far=this.far[0].material as T.ShaderMaterial
  far.uniforms.leaves.value=map
  const leaves=new T.ShaderMaterial({vertexColors:true,defines:{BRANCHLETS:1,JUNE:1},
   uniforms:{...twigs.uniforms,leaf:un(foliage)},
   vertexShader:treeVert,fragmentShader:summerFrag,transparent:true,depthWrite:false,side:T.DoubleSide})
  leaves.forceSinglePass=true
  const crowns=shapes.map(({tips,shadow},i)=>{
   const a=this.near[i]
   const shade=new T.InstancedMesh(shadow,a.material,closeLimit)
   shade.name='June leaf shadows';shade.layers.set(1);shade.frustumCulled=false
   shade.instanceMatrix=a.instanceMatrix;shade.instanceColor=a.instanceColor
   this.group.add(shade)
   return {bare:this.tips[i].geometry,tips,shade}
  })
  return {twigs,leaves,crowns}
 }
 setSummer(active:boolean){
  if(!active&&!this.summer)return
  const {twigs,leaves,crowns}=this.summer??=this.makeSummer()
  this.far[0].name=active?'Distant June crowns':'Distant winter crowns'
  // The camera can stay still across a season switch. Sync the existing
  // close selection now and keep only active shadows in the update list.
  crowns.forEach(({bare,tips,shade},i)=>{
   const t=this.tips[i]
   t.material=active?leaves:twigs
   t.geometry=active?tips:bare
   t.name=active?'June leaves':'Winter twigs'
   shade.count=active?t.count:0;shade.visible=shade.count>0
   if(active)this.clusters.set(i,shade)
   else this.clusters.delete(i)
  })
 }
 private distant(x:number,z:number,r:number){
  this.fx=x;this.fz=z;this.fr=r
  const f=this.far[0],color=new T.Color()
  f.count=0
  const bound=(r+86)**2
  for(const tree of this.trees){
   if((tree.x-x)**2+(tree.z-z)**2>bound)continue
   const i=f.count++
   f.setMatrixAt(i,tree.m)
   f.setColorAt(i,color.setRGB(tree.index,tree.tint.g,tree.tint.b))
  }
  submit(f)
 }
 update(x:number,z:number,absoluteY?:number){
  const ground=this.heights.at(x,z),y=absoluteY??ground+1.72
  const altitude=Math.max(0,y-ground)
  const range=(touch?455:746)+clamp(altitude*.94-22,0,touch?212:338)
  this.range.value=range
  if(Math.hypot(this.fx-x,this.fz-z)+Math.abs(this.fr-range)>74)this.distant(x,z,range)
  if((this.lx-x)**2+(this.lz-z)**2+(this.ly-y)**2<4.84)return false
  this.lx=x;this.lz=z;this.ly=y
  const close:Plant[]=[]
  for(let i=tile(x-cutoff);i<=tile(x+cutoff);i++)
  for(let j=tile(z-cutoff);j<=tile(z+cutoff);j++){
   const plants=this.cells.get(i*256+j)
   if(!plants)continue
   for(const p of plants){
    p.d=(x-p.x)**2+(z-p.z)**2+(y-p.y)**2
    if(p.d<cutoff**2)close.push(p)
   }
  }
  if(close.length>closeLimit){
   close.sort((a,b)=>a.d-b.d)
   this.edge.value=Math.sqrt(close[closeLimit].d)
   close.length=closeLimit
  }else this.edge.value=cutoff
  if(close.length===this.lastClose.size&&close.every(t=>this.lastClose.has(t)))return false
  this.lastClose=new Set(close)
  for(let i=0;i<variants;i++)this.near[i].count=0
  const base=this.contact
  base.count=0
  const pose=new T.Matrix4(),tone=new T.Color()
  for(const t of close){
   const branches=this.near[t.index]
   const i=branches.count++
   branches.setMatrixAt(i,t.m)
   branches.setColorAt(i,t.tint)
   const e=t.m.elements,h=this.heights
   const {x,z}=t,level=e[13]+.026,green=t.index>=pine
   if(Math.abs(level-h.at(x,z))>.185)continue
   const dx=h.at(x+.5,z)-h.at(x-.5,z),dz=h.at(x,z+.5)-h.at(x,z-.5)
   const grade=Math.hypot(dx,dz)
   const size=clamp(Math.hypot(e[0],e[2])*(green?.677:.19),.96,t.pit?2.1:green?5.9:3.87)/(1+grade*2.1)
   pose.set(size,0,0,x, dx*size,1,dz*size,level+.044, 0,0,size,z, 0,0,0,1)
   base.setMatrixAt(base.count,pose)
   base.setColorAt(base.count++,tone.setRGB(t.y-level,green?1:0,0))
  }
  submit(base)
  for(let i=0;i<variants;i++){
   const a=this.near[i],b=this.tips[i]
   b.count=a.count
   // Both draws use exactly the same per-tree transforms and tints.
   b.instanceMatrix=a.instanceMatrix;b.instanceColor=a.instanceColor
   b.visible=b.count>0
   const shadow=this.clusters.get(i)
   if(shadow){
    shadow.count=a.count;shadow.visible=b.visible
    shadow.instanceMatrix=a.instanceMatrix;shadow.instanceColor=a.instanceColor
   }
   submit(a)
  }
  return true
 }
}
