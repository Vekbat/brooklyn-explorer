import * as T from 'three'
import {type Block} from '../data'
import {type Front,type XZ} from '../kit'
import {common} from '../light'
import {District,sides} from './core'

// 63–79 Lee Avenue. The OTI walls, roof heights and storey counts are
// retained even where adjacent walls have different heights or rear yards.
export const bins=new Set(Array.from({length:9},(_,i)=>3060077-i))
const brick=[0x9b5339,0x98614a,0xbb9165,0x764437,0xc19c73,0x8a4a33,0xad7952,0xb0866a,0x94513a]
const cloth=[0x244c47,0x8b3630,0x325363,0x583c32,0x66653f,0x7c3733,0x343e46,0x284d43,0x814636]
const stone=0xd1b995,iron=0x323537,cream=0xecd5af

function windows(f:Front,top:number,base:number,floors:number,id:number){
 const n=Math.round(f.l/2.24),w=f.l/n,step=(top-base-.55)/floors
 for(let j=0;j<floors;j++)for(let i=0;i<n;i++){
  const u=w*(i+.5),y=base+step*(j+.51),h=step*.63
  f.box(u,y,.044,1.32,h+.16,.12,iron)
  f.box(u,y,.119,1.08,h,.044,(i+id+3*j)%5?0x25303b:0xf9d7aa,(i+id+3*j)%5?'glass':'dusk')
  f.box(u,y+.04,.152,1.13,.067,.045,iron)
  f.box(u,y-h*.5-.123,.123,1.57,.133,.31,stone)
  f.box(u,y+h*.5+.153,.076,1.61,.199,.215,id%2?stone:0xa57253)
  if(i===0&&j%2===1){
   f.box(u,y-h*.41,.289,1.012,.382,.499,0xa7a69a)
   for(let l=0;l<4;l++)f.box(u,y-h*.41-.113+l*.074,.55,.861,.038,.036,iron)
  }
 }
 for(let j=0;j<4;j++)f.trim(top-.47+j*.145,.04+j*.045,.14,.29+j*.14,j%2?iron:0x53514a)
 for(let j=.26;j<f.l;j+=.52)f.box(j,top-.393,.247,.17,.28,.47,iron)
}
function shop(f:Front,b:Block,id:number){
 const x=f.l/2,ground=f.h(x),high=ground+3.86,paint=cloth[id]
 windows(f,b[3],high,b[4]-1,id)
 const door=id%2?1.14:f.l-1.14
 // Recessed display bays with enamel bulkheads, amber transoms and pulls.
 f.box(x,ground+1.58,.074,f.l-.1,4.31,.17,paint)
 const count=5,w=(f.l-.42)/count
 for(let i=0;i<count;i++){
  const u=.21+w*(i+.5),entry=Math.abs(u-door)<w/2
  f.box(u,ground+1.47,.165,w-.104,entry?2.55:1.93,.081,0x36464c,'glass')
  f.box(u,ground+2.708,.182,w-.113,.274,.079,0xffca87,'dusk')
  if(entry){
   f.box(u,ground+.18,.207,w-.105,.261,.084,iron)
   f.box(u+.36,ground+1.19,.274,.048,.58,.069,cream,'metal')
  }else{
   f.box(u,ground+.481,.183,w-.076,.079,.25,stone)
   f.box(u,ground+.282,.173,w-.236,.194,.066,iron)
  }
 }
 for(const side of sides)f.box(x+side*(x-.14),ground+1.62,.194,.213,4.19,.226,stone)
 const aw=id%3===2?.42:1.24
 f.trim(high-.268,.16,.51,.359,paint)
 f.trim(high-.013,.166,.069,.49,stone)
 const stripes=id%3===0?17:1
 for(let j=0;j<stripes;j++){
  const u=(j+.5)*f.l/stripes,c=j%2?cream:paint
  const q=new T.Quaternion().setFromEuler(new T.Euler(.4,f.yaw,0,'YXZ'))
  f.kit.put('box',...f.at(u,high-.65,aw*.5+.136),f.l/stripes+.007,.093,aw*1.083,c,'matte',q)
  f.box(u,high-.773-aw*.209,aw+.134,f.l/stripes+.006,.254,.061,c)
 }
 // House numbers in the moulding above each awning. Seven-segment enamel
 // strokes avoid per-shop canvases and draw calls.
 const number=String(63+2*id)
 for(let j=0;j<2;j++){
  const u=x+(j-.5)*.237,y=high-.265
  const mask=[63,6,91,79,102,109,125,7,127,111][Number(number[j])]
  for(const [l,[dx,dy]] of [[0,2],[1,1],[1,-1],[0,-2],[-1,-1],[-1,1],[0,0]].entries())
   if(mask&(1<<l))f.box(u+dx*.069,y+dy*.071,.353,dx?.029:.149,dx?.149:.029,.035,cream)
 }
 if(id%3===1){
  for(let j=1;j<b[4];j++){
   const y=high+(j-1)*(b[3]-high-.55)/(b[4]-1)+.24
   f.box(x,y,.54,3.86,.108,1.09,iron)
   f.box(x,y+1.02,1.045,3.86,.058,.062,iron)
   for(let l=-10;l<=10;l++)f.box(x+l*.189,y+.51,1.045,.027,1,.036,iron)
   for(const side of sides)f.kit.beam(f.at(x+side*1.82,y-.64),f.at(x+side*1.82,y,1),.069,iron,'matte','box')
   if(j+1<b[4])for(const u of [-.23,.23]){
    const rise=(b[3]-high-.55)/(b[4]-1)
    f.kit.beam(f.at(x-1+u,y,.84),f.at(x+1+u,y+rise,.84),.064,iron,'matte','box')
   }
  }
 }
}

export function shops(city:District,rows:Block[]){
 const k=city.kit(),pos:number[]=[],uv:number[]=[],color:number[]=[]
 const emit=(f:Front,u:number,y:number,c:number)=>{
  pos.push(...f.at(u,y));uv.push(u,y);color.push(...new T.Color().setHex(c,T.NoColorSpace).toArray())
 }
 for(const b of rows){
  if(!bins.has(b[0])||!b[9])continue
  const id=3060077-b[0],r=b[7][0],top=b[3],base=b[2]-2
  const p:XZ[]=[]
  for(let i=0;i<r.length;i+=2)p.push([r[i],r[i+1]])
  for(let i=0;i<p.length;i++){
   const f=k.face(p[(i+1)%p.length],p[i])
   for(const [u,y] of [[0,base],[f.l,base],[f.l,top],[0,base],[f.l,top],[0,top]])emit(f,u,y,brick[id])
   if(f.dx>.54&&f.dz>.63&&f.l>5.9&&f.l<7.3&&f.a[0]<1984)shop(f,b,id)
   if(id===0&&f.dx<-.7&&f.l>15)windows(f,top,b[2],b[4],id)
  }
  for(const face of T.ShapeUtils.triangulateShape(p.map(v=>new T.Vector2(...v)),[]))
   for(const i of face.reverse()){
    pos.push(p[i][0],top,p[i][1]);uv.push(...p[i]);color.push(.38,.374,.348)
   }
 }
 if(!pos.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('tint',new T.Float32BufferAttribute(color,3))
 g.computeVertexNormals()
 const mat=new T.ShaderMaterial({uniforms:city.palette.lights,
  vertexShader:`attribute vec3 tint; varying vec3 wp,n,c; varying vec2 p;
   void main(){wp=position;n=normal;c=tint;p=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:common+`varying vec3 wp,n,c; varying vec2 p;
   void main(){
    vec2 b=p/vec2(.209,.076);
    b.x+=.5*mod(floor(b.y),2.);
    vec2 edge=abs(fract(b)-.5);
    float joints=max(smoothstep(.452,.498,edge.x),smoothstep(.409,.49,edge.y));
    float fade=(1.-abs(n.y))*(1.-smoothstep(16.,89.,distance(cameraPosition,wp)));
    vec3 brick=mix(c*(.88+.24*hash(floor(b))),vec3(.74,.651,.534),joints*.54);
    gl_FragColor=vec4(finish(illuminate(mix(c,brick,fade),wp,n,1.,visibility(wp,n)),wp),1.);
   }`})
 const mesh=new T.Mesh(g,mat);mesh.name='Lee Avenue · brick row';mesh.layers.enable(1)
 const lod=new T.LOD()
 lod.position.set(1967,city.h.at(1967,-1630)+9,-1630)
 mesh.position.copy(lod.position).negate()
 lod.addLevel(mesh,0);lod.addLevel(new T.Group(),1400,.08)
 city.root.add(lod)
 city.add(k,'Lee Avenue · shop windows',[1967,-1630],265)
}
