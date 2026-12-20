import * as T from 'three'
import {touch} from './data'
import {un} from './light'
const vertexShader=/*glsl*/`
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const depth=/*glsl*/`
 varying vec2 st;
 uniform sampler2D depthTex;
 uniform vec4 projection;
 float depth(vec2 p){
  float raw=texture2D(depthTex,p).x;
  return projection.z/(projection.w-raw);
 }
 vec3 eye(vec2 p){return vec3((p*2.-1.)*projection.xy,-1.)*depth(p);}
`
const ambient=depth+/*glsl*/`
 uniform vec2 pixel;
 void main(){
   // Round to the actual resolved depth samples before reconstructing positions.
   // The AO pass can run at an arbitrary fraction of the scene buffer width.
   vec2 uv=(floor(st/pixel)+.5)*pixel;
   vec3 c=eye(uv);
   float d=-c.z;
   if(d>980.){gl_FragColor=vec4(1.);return;}
   vec3 l=c-eye(uv-vec2(pixel.x,0.)), r0=eye(uv+vec2(pixel.x,0.))-c;
   vec3 b=c-eye(uv-vec2(0.,pixel.y)), t=eye(uv+vec2(0.,pixel.y))-c;
   vec3 normal=normalize(cross(abs(l.z)<abs(r0.z)?l:r0,abs(b.z)<abs(t.z)?b:t));
   float radius=clamp(.95+d*.055,1.02,25.);
   float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec2 vec=vec2(cos(angle),sin(angle));
   vec2 r=min(vec2(.076),.52*radius/(projection.xy*d));
   float occ=0.;
   for(int i=0;i<SAMPLES;i++){
    float scale=(float(i)+.77)/float(SAMPLES);
    vec2 p=uv+vec*(r*scale*scale+1.68*pixel);
    p=(floor(p/pixel)+.5)*pixel;
    vec3 delta=eye(p)-c;
    float dist=length(delta);
    float horiz=dot(normal,delta)/max(dist,.00025);
    float weight=1.-smoothstep(.16,1.,dist/radius);
    occ+=max(0.,horiz-.065)*weight*step(.0001*d,dist);
    vec=mat2(-.73737,.67549,-.67549,-.73737)*vec;
   }
   gl_FragColor=vec4(vec3(1.-clamp(occ*2.38/float(SAMPLES),0.,.61)),1.);
 }
`
// Two separable, half-size passes. Threshold the source before averaging
// so a single lamp contributes, but a whole pale sky does not turn white.
const halation=/*glsl*/`
 varying vec2 st;
 uniform sampler2D src;
 uniform vec2 axis;
 uniform bool extract;
 vec3 bright(vec2 uv){
  vec3 c=texture2D(src,uv).rgb;
  if(!extract)return c;
  return c*smoothstep(.662,.987,max(c.r,c.b)*.69+c.g*.31);
 }
 void main(){
  vec3 glow=bright(st)*.203;
  for(int i=1;i<=4;i++){
    float v=float(i);
    float w=.203*exp(-v*v*.125);
    glow+=w*(bright(st+axis*v)+bright(st-axis*v));
  }
  gl_FragColor=vec4(glow,1.);
 }
`
const composite=depth+/*glsl*/`
 uniform sampler2D shade;
 uniform sampler2D src;
 uniform vec2 pixel;
 uniform bool fxaa;
 uniform float uFog;
 #ifdef BLOOM
 uniform sampler2D halo;
 uniform float dusk;
 #endif
 float lum(vec2 offset){
  return dot(texture2D(src,st+offset*pixel).rgb,vec3(.299,.587,.114));
 }
 // Estimate the edge tangent from four diagonal samples, then blend along it.
 // Limit the search to three pixels so lettering and overhead wires stay sharp.
 vec3 soften(vec3 rgb){
  float mid=dot(rgb,vec3(.299,.587,.114));
  float nw=lum(vec2(-1.,1.)),ne=lum(vec2(1.,1.));
  float sw=lum(vec2(-1.,-1.)),se=lum(vec2(1.,-1.));
  float low=min(mid,min(min(nw,ne),min(sw,se)));
  float high=max(mid,max(max(nw,ne),max(sw,se)));
  if(high-low<max(.048,.145*high))return rgb;
  vec2 tangent=vec2(sw+se-nw-ne,nw+sw-ne-se);
  float damping=max(.0078,(nw+ne+sw+se)*.03125);
  tangent=clamp(tangent/(min(abs(tangent.x),abs(tangent.y))+damping),-3.,3.)*pixel;
  vec3 inner=.5*(texture2D(src,st-tangent/6.).rgb+texture2D(src,st+tangent/6.).rgb);
  vec3 edge=.5*inner+.25*(texture2D(src,st-tangent*.5).rgb+texture2D(src,st+tangent*.5).rgb);
  float l=dot(edge,vec3(.299,.587,.114));
  return mix(rgb,l<low||l>high?inner:edge,.78);
 }
 void main(){
  vec3 rgb=texture2D(src,st).rgb;
  if(fxaa)rgb=soften(rgb);
  float center=depth(st);
  float ao=texture2D(shade,st).r*2.;
  float sum=2.;
  for(int i=0;i<8;i++){
   float angle=6.283185*float(i)/8.;
   vec2 p=st+vec2(cos(angle),sin(angle))*pixel*1.55;
   float w=1.-smoothstep(.009,.05,abs(depth(p)-center)/max(.1,center));
   sum+=w;ao+=texture2D(shade,p).r*w;
  }
  ao/=sum;
  // Suppress post-process contact shadows behind the river fog.
  ao=mix(ao,1.,uFog*smoothstep(35.,310.,center));
  float close=1.-smoothstep(450.,1080.,center);
  rgb*=mix(vec3(1.),vec3(.98,.995,1.02)*ao+vec3(.02,.005,-.02),close);
  #ifdef BLOOM
   if(dusk>.001){
    vec3 light=texture2D(halo,st).rgb;
    rgb+=dusk*(1.-rgb)*light*.381;
   }
  #endif
  // Restrained shoulder and cool shadow response on an sRGB display.
  rgb=(rgb-.40)*1.039+.40;
  rgb=.946*rgb+.044*rgb*rgb+.018;
  rgb+=vec3(-.006,.002,.011)*(1.-smoothstep(.02,.56,rgb.b));
  rgb=vec3(1.)-pow(max(vec3(.0),1.-rgb*.89),vec3(1.136));
  rgb*=1.-.062*dot(st-.5,st-.5);
  gl_FragColor=vec4(rgb,1.);
 }
`
export class Optics {
 scene=new T.Scene()
 cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 color=new T.WebGLRenderTarget(2,2,{depthTexture:new T.DepthTexture(2,2),samples:touch?0:4})
 ao=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 private bloom=touch?null:{
  x:new T.WebGLRenderTarget(2,2,{depthBuffer:false}),
  y:new T.WebGLRenderTarget(2,2,{depthBuffer:false}),
  blur:new T.ShaderMaterial({uniforms:{src:un(null),axis:un(new T.Vector2()),extract:un(true)},depthTest:false,depthWrite:false,vertexShader,fragmentShader:halation})
 }
 proj=new T.Vector4()
 step=new T.Vector2()
 shade=new T.ShaderMaterial({uniforms:{projection:un(this.proj),pixel:un(this.step),depthTex:un(this.color.depthTexture)},defines:{SAMPLES:touch?10:18},depthTest:false,depthWrite:false,vertexShader,fragmentShader:ambient})
 finish=new T.ShaderMaterial({uniforms:{fxaa:un(false),projection:un(this.proj),pixel:un(this.step),depthTex:un(this.color.depthTexture),src:un(this.color.texture),shade:un(this.ao.texture)},depthTest:false,depthWrite:false,vertexShader,fragmentShader:composite})
 surface=new T.Mesh(new T.PlaneGeometry(2,2),this.shade)
 on=true
 constructor(private dusk:T.IUniform=un(0),fog:T.IUniform=un(0)){
  this.finish.uniforms.uFog=fog
  if(this.bloom){
   this.finish.defines.BLOOM=1
   this.finish.uniforms.halo=un(this.bloom.y.texture)
   this.finish.uniforms.dusk=dusk
  }
  this.scene.add(this.surface)
 }
 render(r:T.WebGLRenderer,world:T.Scene,camera:T.PerspectiveCamera,scale=1){
  this.finish.uniforms.fxaa.value=touch&&this.color.samples===0&&scale>=.75
  if(!this.on){r.render(world,camera);return}
  const {width:w,height:h}=r.domElement
  if(this.color.width!==w||this.color.height!==h){
   this.color.setSize(w,h);this.ao.setSize(Math.ceil(w*.62),Math.ceil(h*.62))
   this.step.set(1/w,1/h)
  }
  const m=camera.projectionMatrix.elements,n=camera.near,f=camera.far
  this.proj.set(1/m[0],1/m[5],n*f/(f-n),f/(f-n))
  r.setRenderTarget(this.color);r.render(world,camera)
  this.surface.material=this.shade
  r.setRenderTarget(this.ao);r.render(this.scene,this.cam)
  if(this.bloom&&this.dusk.value>.001){
   const {x,y,blur}=this.bloom
   x.setSize(Math.ceil(w/2),Math.ceil(h/2));y.setSize(x.width,x.height)
   this.surface.material=blur
   blur.uniforms.extract.value=true
   blur.uniforms.src.value=this.color.texture
   blur.uniforms.axis.value.set(1/x.width,0)
   r.setRenderTarget(x);r.render(this.scene,this.cam)
   blur.uniforms.extract.value=false
   blur.uniforms.src.value=x.texture
   blur.uniforms.axis.value.set(0,1/x.height)
   r.setRenderTarget(y);r.render(this.scene,this.cam)
  }
  this.surface.material=this.finish
  r.setRenderTarget(null);r.render(this.scene,this.cam)
 }
}
