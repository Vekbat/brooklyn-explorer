import * as T from 'three'
import type {Uniforms} from '../light'

export type XYZ=[number,number,number]
export type Ink=[rgb:number,alpha:number]
export type Palette={iron:Ink,paint:Ink,edge:Ink,wood:Ink}
export const enamel:Ink=[0x142331,.68],ivory:Ink=[0xfff3c9,.88],lamp:Ink=[0xffce76,.84]

// Signboards painted once for the whole exhibit. An unused UV of −1 means
// untextured geometry. Colours in the city's optics pass are display RGB.
const letters=['ELM PLACE','DUFFIELD ST.','BRIDGE – JAY STS.','NAVY STREET','FULTON FERRY','MYRTLE AVE.','FULTON ST.','NEW YORK'] as const
type Lettering=typeof letters[number]
export function pigment(light:Uniforms){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=80*(letters.length+1)
 const pen=canvas.getContext('2d')!
 pen.fillStyle='#152c35';pen.fillRect(0,0,canvas.width,canvas.height)
 pen.lineWidth=3;pen.strokeStyle=pen.fillStyle='#fff0c6'
 pen.textAlign='center';pen.textBaseline='middle'
 pen.font='bold 47px Georgia, serif'
 letters.forEach((name,i)=>{
  pen.strokeRect(6,i*80+6,500,68)
  pen.fillText(name,256,i*80+42,466)
 })
 // Six sash windows. Small silhouettes are part of the painted glass,
 // so the people on the far side never show through the near windows.
 pen.translate(0,letters.length*80)
 for(let i=0;i<6;i++){
  const x=i*85
  const glow=pen.createLinearGradient(0,0,0,80)
  glow.addColorStop(0,'#ffe0a1');glow.addColorStop(.42,i===1?'#ffefbc':'#ffce7e')
  glow.addColorStop(1,'#cb8758')
  pen.fillStyle=glow
  pen.beginPath();pen.roundRect(x+4,4,77,72,[11,11,1,1]);pen.fill()
  pen.fillStyle='#48312e';pen.fillRect(x+3,21,79,3)
  if(i%3===0||i===4){
   pen.save();pen.translate(x+(i===0?52:30),48)
   pen.fillStyle='#3e3331'
   pen.beginPath();pen.ellipse(0,0,8,10,0,0,Math.PI*2);pen.fill()
   pen.fillRect(-4,7,9,7)
   pen.beginPath();pen.ellipse(0,28,18,16,0,Math.PI,2*Math.PI);pen.fill()
   if(i!==4){pen.fillRect(-12,-6,24,3);pen.fillRect(-7,-12,14,8)}
   pen.restore()
  }
 }
 const signs=new T.CanvasTexture(canvas)
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{signs:{value:signs},night:light.uNight,fog:light.uFog},
  vertexShader:`
   attribute vec4 tint;
   varying vec4 ink;
   varying vec2 st;
   varying float dist;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    dist=length(eye.xyz);ink=tint;st=uv;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   uniform float night,fog;
   uniform sampler2D signs;
   varying vec4 ink;
   varying vec2 st;
   varying float dist;
   void main(){
    vec3 c=ink.rgb;
    if(st.x>=0.)c=texture2D(signs,st).rgb;
    float veil=1.-smoothstep(340.,1000.,dist);
    veil*=1.-fog*smoothstep(26.,245.,dist)*.96;
    // Fade before the eye passes through posts or a carriage wall in Fly.
    veil*=smoothstep(.25,1.6,dist);
    gl_FragColor=vec4(c*(1.-.19*night)+vec3(.02,.035,.065)*night,ink.a*veil);
   }`
 })
}

// Draw a cutaway in a local frame. X follows the street or slip, Y is
// measured from its changing grade, Z spans the section. Batch by reach.
export class Drawing{
 private position:number[]=[]
 private tint:number[]=[]
 private uv:number[]=[]
 private indices:number[]=[]
 constructor(private project:(u:number,v:number,d:number)=>XYZ){}
 private vertex([x,y,z]:XYZ,[rgb,alpha]:Ink,shade=1,u=-1,v=-1){
  this.position.push(...this.project(x,y,z))
  this.tint.push((rgb>>16)*shade,(rgb>>8&255)*shade,(rgb&255)*shade,255*alpha)
  this.uv.push(u,v)
 }
 panel(a:XYZ,b:XYZ,c:XYZ,d:XYZ,ink:Ink){
  const i=this.position.length/3
  for(const p of [a,b,c,d])this.vertex(p,ink)
  this.indices.push(i,i+1,i+2,i,i+2,i+3,i,i+2,i+1,i,i+3,i+2)
 }
 private print(x:number,y:number,z:number,width:number,height:number,side:number,row:number,start=0,end=1){
  const i=this.position.length/3
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   this.vertex([x+width*(u-.5)*side,y+height*(v-.5),z],ivory,1,start+(end-start)*u,1-(row+1-v)/(letters.length+1))
  }
  this.indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 sign(x:number,y:number,z:number,width:number,height:number,text:Lettering,side:number){
  this.print(x,y,z,width,height,side,letters.indexOf(text))
 }
 window(x:number,y:number,z:number,side:number,pattern:number){
  this.print(x,y,z,1.036,1.01,side,letters.length,pattern*85/512,(pattern+1)*85/512)
 }
 // Vertex sharing and one-sided faces limit opacity buildup at overlaps.
 private prism(a:XYZ,b:XYZ,c:XYZ,d:XYZ,dx:number,dy:number,dz:number,ink:Ink){
  const i=this.position.length/3
  for(const [x,y,z] of [a,b,c,d])this.vertex([x,y,z],ink,.81)
  for(const [x,y,z] of [a,b,c,d])this.vertex([x+dx,y+dy,z+dz],ink)
  this.indices.push(i,i+2,i+1,i,i+3,i+2,i+4,i+5,i+6,i+4,i+6,i+7)
  for(let k=0;k<4;k++){
   const p=i+k,q=i+(k+1)%4
   this.indices.push(p,q,q+4,p,q+4,p+4)
  }
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,ink:Ink){
  const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z-d/2
  this.prism([l,b,f],[r,b,f],[r,t,f],[l,t,f],0,0,d,ink)
 }
 // Diagonal bracing in either vertical plane.
 bar(x:number,y:number,z:number,u:number,v:number,w:number,thick:number,ink:Ink){
  const dx=u-x,dy=v-y,dz=w-z,k=.5*thick/Math.hypot(dx,dy,dz)
  if(dz===0){
   const a=dy*k,b=dx*k,f=z-thick/2
   this.prism([x+a,y-b,f],[u+a,v-b,f],[u-a,v+b,f],[x-a,y+b,f],0,0,thick,ink)
  }else{
   const a=dy*k,b=dz*k,f=x+thick/2
   this.prism([f,y-b,z+a],[f,v-b,w+a],[f,v+b,w-a],[f,y+b,z-a],-thick,0,0,ink)
  }
 }
 finish(group:T.Group,material:T.Material,name:string,reach:number,order=0){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.position,3))
  g.setAttribute('tint',new T.Uint8BufferAttribute(this.tint,4,true))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.indices);g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.name=name;mesh.userData.reach=reach;mesh.renderOrder=order
  mesh.layers.set(2)
  group.add(mesh)
 }
}
