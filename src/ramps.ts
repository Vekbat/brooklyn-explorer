import * as T from 'three'
import {type Kit, type Finishes} from './kit'

// Id, curb projection, unit tangent, width (m), warning panel present on the survey.
export type Ramp=[number,number,number,number,number,number,number]
import {common} from './light'

const vs=/*glsl*/`
 attribute vec4 face;
 varying vec4 detail;
 varying vec3 wp;
 varying vec3 wn;
 void main(){
  wp=position;wn=normal;detail=face;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`
const fs=common+/*glsl*/`
 varying vec4 detail;
 varying vec3 wp;
 varying vec3 wn;
 void main(){
   float dist=distance(cameraPosition,wp);
   vec2 st=detail.xy;
   float edge=detail.z*.5-abs(st.x);
   float age=fract(abs(detail.w)*.378967);
   vec3 c=mix(vec3(.612,.588,.531),vec3(.737,.721,.691),age);
   float screen=max(length(dFdx(st)),length(dFdy(st)));
   float patternDetail=1.-smoothstep(.005,.067,screen);
   float joints=min(min(abs(edge),abs(st.y-1.19)),abs(st.y-.082));
   float margins=min(abs(edge-.058),min(abs(st.y-.149),abs(st.y-.766)));
   bool panel=edge>.058&&st.y>.149&&st.y<.766&&detail.w>0.;
   vec3 rib=vec3(0.);
   if(panel){
    // A cast panel with highlighted truncated domes. Suppress subpixel pattern aliasing.
    vec2 v=(fract(st/.055)-.5)*.055;
    float radius=length(v);
    float relief=patternDetail*(1.-smoothstep(.012,.014+screen*.33,radius));
    float cap=smoothstep(.005,.009,radius)*relief;
    c=mix(vec3(.424,.171,.133),vec3(.623,.217,.161),age);
    float seam=abs(fract((st.x+detail.z*.5)/.607)-.5)*.607;
    c*=1.-.29*(1.-smoothstep(.001,.005+screen,seam))*patternDetail;
    c+=.079*relief+.084*cap*dot(vec2(.75,.63),v*72.);
    rib=vec3(v.x,0.,v.y)*cap*23.;
    joints=min(joints,margins);
   }else{
    if(edge<0.)c*=.912;
    if(st.y<.082)c*=.809;
    float broom=sin(st.y*546.+valueNoise(st)*1.8);
    c+=.017*broom*patternDetail;
   }
   c*=(1.-.4*(1.-smoothstep(.002,.015+screen,joints))*patternDetail);
   c+=vec3((valueNoise(wp.xz*17.)-.5)*.081+(valueNoise(wp.xz*2.47)-.5)*.044);
   vec3 n=normalize(wn+rib);
   vec3 lit=illuminate(c,wp,n,.946,visibility(wp,wn));
   gl_FragColor=vec4(finish(lit,wp),1.);
 }`
const shared=new WeakMap<Finishes,T.Material>()
export function curbCuts(k:Kit,ramps:Ramp[]){
 if(!ramps.length)return
 let mat=shared.get(k.palette)
 if(!mat){
  mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:k.palette.lights,polygonOffset:true,polygonOffsetUnits:-1.5,polygonOffsetFactor:-1.15})
  shared.set(k.palette,mat)
 }
 const p:number[]=[],attribute:number[]=[],indices:number[]=[]
 for(const [id,x,z,a,b,width,warning] of ramps){
  const left=width*.5
  // The 2 m DEM smooths away the true lip. Blend the curb ends into the
  // ramp throat and follow the sidewalk grade without a step in the camera.
  const sample=(u:number,v:number,rise:number)=>{
   const xx=x+u*a-v*b,zz=z+u*b+v*a
   p.push(xx,k.terrain.at(xx,zz)+rise,zz)
   attribute.push(u,v,width,warning?1+id%79:-1-id%79)
  }
  const n=p.length/3
  const depths=[-.066,.15,.43,.755,1.09,1.401]
  for(const v of depths){
   const rise=.019+Math.min(.021,v*.03)
   const extension=Math.max(.055,.35*(1-v/1.42))
   const tip=.026+.056*Math.max(0,1-v*1.04)
   sample(-left-extension,v,tip)
   sample(-left,v,rise);sample(-left*.5,v,rise);sample(0,v,rise);sample(left*.5,v,rise);sample(left,v,rise)
   sample(left+extension,v,tip)
  }
  for(let j=0;j<depths.length-1;j++)for(let i=0;i<6;i++){
   const q=n+j*7+i
   indices.push(q,q+7,q+1,q+1,q+7,q+8)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('face',new T.Float32BufferAttribute(attribute,4))
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
 const mesh=new T.Mesh(g,mat)
 mesh.name='Pedestrian ramps and warning panels'
 k.group.add(mesh)
}
