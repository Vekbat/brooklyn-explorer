import * as T from 'three'
import {type Front,type Kit} from '../kit'
import {common} from '../light'
import {District,sides} from './core'

// Sample the terrain under each play surface. Linework shares the court
// material and is filtered in screen space, with no painted road mask.
export function courts(city:District,k:Kit){
 const vertices:number[]=[],uv:number[]=[],types:number[]=[],index:number[]=[]
 function paint(f:Front,w:number,l:number,type:number){
  if(!city.draw)return
  const nx=Math.ceil(l),nz=Math.ceil(w)
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
   const x=l*(i/nx-.5),z=w*(j/nz-.5),n=vertices.length/3
   vertices.push(...f.at(x,f.h(x,z)+.045,z))
   uv.push(x,z);types.push(l/2,w/2,type)
   if(i<nx&&j<nz)index.push(n,n+1,n+nz+1,n+1,n+nz+2,n+nz+1)
  }
 }
 function finish(){
  if(!vertices.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('court',new T.Float32BufferAttribute(types,3))
  g.setIndex(index)
  const m=new T.ShaderMaterial({
   uniforms:city.palette.lights,
   vertexShader:`attribute vec3 court; varying vec3 wp,info; varying vec2 p;
    void main(){
     wp=(modelMatrix*vec4(position,1.)).xyz;info=court;p=uv;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
   fragmentShader:common+`
    varying vec3 wp,info; varying vec2 p;
    void main(){
     vec2 a=abs(p), edge=info.xy-a;
     float line=abs(min(edge.x,edge.y)-.35);
     vec3 c=vec3(.335,.416,.365);
     if(info.z<.5){
      float key=max(edge.x-5.75,a.y-2.35);
      c=key<0.?vec3(.31,.388,.395):vec3(.369,.47,.374);
      line=min(line,min(a.x,abs(length(a)-1.7)));
      line=min(line,abs(key));
      line=min(line,abs(length(vec2(edge.x-5.75,a.y))-1.72));
      line=min(line,abs(length(vec2(edge.x-1.58,a.y))-5.95));
     }else if(info.z<1.5){
      c=vec3(.341,.42,.412);
      line=min(line,min(abs(edge.y-1.4),abs(max(a.x-6.33,a.y-(info.y-1.4)))));
      if(a.x<6.33)line=min(line,a.y);
     }else if(info.z<2.5){
      c=vec3(.433,.435,.397);line=min(line,abs(edge.x-3.15));
     }else{
      c=vec3(.284,.327,.337);line=10.;
     }
     float aa=clamp(length(fwidth(p)),.008,.4);
     c=mix(c,vec3(.86,.841,.74),1.-smoothstep(.027,.037+aa,line));
     c*=.93+.12*valueNoise(wp.xz*34.);
     vec3 up=vec3(0.,1.,0.);
     gl_FragColor=vec4(finish(illuminate(c,wp,up,1.,visibility(wp,up)),wp),1.);
    }`
  })
  const mesh=new T.Mesh(g,m);mesh.name='Painted courts';k.group.add(mesh)
 }
 function basketball(x:number,z:number,w:number,l:number){
  const f=k.face([x,z],[x+.65,z+.76])
  paint(f,w,l,0)
  for(const side of sides){
   const u=side*(l/2-.27),y=f.h(u),a=u-side*.94
   city.block(f,u,0,.33,.33,y-.24,y+3.88)
   city.block(f,a,0,.28,1.82,y+2.91,y+4.07,false)
   if(!city.draw)continue
   f.box(u,y+1.83,0,.17,4,.17,0x364348)
   f.box(u-.47*side,y+3.46,0,1.05,.18,.15,0x364348)
   f.box(a,y+3.5,0,.103,1.07,1.8,0xdedacf)
   for(const d of sides){
    f.box(a-side*.06,y+3.31,d*.285,.024,.43,.044,0x943d24)
    f.box(a-side*.06,y+3.31+d*.215,0,.024,.044,.611,0x943d24)
   }
   const r=a-side*.334
   k.put('ring',...f.at(r,y+3.05),.52,.52,.32,0xc45023,'matte',
    new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2))
   for(let j=0;j<10;j++){
    const t=j*Math.PI/5
    k.beam(f.at(r+.216*Math.cos(t),y+3.04,.216*Math.sin(t)),
     f.at(r+.14*Math.cos(t+.41),y+2.72,.14*Math.sin(t+.41)),.018,0xb6afa0,'matte','box')
   }
  }
 }
 function handball(x:number,z:number,w:number,double=false){
  const f=k.face([x,z],[x+.76,z-.65])
  const h=f.h(0)
  city.block(f,0,0,.31,w,h-.45,h+4.83)
  for(const side of sides){
   const c=f.xz(side*6.85)
   paint(k.face(c,f.xz(side*6.85+1)),w,13.53,2)
  }
  if(!city.draw)return
  f.box(0,h+2.18,0,.3,5.23,w,0x9e998b)
  f.box(0,h+4.8,0,.35,.12,w+.09,0xd0c9b4)
  for(const side of sides){
   f.box(side*.155,h+1.22,0,.015,.057,w,0xdad5c2)
   if(double)f.box(side*.155,h+2.43,0,.016,4.7,.074,0xdad5c2)
  }
 }
 function tennis(x:number,z:number,w:number){
  const f=k.face([x,z],[x+.76,z-.65])
  paint(f,w,23.67,1)
  const a=f.h(0,-w*.49),b=f.h(0,w*.49)
  city.block(f,0,0,.13,w,Math.min(a,b)-.1,Math.max(a,b)+1.13)
  if(!city.draw)return
  for(const side of sides)f.box(0,f.h(0,side*w*.49)+.48,side*w*.49,.1,1.24,.1,0x364340)
  for(let j=0;j<9;j++){
   const y=j===8?1.03:.12+j*.11
   k.beam(f.at(0,a+y,-w*.49),f.at(0,b+y,w*.49),j===8?.061:.029,j===8?0xe7dfc9:0x414a43,'matte','box')
  }
  for(let j=-22;j<=22;j++)f.box(0,a+(b-a)*(j/44+.5)+.55,w*j/46,.024,.92,.023,0x414a43)
 }
 return {paint,finish,basketball,tennis,handball}
}
