/** The visible Manhattan bank, Battery to Two Bridges, in metres east/up/south.
 * Refer to docs/EASTBANK.md for sources, camera tests and limits of the model.
 * The tall shoreline masses live in skyline.bin. This geometry makes the
 * low tide wall, elevated highway, pier decks, slip faces and masts legible. */
import * as T from 'three'
import {common,type Uniforms} from './light'
import {HeightField} from './data'
import plan from '../data/eastbank.json'

// Land samples the shore at 8 m, then 2 m on selected nearby tiles. Its
// sloping shoreline triangles can peek out through a vertical pier wall.
// Mask just the coincident grid strip in the renderer's survey view. The
// original DEM, collision tests and bridge or street grades stay untouched.
export function adjustEastbank(source:HeightField):HeightField{
 const view=new HeightField(source.data,source.islands)
 const x0=-2176,z0=-1736,x1=-1478,z1=-1032,r=8.26
 const width=(x1-x0)/2+1,depth=(z1-z0)/2+1
 const rim=new Uint8Array(width*depth),v=plan.island
 for(let i=0;i<v.length;i+=2){
  const j=(i+2)%v.length,x=v[i],z=v[i+1],px=v[j],pz=v[j+1]
  const dx=px-x,dz=pz-z,squared=dx*dx+dz*dz
  const left=Math.max(x0,2*Math.ceil((Math.min(x,px)-r)*.5))
  const right=Math.min(x1,Math.max(x,px)+r)
  const top=Math.max(z0,2*Math.ceil((Math.min(z,pz)-r)*.5))
  const bottom=Math.min(z1,Math.max(z,pz)+r)
  if(left>right||top>bottom||squared<.0001)continue
  for(let b=top;b<=bottom;b+=2)for(let a=left;a<=right;a+=2){
   const q=Math.min(1,Math.max(0,((a-x)*dx+(b-z)*dz)/squared))
   if((a-x-q*dx)**2+(b-z-q*dz)**2<=r*r)rim[(a-x0+(b-z0)*width)/2]=1
  }
 }
 view.at=(x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1&&rim[(x-x0+(z-z0)*width)/2]?-1.6:source.at(x,z)
 return view
}

type Point=[x:number,z:number]
type Vec=[x:number,y:number,z:number]
const vertex=/*glsl*/`
 varying vec3 wp,wn,albedo,metric;
 attribute vec3 pigment;
 attribute vec3 uvw;
 void main(){
  wp=position;wn=normal;albedo=pigment;metric=uvw;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  // The old skyline surface can be closer than one depth sample behind
  // glass at a kilometre. Pull only the applied skins forward by two steps.
  if(uvw.z>=16.){
   metric.z-=16.;
   gl_Position.z-=.000000267*gl_Position.w;
  }
 }`
const fragment=common+/*glsl*/`
 varying vec3 wp,wn,albedo,metric;
 void main(){
  vec3 n=normalize(wn)*(gl_FrontFacing?1.:-1.);
  float mode=floor(.5+metric.z);
  vec3 v=normalize(cameraPosition-wp);
  vec3 c=albedo;
  float light=visibility(wp,n);
  if(mode==1.){ // Tidal wetting and the lighter cap of the bulkhead
   float tidal=wp.y+.25*valueNoise(wp.xz*vec2(.454,.655));
   c*=.59+.41*smoothstep(-1.51,1.56,tidal);
   c=mix(c,vec3(.671,.637,.57),.77*smoothstep(1.83,2.19,wp.y));
   c*=.85+.15*hash(floor(vec2(metric.x*.29,wp.y*.66)));
  }else if(mode==2.){
   c=mix(overhead(wp.xz)*.9+vec3(.075,.067,.063),c,.19);
   c*=.93+.07*valueNoise(.06*wp.xz);
  }else if(mode==3.){ // Six lanes, dash marks, center barrier and outside rails
   float crossRoad=metric.y*6.;
   float longitudinal=metric.x;
   float line=abs(fract(crossRoad+.5)-.5);
   float f=.47*min(.45,fwidth(crossRoad));
   float fade=1.-smoothstep(.09,.58,fwidth(crossRoad));
   float stripe=(1.-smoothstep(.021-f,.028+f,line))*
    max(step(.69,fract(longitudinal*.093)),step(2.85,abs(crossRoad-3.)));
   c*=.904+.07*valueNoise(wp.xz*.19)+.06*cos(12.566*crossRoad)*fade;
   c=mix(c,vec3(.836,.835,.814),fade*stripe);
   c*=.84+.16*smoothstep(.0,.27,min(abs(crossRoad-3.),3.-abs(crossRoad-3.)));
  }else if(mode==4.||mode==5.){ // Divided pier glazing and translucent channel glass
   vec2 uv=metric.xy/(mode==4.?vec2(2.1,3.52):vec2(.61,7.8));
   vec2 cell=abs(fract(uv)-.5);
   float f=max(0.,1.-smoothstep(.32,1.33,max(fwidth(uv.x),fwidth(uv.y))));
   float rib=smoothstep(.419,.497,max(cell.x,cell.y));
   vec3 r=reflect(-v,n);
   vec3 env=mix(vec3(.154,.211,.242),skyColor(r),.43+.46*smoothstep(-.08,.16,r.y));
   c=mix(c,env*vec3(.79,.899,.94),mode==4.?.31:.24);
   c*=.981+f*(-.061+.13*hash(floor(uv)+.03)-.348*rib);
   c+=.135*pow(1.-sat(abs(dot(v,n))),3.);
  }else if(mode==6.){
   c*=.78+.12*valueNoise(wp.xz*.38)+.106*valueNoise(wp.xz*.77);
  }else if(mode==7.||mode==8.){ // Timber boards on the museum pier, concrete on the apron.
   vec2 lengths=mode==7.?vec2(.26,5.24):vec2(3.52,5.91);
   vec2 unit=metric.xy/lengths;
   unit.y+=.38*floor(unit.x);
   vec2 edge=abs(fract(unit)-.5);
   float contrast=1.-smoothstep(.21,1.2,fwidth(unit.x));
   float join=smoothstep(.44,.49,max(edge.x,edge.y));
   c*=.911+.066*valueNoise(.45*wp.xz)+.074*valueNoise(wp.xz*.073);
   c+=contrast*(.092*hash(floor(unit))-.037-.1*join);
  }else if(mode==9.){ // Painted circles on the T-shaped pier.
   vec2 q=metric.xy-vec2(6.16);
   float rings=abs(length(q)-5.8);
   float f=max(fwidth(q.x),fwidth(q.y));
   float band=1.-smoothstep(.08,.19+f*.17,rings);
   float letter=1.-smoothstep(.13,.32+f*.17,min(
      max(abs(abs(q.x)-1.38),abs(q.y)-2.1),max(abs(q.x)-1.35,abs(q.y))));
   c=mix(c,vec3(.812,.79,.713),max(band,letter)*(1.-smoothstep(.53,3.1,f)));
  }
  vec3 result=illuminate(c,wp,n,.972,light);
  if(mode==4.||mode==5.)result+=.107*c;
  gl_FragColor=vec4(finish(result,wp),1.);
 }`
const along=(a:Point,b:Point):Point=>[b[0]-a[0],b[1]-a[1]]
const xy=(p:Point,h:number):Vec=>[p[0],h,p[1]]
const distance=(a:Point,b:Point)=>Math.hypot(...along(a,b))
const stone=0x948c7b,wall=0x6b675f,cap=0xc5bfaf,glass=0x1c3d4a,asphalt=0x68686a
const charcoal=0x2a3033,metal=0xa7acaa,white=0xddd9ce,iron=0x343439
const paving=0xaaa395,decking=0xa99379,copper=0x50786b,brass=0x8b7137

class Bank{
 cladding=false
 p:number[]=[];u:number[]=[];c:number[]=[];indices:number[]=[]
 point(a:Vec,color:number,s:number,u=0,v=0){
  this.p.push(...a);this.c.push(color>>16,(color>>8)&255,color&255);this.u.push(u,v,this.cladding?s+16:s)
 }
 // u,v run in surface metres unless supplied as a road station or cross section.
 quad(a:Vec,b:Vec,c:Vec,d:Vec,col:number,s=0,offset=0,width?:number,height?:number){
  const i=this.p.length/3
  const w=width??(s?Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]):0)
  const h=height??(s?Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]):0)
  this.point(a,col,s,offset);this.point(b,col,s,offset+w);this.point(c,col,s,offset+w,h);this.point(d,col,s,offset,h)
  this.indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 tri(a:Vec,b:Vec,c:Vec,col:number){
  const i=this.p.length/3
  this.point(a,col,0);this.point(b,col,0);this.point(c,col,0)
  this.indices.push(i,i+1,i+2)
 }
 face(a:Point,b:Point,lo:number,hi:number,col:number,s=0){
  this.quad(xy(a,lo),xy(b,lo),xy(b,hi),xy(a,hi),col,s)
 }
 ring(t:number[],height:number,lo:number,c:number,edge:number,s=0){
  const xy0:Point[]=[]
  for(let i=0;i<t.length;i+=2)xy0.push([t[i],t[i+1]])
  const indices=T.ShapeUtils.triangulateShape(xy0.map(a=>new T.Vector2(...a)),[])
  const start=this.p.length/3
  for(const a of xy0)this.point(xy(a,height),c,s)
  for(const [a,b,d] of indices)this.indices.push(a+start,b+start,d+start)
  for(let i=0;i<xy0.length;i++)this.face(xy0[i],xy0[(i+1)%xy0.length],lo,height,edge,s===2?1:0)
 }
 // The same square section makes a post, louver, boom, yard or angled tie.
 spar(a:Vec,b:Vec,w:number,col:number){
  const x=new T.Vector3(...a),y=new T.Vector3(...b)
  const d=y.clone().sub(x).normalize()
  const n=new T.Vector3(Math.abs(d.y)>.81?1:0,Math.abs(d.y)>.81?0:1,0)
  n.cross(d).normalize().multiplyScalar(w*.5)
  const m=n.clone().cross(d)
  const dirs=[n.clone().add(m),m.clone().sub(n),n.clone().add(m).negate(),n.clone().sub(m)]
  const p=dirs.map(v=>v.clone().add(x).toArray() as Vec)
  const q=dirs.map(v=>v.clone().add(y).toArray() as Vec)
  for(let j=0;j<4;j++)this.quad(p[j],p[(j+1)%4],q[(j+1)%4],q[j],col)
  if(w>.37)this.quad(q[0],q[1],q[2],q[3],col)
 }
 finish(u:Uniforms){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('pigment',new T.Uint8BufferAttribute(this.c,3,true))
  g.setAttribute('uvw',new T.Float32BufferAttribute(this.u,3))
  g.setIndex(this.indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  const m=new T.Mesh(g,mat)
  m.name='Lower Manhattan · piers and elevated waterfront'
  return m
 }
}

// Local u follows an observed edge. Positive d turns clockwise in plan.
function frame(k:Bank,a:Point,b:Point){
 const l=distance(a,b),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
 const pt=(u:number,d=0):Point=>[a[0]+u*dx-d*dz,a[1]+u*dz+d*dx]
 const at=(u:number,d:number,y:number)=>xy(pt(u,d),y)
 const face=(i:number,j:number,d:number,lo:number,hi:number,c:number,s=0)=>k.face(pt(i,d),pt(j,d),lo,hi,c,s)
 const cross=(u:number,d:number,e:number,lo:number,hi:number,c:number,s=0)=>k.face(pt(u,d),pt(u,e),lo,hi,c,s)
 const top=(i:number,j:number,d:number,e:number,y:number,c:number,s=0)=>k.quad(at(i,d,y),at(j,d,y),at(j,e,y),at(i,e,y),c,s)
 const box=(i:number,j:number,d:number,e:number,lo:number,hi:number,c:number,s=0)=>{
  face(i,j,d,lo,hi,c,s);face(i,j,e,lo,hi,c,s)
  cross(i,d,e,lo,hi,c,s);cross(j,d,e,lo,hi,c,s);top(i,j,d,e,hi,c)
 }
 return {l,pt,at,face,cross,top,box}
}
function freeway(k:Bank){
 const v=plan.fdr
 const cut=(a:number[],u:number,dy:number):Vec=>[a[0]+u*(a[2]-a[0]),a[4]+dy,a[1]+u*(a[3]-a[1])]
 const support=(a:number[],u:number,h:number)=>k.spar(cut(a,u,-a[4]+.45),cut(a,u,h),1.47,0x6f655e)
 let t=0
 for(let i=0;i<v.length-1;i++){
  const a=v[i],b=v[i+1],length=Math.hypot(a[0]-b[0],a[1]-b[1])
  const strip=(p:number,q:number,hi:number,c:number)=>k.quad(cut(a,p,hi),cut(b,p,hi),cut(b,q,hi),cut(a,q,hi),c)
  const rail=(u:number,lo:number,hi:number,c:number)=>k.quad(cut(a,u,lo),cut(b,u,lo),cut(b,u,hi),cut(a,u,hi),c)
  k.quad(cut(a,0,0),cut(b,0,0),cut(b,1,0),cut(a,1,0),asphalt,3,t,length,1)
  strip(0,1,-1.79,0x323136)
  for(const u of [0,1]){
   rail(u,-1.79,-.51,0x5b4653)
   rail(u,-.51,.94,0xa6a39b)
   strip(u,u+(u?-.027:.027),.94,cap)
  }
  rail(.5,0,.87,stone)
  if(a[4]>6&&i!==26&&i!==27){
   support(a,.83,-1.67)
   support(a,.17,-1.67)
   k.spar(cut(a,.055,-1.89),cut(a,.945,-1.89),1.12,0x524951)
  }
  if(i%2===1&&Math.abs(i-60)>1&&Math.abs(i-97)>1){
   const side=i%4===1?.995:.005
   k.spar(cut(a,side,.85),cut(a,side,7.76),.18,0x81817c)
   k.spar(cut(a,side,7.74),cut(a,side===.995?.866:.134,8.24),.265,0xc5c1b5)
  }
  t+=length
 }
}

function ferry(k:Bank){
 // Whitehall's three gate openings are set on the three front edges already
 // present in the distant mass. This closes only the visible façade.
 k.cladding=true
 const terminal:Point[]=[[-2582.1,-1058.8],[-2578.6,-1059.2],[-2577.9,-1053.2],
  [-2558.1,-1055.2],[-2558.7,-1061.2],[-2547.7,-1062.3],[-2547.1,-1056.5],
  [-2527.4,-1058.5],[-2528,-1064.5],[-2504.6,-1070.5],[-2502.9,-1064.8],
  [-2483.3,-1070.6],[-2485.1,-1076.8],[-2482.3,-1077.7],[-2489.7,-1103],[-2491.7,-1102.4],[-2499.1,-1127.6]]
 for(let j=0;j<terminal.length-1;j++){
  if([2,6,10].includes(j))continue
  const f=frame(k,terminal[j],terminal[j+1])
  f.face(-.42,f.l+.42,.47,1.98,10.09,0x323536)
  f.face(-.47,f.l+.47,.49,10.02,19.12,0x747d7d,4)
  f.face(-.47,f.l+.47,.49,19.06,28.54,0x364d56,4)
  for(const y of [10.06,19.09,28.48])f.face(-.63,f.l+.63,.72,y,y+(y>24?1.93:1.08),cap)
 }
 for(const [x,z,a,b] of [[-2577.9,-1053.2,-2558.1,-1055.2],[-2547.1,-1056.5,-2527.4,-1058.5],[-2502.9,-1064.8,-2483.3,-1070.6]]){
  const f=frame(k,[x,z],[a,b])
  f.face(0,f.l,.29,-1.79,27.32,0x394045)
  f.face(1.18,f.l-1.18,.45,-1.79,9.97,0x101a1e)
  f.face(.09,f.l-.09,.38,11.05,27.31,0x374b53,4)
  for(const j of [0,.5,1])f.box(j*f.l-.45,j*f.l+.45,0,.87,10,29.83,metal)
  for(const j of [9.93,19.12,27.39])f.box(-.68,f.l+.68,-.15,.94,j,j+.94,cap)
  f.top(-.55,f.l+.55,-16.74,.65,30.63,0x35454d)
  f.face(-.55,f.l+.55,.74,28.31,30.6,0x868e8e)
  f.face(.81,f.l-.81,.57,10.65,11.31,0xdd9133)
  for(const d of [-12.93,-7.81,-2.73])f.box(0,f.l,d-.17,d+.17,30.47,31.06,metal)
 }
 k.cladding=false
 // The adjoining Battery Maritime Building falls below the wide context
 // cutoff and is modeled once here. The setback glass is a later addition.
 k.ring(plan.battery,18.16,-2.07,0xb4a592,0x869689)
 const f=frame(k,[-2465.1,-1074.1],[-2371.7,-1101.5])
 const w=f.l
 f.box(8.1,w-8.8,-53.5,-12.6,18.15,24.7,0x446877,4)
 f.box(7.4,w-8.2,-54,-11.9,24.65,25.42,cap)
 f.box(14,w-14,-47.2,-26.9,25.32,27.6,0x9c9183)
 f.top(26,w-26,-41.7,-34.9,27.84,glass)
 for(let j=0;j<3;j++){
  const i=2+j*31.1
  f.face(i+1,i+28.4,.42,-1.65,10.15,0x192929)
  f.face(i+1,i+28.4,.44,10.15,16.66,0x577277,4)
  f.box(i-.96,i+1.29,-2.51,.87,-1.77,18.87,copper)
  for(let m=1;m<6;m++)f.face(i+4.68*m-.34,i+4.68*m+.34,.67,10,17.48,copper)
 }
 f.box(w-3.86,w-.2,-2.52,.81,-1.79,18.84,copper)
 for(const y of [9.83,16.93])f.box(-.75,w+.21,-1.1,.89,y,y+.75,copper)
 for(const j of [3.47,w-3.84]){
  f.box(j-2.66,j+2.66,-7.63,-1.15,18.13,21.82,0x72998b)
  const peak=f.at(j,-4.4,25.22)
  const base=[[-3.08,-8],[3.08,-8],[3.08,-.79],[-3.08,-.79]].map(([u,d])=>f.at(u+j,d,21.62))
  for(let i=0;i<4;i++)k.tri(base[i],base[(i+1)%4],peak,copper)
  k.spar(peak,f.at(j,-4.4,27.54),.24,brass)
 }
}
export function eastbank(uniforms:Uniforms){
 const k=new Bank()
 k.ring(plan.island,2.21,-2.51,paving,wall,2)
 for(const outline of plan.slips){
  k.ring(outline,2.86,-2.51,0x554841,0x3b3131)
  for(let i=0;i<outline.length;i+=2){
   const a:Point=[outline[i],outline[i+1]],j=(i+2)%outline.length
   const f=frame(k,a,[outline[j],outline[j+1]])
   const n=Math.ceil(f.l/3.9)
   for(let t=0;t<n;t++){
    const u=f.l*t/n
    k.spar(f.at(u,0,-2.1),f.at(u,0,3.22+.23*(t%2)),.83,t%2?0x4e4540:0x695d50)
   }
  }
 }
 freeway(k);ferry(k);pierSix(k);wallStreet(k);doubleDeck(k);wavertree(k);market(k)
 return k.finish(uniforms)
}

// Only the surfaces of the 2018 pier and the reconstructed market. Their
// footprints, walls and absolute roof levels already live in skyline.bin.
function market(k:Bank){
 k.cladding=true
 const pier:Point[]=[[-1579.8,-1671.1],[-1513.5,-1592.6],[-1532.3,-1576.8],
   [-1535.2,-1580.3],[-1544.2,-1572.7],[-1541.3,-1569.2],[-1559,-1554.2],[-1625.3,-1632.7]]
 const tin:Point[]=[[-1642.1,-1651.4],[-1661.5,-1677.9],[-1610.1,-1715.5],[-1589.3,-1690.1]]
 for(let i=0;i<pier.length;i++){
  const f=frame(k,pier[i],pier[(i+1)%pier.length])
  f.face(-.12,f.l+.12,-.46,2.19,12.34,0x27434c,4)
  f.face(-.37,f.l+.37,-.7,12.91,23.44,0x889d9f,5)
  f.face(-.49,f.l+.49,-.83,23.44,24.66,0xe8e3d6)
  f.face(-.46,f.l+.46,-.84,12.34,12.91,0x303739)
  f.face(-.15,f.l+.15,-.57,7.31,7.88,0x21282a)
  f.top(-.34,f.l+.34,-.94,1.34,24.66,metal)
  const bays=Math.max(1,Math.round(f.l/10.25))
  for(let j=0;j<bays;j++){
   const u=j*f.l/bays
   f.face(u-.55,u+.55,-.79,2.39,12.37,j%4?charcoal:0x983429)
   f.face(u-.24,u+.24,-.92,12.92,23.47,metal)
  }
  if(f.l>17)f.top(0,f.l,-3.8,-.4,8.1,0x333734)
 }
 const r=frame(k,pier[0],pier[1])
 k.cladding=false
 r.box(2,114.16,-26.14,69.24,2.02,4.23,0x615753)
 r.top(2,114.16,-26.14,69.24,4.34,0x988675,7)
 for(const d of [-26.14,69.24])r.face(3,114.16,d,4.18,5.29,0x645c55)
 r.cross(114.16,-26.14,69.24,4.21,5.29,0x6b625b)
 for(const d of [-21.34,64.46]){
  for(let j=0;j<6;j++){
   const u=j*16.51+12.3
   r.box(u,u+5.12,d-1.14,d+1.14,4.16,5.76,0x777153)
  }
 }
 k.cladding=true
 r.top(0,101,.16,59.19,24.61,0x917e6d)
 for(const [i,j,d,e,h] of [[4,31,24,55,29],[8,27,5,22,27.6],[44,68,2,10,28.7],[67,93,52,58,27.1]]){
  r.box(i,j,d,e,24.46,h,0x646365)
  r.top(i-.2,j+.2,d-.21,e+.21,h+.12,0xb8b8b3)
 }
 r.top(13,24,26,34,29.21,glass)
 for(const j of [34,41,48])r.box(9,23,j,j+4.12,29.12,30.72,metal)
 // Low rooftop light band, with the open-air event deck left empty.
 for(const d of [0,59.46])r.face(29,102,d,24.6,25.74,white)
 for(let i=0;i<tin.length;i++){
  const f=frame(k,tin[i],tin[(i+1)%tin.length])
  f.face(-.41,f.l+.41,-.51,2.11,20.8,0xc9c6b8)
  for(const lo of [2.41,8.94,14.82])f.face(1.31,f.l-1.31,-.76,lo,lo+3.61,0x304b4d,4)
  const n=Math.round(f.l/5.21)
  for(let j=0;j<=n;j++){
   const u=j*f.l/n
   f.face(u-.36,u+.36,-1,2.51,20.75,0xb9b8ad)
  }
  for(const h of [7.31,13.98,20.13])f.face(-.61,f.l+.61,-1.12,h,h+.64,white)
  if(f.l>40)f.top(-.2,f.l+.2,-3.41,-.12,7.24,copper)
 }
 const a=frame(k,tin[1],tin[2])
 for(let j=0;j<3;j++){
  a.box(5.6+17*j,18.6+17*j,10,22,20.4,22.21,0x928d82)
  a.top(6+17*j,18+17*j,14,19,22.34,metal)
 }
 k.cladding=false
}

// Pier 15 has two elevated lawns connected by a narrower high walkway.
// The lower pavilions sit underneath a red soffit, open on three sides.
function doubleDeck(k:Bank){
 const f=frame(k,[-1770,-1580],[-1669.5,-1461])
 const edge=0xaba397,vermillion=0xa13c27
 // The gridded DEM reaches 3.00 m in the middle. Keep the deck just clear.
 f.box(-.21,155.52,-12.24,13.2,2.1,3.17,0x867966)
 f.top(-.2,155.51,-12.23,13.19,3.22,0xaa9780,7)
 for(const [i,j,h] of [[14,65,9.1],[91,131,8.72]]){
  f.box(i,j,-11.44,11.44,h-.77,h,edge)
  f.box(i+.25,j-.25,-11.28,11.28,h-1.38,h-.79,vermillion)
  f.top(i+.6,j-.6,-11.21,11.21,h+.063,0x938576,7)
  f.top(i+4,j-4,-7.63,7.63,h+.13,0x8a915d,6)
  f.box(i+8,j-7,-5.32,6.37,2.72,h-1.32,glass,4)
  for(const s of [-1,1]){
   f.face(i,j,s*11.37,h,h+.88,0xa8b5ac,5)
   for(const u of [i+2.9,j-2.9])k.spar(f.at(u,-s*8.87,2.67),f.at(u+1.62,-s*10.7,h-1.27),.44,iron)
  }
 }
 for(const [i,j,h,y,d] of [[2,14,3.24,9.1,2.75],[65,91,9.1,8.72,4.88],[131,144,8.72,3.24,3.1]]){
  for(const s of [-1,1]){
   k.quad(f.at(i,d*s,h-.59),f.at(j,d*s,y-.59),f.at(j,d*s,y+.77),f.at(i,d*s,h+.77),edge)
  }
  k.quad(f.at(i,-d,h),f.at(j,-d,y),f.at(j,d,y),f.at(i,d,h),decking)
  k.quad(f.at(i,-d,h-.52),f.at(j,-d,y-.52),f.at(j,d,y-.52),f.at(i,d,h-.52),vermillion)
 }
 for(const d of [-12.2,13.14]){
  f.face(1,155.4,d,3.17,3.96,0x786b5c)
  for(let i=0;i<7;i++)k.spar(f.at(5+24*i,d,-2.1),f.at(5+24*i,d,3.78),.73,charcoal)
 }
}

// The museum's permanently moored 1885 iron ship Wavertree. Keep its rig
// within the pier silhouette, with no sails, animation or moving vessels.
function wavertree(k:Bank){
 const f=frame(k,[-1662.3,-1551.5],[-1718.1,-1617])
 // Adjacent Pier 16 in the same measured frame.
 f.box(-57.54,97,5.31,27.4,2.06,2.48,0x534941)
 f.top(-57.54,97,5.31,27.4,2.56,0x997f68,7)
 for(const d of [5.21,27.4]){
  for(let i=0;i<12;i++){
   const x=-53+12.14*i
   k.spar(f.at(x,d,-2.16),f.at(x,d,3.86),.68,charcoal)
  }
 }
 for(const [u,v] of [[-57.62,-1.02],[-.32,47.2]]){
  const d=u<-5?27.31:32.78
  if(d>30)f.top(u,v,27.26,d,2.57,0x907762,7)
  f.face(u,v,d,2.47,3.51,0x695949)
 }
 f.cross(-57.67,5.21,27.37,2.49,3.61,0x62524a)
 f.box(-8.16,6.15,17.5,24.58,2.31,6.42,0x535853)
 f.top(-8.61,6.51,17.1,24.96,6.57,0x8e7a65)
 k.quad(f.at(22,3.48,5.02),f.at(24,3.48,5.02),f.at(24,13.21,2.57),f.at(22,13.21,2.57),metal)
 const at=(u:number,d:number,h:number)=>f.at(u,d-2.92,h)
 const p=[[0,0],[1.5,3.47],[5.3,5.8],[12.9,7.1],[25,7.37],[57,7.36],[67,6.78],[73,5.42],[79,2.93],[82.5,0]]
 const outline=p.concat(p.slice(1,-1).reverse().map(([i,d])=>[i,-d]))
 const mast=0xc0a27c,wood=0xaf936d,blue=0x1b242d
 const rail=(i:number,d:number)=>3.71+.003*(i-40)**2*.22+.32*(7-Math.abs(d))*.1
 for(let j=0;j<outline.length;j++){
  const [i,d]=outline[j],[u,e]=outline[(j+1)%outline.length]
  const y=rail(i,d),h=rail(u,e)
  k.quad(at(i*.95+2.1,d*.91,-2.6),at(u*.95+2.1,e*.91,-2.6),at(u,e,h-1.22),at(i,d,y-1.22),blue)
  k.quad(at(i,d,y-1.22),at(u,e,h-1.22),at(u,e,h+.12),at(i,d,y+.12),white)
  k.quad(at(i,d,y+.12),at(u,e,h+.12),at(u,e,h+.92),at(i,d,y+.92),blue)
  k.tri(at(39,0,3.78),at(i,d,y+.16),at(u,e,h+.16),wood)
 }
 f.box(6,17,-7.41,1.42,3.87,6.51,0xb29b70)
 f.box(33,40,-6.96,.98,3.68,6.17,white)
 f.box(59.2,64,-6.1,.08,3.84,5.84,0xccbd99)
 const spar=(i:number,d:number,y:number,j:number,e:number,h:number,w:number,c:number)=>k.spar(at(i,d,y),at(j,e,h),w,c)
 spar(76,0,5.31,98.6,0,10.67,.56,mast)
 const rigs=[[17.2,41.2,9.41],[41.7,48.5,13.13],[66.3,46,12.84]]
 for(const [i,h,radius] of rigs){
  spar(i,0,3.76,i,0,h*.62,.92,mast)
  spar(i,0,h*.62,i,0,h*.81,.61,mast)
  spar(i,0,h*.81,i,0,h,.39,mast)
  for(const [a,r] of [[.36,1],[.524,1],[.621,.9],[.77,.68],[.88,.51]]){
   const w=radius*r
   spar(i,-w,a*h,i,w,a*h,.44*r+.09,charcoal)
  }
  for(const s of [-1,1]){
   spar(i,s*6.74,4.21,i,0,h*.61,.16,iron)
   spar(i-4.19,s*6.34,4.17,i,0,h*.79,.13,iron)
  }
 }
 for(const [i,j] of [[0,1],[1,2]]){
  spar(rigs[i][0],0,rigs[i][1]*.97,rigs[j][0],0,rigs[j][1]*.97,.16,iron)
  spar(rigs[i][0],0,rigs[i][1]*.83,rigs[j][0],0,rigs[j][1]*.5,.14,iron)
 }
 spar(3,0,5.39,17.2,0,39.82,.17,iron)
 for(const y of [22,36,44.7])spar(66.3,0,y,98.6,0,10.67,.16,iron)
}

// Wall Street boarding apron. The shore-side structure is BIN 1087760.
function wallStreet(k:Bank){
 const f=frame(k,[-2002,-1403],[-1909,-1295])
 f.box(7,143.8,-10.24,11.24,2.18,2.74,0x736e68)
 f.top(7,143.8,-10.24,11.24,2.86,0x8a8882,8)
 f.top(147,166.7,-9.79,10.5,2.42,metal,8)
 k.cladding=true
 f.face(7,81,-11.48,2.3,9.74,0x3b545c,4)
 f.top(7.9,80,-11.4,-5.74,10.36,white)
 k.cladding=false
 // Fixed shelter follows the northeast edge. Paired side floats lie perpendicular.
 for(const d of [-22.91,19.94])for(const u of [25,85]){
  for(const x of [u+1.91,u+26]){
   k.spar(f.at(x,d,-2.2),f.at(x,d,5.57),1.05,charcoal)
   k.spar(f.at(x,d,5.54),f.at(x,d,6.03),1.07,cap)
  }
 }
 for(const u of [88,109,129])k.spar(f.at(u,-7,2.6),f.at(u,-7,7.72),.53,iron)
 for(const d of [-10.52,-3.48]){
  k.quad(f.at(86,-7,7.82),f.at(131,-7,7.82),f.at(131,d,6.78),f.at(86,d,6.78),white)
 }
}

// The long T projecting beyond the Battery is Pier 6. Mark its apron
// from the visible 2024 orthophoto and leave the existing shell in place.
function pierSix(k:Bank){
 const f=frame(k,[-2221,-1192],[-2201,-1156])
 const apron=0x665f5b
 f.box(-18.73,141.38,-9.46,15.21,2.16,2.68,0x6d6260)
 f.top(-18.73,141.38,-9.46,15.21,2.84,apron,8)
 f.box(81.63,108.48,-102.11,-9.46,2.13,2.69,0x5f5854)
 f.top(81.63,108.48,-102.11,-9.46,2.84,apron,8)
 k.cladding=true
 f.top(5.34,40.39,-9.24,12.59,14.12,0xc2bdaf)
 k.cladding=false
 for(const d of [-21,-39,-57,-75,-93]){
  for(const i of [89,101.52])f.top(i-6.16,i+6.16,d-6.16,d+6.16,2.96,apron,9)
 }
 for(const i of [52.3,71.37,90.44,109.51,128.58])f.top(i-6.16,i+6.16,-3.16,9.16,2.98,apron,9)
}
