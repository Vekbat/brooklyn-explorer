import * as T from 'three'
import {common} from './light'
import {type Finishes, type Front, type V, type XZ, type Kit} from './kit'
import {touch} from './data'
import {point, site, Skin, parts, spring, glassEdge, vaultEnd, rectangle, west, east, end, stack, tanks} from './dominoSite'

const vert=/*glsl*/`
 varying vec3 wp, wn;
 varying vec2 cell;
 varying float style;
 attribute float finishId;
 void main(){
   wp=position;wn=normal;cell=uv;style=finishId;
   gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`
// Cells are in modules rather than metres, keeping the floor lines intact as
// the faceted towers turn corners. Reserve the blue glass for the barrel vault.
const glass=common+/*glsl*/`
 varying vec3 wp,wn;
 varying vec2 cell;
 varying float style;
 uniform samplerCube envTex;
 uniform float reflectOn;
 uniform vec3 probeCenter;
 float ink(float d,float w,float a){return 1.-smoothstep(w-a,w+.001+a,d);}
 void main(){
   vec3 n=normalize(wn),view=normalize(cameraPosition-wp);
   float vis=visibility(wp,n),d=length(cameraPosition-wp);
   vec2 p=fract(cell)-.5,g=.5-abs(p);
   vec2 fw=max(fwidth(cell),vec2(.0003));
   float aa=min(.27,max(fw.x,fw.y)*.49);
   float fine=1.-smoothstep(.18,.61,aa);
   float type=floor(style+.5);
   float pane=hash(floor(cell)+type*7.41);
   float phase=hash(floor(cell*.5));
   vec3 base=vec3(.72,.72,.692);
   float t=.081,b=.079,glaze=1.;
   float rib=ink(g.x,.023,aa);
   float belt=ink(g.y,.038,aa);
   if(type==1.){ // Selldorf's pearl ceramic returns
    base=vec3(.863,.845,.793)+.061*vec3(n.x,n.z,n.y);
    t=.117;b=.068;
   }else if(type==2.){ // prismatic sugar concrete
    base=vec3(.826,.815,.77);
    t=.105+.034*step(.47,phase);
    b=.084;
    float bevel=smoothstep(.29,.33,abs(p.x))*sign(p.x);
    n=normalize(n+vec3(n.z,0.,-n.x)*bevel*.41);
    base*=.93+.12*bevel+.055*phase;
   }else if(type==3.||type==4.){
    base=type==3.?vec3(.568,.269,.184):vec3(.625,.619,.557);
    t=.119+.207*step(.77,pane);b=.112;
    float louver=ink(abs(fract(cell.x*25.)-.5),.125,min(.49,aa*25.));
    base*=.895+.136*phase+.116*step(.5,p.x)-.18*louver*(1.-smoothstep(.01,.029,aa));
   }else if(type==5.){
    base=vec3(.812,.747,.659);
    float scoop=sqrt(max(0.,1.-pow(abs(fract(cell.x*.2)*2.-1.),2.)));
    t=.019;b=.076+.082*(1.-scoop);
    base-=.12*step(.0,p.y);
   }else if(type==6.||type==7.){
    float scaffold=max(belt,ink(g.x,.044,aa));
    float brace=ink(min(abs(p.x-p.y),abs(p.x+p.y)),.016,aa);
    vec3 shadow=vec3(.187,.162,.139)+.05*pane+.069*brace;
    base=mix(shadow,vec3(.612,.566,.504),scaffold);
    if(type==7.)base=mix(base,vec3(.781,.25,.086),.35+.28*step(.0,p.y));
    glaze=0.;
   }else if(type==8.){
    base=vec3(.351,.359,.355)*(.67+.33*ink(abs(fract(cell.y*18.)-.5),.196,min(.48,aa*18.)));
    glaze=0.;
   }else if(type==9.){
    base=vec3(.385,.34,.293);t=.034;b=.06;
   }else if(type==10.){
    base=vec3(.392,.396,.385)+.033*pane;
    base*=1.-.24*max(rib,belt)*fine;
    glaze=0.;
   }else{
    base=vec3(.185,.231,.246);t=.017;b=.018;
   }
   float frame=max(ink(g.x,t,aa),ink(g.y,b,aa));
   float glassArea=(1.-2.*t)*(1.-2.*b);
   glaze*=mix(glassArea,1.-frame,fine);
   float returnShadow=max(ink(abs(g.x-t),.028,aa),ink(abs(g.y-b),.023,aa));
   vec3 color=illuminate(base,wp,n,.975,vis)*(1.-.33*returnShadow*glaze*fine);
   if(glaze>.001){
    vec3 r=reflect(-view,n);
    vec3 reflected=skyColor(r)*(.43+.57*smoothstep(-.27,.18,r.y));
    if(reflectOn>.5&&probe<.5&&d<260.){
     vec3 loc=wp-probeCenter;
     reflected=mix(reflected,textureCube(envTex,normalize(r+loc/max(38.,length(loc)*1.55))).rgb,1.-smoothstep(95.,256.,d));
    }
    float fresnel=pow(1.-sat(dot(view,n)),3.);
    float shade=type==0.?.51:.31;
    vec3 tint=type==0.?vec3(.078,.254,.332):vec3(.094,.155,.198);
    vec3 glazing=mix(tint*(1.-.81*uNight),reflected*vec3(.74,.88,.984),shade+.33*fresnel);
    glazing*=.682+.41*pane+.07*phase;
    bool vault=type==0.&&wp.y>50.5&&wp.y<76.;
    if(vault){
     // A single vaulted room rather than switched apartment windows.
     float height=smoothstep(50.5,74.,wp.y);
     vec3 enamel=mix(vec3(.106,.283,.314),vec3(.176,.401,.516),height);
     glazing=mix(glazing,enamel*(1.-.84*uNight),.57)+vec3(.058,.082,.079)*(.26+height)*daylight;
     glazing+=.075*(1.-abs(p.x)*2.)*daylight;
    }
    if(type==0.&&wp.y<50.5)glazing*=.46; // recessed curtain wall
    float occupied=step(type==9.?.15:.673,pane)*(.4+.54*phase);
    if(vault){
     float floorLight=1.-smoothstep(51.,65.,wp.y);
     glazing+=uDusk*(vec3(.039,.073,.102)+vec3(.39,.237,.107)*floorLight*(.62+.38*pane));
    }else glazing+=vec3(.987,.681,.363)*uDusk*occupied*(.76+.21*step(.3,p.y));
    glazing+=pow(sat(dot(r,sun)),175.)*.65*vec3(1.,.876,.711)*vis;
    if(type!=0.)glazing*=1.-.36*ink(abs(p.x),.013,aa)*fine;
    color=mix(color,glazing,glaze);
   }
   gl_FragColor=vec4(finish(color,wp),1.);
 }`
class Sheet {
 pos:number[]=[];uv:number[]=[];kind:number[]=[];idx:number[]=[]
 vertex(p:V,x:number,y:number,style:number){
  this.pos.push(...p);this.uv.push(x,y);this.kind.push(style)
 }
 panel(a:V,b:V,c:V,d:V,n:number,h:number,style:number,x=0,y=0){
  const j=this.kind.length
  this.vertex(a,x,y,style);this.vertex(b,x+n,y,style);this.vertex(c,x+n,y+h,style);this.vertex(d,x,y+h,style)
  this.idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 roof(plan:XZ[],y:number,under=false){
  const n=this.kind.length
  for(const [u,v] of plan)this.vertex(point(u,y,v),u,v,10)
  for(const [i,j,k] of T.ShapeUtils.triangulateShape(plan.map(p=>new T.Vector2(...p)),[]))
   this.idx.push(i+n,n+(under?j:k),n+(under?k:j))
 }
 mesh(materials:Finishes,fragment:string,name:string){
  const g=new T.BufferGeometry()
  for(const [key,array,size] of [['position',this.pos,3],['uv',this.uv,2],['finishId',this.kind,1]] as const)
   g.setAttribute(key,new T.Float32BufferAttribute(array,size))
  g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere()
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:materials.lights,vertexShader:vert,fragmentShader:fragment}))
  m.name=name;m.layers.enable(1);return m
 }
}
export function cladding(k:Kit){
 const atlas=new Sheet()
 const block=(plan:XZ[],base:number,top:number,rows:number,kind:Skin)=>{
  const spacing=[1.6,2.19,2.52,2.33,2.33,2.36,4,4,2,1.62][kind]
  for(let i=0;i<plan.length;i++){
   const [a,b]=plan[(i+1)%plan.length],[u,v]=plan[i]
   const n=Math.max(1,Math.round(Math.hypot(a-u,b-v)/spacing))
   atlas.panel(point(a,base,b),point(u,base,v),point(u,top,v),point(a,top,b),n,rows,kind)
  }
 }
 for(const p of parts){
  const {plan,base,top,floors,skin,ground}=p
  if(ground){
   const h=Math.min(...plan.map(x=>k.terrain.at(...site(...x))))
   const lintel=Math.min(top,h+5.82)
   block(plan,h-2,lintel,1,skin===Skin.Deck?skin:Skin.Shop)
   if(lintel<top)block(plan,lintel,top,Math.max(1,floors-1),skin)
  }else block(plan,base,top,floors,skin)
  atlas.roof(plan,top)
  if(!ground)atlas.roof(plan,base,true)
 }
 const r=glassEdge,l=vaultEnd
 block(rectangle(-r,-l,r,l),2,spring,14,Skin.Glass)
 // Barrel and both lunette windows, cut to the same arc. Keep their mullions
 // plumb at the ends and develop the long roof along its arc length.
 const n=32
 for(let i=0;i<n;i++){
  const a=i*Math.PI/n,b=(i+1)*Math.PI/n
  const u=-r*Math.cos(a),v=-r*Math.cos(b)
  const y=spring+r*Math.sin(a),z=spring+r*Math.sin(b)
  atlas.panel(point(u,y,-l),point(u,y,l),point(v,z,l),point(v,z,-l),42,1,Skin.Glass,0,i)
  for(const sign of [-1,1]){
   const j=atlas.kind.length
   for(const [x,t] of [[u,spring],[v,spring],[v,z],[u,y]])
    atlas.vertex(point(x,t,l*sign),(x+r)*21/(2*r),(t-spring)/3.15,Skin.Glass)
   if(sign>0)atlas.idx.push(j,j+1,j+2,j,j+2,j+3)
   else atlas.idx.push(j,j+2,j+1,j,j+3,j+2)
  }
 }
 return atlas.mesh(k.palette,glass,'Domino · towers, curtain wall and glass vault')
}

const brick=common+/*glsl*/`
 varying vec3 wp,wn;
 varying vec2 cell;
 varying float style;
 uniform sampler2D brick,brickN;
 void main(){
  vec3 n=normalize(wn);
  vec2 st=vec2(dot(wp.xz,vec2(n.z,-n.x)),wp.y);
  if(style>3.5)st=cell;
  float detail=1.-smoothstep(38.,161.,distance(cameraPosition,wp));
  vec2 uv=st/vec2(1.49,-1.59);
  vec2 pitch=st/vec2(.208,.078);
  pitch.x+=.5*mod(floor(pitch.y),2.);
  float patina=valueNoise(st*vec2(.82,.57));
  float course=hash(floor(pitch));
  float aa=length(fwidth(st));
  float closeUp=1.-smoothstep(.016,.084,aa);
  vec2 joint=min(fract(pitch),1.-fract(pitch))*vec2(.208,.078);
  float mortar=1.-smoothstep(.001,.006+aa*.38,min(joint.x,joint.y));
  vec3 bump=texture2D(brickN,uv).rgb*2.-1.;
  float grain=dot(texture2D(brick,uv).rgb,vec3(.34,.49,.17));
  vec3 face=vec3(.646,.369,.243);
  float oxidation=valueNoise(st*vec2(.719,.327))*.45+valueNoise(st*3.853)*.19+valueNoise(st*vec2(.12,.091))*.36;
  face*=.87+.24*oxidation+.16*valueNoise(st*.59);
  face+=vec3(.137,.124,.102)*smoothstep(.49,.77,oxidation);
  if(style>3.5){
    // Stack has a dark, banded shaft over a square recessed base.
    float soot=smoothstep(60.,82.,wp.y)*.62;
    face=mix(face,vec3(.286,.236,.208)+.199*patina,soot);
    face*=.834+.218*valueNoise(st*vec2(4.17,.66));
    face+=vec3(.103,.103,.112)*smoothstep(.48,.81,oxidation);
  }
  face*=.92+.11*valueNoise(st*.137)+.144*(patina-.5)+detail*((grain-.45)*.79+.24*(course-.5)*closeUp);
  face=mix(face,vec3(.713,.591,.504),.78*mortar*closeUp);
  n=normalize(n+.32*detail*(bump.x*vec3(n.z,0.,-n.x)+vec3(0.,bump.y,0.)));
  if(style>4.5){
    // Weathered remnants of blue-green paint on the four syrup vessels.
    float pigment=valueNoise(cell*vec2(1.4,.46))*.6+valueNoise(cell*vec2(6.67,2.4))*.22+valueNoise(cell*32.)*.18;
    vec3 iron=mix(vec3(.251,.182,.132),vec3(.694,.281,.105),patina*.76);
    face=mix(iron,vec3(.276,.474,.506),smoothstep(.465,.608,pigment));
    face*=.663+.34*oxidation+.161*valueNoise(st*32.);
    face*=.76+.24*smoothstep(.02,.16,fract(cell.y/2.18));
  }
  float shade=style>1.5&&style<2.5?.39:1.12;
  float opening=length(vec2(cell.x,max(cell.y,0.)));
  // Voussoirs around the head, including a darker outer course and crown.
  if(style<.5){
    float ring=(1.-smoothstep(.16,.238,abs(opening-.69)))*smoothstep(-.09,.02,cell.y);
    face*=1.+ring*(.32*step(.47,fract(atan(cell.y,cell.x)*6.37))-.286);
    face+=.105*ring*(1.-smoothstep(.046,.12,abs(cell.x)));
  }
  vec3 color=illuminate(face,wp,n,shade,visibility(wp,n));
  color+=vec3(.44,.175,.06)*uDusk*(.24+.76*pow(max(.0,cos(st.x*1.06)),4.))*(1.-smoothstep(7.,30.,wp.y));
  if(style>3.5&&style<4.5)color+=uDusk*vec3(.096,.041,.01)*(1.-smoothstep(53.,84.,wp.y));
  if(style>2.5&&style<3.5&&abs(cell.x)<.54&&cell.y> -1.18&&opening<.54)color*=.19;
  gl_FragColor=vec4(finish(color,wp),1.);
 }`

// Actual open holes and deep brick reveals, facing a second glass envelope.
// At distance replace the relief with a single panel per bay.
function window(b:Sheet,f:Front,l:number,r:number,bottom:number,top:number,far:boolean,door:boolean){
 const x=(l+r)/2,w=(r-l)*(door?.311:.192)
 const sill=door?bottom:bottom+(top-bottom)*.151
 const y=top-(top-bottom)*.215-w
 function plane(a:number,t:number,u:number,v:number,style:number){
  b.panel(f.at(a,t),f.at(u,t),f.at(u,v),f.at(a,v),u-a,v-t,style,a-x,t-y)
 }
 if(far){
  b.panel(f.at(l,bottom),f.at(r,bottom),f.at(r,top),f.at(l,top),3,2.78,3,-1.5,-1.74)
  return
 }
 const depth=door?-.74:-.48
 function reveal(a:number,t:number,u:number,v:number){
  b.panel(f.at(u,v),f.at(a,t),f.at(a,t,depth),f.at(u,v,depth),1,1,2)
 }
 plane(l,bottom,x-w,top,1);plane(x+w,bottom,r,top,1)
 if(sill>bottom)plane(x-w,bottom,x+w,sill,1)
 reveal(x-w,sill,x-w,y);reveal(x+w,y,x+w,sill);reveal(x+w,sill,x-w,sill)
 const steps=touch?4:6
 let a=x-w,t=y
 for(let i=1;i<=steps;i++){
  const u=x-w*Math.cos(i*Math.PI/steps),v=y+w*Math.sin(i*Math.PI/steps)
  const j=b.kind.length
  for(const [p,q] of [[a,t],[u,v],[u,top],[a,top]])b.vertex(f.at(p,q),p-x,q-y,0)
  b.idx.push(j,j+1,j+2,j,j+2,j+3)
  reveal(a,t,u,v);a=u;t=v
 }
}

export function masonry(root:T.Group,k:Kit){
 const close=new Sheet(),proxy=new Sheet()
 const rows=[2.8,9.5,13.3,17.3,23.4,27.8,31.7,35.1,38.6,42,44.9,47.1,50.6]
 const low=[4.4,11.6,15.7,19.7,23.6,27.8,31.8,35.7,39.4]
 function face(a:XZ,b:XZ,spacing:number[],levels:number[],kent=false){
  const f=k.face(site(...a),site(...b)),pitch=f.l/spacing.reduce((a,b)=>a+b)
  const cap=levels.at(-1)!
  let col=0
  for(const bays of spacing){
   const x=pitch*col
   f.box(x,cap*.5,.118,.66,cap,.342,0x8a4b36)
   for(const y of [levels[3],levels[6],cap-.87]){
    f.box(x,y,.128,.83,.25,.45,0xb68b68)
    f.box(x,y-.216,.135,.738,.18,.39,0x653a2a)
   }
   for(let i=0;i<bays;i++,col++){
    const u=col*pitch
    for(let j=1;j<levels.length;j++){
     const lo=levels[j-1],hi=levels[j]
     for(const sheet of [close,proxy])window(sheet,f,u,u+pitch,lo,hi,sheet===proxy,j===1)
     if(j===1){
      const g=f.h(u+pitch*.5)
      f.box(u+pitch*.5,(hi+g)*.5,-.86,pitch*.77,hi-g+1,.22,0x243036,'glass')
      f.box(u+pitch*.5,(hi+g)*.5,-.71,.064,hi-g+.2,.064,0x382d27)
      f.box(u+pitch*.5,g+2.63,-.71,pitch*.682,.12,.068,0x352922)
     }
    }
   }
  }
  f.box(f.l,cap*.5,.128,.68,cap,.36,0x90543a)
  for(const y of [levels[3],levels[6],cap-5.74,cap-.32]){
   f.trim(y,.09,.196,.35,0x77402d);f.trim(y+.134,.116,.104,.424,0xb67250)
  }
  f.trim(cap,-.13,.278,.91,0x724738)
  f.trim(cap+.176,-.12,.095,1.13,0x997967)
  if(kent){
   f.box(f.l/2,10.3,1.68,13,.25,3.6,0x443529)
   f.box(f.l/2,10.13,3.4,12.7,.12,.12,0xffc669,'dusk')
   k.text(f,f.l/2,10.92,3.46,10.65,1.04,'THE REFINERY','#dacdb0','#382b22','500 110px Arial',12)
  }
 }
 face([west,-end],[west,end],[2,3,2,3,2,2,3,2,3,2],rows)
 face([east,end],[east,-end],[3,3,3,3,3,3,3,3],low,true)
 for(const z of [-end,end]){
  const q:[number,number,number]=z>0?[west,1.5,east]:[east,1.5,west]
  face([q[0],z],[q[1],z],[2,3,2],z>0?rows:low)
  face([q[1],z],[q[2],z],[2,2,2],z>0?low:rows)
 }
 // Close the exposed corner returns of the historic shell. The gap between
 // it and the glass box stays open along each courtyard elevation.
 const base=k.face(site(0,0),site(1,0))
 for(const u of [west,east])for(const z of [-end,end]){
  const x=u+(u===west?2.38:-2.38),v=z-Math.sign(z)*2.34
  base.box(x,u===west?26:20,v,3.75,u===west?48.2:37,3.69,0x273039)
 }
 // Tapered, banded elliptical chimney with courses aligned to the roof.
 const [u,v]=stack
 for(const b of [close,proxy]){
  b.panel(point(u-3.115,2,v-4.255),point(u-3.115,2,v+4.255),point(u-3.115,59,v+4.255),point(u-3.115,59,v-4.255),8.51,57,4)
  const n=36
  for(let i=0;i<n;i++){
   const p=(j:number,y:number)=>{
    const d=(y-59)/25.2
    return point(u-(2.96-.226*d)*Math.cos(2*Math.PI*j/n),y,v+(4.19-.283*d)*Math.sin(2*Math.PI*j/n))
   }
   b.panel(p(i,59),p(i+1,59),p(i+1,84.2),p(i,84.2),.61,25.2,4,i*.61,59)
  }
  for(const x of tanks){
   const z=60.55,h=k.terrain.at(...site(x,z))
   for(let j=0;j<24;j++){
    const p=(i:number,y:number)=>point(x-1.64*Math.cos(Math.PI*i/12),h+y,z+1.64*Math.sin(Math.PI*i/12))
    b.panel(p(j,0),p(j+1,0),p(j+1,10.9),p(j,10.9),.429,10.9,5,x+.429*j)
   }
  }
 }
 const lod=new T.LOD()
 lod.position.set(...point(0,26,0))
 for(const sheet of [close,proxy]){
  const mesh=sheet.mesh(k.palette,brick,sheet===close?'Domino · pierced brick arcades':'Domino · distant brickwork')
  mesh.position.copy(lod.position).negate()
  lod.addLevel(mesh,sheet===close?0:touch?181:294,.08)
 }
 root.add(lod)
}
