/** Footpaths on the western hill of Fort Greene Park. The triangle faces follow
 * the 2 m terrain mesh. All dimensions are metres. See docs/PARKWALK.md. */
import * as T from 'three'
import {Kit, Finishes, V, Coating, random} from './kit'
import {HeightField, touch} from './data'
import {common} from './light'
import plan from '../data/parkwalk.json'

const tau=Math.PI*2, dark=0x212a28, patina=0x303d38
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

// Land.grid uses the lower-left to upper-right diagonal in x,z, while
// HeightField.at uses bilinear interpolation. Match the drawn triangle here.
function ground(h:HeightField,x:number,z:number){
 const a=Math.floor(x*.5)*2,b=Math.floor(z*.5)*2
 const u=(x-a)*.5,v=(z-b)*.5
 return u+v<1?h.at(a,b)*(1-u-v)+h.at(a+2,b)*u+h.at(a,b+2)*v:
  h.at(a+2,b+2)*(u+v-1)+h.at(a,b+2)*(1-u)+h.at(a+2,b)*(1-v)
}

// Reuse the city's asphalt and normal maps at footpath scale. The aggregate
// is finer and sandier here than on the adjoining drive lanes.
const aggregate=common+/*glsl*/`
 uniform sampler2D road,roadN;
 varying vec3 wp,wn,albedo;
 void main(){
  vec2 p=wp.xz;
  vec2 q=p*.297+.204*vec2(valueNoise(p*.22),valueNoise(p*.192));
  float fade=smoothstep(8.,33.,length(wp-cameraPosition));
  float blend=valueNoise(p*.323);
  float fine=valueNoise(p*93.);
  vec3 sample1=texture2D(road,q).rgb;
  vec3 sample2=texture2D(road,mat2(.8,-.6,.6,.8)*p*.179).rgb;
  vec3 grain=mix(sample1,sample2,.16+.675*blend);
  vec3 c=albedo*(.466+grain*1.23+.1*blend+.086*valueNoise(p*.085));
  c+=albedo*(fine-.5)*.177*(1.-fade);
  vec3 detail=texture2D(roadN,q).xyz*2.-1.;
  vec3 n=normalize(wn+vec3(detail.x,0.,detail.y)*(.52-.37*fade));
  gl_FragColor=vec4(finish(illuminate(c,wp,n,1.,visibility(wp,wn))+pavementLight(wp,c),wp),1.);
 }`

// Shared vertex colors for the non-repeated geometry, as in landmarks.ts.
function colors(palette:Finishes,type:Coating){
 const base=palette.get(type)
 return new T.ShaderMaterial({
  vertexShader:'attribute vec3 parkColor;\n'+base.vertexShader.replace('albedo=vec3(1.);','albedo=parkColor;'),
  fragmentShader:type==='road'?aggregate:base.fragmentShader,uniforms:base.uniforms,defines:base.defines,
  side:T.DoubleSide,polygonOffset:type==='road',polygonOffsetFactor:-.95,polygonOffsetUnits:-1
 })
}
class Surface {
 points:number[]=[]
 values:number[]=[]
 triangle(a:V,b:V,c:V,tint:number){
  // Exposed top faces only. East and west cheeks have opposite winding.
  const y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
  if(y<-.000001)this.points.push(...a,...c,...b)
  else this.points.push(...a,...b,...c)
  for(let j=0;j<3;j++)this.values.push(tint>>16,(tint>>8)&255,tint&255)
 }
 quad(a:V,b:V,c:V,d:V,tint:number){
  this.triangle(a,b,c,tint);this.triangle(c,d,a,tint)
 }
 flush(group:T.Group,mat:T.ShaderMaterial,name:string,shadow=false){
  if(!this.points.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
  g.setAttribute('parkColor',new T.Uint8BufferAttribute(this.values,3,true))
  g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,mat)
  if(shadow)mesh.layers.enable(1)
  mesh.name=name;group.add(mesh)
 }
}

function approach(k:Kit,stone:Surface,landings:Surface){
 const level=(x:number,z:number)=>ground(k.terrain,x,z)
 // Fit the right-hand cheek inside the surveyed overall walk envelope.
 // It widens where the lower step cuts into the rising side of the hill.
 const inset=(z:number)=>.481*Math.min(1,Math.max(0,(z-105)/4),Math.max(0,(119.5-z)/4.5))
 const edge=(z:number,i:number)=>{
  const a=Math.min(31,Math.max(0,Math.floor(z)-91))
  return mix(plan.stair[a][i],plan.stair[a+1][i],z-a-91)-(i?inset(z):0)
 }
 // The ground scan resolves two short stair flights by the hospital. Match
 // the existing walking slope rather than substituting a hard step collider.
 const width=8
 // Fit shallow treads into the side slope. The slight skew reduces the
 // amount of fill above the smoothed DEM at the downhill edge of each flight.
 function flight(start:number,end:number,count:number,skew:number,drop:number){
  const at=(z:number,t:number)=>z+(t-.5)*skew
  const high=(z:number)=>level(edge(at(z,1),1),at(z,1))+.037
  const y0=high(start),y1=high(end)
  const pt=(j:number,i:number,row=i,down=0,lip=0):V=>{
   const t=j/width
   const v=at(mix(start,end,i/count),t)-lip
   const x=mix(edge(v,0),edge(v,1),t)
   return [x,mix(y0,y1,row/count)-drop*(1-t)-down,v]
  }
  for(let i=0;i<count;i++){
   for(let j=0;j<width;j++){
    const p=(d=0,l=0)=>pt(j,i,i+1,d,l),q=(d=0,l=0)=>pt(j+1,i,i+1,d,l)
    const tint=(i*13)%5
    stone.quad(p(0,.021),q(0,.021),pt(j+1,i+1),pt(j,i+1),0xa8a49a+tint*0x010101)
    stone.quad(p(.013),q(.013),q(0,.021),p(0,.021),0xc2bdb0)
    stone.quad(p(.245),q(.245),q(.013),p(.013),0x7c766b)
   }
  }
  return {base:(j:number)=>pt(j,0),top:(j:number)=>pt(j,count)}
 }
 const low=flight(113.41,110.53,8,1.77,.147),high=flight(100.07,97.63,7,.11,.06)
 const landing=(z:number)=>(j:number):V=>{
  const x=mix(edge(z,0),edge(z,1),j/width)
  return [x,level(x,z)+.015,z]
 }
 const slope=(bottom:(j:number)=>V,top:(j:number)=>V,n:number)=>{
  const vertex=(j:number,i:number):V=>{
   const a=bottom(j),b=top(j),t=i/n,z=mix(a[2],b[2],t)
   const x=mix(edge(z,0),edge(z,1),j/width)
   const h=Math.max(level(x,z)+.018,mix(a[1],b[1],t))
   return [x,h,z]
  }
  for(let i=0;i<n;i++)for(let j=0;j<width;j++)
   landings.quad(vertex(j,i),vertex(j+1,i),vertex(j+1,i+1),vertex(j,i+1),0x898477)
 }
 slope(landing(119.62),low.base,10)
 slope(low.top,high.base,17)
 slope(high.top,landing(93.36),7)
 // Cheek wall and its iron boundary. The left side drops to the hospital.
 // The cap rises locally where the coarse bare-earth mesh rounds off the cut.
 const west=(z:number)=>{
  const x=mix(edge(z,0),edge(z,1),.57)
  const a=Math.min(1,Math.max(0,(119.42-z)/6.47),Math.max(0,(z-98.12)/5.38))
  return Math.max(level(x,z)+.32+a*.087,level(edge(z,0),z)+.33)
 }
 for(const i of [0,1]){
  const start=i?121.9:122.52,end=i?91.13:91.8
  const count=Math.ceil((start-end)/1.32),sign=i?1:-1
  for(let j=0;j<count;j++){
   const z=mix(start,end,j/count),v=mix(start,end,(j+1)/count)
   const p=(u:number,d:number,y:number):V=>[edge(u,i)+(i?d*(1+inset(u)/.215):d)*sign,(i?level(edge(u,1),u)+.228:west(u))+y,u]
   const w=i?.215:.394
   const mat=j%3===1?0xaaa59b:0xa39e94
   stone.quad(p(z,0,-1.49),p(v,0,-1.49),p(v,0,0),p(z,0,0),0x88887f)
   stone.quad(p(z,w,0),p(v,w,0),p(v,w,-1.5),p(z,w,-1.5),0x82827c)
   stone.quad(p(z,0,0),p(v,0,0),p(v,w,0),p(z,w,0),mat)
   stone.quad(p(z,.015,.016),p(v,.015,.016),p(v,w-.015,.016),p(z,w-.015,.016),0xbdb9af)
   if(!j)stone.quad(p(z,0,0),p(z,w,0),p(z,w,-1.5),p(z,0,-1.5),mat)
  }
 }
 // Two iron belts and narrow vertical pales. Leave the full entrance open.
 const post=(z:number,lift:number):V=>[edge(z,0)-.212,west(z)+lift,z]
 const bays=16
 for(let j=0;j<bays;j++){
  const z=mix(122.48,91.91,j/bays),v=mix(122.48,91.91,(j+1)/bays)
  for(const y of [.148,.9,1.03])k.beam(post(z,y),post(v,y),.041,dark,'metal','box')
  for(let i=0;i<13;i++){
   const t=mix(z,v,i/13),heavy=i===0
   const [x,y,w]=post(t,0),d=heavy?.061:.023
   k.box(x,y+.517,w,d,1.104,d,dark,0,'metal')
   if(heavy){
    k.box(x,y+.062,w,.103,.096,.103,patina,0,'metal')
    k.put('hedge',x,y+1.088,w,.096,.123,.096,patina,'metal')
   }
  }
 }
 const [x,y,z]=post(91.91,0);k.box(x,y+.512,z,.06,1.084,.06,dark,0,'metal')
}

// Projecting block faces and a continuous coping on the DeKalb edge. The
// coarse hill already accounts for part of the difference in street levels.
function retainingWall(height:HeightField,s:Surface){
 const pick=random(25941),length=156.85
 const wall=(t:number,d:number,h:number):V=>{
  const x=501.25+t,z=121.88+t*7.63/length
  return [x-.0486*d,ground(height,x,z)+.94+h,z+d]
 }
 for(let j=0;j<89;j++){
  const a=j*length/89,b=(j+1)*length/89
  s.quad(wall(a,.18,-1.52),wall(b,.18,-1.52),wall(b,.18,-.09),wall(a,.18,-.09),0x494840)
  s.quad(wall(a,-.22,-.09),wall(b,-.22,-.09),wall(b,-.22,-1.25),wall(a,-.22,-1.25),0x5e5d54)
  if(j===0||j===88){
   const u=j?b:a
   s.quad(wall(u,-.235,-1.25),wall(u,.22,-1.25),wall(u,.22,0),wall(u,-.235,0),0x676356)
  }
 }
 for(let line=0;line<5;line++){
  const top=-.108-.24*line
  for(let u=0;u<length;){
   const v=Math.min(length,u+.53+pick()*.64),d=.21+.04*pick(),e=.202+.03*pick()
   const c=[0x747269,0x675f56,0x6f6a62,0x5f605c,0x7d766a,0x615e55][Math.floor(pick()*6)]
   const b=top-.219
   s.quad(wall(u,d,b),wall(v-.017,e,b),wall(v-.017,e,top-.031),wall(u,d,top-.032),c)
   s.quad(wall(u,d,top-.032),wall(v-.017,e,top-.031),wall(v-.017,.18,top),wall(u,.18,top),c+0x10100f)
   u=v
  }
 }
 for(let i=0;i<127;i++){
  const a=i*length/127,b=(i+1)*length/127
  const y=(i%3===0)?.012:.008
  s.quad(wall(a,.276,y),wall(b,.276,y),wall(b,-.29,y),wall(a,-.29,y),0x9c968a)
  s.quad(wall(a,.276,-.129),wall(b,.276,-.129),wall(b,.276,y),wall(a,.276,y),0x897f74)
  s.quad(wall(a,-.29,y),wall(b,-.29,y),wall(b,-.29,-.12),wall(a,-.29,-.12),0x736d64)
 }
}

function path(k:Kit,s:Surface){
 const level=(x:number,z:number)=>ground(k.terrain,x,z)
 const [positions,idx]=plan.paving
 const vertices:V[]=[]
 for(let i=0;i<positions.length;i+=2){
  const x=positions[i]/100,z=positions[i+1]/100
  vertices.push([x,level(x,z)+.015,z])
 }
 for(let i=0;i<idx.length;i+=3)s.triangle(vertices[idx[i]],vertices[idx[i+1]],vertices[idx[i+2]],0x898477)
 const pick=random(65612)
 for(const chain of plan.edges)for(let j=0;j<chain.length-2;j+=3){
  const [x,z,,a,b]=chain.slice(j,j+5)
  const f=k.face([x,z],[a,b]),n=Math.ceil(f.l/1.54)
  const p=(u:number,d:number,h:number):V=>{
   const [x,z]=f.xz(u,d)
   return [x,level(x,z)+h,z]
  }
  for(let i=0;i<n;i++){
   const start=f.l*i/n,end=f.l*(i+1)/n
   const [cx,cz]=f.xz((start+end)*.5)
   if(cz>91&&cx<501)continue // the pair of stair cheeks
   const top=.056+pick()*.017,soil=.273+pick()*.17
   const face=0x959083+Math.floor(pick()*10)*0x010101
   s.quad(p(start,-.103,top),p(end,-.103,top),p(end,.071,top),p(start,.071,top),face)
   s.quad(p(start,.071,top),p(end,.071,top),p(end,.071,-.092),p(start,.071,-.092),0x6c655b)
   s.quad(p(start,-.103,.021),p(end,-.103,.021),p(end,-soil,.009),p(start,-soil,.009),0x70634e)
  }
 }
}

function lamp(k:Kit,x:number,z:number){
 const y=ground(k.terrain,x,z)
 for(const [h,d,r] of [[-.12,.195,.465],[.075,.085,.375],[.16,.49,.262],[.644,.07,.313],
     [.714,.107,.218],[.81,2.68,.113],[3.42,.073,.186],[3.49,.13,.238],[3.6,.11,.348]]){
  k.pole(x,y+h,z,r,d,dark,'metal','rod')
 }
 k.palette.lanterns.push([x,z])
 k.put('ball',x,y+3.973,z,.42,.628,.42,0xe1ddc9,'dusk')
 k.pole(x,y+4.173,z,.438,.064,patina,'metal','rod')
 k.pole(x,y+4.227,z,.399,.165,dark,'metal','taper')
 k.pole(x,y+4.357,z,.077,.125,patina,'metal','rod')
 for(let i=0;i<4;i++){
  const angle=i*tau/4+.39
  k.pole(x+.183*Math.cos(angle),y+3.67,z+.183*Math.sin(angle),.019,.55,dark,'metal','box')
 }
}
// The long grain follows each board, including benches that turn at the fork.
function boards(materials:Finishes){
 const base=materials.get('bark')
 return new T.ShaderMaterial({uniforms:base.uniforms,vertexShader:base.vertexShader,
  fragmentShader:common+/*glsl*/`
   varying vec3 wp,wn,albedo;
   varying vec2 st;
   void main(){
    vec3 n=normalize(wn);
    float wave=valueNoise(st*vec2(2.1,3.5)+wp.y*1.7);
    vec2 grain=vec2(st.x*5.8,st.y*28.+wave*2.4+wp.y*4.76);
    float line=valueNoise(grain)-.5;
    float detail=1.-smoothstep(6.,23.,length(cameraPosition-wp));
    vec3 color=albedo*(.966+.094*wave+.249*detail*line);
    gl_FragColor=vec4(finish(illuminate(color,wp,n,.97,visibility(wp,n)),wp),1.);
   }`
 })
}
function bench(k:Kit,x:number,z:number,a:number,i:number){
 const f=k.face([x,z],[x+Math.cos(a),z+Math.sin(a)]),y=f.h(0)
 const slats=[0x796248,0x826e54,0x665b44,0x725840,0x736048],wood=slats[i%5]
 for(const j of [-1,1]){
  const u=.817*j
  const h=f.h(u)
  f.box(u,(h+y)*.5+.126,0,.122,y-h+.529,.516,0x847f74)
  f.box(u,y+.387,0,.124,.098,.589,0x99958b)
  k.beam(f.at(u,y+.344,-.207),f.at(u,y+.913,-.34),.064,dark,'metal','box')
  k.beam(f.at(u,y+.43,.212),f.at(u,y+.671,.168),.052,dark,'metal','box')
  f.box(u,y+.669,-.061,.074,.045,.49,dark,'metal')
 }
 for(let j=0;j<5;j++){
  f.box(0,y+.468-.012*Math.sin(j*.75),.226-.105*j,2.318,.053,.093,wood+(j%3)*0x040404,'bark')
 }
 for(let j=0;j<4;j++)f.box(0,y+.553+j*.108,-.212-j*.025,2.318,.099,.047,wood+0x090807,'bark')
}
function basket(k:Kit,x:number,z:number){
 const y=ground(k.terrain,x,z)
 k.pole(x,y-.08,z,.48,.91,0x252924,'matte','crown')
 k.pole(x,y+.83,z,.518,.039,dark,'metal','crown')
 k.pole(x,y+.868,z,.389,.008,0x11120f,'matte','crown')
 for(let i=0;i<14;i++){
  const a=tau*i/14
  k.box(x+.245*Math.cos(a),y+.434,z+.245*Math.sin(a),.042,.802,.044,patina,-a,'metal')
 }
}
function beds(k:Kit,stems:Surface){
 const rand=random(8823746)
 for(const [x,z] of plan.beds){
  for(let i=0;i<17;i++){
   const a=tau*rand(),r=.74*Math.sqrt(rand())
   const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r
   const y=ground(k.terrain,px,pz),h=.29+rand()*.32
   if(i%4===0)k.put('hedge',px,y+.002,pz,.59+rand()*.2,h*.27,.56,rand()>.5?0x796647:0x655532,'foliage',a)
   for(let j=0;j<6;j++){
    const q=a+j*2.399,ux=.25*Math.sin(q),uz=.25*Math.cos(q),length=h*(.73+rand()*.58)
    const twig=(u:number,d:number,w:number):V=>[px+ux*u+d,y+length*u,pz+uz*u+w]
    const tint=[0x766342,0x715939,0x61492a,0x8a7853,0x865930][j]
    stems.triangle(twig(-.07,-.014,.007),twig(-.07,.014,-.007),twig(1,0,0),tint)
    stems.triangle(twig(.38,0,.011),twig(.38,0,-.011),twig(.85,-uz*.57,ux*.57),tint+0x101010)
    stems.triangle(twig(.53,.01,0),twig(.53,-.01,0),twig(.95,uz*.46,-ux*.46),tint+0x171612)
   }
  }
 }
 // Weathered stone in the triangular lawn. Slant the cap and blend the
 // normal of each planar chip with the local rounded surface.
 const x=689.55,z=30.3,y=ground(k.terrain,x,z)
 const g=new T.IcosahedronGeometry(1,3)
 const p=g.getAttribute('position'),original=g.getAttribute('normal').clone(),color=[]
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getY(i),w=p.getZ(i)
  const r=1+.088*Math.sin(4.1*u+2.1*w)*Math.cos(4*v-u)+.043*Math.sin(8.6*w+3.2*v)
  const top=Math.min(v*r*.974,.807-.14*u+.17*w)
  p.setXYZ(i,x+1.18*u*r+.17*v,y+.419+top,z+.926*w*r-.14*v)
  const value=123+Math.round(v*14+Math.cos(u*7+v*3)*7+Math.sin(v*8-w*3)*6)
  color.push(value+1,value-3,value-9)
 }
 g.computeVertexNormals()
 const normal=g.getAttribute('normal')
 for(let i=0;i<p.count;i++){
  const v=new T.Vector3().fromBufferAttribute(normal,i)
  v.lerp(new T.Vector3().fromBufferAttribute(original,i),.58).normalize()
  normal.setXYZ(i,v.x,v.y,v.z)
 }
 g.setAttribute('parkColor',new T.Uint8BufferAttribute(color,3,true));g.computeBoundingSphere()
 const rock=new T.Mesh(g,colors(k.palette,'matte'))
 rock.name='Tennis fork boulder';rock.layers.enable(1);k.group.add(rock)
}
function local(group:T.Group,content:T.Group,x:number,y:number,z:number,range:number){
 const lod=new T.LOD()
 lod.position.set(x,y,z);content.position.copy(lod.position).negate()
 lod.addLevel(content,0);lod.addLevel(new T.Group(),range*(touch?.75:1),.07)
 lod.name=content.name
 group.add(lod)
}
// Only the fine wire fabric. The existing landmark module owns the rails,
// uprights and all six playing surfaces. Match its post-by-post grade exactly.
function courtFabric(park:T.Group,height:HeightField,materials:Finishes){
 const x=636.98,z=48.39,a=24.62*tau/360,c=Math.cos(a),s=Math.sin(a)
 const w=44.36,d=18.43,points:number[]=[],coords:number[]=[],idx:number[]=[]
 const corners=[[w,d],[w,-d],[-w,-d],[-w,d]]
 for(let side=0;side<4;side++){
  const [u,v]=corners[side],[r,t]=corners[(side+1)%4]
  const length=Math.hypot(r-u,t-v),n=Math.round(length/3.2)
  for(let i=0;i<=n;i++){
   const l=mix(u,r,i/n),b=mix(v,t,i/n)
   const px=x+c*l-s*b,pz=z+s*l+c*b,y=height.at(px,pz),j=points.length/3
   points.push(px,y+.083,pz,px,y+3.11,pz)
   coords.push(length*i/n,0,length*i/n,3.027)
   // Leave a break at the upper tennis walk for access.
   if(i<n&&!(side===1&&i===14))idx.push(j,j+1,j+2,j+2,j+1,j+3)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 g.setIndex(idx);g.computeBoundingSphere()
 const mat=new T.ShaderMaterial({
  uniforms:materials.lights,side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:/*glsl*/`
   varying vec2 wire; varying vec3 wp;
   void main(){
    wire=vec2(uv.x+uv.y,uv.x-uv.y)*13.55;
    wp=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:common+/*glsl*/`
   varying vec2 wire; varying vec3 wp;
   vec2 integral(vec2 p){return floor(p)*.057+min(fract(p),vec2(.057));}
   void main(){
    // Integrate both wire directions over a pixel to suppress distant moiré.
    vec2 width=max(fwidth(wire),vec2(.001));
    vec2 mask=(integral(wire+width*.5)-integral(wire-width*.5))/width;
    float wireAlpha=1.-(1.-mask.x)*(1.-mask.y);
    float distanceFade=1.-smoothstep(49.,114.,distance(wp,cameraPosition));
    vec3 wire=vec3(.112,.156,.137)*mix(vec3(1.),vec3(.24,.29,.39),sqrt(uNight));
    gl_FragColor=vec4(finish(wire,wp),wireAlpha*distanceFade*.92);
   }`
 })
 mat.forceSinglePass=true
 const fabric=new T.Mesh(g,mat),group=new T.Group()
 group.name='Tennis court wire';fabric.name=group.name;group.add(fabric)
 local(park,group,x,height.at(x,z),z,175)
}

// Patchy dormant turf. The width of each fringe is clipped in plan against
// all walking, recreation and landmark surfaces before generating geometry.
function vergeMaterial(materials:Finishes){
 const mat=new T.ShaderMaterial({
  uniforms:materials.lights,side:T.DoubleSide,transparent:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-.42,polygonOffsetUnits:-1,
  vertexShader:/*glsl*/`
   varying vec2 param; varying vec3 wp,wn;
   void main(){
    param=uv;wn=normal;
    wp=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:common+/*glsl*/`
   uniform sampler2D grass,road;
   varying vec2 param; varying vec3 wp,wn;
   void main(){
    vec2 p=wp.xz;
    float drift=valueNoise(p*.48)*.53+valueNoise(p*1.77)*.28+valueNoise(p*8.69)*.19;
    float sand=smoothstep(.414,.696,drift);
    vec3 thatch=texture2D(grass,p*.38).rgb*mix(vec3(.719,.805,.53),vec3(.58,.922,.55),uSummer);
    vec3 grit=texture2D(road,p*.29).rgb*vec3(1.06,.929,.786);
    vec3 base=mix(thatch,grit,sand*.72);
    vec3 n=normalize(wn);
    float opacity=1.-smoothstep(.045,.985,param.x);
    opacity*=.32+.55*sand;
    if(param.y>.5){
     base=mix(thatch,grit,.48)*vec3(.921,.95,1.04);
     opacity=1.-smoothstep(.43,.91,param.x+drift*.29-.126);
    }
    if(param.y<-.05){
     base=vec3(.081,.063,.051);
     opacity=-param.y*(1.-smoothstep(.045,.963,param.x));
    }
    opacity*=1.-smoothstep(20.,34.,distance(cameraPosition,wp));
    gl_FragColor=vec4(finish(illuminate(base,wp,n,1.,visibility(wp,n))+pavementLight(wp,base),wp),opacity);
   }`
 })
 mat.forceSinglePass=true
 return mat
}
class Verge {
 points:number[]=[]
 uv:number[]=[]
 idx:number[]=[]
 patch(terrain:HeightField,x:number,z:number,a:number,w:number,d:number,tone:number){
  const c=Math.cos(a),s=Math.sin(a),n=tone>0?39:13,rings=tone>0?6:1
  const k=this.points.length/3
  this.points.push(x,ground(terrain,x,z)+.038,z);this.uv.push(0,tone)
  // Several rings keep the wider bare-soil patch draped over the mesh.
  for(let i=1;i<=rings;i++)for(let j=0;j<n;j++){
   const f=i/rings,u=w*f*Math.cos(tau*j/n),v=d*f*Math.sin(tau*j/n)
   const px=x+c*u-s*v,pz=z+s*u+c*v
   this.points.push(px,ground(terrain,px,pz)+(tone>0?.022:.031),pz)
   this.uv.push(f,tone)
   const a=k+1+(i-1)*n,b=a+j,q=a+(j+1)%n
   if(i===1)this.idx.push(k,q,b)
   else this.idx.push(b-n,q-n,q,b-n,q,b)
  }
 }
 strip(terrain:HeightField,x:number,z:number,a:number,b:number,width:number){
  const length=Math.hypot(a-x,b-z)
  const u=(a-x)/length,v=(b-z)/length,n=Math.ceil(length/1.47)
  const m=Math.ceil(width/1.33)
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const d=mix(.194,width,j/m),px=mix(x,a,i/n)+v*d,pz=mix(z,b,i/n)-u*d
   const k=this.points.length/3
   this.points.push(px,ground(terrain,px,pz)+.009,pz)
   this.uv.push(j/m,0)
   if(i<n&&j<m)this.idx.push(k,k+m+1,k+1,k+1,k+m+1,k+m+2)
  }
 }
 flush(group:T.Group,mat:T.ShaderMaterial){
  if(!this.idx.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,mat);mesh.name='Dormant verge';group.add(mesh)
 }
}

// Individual folded leaves and short straw tufts by the walk. Clusters live
// in small cells. Only the leaf litter can drift into the gutter. Each grass
// envelope was checked against the whole path polygon in parkwalk.py.
function winter(park:T.Group,height:HeightField,materials:Finishes){
 const rand=random(681513),cells=new Map<number,{debris:Surface,grass:Verge}>(),pitch=27
 const litter=[0x936238,0x684a2c,0x977244,0x80512a,0xb47636,0x65513c,0x936e4e,0x584431]
 const straw=[0xa29364,0x927548,0xb2905d,0x9c9261,0xb49d63,0x948453]
 const mat=colors(materials,'foliage'),fringe=vergeMaterial(materials)
 const cell=(x:number,z:number)=>{
  const key=Math.floor(x/pitch)*1000+Math.floor(z/pitch)+100
  if(!cells.has(key))cells.set(key,{debris:new Surface(),grass:new Verge()})
  return cells.get(key)!
 }
 function leaf(s:Surface,x:number,z:number,size:number){
  const a=rand()*tau,c=Math.cos(a)*size,d=Math.sin(a)*size
  const point=(u:number,v:number,up:number):V=>{
   const xx=x+c*u-d*v,zz=z+d*u+c*v
   return [xx,ground(height,xx,zz)+up,zz]
  }
  const r=.032+.017*rand()
  const t=point(0,-.31,.031),b=point(-.14,.38,.029)
  const color=litter[Math.floor(rand()*litter.length)]
  s.triangle(point(-.44,0,r),b,t,color)
  s.triangle(point(.56,.023,r+.009),t,b,color+0x0a0806)
 }
 function tuft(s:Surface,x:number,z:number){
  const count=touch?5:8,h=.044+rand()*.106
  const tint=straw[Math.floor(rand()*straw.length)],a=rand()*tau
  for(let i=0;i<count;i++){
   const c=Math.cos(a+i*2.4),d=Math.sin(a+i*2.4)
   const r=rand()*.043,u=x+c*r,v=z+d*r,y=ground(height,u,v)-.019
   const wide=.006+.007*rand()
   s.triangle([u-d*wide,y,v+c*wide],[u+d*wide,y,v-c*wide],
    [u+.062*c+.03,y+h*(.74+.55*rand()),v+.074*d],tint+(i%3)*0x070603)
  }
 }
 for(const chain of plan.edges)for(let j=0;j<chain.length-2;j+=3){
  const [x,z,width,a,b]=chain.slice(j,j+5)
  const len=Math.hypot(a-x,b-z),u=(a-x)/len,v=(b-z)/len
  if(len<.54)continue
  const at=(t:number,d:number)=>[x+t*u+d*v,z+t*v-d*u]
  if(width>.58){
   const parts=Math.ceil(len/6),limit=Math.min(width-.02,3.62)
   for(let q=0;q<parts;q++){
    const [x0,z0]=at(len*q/parts,0),[x1,z1]=at(len*(q+1)/parts,0)
    cell((x0+x1)/2,(z0+z1)/2).grass.strip(height,x0,z0,x1,z1,limit)
   }
  }
  const n=Math.max(1,Math.ceil(len/(touch?1.45:1.21)))
  for(let i=0;i<n;i++){
   const t=.18+(len-.36)*(i+.16+rand()*.68)/n
   const [cx,cz]=at(t,.5),s=cell(cx,cz).debris
   if(width>.53){
    // Keep the furthest bent tip within the prevalidated strip, even
    // where two paths form a narrow point at the end of a small island.
    const m=rand()<.35?1:2
    for(let q=0;q<m;q++){
     const d=.375+(width-.55)*(q?rand()**2:rand()*.15)
     const [xx,zz]=at(t,d)
     tuft(s,xx,zz)
    }
   }
   if(rand()>.71)continue
   const scale=.15+rand()*.59
   const count=Math.ceil((touch?8:13)*rand()**.7)
   const dist=rand()**2*1.35+.178
   for(let q=0;q<count;q++){
    const [xx,zz]=at(t+(rand()-.5)*scale*2,dist+(rand()-.5)*scale*1.58)
    leaf(s,xx,zz,.068+rand()*.117)
   }
  }
 }
 // Local occlusion at the feet of small fixtures, separate from sun shadows.
 for(const [x,z,a] of plan.seats){
  const g=cell(x,z).grass
  g.patch(height,x,z,a,1.53,.699,-.238)
  for(const d of [-.817,.817])g.patch(height,x+d*Math.cos(a),z+d*Math.sin(a),a,.257,.474,-.43)
 }
 for(const [x,z] of [...plan.bins,...plan.lamps])cell(x,z).grass.patch(height,x,z,0,.51,.505,-.522)
 for(const [x,z] of plan.beds)cell(x,z).grass.patch(height,x,z,0,1.08,1.04,-.59)
 const soil=cell(689.55,30.3).grass
 soil.patch(height,689.55,30.88,0,4.46,4.86,1)
 soil.patch(height,689.55,30.3,0,1.9,1.64,-.76)
 for(const [id,{debris:s,grass}] of cells){
  const x=(Math.floor(id/1000)+.5)*pitch,z=(id%1000-99.5)*pitch
  const group=new T.Group()
  group.name='Leaves and winter grass'
  s.flush(group,mat,'West hill leaf litter')
  grass.flush(group,fringe)
  local(park,group,x,height.at(x,z),z,50)
 }
}

export function parkwalk(materials:Finishes,height:HeightField):T.Group{
 const park=new T.Group()
 park.name='Fort Greene Park walks'
 const stone=colors(materials,'matte'),grit=colors(materials,'road'),timber=boards(materials)
 const approachKit=new Kit(materials,height),steps=new Surface(),wall=new Surface()
 const landings=new Surface()
 approach(approachKit,steps,landings);retainingWall(height,wall)
 landings.flush(approachKit.group,grit,'Hospital stair landings')
 steps.flush(approachKit.group,stone,'DeKalb flights',true)
 wall.flush(approachKit.group,stone,'DeKalb retaining wall',true)
 local(park,approachKit.flush('Hospital approach'),542,14,112,202)
 const paths=new Kit(materials,height),asphalt=new Surface()
 path(paths,asphalt)
 asphalt.flush(paths.group,grit,'Footpath aggregate and edging')
 local(park,paths.flush('Park paths'),585,23,4,261)
 for(const west of [true,false]){
  const kit=new Kit(materials,height)
  for(const [x,z] of plan.lamps)if((x<560)===west)lamp(kit,x,z)
  plan.seats.forEach(([x,z,a],i)=>{if((x<560)===west)bench(kit,x,z,a,i)})
  for(const [x,z] of plan.bins)if((x<560)===west)basket(kit,x,z)
  if(!west){
   const soil=new Surface()
   beds(kit,soil)
   soil.flush(kit.group,stone,'Winter beds')
  }
  const assembly=kit.flush(west?'West Hill fixtures':'Tennis path fixtures')
  for(const item of assembly.children)if(item instanceof T.InstancedMesh&&item.material===materials.get('bark'))item.material=timber
  local(park,assembly,west?509:637,22,west?3:51,202)
 }
 courtFabric(park,height,materials)
 winter(park,height,materials)
 return park
}
