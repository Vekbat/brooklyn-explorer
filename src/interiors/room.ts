import * as T from 'three'

export const pi=Math.PI,tau=2*pi,both=[-1,1]
export type Point=[number,number,number]
export type View={x:number,z:number,yaw:number,pitch:number}
type Finish=number|T.Material
type Drawing=(c:CanvasRenderingContext2D,w:number,h:number)=>void
const up=new T.Vector3(0,1,0)

// A short-lived builder. Dimensions are metres. Repeated details such as
// balusters, light bulbs and horse carvings share a single draw per finish.
export class Room {
 readonly scene=new T.Scene()
 readonly moving=new T.Group()
 readonly camera=new T.PerspectiveCamera(64,1,.045,260)
 readonly barriers:((x:number,z:number)=>boolean)[]=[]
 height=(_x:number,_z:number)=>0
 private frame=new T.Matrix4()
 private parent:T.Object3D=this.scene
 private geometries=new Map<string,T.BufferGeometry>()
 private materials=new Set<T.Material>()
 private textures=new Set<T.Texture>()
 private batches=new Map<string,{parent:T.Object3D,g:T.BufferGeometry,m:T.Material,instances:[T.Matrix4,number][]}>()
 private seed=1941
 random=()=>((this.seed=Math.imul(1664525,this.seed)+1013904223>>>0)/4294967296)
 private material<M extends T.Material>(m:M){this.materials.add(m);return m}
 readonly plaster=this.material(new T.MeshPhongMaterial({specular:0x14110e,shininess:24}))
 readonly gold=this.material(new T.MeshPhongMaterial({color:0xdea14a,specular:0xffdf92,shininess:36}))
 readonly bronze=this.material(new T.MeshPhongMaterial({color:0x6e4929,specular:0xe5ad68,shininess:42}))
 readonly bulb=this.material(new T.MeshBasicMaterial({color:0xfff5d8}))
 readonly glow=this.material(new T.MeshBasicMaterial({color:0xffbd53}))
 readonly dark=this.material(new T.MeshBasicMaterial({color:0x16161a}))
 readonly glass=this.material(new T.MeshPhongMaterial({color:0x8fc4da,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide}))
 private readonly shade=this.fade(false)
 readonly pool=this.fade(true)
 private fade(light:boolean){
  const map=this.paint(128,128,c=>{
   const grad=c.createRadialGradient(64,64,0,64,64,64),rgb=light?'255,158,64':'17,7,8'
   for(const [stop,a] of [[0,.9],[.36,.5],[.68,.13],[1,0]])grad.addColorStop(stop,'rgba('+rgb+','+a+')')
   c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  return this.material(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
   blending:light?T.AdditiveBlending:T.NormalBlending,opacity:light?.39:.87}))
 }
 paint(w:number,h:number,draw:Drawing,u=1,v=1){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d')!,w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(u,v);map.anisotropy=4
  this.textures.add(map)
  return map
 }
 stone(map:T.Texture,polished=false){
  return this.material(new T.MeshPhongMaterial({map,specular:polished?0x796f65:0x141110,shininess:polished?36:12,side:T.DoubleSide}))
 }
 lit(color:number,map?:T.Texture){
  return this.material(new T.MeshBasicMaterial({color,map:map||null,side:T.DoubleSide}))
 }
 geometry(key:string,create:()=>T.BufferGeometry){
  if(!this.geometries.has(key))this.geometries.set(key,create())
  return this.geometries.get(key)!
 }
 private place(g:T.BufferGeometry,f:Finish,transform:T.Matrix4){
  const m=typeof f==='number'?this.plaster:f,key=this.parent.id+'/'+g.id+'/'+m.id
  if(!this.batches.has(key))this.batches.set(key,{parent:this.parent,g,m,instances:[]})
  this.batches.get(key)!.instances.push([transform.premultiply(this.frame),typeof f==='number'?f:0xffffff])
 }
 shape(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,f:Finish,rz=0,rx=0,ry=0){
  this.place(g,f,new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
   .scale(new T.Vector3(w,h,d)).setPosition(x,y,z))
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,f:Finish,rz=0){
  this.shape(this.geometry('box',()=>new T.BoxGeometry()),x,y,z,w,h,d,f,rz)
 }
 tube(x:number,y:number,z:number,r:number,h:number,f:Finish,n=16,top=1){
  this.shape(this.geometry('tube'+n+'/'+top,()=>new T.CylinderGeometry(top,1,1,n)),x,y,z,r,h,r,f)
 }
 ball(x:number,y:number,z:number,w:number,h:number,d:number,f:Finish,rz=0){
  const small=Math.max(w,h,d)<.145
  const g=small?this.geometry('bead',()=>new T.SphereGeometry(1,7,5)):
   this.geometry('ball',()=>new T.SphereGeometry(1,10,7))
  this.shape(g,x,y,z,w,h,d,f,rz)
 }
 rod(a:Point,b:Point,r:number,f:Finish){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),dir=q.clone().sub(p)
  const length=dir.length()
  this.place(this.geometry('rod',()=>new T.CylinderGeometry(1,1,1,8)),f,
   new T.Matrix4().compose(p.lerp(q,.5),new T.Quaternion().setFromUnitVectors(up,dir.normalize()),new T.Vector3(r,length,r)))
 }
 panel(x:number,y:number,z:number,w:number,h:number,f:Finish,flat=false){
  this.shape(this.geometry('plane',()=>new T.PlaneGeometry()),x,y,z,w,h,1,f,0,flat?-pi/2:0)
 }
 contact(x:number,z:number,w:number,d:number,y=.012){this.panel(x,y,z,w,d,this.shade,true)}
 // Walk through the opening. The spandrel fills the gap above the arch.
 opening(x:number,y:number,z:number,r:number,h:number,d:number,f:Finish){
  const g=this.geometry('span'+r+'/'+h,()=>{
   const s=new T.Shape()
   s.moveTo(-r,h);s.lineTo(-r,0);s.absarc(0,0,r,pi,0,true);s.lineTo(r,h);s.closePath()
   return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:20})
  })
  this.shape(g,x,y,z-d/2,1,1,d,f)
 }
 arch(x:number,y:number,z:number,r:number,width:number,depth:number,f:Finish){
  const g=this.geometry('arch'+r+'/'+width,()=>{
   const s=new T.Shape()
   s.absarc(0,0,r,0,pi,false);s.absarc(0,0,r+width,pi,0,true);s.closePath()
   return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:24})
  })
  this.shape(g,x,y,z-depth/2,1,1,depth,f)
 }
 vault(x:number,y:number,z:number,r:number,d:number,f:Finish){
  const g=this.geometry('vault',()=>new T.CylinderGeometry(1,1,1,64,1,true,pi/2,pi).rotateX(pi/2))
  this.shape(g,x,y,z,r,r,d,f)
 }
 ring(x:number,y:number,z:number,r:number,width:number,f:Finish){
  this.shape(this.geometry('ring'+r+'/'+width,()=>new T.RingGeometry(r,r+width,96)),x,y,z,1,1,1,f,0,-pi/2)
 }
 at(x:number,y:number,z:number,yaw:number,build:()=>void){
  const old=this.frame
  this.frame=old.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z))
  build()
  this.frame=old
 }
 orbit(n:number,r:number,build:(i:number)=>void,start=0){
  for(let i=0;i<n;i++){
   const a=i*tau/n+start
   this.at(Math.sin(a)*r,0,Math.cos(a)*r,a,()=>build(i))
  }
 }
 rotate(build:()=>void){
  this.scene.add(this.moving);this.parent=this.moving
  build()
  this.parent=this.scene
 }
 bounds(halfWidth:number,halfDepth:number){
  this.barriers.push((x,z)=>Math.abs(x)>halfWidth-.32||Math.abs(z)>halfDepth-.32)
 }
 block(x:number,z:number,width:number,depth:number){
  this.barriers.push((a,b)=>Math.abs(a-x)<width/2+.3&&Math.abs(b-z)<depth/2+.3)
 }
 obstacle(x:number,z:number,r:number){
  const p=new T.Vector3(x,0,z).applyMatrix4(this.frame)
  this.barriers.push((a,b)=>Math.hypot(a-p.x,b-p.z)<r+.31)
 }
 light(x:number,y:number,z:number,color:number,power:number,range:number){
  const lamp=new T.PointLight(color,power,range)
  lamp.position.set(x,y,z).applyMatrix4(this.frame);this.scene.add(lamp)
 }
 sky(sky:number,ground:number,amount:number,key:number,power:number,direction:Point,mist:number,density:number){
  this.scene.background=new T.Color(mist);this.scene.fog=new T.FogExp2(mist,density)
  const light=new T.DirectionalLight(key,power)
  light.position.set(...direction);light.castShadow=true
  light.shadow.mapSize.set(1024,1024)
  Object.assign(light.shadow.camera,{left:-23,right:23,bottom:-23,top:23,far:110})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.normalBias=.036;light.shadow.bias=-.0003;light.shadow.radius=2
  this.scene.add(light,new T.HemisphereLight(sky,ground,amount))
 }
 finish(){
  for(const {parent,g,m,instances} of this.batches.values()){
   const mesh=new T.InstancedMesh(g,m,instances.length)
   instances.forEach(([matrix,color],i)=>{
    mesh.setMatrixAt(i,matrix)
    if(m===this.plaster)mesh.setColorAt(i,new T.Color(color))
   })
   mesh.receiveShadow=m instanceof T.MeshPhongMaterial
   mesh.castShadow=m instanceof T.MeshPhongMaterial&&!m.transparent&&(!m.map||m.userData.castsShadow)&&parent===this.scene
   parent.add(mesh)
  }
  this.batches.clear()
 }
 dispose(){
  this.scene.traverse(o=>{
   if(o instanceof T.InstancedMesh)o.dispose()
   if(o instanceof T.DirectionalLight)o.shadow.dispose()
  })
  this.geometries.forEach(g=>g.dispose())
  this.materials.forEach(m=>m.dispose())
  this.textures.forEach(t=>t.dispose())
  this.geometries.clear();this.materials.clear();this.textures.clear();this.batches.clear()
  this.barriers.length=0
  this.moving.clear();this.scene.clear()
 }
}
