import * as T from 'three'
import {touch,binary,texture,rad} from './data'

// Sun position in east/up/south for Dec 13 (EST), opening at 13:10. Equation-of-time and declination series.
export function sunAt(hour=13+10/60) {
 const lat=40.691*rad,t=2*Math.PI/365*(347-1+(hour-12)/24)
 const e=229.18*(.000075+.001868*Math.cos(t)-.032077*Math.sin(t)-.014615*Math.cos(2*t)-.040849*Math.sin(2*t))
 const d=.006918-.399912*Math.cos(t)+.070257*Math.sin(t)-.006758*Math.cos(2*t)+.000907*Math.sin(2*t)-.002697*Math.cos(3*t)+.00148*Math.sin(3*t)
 const h=(hour*15+e*.25-73.983+75-180)*rad
 return new T.Vector3(-Math.cos(d)*Math.sin(h), Math.sin(lat)*Math.sin(d)+Math.cos(lat)*Math.cos(d)*Math.cos(h),Math.sin(lat)*Math.cos(d)*Math.cos(h)-Math.cos(lat)*Math.sin(d)).normalize()
}
export type Uniforms=Record<string,T.IUniform>
export const un=(value:unknown)=>({value})
export const defaultMinute=790,firstMinute=450,lastMinute=985
export const fultonBearing=117.7
export const clockTime=(minute:number)=>{
 minute=Math.round(minute)
 const hours=Math.floor(minute/60)
 return (hours%12||12)+':'+String(minute%60).padStart(2,'0')+(hours<12?' AM':' PM')
}
const sun=sunAt()
export const common=/*glsl*/`
 uniform sampler2D skyTex;
 uniform sampler2D outerMap;
 uniform sampler2D coreDist;
 uniform float cameraAltitude;
 float distFromCore(vec2 xz){
  // R8 stores 2 metres per code, saturated past 510 metres.
  vec2 st=(xz+3328.)/5120.;
  if(any(greaterThan(abs(st-.5),vec2(.5))))return 510.;
  return texture2D(coreDist,st).r*510.;
 }
 vec3 fringeStone(vec3 c,float outside){
  float gray=dot(c,vec3(.25,.60,.15));
  return mix(c,vec3(.351,.382,.412)+(gray-.42)*.195,outside*.91);
 }
 uniform sampler2D shadowNear;
 uniform sampler2D shadowFar;
 uniform mat4 nearTransform;
 uniform mat4 farTransform;
 uniform vec3 sun;
 uniform vec2 texel;
 uniform float uTime;
 uniform float probe;
 uniform float quality;
 uniform float shadeOn;
 uniform float daylight;
 uniform float uDusk;
 const float PI=3.14159265359;
 float sat(float v){return clamp(v,0.,1.);}
 float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float valueNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 vec3 skyColor(vec3 d){
  float up=max(d.y,0.);
  float az=atan(d.x,d.z)-atan(sun.x,sun.z);
  float v=asin(min(1.,up))/PI*2.;
  // Stay above the photographed treeline and place the physical sun below.
  vec2 uv=vec2(.8069+az/(2.*PI),clamp(.815-v*.81,.005,.814));
  vec3 sky=textureLod(skyTex,uv,0.).rgb;
  float forward=sat(dot(d,sun));
  vec3 haze=mix(vec3(.735,.804,.855),vec3(.97,.885,.76),pow(forward,5.));
  sky=mix(haze,sky*vec3(.957,1.055,1.132),smoothstep(.015,.44,up));
  sky+=vec3(1.,.88,.61)*(.14*pow(forward,110.)+.24*pow(forward,900.)+.44*pow(forward,4000.));
  sky=mix(sky,vec3(.49,.657,.829),.079*smoothstep(.05,.58,up));
  float low=1.-smoothstep(.018,.326,sun.y);
  // Winter light is redder near the horizon. Preserve the cool upper sky.
  vec3 dusk=mix(vec3(.864,.733,.664),vec3(1.11,.641,.307),pow(forward,7.));
  dusk=mix(dusk,sky*vec3(.665,.739,.859),smoothstep(.047,.64,up));
  dusk+=vec3(1.,.895,.664)*(.181*pow(forward,84.)+.273*pow(forward,792.)+.556*pow(forward,5600.));
  return mix(sky,dusk,low);
 }
 float checkShadow(sampler2D sm,vec3 p,float stepSize,float bias) {
   vec2 grid=p.xy/stepSize-.5;
   vec2 uv=(floor(grid)+.5)*stepSize;
   vec2 f=fract(grid);
   vec2 e=vec2(stepSize,0.);
   vec4 taps=vec4(texture2D(sm,uv).r,texture2D(sm,uv+e.xy).r,texture2D(sm,uv+e.yx).r,texture2D(sm,uv+e.xx).r);
   vec4 hit=step(vec4(p.z-bias),taps);
   return mix(mix(hit.x,hit.y,f.x),mix(hit.z,hit.w,f.x),f.y);
 }
 float visibility(vec3 pos,vec3 n) {
   if(shadeOn<.5)return 1.;
   vec3 a=(nearTransform*vec4(pos+n*.095,1.)).xyz*.5+.5;
   float edge=max(abs(a.x-.5),abs(a.y-.5));
   float sn=1.;
   if(edge<.498 && a.z>0. && a.z<1.){
    sn=checkShadow(shadowNear,a,texel.x,.000087);
    if(edge<.447)return sn;
   }
   vec3 b=(farTransform*vec4(pos+n*.67,1.)).xyz*.5+.5;
   if(max(abs(b.x-.5),abs(b.y-.5))>=.498)return 1.;
   float sf=checkShadow(shadowFar,b,texel.y,.00024);
   return mix(sn,sf,smoothstep(.447,.495,edge));
 }
 vec3 illuminate(vec3 c, vec3 pos,vec3 n,float ao,float vis){
  float ndl=max(0.,dot(sun,n));
  vec3 bounce=vec3(.46,.554,.677)*(.814+.186*n.y);
  bounce+=vec3(.065,.055,.046)*(1.-max(n.y,0.));
  float twilight=1.-smoothstep(.025,.318,sun.y);
  bounce*=mix(vec3(1.),vec3(.546,.594,.713),twilight);
  vec3 key=mix(vec3(1.05,.972,.829),vec3(1.311,.674,.271),twilight);
  vec3 lit=bounce*ao+key*ndl*vis*daylight;
  return c*sqrt(lit)*1.09;
 }
 vec3 finish(vec3 c,vec3 p){
  vec3 delta=p-cameraPosition;
  float dist=length(delta);
  float haze=1.-exp(-max(dist-12.,0.)*(.000169+.000000019*dist));
  if(cameraAltitude<45.&&dist>105.){
   float outside=smoothstep(0.,260.,distFromCore(p.xz));
   haze+=(1.-haze)*outside*.28*(1.-smoothstep(8.,45.,cameraAltitude))*smoothstep(105.,540.,dist);
  }
  vec3 dir=delta/max(.01,dist);
  vec3 air=mix(vec3(.675,.771,.877),vec3(.94,.867,.764),pow(max(dot(dir,sun),.0),5.));
  float t=1.-smoothstep(.018,.325,sun.y);
  air=mix(air,mix(vec3(.61,.612,.674),vec3(1.0,.694,.447),pow(max(0.,dot(dir,sun)),4.)),t);
  c=mix(c,air,haze);
  c+=(hash(gl_FragCoord.xy)-.5)/258.;
  return min(c,vec3(1.));
 }
 vec3 overhead(vec2 xz){
  return texture2D(outerMap,(xz+6144.)/10240.).rgb;
 }
`
export const skyVert=/*glsl*/`
 varying vec3 dir;
 void main(){
  dir=position;
  gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(dir,1.)).xyww;
 }`
export const skyFrag=common+/*glsl*/`
 varying vec3 dir;
 void main(){gl_FragColor=vec4(skyColor(normalize(dir)),1.);}`

class Cascade{
 cam:T.OrthographicCamera
 target:T.WebGLRenderTarget
 matrix=new T.Matrix4()
 constructor(public resolution:number,public span:number,public depth:number){
  const d=span*.5
  this.cam=new T.OrthographicCamera(-d,d,d,-d,1,depth)
  this.cam.layers.set(1)
  this.target=new T.WebGLRenderTarget(resolution,resolution,{depthTexture:new T.DepthTexture(resolution,resolution,T.UnsignedIntType),generateMipmaps:false})
  this.target.depthTexture!.minFilter=T.NearestFilter
  this.target.depthTexture!.magFilter=T.NearestFilter
 }
 render(r:T.WebGLRenderer,scene:T.Scene,at:T.Vector3){
  this.cam.position.copy(at).addScaledVector(sun,this.depth*.55)
  this.cam.lookAt(at);this.cam.updateMatrixWorld()
  this.matrix.multiplyMatrices(this.cam.projectionMatrix,this.cam.matrixWorldInverse)
  r.setRenderTarget(this.target);r.clear();r.render(scene,this.cam);r.setRenderTarget(null)
 }
}
export class Lighting {
 near=new Cascade(touch?1536:3072,228,1250)
 far=new Cascade(touch?2048:4096,4680,7200)
 last=new T.Vector3(10000,0,0)
 dirty=true
 depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 uniforms:Uniforms={
  coreDist:un(null),cameraAltitude:un(2),sun:un(sun),skyTex:un(null),outerMap:un(null),shadowNear:un(this.near.target.depthTexture),shadowFar:un(this.far.target.depthTexture),
  nearTransform:un(this.near.matrix),farTransform:un(this.far.matrix),texel:un(new T.Vector2(1/this.near.resolution,1/this.far.resolution)),
  uDusk:un(0),uTime:un(0),probe:un(0),quality:un(touch?.72:1),shadeOn:un(0),daylight:un(1),localMinute:un(defaultMinute),
  envTex:un(null),probeCenter:un(new T.Vector3(0,0,0)),reflectOn:un(0)
 }
 minute=defaultMinute
 aligned=false
 scrubbing=false
 private lastFar=-Infinity
 private lastNear=-Infinity
 setMinute(time:number,align=false){
  if(!Number.isFinite(time))return
  this.minute=T.MathUtils.clamp(time,firstMinute,lastMinute)
  sun.copy(sunAt(this.minute/60))
  // The named sunrise is a composed light study. Retain the solar elevation
  // and turn only its azimuth onto the Fulton corridor. NYC time, the live
  // slider and photography runs continue using the December solar curve.
  this.aligned=align&&this.minute===455
  if(this.aligned){
   const radius=Math.hypot(sun.x,sun.z)
   sun.set(radius*Math.sin(fultonBearing*rad),sun.y,-radius*Math.cos(fultonBearing*rad))
  }
  this.uniforms.localMinute.value=this.minute
  this.uniforms.uDusk.value=1-T.MathUtils.smoothstep(sun.y,.03,.17)
  this.uniforms.daylight.value=.72+.28*T.MathUtils.smoothstep(sun.y,.042,.298)
  this.dirty=true
 }
 async load(){
  const u=this.uniforms
  const core=binary('coredist').then(pixels=>{
   if(pixels.length!==512*512)throw Error('Unexpected boundary distance dimensions')
   const tex=new T.DataTexture(pixels,512,512,T.RedFormat)
   tex.magFilter=tex.minFilter=T.LinearFilter
   tex.generateMipmaps=false;tex.needsUpdate=true
   u.coreDist.value=tex
  })
  const skyline=binary('neighbors').then(pixels=>{
   if(pixels.byteLength!==2048**2)throw Error('Unexpected skyline surface size')
   const shade=new T.DataTexture(pixels,2048,2048,T.RedFormat)
   shade.magFilter=shade.minFilter=T.LinearFilter
   shade.needsUpdate=true
   u.cityHeight=un(shade)
  })
  const images=Promise.all([['skyTex','material/sky.webp'],['outerMap','world/outer.webp'],['paving','world/paving.png'],['brick','material/red_brick.jpg'],['road','material/asphalt_02.jpg'],['pave','material/concrete_pavement.jpg'],['grass','material/withered_grass.jpg'],['brickN','material/red_brick_n.jpg'],['roadN','material/asphalt_02_n.jpg'],['paveN','material/concrete_pavement_n.jpg'],['grassN','material/withered_grass_n.jpg']].map(async ([key,path])=>{
   const tex=await texture(path,!['outerMap','skyTex','paving'].includes(key),touch?2:6)
   if(key==='skyTex')tex.wrapS=T.RepeatWrapping
   u[key]=un(tex)
  }))
  await Promise.all([images,skyline,core])
 }
 sky(scene:T.Scene){
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({uniforms:this.uniforms,vertexShader:skyVert,fragmentShader:skyFrag,depthWrite:false,side:T.BackSide}))
  sky.frustumCulled=false;sky.renderOrder=20
  scene.add(sky)
 }
 update(r:T.WebGLRenderer,scene:T.Scene,cam:T.PerspectiveCamera){
  const now=performance.now()
  const far=this.dirty&&(!this.scrubbing||now-this.lastFar>=65)
  const near=far||this.dirty&&now-this.lastNear>=32||this.last.distanceTo(cam.position)>34
  if(!near)return
  const before=scene.overrideMaterial
  scene.overrideMaterial=this.depth
  try{
   if(far){
    this.lastFar=now;this.far.render(r,scene,new T.Vector3(-260,42,-320))
    this.dirty=false
   }
   this.lastNear=now;this.last.copy(cam.position)
   this.near.render(r,scene,this.last)
   this.uniforms.shadeOn.value=1
  }finally{scene.overrideMaterial=before}
 }
}
