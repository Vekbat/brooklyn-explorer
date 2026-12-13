/** Atlantic Terminal, Atlantic Center and the arena.
 * Local metres east/south and absolute NAVD88 heights. Survey, visual
 * references and remaining uncertainties are in docs/TERMINAL.md.
 */
import * as T from 'three'
import {Kit, type Finishes, type Front, type V, type XZ, random} from './kit'
import {type HeightField, type Block, rad, touch} from './data'
import {common, un} from './light'

const arena=3398156,station=3798063,terminalMall=3348849,center=3057470,walkway=3795025
export const terminalBins=new Set([arena,station,terminalMall,center,walkway])
export const terminalCustom=new Set([arena,station,walkway])
type Shape=XZ[]
const steel=0x5a5350,glass=0x234554,dark=0x262728,rust=0x693d2e,copper=0x99583a,steelDark=0x423c39
const zinc=0x94999b,stainless=0xc2c2bf,cream=0xccc2af,grey=0x655e54
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const blend=(a:XZ,b:XZ,t:number):XZ=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
const up=(q:XZ,y:number):V=>[q[0],y,q[1]]
const dist=(a:XZ,b:XZ)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const offset=(pt:XZ,from:XZ,d:number):XZ=>{
 const l=dist(pt,from)||1
 return [pt[0]+(pt[0]-from[0])*d/l,pt[1]+(pt[1]-from[1])*d/l]
}
const smooth=(a:number,b:number,x:number)=>{
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)
}
const orient=(p:Shape)=>{
 let a=0
 for(let i=0;i<p.length;i++){const [x,z]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-z*u}
 return a>0?p:p.slice().reverse()
}
const unwrap=(b:Block)=>{
 const arr=b[7][0],p:Shape=[]
 for(let i=0;i<arr.length;i+=2)p.push([arr[i],arr[i+1]])
 return p
}
function spline(p:Shape,count:number,closed=true){
 const path=new T.CatmullRomCurve3(p.map(([x,z])=>new T.Vector3(x,0,z)),closed,'centripetal')
 return path.getSpacedPoints(count).slice(0,closed?count:count+1).map(q=>[q.x,q.z] as XZ)
}
function outward(k:Kit,p:Shape,i:number){return k.face(p[(i+1)%p.length],p[i])}
function each(p:Shape,fn:(a:XZ,b:XZ,i:number)=>void){p.forEach((v,i)=>fn(v,p[(i+1)%p.length],i))}
const axis=15.2*rad,ca=Math.cos(axis),sa=Math.sin(axis)
const roofCenter:XZ=[662.43,933.35]
function roofUV(x:number,z:number):XZ{return [(x-661)*ca+(z-933)*sa,(z-933)*ca-(x-661)*sa]}
// Robust quartic fit of the 2017 measured planted surface, see scripts/terminal.py.
function roofY(p:XZ){
 const [u,v]=roofUV(...p),a=(u-1.496)**2,b=(v+.048)**2
 return 58.313-.00440108*a-.00204394*b-.00000010484*a*a-.00000009666*b*b
}
const drum=spline([[590.96,940.1],[593.8,917.4],[603.5,888.8],[614.8,871.1],[624.7,863.7],[635.1,862.5],
 [645.2,864.6],[696.3,878.4],[715.6,883.5],[720.1,885.5],[723.4,892.75],[727.36,907.8],[729.42,924.94],
 [726.33,946.66],[721.38,963.01],[714.03,978.67],[703.8,991.36],[692.45,1000.8],[685.43,1002.52],
 [669.72,999.61],[652.4,994.71],[617.5,985.19],[604.39,980.65],[601.25,975.93],[593.3,960.6]],touch?100:144)
const portal=orient(spline([[585.69,855.25],[590.14,856.17],[590.75,861.26],[587.96,868.73],[581.24,878.84],
 [574.84,882.76],[568.88,882.49],[564.09,878.82],[565.44,873.95],[572.41,865.56],[580.57,858.24]],touch?45:72))
const cap=orient(spline([[585.47,847.39],[592.1,847.65],[610.8,852.24],[637.03,859.45],[643.6,864.5],[629.1,895.72],
 [604.9,942.5],[594.2,961.4],[589.2,952.94],[568.66,915.03],[553.64,890.66],[550.38,883.01],[551.33,877.15],
 [557.61,869.53],[569.92,857.33],[579.19,849.53]],touch?80:128))
const transit=spline([[519.6,820.23],[523.03,819.48],[549.79,826.54],[554.38,831.94],[552.68,837.15],[551.46,838.72],[546.55,845.0],[545.32,846.57],
 [539.46,848.62],[535.08,845.14],[524.13,827.68]],touch?25:36)
// The east return meets the three planes of the glass lobby at their surveyed seam.
const flatSupport:Shape=[[583.36,847.72],[594.32,848.21],[608.61,851.69],[607.42,856.15],[605.17,855.55],
 blend([605.17,855.55],[598.63,869.62],.268),[596.17,856.51],[591.24,854.62],[584.94,852]]
const stationRing=spline([[448.15,694.89],[446.56,692.2],[445,687.16],[444.81,680.09],[446.89,673.67],[449.84,669.41],[453.7,665.61],[457.53,663.68],[464.01,662.58],[468,662.07]],touch?19:29,false)
const stationShape=orient([...stationRing,[467.96,666.85],[452.22,693.37]])

export function adjustTerminal(rows:Block[]){
 const shell=rows.filter(r=>r[0]===arena).sort((a,b)=>a[2]-b[2])
 if(shell.length!==3)return
 const extra=(template:Block,poly:Shape,lo:number,hi:number,foot=false)=>{
  rows.push([arena,14,lo,hi,1,template[5],0,[orient(poly).flat()],'',foot?1:0])
 }
 // Preserve city record numbering. The pedestrian clearance beneath the
 // projecting canopy and the glazed footbridge must remain open at grade.
 shell[0][3]=27.8
 // Unify the two public parcel edges at 461 Dean. The rounded source
 // coordinates overlap by up to two centimetres along this party wall.
 const base=unwrap(shell[0])
 if(base[12]?.[0]===660.22&&base[13]?.[0]===662.37){
  base[11]=[703.48,1018.24];base[12]=[660.25,1006.71];base[13]=[662.4,998.64]
  shell[0][7]=[base.flat()]
 }
 shell[1][2]=27.8;shell[1][3]=48;shell[1][7]=[orient(drum).flat()]
 shell[2][2]=48;shell[2][3]=58.5
 shell[2][7]=[orient(drum.map(p=>blend(roofCenter,p,.855))).flat()]
 extra(shell[0],transit,13.72,19.4,true)
 extra(shell[0],flatSupport,13.7,24.79,true)
 extra(shell[0],cap,24.5,29.55)
 rows.at(-1)![7].push(portal.slice().reverse().flat())
 for(const r of rows){
  if(r[0]===walkway){r[2]=20.24;r[3]=26.67}
  if(r[0]===station){r[7]=[stationShape.flat()];r[3]=33.32;r[4]=2}
  if(r[0]===terminalMall){
   r[1]=r[2]>=84?14:r[2]>=39?11:14
   r[6]=0
  }
  if(r[0]===center){r[1]=14;r[6]=0;r[4]=3}
 }
}

const vs=/* glsl */`
 attribute vec3 pigment;
 attribute float kind;
 varying vec3 wp;
 varying vec2 st;
 varying float materialID;
 varying vec3 coat;
 void main(){
  wp=position;st=uv;materialID=kind;coat=pigment;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`
const fs=common+/* glsl */`
 varying vec3 wp, coat;
 varying vec2 st;
 varying float materialID;
 uniform samplerCube envTex;
 uniform sampler2D signs;
 uniform sampler2D brick;
 uniform float reflectOn;
 uniform vec3 probeCenter;
 float seam(vec2 uv,vec2 w){
  vec2 d=abs(fract(uv+.5)-.5),aa=clamp(.66*fwidth(uv),vec2(.001),vec2(.17));
  vec2 stripe=1.-smoothstep(w-aa,w+aa,d);
  return max(stripe.x,stripe.y);
 }
 float letters(vec2 p,float row){
  vec2 u=clamp(p,vec2(.002),vec2(.998));vec2 d=min(p,1.-p);
  u.y=.5*(u.y+1.-row);
  return texture2D(signs,u).a*step(.001,min(d.x,d.y));
 }
 void main(){
  vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
  vec3 dir=normalize(cameraPosition-wp),r=reflect(-dir,n);
  float k=floor(materialID+.5),dist=length(cameraPosition-wp);
  vec3 base=coat;
  float light=visibility(wp,n),near=1.-smoothstep(35.,325.,dist),ao=.92;
  vec3 glow=vec3(0.);
  if(k==2.||k==14.){
   float term=step(12.,k);
   float mask=letters(st,term);
   vec2 shadow=vec2(.0029,.032);
   float side=max(letters(st+shadow,term),letters(st+shadow*1.9,term));
   if(max(mask,side)<.42)discard;
   base=mix(vec3(.051,.111,.142),mix(vec3(.071,.428,.723),vec3(.922,.889,.806),term),mask);
   glow=mix(vec3(.039,.34,.491),vec3(.228,.215,.187),term)*mask*(.62+st.y*.41);
  }else if(k==1.||k==7.||k==11.){
   // Weathering steel. Vary the oxidation over the full sheet and within panels.
   vec2 grid=st/vec2(1.54,.622);
   if(k==7.)grid=st/vec2(1.342,1.48);
   if(k==11.)grid=st/vec2(1.17,.873);
   vec2 cell=floor(grid);
   float variation=hash(cell);
   float wash=.48*valueNoise(st*vec2(1.33,.402))+.34*valueNoise(st*vec2(8.73,1.2))+.18*valueNoise(st*vec2(35.,7.3));
   base*=.668+.231*variation+.34*wash;
   if(k==1.){
    vec2 uv=abs(fract(grid)-.5);
    float aa=clamp(fwidth(grid.y),.012,.14);
    float gap=1.-smoothstep(.154-aa,.154+aa,uv.y);
    gap*=1.-smoothstep(.445,.468,uv.x);
    base=mix(base,vec3(.054,.051,.049),gap*.904);
    base+=vec3(.084,.060,.049)*(1.-smoothstep(.01,.084,abs(uv.y-.178)));
   }
   base*=1.-(.27+.31*near)*seam(grid,vec2(.008,.012));
   if(k==7.)ao*=.631+.29*smoothstep(0.,6.,st.y);
  }else if(k==3.||k==8.){
   // Herbaceous winter sedum with irregular copper, olive and ochre patches.
   vec2 p=wp.xz;
   float a=valueNoise(p*.41)*.43+valueNoise(p*2.713)*.39+valueNoise(p*6.11)*.18;
   float b=valueNoise(p*.154+3.);
   base=mix(vec3(.281,.178,.126),vec3(.319,.352,.193),smoothstep(.29,.83,a*.78+b*.22));
   base*=.767+.385*valueNoise(p*19.87)+.211*b;
   if(k==3.){
    base*=.812+.173*smoothstep(.01,.21,abs(fract(st.y/3.727)-.5));
    float mark=letters(vec2((st.y+32.)/66.,(st.x+3.13)/7.3),0.);
    base=mix(base,vec3(.915,.897,.83),mark*.94);
   }else base=mix(base,base*vec3(1.08,1.34,1.28),.735);
  }else if(k==4.||k==13.||k==15.){
   float f=pow(1.-clamp(dot(n,dir),.0,1.),3.);
   vec3 env=skyColor(r);
   if(reflectOn>.5&&probe<.5){
    vec3 rel=wp-probeCenter;
    vec3 local=textureCube(envTex,normalize(r+rel/max(38.,1.7*length(rel)))).rgb;
    env=mix(env,local,1.-smoothstep(145.,380.,length(rel)));
   }
   vec2 back=st-dir.xy*.79;
   float lightRow=step(.75,fract(back.x*.24))*step(.935,fract(back.y*.458));
   base=coat*(.73+.28*valueNoise(floor(back*vec2(.6,.3))));
   base+=lightRow*vec3(.4,.327,.23);
   base=mix(base,env*vec3(.752,.861,.902),.56+.335*f);
   if(k==13.){
    vec2 grid=(st-vec2(0.,39.))/vec2(1.78,3.75);
    float stripe=1.-smoothstep(.068,.11,abs(fract(grid.y+.5)-.5));
    base=mix(base,vec3(.192,.264,.26),stripe*.7);
    base=mix(base,vec3(.32,.378,.374),.73*seam(grid,vec2(.028,.016)));
   }else if(k==15.){
    float a=hash(floor(st*vec2(.81,.111)));
    base=mix(base,vec3(.36,.464,.451)+vec3(.035,.040,.032)*a,.24);
    glow+=vec3(.036,.035,.017)*a;
   }
   glow+=.08*base+.79*pow(max(0.,dot(r,sun)),506.)*vec3(1.,.86,.63)*light;
  }else if(k==5.){
   // A static, original blue-and-white light pattern on the oculus ribbon.
   float wave=sin(st.x*.412+st.y*2.8+.7*cos(st.x*.822+.527*st.y));
   float ar=1.-smoothstep(.045,.092,abs(wave-st.y*.362));
   glow=mix(vec3(.027,.094,.168),vec3(.054,.248,.416),smoothstep(-.54,1.,wave));
   glow+=vec3(.341,.367,.368)*ar;
   glow*=.886+.11*step(.29,fract(st.y*16.));
   glow*=1.-.229*seam(st*vec2(.93,1.68),vec2(.007,.007));
   base=vec3(.044,.047,.054);
  }else if(k==6.){
   vec3 b=texture2D(brick,st*vec2(.32,.34)).rgb;
   base*=mix(vec3(.77),.31+1.16*b,.865);
  }else if(k==9.){
   base*=.94+.087*valueNoise(st*9.31);
   base*=1.-seam(st/vec2(1.91,.97),vec2(.0032,.0064))*.362;
  }else if(k==10.){
   vec2 uv=st/vec2(.87,1.836);
   base*=.953+.079*valueNoise(st*vec2(2.8,.46));
   base*=.771+.229*smoothstep(.003,.125,abs(fract(st.y*3.32)-.5));
   base*=1.-.38*seam(uv,vec2(.009,.012));
  }else if(k==12.){
   vec2 m=st/6.89;
   vec2 gap=abs(fract(m+.5)-.5);
   base=mix(vec3(.63,.575,.49),vec3(.445,.321,.264),1.-smoothstep(.035,.042,min(gap.x,gap.y)));
   base*=1.-.207*seam(st/1.724,vec2(.004));
   base*=.928+.109*valueNoise(st*24.);
  }else if(k==16.){
   // The narrow dark running bond beneath the second-floor mall windows.
   vec2 tile=st/vec2(.37,.153);
   tile.x+=.5*mod(floor(tile.y),2.);
   float accent=step(.72,hash(floor(tile)));
   base=mix(coat,vec3(.328,.259,.221),accent*.81);
   base=mix(base,vec3(.68,.587,.505),.369*seam(tile,vec2(.012,.032)));
  }
  gl_FragColor=vec4(finish(illuminate(base,wp,n,ao,light)+glow,wp),1.);
 }`
function material(finishes:Finishes){
 const c=document.createElement('canvas');c.width=1536;c.height=384
 const ctx=c.getContext('2d')!
 ctx.fillStyle='white';ctx.font='bold 136px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText('BARCLAYS CENTER',768,103,1500)
 // Individual letters on the curved glass-and-steel station canopy.
 ctx.font='bold 154px Arial'
 Array.from('ATLANTIC TERMINAL').forEach((ch,i)=>ctx.fillText(ch,48+i*90,295,48))
 const texture=new T.CanvasTexture(c);texture.anisotropy=4
 return new T.ShaderMaterial({uniforms:{...finishes.lights,signs:un(texture)},vertexShader:vs,fragmentShader:fs,side:T.DoubleSide})
}
class Panels{
 coords:number[]=[];uv:number[]=[];pigment:number[]=[];kind:number[]=[];index:number[]=[]
 signs?:Panels
 lettering(){return this.signs??=new Panels()}
 point(p:V,u:XZ,c:number,k:number){
  this.coords.push(...p);this.uv.push(...u);this.pigment.push((c>>16)/255,(c>>8&255)/255,(c&255)/255);this.kind.push(k)
 }
 quad(p:V,q:V,r:V,s:V,c:number,k:number,a:XZ,b:XZ,d:XZ,e:XZ){
  const i=this.kind.length;this.index.push(i,i+1,i+2,i,i+2,i+3)
  this.point(p,a,c,k);this.point(q,b,c,k);this.point(r,d,c,k);this.point(s,e,c,k)
 }
 sheet(p:V,q:V,r:V,s:V,c:number,k:number,x:number,w:number,y:number,h:number){
  this.quad(p,q,r,s,c,k,[x,y],[x+w,y],[x+w,y+h],[x,y+h])
 }
 wall(f:Front,u:number,v:number,b:number,t:number,d:number,c:number,k:number){
  this.sheet(f.at(u,b,d),f.at(v,b,d),f.at(v,t,d),f.at(u,t,d),c,k,u,v-u,b,t-b)
 }
 cover(path:Shape,y:number,c:number,k=0){
  const p=path.map(([x,z])=>new T.Vector2(x,z)),i=this.kind.length
  for(const [a,b,d] of T.ShapeUtils.triangulateShape(p,[]))this.index.push(i+a,i+d,i+b)
  path.forEach(pt=>this.point(up(pt,y),pt,c,k))
 }
 flush(target:T.Group,m:T.ShaderMaterial,name:string,casts=true){
  const g=new T.BufferGeometry()
  for(const [key,data,n] of [['position',this.coords,3],['uv',this.uv,2],['kind',this.kind,1],['pigment',this.pigment,3]] as const)g.setAttribute(key,new T.Float32BufferAttribute(data,n))
  g.setIndex(this.index);g.computeBoundingSphere()
  const mesh=new T.Mesh(g,m);mesh.name=name
  if(casts)mesh.layers.enable(1)
  target.add(mesh)
  this.signs?.flush(target,m,name+' lettering',false)
 }
}

function plantedBowl(k:Kit,w:Panels){
 const radius=touch?9:14
 const edge=drum.map(p=>offset(p,roofCenter,-1.95))
 const point=(i:number,j:number)=>blend(roofCenter,edge[i%edge.length],j/radius)
 // A shallow domed sedum field and narrow perimeter catwalk.
 for(let i=0;i<drum.length;i++){
  for(let j=0;j<radius;j++){
   const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1)
   w.quad(up(a,roofY(a)),up(b,roofY(b)),up(c,roofY(c)),up(d,roofY(d)),0x586144,3,roofUV(...a),roofUV(...b),roofUV(...c),roofUV(...d))
  }
 }
 // Sectional steel ribbons wrap the concourse, with two exposed glass
 // reveals and a projecting rim following the curve of the outer truss.
 function section(i:number,t:number,d:number):V{
  const a=drum[i%drum.length],q=edge[i%edge.length]
  return up(offset(a,roofCenter,d),mix(26.12,roofY(q),t))
 }
 const tiers:[number,number,number,number][]=[
  [0,-2.4,steel,0],[0,-.13,rust,7],[.12,.061,copper,1],[.13,-1.25,steelDark,0],
  [.263,-1.23,0x223136,4],[.297,.265,steelDark,7],[.514,.717,0x995a42,1],
  [.526,-.842,rust,0],[.618,-.76,glass,4],[.652,.616,rust,7],[.931,.306,0x89503b,1],
  [.98,-.16,0xa76a4d,1],[1.012,-.575,0x4e3931,11],[1.,-1.95,0x766756,10]]
 let u=0
 each(drum,(a,b,i)=>{
  const l=dist(a,b)
  for(let j=1;j<tiers.length;j++){
   const [t,d,c,m]=tiers[j],[t0,d0]=tiers[j-1]
   const v=section(i,t0,d0),p=section(i,t,d)
   w.sheet(v,section(i+1,t0,d0),section(i+1,t,d),p,c,m,u,l,v[1],p[1]-v[1])
  }
  if(i%2===0)k.beam(section(i,.139,-1.04),section(i,.277,-1.04),.13,steelDark,'metal','box')
  u+=l
 })
 // Low service caps alternate with breaks in the planted cover.
 for(const i of [11,16,33,38,55,61,72,94,108,114,131,136]){
  const p=edge[Math.floor(i*edge.length/144)],q=offset(p,roofCenter,-2.32)
  const [x,z]=q
  const y=roofY(p)
  k.box(x,y-.28,z,4.76,1.395,2.3,0x7e7971,-axis,'metal')
  k.box(x,y+.482,z,4.94,.18,2.43,0xb1ae9e,-axis,'metal')
 }
 const mast=roofCenter
 k.box(...up(mast,59.43),2.74,2.46,.92,0x606561,-axis,'metal')
 k.box(...up(mast,60.72),2.9,.12,1.02,zinc,-axis,'metal')
}

function atRay(loop:Shape,c:XZ,target:XZ){
 const u=target[0]-c[0],v=target[1]-c[1]
 let bound=Infinity
 each(loop,([x,z],[a,b])=>{
  const i=a-x,j=b-z,det=u*j-v*i
  if(Math.abs(det)<1e-9)return
  const d=((x-c[0])*j-(z-c[1])*i)/det
  const t=((x-c[0])*v-(z-c[1])*u)/det
  if(t>=-1e-6&&t<=1.000001&&d>0)bound=Math.min(d,bound)
 })
 if(!Number.isFinite(bound))throw Error('Invalid opening in arena')
 return blend(c,target,bound)
}

function oculus(k:Kit,w:Panels){
 const ctr:XZ=[577.1,869.4]
 // Register each interior and exterior sample to the same radial section
 // so the soffit panels never twist over one another at the narrow return.
 const rays=[...cap,...portal].sort((a,b)=>Math.atan2(a[1]-ctr[1],a[0]-ctr[0])-Math.atan2(b[1]-ctr[1],b[0]-ctr[0]))
 const outer=rays.map(q=>atRay(cap,ctr,q)),inner=rays.map(q=>atRay(portal,ctr,q))
 const dip=([x,z]:XZ)=>smooth(575,592,x)*smooth(871.5,852.7,z)
 const top=([x,z]:XZ)=>29.44-1.74*smooth(587,606,x)-.49*smooth(897,923,z)
 const east=([x,z]:XZ)=>smooth(575,599,x)*smooth(872,849,z)
 const base=(q:XZ)=>Math.max(13.29,top(q)-4.09-12.38*dip(q))
 const lower=(q:XZ)=>24.95-6.53*smooth(575.4,589.6,q[0])*smooth(875,852,q[1])
 const dists=[0],inside=[0]
 each(outer,(p,q,i)=>dists.push(dists[i]+dist(p,q)))
 each(inner,(p,q,i)=>inside.push(inside[i]+dist(p,q)))
 const ix=outer.map(p=>dist(p,[565.35,861.24])).reduce((idx,d,i,a)=>d<a[idx]?i:idx,0)
 const len=dists.at(-1)!,seg=touch?4:6
 function cross(i:number,t:number):[V,V]{
  const p=outer[i%outer.length],q=inner[i%outer.length]
  const a=blend(p,q,t)
  const y=base(p)+(lower(q)-base(p))*smooth(0,1,t)
  const b=y+Math.sin(t*Math.PI)*(.81+.56*east(p))
  return [up(a,mix(top(p),top(q),t)),up(a,b)]
 }
 each(outer,(p,q,i)=>{
  const n=(i+1)%inner.length,v=inner[i],a=inner[n]
  const s=((dists[i]-dists[ix]+len*1.5)%len)-len*.5+16
  const near=s>=-4&&s<=36,l=dist(p,q)
  const [upperA,baseA]=cross(i,0),[upperB,baseB]=cross(n,0)
  w.sheet(baseA,baseB,upperB,upperA,0x9b5e44,1,dists[i],l,0,4.13)
  if(near){
   // Letters sit on the steel fins. The sign does not stretch down the
   // flared support, and its panel casts no rectangular shadow.
   const front=(pt:XZ,h:number)=>up(offset(pt,ctr,.184),top(pt)-4.09+h)
   w.lettering().sheet(front(p,0),front(q,0),front(q,4.1),front(p,4.1),0x48ade7,2,1.-s/32,-l/32,0,1)
  }
  // The large vertical panels at the end are deepened toward Atlantic Ave.
  if(dip(p)>.414&&dip(q)>.414){
   w.sheet(up(p,13.24),up(q,13.24),baseB,baseA,rust,11,dists[i],l,13.24,baseA[1]-13.24)
  }
  for(let j=0;j<seg;j++){
   const [t1,b1]=cross(i,j/seg),[t2,b2]=cross(n,j/seg),[t3,b3]=cross(n,(j+1)/seg),[t4,b4]=cross(i,(j+1)/seg)
   const u=dists[i],dx=dists[i+1]-u,dy=(dist(v,p)+dist(a,q))*.5/seg
   w.sheet(t1,t2,t3,t4,0x84533d,11,u,dx,j*dy,dy)
   w.sheet(b1,b2,b3,b4,0x684131,7,u,dx,j*1.4,1.4)
  }
  // The interior ribbon has a slim metal reveal at its top and bottom.
  const low=lower(v),lo=lower(a),hi=top(v),high=top(a),end=hi-.7,far=high-.7
  const cuts:[[number,number,number,number],[number,number,number,number],[number,number,number,number]]=[
   [low+.196,lo+.196,steelDark,0],[end,far,dark,5],[hi,high,0x7e4b31,11]]
  let x=low,y=lo
  for(const [u,z,color,mat] of cuts){
   w.sheet(up(v,x),up(a,y),up(a,z),up(v,u),color,mat,inside[i],inside[i+1]-inside[i],0,u-x)
   x=u;y=z
  }
  if(!touch&&near&&l>.68)k.beam(up(p,top(p)-4.08),up(p,top(p)),.058,0x533020,'metal','box')
 })
 // Closure above the glass on the Atlantic Avenue side.
 each(flatSupport,(p,q,i)=>{
  if(i>=2&&i<=4)return
  w.sheet(up(p,13.02),up(q,13.02),up(q,25.52),up(p,25.52),i<2?0x66402e:rust,11,0,dist(p,q),0,12.5)
 })
}
function threshold(w:Panels,f:Front,x:number,y:number,width:number,h:number,d:number,col=steel){
 w.wall(f,x-width*.5,x+width*.5,y,y+h,d,0x15292e,4)
 for(const j of [-1,0,1]){
  const u=x+j*width*.5
  w.wall(f,u-.047,u+.047,y,y+h,d+.094,col,0)
 }
 f.box(x,y+h,d+.053,width+.13,.196,.146,col,'metal')
 w.wall(f,x-width*.5,x+width*.5,y,y+.38,d+.121,col,0)
 if(!touch)for(const s of [-1,1])f.box(x+s*.154,y+1.29,d+.122,.054,.82,.099,stainless,'metal')
}
function mainHall(k:Kit,w:Panels,row:Block){
 const ring=unwrap(row)
 w.cover(ring,26.925,0x625549)
 each(ring,(a,b,i)=>{
  const f=outward(k,ring,i)
  const lobby=i>=15&&i<=19,flat=i===14,atlantic=i===0
  const floor=f.h(f.l*.5)
  const n=Math.max(1,Math.round(f.l/(lobby?1.73:2.325)))
  if(!lobby&&!flat&&!atlantic){
   w.wall(f,0,f.l,8,26.92,.012,0x69412e,11);return
  }
  const g=flat?19.22:atlantic?19.58:26.9
  w.wall(f,0,f.l,8,g,.019,0x1c393e,4)
  for(let j=0;j<n;j++){
   const x=j*f.l/n,span=f.l/n
   f.box(x,floor+(g-floor)*.5,.095,.138,g-floor+.21,.203,dark,'metal')
   if(lobby&&j>0&&j<n-1){
    threshold(w,f,x+span*.5,f.h(x,.18)-.061,span*.95,2.86,.125,0x3c4040)
   }
   if(lobby&&!touch){
    f.box(x+.12,20.44,.11,.06,4.31,.199,steel,'metal')
    f.box(x+.94,22.19,.099,.389,.054,.203,0xc9be9b,'lit')
   }
   if((flat||atlantic)&&j%2===0)f.box(x,17.69,.31,.311,6.82,.442,steelDark,'metal')
  }
  f.trim(17.109,.077,.24,.154,dark,'metal')
  f.trim(19.04,.079,.18,.222,dark,'metal')
  if(lobby){
   f.trim(21.26,.09,.141,.213,steelDark,'metal')
   f.trim(23.5,.09,.136,.234,steelDark,'metal')
   f.trim(14.066,.096,.242,.223,steelDark)
  }else{
   w.wall(f,0,f.l,g,26.929,.008,rust,1)
   f.trim(19.144,.36,.28,.81,steelDark,'metal')
   f.trim(26.91,.191,.186,.488,rust,'metal')
   // Slightly stepped strips break into shallow reveals toward the canopy.
   for(let j=0;j<6;j++){
    const y=20.4+j*1.14
    f.trim(y,.144,.193,.296,j%2===0?0x704534:0x794735,'metal')
   }
   const slots=flat?[.55,.708]:[.491,.628,.793]
   for(const s of slots){
    const x=f.l*s,y=f.h(x),width=flat?7.18:9.33
    w.wall(f,x-width*.5,x+width*.5,y+3.41,y+5.09,.69,0x1d2633,5)
    f.box(x,y+3.33,.793,width,.192,1.47,dark,'metal')
    f.box(x,y+3.199,1.283,width-.4,.085,.237,0xe7d8b0,'lit')
    for(let m=-1;m<=1;m++)threshold(w,f,x+m*2.005,y-.14,1.95,3.37,.56,steelDark)
   }
  }
 })
}

function subwayY(p:XZ){
 const t=(p[0]-519.1)*.632+(p[1]-819.17)*.759
 return 14.51+4.82*smooth(14.31,27.46,t)
}
function subwayHub(k:Kit,w:Panels){
 const c:XZ=[538,832.5]
 const stages=touch?6:11
 each(transit,(p,q,i)=>{
  for(let j=0;j<stages;j++){
   const a=blend(c,p,j/stages),b=blend(c,q,j/stages),d=blend(c,q,(j+1)/stages),e=blend(c,p,(j+1)/stages)
   w.quad(up(a,subwayY(a)),up(b,subwayY(b)),up(d,subwayY(d)),up(e,subwayY(e)),0x594433,8,a,b,d,e)
  }
  const side=subwayY(p)>18.72&&subwayY(q)>18.72,h=subwayY(p),t=subwayY(q)
  const l=dist(p,q)
  w.sheet(up(p,13.212),up(q,13.212),up(q,t),up(p,h),side?0x213940:rust,side?4:11,i*l,l,0,h-13.212)
  w.sheet(up(p,h-.51),up(q,t-.51),up(q,t+.125),up(p,h+.125),0x714334,11,i*l,l,0,.635)
  if(side){
   k.beam(up(p,13.322),up(p,h),.148,0x433931,'metal','box')
   k.beam(up(p,14.174),up(q,14.174),.383,0x554639,'metal','box')
  }
 })
 const f=k.face([545.32,846.57],[552.68,837.15])
 // East entrance is slightly recessed under the rising planted headhouse.
 const y=f.h(f.l*.5)
 f.box(f.l*.5,18.175,.09,10.55,.895,.28,steelDark,'metal')
 k.text(f,f.l*.5,18.161,.243,10.34,.68,'Atlantic Av – Barclays Center','#dfdfd9','#151614','bold 106px Arial')
 for(let i=-1;i<=1;i++)threshold(w,f,f.l*.5+i*2.54,y-.08,2.44,3.11,.132,steel)
 for(let i=-1;i<=1;i++)f.box(f.l*.5+i*3.9,17.536,.248,.99,.053,.181,0xe2d7c0,'lit')
 // Low railing protecting the sloping planted surface at its west tip.
 each(transit,(a,b,i)=>{
  if(Math.max(subwayY(a),subwayY(b))>16.52)return
  const u=up(a,subwayY(a)+.684),v=up(b,subwayY(b)+.684)
  k.beam(u,v,.054,grey,'metal','box')
  k.beam(up(a,subwayY(a)),u,.051,grey,'metal','box')
  if(!touch){
   const middle=blend(a,b,.5)
   k.beam(up(middle,subwayY(middle)),up(middle,mix(u[1],v[1],.5)),.034,grey,'metal','box')
  }
 })
 // Paired low bollards follow the open forecourt curb, leaving the walkway clear.
 for(const [a,b,n] of [[[521.22,833.92],[554.76,894.14],24],[[545.82,822.14],[608.91,839.54],22]] as [XZ,XZ,number][]){
  for(let i=0;i<n;i++){
   if(i===4||i===11||i===12||i===17)continue
   const [x,z]=blend(a,b,i/n),h=k.terrain.at(x,z)
   k.pole(x,h-.074,z,.26,1.05,0x9c9991,'metal')
   if(!touch)k.pole(x,h+.936,z,.268,.053,0x4a4a43,'metal')
  }
 }
}

function stationPavilion(k:Kit,w:Panels){
 // The corner pavilion is a separate city footprint. Fit a sloping glazed
 // roof between the curved front edge and the diagonal backwall, rather than
 // extruding the round canopy from grade.
 const p=stationRing
 const start:XZ=[452.22,693.37],end:XZ=[467.96,666.85],n=p.length-1
 for(let i=0;i<n;i++){
  const a=p[i],b=p[i+1],u=blend(start,end,i/n),v=blend(start,end,(i+1)/n)
  const f=k.face(b,a),width=f.l
  const side=i<3||i>=n-3
  const y=f.h(width*.5)
  // Pair of terminal doors set in a limestone surround at each end.
  w.wall(f,-.018,width+.018,y-1.18,31.42,.014,0xc5baaa,9)
  if(!side){
   w.wall(f,-.008,width+.008,15.91,28.47,.136,0x4c5b5d,15)
   f.box(width*.48,23.29,.157,.073,10.16,.114,0x827a6a,'metal')
   f.box(0,23.246,.202,.152,10.27,.264,0x474443,'metal')
   if((i-2)%4===0)f.box(0,23.28,.235,.418,10.24,.447,0x493e37,'metal')
   for(const h of [19.01,21.65,28.54])f.trim(h,.172,h===19.01?.418:.075,.134,0x433934,'metal')
   f.trim(28.733,.196,.347,.405,0x463a34,'metal')
   if(!touch)for(const h of [21.66,24.62,27.38])f.box(width*.48,h,.239,.128,.158,.141,0x958878,'metal')
  }else if(i===1||i===n-2){
   f.box(width*.5,26.67,.441,.65,8.86,.718,0xd1d1bd,'lit')
   for(const s of [-1,1])f.box(width*.5+s*.385,26.67,.451,.072,9.2,.805,0x352c26,'metal')
  }
  if(!side&&(i===3||i===n-4||i===4||i===n-5)){
   threshold(w,f,width*.5,y-.16,Math.min(width-.08,1.92),3.37,.197,0x574c3e)
  }else if(!side){
   w.wall(f,.032,width-.032,15.81,18.77,.219,0x626466,10)
   f.trim(15.91,.295,.226,.196,0x736e66,'metal')
  }
  f.trim(31.4,.072,.21,.217,0x78736e,'metal')
  // The glass awning runs out approximately three metres from the entrance.
  const center:XZ=[465.4,682.6],d=offset(a,center,3.04),e=offset(b,center,3.04)
  w.sheet(up(a,19.118),up(b,19.118),up(e,18.987),up(d,18.987),0x435858,4,0,width,0,3)
  k.beam(up(d,18.929),up(e,18.929),.211,0x342d28,'metal','box')
  k.beam(up(a,19.021),up(d,18.902),.193,0x342d28,'metal','box')
  if(!side){
   const left=offset(a,center,2.699),right=offset(b,center,2.699)
   const span=.488,t=(.5+span*.5-i/n)/span
   w.lettering().sheet(up(left,19.076),up(right,19.076),up(right,20.206),up(left,20.206),cream,14,t,-1/(span*n),0,1)
   k.beam(up(a,20.667),up(d,20.117),.076,dark,'metal','box')
   k.beam(up(d,20.117),up(e,20.117),.105,dark,'metal','box')
   if(i%2===0)k.beam(up(d,20.117),up(d,19.012),.063,steelDark,'metal','box')
  }
  if(i%2===0)k.beam(up(a,20.258),up(d,18.98),.057,0x4a433a,'metal','box')
  if(i%3===0)f.box(width*.5,18.91,1.571,.327,.041,.803,0xe4d4b1,'lit')
  w.sheet(up(a,30.37),up(b,30.37),up(v,33.33),up(u,33.33),0x517477,4,0,width,0,dist(a,u))
  k.beam(up(a,30.48),up(u,33.38),.128,zinc,'metal','box')
  k.beam(up(u,33.38),up(v,33.38),.208,zinc,'metal','box')
  for(const t of [.25,.5,.75])k.beam(up(blend(a,u,t),30.43+t*2.975),up(blend(b,v,t),30.43+t*2.975),.081,zinc,'metal','box')
 }
 for(const [a,b] of [[start,p[0]],[end,p.at(-1)!]]){
  w.sheet(up(a,14),up(b,14),up(b,31.37),up(a,33.41),0xc5baaa,9,0,dist(a,b),0,18)
 }
 w.sheet(up(end,14),up(start,14),up(start,33.37),up(end,33.37),0x89877b,9,0,dist(end,start),0,19.37)
 for(const [x,z] of [[450.4,690.51],[461.31,664.54]]){
  k.box(x,32.55,z,1.91,3.69,1.94,steel,.532,'metal')
  k.box(x,32.67,z,1.55,3.13,2.12,0xc9c7b4,.532,'lit')
  k.box(x,34.51,z,2.28,.27,2.28,0x352d27,.532,'metal')
 }
 for(const [a,b,n] of [[[432.35,673.2],[439.93,687.33],6],[[432.35,673.2],[443.24,666.4],6]] as [XZ,XZ,number][]){
  for(let i=0;i<n;i++){
   if(i===2||i===4||i===0&&a[0]===432.35&&b[0]>441)continue
   const [x,z]=blend(a,b,i/n)
   k.pole(x,k.terrain.at(x,z)-.08,z,.414,1.29,stainless,'metal')
  }
 }
}

// 625 Atlantic. The chamfer has two projecting, pale blind arches either
// side of a recessed glass entry. Tall clerestories repeat along both arms.
function centerFront(k:Kit,w:Panels,f:Front,corner:boolean){
 const n=corner?3:Math.max(1,Math.round(f.l/11.753)),span=f.l/n
 const xmid=f.l*.5,high=33.418,top=27.011
 const pale=0xbdb6a8,oxide=0x734638
 w.wall(f,-.018,f.l+.018,10,high,.043,0x844638,6)
 w.wall(f,0,f.l,32.614,high,.156,0x4e5252,10)
 f.trim(32.454,.218,.19,.418,pale)
 for(let i=0;i<n;i++){
  const x=(i+.5)*span,b=f.h(x),start=i*span,end=start+span
  const side=corner&&i!==1,portal=corner&&!side
  const spring=side?26.429:top,r=span*(side?.36:.393),rise=r*(corner?.88:.718)
  const depth=side?.884:.296
  if(side){
   f.box(x,26.421,.446,span-.085,14.25,.727,pale)
   w.wall(f,start+.06,end-.06,19.386,33.84,.858,pale,9)
   f.box(x,33.931,.517,span+.172,.312,.948,oxide,'metal')
   f.box(x,spring,.93,span,.186,.31,0xb2a898)
   for(const dir of [-1,1]){
    f.box(x+dir*span*.43,30.952,1.085,.052,8.106,.06,0x68635b,'metal')
    f.box(x+dir*span*.43,30.181,1.034,.146,.511,.392,steel,'metal')
   }
  }else{
   w.wall(f,x-r,x+r,spring-.751,spring+.03,depth,0x30373d,10)
   f.box(x,spring-.918,.344,span-.216,.25,.392,pale)
   if(portal){
    w.wall(f,x-r,x+r,b-.61,spring-.729,.322,0x2a4348,4)
    for(let j=-2;j<=2;j++)f.box(x+j*1.431,22.31,.408,.112,8.33,.166,dark,'metal')
    for(let j=0;j<3;j++)f.box(x,20.416+j*2.209,.436,r*2,.107,.189,steel,'metal')
   }else{
    f.box(start,21.144,.215,.724,12.371,.337,pale)
    w.wall(f,start+.44,end-.44,21.097,spring-1.29,.242,0x6c493c,16)
    if(i%3!==2)w.wall(f,start+.442,end-.441,21.238,23.12,.287,0x26353a,4)
   }
  }
  const count=touch?7:11
  for(let j=0;j<count;j++){
   const x1=-Math.cos(j*Math.PI/count)*r,x2=-Math.cos((j+1)*Math.PI/count)*r
   const h1=spring+Math.sin(j*Math.PI/count)*rise,h2=spring+Math.sin((j+1)*Math.PI/count)*rise
   const a=f.at(x+x1,h1,depth),c=f.at(x+x2,h2,depth)
   if(!side){
    w.quad(f.at(x+x1,spring-.02,depth),f.at(x+x2,spring-.02,depth),c,a,0x243a43,4,
     [x+x1,spring-.02],[x+x2,spring-.02],[x+x2,h2],[x+x1,h1])
    if(!touch&&j>1&&j<count-1&&j%2===1)k.beam(f.at(x+x1,spring,depth+.025),a,.07,0x3b3b39,'metal','box')
   }
   // These thin, curved reveals stay visible even when the steelwork culls.
   const v=side?.16:.117
   w.sheet(a,c,f.at(x+x2,h2+v,depth+.041),f.at(x+x1,h1+v,depth+.041),side?0x81786a:0x42342f,0,0,x2-x1,0,v)
  }
  if(side)for(const s of [-1,1])f.box(x+s*r,23.368,.9,.134,6.152,.13,0x8a8171)
  const width=span-(side?1.316:1.085)
  w.wall(f,x-width/2,x+width/2,b-.531,19.56,.331,0x1a2d32,4)
  for(let j=1;j<5;j++)f.box(x-width/2+width*j/5,(b+19.62)*.5,.389,.093,19.62-b,.157,0x403e39,'metal')
  const band=portal?0x243657:side?0x413a34:i%3===1?0x35435d:0x463a38
  f.box(x,19.018,.772,width,.42,1.508,band,'metal')
  f.box(x,19.727,.575,width*.961,1.373,.497,band,'metal')
  if(i%2===0&&!portal)threshold(w,f,x,b-.16,2.128,3.163,.478)
  if(portal)for(const j of [-1,0,1])threshold(w,f,x+j*2.272,b-.13,2.14,3.28,.465)
 }
 if(corner){
  f.box(xmid,24.971,.639,span*.819,1.957,.282,0x4f504c,'metal')
  k.text(f,xmid,25.341,.801,span*.777,1.35,'ATLANTIC','#e4c8a7',null,'600 119px Arial',4)
  k.text(f,xmid,24.393,.801,span*.77,.84,'C E N T E R','#ddccb0',null,'600 113px Arial',12)
 }
}

function mallFront(k:Kit,w:Panels,f:Front,high:number,flavor:'corner'|'front'|'side'|'east'){
 const tall=flavor==='front'||flavor==='corner',round=flavor==='corner'
 const y=f.h(f.l*.5),lintel=19.14+(y-14.6)*.38
 const foot=flavor==='east',spacing=8.63,n=Math.max(1,Math.round(f.l/spacing)),span=f.l/n
 const upper=high-(tall?4.964:2.47),low=lintel+(flavor==='front'?2.649:.784)
 const facing=flavor==='front'||round
 const stone=0xc4b9a5
 w.wall(f,-.048,f.l+.048,y-2.03,high,.055,0x9d5743,6)
 if(flavor==='front'){
  w.wall(f,0,f.l,lintel+.524,low-.12,.148,0x925341,16)
  for(const h of [lintel+.375,upper-1.44]){
   w.wall(f,0,f.l,h-.155,h+.272,.15,0x463b30,10)
   f.trim(h+.211,.294,.105,.315,0x796d5a,'metal')
  }
 }
 f.trim(upper,.137,.413,.46,stone)
 f.trim(upper-.979,.126,.331,.35,stone)
 f.trim(upper-2.201,.125,.274,.297,stone)
 f.trim(lintel+.19,.173,.173,.401,stone)
 f.trim(high-.051,.178,.231,.491,0x9b988e,'metal')
 if(tall){
  w.wall(f,-.114,f.l+.114,upper+.34,high-.13,.227,0xb0a88a,10)
  f.trim(upper+.337,.335,.193,.384,0x676868,'metal')
 }
 if(f.l<1.7)return
 for(let i=0;i<n;i++){
  const x=(i+.5)*span,l=i*span
  const bay=(i+1)*span,ground=f.h(x)
  f.box(l,ground+(upper-ground)*.5-.514,.156,.482,upper-ground+1.079,.367,0xae6851)
  f.box(l,ground+1.187,.249,.692,3.269,.415,stone)
  if(tall)f.box(l,upper+(high-upper)*.5,.345,.51,high-upper-.15,.454,0x908e87,'metal')
  if(span<3.2)continue
  const aisle=round||facing&&i%6!==5||!foot&&i%4===0
  if(aisle){
   const p1=l+.314,p2=bay-.314
   w.wall(f,p1,p2,ground-.65,lintel,.22,0x193140,4)
   const parts=Math.max(2,Math.round(span/(touch?2.41:1.674)))
   for(let j=1;j<parts;j++)f.box(mix(p1,p2,j/parts),ground+(lintel-ground)*.5,.262,.088,lintel-ground,.159,0x2d2d2b,'metal')
   f.box(x,lintel-.885,.328,p2-p1,.267,.253,0x353a3a,'metal')
   if(f.l>4.48&&(!touch||i%3!==2))threshold(w,f,x,ground-.086,Math.min(2.262,span-.749),2.874,.324)
   if(facing&&!foot){
    const awning=round?dark:i===2&&flavor==='front'?0x264c80:i%3?0x48423d:0x262e35
    const width=span-.489
    w.sheet(f.at(x-width/2,lintel-1,1.534),f.at(x+width/2,lintel-1,1.534),
     f.at(x+width/2,lintel+.093,.213),f.at(x-width/2,lintel+.093,.213),awning,0,0,width,0,1.31)
    f.box(x,lintel-1.111,1.534,width,.379,.191,awning)
    if(!round)f.box(x,lintel-.68,.985,span*.45,.065,.136,0xd7cba3,'lit')
   }
  }
  if(foot||span<3.58)continue
  const start=low,end=upper-2.674
  if(end-start<.73)continue
  const ww=round?span-.907:span*.727
  const p=x-ww*.5,q=x+ww*.5
  f.box(x,(start+end)*.5,.152,ww+.422,end-start+.374,.25,0x77483a)
  w.wall(f,p,q,start,end,.338,0x263e46,4)
  f.box(x,start,.47,ww+.516,.18,.33,0xb1ada2)
  for(let j=-1;j<=1;j++)if(!touch||j===0)f.box(x+j*ww*.247,(start+end)*.5,.387,.089,end-start,.125,0x4c4840,'metal')
  if(flavor==='front')f.box(x,start+.861,.442,ww,.093,.135,0x3c3934,'metal')

 }
}
function shopping(k:Kit,w:Panels,rows:Block[]){
 const major=rows.find(b=>b[0]===terminalMall&&b[9])!,mall=unwrap(major)
 const wing=rows.find(b=>b[0]===center)!,east=unwrap(wing)
 each(mall,(_,__,j)=>{
  const f=outward(k,mall,j)
  if(j===1)return
  const angle=j>=6&&j<13
  if(j>=5){
   if(j===5)mallFront(k,w,f,33.212,'front')
   else if(angle)mallFront(k,w,f,33.232,'corner')
   else if(j>=13)mallFront(k,w,f,j===13?33.18:28.37,'side')
  }else if(j===3||j===4)mallFront(k,w,f,j===3?28.27:38.943,'side')
 })
 const main=outward(k,mall,5),mid=main.l*.504
 main.box(mid,30.43,.483,7.341,4.18,.588,0xc6b9ac)
 main.box(mid,23.839,.679,10.51,9.866,.737,0xcbbfb3)
 for(let i=0;i<7;i++)main.box(mid,20.219+i*1.964,1.051,i>4?7.346:10.51,.186,.115,0x905440)
 w.wall(main,mid-2.65,mid+2.65,17.91,27.06,1.131,0x1c2b34,4)
 for(let i=0;i<=6;i++)main.box(mid,18.38+i*1.426,1.23,5.57,.089,.142,0x342e29,'metal')
 for(let i=-1;i<=1;i++)main.box(mid+i*1.486,22.819,1.209,.094,8.67,.124,dark,'metal')
 for(let i=-1;i<=1;i++)threshold(w,main,mid+i*2.239,main.h(mid)-.061,2.114,3.029,1.142)
 for(const sign of [-1,1]){
  main.box(mid+sign*4.441,16.814,.972,1.714,5.287,.911,0xc6b9ad)
  main.box(mid+sign*4.441,16.66,1.481,1.114,2.346,.125,0x8d352e)
 }
 main.box(mid,19.19,1.336,10.934,.9,2.3,0x453934,'metal')
 main.box(mid,18.662,2.521,11.104,.155,.265,0xa59677,'metal')
 main.box(mid,19.766,2.511,11.11,.164,.244,0x685b4f,'metal')
 k.text(main,mid,19.168,2.537,10.524,.958,'ATLANTIC TERMINAL','#e7d8b3','#3c3331','600 111px Arial',4)
 const corner=outward(k,mall,10)
 if(corner.l>3)threshold(w,corner,corner.l*.5,corner.h(corner.l*.5),2.44,3.02,.342)
 // A blue-green glazed office tower, horizontal spandrels, masonry corner piers.
 const offices=rows.filter(b=>b[0]===terminalMall&&b[2]>=39&&b[2]<84)
 for(const r of offices){
  const p=unwrap(r)
  each(p,(_,__,i)=>{
   const f=outward(k,p,i)
   const long=f.l>50
   w.wall(f,0,f.l,r[2],r[3],.066,long?0x286270:0x305162,13)
   const count=Math.max(1,Math.round(f.l/1.806))
   for(let a=0;a<=count;a++)if(!touch||a%2===0)f.box(f.l*a/count,61.5,.193,.114,45.2,.135,long?0x8b928c:0x494542,'metal')
   for(let a=0;a<=12;a++)f.trim(39+a*3.75,.174,long?.242:.587,.316,long?0x777c7b:0x5f4841,'metal')
   for(const sign of [-1,1]){
    const x=f.l*.5+sign*(f.l*.5-1.544)
    f.box(x,61.48,.232,3.36,45.28,.497,0x945542)
   }
  })
 }
 // The matching upper screen has vertical blade fins over utility levels.
 for(const r of rows.filter(b=>b[0]===terminalMall&&b[2]>=84)){
  const p=unwrap(r)
  each(p,(_,__,i)=>{
   const f=outward(k,p,i),n=Math.ceil(f.l/6)
   w.wall(f,0,f.l,84,94.34,.018,0x6f5045,10)
   for(let j=0;j<=n;j++){
    const x=f.l*j/n
    f.box(x,89.28,.106,.26,10.17,.283,0x8c8078,'metal')
   }
   f.trim(94.36,.196,.277,.362,0x918981,'metal')
  })
 }
 each(east,(_,__,j)=>{
  const f=outward(k,east,j)
  if(f.l<3)return
  if(j===2||j===3){
   mallFront(k,w,f,33.41,'east')
   return
  }
  if(j===0||j===6||j===7)centerFront(k,w,f,j===7)
  else mallFront(k,w,f,33.42,'side')
 })
 // Glazed second-floor connection over Fort Greene Place. Overhead only.
 const bridge=unwrap(rows.find(b=>b[0]===walkway)!)
 w.cover(bridge,20.24,0x524d45)
 w.cover(bridge,26.67,0x9c998e)
 for(const j of [1,3]){
  const f=outward(k,bridge,j)
  w.wall(f,0,f.l,20.34,26.62,.011,0x526665,4)
  for(let i=0;i<=13;i++)f.box(f.l*i/13,23.592,.098,.106,5.973,.159,zinc,'metal')
  for(let i=0;i<3;i++)f.trim(20.68+i*2.86,.113,.188,.225,cream,'metal')
  f.box(f.l*.5,20.375,-.221,f.l,.359,.52,0x60564a,'metal')
  f.box(f.l*.5,26.48,-.221,f.l,.38,.52,0x9c988e,'metal')
 }
}

function triangle(k:Kit,w:Panels){
 const f=k.face([512.44,769.12],[581.61,758.93])
 const margin=(x:number)=>Math.max(0,x*.48-1.6)
 const uv=(x:number,z:number):V=>f.at(x,f.h(x,z)+.059,z)
 for(let x=5;x<69;x+=2)for(let z=0;z<margin(x);z+=2){
  const z0=Math.min(z+2,margin(x)),z1=Math.min(z+2,margin(x+2))
  w.quad(uv(x,z),uv(x+2,z),uv(x+2,z1),uv(x,z0),cream,12,[x,z],[x+2,z],[x+2,z1],[x,z0])
 }
 // Low brown granite perimeter planter, backed by a line of winter trees.
 const edge=k.face([519.03,776.02],[576.83,801.07])
 const seed=random(302001)
 const n=touch?5:8
 for(let i=0;i<Math.floor(edge.l/2);i++){
  const u=i*2+.89,y=edge.h(u)
  edge.box(u,y+.208,.03,2.015,.706,.766,0x53493e)
  edge.box(u,y+.551,.033,2.014,.073,.822,0x7e7568)
  edge.box(u,y+.296,-1.639,2.01,.431,2.712,0x453e2f)
  edge.box(u,y+.353,-3.19,1.99,.569,.384,0x756858)
 }
 for(let i=0;i<n;i++){
  const x=3.2+i*(edge.l-6.43)/(n-1),y=edge.h(x,-1.36)+.215
  const q=edge.at(x,y,-1.36),top=edge.at(x+.34,y+4.07+seed(),-1.39)
  k.beam(q,top,.292,0x514536,'bark','taper')
  for(let j=0;j<7;j++){
   const a=j*2.413+i*.93,h=.61+seed()*.284
   const root=edge.at(x+h*.34,mix(y,top[1],h),-1.39)
   const joint:V=[root[0]+Math.cos(a)*1.22,root[1]+seed()*1.3+1.22,root[2]+Math.sin(a)*1.22]
   k.beam(root,joint,.126,0x625443,'bark','taper')
   for(let l=0;l<(touch?2:4);l++){
    const angle=a-.92+l*.63,b:V=[joint[0]+Math.cos(angle)*1.21,joint[1]+.956+seed(),joint[2]+Math.sin(angle)*1.21]
    k.beam(joint,b,.06,0x584935,'bark','twig')
   if(!touch)for(const offset of (j+l)%2===0?[-.54,.39]:[-.36]){
     const pt:V=[b[0]+Math.cos(angle+offset)*.74,b[1]+.38+seed()*.61,b[2]+Math.sin(angle+offset)*.74]
     k.beam(b,pt,.034,0x51483a,'bark','twig')
    }
   }
  }
  if(i>1){
   const u=x-1.93,b=edge.h(u,-3.76)
   for(const pos of [-1,1])edge.box(u+pos*.77,b+.191,-3.91,.109,.519,.577,dark,'metal')
   for(const v of [-1,0,1]){
    edge.box(u,b+.456,-3.891+.143*v,2.21,.072,.134,0x87634a)
    edge.box(u,b+.764+v*.14,-3.656,2.21,.135,.082,0x906a4e)
   }
  }
 }
}

export function terminal(palette:Finishes,height:HeightField,rows:Block[]){
 const root=new T.Group(),finish=material(palette)
 const draw=(name:string,fn:(k:Kit,w:Panels)=>void,range=touch?368:595)=>{
  const k=new Kit(palette,height),w=new Panels()
  fn(k,w)
  // Keep the projection and physical volumes in distant views. Only the
  // local members, luminaires, furniture and handrails need near draws.
  w.flush(root,finish,name+' surfaces')
  const details=k.flush(name),c=new T.Box3().setFromObject(details).getCenter(new T.Vector3())
  const lod=new T.LOD()
  lod.name=name+' detail'
  lod.position.copy(c);details.position.copy(c).negate()
  lod.addLevel(details,0);lod.addLevel(new T.Group(),range,.082)
  root.add(lod)
 }
 const slab=rows.find(b=>b[0]===arena&&b[9])!
 draw('Barclays Center arena',plantedBowl)
 draw('Barclays Center main entrance',(k,w)=>{mainHall(k,w,slab);oculus(k,w)})
 draw('Atlantic Avenue subway pavilion',subwayHub)
 draw('Atlantic Terminal station',stationPavilion)
 draw('Atlantic Terminal and Atlantic Center',(k,w)=>shopping(k,w,rows))
 draw('Atlantic Terminal plaza',triangle,touch?239:366)
 root.name='Atlantic Avenue'
 return root
}
