import * as T from 'three'
import {touch} from './data'
import {un,Uniforms} from './light'

export const river=/*glsl*/`
 uniform sampler2D reflectedCity;
 uniform mat4 shoreMatrix;
 uniform float shoreActive;
 vec3 water(vec3 p){
  vec3 d=normalize(p-cameraPosition);
  // Join the horizon plane and the tiled river on one analytic water
  // plane. The overlapping grid skirts must not make the waves jump.
  if(d.y<-.0001&&p.y<=-1.59)p=cameraPosition+d*((-1.60-cameraPosition.y)/d.y);
  // A smooth wind field with three bands of capillary waves, in metres.
  float range=distance(cameraPosition,p);
  vec2 uv=mat2(.88,.475,-.475,.88)*p.xz;
  // The footprint along a grazing ray is much longer than across it.
  // Filter every band before its wavelength drops below a screen pixel.
  float span=max(fwidth(uv.x)*.3,fwidth(uv.y));
  float swell=(1.-smoothstep(.4,2.4,span))*(1.-smoothstep(790.,2300.,range));
  float chop=(1.-smoothstep(.12,.69,span))*(1.-smoothstep(145.,720.,range));
  float micro=(1.-smoothstep(.042,.224,span))*(1.-smoothstep(58.,280.,range));
  float a=(valueNoise(uv*vec2(.144,.67)+uTime*vec2(.015,.22))-.5)*swell;
  float b=(valueNoise(uv*vec2(.58,2.13)+uTime*vec2(.07,.82))-.5)*chop;
  float c=(valueNoise(uv*vec2(1.61,6.32)-uTime*vec2(.03,.49))-.5)*micro;
  float rolling=valueNoise(uv*vec2(.025,.093)+uTime*vec2(.012,.07))-.5;
  float waves=a*.5+b*.56+c*.49+rolling*.223;
  vec3 n=normalize(vec3(a*.068+b*.09+rolling*.025,1.,waves*.207));
  vec3 v=reflect(d,n);
  float fres=pow(1.-sat(dot(n,-d)),4.);
  float lit=pow(sat(dot(sun,v)),mix(205.,540.,chop));
  float streak=pow(sat(dot(sun,v)),37.);
  float dusk=smoothstep(.01,.96,uDusk);
  vec3 base=mix(vec3(.102,.211,.232),vec3(.174,.171,.24),dusk);
  base=mix(base,vec3(.018,.047,.092),sqrt(uNight))+waves*.074;
  vec3 reflected=skyColor(v);
  if(shoreActive>.5&&probe<.5){
   vec4 clip=shoreMatrix*vec4(p.x,-1.58,p.z,1.);
   vec2 st=clip.xy/clip.w*.5+.5;
   st+=vec2(a*.019+rolling*.008,waves*.061)*(.52+.48*micro);
   float border=1.-smoothstep(.456,.5,max(abs(st.x-.5),abs(st.y-.5)));
   vec3 actual=texture2D(reflectedCity,clamp(st,.003,.997)).rgb;
   reflected=mix(reflected,actual*vec3(.865,.926,.935),border*step(.01,clip.w));
  }
  float k=.065+.56*fres+.12*(1.-sat(-d.y));
  vec3 color=mix(base,reflected,k);
  color+=mix(vec3(1.,.896,.695),vec3(1.,.603,.223),dusk)*
    (lit*(.44+.38*chop)+streak*.084)*smoothstep(-.034,.012,sun.y);
  color+=vec3(.533,.694,.711)*pow(sat(.44+waves),6.)*fres*.5*(1.-.76*uNight);
  return color;
 }`

// The planar pass sees the silhouette reflected at the waterline. The terrain
// itself stays out of the pass, so water never samples its own render target.
export class River{
 target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,type:T.UnsignedByteType})
 camera=new T.PerspectiveCamera()
 matrix=new T.Matrix4()
 previous=new T.Vector3(Infinity,0,0)
 lastDirection=new T.Vector3()
 lastZoom=0;lastUpdate=0
 active=false
 constructor(public u:Uniforms){
  u.reflectedCity=un(null);u.shoreMatrix=un(this.matrix);u.shoreActive=un(0)
 }
 update(renderer:T.WebGLRenderer,scene:T.Scene,cam:T.PerspectiveCamera,terrain:T.Group,now:number){
  const {x,y,z}=cam.position
  const dir=cam.getWorldDirection(new T.Vector3())
  const near=x< -865||z< -1010||y>92
  const sees=near&&(x< -1165||z< -1240||dir.x< -.14||dir.z< -.14||dir.y< -.54)
  const u=this.u
  if(!sees||dir.y>.61){
   this.active=false;u.shoreActive.value=0;return
  }
  const w=touch?480:880,h=touch?380:546
  const scale=Math.min(w/cam.aspect,h)
  const ww=Math.max(64,Math.round(scale*cam.aspect)),hh=Math.round(scale)
  const sameSize=this.target.width===ww&&this.target.height===hh
  if(this.active&&sameSize&&cam.fov===this.lastZoom){
   if(now-this.lastUpdate<(touch?92:43))return
   if(this.previous.distanceToSquared(cam.position)<1.55&&this.lastDirection.dot(dir)>.99993)return
  }
  if(!sameSize)this.target.setSize(ww,hh)
  this.active=true;this.lastUpdate=now;this.lastZoom=cam.fov
  this.previous.copy(cam.position);this.lastDirection.copy(dir)
  const reflect=this.camera
  reflect.position.set(x,-3.16-y,z)
  reflect.up.set(0,-1,0)
  reflect.lookAt(x+dir.x,reflect.position.y-dir.y,z+dir.z)
  reflect.fov=cam.fov+.9;reflect.aspect=cam.aspect
  reflect.near=.6;reflect.far=cam.far
  reflect.updateProjectionMatrix();reflect.updateMatrixWorld()
  this.matrix.multiplyMatrices(reflect.projectionMatrix,reflect.matrixWorldInverse)
  terrain.visible=false
  u.reflectedCity.value=null;u.shoreActive.value=0
  try{
   renderer.setRenderTarget(this.target)
   renderer.render(scene,reflect)
  }finally{
   renderer.setRenderTarget(null);terrain.visible=true
  }
  u.reflectedCity.value=this.target.texture;u.shoreActive.value=1
 }
}
