import {fleetApproach} from './fleet'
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
 varying float rel;
 uniform vec3 span;
 void main(){
   wp=(instanceMatrix*vec4(position,1.)).xyz;
   wn=normalize(mat3(instanceMatrix)*normal);
   st=uv;
   rel=position.y;
   tint=fract(sin(instanceMatrix[3].x*147.4)*741.2);
   fade=1.;
   #ifdef USE_INSTANCING_COLOR
    tint=instanceColor.r;
    fade=instanceColor.g;
   #else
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
   #endif
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const frag=common+/*glsl*/`
 varying vec3 wp,wn;
 varying vec2 st;
 varying float tint;
 varying float fade;
 varying float rel;
 uniform sampler2D decal;
 uniform float car;
 void main(){
   if(fade<.001 || (fade<1. && hash(gl_FragCoord.xy)>fade))discard;
   vec3 n=normalize(wn);vec3 c=texture2D(decal,st).rgb;
   float vis=visibility(wp,n);
   float ao=.58+.42*smoothstep(.0,mix(.16,.32,car),rel);
   #ifndef USE_INSTANCING_COLOR
    if(car>.5){
     // Only recolor light, neutral paint. Leave windows, tires and lamps intact.
     float bright=max(c.r,max(c.g,c.b)),low=min(c.r,min(c.g,c.b));
     float paint=smoothstep(.38,.82,low)*(1.-smoothstep(.06,.245,bright-low));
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
    base+=vec3(1.,.93,.84)*.59*pow(sat(dot(dir,sun)),135.)*vis;
   }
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
type Item={x:number,z:number,kind:number,m:T.Matrix4,shadow:T.Matrix4}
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
 lastX=-Infinity;lastZ=-Infinity;high=false
 constructor(public streets:Streets,data:Record<string,Furnishing>,public lights:Uniforms,raised:Placement[]=[]){
  const p:Placement[]=[...peopleAtPlaza,...raised],v:Placement[]=[]
  for(const t of Object.values(data)){p.push(...t.p);v.push(...t.v)}
  const h=streets.heights
  const starts=destinations.map(p=>p.point).filter(v=>v.mode==='walk')
  for(const type of ['people','cars'] as const){
   const car=type==='cars'
   for(const [x,z,ang,key,level] of car?v:p){
    if(!car&&fleetApproach(x,z))continue
    if(car&&obstructsBondBikeLane(x,z))continue
    if(!car&&(streets.solid(x,z,level===undefined?undefined:level+1.6,.49)||(level!==undefined&&level+.08<h.at(x,z))||starts.some(v=>(v.x-x)**2+(v.z-z)**2<(level!==undefined?5:2.45)**2)))continue
    const scale=car?[4.88,4.71,4.63,4.64,4.17,4.65,4.79,4.46][key]:[1.84,1.72,1.79,1.72,1.64,1.83,1.68,1.81,1.69,1.81][key]
    this.all.push({x,z,kind:(car?10:0)+key,...matrixFor(x,z,ang,h,scale,car,level)})
   }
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
     const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:{...this.lights,decal:un(tex),car:un(isCar?1:0),span:un(span)}})
     const mesh=new T.InstancedMesh(g,mat,22)
     mesh.name=names[index];mesh.frustumCulled=false;mesh.layers.enable(1);mesh.count=0
     this.group.add(mesh);this.meshes[index]=mesh
     src.material.dispose();this.pending=true
    }catch{console.warn('Optional scenery unavailable:',names[index])}
   }
  }
  await Promise.all([step(),step(),step()]);this.generation++
 }
 update(x:number,z:number,h:number){
  if(!this.pending&&this.high===(h>=180)&&(x-this.lastX)**2+(z-this.lastZ)**2<30)return false
  this.lastX=x;this.lastZ=z;this.pending=false;this.high=h>=180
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
   m.setMatrixAt(m.count++,a.m)
   this.contact.setMatrixAt(this.contact.count++,a.shadow)
   if(car)vehicles++;else people++
  }
  for(const m of [...this.meshes,this.contact])if(m){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
  return true
 }
}
