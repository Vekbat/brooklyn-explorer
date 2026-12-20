import {finishes} from './lowrise'
import {hoytElevation} from './scallops'
import {crowns} from './horizon'
import * as T from 'three'
import {Block, Distant, extents, tileOf, tileKey, touch, HeightField} from './data'
import {Uniforms,un,common} from './light'
import {facadeVert,facadeFrag} from './facade'

class WallBatch {
 p:number[]=[];n:number[]=[];grades:number[]=[];spec:number[]=[];surface:number[]=[];idx:number[]=[]
 append(b:Block,terrain?:HeightField){
  const [id,style,base,top,floors,seed,retail,rings,_,ground]=b
  if(top<=base)return
  const paths:T.Vector2[][]=[]
  const masonry=terrain&&ground&&(style<=2||style===12)
  const shop=style===14&&ground?finishes(id,seed):undefined
  let surfaceType=style
  const add=(x:number,y:number,z:number,nx:number,ny:number,nz:number,u=0,w=1)=>{
   this.p.push(x,y,z);this.n.push(nx,ny,nz)
   this.grades.push(masonry&&ny===0?Math.round((terrain.at(x,z)-base)*100):-9900)
   this.spec.push(u,y-base,w,top-base)
   this.surface.push(surfaceType,seed%1987,retail,floors)
  }
  for(const ring of rings){
   const path=[]
   for(let i=0;i<ring.length;i+=2) {
    const j=(i+2)%ring.length,x=ring[i],z=ring[i+1],u=ring[j],v=ring[j+1]
    const dx=u-x,dz=v-z,d=Math.hypot(dx,dz)
    if(d<.008)continue
    const nx=dz/d,nz=-dx/d
    const a=this.p.length/3
    surfaceType=style
    if(shop&&ring===rings[0]&&shop.get(i)===1)surfaceType=24
    const lowA=ground ? terrain?Math.min(terrain.at(x,z)-1.5,base-1.5):Math.min(base-10,-2) : base-.065
    const lowB=ground ? terrain?Math.min(terrain.at(u,v)-1.5,base-1.5):Math.min(base-10,-2) : base-.065
    path.push(new T.Vector2(x,z))
    if(id===3329438&&style===16){hoytElevation(b,i,this.idx,a,add);continue}
    add(x,lowA,z,nx,0,nz,0,d);add(x,top,z,nx,0,nz,0,d)
    add(u,lowB,v,nx,0,nz,d,d);add(u,top,v,nx,0,nz,d,d)
    this.idx.push(a,a+1,a+2,a+2,a+1,a+3)
   }
   if(path.length>=3)paths.push(path)
  }
  if(!paths.length)return
  surfaceType=style
  const k=this.p.length/3
  const faces=T.ShapeUtils.triangulateShape(paths[0],paths.slice(1))
  // Flat roofs use a metre grid aligned to their longest edge. Their local
  // planar coordinates can use the two components reserved for wall bays.
  const outline=paths[0],origin=outline[0]
  let dirX=1,dirZ=0,longest=0
  if(terrain)for(let j=0;j<outline.length;j++){
   const a=outline[j],b=outline[(j+1)%outline.length]
   const dx=b.x-a.x,dz=b.y-a.y,len=dx*dx+dz*dz
   if(len>longest){longest=len;dirX=dx/Math.sqrt(len);dirZ=dz/Math.sqrt(len)}
  }
  for(const path of paths)for(const v of path){
   const x=v.x-origin.x,z=v.y-origin.y
   add(v.x,style===17&&terrain?Math.max(terrain.at(v.x,v.y)+.17,base+.18):top,v.y,0,1,0,x*dirX+z*dirZ,z*dirX-x*dirZ)
  }
  for(const f of faces)this.idx.push(k+f[0],k+f[2],k+f[1])
 }
 geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('normal',new T.Int16BufferAttribute(this.n.map(x=>Math.round(x*32767)),3,true))
  g.setAttribute('grade',new T.Int16BufferAttribute(this.grades,1))
  // Wall-local distances only. Quantize to 1/128 m (under 4 mm error)
  // and retain floating point for long roof axes or very tall towers.
  const compact=this.spec.every(v=>Math.abs(v)<255.99)
  const spec=compact?new Int16Array(this.spec.length):new Float32Array(this.spec.length)
  for(let i=0;i<spec.length;i++)spec[i]=compact?Math.round(this.spec[i]*128):this.spec[i]*128
  g.setAttribute('spec',new T.BufferAttribute(spec,4))
  g.setAttribute('surface',new T.Uint16BufferAttribute(this.surface,4))
  g.setIndex(this.idx);g.computeBoundingSphere()
  return g
 }
}
const farFrag=common+/*glsl*/`
 uniform sampler2D cityHeight;
 // Height above NAVD88 in the surrounding skyline. Step out from the wall
 // before sampling, or a coarse raster would shade a wall with its own roof.
 float roofAt(vec2 place){
  vec2 uv=(place+3900.)/6144.;
  return textureLod(cityHeight,uv,0.).r*510.*step(max(abs(uv.x-.5),abs(uv.y-.5)),.4999);
 }
 float horizonAt(vec3 p,vec3 d,float span){
  return (roofAt(p.xz+d.xz*span)-p.y)/span-d.y;
 }
 float reflectedBlock(vec3 p,vec3 dir){
  float v=max(horizonAt(p,dir,25.),horizonAt(p,dir,66.));
  v=max(v,horizonAt(p,dir,138.));
  return smoothstep(-.08,.075,v);
 }
 float daylightAt(vec3 p){
  float v=max(horizonAt(p,sun,12.),horizonAt(p,sun,35.));
  v=max(v,horizonAt(p,sun,69.));
  v=max(v,horizonAt(p,sun,115.));
  v=max(v,horizonAt(p,sun,182.));
  return 1.-smoothstep(-.075,.065,v);
 }
 varying vec3 wp;
 varying vec3 wn;
 varying vec4 cell;
 varying vec4 kind;
 void main(){
  vec3 n=normalize(wn);
  float seed=kind.y;
  float r=hash(vec2(seed,1.27));
  vec3 tint=mix(vec3(.385,.371,.365),vec3(.732,.705,.635),r);
  if(kind.x==4.||kind.x==11.||kind.x==7.)tint=vec3(.347,.45,.53)+.22*r;
  float dist=distance(wp,cameraPosition);
  float wl=cell.w/max(1.,kind.w);
  float outside=smoothstep(0.0,260.0,distFromCore(wp.xz));
  float s=floor(kind.x+.5);
  if(s==19.){
   vec3 plaster=mix(vec3(.417,.419,.424),vec3(.612,.589,.548),r);
   if(n.y>.5)plaster=vec3(.415+r*.18);
   gl_FragColor=vec4(finish(illuminate(plaster,wp,n,.92,visibility(wp,n)),wp),1.);return;
  }
  if(s==17.||s==18.){
   vec3 c=s==17.?mix(vec3(.112,.29,.246),vec3(.439,.415,.371),step(.5,n.y)):vec3(.372,.371,.367);
   gl_FragColor=vec4(finish(illuminate(c,wp,n,.89,visibility(wp,n)),wp),1.);return;
  }
  if(s>=19.5){
   float rnd=hash(vec2(2.34,seed));
   vec3 eye=normalize(cameraPosition-wp);
   vec3 ref=reflect(-eye,n);
   vec3 sky=skyColor(ref)*vec3(.73,.854,.956);
   vec3 sampleFrom=wp+n*2.85+vec3(0.,1.55,0.);
   float hemi=smoothstep(-.145,.245,ref.y);
   float low=1.-smoothstep(14.,158.,wp.y);
   float occlusion=0.;
   float sunlight=max(dot(sun,n),0.);
   float block=0.;
   if(max(abs(wp.x+828.),abs(wp.z+828.))<3056.){
    if(sunlight>.01)sunlight*=daylightAt(sampleFrom);
    if(n.y<.5){
     occlusion=smoothstep(-.46,1.18,horizonAt(sampleFrom,n,37.));
     if(s==21.||cell.w>55.)block=reflectedBlock(sampleFrom,ref);
    }
   }
   vec3 g=mix(vec3(.093,.145,.211),sky,.235+hemi*.645);
   g=mix(g,g*vec3(.678,.62,.592)+vec3(.026,.017,.009),block*.835);
   g+=pow(1.-sat(abs(dot(n,eye))),4.)*.17;
   float vertical=smoothstep(1.,52.,wp.y);
   float light=.723+.40*sunlight*daylight+.11*vertical;
   light*=1.-.16*occlusion-.083*low;
   vec3 c=g*light;
   if(s==20.)c=mix(vec3(.48,.429,.374),vec3(.745,.689,.61),rnd)*light;
   if(s==22.)c=mix(vec3(.46,.443,.43),vec3(.671,.66,.635),r)*light;
   if(s==24.)c=mix(vec3(.201,.202,.22),vec3(.372,.313,.258),rnd)*light;
   if(s==23.)c=mix(vec3(.378,.26,.204),vec3(.613,.602,.581),r)*light;
   if(s==25.)c=vec3(.215,.393,.339)*light;
   // Unify the apron as warm plaster, retaining relief and occlusion
   // from the actual height field. Tall landmarks keep more glass.
   vec3 massing=vec3(.636,.611,.567)*light*(.958+.073*r);
   float unit=s==21.?1.734:s==23.?2.51:2.96;
   float bays=max(1.,floor(cell.z/unit+.53));
   vec2 uv=vec2(cell.x*bays/cell.z,cell.y/wl);
   float glazing=s==21.?.855:s==22.?.63:s==24.?.57:.445;
   vec2 f=abs(fract(uv)-.5),aa=min(fwidth(uv)*.45,vec2(.396));
   float w=(1.-smoothstep(.5*glazing-aa.x,.5*glazing+.065+aa.x,f.x))*(1.-smoothstep(.32-aa.y,.39+aa.y,f.y));
   float density=1.-smoothstep(.37,1.5,max(fwidth(uv).x,fwidth(uv).y));
   float win=mix(glazing*.71,w,density);
   float floorNo=floor(uv.y);
   float row=hash(vec2(floorNo,seed+19.37))-.5;
   float group=hash(17.+floor(uv*vec2(.328,.50))+seed)-.5;
   float pane=hash(floor(uv)+seed)-.5;
   float aaRow=1.-smoothstep(.585,1.5,fwidth(uv.y));
   float aaGroup=1.-smoothstep(1.,4.,max(fwidth(uv.x),fwidth(uv.y)));
   float slopeTint=.157*group*aaGroup+(.195*pane)*density+.119*row*aaRow;
   vec3 window=g*(.52+.25*rnd+slopeTint);
   window=mix(window,vec3(.128,.162,.192),.26);
   if(s==21.){
    vec3 glass=g*mix(vec3(.775,.904,.998),vec3(1.012,.971,.93),r);
    c=mix(glass,vec3(.27,.344,.446),.15)*(.88+.28*sunlight-.095*occlusion+slopeTint);
    float mullion=smoothstep(.458-aa.x,.509+aa.x,f.x)*density;
    float slab=smoothstep(.407-aa.y,.496+aa.y,f.y)*aaRow;
    c=mix(c,vec3(.581,.618,.655)*light,.25*mullion);
    c*=1.-.252*slab;
    c+=vec3(.94,.847,.696)*pow(sat(dot(ref,sun)),210.)*.57*(1.-block)*daylight;
   }else if(s!=25.){
    float verticalWindow=1.-smoothstep(.34-aa.x,.47+aa.x,f.x);
    float rib=step(21.5,s)*(1.-step(22.5,s));
    c=mix(c,window,sat(win+.125*verticalWindow*rib*density));
    float parapet=1.-smoothstep(1.15,2.74,cell.w-cell.y);
    float crown=1.-smoothstep(.11,.245,abs((cell.w-cell.y)/wl-1.035));
    c=mix(c,vec3(.62,.604,.564)*light,.52*parapet);
    c*=1.-crown*.19*aaRow;
    c*=1.+aaGroup*(group*.029+row*aaRow*.049);
   }
   c*=.912+.088*smoothstep(.3,2.16,min(cell.x,cell.z-cell.x));
   c=mix(c,massing,outside*mix(.87,.34,smoothstep(65.,183.,cell.w)));
   c*=mix(vec3(1.),vec3(.155,.206,.322),sqrt(uNight));
   // Key adjacent rooms to one tenant, then vary the lit panes. Average
   // unresolved floors into a faint wash instead of glittering points.
   float occupied=smoothstep(.056,.24,group+.41*row+.34*pane);
   float glow=mix(.038,occupied*win,aaGroup*mix(.46,1.,density));
   vec3 tintLight=mix(vec3(1.,.637,.32),vec3(.794,.883,1.),smoothstep(.43,.57,row+.22));
   c+=tintLight*glow*uDusk*(.637+.46*uNight)*smoothstep(.2,3.,cell.y);
   c+=vec3(1.,.709,.373)*uDusk*smoothstep(112.,231.,cell.w)*
      smoothstep(cell.w-4.9,cell.w-.58,cell.y)*.36;
   if(n.y>.5)c=illuminate(mix(vec3(.431+r*.172),overhead(wp.xz),.31*(1.-outside)),wp,n,.96,1.);
   gl_FragColor=vec4(finish(c,wp),1.);return;
  }
  vec2 uv=vec2(cell.x/2.5,cell.y/wl);
  float window=(1.-smoothstep(.294,.42,abs(fract(uv.x)-.5)))*(1.-smoothstep(.28,.39,abs(fract(uv.y)-.5)));
  vec3 pane=mix(vec3(.13,.177,.203),vec3(.418,.506,.563),sat((cell.y+25.)/(cell.w+5.)*.54+r*.21+hash(floor(uv))*.24));
  float vis=visibility(wp,n);
  tint=mix(tint,vec3(.601,.577,.542)*(.948+.088*r),outside*.89);
  vec3 wall=illuminate(tint,wp,n,.86+.14*smoothstep(0.,25.,cell.y),vis);
  pane*=1.-.78*uNight;
  vec3 c=mix(wall,pane,(1.-outside)*mix(window,.45,smoothstep(460.,1820.,dist)));
  vec2 tenancy=floor(uv*vec2(.48,1.));
  float glow=hash(tenancy+seed*1.71);
  float aa=1.-smoothstep(.31,1.15,max(fwidth(uv).x,fwidth(uv).y));
  float room=mix(.047,window*smoothstep(.56,.734,glow),aa);
  c+=vec3(.983,.649,.309)*uDusk*room*(.58+.62*uNight)*smoothstep(.2,2.,cell.y);
  if(n.y>.5)c=illuminate(mix(vec3(.433+r*.173),overhead(wp.xz),.321*(1.-outside)),wp,n,1.,vis);
  gl_FragColor=vec4(finish(c,wp),1.);
 }`
export class Buildings{
 group=new T.Group()
 units=new Map<string,{mesh:T.Mesh,material:T.ShaderMaterial,x:number,z:number}>()
 far:T.ShaderMaterial
 constructor(records:Block[],distant:Distant[],private lights:Uniforms,elev:HeightField){
  this.far=new T.ShaderMaterial({vertexShader:facadeVert,fragmentShader:farFrag,uniforms:lights})
  const groups=new Map<string,Block[]>()
  for(const b of records) {
   const {x,z}=extents(b[7][0]),id=tileKey(x,z)
   if(!groups.has(id))groups.set(id,[])
   groups.get(id)!.push(b)
  }
  for(const [key,rows] of groups){
   const [i,j]=key.split('_').map(Number)
   const batch=new WallBatch()
   for(const row of rows)batch.append(row,elev)
   const material=new T.ShaderMaterial({vertexShader:facadeVert,fragmentShader:facadeFrag,
    uniforms:{...lights,photo:un(null),tileData:un(new T.Vector3(i*256,j*256,0))}})
   const mesh=new T.Mesh(batch.geometry(),material)
   mesh.layers.enable(1);mesh.name='Buildings '+key
   this.units.set(key,{mesh,material,x:i*256,z:j*256});this.group.add(mesh)
  }
  const farBatches=new Map<string,WallBatch>()
  this.group.add(crowns(lights))
  for(const [base,h,ring,id,style=1,ground=1] of distant){
   const {x,z}=extents(ring)
   const key=tileKey(x/4,z/4)
   if(!farBatches.has(key))farBatches.set(key,new WallBatch())
    farBatches.get(key)!.append([id,style,base,base+h,Math.max(1,Math.round(h/3.52)),id%753,0,[ring],'',ground])
  }
  for(const batch of farBatches.values()){
   const mesh=new T.Mesh(batch.geometry(),this.far)
   mesh.name='Skyline'
   this.group.add(mesh)
  }
 }
 update(x:number,z:number){
  const range=touch?480:753
  for(const u of this.units.values())u.mesh.material=Math.hypot(u.x-x,u.z-z)<range?u.material:this.far
 }
 patch(key:string,tex:T.Texture|null){
  const u=this.units.get(key)
  if(u){u.material.uniforms.photo.value=tex;u.material.uniforms.tileData.value.z=tex?1:0}
 }
}
