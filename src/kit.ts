import * as T from 'three'
import {common,Uniforms,un,defaultMinute} from './light'
import {HeightField} from './data'
export type V=[number,number,number]
export type XZ=[number,number]
export type Coating='dusk'|'matte'|'glass'|'metal'|'lit'|'foliage'|'road'|'paint'|'bark'
// Small winter evergreen clusters. A dark low-poly interior remains at range.
// Folded leaves have two pitched laminae and a tapered point on each shoot.
function winterSpray(){
 const r=random(1397),verts:number[]=[],uv:number[]=[]
 const triangle=(a:V,b:V,c:V)=>{
  verts.push(...a,...b,...c,...c,...b,...a)
  for(let i=0;i<6;i++)uv.push(0,0)
 }
 for(let i=0;i<26;i++){
  const a=i*2.399+r()*.5,dx=Math.sin(a),dz=Math.cos(a)
  const low=i%5,side=(.16+low*.081)*(.95+.24*r()),up=.36-low*.129+r()*.12
  const base=-.167+r()*.115,len=.174+r()*.107,width=.059+r()*.049
  const leaf=(u:number,v:number,y:number):V=>[dx*u-dz*v,y,dz*u+dx*v]
  const tail=leaf(side*.21,0,base)
  const mid=leaf(side*.79,0,up)
  const tip=leaf(side+len*.55,(r()-.5)*width,up+len*(.86-low*.194))
  const left=leaf(side*.75,width,up-.044)
  const right=leaf(side*.77,-width,up-.048)
  triangle(tail,left,mid);triangle(mid,left,tip)
  triangle(tail,mid,right);triangle(mid,tip,right)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 return g
}
const instances:Record<string,T.BufferGeometry>={}
const shape=(type:string)=>{
 if(!instances[type]){
  let g:T.BufferGeometry
  if(type==='box')g=new T.BoxGeometry()
  else if(type==='prow'){
   g=new T.BoxGeometry()
   const p=g.getAttribute('position')
   for(let i=0;i<p.count;i++)if(p.getX(i)>0){
    p.setZ(i,p.getZ(i)*.09)
    if(p.getY(i)<0)p.setX(i,.24)
   }
   g.computeVertexNormals()
  }
  else if(type==='rod')g=new T.CylinderGeometry(.5,.5,1,7)
  else if(type==='tube')g=new T.CylinderGeometry(.5,.5,1,24)
  else if(type==='disc')g=new T.CylinderGeometry(.5,.5,1,40)
  else if(type==='frustum')g=new T.CylinderGeometry(.412,.5,1,18)
  else if(type==='taper')g=new T.CylinderGeometry(.228,.5,1,6)
  else if(type==='twig')g=new T.CylinderGeometry(.13,.5,1,4,1,true)
  else if(type==='cone')g=new T.CylinderGeometry(.02,.5,1,16)
  else if(type==='ball')g=new T.SphereGeometry(.5,10,7)
  else if(type==='dome')g=new T.SphereGeometry(.5,48,16,0,Math.PI*2,0,Math.PI/2)
  else if(type==='spray')g=winterSpray()
  else if(type==='hedge')g=new T.IcosahedronGeometry(.5,0)
  else if(type==='ring')g=new T.TorusGeometry(.44,.06,6,18)
  else if(type==='crown')g=new T.CylinderGeometry(.5,.5,1,8)
  else g=new T.BoxGeometry()
  instances[type]=g
 }
 return instances[type]
}
const vert=/*glsl*/`
 varying vec3 wp;
 varying vec3 wn;
 varying vec3 albedo;
 varying vec2 st;
 void main(){
  #ifdef USE_INSTANCING
   wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   mat3 m=mat3(modelMatrix*instanceMatrix);
   vec3 scale=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
   wn=normalize(m*(normal/max(scale,.0000001)));
   albedo=instanceColor;
  #else
   wp=(modelMatrix*vec4(position,1.)).xyz;
   wn=normalize(mat3(modelMatrix)*normal);
   albedo=vec3(1.);
  #endif
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const frag=common+/*glsl*/`
 varying vec3 wp;
 varying vec3 wn;
 varying vec3 albedo;
 varying vec2 st;
 uniform samplerCube envTex;
 uniform vec3 probeCenter;
 uniform float reflectOn;
 #ifdef PAINT
 uniform sampler2DArray paintable;
 // Same page selection and two-row overlap as roadIndex in data.ts.
 vec3 paintUV(vec2 p){
  vec3 uv;
  if(p.x>=2688.&&p.x<4480.&&p.y>=-4224.&&p.y< -128.)uv=vec3(p.y+4224.,min(p.x-2688.,1791.5),3.);
  else if(p.x>=1152.&&p.x<2688.&&p.y>=-4224.&&p.y< -3968.)uv=vec3(min(p.x-1152.,1535.5),max(1792.5,1792.+p.y+4224.),3.);
  else if(p.x>=640.&&p.x<2688.&&p.y>=-3968.&&p.y< -128.)uv=vec3(min(p.y+3968.,3839.5),p.x-640.,2.);
  else if(p.x>=1408.&&p.x<2688.&&p.y>=-128.&&p.y<1664.){
   vec2 e=clamp(p-vec2(1408.,-128.),vec2(.5),vec2(1279.5,1791.5));
   uv=e.x<1056.?vec3(3000.+e.x,e.y,0.):vec3(3841.+e.x-1056.,e.y,2.);
  }
  else if(p.y< -256.)uv=vec3(p.x+2304.,p.y+2303.,0.);
  else uv=vec3(p.x+2304.,p.y+257.,1.);
  return uv/vec3(4096.,2048.,1.);
 }
 #endif
 #ifdef LETTER
 uniform sampler2D lettering;
 #endif
 void main(){
  #ifdef PAINT
   if(texture(paintable,paintUV(wp.xz)).r<.548)discard;
  #endif
  vec3 n=normalize(wn);
  vec3 eye=normalize(cameraPosition-wp);
  vec3 base=abs(albedo);
  float vis=visibility(wp,n);
  float ambient=.94;
  #ifdef LETTER
    vec4 letter=texture2D(lettering,st);
    if(letter.a<.37)discard;
    base=letter.rgb;
  #endif
  #ifdef FOLIAGE
    base*=.67+.35*valueNoise(wp.xz*13.+wp.y*10.)+.2*valueNoise(wp.zy*24.);
    ambient=.77+.21*n.y;
  #endif
  #ifdef BARK
    base*=.68+.38*valueNoise(wp.xz*48.+wp.y)+.25*valueNoise(wp.zy*5.);
  #endif
  #if defined(ROAD) || defined(PAINT)
    base*=.875+.145*valueNoise(wp.xz*14.);
  #endif
  #ifdef MATTE
    float detail=1.-smoothstep(12.,105.,length(cameraPosition-wp));
    // Align grain to each face. The old diagonal projection collapsed on 45° walls.
    vec2 along=abs(n.y)>.85?wp.xz:vec2(dot(wp.xz,normalize(vec2(-n.z,n.x))),wp.y);
    base*=1.+detail*((valueNoise(along*47.)-.5)*.048+(valueNoise(along*4.)-.5)*.025);
  #endif
  vec3 c=illuminate(base,wp,n,ambient,vis);
  #if defined(ROAD) || defined(PAINT)
    c+=pavementLight(wp,base);
  #elif defined(MATTE) || defined(METAL)
    // Pick up the warm pools on stonework, seats and the lower facades.
    // Keep low rooftops and the elevated highway out of the bright pass.
    if(uDusk>0.&&wp.y<37.){
     float wash=lamplight(wp,max(0.,wp.y-22.));
     c+=wash*base*vec3(.59,.378,.178)*(.49+.51*max(0.,n.y));
    }
  #endif
  #ifdef MATTE
    if(albedo.r<0.)c=mix(c,vec3(1.,.792,.51)*(.94+.12*base.g),uDusk*.95);
  #endif
  #ifdef METAL
    float spec=pow(max(dot(reflect(-eye,n),sun),.0),62.);
    c+=vec3(1.,.94,.78)*vis*spec*.49;
    c+=.093*pow(1.-max(0.,dot(eye,n)),3.);
    c+=.052*max(n.y,0.);
  #endif
  #ifdef GLASS
    vec3 r=reflect(-eye,n);
    vec3 color=skyColor(r);
    if(reflectOn>.5&&probe<.5){
      vec3 loc=wp-probeCenter;
      color=mix(color,textureCube(envTex,normalize(r+loc/max(38.,length(loc)*1.6))).rgb,1.-smoothstep(145.,380.,length(loc)));
    }else color*=.46+.54*smoothstep(-.06,.4,r.y);
    float f=pow(1.-sat(dot(n,eye)),4.);
    c=mix(base,color*vec3(.77,.86,.95),.59+f*.34);
    c+=vec3(1.,.96,.83)*vis*pow(sat(dot(r,sun)),310.);
  #endif
  #ifdef LIT
   c=base*1.22;
  #endif
  gl_FragColor=vec4(finish(c,wp),1.);
 }`
export class Finishes {
 readonly lanterns:XZ[]=[]
 sprays:T.InstancedMesh[]=[]
 updateSprays(camera:T.Vector3){
  for(const m of this.sprays){
   const s=m.boundingSphere!
   m.visible=s.center.distanceToSquared(camera)<(s.radius+48)**2
  }
 }
 clocks:((minute:number)=>void)[]=[]
 syncClocks(minute:number){for(const tick of this.clocks)tick(minute)}
 materials=new Map<string,T.ShaderMaterial>()
 constructor(public lights:Uniforms){}
 get(type:Coating){
  if(!this.materials.has(type))this.materials.set(type,new T.ShaderMaterial({
   vertexShader:vert,fragmentShader:frag,uniforms:this.lights,defines:{[type.toUpperCase()]:1},
   polygonOffset:type==='road'||type==='paint',polygonOffsetFactor:-1.1,polygonOffsetUnits:-1
  }))
  return this.materials.get(type)!
 }
}
const up=new T.Vector3(0,1,0),axis=new T.Vector3(),q0=new T.Quaternion(),m0=new T.Matrix4(),pos=new T.Vector3(),size=new T.Vector3(),col=new T.Color()
export class Kit {
 pending=new Map<string,{data:number[],colors:number[],type:string,mat:Coating}>()
 group=new T.Group()
 constructor(public palette:Finishes,public terrain:HeightField){}
 shrub(x:number,y:number,z:number,w:number,h:number,d:number,color:number,angle:number){
  this.put('hedge',x,y-h*.068,z,w*.73,h*.72,d*.73,0x2d3821,'foliage',angle)
  this.put('spray',x,y,z,w,h,d,color,'foliage',angle)
 }
 put(type:string,x:number,y:number,z:number,w:number,h:number,d:number,color:number,mat:Coating='matte',angle:number|T.Quaternion=0){
  if(Math.min(w,h,d)<=0)return
  // Negative red marks a backlit dial or lamp. Keep them in the matte batch.
  const emissive=mat==='dusk'
  if(emissive)mat='matte'
  const key=type+'_'+mat
  let item=this.pending.get(key)
  if(!item){item={data:[],colors:[],type,mat};this.pending.set(key,item)}
  const quat=typeof angle==='number'?q0.setFromAxisAngle(up,angle):angle
  m0.compose(pos.set(x,y,z),quat,size.set(w,h,d))
  item.data.push(...m0.elements)
  col.setHex(color,T.NoColorSpace)
  item.colors.push(emissive?-col.r:col.r,col.g,col.b)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rot=0,m:Coating='matte'){
  this.put('box',x,y,z,w,h,d,c,m,rot)
 }
 pole(x:number,y:number,z:number,d:number,h:number,c:number,m:Coating='metal',form='rod'){
  this.put(form,x,y+h*.5,z,d,h,d,c,m)
 }
 beam(a:V,b:V,d:number,c:number,m:Coating='metal',form='rod',wide=d){
  axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const len=axis.length()
  if(len<.0001)return
  this.put(form,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,wide,len,d,c,m,q0.setFromUnitVectors(up,axis.normalize()))
 }
 face(a:XZ,b:XZ){return new Front(this,a,b)}
 text(f:Front,x:number,y:number,d:number,w:number,h:number,label:string,color:string,bg:string|null=null,font='600 120px Arial',tracking=0,resolution=160){
  const c=document.createElement('canvas');c.height=resolution;c.width=Math.min(2048,Math.max(128,Math.round(resolution*w/h)))
  const ctx=c.getContext('2d')!
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)}
  ctx.fillStyle=color;ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle'
  const scale=resolution/160
  ctx.scale(scale,scale)
  ctx.letterSpacing=tracking+'px'
  ctx.fillText(label,c.width*.5/scale,87,c.width*.95/scale)
  const texture=new T.CanvasTexture(c)
  texture.anisotropy=8
  const mat=new T.ShaderMaterial({uniforms:{...this.palette.lights,lettering:un(texture)},defines:{LETTER:1},vertexShader:vert,fragmentShader:frag})
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  mesh.position.set(...f.at(x,y,d));mesh.rotation.y=f.yaw;mesh.renderOrder=2
  this.group.add(mesh);return mesh
 }
 flush(name:string,shadows=true){
  this.group.name=name
  for(const {type,mat,data,colors} of this.pending.values()){
   const count=colors.length/3
   if(!count)continue
   const mesh=new T.InstancedMesh(shape(type),this.palette.get(mat),count)
   mesh.instanceMatrix.array.set(data)
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3)
   mesh.computeBoundingSphere()
   if(type==='spray')this.palette.sprays.push(mesh)
   else if(shadows&&mat!=='road'&&mat!=='paint'&&mat!=='lit')mesh.layers.enable(1)
   mesh.name=name+' '+type+' '+mat;this.group.add(mesh)
  }
  this.pending.clear()
  return this.group
 }
}
export class Front {
 l:number;dx:number;dz:number;yaw:number
 constructor(public kit:Kit,public a:XZ,public b:XZ){
  this.l=Math.hypot(b[0]-a[0],b[1]-a[1])
  this.dx=(b[0]-a[0])/this.l;this.dz=(b[1]-a[1])/this.l;this.yaw=Math.atan2(-this.dz,this.dx)
 }
 at(u:number,y:number,d=0):V{return [this.a[0]+this.dx*u-this.dz*d,y,this.a[1]+this.dz*u+this.dx*d]}
 xz(u:number,d=0):XZ{return [this.a[0]+this.dx*u-this.dz*d,this.a[1]+this.dz*u+this.dx*d]}
 h(u:number,d=0){return this.kit.terrain.at(...this.xz(u,d))}
 box(u:number,y:number,d:number,w:number,h:number,depth:number,c:number,m:Coating='matte'){
  this.kit.box(...this.at(u,y,d),w,h,depth,c,this.yaw,m)
 }
 tube(u:number,y:number,d:number,dia:number,h:number,c:number,m:Coating='matte',form='tube'){
  const [x,z]=this.xz(u,d);this.kit.pole(x,y,z,dia,h,c,m,form)
 }
 // Register fixed architectural dials with the simulated sun. Retain their
 // matrices between changes so a running viewer has no per-frame clock work.
 hands(x:number,y:number,d:number,r:number,color:number){
  const finish=this.kit.palette
  const arms=new T.InstancedMesh(shape('box'),finish.get('matte'),2)
  arms.name='Clock hands'
  const metal=new T.Color().setHex(color,T.NoColorSpace)
  arms.setColorAt(0,metal);arms.setColorAt(1,metal)
  const yaw=new T.Quaternion().setFromAxisAngle(up,this.yaw)
  const tick=(minute:number)=>{
   for(const i of [0,1]){
    const angle=Math.PI*minute/(i?30:360)
    const len=r*(i?.896:.634),width=r*(i?.052:.078)
    const offset=len*.5-r*.06
    const p=new T.Vector3(...this.at(x+Math.sin(angle)*offset,y+Math.cos(angle)*offset,d+i*.016))
    const q=yaw.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-angle))
    arms.setMatrixAt(i,new T.Matrix4().compose(p,q,new T.Vector3(width,len+r*.12,.043)))
   }
   arms.instanceMatrix.needsUpdate=true
   arms.computeBoundingSphere()
  }
  this.kit.group.add(arms)
  tick(finish.lights.localMinute?.value??defaultMinute)
  finish.clocks.push(tick)
 }
 trim(y:number,d:number,h:number,t:number,c:number,m:Coating='matte'){
  this.box(this.l*.5,y,d,this.l+.04,h,t,c,m)
 }
}
export function recycle(group:T.Group){
 group.traverse(v=>{
  if(v instanceof T.InstancedMesh)v.dispose()
  else if(v instanceof T.Mesh){
   v.geometry.dispose()
   if(v.material?.uniforms?.lettering){v.material.uniforms.lettering.value.dispose();v.material.dispose()}
  }
 })
 group.removeFromParent()
}
export function random(seed:number){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
