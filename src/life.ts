import {Sidewalks,visitors,type Stroll} from './walkers'
import type {Tree} from './trees'
import {destinations} from './navigation'
import {obstructsBondBikeLane} from './traffic'
import plaza from '../data/plaza.json'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HeightField,touch,Streets} from './data'
import {common, Uniforms, un} from './light'
import assets from '../data/props.json'
import type {Furnishing} from './streets'

type Placement=[number,number,number,number,number?]
const peopleAtPlaza=plaza.pedestrians as Placement[]
const vert=/*glsl*/`
 varying vec3 wp,wn;
 varying vec2 st;
 varying float tint;
 varying float fade;
 varying vec3 localPoint;
 uniform vec3 span;
 uniform float car;
 void main(){
   vec3 posed=position;
   #ifdef USE_INSTANCING_COLOR
    if(car<.5){
     // Neutral standing scans, feet to crown in [0,1], facing +Z. Keep the
     // hips stable. The advancing foot lifts while its opposite arm swings.
     float side=smoothstep(-.024,.024,posed.x)*2.-1.;
     float leg=1.-smoothstep(.041,.495,posed.y);
     float arm=smoothstep(.097,.157,abs(posed.x))*smoothstep(.30,.43,posed.y)*(1.-smoothstep(.48,.795,posed.y));
     float lift=max(0.,side*instanceColor.b);
     posed.z+=side*instanceColor.g*(leg-.54*arm)+.024*lift*sin(leg*3.14159);
     posed.y+=.054*lift*leg+.007*abs(instanceColor.b)*(1.-leg);
    }
   #endif
   wp=(instanceMatrix*vec4(posed,1.)).xyz;
   wn=normalize(mat3(instanceMatrix)*normal);
   st=uv;
   localPoint=position;
   tint=fract(sin(instanceMatrix[3].x*147.4)*741.2);
   fade=1.;
   #ifdef USE_INSTANCING_COLOR
    tint=instanceColor.r;
    if(car>.5)fade=instanceColor.g;
   #endif
   if(car<.5||fade==1.){
    // The camera can cross a parked vehicle or a pedestrian. Fade the
    // complete instance, including on sloping roads, before its mesh clips.
    vec3 delta=cameraPosition-instanceMatrix[3].xyz;
    if(dot(delta,delta)<23.){
     mat3 basis=mat3(instanceMatrix);
     float scale=length(basis[1]);
     vec3 localPos=(delta*basis)/scale;
     vec3 edge=abs(localPos-vec3(0.,.5*span.y*scale,0.))-.5*span*scale;
     float clear=max(max(edge.x,edge.z),edge.y);
     fade=smoothstep(scale>3.?.212:.084,scale>3.?.371:.262,clear);
    }
   }
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const frag=common+/*glsl*/`
 varying vec3 wp,wn;
 varying vec2 st;
 varying float tint;
 varying float fade;
 varying vec3 localPoint;
 uniform sampler2D decal;
 uniform vec4 headTail;
 uniform float car;
 void main(){
   if(fade<.001 || (fade<1. && hash(gl_FragCoord.xy)>fade))discard;
   vec3 n=normalize(wn);vec3 c=texture2D(decal,st).rgb;
   float rel=localPoint.y;
   float vis=visibility(wp,n);
   float ao=.58+.42*smoothstep(.0,mix(.16,.32,car),rel);
   // Three defines USE_INSTANCING_COLOR in the vertex stage and USE_COLOR
   // in the fragment stage for a traffic batch with instance colours.
   #ifndef USE_COLOR
    if(car>.5){
     // Only recolor light, neutral paint. Leave windows, tires and lamps intact.
     float bright=max(c.r,max(c.g,c.b)),low=min(c.r,min(c.g,c.b));
     float paint=smoothstep(.153,.19,rel)*smoothstep(.38,.82,low)*(1.-smoothstep(.06,.245,bright-low));
     vec3 enamel=tint<.16?vec3(.29,.34,.393):tint<.32?vec3(.458,.534,.626):
      tint<.46?vec3(.586,.38,.348):tint<.58?vec3(.486,.565,.511):
      tint<.73?vec3(.765,.716,.634):tint<.86?vec3(.757,.785,.81):vec3(1.);
     c*=mix(vec3(1.),enamel,paint);
    }
   #endif
   vec3 base=illuminate(c*mix(.83,1.08,tint),wp,n,ao,vis);
   if(car>.5){
    vec3 dir=reflect(normalize(wp-cameraPosition),n);
    float sky=smoothstep(-.18,.31,dir.y);
    base+=.105*sky*skyColor(dir)*smoothstep(.02,.21,rel);
    base+=vec3(1.,.93,.84)*.59*pow(sat(dot(dir,sun)),135.)*vis*smoothstep(-.02,.04,sun.y);
    #ifdef USE_COLOR
     // Moving fleet only. Per-body normalized lamp centres measured on the
     // scans; use the painted body itself for visibility and fade.
     bool front=localPoint.z>0.;
     vec2 lens=front?headTail.xy:headTail.zw;
     vec2 offset=abs(localPoint.xy)-lens;
     float rim=length(offset/vec2(.05,.024));
     float light=(1.-smoothstep(.54,1.15,rim))*smoothstep(.396,.445,abs(localPoint.z));
     vec3 color=front?vec3(1.,.923,.733):vec3(1.,.063,.016);
     base=mix(base,color,uDusk*light);
    #endif
   }
   // A moving person or car inherits the same light as the road below.
   base+=pavementLight(wp)*c*(.45+.44*max(0.,n.y));
   gl_FragColor=vec4(finish(base,wp),1.);
 }`
const contactVert=/*glsl*/`
 varying vec2 st;
 void main(){
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
 }`
const contactFrag=/*glsl*/`
 varying vec2 st;
 void main(){
   vec2 p=abs(st-.5)*2.;
   float d=length(p*p);
   gl_FragColor=vec4(.025,.026,.029,.65*(1.-smoothstep(.06,.98,d)));
 }`
type Item={x:number,z:number,kind:number,m:T.Matrix4,shadow:T.Matrix4,walk?:Stroll}
type Active={item:Item,walk:Stroll,mesh:T.InstancedMesh,index:number,contact:number}
const lamps=[
 [.153,.149,.155,.218],[.163,.245,.183,.255],[.144,.16,.151,.202],[.156,.18,.16,.225],
 [.195,.216,.195,.265],[.151,.166,.16,.209],[.152,.158,.152,.196],[.15,.152,.164,.21]
]
const movingKind=(i:number)=>i===5||i===6||i===9
const lengths=[4.88,4.71,4.63,4.64,4.17,4.65,4.79,4.46]
const heights=[1.84,1.72,1.79,1.72,1.64,1.83,1.68,1.81,1.69,1.81]
const unitX=new T.Vector3(1,0,0)
const unitY=new T.Vector3(0,1,0)
const unitZ=new T.Vector3(0,0,1)
function matrixFor(x:number,z:number,angle:number,h:HeightField,scale:number,car:boolean,level?:number){
 const y=level??h.at(x,z)
 const pitch=(h.at(x,z+1)-h.at(x,z-1))*.5
 const roll=(h.at(x+1,z)-h.at(x-1,z))*.5
 const q=new T.Quaternion().setFromAxisAngle(unitY,angle)
 if(car)q.premultiply(new T.Quaternion().setFromAxisAngle(unitX,-pitch)).premultiply(new T.Quaternion().setFromAxisAngle(unitZ,roll))
 const m=new T.Matrix4().compose(new T.Vector3(x,y+.026,z),q,new T.Vector3(scale,scale,scale))
 const shadow=new T.Matrix4().compose(new T.Vector3(x,y+.049,z),q,new T.Vector3(car?2.92:1.08,1,car?6.41:.86))
 return {m,shadow}
}
export class StreetLife{
 group=new T.Group()
 all:Item[]=[]
 meshes:(T.InstancedMesh|undefined)[]=[]
 contact:T.InstancedMesh
 generation=0
 pending=true
 lastX=-Infinity;lastZ=-Infinity;lastH=-Infinity;high=false
 walkers:Active[]=[]
 private time=0
 private color=new T.Color()
 private transform=new T.Matrix4()
 private sphere=new T.Sphere()
 private frustum=new T.Frustum()
 constructor(public streets:Streets,data:Record<string,Furnishing>,public lights:Uniforms,raised:Placement[]=[],trees:Tree[]=[],lanterns:[number,number][]=[]){
  const p:Placement[]=[...peopleAtPlaza,...raised],v:Placement[]=[]
  for(const t of Object.values(data)){p.push(...t.p);v.push(...t.v)}
  const h=streets.heights
  const starts=destinations.map(p=>p.point).filter(v=>v.mode==='walk')
  const paths=new Sidewalks(streets,lights.paintable.value.image.data,Object.values(data),trees,starts)
  for(const [x,z] of lanterns)paths.reserve(x,z,.83)
  const person=(x:number,z:number,ang:number,kind:number,level?:number,reach?:number)=>{
   if(level!==undefined){
    // Bridge and pier pedestrians can be high above unrelated street props.
    if(level+.08<h.at(x,z)||streets.solid(x,z,level+1.6,.49)||starts.some(v=>(v.x-x)**2+(v.z-z)**2<25))return
   }else{
    if(!paths.free(x,z))return
   }
   const walk=level===undefined&&movingKind(kind)&&reach!==0?paths.plan(x,z,ang,reach):undefined
   if(level===undefined&&!walk)paths.reserve(x,z,.82)
   this.all.push({x,z,kind,walk,...matrixFor(x,z,walk?.angle??ang,h,heights[kind],false,level)})
  }
  for(const [x,z,a,k,d] of visitors)person(x,z,a,k,undefined,d??0)
  for(const [x,z,a,k,l] of p)person(x,z,a,k,l)
  for(const [x,z,ang,key] of v){
   if(obstructsBondBikeLane(x,z))continue
   // Yellow cabs wait on avenues. Keep the same spaces and orientations on
   // quieter residential blocks, replacing the cab with a plain sedan.
   const k=key===0&&!paths.lane(x,z)?.[8]?5+Math.abs(Math.round(x+z))%3:key
   this.all.push({x,z,kind:10+k,...matrixFor(x,z,ang,h,lengths[k],true)})
  }
  this.contact=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.ShaderMaterial({vertexShader:contactVert,fragmentShader:contactFrag,transparent:true,depthWrite:false}),128)
  this.contact.frustumCulled=false;this.contact.renderOrder=1;this.contact.count=0
  this.group.add(this.contact)
 }
 async load(){
  const loader=new GLTFLoader()
  const names=[...assets.people,...assets.cars]
  const indices=[2,3,10,0,1,11,4,13,5,15,6,7,8,12,9,14,16,17]
  const step=async ()=>{
   let index
   while((index=indices.shift())!==undefined){
    try{
     const {scene}=await loader.loadAsync('/models/'+names[index]+'.glb')
     const src=scene.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
     const g=src.geometry
     g.computeBoundingBox()
     const bbox=g.boundingBox!,size=bbox.getSize(new T.Vector3()),ctr=bbox.getCenter(new T.Vector3())
     g.translate(-ctr.x,-bbox.min.y,-ctr.z)
     const isCar=index>=10
     if(isCar&&size.x>size.z)g.rotateY(Math.PI/2)
     const f=1/(isCar?Math.max(size.x,size.z):size.y)
     g.scale(f,f,f)
     const tex=src.material.map!
     tex.colorSpace=T.NoColorSpace;tex.anisotropy=touch?1:3;tex.needsUpdate=true
     if(!g.getAttribute('normal'))g.computeVertexNormals()
     const span=g.boundingBox!.getSize(new T.Vector3())
     const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:{...this.lights,decal:un(tex),car:un(isCar?1:0),span:un(span),headTail:un(new T.Vector4(...(lamps[index-10]??[])))}})
     const mesh=new T.InstancedMesh(g,mat,22)
     mesh.name=names[index];mesh.frustumCulled=false;mesh.count=0
     // Do not bake a walking silhouette into the infrequently updated shadow
     // cascades. Its contact patch follows every displayed step.
     if(movingKind(index)){
      mesh.setColorAt(0,this.color.setRGB(.5,0,0))
      mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
     }else mesh.layers.enable(1)
     this.group.add(mesh);this.meshes[index]=mesh
     src.material.dispose();this.pending=true
    }catch{console.warn('Optional scenery unavailable:',names[index])}
   }
  }
  await Promise.all([step(),step(),step()]);this.generation++
 }
 update(x:number,z:number,h:number){
  if(!this.pending&&this.high===(h>=180)&&Math.abs(h-this.lastH)<3&&(x-this.lastX)**2+(z-this.lastZ)**2<30)return false
  this.lastX=x;this.lastZ=z;this.lastH=h;this.walkers.length=0;this.pending=false;this.high=h>=180
  for(const m of this.meshes)if(m)m.count=0
  const sel:{d:number,a:Item}[]=[]
  if(h<180)for(const a of this.all){
   const d=(a.x-x)**2+(a.z-z)**2+(a.kind<10?Math.max(0,Math.abs(h-a.m.elements[13])-10)**2:0)
   if(d<(a.kind>=10?121**2:81**2))sel.push({d,a})
  }
  sel.sort((a,b)=>a.d-b.d)
  this.contact.count=0
  let people=0,vehicles=0
  for(const {a} of sel){
   const car=a.kind>=10
   if(car?vehicles>=(touch?10:29):people>=(touch?12:28))continue
   const m=this.meshes[a.kind]
   if(!m||m.count>21)continue
   if(a.walk)this.walkers.push({item:a,walk:a.walk,mesh:m,index:m.count,contact:this.contact.count})
   else if(movingKind(a.kind)){
    m.setColorAt(m.count,this.color.setRGB(.6,0,0));m.instanceColor!.needsUpdate=true
   }
   m.setMatrixAt(m.count++,a.m)
   this.contact.setMatrixAt(this.contact.count++,a.shadow)
   if(car)vehicles++;else people++
  }
  for(const m of [...this.meshes,this.contact])if(m){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
  if(this.walkers.length)this.pose()
  return true
 }
 // Integrate elapsed simulation time only while motion is enabled. Crossing
 // an endpoint adds a short deliberate turn before the next stride.
 animate(dt:number,enabled:boolean,camera?:T.PerspectiveCamera){
  if(!enabled||!this.walkers.length||dt<=0)return false
  if(camera){
   camera.updateMatrixWorld()
   this.frustum.setFromProjectionMatrix(this.transform.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   if(!this.walkers.some(({item,walk})=>{
    this.sphere.center.set(item.x,item.m.elements[13]+.9,item.z)
    this.sphere.radius=walk.reach+1.2
    return this.frustum.intersectsSphere(this.sphere)
   }))return false
  }
  this.time+=Math.min(dt,.08)
  this.pose()
  return true
 }
 private pose(){
  for(const {walk,item,mesh,index,contact} of this.walkers){
   const {reach,speed,angle}=walk
   const leg=reach*2/speed,turn=1.31,half=leg+turn
   const cycle=(this.time+leg/2)%(half*2),sign=cycle<half?1:-1,t=cycle%half
   const face=angle+(sign===1?0:Math.PI)+Math.PI*T.MathUtils.smoothstep(t,leg+.23,half-.21)
   const travel=Math.min(leg,t)*speed
   const d=sign*(travel-reach),x=item.x+d*Math.sin(angle),z=item.z+d*Math.cos(angle)
   const y=this.streets.heights.at(x,z),size=heights[item.kind]
   // 0.7 m per step at adult walking pace. Recover the trailing foot on
   // the upswing and shorten the stride before the turn.
   const phase=travel*Math.PI/(size*.394),weight=T.MathUtils.smoothstep(Math.min(t,leg-t),0,.28)
   const swing=Math.sin(phase),lift=Math.cos(phase)
   mesh.setColorAt(index,this.color.setRGB(.53,.169*weight*swing,weight*lift))
   mesh.instanceColor!.needsUpdate=true
   const m=this.transform.makeRotationY(face)
   m.scale(this.sphere.center.setScalar(size)).setPosition(x,y+.026,z)
   mesh.setMatrixAt(index,m);mesh.instanceMatrix.needsUpdate=true
   this.contact.setMatrixAt(contact,m.copy(item.shadow).setPosition(x,y+.049,z))
  }
  this.contact.instanceMatrix.needsUpdate=true
 }
}
