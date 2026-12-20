import * as T from 'three'
import {touch} from './data'
import {random} from './kit'
import type {Lighting} from './light'
import type {Canopy} from './trees'

export type WeatherMode='winter'|'snow'|'fog'|'june'

// Two overlapping volumes keep flakes close enough to catch the light on a
// narrow street, with a finer veil beyond them over the river. Wrap in world
// space so walking and turning reveal parallax even with motion switched off.
const vertexShader=/*glsl*/`
 uniform float elapsed,viewportHeight;
 varying vec2 flake;
 void main(){
  if(viewportHeight<=0.){
   gl_Position=vec4(2.,2.,2.,1.);
   gl_PointSize=1.;
   return;
  }
  float span=position.x<.5?17.:52.;
  float seed=fract(position.y*143.37+position.z*7.37);
  float phase=position.x*171.8+elapsed*(1.18+seed*.92);
  float gust=elapsed*.67+position.z*6.28;
  vec3 drift=vec3(elapsed*(.34+.19*seed)+sin(gust)*.51+sin(phase)*.13,
                  -elapsed*(.63+.68*seed)+sin(phase*.71)*.067,
                  elapsed*.16+cos(gust)*.32+cos(phase*.94)*.18);
  vec3 offset=mod(fract(position*vec3(2.,1.,1.))*span+drift-cameraPosition+span*.5,span)-span*.5;
  vec3 eye=mat3(viewMatrix)*offset;
  float d=length(offset);
  float fade=smoothstep(.48,1.75,d)*(1.-smoothstep(.32,.50,d/span));
  float px=viewportHeight*projectionMatrix[1][1]*.5/max(1.,-eye.z);
  float size=(.024+.026*seed)*px;
  float flutter=.86+.14*sin(phase);
  flake=vec2(fade*flutter*mix(.41,.94,smoothstep(.4,3.,size)),flutter);
  gl_PointSize=clamp(size*flutter+1.38,1.7,16.);
  gl_Position=fade<.01?vec4(2.,2.,2.,1.):projectionMatrix*vec4(eye,1.);
 }`
const fragmentShader=/*glsl*/`
 uniform float uDusk,uNight;
 varying vec2 flake;
 void main(){
  vec2 p=(gl_PointCoord-.5)*vec2(2./flake.y,2.);
  float alpha=1.-smoothstep(.015,.94,dot(p,p));
  vec3 ice=mix(vec3(.965,.985,1.),vec3(.88,.88,.95),uDusk);
  gl_FragColor=vec4(ice*(1.-.29*uNight),alpha*flake.x);
 }`

export class Weather{
 readonly group=new T.Group()
 private current:WeatherMode='winter'
 private elapsed={value:0}
 private eye?:T.PerspectiveCamera
 constructor(private light:Lighting,private canopy:Canopy,private invalidate:()=>void){
  this.group.name='First snow'
  this.group.visible=false
 }
 get mode(){return this.current}
 set(mode:WeatherMode){
  if(mode===this.current)return
  if(mode==='snow'&&!this.group.children.length)this.createSnow()
  if(mode==='june'||this.current==='june')this.canopy.setSummer(mode==='june')
  const u=this.light.uniforms
  u.uSnow.value=Number(mode==='snow')
  u.uFog.value=Number(mode==='fog')
  u.uSummer.value=Number(mode==='june')
  this.group.visible=mode==='snow'
  this.current=mode
  this.invalidate()
 }
 update(camera:T.PerspectiveCamera,dt:number,animate:boolean){
  if(this.current!=='snow')return false
  this.eye=camera
  if(animate)this.elapsed.value+=dt
  return animate
 }
 private createSnow(){
  const rng=random(1226),seeds=new Float32Array((touch?3900:6800)*3)
  for(let i=0;i<seeds.length;i++)seeds[i]=rng()
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(seeds,3))
  const {uDusk,uNight}=this.light.uniforms
  const viewportHeight={value:0},viewport=new T.Vector4()
  const material=new T.ShaderMaterial({
   uniforms:{elapsed:this.elapsed,viewportHeight,uDusk,uNight},
   transparent:true,depthWrite:false,vertexShader,fragmentShader
  })
  const flakes=new T.Points(geometry,material)
  flakes.name='Drifting snow'
  flakes.frustumCulled=false
  flakes.renderOrder=12
  // Keep local particles out of the river mirror and the six cached probe faces.
  flakes.onBeforeRender=(r,scene,camera)=>{
   viewportHeight.value=camera===this.eye?r.getCurrentViewport(viewport).w:0
  }
  this.group.add(flakes)
 }
}
