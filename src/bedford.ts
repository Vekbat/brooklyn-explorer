/** North 7th Street, from Bedford to Driggs. Measured controls and sources
 * in docs/BEDFORD.md. Station access stops at the sidewalk. */
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Kit,type Finishes,type Front,type XZ} from './kit'
import {common,un} from './light'
import {bank,bankBase,bankSolids} from './bedfordBank'
import {corners,cornerBins,near} from './bedfordBlocks'

export const bedfordBins=new Set([3063558,...cornerBins])
// Local u increases up Bedford, v increases along N 7th towards Driggs.
// Fit the *width* of each railing inside the curb, keeping a through lane.
// The raw MTA reference points do not specify which end of the stair they mark.
const angle=Math.atan2(61.48,50.19)
const point=(u:number,v:number):XZ=>[2134.83+Math.cos(angle)*u+Math.sin(angle)*v,-2981.53-Math.sin(angle)*u+Math.cos(angle)*v]
type Entrance=[number,number,number,string,string]
const entry=(u:number,v:number,turn:number,length=4.92,width=1.85,lift=false)=>{
 const [x,z]=point(u,v),a=angle+turn*Math.PI*.5
 // +depth runs from the back sign to the mouth. +x is to the right
 // as seen from outside. Chart faces the rear sign from the sidewalk.
 const at=(s:number,d:number):XZ=>[x-Math.sin(a)*s+Math.cos(a)*d,z-Math.cos(a)*s-Math.sin(a)*d]
 return {at,x,z,a,length,width,lift}
}
const station=[
 entry(-7.85,21.23,-1),entry(7.42,21.39,-1),
 entry(-26.05,6.54,2,5.38,1.92),entry(25.93,6.08,0,5.38,1.92),
 entry(13.58,6.32,2,3.26,2.54,true),
 entry(-8.44,154.6,-1),entry(7.04,154.45,-1),
 entry(18.25,145.28,0),entry(-18.45,146.19,2)
]
export const bedfordEntrances:Entrance[]=station.map(({x,z,a})=>[x,z,a+Math.PI,'Bedford Av','L'])

export function adjustBedford(rows:Block[],height:HeightField){
 // OTI assigns the peak of the dome to the whole L-shaped footprint.
 // Place the sloping upper envelope separately to allow flight over the annex.
 const main=rows.find(b=>b[0]===3063558&&b[9])
 if(main)main[3]=bankBase(height)+21.975
}
export function bedfordSolids(height:HeightField):Block[]{
 const solids=bankSolids(height)
 for(const [i,{at,x,z,length,width,lift}] of station.entries()){
  const l=length/2+.07,w=width/2+.05,g=height.at(x,z)
  const ring=[...at(-w,-l),...at(w,-l),...at(w,l),...at(-w,l)]
  solids.push([-72800-i,0,g-.6,g+(lift?4.44:2.16),1,0,0,[ring],'',1])
 }
 return solids
}

const black=0x161c20,green=0x123c32,rim=0x23604f,steel=0x8b9191,slate=0x454442
const signs=()=>{
 const c=document.createElement('canvas')
 c.width=1024;c.height=512
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#101317';ctx.fillRect(0,0,1024,512)
 ctx.fillStyle='#f8f9fa';ctx.fillRect(8,12,1008,6);ctx.fillRect(8,395,1008,5)
 ctx.font='bold 108px Arial'
 ctx.save();ctx.scale(1.22,1);ctx.fillText('Bedford Avenue',19,129,796);ctx.fillText('Station',19,238);ctx.restore()
 ctx.font='bold 48px Arial'
 ctx.save();ctx.scale(1.54,1);ctx.fillText('Bedford Avenue',10,450,347);ctx.fillText('Subway Station',10,499,347);ctx.restore()
 for(const [x,y,r] of [[104,311,64],[683,456,48]]){
  ctx.save();ctx.translate(x,y);ctx.scale(y>400?1.51:1.31,1);ctx.translate(-x,-y)
  ctx.fillStyle='#85868a';ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
  ctx.fillStyle='#fff';ctx.font='bold '+r*1.48+'px Arial';ctx.fillText('L',x-r*.43,y+r*.52);ctx.restore()
 }
 // Draw the symbol without relying on an emoji font.
 ctx.translate(816,0);ctx.scale(1.49,1);ctx.translate(-816,0)
 ctx.fillStyle='#155394';ctx.fillRect(780,409,96,96)
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(819,425,9,0,2*Math.PI);ctx.fill()
 ctx.lineWidth=7;ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(819,470,22,.09,4.45);ctx.stroke()
 ctx.beginPath();ctx.moveTo(819,433);ctx.lineTo(823,458);ctx.lineTo(844,458);ctx.lineTo(856,482)
 ctx.moveTo(820,443);ctx.lineTo(841,443);ctx.stroke()
 const texture=new T.CanvasTexture(c);texture.anisotropy=touch?2:4
 return texture
}
// Share one sign texture, one draw per end of the station. Match the city
// lighting in daylight but retain legibility under the canopy at dusk.
function signBatch(k:Kit,atlas:T.Texture){
 const pos:number[]=[],uv:number[]=[]
 function panel(f:Front,x:number,y:number,d:number,w:number,h:number,lift=false){
  for(const [u,v] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
   pos.push(...f.at(x+w*(u-.5),y+h*(v-.5),d))
   uv.push(lift?u*.888:u,lift?v*.242:.248+v*.752)
  }
 }
 function add(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
  const mat=new T.ShaderMaterial({
   uniforms:{...k.palette.lights,lettering:un(atlas)},
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,
   vertexShader:`varying vec2 st;varying vec3 wp,wn;
    void main(){st=uv;wn=normal;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fragmentShader:common+`varying vec2 st; varying vec3 wp,wn;uniform sampler2D lettering;
    void main(){vec3 c=texture2D(lettering,st).rgb;
    vec3 shade=illuminate(c,wp,wn,1.,visibility(wp,wn));
    gl_FragColor=vec4(finish(max(shade,c*(.74-.15*uNight)),wp),1.);}`
  })
  const m=new T.Mesh(geo,mat);m.name='L08 · station identifiers';k.group.add(m)
 }
 return {panel,add}
}
type Sign=ReturnType<typeof signBatch>['panel']
// The streamed pavement alternates between an 8 m grid and a 2 m grid.
// Sample the same diagonal split as Land.grid and cover both surfaces,
// including during a rapid return to a tile that was evicted from memory.
function sill(f:Front,u:number,d:number){
 const [x,z]=f.xz(u,d),h=f.kit.terrain
 const X=Math.floor(x/8)*8,Z=Math.floor(z/8)*8
 const a=h.at(X,Z),b=h.at(X+8,Z),c=h.at(X,Z+8),e=h.at(X+8,Z+8)
 const r=(x-X)/8,t=(z-Z)/8
 const coarse=a+(b-a)*r+(c-a)*t+(a-b-c+e)*Math.max(0,r+t-1)
 return Math.max(coarse,h.at(x,z))+.044
}
// Render only the visible top of a stairwell. Intersect a view ray with
// parallel treads and the stone cheeks in local metres. This gives correct
// foreshortening as you walk past without cutting holes into shared terrain.
function stairOpenings(k:Kit){
 const p:number[]=[],st:number[]=[],basis:number[]=[]
 function add(f:Front,w:number,l:number){
  const n=8,mouth=Math.max(sill(f,0,l),sill(f,-w,l),sill(f,w,l))+.005
  for(let i=0;i<n;i++)for(const x of [-1,0])for(const [u,j] of [[x,i],[x,i+1],[x+1,i+1],[x+1,i+1],[x+1,i],[x,i]]){
   const d=l*(1-j*2/n)
   p.push(...f.at(u*w,j?sill(f,u*w,d):mouth,d))
   st.push(u*w,l-d);basis.push(f.dx,f.dz,w,l*2)
  }
 }
 function finish(){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  geometry.setAttribute('axis',new T.Float32BufferAttribute(basis,4))
  const mat=new T.ShaderMaterial({
   uniforms:k.palette.lights,side:T.DoubleSide,
   vertexShader:`attribute vec4 axis;varying vec2 loc;varying vec3 wp;varying vec4 frame;
    void main(){loc=uv;wp=position;frame=axis;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:common+`varying vec2 loc;varying vec3 wp;varying vec4 frame;
    void main(){
     vec2 delta=(wp.xz-cameraPosition.xz)/max(.001,cameraPosition.y-wp.y);
     vec2 ray=vec2(dot(delta,frame.xy),dot(delta,vec2(frame.y,-frame.x)));
     vec2 edge=vec2(ray.x>0.?frame.z:-frame.z,ray.y>0.?frame.w:0.);
     vec2 exitAt=abs(edge-loc)/max(abs(ray),vec2(.0001));
     float t=min(exitAt.x,exitAt.y);
     vec2 side=loc+t*ray;
     float course=fract(t/.182);
     float block=fract((exitAt.y<exitAt.x?side.x:side.y)/.355+.5*mod(floor(t/.182),2.));
     vec3 tone=vec3(.291,.283,.241)*(.73+.27*smoothstep(.005,.06,min(course,block)));
     // Under the far beam a work light grazes the top courses.
     if(exitAt.y<exitAt.x&&ray.y>0.){
      float glow=exp(-32.*abs(t-.21))*(1.-smoothstep(.49,.89,abs(side.x)));
      tone+=vec3(1.,.829,.61)*glow*2.85;
      tone*=1.-.71*smoothstep(.276,.379,t);
      tone+=vec3(.106,.072,.043)*smoothstep(.39,.71,t);
     }else{
      float rail=abs(t-.49*side.y+.986);
      tone=mix(tone,vec3(.773,.758,.679),1.-smoothstep(.023,.04,rail));
     }
     float run=.339;
     if(loc.y<.105){t=0.;tone=vec3(.95,.65,.15);}
     else for(int i=0;i<14;i++){
      float h=.083+float(i)*.154;
      if(h>t)break;
      float z=loc.y+ray.y*h;
      if(z<(float(i)+1.)*run+.105){
       t=h;
       float wear=fract((z-.105)/run);
       tone=vec3(.365,.358,.341)*(.67+.32*smoothstep(.02,.11,wear));
       tone+=.28*(1.-smoothstep(.026,.089,wear));
       break;
      }
     }
     vec3 c=tone*(.84+.16*valueNoise(wp.xz*25.))*exp(-1.15*t);
     c*=mix(vec3(.91,.955,1.),vec3(1.,.773,.502),uDusk);
     gl_FragColor=vec4(finish(c,wp),1.);
    }`
  })
  const mesh=new T.Mesh(geometry,mat);mesh.name='L08 · street stair relief';k.group.add(mesh)
 }
 return {add,finish}
}
function stair(f:Front,w:number,l:number,sign:Sign){
 const k=f.kit,y=Math.max(f.h(0,l),f.h(0,-l),f.h(w,0),f.h(-w,0))+.048
 // Low sill across the mouth. The rails stand on the two stone cheeks.
 const mouth=Math.max(sill(f,0,l),sill(f,-w,l),sill(f,w,l))
 f.box(0,mouth-.121,l+.026,2*w-.05,.246,.051,0x595951)
 for(const s of [-1,1]){
  const u=w*s
  f.box(u,y-.035,0,.153,.47,2*l+.12,slate)
  f.box(u,y+.209,0,.173,.062,2*l+.14,0x676962)
  for(const h of [.306,1.236])f.box(u,y+h,0,.097,.08,l*2,green,'metal')
  const count=touch?22:30
  for(let i=1;i<count;i++)f.box(u,y+.754,(2*i/count-1)*l,.031,.905,.035,green,'metal')
  for(const d of [-l,0,l]){
   f.box(u,y+.742,d,.105,1.045,.106,green,'metal')
   f.box(u,y+1.295,d,.14,.056,.145,rim,'metal')
  }
  const t=u-s*.123
  k.beam(f.at(t,y+.97,l),f.at(t,y+.97,l-.54),.044,steel)
  k.beam(f.at(t,y+.97,l-.54),f.at(t,y+.03,l-2.41),.045,steel)
  k.beam(f.at(t,y+.97,l),f.at(u,y+.97,l),.044,steel)
  f.tube(u,y+1.18,-l,.091,1.39,rim,'metal','rod')
  for(const h of [1.34,2.35,2.42])f.tube(u,y+h,-l,.142,.055,green,'metal','rod')
  k.put('ball',...f.at(u,y+2.683,-l),.418,.398,.418,0xe6e9db,'dusk')
  k.put('dome',...f.at(u,y+2.675,-l),.433,.418,.433,0x078447)
 }
 k.palette.lanterns.push(f.xz(0,-l))
 f.box(0,y+.175,-l,2*w,.35,.157,slate)
 f.box(0,y+.799,-l,2*w,.933,.113,green)
 f.box(0,y+1.304,-l,2*w+.1,.08,.202,rim,'metal')
 // Two faces. No advertising copy or claimed current service details.
 sign(f,0,y+.8,-l+.094,2*w-.126,.867)
 const rear=k.face(f.xz(0,-l),f.xz(-1,-l))
 sign(rear,0,y+.8,.094,2*w-.126,.867)
 f.box(0,y+1.77,-l,2*w-.15,.887,.18,green,'metal')
 for(const s of [-1,1]){
  f.box(0,y+1.77,-l+s*.098,2*w-.25,.778,.026,black)
  // Blank advertising display with a recessed frame.
  f.box(0,y+1.775,-l+s*.115,2*w-.34,.664,.014,0x28383a,'glass')
  f.box(0,y+1.443,-l+s*.13,2*w-.3,.027,.036,0x7a867d,'metal')
 }
 f.box(0,y+.315,-l+.102,2*w-.198,.055,.072,0xfff1ce,'dusk')
}
function elevator(f:Front,w:number,l:number,sign:Sign){
 const k=f.kit,y=f.h(0,l)+.02
 k.palette.lanterns.push(f.xz(0,l))
 f.box(0,y+1.993,0,w*2-.06,4.02,l*2-.09,0x3f5658,'glass')
 f.box(0,y-.065,0,w*2+.033,.547,l*2+.061,0x998f83)
 for(const s of [-1,1]){
  for(const d of [-l,0,l]){
   f.box(s*(w-.068),y+2.07,d,.095,4.03,.095,steel,'metal')
   for(const h of [.38,2.33,3.88])f.box(s*w,y+h,d,.061,.081,.087,0xb1ada3,'metal')
  }
  for(const h of [.22,2.47,3.985])f.box(s*w,y+h,0,.069,.077,2*l,steel,'metal')
  f.box(s*.261-.167,y+1.095,l+.032,.51,2.17,.095,steel,'metal')
  f.box(s*.219-.167,y+1.124,l+.086,.337,1.7,.03,0x373f44,'glass')
  f.box(s*.559-.167,y+1.133,l+.087,.081,2.28,.235,0x6d716d,'metal')
 }
 f.box(-.166,y+2.243,l+.048,1.198,.088,.244,steel,'metal')
 f.box(-.98,y+1.297,l+.017,.469,2.17,.107,0xaba79e,'metal')
 f.box(.62,y+1.292,l+.015,.394,2.178,.097,0x898e8d,'metal')
 for(const h of [1.07,1.63,1.908])f.box(.613,y+h,l+.083,.133,.102,.04,black)
 f.box(.61,y+1.07,l+.108,.058,.055,.019,0x95cee3,'dusk')
 f.box(-.16,y+2.49,l+.121,1.57,.385,.182,black)
 sign(f,-.16,y+2.49,l+.242,1.5,.326,true)
 f.box(0,y+4.107,0,w*2+.12,.22,l*2+.123,0xb2afa7,'metal')
 f.box(0,y+4.24,0,w*2+.006,.08,l*2+.016,0x535959)
 // Curved bolted canopy and stainless brackets, segmented across the arc.
 const curve=(u:number)=>y+2.915-.13*u*u
 for(let i=-4;i<=4;i++){
  const u=i*.3
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),f.yaw)
   .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.atan(-.26*u)))
  k.put('box',...f.at(u,curve(u),l+.478),.305*Math.hypot(1,.26*u),.039,.984,0x789696,'glass',q)
  if(i%2!==0){
   f.box(u,curve(u)-.079,l+.42,.046,.115,.972,slate,'metal')
   for(const d of [.238,.822])f.tube(u,curve(u)-.12,l+d,.072,.168,steel,'metal','rod')
  }
 }
 for(const d of [-1.23,0,1.23])f.tube(-w-.157,y-.19,d,.133,1.17,0xf4ae24,'matte','rod')
}

// Crossed street blades above the pedestrian signal east of Bedford.
// The two perpendicular arrows follow NYC's one-way street directions.
function crossing(k:Kit){
 const u=6.19,v=7.72,P=point(u,v),y=k.terrain.at(...P)
 const bed=k.face(P,point(u-1,v)),north=k.face(P,point(u,v+1))
 bed.tube(0,y-.1,0,.135,4.957,0x8d908c,'metal','rod')
 bed.tube(0,y-.13,0,.286,.682,0x727474,'metal','rod')
 bed.tube(0,y+.496,0,.208,.455,0x777b76,'metal','rod')
 for(const [i,f] of [bed,north].entries()){
  const w=i?1.069:1.63,x=w*.5+.111,h=y+4.515-i*.407
  for(const Y of [h,h-.826])f.box(.118,Y,0,.214,.134,.109,steel,'metal')
  f.box(x,h,0,w,.382,.058,green)
  const reverse=k.face(P,f.xz(-1))
  for(const [face,u] of [[f,x],[reverse,-x]] as [Front,number][]){
   k.text(face,u,h,.051,w-.036,.346,i?'N 7 St':'Bedford Av','#ffffff','#096349','bold 115px Arial')
  }
  // An enamel regulatory plate, with the arrow expressed in the face frame.
  f.box(.66,h-.826,0,1.118,.329,.05,black)
  const arrow=i?1:-1
  f.box(.661-.052*arrow,h-.826,.032,.892,.168,.021,0xf6f6ef)
  for(let j=0;j<6;j++)f.box(.661+arrow*(.385+j*.027),h-.826,.033,.031,(6-j)*.043,.021,0xf6f6ef)
  k.text(f,.645-.023*arrow,h-.825,.056,.753,.147,'ONE WAY','#161716')
 }
 const x=-.297
 bed.box(x,y+2.835,0,.503,.556,.239,0xd89419,'metal')
 bed.box(x,y+2.835,.122,.431,.455,.073,black)
 bed.box(x,y+2.795,.171,.125,.131,.034,0xff6115,'lit')
 for(let j=0;j<4;j++)bed.box(x-.048+j*.032,y+2.905,.174,.019,.12,.038,0xfc6817,'lit')
}
export function bedford(materials:Finishes,height:HeightField,rows:Block[]):T.Group{
 const group=new T.Group();group.name='Williamsburg · Bedford Avenue'
 const atlas=signs()
 for(const [i,list] of [station.slice(0,5),station.slice(5)].entries()){
  const k=new Kit(materials,height),labels=signBatch(k,atlas),wells=stairOpenings(k)
  for(const {at,width,length,lift} of list){
   const f=k.face(at(0,0),at(1,0))
   if(lift)elevator(f,width/2,length/2,labels.panel)
   else{stair(f,width/2,length/2,labels.panel);wells.add(f,width/2,length/2)}
  }
  if(!i)crossing(k)
  labels.add();wells.finish()
  group.add(near(k.flush(i?'L08 · Driggs Avenue':'L08 · Bedford Avenue'),i?2244:2135,i?-2892:-2982,138))
 }
 group.add(corners(materials,height,rows),bank(materials,height))
 return group
}
