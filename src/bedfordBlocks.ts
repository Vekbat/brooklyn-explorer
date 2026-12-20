/** The four corners of Bedford/N 7th and the arched brick storefront at N 3rd.
 * Follow the OTI wall endpoints in the live survey rather than a second map. */
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Kit,type Front,type Finishes,type XZ,random} from './kit'
import {common} from './light'

const brick=0x964e37,iron=0x262522,black=0x161921,aluminium=0xa29c91,stone=0xb2a18d,cream=0xd4c5aa
const sides=[-1,1]
type Site={address:number,tint:number,floors:number,awning:number}
const sites=new Map<number,Site>([
 [3061937,{address:183,tint:0xc6b49f,floors:4,awning:0x27252a}],
 [3062094,{address:185,tint:0x984c39,floors:5,awning:0x283933}],
 [3062079,{address:182,tint:0xd2c9af,floors:4,awning:0x403532}],
 [3425153,{address:180,tint:0x734330,floors:2,awning:0x383437}],
 [3421593,{address:247,tint:0xa15c46,floors:2,awning:0x393732}]
])
export const cornerBins=[...sites.keys()]

function walls(k:Kit){
 // One draw for the solid sides, textured street fronts and roof caps.
 const pos:number[]=[],uv:number[]=[],shade:number[]=[],surf:number[]=[]
 function quad(p:number[][],w:number,h:number,tint:number,kind:number){
  const color=new T.Color().setHex(tint,T.NoColorSpace)
  for(const i of [0,1,2,2,3,0]){
   pos.push(...p[i]);uv.push(i===1||i===2?w:0,i>=2?h:0);surf.push(kind)
   shade.push(color.r,color.g,color.b)
  }
 }
 function shell(row:Block,details:Kit,site:Site){
  const points:XZ[]=[],r=row[7][0],top=row[3],base=row[2]-2
  for(let i=0;i<r.length;i+=2)points.push([r[i],r[i+1]])
  const target=site.address===247?[1931.04,-2731.49]:[2134.83,-2981.53]
  const dist=([x,z]:XZ)=>Math.hypot(x-target[0],z-target[1])
  const corner=points.reduce((a,b)=>dist(a)<dist(b)?a:b)
  const fronts=[]
  for(let i=0;i<points.length;i++){
   const p=points[i],q=points[(i+1)%points.length],f=details.face(q,p)
   const front=p===corner||q===corner
   const kind=site.address===182?2:site.address===183&&Math.abs(f.dx)>.7?0:1
   quad([f.at(0,base),f.at(f.l,base),f.at(f.l,top),f.at(0,top)],f.l,top-base,site.tint,front?kind:0)
   if(front)fronts.push(f)
   f.trim(top-.12,.012,.221,.258,iron,'metal')
  }
  quad([...points].reverse().map(([x,z])=>[x,top,z]),1,1,0x807c71,0)
  return fronts
 }
 function finish(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('tint',new T.Float32BufferAttribute(shade,3))
  geo.setAttribute('finishType',new T.Float32BufferAttribute(surf,1))
  geo.computeVertexNormals()
  const mat=new T.ShaderMaterial({
   uniforms:k.palette.lights,
   vertexShader:`attribute vec3 tint;attribute float finishType;
    varying vec3 wp,wn,base;varying vec2 st;varying float skin;
    void main(){wp=position;wn=normal;base=tint;st=uv;skin=finishType;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fragmentShader:common+`
    varying vec3 wp,wn,base;varying vec2 st;varying float skin;
    void main(){
     vec3 c=base;
     vec2 px=fwidth(st);
     float fade=1.-smoothstep(.012,.141,max(px.x,px.y));
     if(skin>.5&&fade>.001){
      vec2 b=st/vec2(.209,.074);
      b.x+=.5*mod(floor(b.y),2.);
      vec2 edge=abs(fract(b)-.5);
      float joint=smoothstep(.407,.49,edge.y);
      if(skin<1.5){
       c*=1.+.247*fade*(hash(floor(b))-.5);
       joint=max(joint,smoothstep(.444,.498,edge.x));
       c=mix(c,vec3(.674,.604,.542),joint*.68*fade);
      }else{
       c*=1.-.227*smoothstep(.385,.498,abs(fract(st.y/.163)-.5))*fade;
      }
      c*=1.+.122*fade*(valueNoise(st*63.)-.5);
     }
     vec3 col=illuminate(c,wp,wn,1.,visibility(wp,wn));
     if(uDusk>0.)col+=lamplight(wp,max(0.,wp.y-18.))*base*vec3(.3,.21,.135);
     gl_FragColor=vec4(finish(col,wp),1.);
    }`
  })
  const shell=new T.Mesh(geo,mat)
  shell.name='Bedford · street walls';shell.layers.enable(1);k.group.add(shell)
 }
 return {shell,finish}
}

function escape(f:Front,x:number,y:number,h:number,count:number){
 const width=2.79
 for(let i=0;i<count;i++){
  const floor=y+i*h
  f.box(x,floor,.502,width,.094,.991,iron,'metal')
  f.box(x,floor+1.012,.984,width,.043,.053,iron,'metal')
  for(let j=0;j<=16;j++)f.box(x+width*(j/16-.5),floor+.49,.977,.024,.99,.028,iron,'metal')
  for(const s of sides){
   const u=x+s*width*.5
   f.box(u,floor+1.012,.498,.052,.05,1.023,iron,'metal')
   for(const v of [.08,.954])f.box(u,floor+.492,v,.053,.99,.053,iron,'metal')
   f.kit.beam(f.at(u,floor-.67,.018),f.at(u,floor,.834),.053,iron,'metal','box')
  }
  if(i===count-1)break
  const run=(i%2?1:-1)*2.174
  for(const v of [.27,.825])f.kit.beam(f.at(x-run/2,floor,v),f.at(x+run/2,floor+h,v),.071,iron,'metal','box')
  for(let j=1;j<=11;j++)f.box(x+run*(j/12-.5),floor+j*h/12,.544,.193,.046,.61,iron,'metal')
 }
 for(const s of sides)f.box(x+.867+s*.24,y-.704,.965,.043,1.482,.057,iron,'metal')
 for(let j=0;j<5;j++)f.box(x+.867,y-.3-j*.281,.965,.526,.038,.055,iron,'metal')
}
function tenement(f:Front,b:Block,site:Site,bedford:boolean){
 const k=f.kit,top=b[3],y=f.h(f.l/2),base=y+3.81
 const n=Math.max(3,Math.round(f.l/(bedford?2.137:2.466)))
 const cols=f.l/n,step=(top-.58-base)/(site.floors-1),rnd=random(b[0]+n)
 const sash=site.address===185?0xb3a596:0xd7cdba
 for(let i=0;i<n;i++){
  const x=(i+.5)*cols
  for(let j=0;j<site.floors-1;j++){
   const center=base+(j+.49)*step,w=Math.min(cols*.56,1.136),h=step*.573
   f.box(x,center,.039,w+.102,h+.133,.109,0x3a322f)
   const lamp=rnd()<.177,open=rnd()
   f.box(x,center,.107,w,h,.057,0x263a45,lamp?'dusk':'glass')
   if(open<.62)f.box(x,center+h*(.455-open*.43),.15,w-.1,h*(.09+open*.86),.037,open<.34?0x847764:0xb4aa98)
   f.box(x,center+.061,.155,w,.064,.059,sash)
   for(const s of sides)f.box(x+s*w*.5,center,.148,.059,h+.035,.06,sash)
   f.box(x,center-h*.5-.091,.146,w+.326,.152,.324,stone)
   f.box(x,center+h*.5+.156,.111,w+.272,.268,.256,site.address===185?0x8d5849:cream)
   if(rnd()<.16){
    f.box(x,center-h*.5+.233,.276,.711,.41,.356,aluminium,'metal')
    for(let m=0;m<4;m++)f.box(x,center-h*.5+.125+m*.066,.461,.537,.023,.048,iron)
   }
  }
 }
 const cap=site.address===185?0x483631:0x4b514b
 for(const [off,d,h,t,col] of [[.154,.163,.227,.375,cap],[.398,.14,.313,.279,cap],[.648,.108,.101,.222,iron]]){
  f.trim(top-off,d,h,t,col)
 }
 for(let i=0;i<n*3;i++)f.box(f.l*(i+.5)/(n*3),top-.397,.299,.174,.367,.207,cap)
 if(!bedford||site.address===185)escape(f,f.l/2,base+.39,step,site.floors-1)
 const awning=site.awning
 f.trim(base-.634,.179,1.099,.433,awning)
 f.trim(base-.051,.213,.139,.537,iron,'metal')
 f.trim(base-1.164,.227,.057,.499,aluminium,'metal')
 const panes=Math.max(4,Math.round(f.l/1.316)),w=f.l/panes
 for(let i=0;i<panes;i++){
  const x=(i+.5)*w,g=f.h(x),height=base-1.142-g,door=i===(bedford?1:panes-2)
  f.box(x,g+height*.5-.09,.061,w,height+.267,.164,iron)
  f.box(x,g+height*.5+.077,.165,w-.115,height-.207,.075,0x314049,'glass')
  f.box(x,base-1.691,.224,w,.074,.084,iron)
  f.box(x,base-1.319,.222,w-.253,.045,.042,0xf6dfaf,'dusk')
  if(door){
   f.box(x+w*.32,g+1.217,.277,.039,.658,.093,aluminium,'metal')
   f.box(x,g+.096,.255,w,.214,.133,aluminium,'metal')
  }else{
   f.box(x,g+.221,.224,w,.59,.147,awning)
   // Vary the lower glazing. A thin gold pinstripe on the dark green
   // storefront, small inset louvres, and the metal frame below the glass.
   if(site.address===185){
    for(const e of [.753,.802])f.box(x,g+e,.215,w-.129,.015,.024,0xb59a65,'metal')
    f.box(x,g+.219,.305,w-.144,.333,.045,0x1d302c)
    f.box(x,g+.216,.331,w-.213,.272,.025,awning)
   }else if(i%4===2){
    f.box(x,g+.651,.274,w*.853,.281,.046,0x424545)
    for(let j=0;j<5;j++)f.box(x,g+.554+j*.044,.309,w*.796,.019,.027,iron)
   }
  }
 }
 if(bedford){
  const sign=site.address===183?'Deli & Grill':String(site.address)
  k.text(f,f.l/2,base-.63,.418,site.address===183?4.819:1.109,.746,sign,'#f4eee1',null,site.address===183?'italic bold 136px Georgia':'bold 123px Georgia')
 }else{
  for(let j=0;j<2;j++){
   // Break the canopy before the transit globes on North 7th Street.
   const stair=site.address!==182&&j===1
   const x=f.l*(j+.5)*.5,edge=stair?.283:.984
   f.box(x,base-.862,edge*.5,f.l*.438,.128,edge,awning)
   f.box(x,base-.952,edge,f.l*.443,.273,.072,awning)
   f.box(x,base-1.097,edge+.012,f.l*.446,.035,.072,cream)
  }
 }
}
function commercial(f:Front,b:Block,site:Site,bedford:boolean){
 const old=site.address===247,top=b[3],g=f.h(f.l*.5)
 const n=old?bedford?3:4:4
 const span=(f.l-(old?1.8:.661))/n,k=f.kit
 for(const y of [top-.764,old?g+6.759:g+4.598])f.trim(y,.074,.169,.203,old?brick:0x543427)
 for(let i=0;i<n;i++){
  const x=f.l/2+(i-(n-1)/2)*span,w=span*(old?.802:.862)
  const h=old?3.086:3.261,y=top-h/2-(old?2.053:1.01)
  f.box(x,y,.046,w+.17,h+.167,.112,iron)
  f.box(x,y,.106,w,h,.068,0x253641,'glass')
  for(let j=1;j<(old?12:6);j++)f.box(x+w*(j/(old?12:6)-.5),y,.162,.044,h,.066,iron)
  for(let j=1;j<4;j++)f.box(x,y+h*(j/4-.5),.163,w,.038,.063,iron)
  const r=old?w*.447:w*.5,cap=g+(old?3.094:3.421)
  if(old){
   // Three deeply moulded arches facing Bedford and four on the return.
   for(let j=0;j<24;j++){
    const t=(j+.5)*Math.PI/24,dx=r*Math.cos(t),dy=r*Math.sin(t)
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),f.yaw)
     .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),t))
    k.put('box',...f.at(x+dx,cap+dy,.115),.217,(r+.124)*Math.PI/24,.179,brick,'matte',q)
    k.put('box',...f.at(x+dx*.952,cap+dy*.952,.149),.114,(r-.018)*Math.PI/24,.208,iron,'matte',q)
    const u=r*((j+.5)/12-1),v=Math.sqrt(r*r-u*u)
    f.box(x+u,cap+v*.5,.067,r/12+.003,v,.076,0x233944,'glass')
   }
   for(const j of [-1,0,1])f.box(x+j*r*.5,cap+(j?.417:.47)*r,.146,.075,r*(j?.847:.961),.104,iron)
  }
  const height=cap-f.h(x)
  f.box(x,cap-height/2-.141,.052,r*2,height+.321,.134,0x34444c,'glass')
  for(let j=-2;j<=2;j++)f.box(x+j*r*.49,cap-height/2-.047,.162,.078,height+.211,.103,iron)
  f.box(x,cap,.163,r*2,.142,.111,iron)
  f.box(x,cap-height+.137,.175,r*2,.343,.118,iron)
  if(bedford&&i===1){
   for(const j of sides)f.box(x+j*.102,g+1.379,.247,.05,.861,.083,aluminium,'metal')
   k.text(f,x+r*.746,g+.542,.222,.426,.214,old?'247':'180','#f0ebdd')
  }
 }
 if(!old){
  f.trim(g+3.963,.114,.969,.307,black)
  f.trim(g+3.516,.187,.044,.321,0x507ea6,'dusk')
 }
}
export function near(content:T.Group,x:number,z:number,range:number){
 const lod=new T.LOD()
 lod.position.set(x,15,z)
 content.position.copy(lod.position).negate()
 lod.addLevel(content,0);lod.addLevel(new T.Group(),touch?range*.74:range,.071)
 return lod
}
export function corners(materials:Finishes,height:HeightField,rows:Block[]){
 const k=new Kit(materials,height),facades=walls(k)
 const n7=new Kit(materials,height),n3=new Kit(materials,height)
 for(const b of rows){
  const site=sites.get(b[0])
  if(!site||!b[9])continue
  const detail=site.address===247?n3:n7
  for(const f of facades.shell(b,detail,site)){
   const bedford=Math.abs(f.dz)>.7
   if(site.floors>2)tenement(f,b,site,bedford)
   else commercial(f,b,site,bedford)
  }
 }
 facades.finish()
 k.group.add(near(n7.flush('Bedford · North 7th'),2135,-2982,212),near(n3.flush('247 Bedford · arches'),1960,-2731,191))
 return k.flush('Bedford · corner buildings')
}
