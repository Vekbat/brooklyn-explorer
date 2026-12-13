// Concord between Duffield and Gold. Surface fits, date limits and sources
// are in docs/CONCORD.md. XZ pairs follow the city pack in local metres.
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Kit,type Front,type Finishes,type V,type XZ,random} from './kit'
import {common} from './light'

// Number, BIN, corner at viewer's left, front and back roof surfaces,
// nominal depth, wall, trim, window frame, entrance and roof membrane.
type House=[number,number,number,number,number,number,number,number,number,number,number]
const houses:House[]=[
 [184,3325929,0,20.85,20.44,11,0xe9da9e,0x948671,0x524c41,0x344e46,0xc6bca5],
 [186,3000234,0,19.22,18.47,10.4,0x914831,0x866957,0x493a30,0x832722,0xbcb5a4],
 [188,3000235,0,19.13,18.33,10.4,0x79899e,0x403836,0x302e32,0x272428,0xc2bab1],
 [190,3000236,0,19.05,18.32,10.4,0x637349,0xd0c4a6,0x343831,0xe0d8bf,0x665e56],
 [192,3000237,0,19.32,18.71,19.2,0x9d4c32,0x887162,0x514437,0x792720,0x635c54],
 [194,3000238,2,23.96,22.59,19.1,0x9b4d37,0xe8dcc1,0xe2d6c1,0x34433a,0xd2cbb8],
 [185,3000200,3,15.58,15.51,30,0x944431,0x8b6552,0x4d493f,0x552b23,0x544f4a],
 [193,3000199,0,19.48,19.39,23.2,0xa34e34,0x816c5f,0x695b4c,0x394450,0x918982]
]
export const concordBins=new Set(houses.map(s=>s[1]))
const iron=0x252422,dark=0x252729,bronze=0xb1945e,steel=0x85817b,stone=0x9b9081
const relief=13.33
const mix=T.MathUtils.lerp
const shade=(c:number,v:number)=>new T.Color().setHex(c,T.NoColorSpace).multiplyScalar(v).getHex(T.NoColorSpace)
const pairs=(r:number[])=>Array.from({length:r.length/2},(_,i)=>[r[2*i],r[2*i+1]] as XZ)
const prev=(r:XZ[],i:number)=>r[(i+r.length-1)%r.length]
// The 194 lot has a short, one-storey east lean-to and a four-storey main
// storefront building. Carry the line of the inset back to the rear edge.
function partition(r:XZ[]){
 const a=r[0],b=r[5],t=(r[3][0]+(r[0][0]-r[1][0])-a[0])/(b[0]-a[0])
 const join:XZ=[mix(a[0],b[0],t),mix(a[1],b[1],t)]
 return {tall:[r[0],r[1],r[2],r[3],join],short:[join,r[3],r[4],r[5]]}
}
export function adjustConcord(rows:Block[]){
 for(const [no,id,ix,eave] of houses){
  const b=rows.find(r=>r[0]===id&&r[9])
  if(!b)throw Error('Review missing Concord Street shell '+id)
  const r=pairs(b[7][0]),a=r[ix],v=prev(r,ix)
  if(!a||Math.abs(v[1]-a[1])>1||Math.abs(v[0]-a[0])<5||no===194&&r.length!==6)throw Error('Review revised Concord Street profile '+id)
  // The lot label groups both industrial shells under 185. City address
  // points and the two DOB filings distinguish the Gold Street corner.
  if(no===193)b[8]='193 CONCORD STREET'
  b[3]=eave+(no===194?.29:.21)
  if(no!==194)continue
  if(!rows.some(p=>p[0]===id&&!p[9]))rows.push([id,b[1],relief,b[3],3,b[5],0,[partition(r).tall.flat()],'',0])
  b[3]=relief
 }
}
const vertex=/*glsl*/`
 attribute vec3 pigment;
 attribute float typeId;
 varying vec3 wp,wn,col;
 varying vec2 st;
 varying float kind;
 void main(){
  wp=position;wn=normal;st=uv;col=pigment;kind=typeId;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`
const fragment=common+/*glsl*/`
 uniform sampler2D brick,brickN;
 uniform samplerCube envTex;
 uniform vec3 probeCenter;
 uniform float reflectOn;
 varying vec3 wp,wn,col;
 varying vec2 st;
 varying float kind;
 float stripe(float x,float width,float a){return 1.-smoothstep(width-a,width+a,abs(x));}
 void main(){
  vec3 c=col,n=normalize(wn),dir=normalize(cameraPosition-wp);
  float vis=visibility(wp,n),dist=distance(wp,cameraPosition);
  float detail=1.-smoothstep(63.,161.,dist);
  float mode=floor(kind+.5);
  float aa=max(.00045,length(fwidth(st))*.33);
  float crisp=1.-smoothstep(.006,.044,aa);
  float patina=valueNoise(st*vec2(2.76,.729));
  float grain=valueNoise(st*51.);
  if(mode==6.){
   // Alternating warm blinds and dim interiors just behind the street glass.
   float gaze=max(.23,dot(dir,n));
   vec2 tilt=vec2(dot(dir,vec3(n.z,0.,-n.x)),dir.y)/gaze;
   vec2 back=st-tilt*.26;
   float folded=.5+.5*sin(43.*back.x+.23*sin(back.y*4.));
   float blind=stripe(fract(back.y*24.)-.52,.073,min(aa*22.,.48));
   c*=.909+.16*folded+.069*patina-blind*.207*crisp;
   vec3 r=reflect(-dir,n);
   vec3 reflected=skyColor(r)*vec3(.71,.77,.82);
   if(reflectOn>.5&&probe<.5&&dist<205.){
    vec3 loc=wp-probeCenter;
    reflected=mix(reflected,textureCube(envTex,normalize(r+loc/max(30.,length(loc)*1.72)),.39).rgb,detail);
   }
   float spec=pow(1.-max(.0,dot(dir,n)),4.);
   c=mix(illuminate(c,wp,n,.72,vis),reflected,min(.946,.491-.206*step(.44,c.r)+spec*.533));
   c+=vec3(1.,.894,.77)*.41*vis*pow(sat(dot(r,sun)),189.);
   gl_FragColor=vec4(finish(c,wp),1.);return;
  }
  float ao=.976;
  if(mode==0.||mode==1.){
   // Fired brick and painted brick. Align actual running bond to each wall.
   vec2 uv=st/vec2(1.39,-1.54);
   float raw=mode==0.?1.:.394;
   vec2 bond=st/vec2(.207,.074);
   bond.x+=.5*mod(floor(bond.y),2.);
   vec2 s=min(fract(bond),1.-fract(bond))*vec2(.207,.074);
   float joint=1.-smoothstep(.002-aa,.005+aa,min(s.x,s.y));
   float faded=dot(texture2D(brick,uv).rgb,vec3(.3,.5,.2));
   vec3 b=texture2D(brickN,uv).rgb*2.-1.;
   n=normalize(n+(vec3(n.z,0.,-n.x)*b.x+vec3(0.,b.y,0.))*.29*raw*detail);
   c*=1.+detail*((faded-.43)*raw*.982+.163*(hash(floor(bond))-.5)*crisp+.114*(patina-.5)+.132*(grain-.5));
   c=mix(c,vec3(.637,.561,.506),joint*.74*raw*crisp);
   float chalk=smoothstep(.794,.946,patina*.66+valueNoise(st*.56)*.339+.178*(grain-.5));
   c=mix(c,vec3(.776,.751,.712),chalk*raw*detail*.38);
  }else if(mode==2.||mode==7.){
   bool siding=mode==2.;
   float v=siding?st.y/.122:st.x/.194;
   float t=fract(v);
   float join=stripe(min(t,1.-t),.046,min(aa*7.,.478));
   c*=1.+detail*((hash(vec2(floor(v),29.3))-.5)*.054+(grain-.5)*.075+(patina-.5)*.064);
   c*=1.+detail*(.061*(t-.5)-join*.374+.086*stripe(t-.895,.038,.066));
  }else if(mode==3.){
   vec2 s=st/vec2(1.045,7.6);
   float weld=stripe(fract(s.x)-.5,.024,aa);
   c*=1.+detail*((hash(floor(s))-.5)*.127+(patina-.5)*.224+.114*(grain-.5)-weld*.256);
   c+=.049*pow(1.-max(dot(n,dir),0.),2.);
  }else if(mode==4.){
   // Interlocking rolled steel slats with oxidation along their lower edges.
   float v=st.y/.087;
   float seam=stripe(fract(v)-.5,.076,min(aa*9.,.477));
   float ridges=sin(v*6.2831853);
   c*=1.+detail*(.12*(patina-.5)+.117*(grain-.5)+.033*(hash(vec2(4.5,floor(v)))-.5));
   c*=1.+crisp*(-seam*.314+.116*ridges);
   vec3 rusty=vec3(.316,.247,.191);
   c=mix(c,rusty,smoothstep(.55,.97,patina+.13*grain)*.51*detail);
   n=normalize(n+vec3(0.,.128*ridges*crisp,0.));
  }else{
   c*=1.+detail*(.099*(patina-.5)+.105*(grain-.5));
  }
  if(mode!=3.)ao*=.744+.256*smoothstep(9.22,11.23,wp.y);
  gl_FragColor=vec4(finish(illuminate(c,wp,n,ao,vis),wp),1.);
 }`
class Skin{
 pos:number[]=[];uv:number[]=[];type:number[]=[];rgb:number[]=[]
 tri(a:V,b:V,c:V,color:number,mode:number){
  const value=new T.Color().setHex(color,T.NoColorSpace)
  const east=Math.abs(a[0]-b[0])+Math.abs(a[0]-c[0])>=Math.abs(a[2]-b[2])+Math.abs(a[2]-c[2])
  for(const [x,y,z] of [a,b,c]){
   this.pos.push(x,y,z);this.rgb.push(value.r,value.g,value.b);this.type.push(mode)
   if(mode===3)this.uv.push(.999*x+.046*z,.999*z-.046*x)
   else this.uv.push(east?x:z,y)
  }
 }
 panel(f:Front,x:number,y:number,d:number,w:number,h:number,c:number,mode:number){
  if(w<=0||h<=0)return
  const a=f.at(x-w/2,y-h/2,d),b=f.at(x+w/2,y-h/2,d),e=f.at(x+w/2,y+h/2,d),v=f.at(x-w/2,y+h/2,d)
  this.tri(a,b,e,c,mode);this.tri(a,e,v,c,mode)
 }
 mesh(m:Finishes){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setAttribute('pigment',new T.Float32BufferAttribute(this.rgb,3))
  g.setAttribute('typeId',new T.Float32BufferAttribute(this.type,1))
  g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:m.lights}))
  mesh.layers.enable(1);mesh.name='Concord Street · exposed masonry, roof planes and glazing'
  return mesh
 }
}

type View={f:Front,g:Front,s:Skin,p:House,t:number,h:number}
function mass(k:Kit,s:Skin,p:House,r:XZ[],front:Front,short=false){
 const [n,,,eave,back,length,material,,,,membrane]=p
 const profile=([x,z]:XZ)=>{
  const d=(x-front.a[0])*front.dz-(z-front.a[1])*front.dx
  return short?relief:mix(eave,back,Math.min(1,Math.max(0,d/length)))
 }
 const poly=r.map(([x,z])=>new T.Vector2(x,z))
 const point=(i:number):V=>[r[i][0],profile(r[i]),r[i][1]]
 for(const [a,b,c] of T.ShapeUtils.triangulateShape(poly,[]))s.tri(point(a),point(c),point(b),short?0x54534c:membrane,3)
 for(let i=0;i<r.length;i++){
  const a=r[i],b=prev(r,i),f=k.face(a,b)
  const left=profile(a),right=profile(b),street=a===front.a&&b===front.b
  const base=7.95
  const pigment=short?0x8a7663:street||n===193?material:n===184?0xb99f78:n===194?0x965541:0x8e5945
  const finish=n===184?2:!short&&street&&(n===188||n===190)?1:0
  s.tri(f.at(0,base),f.at(f.l,base),f.at(f.l,right),pigment,finish)
  s.tri(f.at(0,base),f.at(f.l,right),f.at(0,left),pigment,finish)
  if(!street&&f.l>1){
   k.beam(f.at(0,left+.032,-.016),f.at(f.l,right+.032,-.016),.128,0x6d655d,'metal','box',.164)
  }
 }
}
// A plain parapet and stepped arms on the industrial roofs. Dark tar seams
// and vents follow large discontinuities in the March 2024 orthophoto.
function roof(v:View){
 const {p,f,g}=v,[n,,,eave,back,length]=p
 const ducts:Record<number,number[][]>={
  184:[[4.1,4.25,.43,.51,.26]],
  186:[[4.32,5.42,.89,1.23,.33],[1.49,4.68,.95,1.05,.23]],
  188:[[3.17,3.62,.67,1.27,.13]],
  190:[[3.16,5.02,.47,.7,.27]],
  192:[[1.6,4.35,.92,.82,.24],[.99,8.54,.63,1.42,.28],[.87,10.78,.78,1.41,.21]],
  194:[[4.16,2.12,.55,.84,.14],[3.74,8.66,.86,1.13,.24]],
  185:[[5.48,15.33,1.12,1.31,.53],[7.56,21.74,1.48,1.72,.36],[10.32,10.24,.94,1.53,.31]],
  193:[[1.75,7.07,1.78,2.12,.72],[3.19,17.96,1.05,1.43,.23],[8.81,3.76,.59,1.22,.27]]
 }
 for(const [x,d,w,l,height] of ducts[n]){
  const y=mix(eave,back,d/length)
  f.box(x,y+.043,-d,w+.23,.16,l+.23,0x4f4943)
  f.box(x,y+.083+height*.5,-d,w,height,l,0x91897e,'metal')
  g.box(x,y+.089+height,-d,w+.029,.073,l+.045,0xafa79a,'metal')
  for(let i=0;i<6;i++)g.box(x,y+.097+height*(i+.4)/7,-d+l/2,w*.82,.027,.023,0x514d48,'metal')
 }
 if(n===193){
  for(const [x,w] of [[2.29,4.42],[11.48,8.36]]){
   f.box(x,eave-.006,-11.7,w,.041,22.31,0xaaa198)
   for(let j=0;j<w;j++)g.box(x-w/2+.33+j,eave+.021,-11.7,.032,.033,22.35,0x605951)
  }
  for(const z of [-.22,-22.92]){
   for(let i=0;i<=9;i++)g.box(.16+(f.l-.32)*i/9,eave+.437,z,.042,.936,.042,iron,'metal')
   for(const y of [.17,.87])g.box(f.l*.5,eave+y,z,f.l-.31,.039,.036,iron,'metal')
  }
  for(const x of [.16,f.l-.16]){
   for(let i=1;i<11;i++)g.box(x,eave+.409,-i*2.062,.041,.92,.041,iron,'metal')
   for(const y of [.17,.87])g.box(x,eave+y,-11.57,.039,.04,22.73,iron,'metal')
  }
 }
 if(n===185){
  for(const [i,d] of [[0,.58],[1,6.72],[2,10.23],[3,15.62],[4,26.73]]){
   const x=i%2===0?f.l-.512:1
   g.tube(x,mix(eave,back,d/length),-d,.135,.33,steel,'metal','rod')
   g.tube(x,mix(eave,back,d/length)+.29,-d,.243,.09,iron,'metal','rod')
  }
 }
}
function cap(v:View){
 const {f,g,p,t}=v,n=p[0]
 const industrial=n===185||n===193
 const crown=n===194||n===184?0x364035:n===188?0x393631:n===190?0xc5bb9d:n===192?0x694d39:0x815141
 const brick=p[6],paint=n===194?0x524c43:crown
 f.trim(t+.037,.009,.164,.242,industrial?0x504b44:paint,'metal')
 if(industrial)return
 const band=n===194?.75:n===184?.473:n===188?.37:.209
 f.trim(t-band*.49,.067,band,.17,crown)
 f.trim(t-.031,.144,.122,.396,paint,'metal')
 g.trim(t-.119,.158,.046,.317,shade(crown,1.23))
 g.trim(t-.167,.11,.053,.264,shade(crown,.82))
 g.trim(t-band-.019,.073,.071,.218,shade(crown,1.17))
 if(n===186){
  for(let i=0;i<3;i++)g.box((i+.5)*f.l/3,t-.401,.026,.245,.134,.047,0xa4856e)
  return
 }
 const count=n===194?33:Math.round(f.l/.155)
 for(let i=0;i<count;i++)g.box((i+.5)*f.l/count,t-.212,.189,.079,.115,.121,paint)
 if(n===194||n===184){
  const cols=n===194?4:3
  for(let i=0;i<=cols;i++){
   const x=.151+i*(f.l-.302)/cols
   g.box(x,t-.409,.196,.162,.611,.166,shade(paint,1.12))
   g.box(x,t-.282,.251,.177,.287,.161,paint)
   g.box(x,t-.591,.234,.198,.095,.145,shade(paint,1.16))
   if(i===cols||n!==194)continue
   const w=(f.l-.302)/cols
   g.box(x+w*.5,t-.486,.166,w-.346,.284,.062,shade(paint,.83))
   g.box(x+w*.5,t-.484,.201,w-.462,.204,.034,shade(paint,1.09))
  }
 }
 if(n===188)f.trim(t-.519,.014,.236,.048,shade(brick,1.22))
}
// Street-side wood and steel. The base batch contains all the panes and deep
// jambs. Fine dividers, guards and air conditioners leave at the near cutoff.
function sash(v:View,x:number,y:number,w:number,h:number,j:number,ground=false,service=false){
 const {p,f,g,s}=v,[n,,,,,,,trim,frame]=p
 const randomShade=random(n*157+j*357+11)
 const light=randomShade()
 const lintel=n===194?.165:n===188?.141:.101
 const casement=service?.061:n===184?.082:.061
 const out=service?.102:n===194?.151:.136
 const color=service?0x73685c:trim
 const sashColor=service?(n===194?0x73503d:0x574b3e):frame
 const curtain=service?0x252729:light>.73?0xc5b79f:light>.54?0x687582:light>.33?0x43464b:0x20242a
 s.panel(f,x,y,.017,w+.154,h+.146,0x16191a,5)
 s.panel(f,x,y,.025,w,h,curtain,6)
 for(const side of [-1,1]){
  f.box(x+side*(w/2+.033),y,.059,casement,h+.1,.137,sashColor)
  f.box(x,y+side*(h/2+.021),.049,w+.094,.062,.105,sashColor)
  g.box(x+side*(w/2-.015),y,.059,.038,h,.078,shade(sashColor,1.15))
  if(n===184)g.box(x+side*(w/2+.096),y,.109,.072,h+.121,.096,color)
 }
 const split=service?3:2
 for(let a=1;a<split;a++)f.box(x,y+h*(a/split-.5),.057,w,.052,.061,sashColor)
 if(!service){
  f.box(x,y+h/2+.089,out*.5,w+.272,lintel,out+.063,color)
  f.box(x,y-h/2-.073,out*.5,w+.192,.09,out+.067,color)
  if(n===194||n===184||n===188){
   g.box(x,y+h/2+.089+lintel*.59,out*.54,w+.316,.052,out+.132,shade(color,1.12))
   g.box(x,y-h/2-.063,out*.62,w+.196,.039,out+.112,shade(color,1.07))
  }
 }
 if(n===194&&!service)for(const sign of [-1,1]){
  g.box(x+w*sign/6,y+h*.25,.054,.013,h*.5,.024,frame)
  g.box(x,y+h*.262,.055,w,.016,.027,frame)
 }
 if(ground){
  const height=n===184?h*.72:h+.114
  for(let a=0;a<8;a++)g.box(x-w*.465+a*w*.133,y-h*.5+height/2,.202,.022,height,.021,iron,'metal')
  for(const h0 of [.02,.52,.964])g.box(x,y-h*.5+height*h0,.194,w+.158,.033,.04,iron,'metal')
  if(n===188||n===190){
   g.box(x,y-h*.5+.138,.239,w+.061,.263,.244,0x433930)
   g.box(x,y-h*.5+.259,.239,w+.101,.053,.277,iron)
   for(const i of [-1,0,1])g.kit.shrub(...g.at(x+i*w*.304,y-h*.5+.327,.242),w*.42,.234,.247,0x53612f,0)
  }
 }
 if(!ground&&!service&&(n===186&&j%3===2||n===194&&j===0)){
  g.box(x,y-h/2+.028,.153,.691,.321,.298,0x9f9a8d,'metal')
  for(let a=0;a<5;a++)g.box(x,y-h/2-.076+a*.044,.307,.552,.026,.028,0x544e45,'metal')
 }
}

function threshold(v:View,x:number,width:number,rise:number,rail=false){
 const {f,g}=v,grade=f.h(x,.14),n=Math.max(1,Math.round(rise/.162)),run=.281
 const y=grade+rise
 for(let i=0;i<n;i++){
  const h=y-rise*i/n,d=.249+i*run
  const base=f.h(x,d)-.087
  f.box(x,(base+h)*.5,d,width+.263,h-base,.317,stone)
  g.box(x,h-.021,d+.026,width+.289,.054,.351,shade(stone,1.17))
 }
 if(rail)for(const side of [-1,1]){
  const u=x+side*(width*.5+.12)
  for(let j=0;j<n;j++){
   const y0=y-rise*j/n,d=.224+j*run
   g.box(u,y0+.442,d,.039,.916,.037,iron,'metal')
  }
  for(const z of [.501,.882])g.kit.beam(g.at(u,y+z,.168),g.at(u,y-rise*(n-1)/n+z,.253+run*(n-1)),.046,iron,'metal','box',.053)
 }
 return y
}
function door(v:View,x:number,y:number,w:number,h:number,color:number,glass=false){
 const {f,g,s}=v
 const double=w>1.237,count=double?2:1
 s.panel(f,x,y+h*.5,.013,w+.215,h+.157,0x282421,5)
 for(const side of [-1,1]){
  f.box(x+side*(w+.097)/2,y+h/2,.097,.136,h+.134,.201,shade(color,.84))
  g.box(x+side*(w+.172)/2,y+h/2,.18,.066,h+.127,.099,shade(color,1.19))
 }
 f.box(x,y+h+.061,.112,w+.295,.138,.224,shade(color,.88))
 for(let j=0;j<count;j++){
  const ww=w/count-(double?.017:0),u=x+((j+.5)/count-.5)*w
  f.box(u,y+h*.5,.052,ww,h-.027,.055,color)
  for(const [z,b] of [[.209,.263],[.66,.5]]){
   g.box(u,y+h*z,.083,ww*.737,h*b,.032,shade(color,.73))
   if(glass&&z>.5)s.panel(f,u,y+h*z,.104,ww*.634,h*(b-.037),0x796958,6)
   else g.box(u,y+h*z,.109,ww*.623,h*(b-.061),.04,shade(color,1.137))
  }
  const handle=u+(j===0?1:-1)*(ww*.381)
  g.box(handle,y+.995,.123,.077,.33,.044,shade(bronze,.68),'metal')
  g.box(handle,y+.983,.165,.035,.216,.073,bronze,'metal')
 }
 g.box(x,y+.742,.143,.258,.057,.028,0x9a815d,'metal')
}
function home(v:View){
 const {f,g,p,s,h,t}=v,[n,,,,,,brick,trim,,join]=p
 const yellow=n===184,base=yellow?h+3.873:h+3.139
 const pitch=(t-.403-base)/2
 const w=yellow?1.031:n===186?1.118:.946
 const cols=[.169,.5,.833].map(i=>i*f.l)
 const trimTop=t-.227
 if(n===186){
  s.panel(f,f.l*.5,(base+8.7)/2,.007,f.l,base-8.7,0x776254,5)
  f.trim(base-.027,.056,.114,.129,0x9a806b)
 }
 if(n===188||n===190)f.trim(base+.021,.079,.201,.166,n===188?0x302725:0x96856a)
 if(yellow){
  for(const u of [.07,f.l-.07])f.box(u,(h+trimTop)/2,.067,.146,trimTop-h,.128,shade(trim,1.4))
  f.trim(h+.49,.061,.243,.126,0x9b885e)
 }
 for(const row of [0,1]){
  const mid=base+(row+.46)*pitch
  for(const [i,cx] of cols.entries())sash(v,cx,mid,w,Math.min(1.888,pitch*.615),i+row*3)
 }
 for(const [i,cx] of cols.entries()){
  if(i===(yellow?2:0))continue
  sash(v,cx,h+(yellow?1.98:1.638),w,yellow?2.061:1.623,7+i,true)
 }
 const x=cols[yellow?2:0],width=yellow?1.451:1.105
 const entry=threshold(v,x,width,yellow?.682:n===192?.213:n===188?.298:.153,yellow)
 door(v,x,entry,width,yellow?2.217:2.117,join)
 const upper=entry+(yellow?2.218:2.115),top=base-.199
 s.panel(f,x,(upper+top)/2,.082,width,top-upper,0x62564b,6)
 for(const sgn of [-1,1])g.box(x+sgn*(width+.103)/2,(upper+top)/2,.125,.145,top-upper,.166,join)
 f.box(x,top,.116,width+.362,.118,.236,join)
 g.box(x,top+.086,.138,width+.457,.067,.29,shade(join,1.2))
 for(let i=0;i<7;i++)g.box(x+width*((i+.5)/7-.5),upper+.157,.156,.07,.089,.057,shade(join,1.178))
 const lamp=yellow?x-1.043:x+.929
 g.box(lamp,h+2.239,.103,.137,.275,.26,iron,'metal')
 g.box(lamp,h+2.234,.171,.117,.212,.196,0xedd5a4)
 f.box(lamp,h+1.528,.077,.119,.137,.075,bronze,'metal')
 g.box(x,h+.056,.189,width+.208,.085,.381,shade(brick,.48))
}
function escape(v:View,belt:number,pitch:number){
 const {f,g}=v,x=f.l*.5
 const stairWidth=3.52,a=x-stairWidth/2,b=x+stairWidth/2
 const beam=(u:number,y:number,d:number,U:number,Y:number,D:number,size=.027)=>{
  g.kit.beam(g.at(u,y,d),g.at(U,Y,D),size,iron,'metal','box',size)
 }
 for(let i=0;i<3;i++){
  const y=belt+i*pitch+.155
  f.box(x,y,.706,stairWidth,.088,1.16,iron,'metal')
  f.box(x,y+.839,1.289,stairWidth,.048,.046,iron,'metal')
  g.box(x,y+.213,1.289,stairWidth,.039,.047,iron,'metal')
  for(let j=0;j<=22;j++){
   const u=a+stairWidth*j/22
   if(i===0&&u<a+.71)continue
   g.box(u,y+.424,1.29,.025,.85,.024,iron,'metal')
  }
  for(const u of [a,a+.685,b-.722,b]){
   beam(u,y-.652,.1,u,y-.036,1.137,.048)
   if(u!==a&&u!==b)continue
   f.box(u,y+.434,.737,.043,.861,.046,iron,'metal')
   g.box(u,y+.836,.696,.043,.047,1.182,iron,'metal')
   for(let j=0;j<8;j++)g.box(u,y+.418,.238+j*.141,.02,.825,.019,iron,'metal')
  }
  if(i!==2){
   const from=a+.686,to=b-.637
   for(const d of [.528,1.159]){
    beam(from,y,d,to,y+pitch,d,.049)
    beam(from,y+.822,d,to,y+pitch+.82,d,.036)
   }
   for(let j=1;j<16;j++){
    const u=mix(from,to,j/16),level=y+pitch*j/16
    f.box(u,level,.847,.195,.053,.653,iron,'metal')
    if(j%2===0)g.box(u,level+.42,1.143,.023,.823,.023,iron,'metal')
   }
  }
 }
 for(const u of [a,a+.548])f.box(u,belt+pitch*1.49+.637,1.304,.048,pitch*3+.58,.048,iron,'metal')
 for(let j=0;j<33;j++)g.box(a+.274,belt+.369+j*.289,1.306,.56,.024,.025,iron,'metal')
}
function shop(v:View){
 const {f,g,p,h,t,s}=v
 const green=0x33453a,light=0x546251,belt=h+4.031,pitch=(t-.792-belt)/3
 // Four bays, paired dark entries, two stacked transom bands, recessed panels.
 s.panel(f,f.l*.5,(belt+8.13)/2,.014,f.l,belt-8.13,green,5)
 const xs=[.114,1.47,2.701,4.361,f.l-.136]
 const y=h+.257
 for(let i=0;i<4;i++){
  const x=(xs[i]+xs[i+1])/2,w=xs[i+1]-xs[i]-.166
  if(i<2){
   const grade=threshold(v,x,w-.101,i===0?.25:.318)
   door(v,x,grade,w-.124,2.232,green,i===0)
  }else{
   f.box(x,y+.382,.092,w,.696,.154,green)
   g.box(x,y+.384,.173,w-.163,.53,.041,light)
   g.box(x,y+.378,.203,w-.234,.426,.028,shade(green,.771))
   s.panel(f,x,y+1.419,.072,w,1.351,i===2?0x63594b:0x494d45,6)
   f.box(x,y+.784,.17,w+.071,.096,.238,light)
   f.box(x,y+2.198,.162,w+.072,.137,.216,green)
   if(i===2){
    g.box(x,y+.72,.267,w,.154,.281,light)
    for(let q=0;q<9;q++)g.box(x+w*(q-4)*.104,y+.842,.266,.114,.108,.136,q%3===1?0x704633:0x503b2d)
   }
  }
  s.panel(f,x,h+2.877,.083,w,.578,i===1?0x453f37:0x998560,6)
  g.box(x,h+3.169,.186,w,.055,.116,light)
  g.box(x,h+3.497,.123,w,.287,.065,shade(iron,1.194))
  g.box(x,h+3.491,.167,w-.126,.199,.052,light)
  if(i===1){
   g.box(x,h+2.853,.189,.684,.388,.177,0xb3a99b,'metal')
   for(let s=0;s<9;s++)g.box(x,h+2.738+s*.028,.278,.549,.017,.016,0x685e52,'metal')
  }
 }
 for(const x of xs){
  f.box(x,(h+belt)/2,.152,.184,belt-h+.317,.216,green)
  g.box(x,h+1.732,.277,.089,2.925,.044,light)
  for(const u of [.11,.413,2.618,3.165])g.box(x,h+u,.196,.23,.086,.257,shade(green,1.266))
  g.box(x,h+1.797,.31,.044,.112,.02,bronze,'metal')
 }
 f.trim(h+3.789,.173,.123,.374,green)
 f.trim(belt-.063,.097,.138,.297,light)
 for(let i=0;i<49;i++)g.box((i+.5)*f.l/49,h+3.702,.248,.084,.092,.121,light)
 for(let row=0;row<3;row++)for(let i=0;i<4;i++){
  const x=f.l*(i+.5)/4
  sash(v,x,belt+(row+.496)*pitch,.876,Math.min(1.927,pitch*.617),row*4+i)
 }
 escape(v,belt,pitch)
}

function shutter(v:View,x:number,w:number,y:number,color:number){
 const {f,g,s}=v
 const bottom=Math.min(f.h(x-w*.5),f.h(x+w*.5))-.129,h=y-bottom
 s.panel(f,x,bottom+h*.5,.014,w+.218,h+.286,0x241e1c,5)
 s.panel(f,x,bottom+h*.5,.041,w-.02,h,color,4)
 for(const side of [-1,1]){
  f.box(x+side*(w*.5+.061),bottom+h*.5,.079,.139,h+.156,.165,0x453a30,'metal')
  g.box(x+side*(w*.5+.029),bottom+h*.5,.179,.039,h+.15,.089,iron,'metal')
 }
 f.box(x,y+.019,.127,w+.215,.159,.265,0x453930,'metal')
 g.box(x,y+.032,.286,w+.255,.053,.081,0x574639,'metal')
 const k=f.h(x)
 g.box(x,k+.086,.086,w,.079,.132,iron,'metal')
 for(const u of [-1,1])g.box(x+u*w*.345,k+.252,.097,.238,.043,.092,steel,'metal')
}
function warehouse(v:View,r:XZ[]){
 const {f,g,p,t,h,s}=v
 if(p[0]===185){
  const head=t-1.103
  shutter(v,7.139,8.878,head,0xa8a598)
  shutter(v,1.314,1.023,head-.906,0x817f75)
  s.panel(f,1.314,head-.408,.058,.994,.726,0xd6d0c5,5)
  door(v,12.633,threshold(v,12.633,.962,.179),.866,2.255,0x5c3027)
  f.box(13.976,h+2.113,.068,1.014,1.517,.147,0x786d5b,'metal')
  for(const a of [-.493,0,.493])g.box(13.976+a,h+2.113,.155,.041,1.56,.056,0x4d463c,'metal')
  g.box(13.976,h+3.269,.059,1.113,.545,.146,0x2c425b)
  f.trim(t-.445,.165,1.108,.318,0x263e59)
  for(const u of [-.978,.07])g.trim(t+u,.283,.037,.137,0xb2aaa0,'metal')
  // The metal address band survives as historical context. No trade logo,
  // phone number, sale offer or current occupancy is assumed by this model.
  for(const u of [1.438,5.236,9.283,14.868])g.box(u,t-.447,.331,.034,1.026,.025,0x172839,'metal')
  g.kit.text(g,12.58,t-.307,.336,4.26,.469,'185 CONCORD STREET','#e0dfdb',null,'bold 102px Arial')
  for(const u of [2.421,7.47,11.928]){
   g.kit.beam(g.at(u,t+.089,-.92),g.at(u,t+.541,-.074),.064,iron,'metal','box')
   g.kit.beam(g.at(u,t+.541,-.074),g.at(u,t-.141,.23),.048,iron,'metal','box')
  }
  return
 }
 for(const [i,cx] of [3.711,9.404,14.478].entries())shutter(v,cx,i===2?4.135:5.036,h+4.601,i===1?0x90867c:0x7b7771)
 door(v,.594,threshold(v,.594,.777,.09),.75,2.136,0x56534c)
 for(let j=0;j<6;j++)sash(v,(j+.5)*f.l/6,t-2.228,.97,1.43,j,false,true)
 // The blue canopy has a curved nose and two dark seams at each structural bay.
 const top=h+5.679
 f.box(f.l/2,top-.461,.604,f.l-.556,.962,1.331,0x20386a)
 for(let j=0;j<6;j++){
  const t=(j+.5)*Math.PI/12
  const q=new T.Quaternion().setFromEuler(new T.Euler(t,g.yaw,0,'YXZ'))
  g.kit.put('box',...g.at(f.l/2,top-.512+.554*Math.cos(t),1.037+.537*Math.sin(t)),f.l-.537,.064,.167,0x284580,'matte',q)
 }
 f.box(f.l/2,top-.726,1.451,f.l-.523,.473,.229,0x213d76)
 f.box(f.l/2,top-.982,1.46,f.l-.519,.085,.221,0x182b43)
 for(let q=0;q<=3;q++){
  const a=.433+(f.l-.866)*q/3
  g.box(a,top-.735,1.56,.055,.476,.067,0x1b315c)
  g.kit.beam(g.at(a,top-1.627,.113),g.at(a,top-.963,1.213),.074,iron,'metal','box')
 }
 const right=f.kit.face(r[3],r[2]),detail=g.kit.face(r[3],r[2])
 const side={...v,f:right,g:detail}
 for(let j=0;j<7;j++)sash(side,(j+.5)*right.l/7,t-2.188,1.132,1.44,j,false,true)
 for(const u of [6.15,10.76,15.37,19.98])sash(side,u,t-6.643,1.451,1.492,0,false,true)
 door(side,2.227,threshold(side,2.227,1.018,.162),1.025,2.288,0x4d4b4a)
 for(const u of [.633,17.59,right.l-.47]){
  const grade=right.h(u)
  detail.tube(u,grade,.116,.126,t-grade,0x605246,'metal','rod')
  for(let j=0;j<4;j++)detail.box(u,grade+.356+2.32*j,.107,.194,.047,.185,0x382e28,'metal')
 }
 right.trim(t-.067,.038,.165,.209,0x6c5040)
}
function leanTo(v:View,short:XZ[]){
 const {f,g,s}=v
 const panel=f.kit.face(short[2],short[1])
 const detail=g.kit.face(short[2],short[1])
 const bottom=Math.min(panel.h(0),panel.h(panel.l))-.115
 const h=relief-bottom
 s.panel(panel,panel.l/2,bottom+h/2,.041,panel.l,h,0xb3a498,7)
 panel.trim(relief-.029,.066,.137,.188,0x5a524a,'metal')
 for(const u of [.13,panel.l*.5,panel.l-.104])detail.box(u,bottom+h/2,.103,.103,h,.119,0x736253)
 const side=f.kit.face(short[3],short[2]),rail=g.kit.face(short[3],short[2])
 side.trim(relief-.016,.037,.139,.183,0x574b42)
 for(let i=0;i<=5;i++){
  const u=i*(side.l-.188)/5+.09
  const base=side.h(u)
  side.box(u,(base+relief)*.5,.054,.281,relief-base+.138,.134,0x894a38)
  rail.box(u,relief-.147,.111,.335,.117,.162,0x6f5e52)
 }
 const wall=f.kit.face(short[0],short[1]),wire=g.kit.face(short[0],short[1])
 for(const u of [3.162,11.237,15.441])wire.box(u,relief+.087,.053,.128,.217,.162,0x71594a)
 for(const y of [relief+.158,relief+.213])wire.trim(y,.109,.02,.024,iron,'metal')
 wall.trim(relief-.045,.041,.131,.147,0x726457)
 for(let j=0;j<3;j++){
  const u=1.87+j*5.87
  for(let row=0;row<2;row++)sash({...v,f:wall,g:wire},u,relief+1.565+3.1*row,.676,1.126,j+3*row,false,true)
 }
 for(const u of [4.14,16.39]){
  wire.tube(u,relief-.11,.124,.103,8.932,0x6e5041,'metal','rod')
  for(let i=0;i<4;i++)wire.box(u,relief+.491+i*2.536,.091,.151,.068,.161,iron,'metal')
 }
}
function rear(v:View,r:XZ[]){
 const {f,g,p}=v,n=p[0]
 if(n===193||n===185)return
 const ix=n===194?0:2
 const a=f.kit.face(r[ix],prev(r,ix)),b=g.kit.face(r[ix],prev(r,ix))
 const small={...v,f:a,g:b}
 const count=n===194?4:n===184?1:2
 const height=a.h(a.l*.5)
 const pitch=(p[4]-height-.25)/(n===194?4:3)
 for(let q=0;q<count;q++)for(let i=0;i<(n===194?4:3);i++){
  sash(small,(q+.5)*a.l/count,height+pitch*(i+.496),.858,1.445,q+4*i,false,true)
 }
}
export function concord(materials:Finishes,height:HeightField,rows:Block[]){
 const root=new T.Group(),base=new Kit(materials,height),fine=new Kit(materials,height),skin=new Skin()
 root.name='Bridge Plaza · Concord Street'
 for(const p of houses){
  const [n,id,i,t]=p,b=rows.find(b=>b[0]===id&&b[9])!
  const r=pairs(b[7][0]),f=base.face(r[i],prev(r,i)),g=fine.face(r[i],prev(r,i))
  const view={f,g,s:skin,p,h:f.h(f.l*.5,.17),t}
  if(n===194){
   const {tall,short}=partition(r)
   mass(base,skin,p,tall,f);mass(base,skin,p,short,f,true)
   rear(view,tall);leanTo(view,short);shop(view)
  }else{
   mass(base,skin,p,r,f)
   rear(view,r)
   if(n===185||n===193)warehouse(view,r)
   else home(view)
  }
  cap(view);roof(view)
 }
 root.add(skin.mesh(materials))
 function level(k:Kit,description:string,distance:number){
  const l=new T.LOD(),batch=k.flush(description)
  l.position.set(-42,14,-732);batch.position.copy(l.position).negate()
  l.addLevel(batch,0);l.addLevel(new T.Group(),distance,.084)
  root.add(l)
 }
 level(base,'Concord · frames, loading bays and cornice',touch?142:216)
 level(fine,'Concord · rails, door fittings and woodwork',touch?82:119)
 return root
}
