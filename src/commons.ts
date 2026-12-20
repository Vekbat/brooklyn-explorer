import * as T from 'three'
import plan from '../data/commons.json'
import {Block,HeightField,touch} from './data'
import {Finishes,Kit,Front,random,XZ,V} from './kit'
import {common,un} from './light'
import type {Tree} from './trees'

// Myrtle's long axis in the local East/South grid. All controls in metres.
const [ox,oz]=plan.origin,[cos,sin]=plan.axis
function site(u:number,v:number):XZ{return [ox+cos*u-sin*v,oz+sin*u+cos*v]}
const seatDepth=[.83,1.13,1.51]
const obstructions=[
 ...plan.beds.map(([l,r])=>[l,r,59.03,68.89]),
 ...plan.furniture.map(([l,r,v,t])=>[l,r,v-seatDepth[t],v+seatDepth[t]])
]

export function commonsTrees():Tree[]{
 return plan.trees.map(([u,v,d],i)=>[...site(u,v),d,0,0,38135+113*i])
}

export function commonsSolids(height:HeightField):Block[]{
 const out:Block[]=[]
 // Keep tops local to the grade, including the falling west end of Myrtle.
 for(const [l,r,a,b] of obstructions){
  const n=Math.ceil((r-l)/12)
  for(let i=0;i<n;i++){
   const x=l+(r-l)*i/n,y=l+(r-l)*(i+1)/n
   const corners=[site(x,a),site(y,a),site(y,b),site(x,b)]
   const h=corners.map(p=>height.at(...p))
   out.push([-44100-out.length,0,Math.min(...h)-.4,Math.max(...h)+1.78,1,0,0,[corners.flat()],'',1])
  }
 }
 return out
}

// Opaque throughout the public plaza. The other channels store gravel,
// turf and local occlusion. The imagery used to trace this is never drawn.
function groundPlan(){
 const tex=document.createElement('canvas')
 const s=touch?3:5
 tex.width=s*240;tex.height=s*136
 const c=tex.getContext('2d')!
 c.setTransform(s,0,0,s,88*s,28*s)
 const path=(list:number[][])=>{
  c.beginPath()
  for(const [x,y] of list)c.lineTo(x,y)
  c.closePath()
 }
 path(plan.outline)
 c.clip()
 c.fillStyle='#0000ff';c.fillRect(-88,-28,240,136)
 c.fillStyle='#ff00ff';c.fillRect(-.82,2.74,75.53,48.68)
 c.fillStyle='#0000ee'
 path([[7.36,41.45],[35.19,11.35],[38.65,11.35],[68.37,41.45],
       [65.22,41.45],[36.98,14.72],[10.94,41.45]])
 c.fill()
 for(const lawn of plan.lawns){
  path(lawn);c.strokeStyle='#0000aa';c.lineWidth=.45;c.stroke()
  c.fillStyle='#00ffd8';c.fill()
 }
 c.globalCompositeOperation='source-atop'
 for(const [l,r,a,b] of obstructions){
  for(let i=4;i>0;i--){
   const d=i*.158
   c.fillStyle='rgba(10,8,8,.096)'
   c.fillRect(l-d,a-d,r-l+2*d,b-a+2*d)
  }
 }
 for(const [x,y] of plan.trees){
  const g=c.createRadialGradient(x,y,.15,x,y,1.32)
  g.addColorStop(0,'rgba(48,8,13,.84)')
  g.addColorStop(.38,'rgba(48,8,13,.39)')
  g.addColorStop(1,'rgba(32,0,8,0)')
  c.fillStyle=g;c.fillRect(x-1.32,y-1.32,2.64,2.64)
 }
 for(const [l,r] of plan.beds){
  c.fillStyle='#25004f';c.fillRect(l+.42,59.45,r-l-.84,9)
 }
 const t=new T.CanvasTexture(tex)
 t.flipY=false;t.anisotropy=touch?2:4
 return t
}

const groundFragment=common+/*glsl*/`
 varying vec3 wp;
 varying vec3 wn;
 varying vec2 sitePos;
 uniform sampler2D planMask,grass,road,pave,roadN,paveN,grassN;
 void main(){
  vec2 p=sitePos;
  vec4 mask=texture2D(planMask,(p+vec2(88.,28.))/vec2(240.,136.));
  if(mask.a<.46)discard;
  float distanceM=distance(cameraPosition,wp);
  float aa=max(.0001,length(fwidth(p)));
  float detail=1.-smoothstep(.057,.239,aa);
  float darkWalk=step(2.74,p.y)*step(p.y,51.46);
  float promenade=step(51.46,p.y);
  float ribbon=step(58.86,p.y)*step(p.y,69.12);
  float edge=min(abs(p.y-58.83),abs(p.y-69.11));
  float strip=(1.-smoothstep(.092,.124+aa,edge));
  vec2 spacing=mix(vec2(.917,.61),vec2(.46,.31),ribbon);
  vec2 grid=p/spacing;
  grid.x+=.5*mod(floor(grid.y),2.);
  vec2 grout=min(fract(grid),1.-fract(grid))*spacing;
  float joint=1.-smoothstep(.002,.009+aa*.54,min(grout.x,grout.y));
  vec2 st=p*.316;
  vec3 slab=texture2D(pave,st).rgb;
  float grey=dot(slab,vec3(.28,.42,.3));
  vec3 limestone=vec3(.679,.647,.602)-vec3(.135,.104,.069)*darkWalk-vec3(.053,.038,.007)*ribbon;
  limestone+=.056*promenade-.126*strip;
  limestone+=.285*(grey-.54)+.072*(hash(floor(grid))-.5);
  limestone*=1.-joint*.319*detail;
  limestone+=.047*(valueNoise(p*66.)-.5)*detail;
  // Circular stone inlay outside Dibner, represented only as paving.
  vec2 q=p-vec2(15.1,-7.35);
  float r=length(q);
  if(r<8.59){
   vec2 a=mat2(.898,.44,-.44,.898)*q;
   float inner=1.-smoothstep(7.67,7.73+aa,r);
   float ring=1.-smoothstep(.153,.197+aa,abs(r-7.98));
   float trim=1.-smoothstep(.043,.071+aa,abs(r-6.67));
   float lines=1.-smoothstep(.032,.055+aa,min(abs(a.x),abs(a.y)));
   limestone*=1.-.216*inner-.17*ring+.31*inner*max(trim,lines);
  }
  vec2 g1=p*.418,g2=mat2(.46,.888,-.888,.46)*p*.178;
  float dirt=mix(texture2D(road,g1).r,texture2D(road,g2).r,.42);
  float stain=valueNoise(p*.39)-.5;
  vec3 gravel=vec3(.564,.477,.385)+.48*(dirt-.27)+stain*.085;
  gravel+=(valueNoise(p*118.)-.5)*.094*detail;
  vec3 lawn=texture2D(grass,p*.295).rgb*mix(vec3(.703,.839,.552),vec3(.583,.936,.552),uSummer)+stain*.088;
  vec3 base=mix(mix(limestone,gravel,mask.r),lawn,mask.g);
  base+=.052*(valueNoise(p*.12)-.5);
  // Windblown leaf litter gathers against benches and around the roots.
  if(aa<.068){
   vec2 g=p*5.37;
   vec2 cells=floor(g);
   float h=hash(cells),k=hash(cells+17.52);
   float density=.015+.059*mask.r+.041*mask.g+.34*sat(1.-mask.b);
   if(h<density){
    vec2 leaf=fract(g)-.5+.36*(vec2(k,hash(cells-2.13))-.5);
    float angle=k*6.2832;
    vec2 axis=vec2(cos(angle),sin(angle));
    vec2 size=vec2(dot(axis,leaf),dot(vec2(axis.y,-axis.x),leaf));
    float radius=.153+hash(cells+23.)*.193;
    float width=abs(size.y)*1.73+abs(size.x)*.79;
    float m=1.-smoothstep(radius*.78,radius+aa*2.3,width);
    vec3 leafColor=mix(vec3(.278,.172,.106),vec3(.752,.499,.198),k);
    leafColor*=mix(.71,1.09,step(0.,size.y));
    base=mix(base,leafColor,m*(1.-smoothstep(.017,.064,aa)));
   }
  }
  vec3 bump=mix(mix(texture2D(paveN,st).xyz,texture2D(roadN,g1).xyz,mask.r),
                         texture2D(grassN,p*.295).xyz,mask.g)*2.-1.;
  vec3 n=normalize(wn+vec3(bump.x,0.,bump.y)*.43*(1.-smoothstep(23.,120.,distanceM)));
  vec3 color=illuminate(base,wp,n,.17+.804*mask.b,visibility(wp,n))+pavementLight(wp,base);
  gl_FragColor=vec4(finish(color,wp),1.);
 }`
function paving(m:Finishes,h:HeightField){
 // Same nodes, diagonal and spacing as the 2 m Land tiles, including across
 // their seams. No floating rectangle or interpolation through the lawns.
 const geom=new T.BufferGeometry()
 const positions:number[]=[],uv:number[]=[],indices:number[]=[]
 const stride=117
 for(let z=-394;z<=-260;z+=2)for(let x=-348;x<=-116;x+=2){
  const k=positions.length/3
  positions.push(x,h.at(x,z)+.022,z)
  uv.push((x-ox)*cos+(z-oz)*sin,(z-oz)*cos-(x-ox)*sin)
  // Skip broad areas outside the traced walk before applying the exact mask.
  const u=uv[uv.length-2],v=uv[uv.length-1]
  const inside=v<54?((u> -19&&u<95)||(u<=-55&&v>16)||v>43):(v<89||(u> -19&&u<10)||(u>65&&u<94))
  if(inside&&z< -260&&x< -116)indices.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geom.setIndex(indices);geom.computeVertexNormals()
 const mat=new T.ShaderMaterial({uniforms:{...m.lights,planMask:un(groundPlan())},vertexShader:/*glsl*/`
 varying vec3 wp;
 varying vec3 wn;
 varying vec2 sitePos;
 void main(){
  wp=position;
  wn=normal;
  sitePos=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,fragmentShader:groundFragment,polygonOffset:true,polygonOffsetFactor:-1.1,polygonOffsetUnits:-1})
 const mesh=new T.Mesh(geom,mat)
 mesh.name='Commons · campus paving and diagonal lawns'
 return mesh
}

const oak=[0xdac29f,0xd4bd99,0xe1cba9,0xdcc5a3,0xcfb18b,0xe0caab]
const steel=0x444649,black=0x292e2e,handle=0x878789

// Slats run along each bench with narrow shadow gaps. Each three-metre
// module is level, stepping independently on the west promenade's grade.
function woodRun(f:Front,width:number,backs:boolean,solid:boolean,arms:boolean){
 const count=Math.max(1,Math.round(f.l/3.04))
 const span=f.l/count,slats=Math.round(width/.104)
 const r=random(Math.round((f.a[0]*359+f.a[1]*711)*17))
 for(let i=0;i<count;i++){
  const u=span*(i+.5),y=f.h(u)+.473
  if(solid){
   f.box(u,y-.39,0,span-.014,.623,width-.106,steel)
   f.box(u,y-.082,0,span-.023,.048,width-.058,black)
  }else{
   f.box(u,y-.12,0,span-.18,.091,width*.6,steel)
   for(const a of [-1,1])f.box(u+a*(span*.5-.24),y-.305,0,.087,.47,width*.79,steel)
  }
  for(let j=0;j<slats;j++){
   const z=width*((j+.5)/slats-.5)
   f.box(u,y-.032,z,span-.013,.064,width/slats-.009,oak[Math.floor(r()*oak.length)])
  }
  if(backs&&(count<4||i%4!==1)&&!(width>1.44&&count===3&&i!==1)){
   const end=-width*.5+.058
   for(let j=0;j<3;j++)f.box(u,y+.139+j*.111,end-.018*j,span-.018,.101,.072,oak[Math.floor(r()*oak.length)])
   for(const a of [-1,1])f.box(u+a*(span*.5-.33),y+.148,end-.062,.055,.482,.058,steel)
  }
  if(arms){
   const edge=width*.32
   f.box(u,y+.223,0,.036,.034,2*edge+.031,handle,'metal')
   for(const offset of [-edge,edge])f.box(u,y+.111,offset,.036,.226,.036,handle,'metal')
  }
 }
}

function grove(k:Kit){
 for(const [a,b,v,type] of plan.furniture){
  const face=(z:number,side:number)=>k.face(site(side>0?a:b,z),site(side>0?b:a,z))
  if(type===1){
   const table=face(v,1)
   const count=Math.round(table.l/3.045),d=table.l/count
   for(let i=0;i<count;i++){
    const mid=d*(i+.5),h=table.h(mid)
    for(let j=0;j<9;j++)table.box(mid,h+.767,(j-4)*.101,d-.015,.067,.094,oak[(j+3*i)%oak.length])
    for(const p of [-1,1]){
     table.box(mid+p*(d*.5-.419),h+.38,0,.138,.764,.62,steel)
     table.box(mid+p*(d*.5-.419),h+.674,0,.14,.1,.864,black)
    }
   }
  }
  for(const s of [-1,1]){
   const offset=type===1?.884:seatDepth[type]/2+.021
   const w=type===1?.412:seatDepth[type]-.065
   woodRun(face(v+offset*s,s),w,type!==1,type===2,type!==1)
  }
 }
}

// Seeded dormant stems and retained evergreen foliage. A single geometry
// per planting group keeps the cost independent of the number of shoots.
function winterBed(k:Kit,l:number,r:number){
 const rng=random(607231+Math.round(l*41))
 const stems:number[]=[],colors:number[]=[]
 const add=(p:V,color:number,gain:number)=>{
  stems.push(...p)
  colors.push((color>>16)*gain/255,((color>>8)&255)*gain/255,(color&255)*gain/255)
 }
 const dx=touch?1.52:1.124
 const plants=[0x60613d,0x666840,0x566140,0x555c36,0x645438,0x7d693d,0x685435]
 for(let u=l+1.68;u<r-1.36;u+=dx)for(let v=59.84;v<68.34;v+=dx){
  const a=T.MathUtils.clamp(u+dx*(rng()-.24)*.67,l+2.02,r-2.02)
  const b=T.MathUtils.clamp(v+dx*(rng()-.23)*.74,60.34,67.56)
  const [x,z]=site(a,b)
  const y=k.terrain.at(x,z)
  const plot=.45*Math.sin(u*.62+v)+.55*Math.cos(v*1.53-u*.46)
  const tall=plot>-.21
  const h=(tall?.513:.32)+.31*rng()
  const color=plants[tall?Math.floor(rng()*4):4+Math.floor(rng()*3)]
  k.put('hedge',x,y+h*.326,z,dx*1.59,h,dx*1.242,color,'foliage',rng()*6.28)
  if(touch&&rng()<.43)continue
  const count=touch?5:10
  for(let j=0;j<count;j++){
   const angle=rng()*6.283,w=.011+rng()*.029
   const a=Math.cos(angle),b=Math.sin(angle)
   const off=rng()*.38,spread=off+.048+rng()*.187
   const top=y+h*(.73+.53*rng())
   const col=rng()<.47?0xb49d6c:tall?0x888958:0x937c54
   add([x+off*a-w*b,y+h*.44,z+off*b+w*a],col,.47)
   add([x+off*a+w*b,y+h*.44,z+off*b-w*a],col,.59)
   add([x+spread*a,top,z+spread*b],col,1.15)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(stems,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const m=new T.ShaderMaterial({uniforms:k.palette.lights,side:T.DoubleSide,vertexColors:true,
  vertexShader:/*glsl*/`
   varying vec3 wp,base;
   void main(){
    wp=position;base=color;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:common+/*glsl*/`
   varying vec3 wp,base;
   void main(){
    vec3 n=vec3(0.,1.,0.);
    gl_FragColor=vec4(finish(illuminate(base,wp,n,.92,visibility(wp,n)),wp),1.);
   }`})
 const spray=new T.Mesh(g,m)
 spray.name='Commons · December stems'
 k.group.add(spray)
}
function island(k:Kit,l:number,r:number){
 const a=59.03,b=68.89
 for(const side of [-1,1]){
  const z=side<0?a+.389:b-.389
  const left=site(l+1.473,z),right=site(r-1.473,z)
  woodRun(k.face(side<0?right:left,side<0?left:right),.778,true,true,false)
  const u=side<0?l+.7365:r-.7365
  // Broad end platforms face outward into the crossing paths.
  const near=site(u,a),far=site(u,b)
  woodRun(k.face(side<0?near:far,side<0?far:near),1.473,true,true,false)
 }
 winterBed(k,l,r)
}
function lighting(k:Kit){
 for(const [u,v] of plan.poles){
  const [x,z]=site(u,v),y=k.terrain.at(x,z)
  const h=v<52?4.64:5.18
  k.pole(x,y-.04,z,.219,.378,black,'matte','rod')
  k.pole(x,y+.28,z,.128,h-.23,0x333b3f,'matte','rod')
  k.pole(x,y+h-.128,z,.204,.151,black,'matte','rod')
  k.palette.lanterns.push([x,z])
  k.pole(x,y+h,z,.378,.12,0xe3ddca,'dusk','crown')
  k.pole(x,y+h+.119,z,.495,.107,black,'matte','crown')
 }
}

const dibner=3000274,rogers=3000265,east=3348771,south=3255603
export const commonsBins=new Set([dibner,rogers,east,south])
export function adjustCommons(rows:Block[]){
 // Keep all surveyed shells, heights and indices. Select material variants
 // for the light academic frame and three warm masonry elevations.
 for(const b of rows){
  if(b[0]===dibner){b[1]=3;b[5]=23}
  if(b[0]===rogers){b[1]=1;b[5]=42}
  if(b[0]===east){b[1]=2;b[5]=24}
  if(b[0]===south)b[1]=2
 }
}

const limestone=0xd4cac0,sill=0xb4a797,bronze=0x473e39
function portal(f:Front,u:number,w:number,h:number,label?:string){
 const y=f.h(u)
 f.box(u,y+h*.444,.142,w,h*.92,.172,0x15252d,'glass')
 const n=Math.max(2,Math.round(w/1.12))
 for(let j=0;j<=n;j++){
  const x=u+(j/n-.5)*w
  f.box(x,y+h*.438,.255,.091,h*.92,.125,bronze)
  if(j>0&&j<n)f.box(x+.116,y+1.21,.356,.036,.95,.047,0xb09f84,'metal')
 }
 f.box(u,y+2.676,.269,w,.118,.127,bronze)
 f.box(u,y+h*.842,.275,w,.69,.11,black)
 if(label)f.kit.text(f,u,y+h*.842,.343,w*.824,.458,label,'#f1e9da',null,'500 120px Arial',9)
}
function walls(k:Kit,rows:Block[]){
 function edge(id:number,index:number){
  const r=rows.find(b=>b[0]===id&&b[9])![7][0],i=index*2,j=(i+2)%r.length
  return k.face([r[j],r[j+1]],[r[i],r[i+1]])
 }
 const library=edge(dibner,1)
 // Limestone grid in front of recessed ribbon windows and the red entrance truss.
 const bay=library.l/12
 for(let j=0;j<=12;j++){
  const x=bay*j,y=library.h(x)
  library.box(x,(30+y)*.5-.13,.316,.648,30.48-y,.701,limestone)
  library.box(x,y+.144,.34,.733,.41,.706,sill)
 }
 for(let j=0;j<=4;j++){
  const y=16.2+j*3.45
  library.trim(y,.187,.702,.478,limestone)
  library.trim(y-.354,.269,.074,.522,sill)
 }
 library.trim(30.19,.097,.335,.414,limestone)
 const door=bay*1.5
 portal(library,door,bay-.79,4.34,'DIBNER')
 for(const s of [-1,1]){
  const foot=library.at(door+s*(bay-.32),16.09,.905)
  k.beam(foot,library.at(door,19.49,.905),.193,0xac241e,'matte','box')
 }
 library.box(door,16.09,.905,2*bay-.46,.194,.186,0xaa2721)
 for(const x of [bay*.04,library.l-bay*.06]){
  library.box(x,17.79,.798,1.01,3.84,.124,0x44235e)
  k.text(library,x,18.94,.87,.901,.4,'NYU','#f5f0e8')
 }

 // Six MetroTech. The long brick wall changes grade along the Commons.
 for(const i of [0,1]){
  const f=edge(rogers,i)
  const n=Math.round(f.l/4.94)
  for(let j=0;j<n;j++){
   const u=f.l*(j+.5)/n,y=f.h(u)
   f.box(u,(16.77+y)*.5-.18,.064,f.l/n-.016,17.13-y,.228,0xaa9484)
   f.box(u,14.24,.239,f.l/n-.859,3.58,.163,0x1c3233,'glass')
   f.box(u,14.18,.348,.073,3.66,.093,steel)
   f.box(u,15.23,.35,f.l/n-.77,.078,.094,steel)
   f.box(u,y+.105,.176,f.l/n-.012,.35,.26,0x685950)
  }
  f.trim(16.72,.214,.43,.622,limestone)
  f.trim(17.053,.102,.137,.261,sill)
  if(i===0){
   const u=f.l*.326
   for(let j=0;j<3;j++){
    const a=u+(j-1)*4.58
    f.box(a,16.54,.417,4.586,10.26,.17,0x20323a,'glass')
    for(let q=0;q<3;q++)f.box(a+q*1.526-2.29,16.55,.548,.071,10.3,.128,0x333837)
   }
   for(let j=0;j<6;j++)f.box(u,12.43+1.83*j,.544,13.76,.074,.116,0x333837)
   f.box(u,22.76,.454,14.04,2.18,.306,0xe2e1dc)
   f.box(u,22.78,.642,6.67,1.482,.212,0x50216b)
   k.text(f,u,22.77,.765,5.91,.807,'NYU   TANDON','#fcfaf7',null,'600 120px Arial',3)
  }
 }

 // Horizontal light stone courses across 115 Myrtle's stepped brick
 // elevations, and dark mullion bands at its outer corner windows.
 for(const b of rows){
  if(b[0]!==east||b[9])continue
  const ring=b[7][0],step=(b[3]-b[2])/b[4]
  for(let i=0;i<ring.length;i+=2){
   const j=(i+2)%ring.length
   const f=k.face([ring[j],ring[j+1]],[ring[i],ring[i+1]])
   if(f.l<6)continue
   f.trim(b[3]-.116,.082,.23,.216,limestone)
   for(let level=0;level<b[4];level++){
    const y=b[2]+step*(level+.14)
    f.trim(y,.071,.144,.174,0xcdb6a4)
    if(f.l<15||b[2]>92)continue
    for(const side of [-1,1]){
     const size=Math.min(6.48,f.l*.32)
     const u=(f.l+(f.l-size)*side)*.5
     f.box(u,y+step*.36,.055,size-.026,step*.612,.153,0x294456,'glass')
     for(const offset of [-1,0,1])f.box(u+offset*size*.242,y+step*.36,.148,.073,step*.618,.075,0x2d3030)
    }
   }
  }
 }

 // The low-rise faces at 100 and 115 Myrtle. Pale piers meet darker
 // mullions and granite kick plates. Upper bulk remains the city model.
 for(const [id,index] of [[east,6],[east,5],[south,7]]){
  const f=edge(id,index)
  const isEast=id===east,step=f.l/Math.round(f.l/(isEast?4.84:4.63))
  const cap=isEast?15.79:17.62
  const n=Math.round(f.l/step)
  for(let j=0;j<=n;j++){
   const u=j*step,y=f.h(u),top=isEast?cap:cap+3.52
   f.box(u,(top+y)*.5-.09,.276,.691,top-y+.211,.686,limestone)
   f.box(u,y+.21,.305,.733,.561,.711,sill)
   f.box(u,cap-.457,.295,.802,.216,.748,sill)
   if(j===n)continue
   f.box(u+step*.5,cap-1.491,.114,step,.126,.224,limestone)
   f.box(u+step*.5,y+.133,.081,step-.63,.442,.213,sill)
   if(isEast){
    f.box(u+step*.5,18.523,.098,step-.067,.137,.252,limestone)
    f.box(u+step*.5,24.581,.097,step-.067,.128,.243,limestone)
   }
  }
  f.trim(cap,.219,.722,.526,limestone)
  f.trim(cap+.364,.116,.105,.293,sill)
  f.trim(isEast?27.35:28.33,.108,.523,.39,limestone)
  if(!isEast)f.trim(cap+3.558,.22,.407,.517,limestone)
  const u=(Math.floor(n*.5)+.5)*step
  if(index!==5)portal(f,u,step-.75,cap-f.h(u),isEast?'115 MYRTLE':'100 MYRTLE')
 }
}

export function commons(materials:Finishes,height:HeightField,rows:Block[]){
 const district=new T.Group()
 district.name='Brooklyn Commons'
 const add=(mesh:T.Object3D,xz:XZ,distance:number)=>{
  const lod=new T.LOD()
  lod.position.set(xz[0],height.at(...xz),xz[1])
  mesh.position.copy(lod.position).negate()
  lod.addLevel(mesh,0)
  lod.addLevel(new T.Group(),distance*(touch?.81:1),.068)
  district.add(lod)
 }
 add(paving(materials,height),site(34,37),319)
 const k=new Kit(materials,height)
 walls(k,rows)
 lighting(k)
 add(k.flush('Commons · campus walls and lamps'),site(34,32),265)
 const benches=new Kit(materials,height)
 grove(benches)
 add(benches.flush('Commons · gravel grove'),site(37,28),154)
 for(const [l,r] of plan.beds){
  const bed=new Kit(materials,height)
  island(bed,l,r)
  add(bed.flush('Commons · Myrtle planter'),site((l+r)/2,64),123)
 }
 return district
}

// An illustrative winter crowd. StreetLife supplies the same culling,
// occupancy checks and pedestrian models as the surrounding blocks.
export function commonsPeople():[number,number,number,number][]{
 const walkers=[
  [-44.1,55.6,1.6,5],[-33.2,56.34,1.4,0],[-17.9,70.3,-1.4,8],
  [-7.9,38.22,3.01,7],[-6.9,38.56,3.05,6],[-9.1,62.4,-2.78,1],
  [24.2,-6.83,-1.1,0],[23.3,-7.19,1.41,1],[34.32,-2.49,-1.8,3],
  [28.17,5.72,1.33,9],[31.59,21.36,2.68,7],[24.8,27.49,-.53,2],
  [49.41,25.74,1.25,1],[50.19,26.12,-1.84,5],[39.83,49.84,-2.56,6],
  [22.76,54.93,1.66,2],[21.93,55.91,1.52,3],[37.86,65.41,.11,8],
  [65.3,55.44,-1.46,4],[69.84,54.82,1.32,5],[77.46,20.96,-2.96,2],
  [82.06,60.51,2.92,1],[94.87,55.18,-1.51,7],[106.42,72.16,1.49,3],
 ]
 return walkers.map(([u,v,yaw,id])=>[...site(u,v),yaw,id])
}
