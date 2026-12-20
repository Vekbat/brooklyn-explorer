import * as T from 'three'
import type {Block} from '../data'
import {Kit,type Front,type XZ,type V} from '../kit'
import {common} from '../light'
import {Skin} from '../northWilliamsburg/skin'

export const iron=0x30363a, limestone=0xd4c6a9, glass=0x293d46
export type Site={body:Kit,detail:Kit,skin:Skin,arches:Skin,nearArches:Skin}
export type Add=(ring:number[],low:number,top:number)=>void

// City rings wind with their interior to the left in x,z. Front's positive
// depth points to the street, so read each edge in reverse.
export function edges(k:Kit,row:Block){
 const p=row[7][0],pts:XZ[]=[]
 for(let i=0;i<p.length;i+=2)pts.push([p[i],p[i+1]])
 return pts.map((a,i)=>k.face(pts[(i+1)%pts.length],a))
}
export function shell(s:Site,row:Block,wall:number,roof:number){
 const fronts=edges(s.body,row)
 const top=fronts.map(f=>f.at(f.l,row[3],0))
 for(const f of fronts){
  const low=row[9]?Math.min(row[2],f.h(0),f.h(f.l))-1.5:row[2]-.02
  s.skin.quad(f.at(0,low,0),f.at(f.l,low,0),f.at(f.l,row[3],0),f.at(0,row[3],0),wall)
 }
 const underside=fronts.map(f=>f.at(f.l,row[2]-.02,0))
 for(const [a,b,c] of T.ShapeUtils.triangulateShape(top.map(([x,,z])=>new T.Vector2(x,z)),[])){
  s.skin.triangle(top[a],top[b],top[c],roof)
  if(!row[9])s.skin.triangle(underside[a],underside[c],underside[b],iron)
 }
 return fronts
}

// Brick bond tapers out before the mortar falls below a pixel. Keep trim,
// domes and glass in the separate untextured batches.
export function masonry(s:Site,name:string){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(s.skin.position,3))
 g.setAttribute('tint',new T.Float32BufferAttribute(s.skin.color,3))
 g.computeVertexNormals()
 const mesh=new T.Mesh(g,new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:s.body.palette.lights,
  vertexShader:`attribute vec3 tint; varying vec3 wp,wn,col;
   void main(){wp=position;wn=normal;col=tint;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:common+`
   varying vec3 wp,wn,col;
   void main(){
    vec3 n=normalize(gl_FrontFacing?wn:-wn);
    vec2 uv=vec2(dot(wp.xz,vec2(n.z,-n.x))/.215,wp.y/.077);
    vec2 footprint=fwidth(uv);
    vec3 brick=col*(.96+.08*valueNoise(wp.xz*.9+wp.y*.4));
    if(abs(n.y)<.2&&footprint.y<1.){
     uv.x+=.5*mod(floor(uv.y),2.);
     vec2 d=abs(fract(uv)-.5);
     vec2 m=smoothstep(vec2(.47,.44)-footprint*.45,vec2(.47,.44)+footprint*.45+.001,d);
     vec3 course=mix(brick*(.87+.26*valueNoise(floor(uv))),vec3(.62,.57,.51),.46*max(m.x,m.y));
     brick=mix(course,brick,smoothstep(.3,1.,footprint.y));
    }
    gl_FragColor=vec4(finish(illuminate(brick,wp,n,.96,visibility(wp,n)),wp),1.);
   }`
 }))
 mesh.name=name;mesh.layers.enable(1);s.body.group.add(mesh)
}
export function arch(skin:Skin,f:Front,u:number,y:number,width:number,height:number,trim:number,fill=glass,rim=.18){
 const r=width/2,centre=y+height-r
 const pt=(x:number,v:number,d:number)=>f.at(u+x,v,d)
 skin.quad(pt(-r,y,.071),pt(r,y,.071),pt(r,centre,.071),pt(-r,centre,.071),fill)
 for(const sign of [-1,1])f.box(u+sign*(r+rim/2),(y+centre)/2,.076,rim,centre-y,.16,trim)
 // A shared triangle fan avoids dozens of overlapping boxes per opening.
 const n=width>3?17:9
 const arc=(i:number,radius:number,depth:number)=>pt(radius*Math.cos(Math.PI*i/n),centre+radius*Math.sin(Math.PI*i/n),depth)
 for(let i=0;i<n;i++){
  skin.triangle(pt(0,centre,.071),arc(i,r,.071),arc(i+1,r,.071),fill)
  skin.quad(arc(i,r,.071),arc(i+1,r,.071),arc(i+1,r,.156),arc(i,r,.156),trim)
  skin.quad(arc(i,r,.156),arc(i+1,r,.156),arc(i+1,r+rim,.156),arc(i,r+rim,.156),i===(n>>1)?limestone:trim)
  skin.quad(arc(i,r+rim,.156),arc(i+1,r+rim,.156),arc(i+1,r+rim,0),arc(i,r+rim,0),trim)
 }
}
export function door(f:Front,u:number,w:number,color:number){
 const h=f.h(u)
 f.box(u,h+1.14,.113,w,2.54,.088,color)
 for(const d of [-1,1]){
  f.box(u+d*w*.247,h+1.52,.164,w*.396,1.44,.048,glass,'glass')
  f.box(u+d*.091,h+1.03,.216,.032,.48,.061,limestone,'metal')
  f.box(u+d*w*.25,h+.19,.175,w*.472,.29,.046,iron,'metal')
 }
 f.box(u,h+1.23,.18,.042,2.36,.033,iron)
}
export function circle(x:number,z:number,r:number,n=12){
 const p:number[]=[]
 for(let i=0;i<n;i++)p.push(x+r*Math.cos(i*Math.PI*2/n),z+r*Math.sin(i*Math.PI*2/n))
 return p
}
export function lathe(skin:Skin,x:number,z:number,rings:[number,number][],color:number,segments:number){
 for(let i=0;i<segments;i++){
  const pt=(j:number,k:number):V=>[x+Math.cos(k*2*Math.PI/segments)*rings[j][0],rings[j][1],z+Math.sin(k*2*Math.PI/segments)*rings[j][0]]
  for(let j=1;j<rings.length;j++){
   const a=pt(j-1,i),b=pt(j-1,i+1),c=pt(j,i+1),d=pt(j,i)
   if(rings[j][0])skin.quad(a,b,c,d,color)
   else skin.triangle(a,b,c,color)
  }
 }
}
