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
export const defaultMinute=790,firstMinute=450,lastMinute=1110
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
 uniform sampler2D lampMap;
 uniform float uNight;
 uniform float uFog;
 uniform float uSnow;
 uniform float uSummer;
 uniform float cameraAltitude;
 float distFromCore(vec2 xz){
  // R8 stores 2 metres per code, saturated past 510 metres.
  vec2 st=(xz+vec2(3328.,3968.))/vec2(6240.,5760.);
  if(any(greaterThan(abs(st-.5),vec2(.5))))return 510.;
  return texture2D(coreDist,st).r*510.;
 }
 vec3 fringeStone(vec3 c,float outside){
  float gray=dot(c,vec3(.25,.60,.15));
  return mix(c,vec3(.479,.463,.424)+(gray-.42)*.41,outside*.94);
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
 // Low sun scatter transitions from apricot to violet to city glow.
 // Use the same aerosol colour at the horizon, on roofs and in reflections.
 vec3 airLight(float forward){
   float side=pow(forward,5.);
   vec3 day=mix(vec3(.727,.806,.876),vec3(.992,.901,.784),side);
   vec3 gold=mix(vec3(.716,.679,.713),vec3(1.,.677,.415),side);
   vec3 dust=mix(day,gold,1.-smoothstep(.018,.325,sun.y));
   vec3 eve=mix(vec3(.281,.343,.535),vec3(.975,.483,.345),side);
   dust=mix(dust,eve,smoothstep(.0,.095,-sun.y));
   return mix(dust,vec3(.135,.164,.258)+vec3(.103,.048,.027)*side,smoothstep(.24,1.,uNight));
 }
 vec3 skyColor(vec3 d){
   float up=sat(d.y);
   float az=atan(d.x,d.z)-atan(sun.x,sun.z);
   float v=asin(up)/PI*2.;
   vec2 uv=vec2(.8069+az/(2.*PI),clamp(.815-v*.81,.005,.814));
   vec3 sky=textureLod(skyTex,uv,0.).rgb*vec3(.952,1.057,1.132);
   float forward=sat(dot(d,sun));
   float low=1.-smoothstep(.018,.326,sun.y);
   float sunlit=smoothstep(-.045,.002,sun.y);
   vec3 air=airLight(forward);
   sky*=mix(vec3(1.),vec3(.72,.774,.902),low);
   sky=mix(sky,vec3(.093,.179,.372),smoothstep(.002,.112,-sun.y));
   sky=mix(sky,vec3(.022,.047,.105),smoothstep(.21,.99,uNight));
   sky=mix(air,sky,smoothstep(.002,.46-.19*uNight,up));
   // Map ice clouds onto a dome. A plane at grazing incidence stretches
   // every wisp into the same vanishing point when looking across the river.
   if(up>.02){
    vec2 dome=d.xz/(1.+up);
    vec2 p=mat2(.8,-.6,.6,.8)*dome*vec2(6.7,7.44)+vec2(21.7,9.27);
    p.x+=uTime*.009;
    float veil=valueNoise(p);
    float filament=valueNoise((mat2(.6,.8,-.8,.6)*p)*vec2(2.23,3.98)+veil*1.28);
    float w=.64*veil+.36*filament;
    if(quality>.8)w+=.113*(valueNoise(p*vec2(6.4,15.63)+filament)-.5);
    float alpha=smoothstep(.456,.77,w)*smoothstep(.02,.24,up);
    vec3 cirrus=mix(vec3(.965,.967,.963),vec3(.965,.68,.55),low);
    cirrus=mix(cirrus,vec3(.129,.148,.244),smoothstep(.0,.69,uNight));
    sky=mix(sky,cirrus,alpha*(.36-.14*uNight));
   }
   float glare=.159*pow(forward,92.)+.283*pow(forward,1040.)+.747*pow(forward,9600.);
   sky+=vec3(1.,.878,.615)*glare*sunlit;
   float storm=max(uSnow*.75,uFog*.45);
   return mix(sky,mix(air,vec3(.691,.747,.813),.53*(1.-uNight)),storm);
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
   if(sun.y<=-.012)return 0.;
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
 // One texel covers two metres. The ground glow decays above the
 // fixtures rather than projecting stretched columns up the skyscrapers.
 float lamplight(vec3 p, float height){
   vec2 uv=(p.xz+vec2(2304.,3968.))/vec2(4992.,5760.);
   if(uDusk<=0.||height>17.||any(greaterThan(abs(uv-.5),vec2(.5))))return 0.;
   return texture2D(lampMap,uv).r*uDusk*(1.-smoothstep(6.,17.,height));
 }
 vec3 pavementLight(vec3 p){
   return vec3(.592,.357,.161)*lamplight(p,0.);
 }
 vec3 pavementLight(vec3 p,vec3 albedo){
   // Preserve the colour and grain of asphalt, pavers and painted markings.
   return pavementLight(p)*albedo*1.44;
 }
 vec3 illuminate(vec3 c, vec3 pos,vec3 n,float ao,float vis){
  float ndl=max(0.,dot(sun,n));
  vec3 bounce=vec3(.317,.393,.512)*(.811+.189*n.y);
  bounce+=vec3(.046,.038,.032)*(1.-max(n.y,0.));
  float twilight=1.-smoothstep(.025,.318,sun.y);
  bounce*=mix(vec3(1.),vec3(.624,.662,.785),twilight);
  bounce=mix(bounce,vec3(.034,.054,.109)*(.82+.18*n.y),sqrt(uNight));
  vec3 key=mix(vec3(1.55,1.427,1.187),vec3(1.692,.848,.369),twilight);
  float cloud=max(.68*uSnow,.4*uFog);
  vec3 lit=bounce*(1.+cloud*.33)*ao+key*ndl*vis*daylight*(1.-cloud);
  if(uSnow>0.&&n.y>.38){
    float dust=smoothstep(.38,.955,n.y)*(.74+.24*valueNoise(pos.xz*.255));
    c=mix(c,vec3(.834,.87,.912),dust*uSnow);
  }
  return c*sqrt(lit)*1.071;
 }
 vec3 finish(vec3 c,vec3 p){
  vec3 delta=p-cameraPosition;
  float dist=length(delta);
  vec3 dir=delta/max(.01,dist);
  vec3 air=airLight(sat(dot(dir,sun)));
  float mist=exp(-max(0.,p.y-12.)*.017);
  float haze=1.-exp(-max(dist-14.,0.)*(.000131+.000000027*dist));
  if(dist>90.){
   float outside=smoothstep(0.,420.,distFromCore(p.xz));
   float edge=outside*mix(.065,.392,mist)*smoothstep(90.,570.,dist);
   // From above, ease the survey-edge veil into the longer atmospheric
   // falloff over open water. Keep the masked terrain and river fog intact.
   float waterView=smoothstep(62.,380.,cameraAltitude)*(1.-smoothstep(-1.,2.,p.y));
   edge=mix(edge,.234*smoothstep(480.,3310.,dist),waterView);
   haze+=(1.-haze)*edge;
  }
  float weather=uSnow*.00088;
  if(uFog>.0){
    // Break up the top of the fog bank in world space. Keep the river
    // and lower floors in mist while the bridge towers catch clear light.
    float bank=valueNoise(p.xz*.009)*23.+valueNoise(p.xz*.026)*8.;
    float low=1.-smoothstep(3.,49.,p.y+15.-bank);
    weather+=uFog*(.00056+.00146*mist+.0063*low);
  }
  haze=1.-(1.-haze)*exp(-weather*max(dist-4.,0.));
  // Fade the inland backdrop first. Preserve the real harbour skyline
  // and Liberty to the west, and the Midtown silhouette to the north.
  float inland=smoothstep(-.34,.39,max(dir.x,dir.z)+min(dir.x,dir.z)*.68);
  haze=mix(haze,1.,smoothstep(2760.,mix(8900.,5140.,inland),dist));
  c=mix(c,air,haze);
  c+=(hash(gl_FragCoord.xy)-.5)/258.;
  return clamp(c,vec3(0.),vec3(1.));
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
  lampMap:un(null),railHead:un(-2000),uNight:un(0),uSnow:un(0),uSummer:un(0),uFog:un(0),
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
  this.uniforms.uNight.value=T.MathUtils.smoothstep(-sun.y,0,.208)
  this.uniforms.daylight.value=T.MathUtils.smoothstep(sun.y,-.012,.004)*(.72+.28*T.MathUtils.smoothstep(sun.y,.042,.298))
  this.dirty=true
 }
 async load(){
  const u=this.uniforms
  const core=Promise.all([binary('coredist'),binary('wburg-coredist'),binary('east-coredist')]).then(([base,north,east])=>{
   if(base.length!==512*512||north.length!==256*416||east.length!==356*440)throw Error('Unexpected boundary distance dimensions')
   // Distance to a union is the nearer of the distances. The rasters
   // share 10 m pixel centres and 2 m codes so this needs no resampling.
   const pixels=new Uint8Array(624*576).fill(255)
   for(let j=0;j<512;j++)pixels.set(base.subarray(j*512,(j+1)*512),(j+64)*624)
   for(let j=0;j<416;j++)for(let i=0;i<256;i++){
    const k=368+i+624*j
    pixels[k]=Math.min(pixels[k],north[i+j*256])
   }
   for(let j=0;j<440;j++)for(let i=0;i<356;i++){
    const k=268+i+624*(136+j)
    pixels[k]=Math.min(pixels[k],east[i+j*356])
   }
   const tex=new T.DataTexture(pixels,624,576,T.RedFormat)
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
  // The sun contributes zero below the horizon. Avoid both depth passes
  // until it returns, even when street detail changes during a ride.
  if(sun.y<=-.012){
   this.uniforms.shadeOn.value=0
   this.dirty=false
   return
  }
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
