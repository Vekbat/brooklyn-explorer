import * as T from 'three'
import {common,un} from './light'
import {type Front,type V,type XZ} from './kit'

// Separate the glass infill from the curved translucent door. The film and the
// reflected street are layered. The warm tones behind the glass are optical cues only.
// There is no interior floor plan, sightline or photographic scenery here.
const glassVS=/*glsl*/`
 attribute float side;
 varying float kind;
 varying vec3 wp;
 varying vec3 wn;
 varying vec2 st;
 void main(){
  kind=side; wp=position; wn=normal; st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`
const glassFS=common+/*glsl*/`
 uniform samplerCube envTex;
 uniform float reflectOn;
 uniform vec3 probeCenter,origin;
 uniform vec2 axis;
 varying vec3 wp,wn;
 varying float kind;
 varying vec2 st;
 void main(){
  vec3 n=normalize(wn);
  vec3 eye=normalize(cameraPosition-wp);
  if(dot(n,eye)<0.)n=-n;
  vec3 r=reflect(-eye,n);
  vec3 delta=wp-probeCenter;
  float cosine=sat(dot(n,eye));
  float grazing=pow(1.-cosine,4.);
  vec3 p=wp-origin;
  float u=dot(p.xz,axis);
  float grain=valueNoise(vec2(u*89.,p.y*2.4))-.5;
  float clear=1.-smoothstep(.0,42.,length(wp-cameraPosition));
  float fine=clear*(valueNoise(vec2(u*155.,p.y*106.))-.5);
  vec3 tint=vec3(.90,.99,.965);
  vec3 outside=skyColor(r)*(.365+.635*smoothstep(.02,.46,r.y));
  float f=1.-smoothstep(25.,110.,length(delta));
  if(reflectOn>.5&&probe<.5&&f>.0){
   // Align the reflected plane with the bank on the opposite side of Fleet.
   vec3 dir=normalize(delta+r*(14.6/max(.33,abs(dot(r.xz,vec2(-axis.y,axis.x))))));
   outside=mix(outside,textureCube(envTex,dir).rgb,f);
  }
  float boundary=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
  float bevel=kind>1.5?0.:1.-smoothstep(.002,.014,boundary);
  float warm=1.-smoothstep(.11,.48,sun.y);
  vec3 surface=vec3(.065,.103,.103);
  float mirror=.64;
  // Soft lobby glow, vertically screened except for the upper lights.
  float inset=u-dot(eye.xz,axis)*.79/max(.38,cosine);
  float lightBox=1.-smoothstep(.079,.155,abs(fract((inset-.64)/2.06)-.5));
  surface+=vec3(.178,.148,.091)*lightBox;
  float high=smoothstep(2.47,3.12,p.y);
  surface+=vec3(.417,.376,.239)*high*(.76+.156*lightBox);
  surface+=vec3(.082,.092,.083)*(1.-smoothstep(.12,.51,p.y));
  if(kind<.5){
   // Etched panels with a clear transom and a narrow dark perimeter.
   float satin=1.-smoothstep(2.735,2.754,p.y);
   float edge=1.-smoothstep(.0,.14,boundary);
   vec3 film=mix(vec3(.183,.277,.248),vec3(.398,.555,.516),smoothstep(.68,2.704,p.y));
   film+=.033*grain+.014*fine;
   film=mix(film,film*.68,edge*.78);
   surface=mix(surface,film,satin);
   mirror=mix(.596,.167,satin);
   // Small, warm ceiling pin lights in the clear clerestory.
   float lamps=length(vec2((st.x-.49)*1.81,p.y-3.45));
   surface+=vec3(1.01,.688,.22)*(.66*(1.-smoothstep(.021,.043,lamps))+.127*exp(-lamps*7.));
  }else if(kind>1.5){
   mirror=.72;
   surface+=vec3(.074,.084,.062);
   surface+=vec3(.24,.191,.065)*(1.-smoothstep(.0,.193,abs(p.y-2.077)))*lightBox;
  }
  float vis=visibility(wp,n);
  vec3 c=mix(surface*(.94+.06*warm),outside*tint,mirror+(.89-mirror)*grazing);
  c*=1.-.35*bevel;
  c+=.011*fine+.006*grain;
  c+=pow(sat(dot(r,sun)),376.)*vec3(1.,.93,.72)*vis;
  gl_FragColor=vec4(finish(c,wp),kind>1.5?.295+grazing*.594:1.);
 }`
export class FleetGlass {
 private p:number[]=[]
 private uv:number[]=[]
 private n:number[]=[]
 private kinds:number[]=[]
 private index:number[]=[]
 private movingGlass:number[]=[]
 constructor(private front:Front,private x:number,private y:number){}
 pane(f:Front,a:number,b:number,bottom:number,top:number,depth:number,kind:0|1|2,arc?:XZ){
  const offset=this.p.length/3
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const p=f.at(u?b:a,v?top:bottom,depth)
   this.p.push(...p)
   this.uv.push(u,v);this.kinds.push(kind)
   if(arc)this.n.push(p[0]-arc[0],0,p[2]-arc[1])
   else this.n.push(-f.dz,0,f.dx)
  }
  const index=kind===2?this.movingGlass:this.index
  index.push(offset,offset+1,offset+2,offset+2,offset+3,offset)
 }
 add(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  geo.setAttribute('side',new T.Float32BufferAttribute(this.kinds,1))
  geo.setIndex(this.index.concat(this.movingGlass))
  geo.addGroup(0,this.index.length,0)
  geo.addGroup(this.index.length,this.movingGlass.length,1)
  geo.computeBoundingSphere()
  const f=this.front
  const origin:V=f.at(this.x,this.y)
  const options={
   uniforms:{...f.kit.palette.lights,origin:un(new T.Vector3(...origin)),axis:un(new T.Vector2(f.dx,f.dz))},
   vertexShader:glassVS,fragmentShader:glassFS,side:T.DoubleSide
  } as const
  const backing=new T.ShaderMaterial(options)
  const door=new T.ShaderMaterial({...options,transparent:true,depthWrite:false})
  const mesh=new T.Mesh(geo,[backing,door])
  mesh.name='Fleet Street etched glass'
  f.kit.group.add(mesh)
 }
}
