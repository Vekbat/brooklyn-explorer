/**
 * East River crossings, Heights and park. Coordinates in metres east, up, south.
 * See docs/BRIDGES.md for control points, observational dates and approximations.
 */
import * as T from 'three'
import {HeightField, clamp, touch, winding} from './data'
import {Finishes, Front, Kit, V, XZ, random} from './kit'
import {common} from './light'

const sides=[-1,1]
const mix=T.MathUtils.lerp
const stone=0xb8ac95, ash=0x938b80, coping=0xccc3ae, lime=0xd6c7aa
const iron=0x544940, copper=0x846955, brown=0x93755e, tan=0xb39678
const blue=0x416783, azure=0x6e93ad, navy=0x2d465f, pale=0xb7c9ce
const asphalt=0x514f50, concrete=0xa39f95, line=0xe2e0d5, gold=0xe0ac50
const shadow=0x31302d, black=0x282928
class Axis {
 dx:number;dz:number
 constructor(public x:number,public z:number,dx:number,dz:number){
  const l=Math.hypot(dx,dz)
  this.dx=dx/l;this.dz=dz/l
 }
 local(x:number,z:number):XZ{
  x-=this.x;z-=this.z
  return [x*this.dx+z*this.dz,-x*this.dz+z*this.dx]
 }
 at(u:number,d=0):XZ{return [this.x+u*this.dx-d*this.dz,this.z+u*this.dz+d*this.dx]}
 front(kit:Kit){return kit.face([this.x,this.z],this.at(1))}
}
// u increases towards Brooklyn from the centre of the Brooklyn-side tower.
// d is positive to the southwest. Heights follow surveyed roadway returns.
const brooklyn=new Axis(-960.25,-1454.4,.6917,.7222)
const manhattan=new Axis(-542.55,-1565.26,.3876,.9218)
const landingAxis=new Axis(-1044.6,-1384.39,-37.91,-26.87)
const apron:XZ[]=[[-1050,-1363],[-1039,-1392],[-998,-1365],[-1002,-1357],[-1007.5,-1357],[-1012.6,-1355.2],[-1016,-1352.1],[-1018.1,-1347.4]]
const landingRing=apron.flat()
const rampCenter=(u:number)=>-.46+.018*u
const rampLevel=(u:number)=>mix(2.391,1.14,clamp((u+1)/17.3,0,1))
const heights=new Axis(-1133.83,-944.89,-166.39,456.08)
const BB=1595.5*.3048, MB=1470*.3048, BA=930*.3048, MA=725*.3048
// Exactly half a bay between each tower and its nearest lamp. The steel
// and timber decks use the same metric stations for fixtures and spill.
const brooklynBay=BB/16,manhattanBay=MB/18
const station=(u:number,length:number)=>Math.max(u,-length-u)
const slope=(u:number,knots:XZ[])=>{
 for(let i=1;i<knots.length;i++){
  const [a,y]=knots[i-1],[b,r]=knots[i]
  if(u<=b)return mix(y,r,clamp((u-a)/(b-a),0,1))
 }
 return knots[knots.length-1][1]
}
function deck(u:number,mb:boolean){
 const length=mb?MB:BB
 const s=station(u,length)
 if(s<=0)return (mb?42.35:37.35)+(mb?3.85:5.68)*(1-(1+2*s/length)**2)
 if(mb)return u>0?slope(s,[[0,42.35],[210,35.7],[510,26.3],[650,22],[815,18.45]]):
   slope(s,[[0,42.35],[221,35],[340,31.66],[490,26.84],[610,23.154],[665,21.41],[710,20.24],[744,19.79]])
 return u>0?slope(s,[[0,37.35],[270,27.6],[465,22.4],[540,22.9],[603,23.5],[705,21.3]]):
   slope(s,[[0,37.35],[284,27.1],[675,10.6],[810,2.9]])
}
// The D uses the outer Brooklyn-bound track on the north side. Share the
// deck grade and the surveyed axis with the rail mesh, right up to the portals.
export function trainTrack(u:number,d=-12.545):V{
 const [x,z]=manhattan.at(u,d)
 return [x,deck(u,true)+.24,z]
}
function walk(u:number){
 const s=station(u,BB)
 const lift=3.08+1.81*clamp(1-Math.abs(s)/56,0,1)
 const fade=u>0?clamp((680-u)/232,0,1):clamp((805-s)/120,0,1)
 return deck(u,false)+lift*fade+.11
}
const plaza=(u:number)=>2.08+5.9*clamp((26-Math.abs(station(u,BB)))/9,0,1)
function mbFoot(u:number){
 const taper=clamp((u-492)/165,0,1)
 return deck(u,true)+.15-taper*1.8
}
const promY=(u:number)=>19.08+.0027*u
const promenadeEnd=485.5
const overlook:XZ=[-1095.8,-985.55]
const southEnd:XZ=[-1294.6,-485.7]
const northTurn=new Axis(-1133.83,-944.89,24.17,-43.96)
const approach:V[]=[
 [...brooklyn.at(558),walk(558)],[-508.3,-999.4,24],[-496.3,-985.3,23.6],
 [-488.1,-972.9,23.2],[-481.2,-958.9,22.9],[-475.4,-938.6,22.52],
 [-472.8,-919.8,22.15],[-477.3,-810.2,20.5]
]
function pathFloor(x:number,z:number,path:V[],width:number){
 for(let i=1;i<path.length;i++){
  const [a,b,h]=path[i-1],[c,d,k]=path[i],dx=c-a,dz=d-b
  const f=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
  if((x-a-dx*f)**2+(z-b-dz*f)**2<=width*width)return mix(h,k,f)
 }
}
// Pass current eye or foot elevation while walking underneath. Omit it for a
// top-down landing query. Edge tests also exclude the central granite pier.
export function bridgeFloor(x:number,z:number,referenceY=Infinity):number|undefined{
 if(x>-178||z>-308)return
 const valid=(y:number)=>y<=referenceY+2.5?y:undefined
 if(x< -995&&x> -1095&&z< -1335&&z> -1425){
  const [u,d]=landingAxis.local(x,z)
  if(u>=-4.4&&u<=16.3&&Math.abs(d-rampCenter(u))<1.62)return valid(rampLevel(u))
  if(u>=15.66&&u<=49.25&&Math.abs(d)<4.79)return valid(1.12)
  if(winding(landingRing,x,z))return valid(2.309)
 }
 if(x< -1230&&z>-1040){
  const [v,e]=pier2.local(x,z)
  if(v>=-.25&&v<=160.52&&e>=-.21&&e<=88.28)return valid(3.255)
  const [s,t]=pier5.local(x,z)
  if(s>=6.5&&s<=168.1&&t>=8.32&&t<=103.68)return valid(3.55)
 }
 if(x<-1050&&z>-1010){
  const [u,d]=heights.local(x,z)
  if(u>=-.35&&u<=promenadeEnd+.35&&d>=-18.95&&d<=-.18)return valid(promY(u))
  if(Math.abs(u-427.6)<3.95&&d>=-23.2&&d<-18.95)return valid(promY(u)+.109*(d+18.95))
  if(Math.hypot(x-southEnd[0],z-southEnd[1])<6.25)return valid(promY(promenadeEnd))
  if(Math.hypot(x-overlook[0],z-overlook[1])<11.15)return valid(promY(0))
  const [t,e]=northTurn.local(x,z)
  if(t>=-.5&&t<53&&e>=.1&&e<=15.8)return valid(promY(0))
 }
 const [u,d]=brooklyn.local(x,z)
 if(u>=-BB-805.01&&u<=558.15&&Math.abs(d)<=plaza(u)-.11){
  if(Math.abs(station(u,BB))<7.85&&Math.abs(d)<3.02)return
  return valid(walk(u))
 }
 if(x>-590&&x<-450&&z>-1075&&z<-790){
  const h=pathFloor(x,z,approach,1.86)
  if(h!==undefined)return valid(h)
 }
 const [s,e]=manhattan.local(x,z)
 if(s< -MB-724){const grade=canalFloor(s,e);if(grade!==undefined)return valid(grade)}
 if(s>=-MB-724.01&&s<=658.01&&Math.abs(Math.abs(e)-17.38)<1.41)return valid(mbFoot(s))
}

// A single indexed batch for sloped decks, cut masonry, arches, mesh railings
// and approach walls. Original procedural patterns use metric local coordinates.
const surfaceVert=/*glsl*/`
 #ifdef CLOTH
  uniform float flagPhase;
 #endif
 attribute vec4 pigment;
 attribute vec3 localCoord;
 varying vec3 wp,vLocal;
 varying vec4 paint;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  vLocal=localCoord;paint=pigment;
  #ifdef CLOTH
   if(pigment.a<0.){
    // A travelling ripple on the free edge. Keep the hoist pinned.
    float span=clamp(localCoord.z*.249,0.,1.);
    float phase=localCoord.z*2.82-flagPhase*4.36+localCoord.y*.38;
    float wind=(.39*sin(phase)+.21*sin(phase*.55+flagPhase*.8))*span;
    wp.xz+=vec2(.6917,.7222)*wind;
    wp.y+=.17*span*cos(phase*.61);
   }
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const surfaceFrag=common+/*glsl*/`
 varying vec3 wp,vLocal;
 varying vec4 paint;
 uniform float railHead;
 float seam(float t,float w){
  float aa=max(fwidth(t)*.7,.0005);
  return (1.-smoothstep(w-aa,w+aa,abs(fract(t+.5)-.5)))*(1.-smoothstep(.27,.72,aa));
 }
 void main(){
  vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
  vec3 face=abs(normalize(cross(dFdx(vLocal),dFdy(vLocal))));
  vec2 uv=face.y>.6?vLocal.xz:vec2(face.x>face.z?vLocal.z:vLocal.x,vLocal.y);
  float mode=paint.a;
  vec3 base=paint.rgb;
  float dist=length(cameraPosition-wp);
  float detail=1.-smoothstep(32.,172.,dist);
  if(mode>.5&&mode<1.5){
   // Split-face granite, staggered ashlar coursing, edge bevels, weathering.
   float r=uv.y/.69;
   float q=uv.x/(1.54+.68*hash(vec2(floor(r),.72)))+.51*floor(r);
   float c=hash(floor(vec2(q,r)));
   float grit=valueNoise(uv*12.)-.5;
   float joint=max(seam(r,.026),seam(q,.011));
   float lip=max(seam(r+.046,.023),seam(q+.018,.009));
   float stain=valueNoise(uv*vec2(1.2,.093));
   base*=.81+.19*c+.115*stain+.11*grit*detail+.064*lip-.31*joint;
   base+=vec3(.023,.017,.005)*(c-.5);
   base*=.77+.23*smoothstep(0.,5.3,wp.y);
  }else if((mode>1.5&&mode<2.5)||mode==11.){
   float row=uv.x/.155;
   float g=hash(vec2(floor(row),0.));
   float cut=uv.y/2.09+floor(row)*.51;
   float grain=valueNoise(uv*vec2(127.,2.4));
   float nail=seam(row-.31,.044)*seam(cut+.039,.006);
   base*=.82+.21*g+detail*(.18*grain-.42*nail)-.38*max(seam(row,.018),seam(cut,.0015));
  }else if(mode>2.5&&mode<3.5){
   float spread=fwidth(uv.x)*7.;
   if(spread>.99||max(seam((uv.x+uv.y)*6.4,.042),seam((uv.x-uv.y)*6.4,.042))<.5)discard;
  }else if((mode>3.5&&mode<4.5)||mode==12.||mode==13.){
   vec2 slab=uv/1.46;
   base*=.87+.055*hash(floor(slab))+.09*valueNoise(uv*.65)+.079*valueNoise(uv*43.)*detail-.29*max(seam(slab.x,.003),seam(slab.y,.003));
  }else if((mode>4.5&&mode<5.5)||mode==10.){
   base*=.89+.14*valueNoise(uv*.31)+.16*valueNoise(uv*48.)*detail;
  }else if(mode>5.5&&mode<6.5){
   // Tight vertical bars on the park rail. Resolve to open air in the distance.
   if(fwidth(uv.x)>.145||seam(uv.x/.142,.077)<.44)discard;
  }else if(mode>6.5&&mode<7.5){
   // Overlapping hipped shingle courses. Run perpendicular to the pitch.
   float row=vLocal.y/.096;
   float joint=(face.x>face.z?vLocal.z:vLocal.x)/.238+.48*floor(row);
   base*=.82+.18*hash(floor(vec2(row,joint)))+.13*valueNoise(uv*43.)*detail
       -.29*seam(row,.049)-.15*seam(joint,.022)+.058*seam(row+.102,.069);
  }else if(mode>7.5&&mode<8.5){
   float row=vLocal.y/.149;
   base*=.946+.048*hash(vec2(floor(row),0.))-.25*seam(row,.036)
       +.051*seam(row-.079,.051)+.046*detail*valueNoise(uv*vec2(4.2,91.));
  }else if(mode>8.5&&mode<9.5){
   float cut=uv.x/.625;
   base*=.94+.095*valueNoise(uv*39.)-.25*seam(cut,.008)-.16*seam(uv.x/.041,.066);
  }
  vec3 c=illuminate(base,wp,n,.89+.07*n.y,visibility(wp,n));
  if(mode==4.&&n.y>.7&&wp.y<24.)c+=pavementLight(wp,base);
  if(mode>=11.&&uDusk>0.&&n.y>.7){
   // Analytic deck lighting stays on the walkway. The ground map has no
   // record of these lamps, so they cannot light the street below.
   bool mb=mode==13.;
   float bay=mb?${manhattanBay}:${brooklynBay};
   float x=mod(vLocal.x,bay)-.5*bay;
   float u=vLocal.x-x;
   float tower=abs(max(u,-${BB}-u));
   float across=mb?abs(vLocal.z)-17.02:(tower<17.?abs(vLocal.z)-6.93:vLocal.z-1.03);
   float d2=x*x+across*across;
   float pool=(1.-smoothstep(.19,.25*bay*bay,d2))/(1.+.072*d2);
   c+=base*(mb?vec3(.81,.611,.397):vec3(.973,.639,.287))*pool*uDusk;
  }
  if(mode==10.&&uDusk>0.){
   // Paired cab headlights along the surveyed rail bed. Limit their spill
   // to the track under the upper roadway, ahead of the leading bulkhead.
   float ahead=vLocal.x-railHead-11.3;
   float side=abs(abs(vLocal.z+12.545)-1.138);
   float width=.83+.09*max(0.,ahead);
   float pool=smoothstep(.5,5.,ahead)*(1.-smoothstep(8.,56.,ahead));
   pool*=smoothstep(-984.,-906.,railHead)*(1.-smoothstep(484.,552.,railHead));
   c+=vec3(.32,.277,.187)*pool*uDusk/(1.+side*side/(width*width));
  }
  gl_FragColor=vec4(finish(c,wp),1.);
 }`
export class Skin {
 positions:number[]=[];local:number[]=[];pigment:number[]=[];index:number[]=[]
 constructor(public f:Front){}
 quad(a:V,b:V,c:V,d:V,color:number,kind=0){
  const k=this.positions.length/3
  for(const p of [a,b,c,d]){
   this.local.push(...p);this.positions.push(...this.f.at(...p))
   this.pigment.push((color>>16)/255,((color>>8)&255)/255,(color&255)/255,kind)
  }
  this.index.push(k,k+1,k+2,k,k+2,k+3)
 }
 // Four corresponding corners on the two end sections of a tapered solid.
 solid(a:V[],b:V[],color:number,kind=1){
  this.quad(a[0],a[1],a[2],a[3],color,kind);this.quad(b[0],b[1],b[2],b[3],color,kind)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   this.quad(a[i],a[j],b[j],b[i],color,kind)
  }
 }
 block(u:number,d:number,bottom:number,top:number,length:number,width:number,c:number,l2=length,w2=width,kind=1){
  const ring=(y:number,l:number,w:number):V[]=>[[u-l/2,y,d-w/2],[u+l/2,y,d-w/2],[u+l/2,y,d+w/2],[u-l/2,y,d+w/2]]
  this.solid(ring(bottom,length,width),ring(top,l2,w2),c,kind)
 }
 strip(a:number,b:number,y:number,h:number,d:number,width:number,c:number,m=0,d2=d,w2=width){
  this.quad([a,y,d-width/2],[a,y,d+width/2],[b,h,d2+w2/2],[b,h,d2-w2/2],c,m)
 }
 wall(a:number,b:number,y:number,h:number,d:number,height:number,c:number,m=0,d2=d){
  this.quad([a,y,d],[a,y+height,d],[b,h+height,d2],[b,h,d2],c,m)
 }
 finish(name:string,shadows=true,motion?:BridgeMotion){
  if(!this.positions.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
  g.setAttribute('localCoord',new T.Float32BufferAttribute(this.local,3))
  g.setAttribute('pigment',new T.Float32BufferAttribute(this.pigment,4))
  g.setIndex(this.index);g.computeBoundingSphere()
  const lights=this.f.kit.palette.lights
  const mat=new T.ShaderMaterial({vertexShader:surfaceVert,fragmentShader:surfaceFrag,side:T.DoubleSide,
   defines:motion?{CLOTH:1}:{},uniforms:motion?{...lights,flagPhase:motion.wind}:lights})
  const mesh=new T.Mesh(g,mat);mesh.name=name
  if(shadows)mesh.layers.enable(1)
  this.f.kit.group.add(mesh)
 }
}
const roll=new T.Quaternion(),axisY=new T.Vector3(0,1,0),axisZ=new T.Vector3(0,0,1)
const angleQ=new T.Quaternion()
// The width of a sloping box remains horizontal, even on steep approaches.
function run(f:Front,a:number,b:number,y:number,h:number,d:number,thick:number,width:number,c:number){
 const rot=angleQ.setFromAxisAngle(axisY,f.yaw).multiply(roll.setFromAxisAngle(axisZ,Math.atan2(h-y,b-a)))
 f.kit.put('box',...f.at((a+b)*.5,(y+h)*.5,d),Math.hypot(b-a,h-y)+.025,thick,width,c,'matte',rot)
}
function bar(f:Front,a:V,b:V,dia:number,color:number,round=false){
 f.kit.beam(f.at(...a),f.at(...b),dia,color,'matte',round?'rod':'box')
}
function lod(dst:T.Group,group:T.Group,p:V,range:number){
 const levels=new T.LOD()
 levels.position.set(...p);group.position.copy(levels.position).negate()
 levels.addLevel(group,0);levels.addLevel(new T.Group(),touch?range*.78:range,.09)
 levels.name=group.name+' detail'
 dst.add(levels)
}

function brooklynTower(f:Front,skin:Skin,t:number){
 const base=(a:number,b:number,l:number,w:number,c:number,topL=l,topW=w)=>skin.block(t,0,a,b,l,w,c,topL,topW)
 // Scour line, dressed water table, battered shaft and deck-seat cornice.
 base(-3,1.45,19.35,44.2,0x716d65)
 base(1.45,3.15,18.6,43.24,ash)
 base(3.15,32.87,17.98,42.67,0xa79f91,15.1,40.9)
 base(32.87,34.6,15.18,41.12,stone,16.03,41.8)
 base(34.6,35.1,16.2,41.94,ash)
 base(35.1,36.3,16.36,42.2,coping)
 base(36.3,36.96,15.45,41.35,stone)
 const spring=61.75, apex=72.82, rise=apex-spring,half=5.16,center=7.92
 const r=(rise*rise+half*half)/(2*half), theta=Math.asin(rise/r)
 const piers:[number,number][]=[[-16.52,6.88],[0,5.52],[16.52,6.88]]
 for(const [d,w] of piers){
  skin.block(t,d,36.96,76.9,14.42,w,stone,11.35,w)
  // The narrow buttress at the nose of each pier projects ahead of the spandrel.
  for(const end of sides){
   skin.block(t+end*6.14,d,37.02,77.37,3.18,w*.72,0xb4a992,1.54,w*.73)
   f.box(t+end*6.37,76.44,d,1.8,.36,w*.82,ash)
   f.box(t+end*6.34,76.83,d,1.92,.46,w*.9,coping)
  }
 }
 for(const side of sides){
  const d=side*center
  for(const sign of sides){
   const point=(a:number,y:number,k:number):V=>[t+a,spring+(r+y)*Math.sin(k),d+sign*(half-r+(r+y)*Math.cos(k))]
   const length=14
   for(let j=0;j<length;j++){
    const k=theta*j/length,l=theta*(j+1)/length
    // Wedge-shaped blocks form the vault over both open road tunnels.
    const vault=(i:number):V[]=>{
     const front=point(-5.77,0,i),back=point(5.77,0,i)
     return [front,back,[back[0],76.9,back[2]],[front[0],76.9,front[2]]]
    }
    skin.solid(vault(k),vault(l),stone)
    for(const end of sides){
     const lip=(i:number):V[]=>[point(end*5.65,-.03,i),point(end*6.34,-.03,i),point(end*6.34,1.48,i),point(end*5.65,1.48,i)]
     skin.solid(lip(k),lip(l),j%3===1?0xc5b69e:0xbaad96,0)
     bar(f,point(end*6.36,1.47,k),point(end*6.36,1.47,l),.14,coping)
     bar(f,point(end*6.37,.03,k),point(end*6.37,1.47,k),.044,ash)
    }
   }
   for(const end of sides){
    const u=t+end*6.7,z=d+sign*(half+.68)
    f.box(u,spring-.16,z,1.14,.49,1.58,coping)
    f.box(u,spring-.57,z,1.09,.22,1.38,ash)
   }
  }
 }
 // Cornices, parapet and three saddle caps.
 base(76.88,77.58,12.07,40.57,0xaea18c,13.05,41.1)
 base(77.58,78.18,13.09,41.23,coping)
 base(78.18,82.55,11.8,40.01,stone)
 base(82.55,82.94,12.15,40.19,ash)
 base(82.94,83.46,12.52,40.55,lime)
 for(const [d,w] of piers){
  skin.block(t,d,83.46,84.34,12.86,w+.44,coping,12.1,w)
  for(const end of sides){
   f.box(t+end*6.4,80.33,d,1.42,4.76,w-.34,0xb8ad98)
   f.box(t+end*7.13,80.32,d,.16,2.24,w*.57,0x968b78)
   f.box(t+end*7.23,80.32,d,.09,1.91,w*.53,stone)
   for(const s of sides)f.box(t+end*7.06,80.34,d+s*(w*.5-.51),.39,4.21,.48,coping)
  }
 }
 // Lanterns at the promenade overlooks and bronze plaque panels.
 for(const end of sides){
  const u=t+end*7.84
  f.box(u,44.83,0,.23,3.43,3.13,ash)
  f.box(u+end*.126,44.83,0,.09,3.12,2.87,0x514d43)
  for(let j=0;j<7;j++)f.box(u+end*.19,45.77-j*.24,0,.034,.065,j%3===0?1.23:2.05,0x988870)
 }
 f.tube(t,84.3,0,.136,9.68,shadow,'matte','rod')
 // The cloth shader bends all thirteen stripes with one continuous phase.
 const flag=(v:number,k:number):V=>[t+v*.72,93.63-2.15*k-.32*v+.14*Math.sin(v*7),4.02*v+.32*Math.sin(v*11)]
 for(let j=0;j<14;j++){
  const a=j/14,b=(j+1)/14
  for(let i=0;i<13;i++){
   const c=j<6&&i<7?0x354970:i%2?0xe3e3de:0xb1323b
   skin.quad(flag(a,i/13),flag(b,i/13),flag(b,(i+1)/13),flag(a,(i+1)/13),c,-1)
  }
 }
}
function manhattanTower(f:Front,skin:Skin,t:number){
 // Pink-grey masonry supporting two tapering riveted steel bents.
 skin.block(t,0,-3,1.5,21.6,41.8,0x615d57)
 skin.block(t,0,1.5,6.48,20.7,40.84,0xa49789,17.1,39.1)
 skin.block(t,0,6.48,7.1,17.4,39.31,coping)
 const taper=(y:number)=>4.88-(y-9)*.038
 const col=(d:number,s:number,y:number):V=>[t+s*(taper(y)+.015),y,d]
 for(const sign of sides){
  const d=sign*10.42
  skin.block(t,d,7.1,8.17,11,13.26,ash,10.48,12.7)
  for(const z of [sign*6.04,sign*14.8]){
   skin.block(t,z,8.17,9.35,10.17,2.42,navy,9.68,2.01,0)
   skin.block(t,z,9.35,98.9,9.75,1.42,blue,3.03,1.39,0)
   // Narrow corner flanges and horizontal cover plates read at street level.
   for(const s of sides){
    bar(f,col(z,s,9.3),col(z,s,98.75),.38,azure)
    for(const q of sides)bar(f,col(z+.65*q,s,9.36),col(z+.65*q,s,98.9),.21,navy)
   }
   for(let y=11;y<98;y+=5.4)f.box(t,y,z,2*taper(y)+.25,.23,1.69,navy)
   for(const [y,w,h,c] of [[97.6,2.3,.55,azure],[98.25,2.63,.4,navy],[98.96,2.85,1,blue],[99.66,3.21,.44,azure],[100.75,2.47,1.83,blue],[101.88,2.9,.49,navy]]){
    f.box(t,y,z,w+1.31,h,w,c)
   }
   f.tube(t,102.1,z,1.47,.63,azure,'matte','rod')
   f.kit.put('ball',...f.at(t,103.4,z),1.93,2.09,1.93,0x7b959e)
   f.tube(t,104.3,z,.39,1.66,blue,'matte','cone')
   f.tube(t,105.71,z,.09,1.27,navy,'matte','rod')
  }
  // The hollow side bays have X-bracing above and below the roadways.
  for(const s of sides){
   for(const [lo,hi] of [[9.5,19.6],[19.6,30],[30,40.6],[54.3,65.3],[65.3,76.3],[76.3,87.4],[87.4,97.7]]){
    for(const q of sides){
     const a=col(d+4.05*q,s,lo),b=col(d-4.05*q,s,hi)
     bar(f,a,b,.63,blue)
     bar(f,[a[0]+s*.31,lo,a[2]],[b[0]+s*.31,hi,b[2]],.139,azure)
    }
    bar(f,col(d-4.38,s,lo),col(d+4.38,s,lo),.59,navy)
    f.box(t+s*taper((lo+hi)/2),(lo+hi)/2,d,.75,1.69,1.3,blue)
   }
   // Central arched opening beneath the roadway, visible down Washington St.
   for(let j=0;j<14;j++){
    const point=(i:number):V=>{
     const k=Math.PI*i/14,y=31.8+5.69*Math.sin(k)
     return col(Math.cos(k)*5.61,s,y)
    }
    if(sign>0){
     const a=point(j),b=point(j+1)
     bar(f,a,b,.94,azure)
     bar(f,[a[0],a[1]+.8,a[2]],[b[0],b[1]+.8,b[2]],.55,navy)
     if(j%2===0)bar(f,a,col(a[2],s,40.65),.35,blue)
    }
   }
  }
  // Flared hoods on each outer path.
  f.box(t,46.1,d*1.67,10.72,.36,3.91,blue)
  for(const s of sides)bar(f,[t+s*4.55,43.1,sign*15.75],[t+s*4.55,46.12,sign*19.19],.34,azure)
 }
 for(const y of [40.28,54.35,65.15,76.1,87.2,97.8]){
  const l=taper(y)*2
  f.box(t,y,0,l,.69,30.46,blue)
  for(const s of sides){
   const u=t+s*l*.5
   f.box(u,y+.25,0,.33,.2,30.41,azure)
   f.box(u,y-.31,0,.45,.33,30.43,navy)
  }
 }
 // Lattice crossheads spanning the continuous central opening.
 for(const side of sides){
  for(const [a,b] of [[54.6,65.05],[65.45,76.05],[76.45,87.1],[87.48,97.69]]){
   for(const q of sides)bar(f,col(q*5.74,side,a),col(-q*5.74,side,b),.68,blue)
  }
  for(const y of [52.5,95.82]){
   const step=29.5/20
   bar(f,col(-14.75,side,y),col(14.75,side,y),.39,azure)
   for(let i=0;i<20;i++){
    const z=-14.75+step*i
    bar(f,col(z,side,y+1.8*(i%2)),col(z+step,side,y+1.8*(1-i%2)),.26,blue)
   }
  }
 }
}

// Each slender stay becomes one camera-facing ribbon. Its projected footprint
// covers at least one pixel. Analytical coverage avoids dashed-looking cables
// in the non-multisampled WebKit render target without thickening the skyline.
class Wires {
 position:number[]=[];tangent:number[]=[];halfWidth:number[]=[];index:number[]=[]
 constructor(public f:Front){}
 add(a:V,b:V,diameter:number){
  const p=this.f.at(...a),q=this.f.at(...b),idx=this.position.length/3
  const tangent=new T.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize().toArray()
  this.position.push(...p,...p,...q,...q)
  for(const sign of [-1,1,-1,1]){
   this.tangent.push(...tangent);this.halfWidth.push(sign*.5*diameter)
  }
  this.index.push(idx,idx+1,idx+2,idx+2,idx+1,idx+3)
 }
 finish(mb:boolean){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.position,3))
  g.setAttribute('direction',new T.Float32BufferAttribute(this.tangent,3))
  g.setAttribute('halfWidth',new T.Float32BufferAttribute(this.halfWidth,1))
  g.setIndex(this.index);g.computeBoundingSphere()
  const height={value:768},tint={value:mb?new T.Vector3(.18,.25,.32):new T.Vector3(.37,.31,.25)}
  const mat=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,
   uniforms:{...this.f.kit.palette.lights,screenHeight:height,wireColor:tint},
   vertexShader:`
    attribute vec3 direction;
    attribute float halfWidth;
    uniform float screenHeight;
    varying vec3 wp;
    varying vec2 widthData;
    void main(){
     vec3 across=cross(direction,cameraPosition-position);
     across*=inversesqrt(max(dot(across,across),.000001));
     float z=-(viewMatrix*vec4(position,1.)).z;
     float pixel=2.*max(z,0.)/(projectionMatrix[1][1]*screenHeight);
     float extent=halfWidth+sign(halfWidth)*pixel;
     widthData=vec2(extent,abs(halfWidth));
     wp=position+across*extent;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
   fragmentShader:common+`
    uniform vec3 wireColor;
    varying vec2 widthData;
    varying vec3 wp;
    void main(){
     float pixel=max(fwidth(widthData.x),.00005);
     float cover=min(sat(2.*widthData.y/pixel),sat((widthData.y-abs(widthData.x))/pixel+.5));
     if(cover<.009)discard;
     // These camera-facing ribbons have no stable surface normal. Use
     // skylight on the round cable, independent of the luminous necklace.
     vec3 cable=wireColor*mix(vec3(.68+.32*daylight),vec3(.208,.265,.368),sqrt(uNight));
     gl_FragColor=vec4(finish(cable,wp),cover);
    }`
  })
  mat.forceSinglePass=true
  const mesh=new T.Mesh(g,mat),viewport=new T.Vector4()
  mesh.name='Suspension hangers and stays'
  mesh.onBeforeRender=renderer=>{height.value=renderer.getCurrentViewport(viewport).w}
  this.f.kit.group.add(mesh)
 }
}

// One point batch per crossing. Screen-space cores stay legible as the
// cables narrow to subpixel lines at waterfront distances.
function necklace(f:Front,mb:boolean,lamps:number[]){
 const g=new T.BufferGeometry(),viewport=new T.Vector4(),height={value:1}
 g.setAttribute('position',new T.Float32BufferAttribute(lamps,3))
 const mat=new T.ShaderMaterial({
  uniforms:{uDusk:f.kit.palette.lights.uDusk,viewportHeight:height},
  blending:T.AdditiveBlending,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float viewportHeight;
   uniform float uDusk;
   varying float strength;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    float distanceM=length(p.xyz);
    float px=viewportHeight*projectionMatrix[1][1]*.5/max(-p.z,1.);
    float sky=smoothstep(.03,.92,uDusk);
    strength=sky*(1.-smoothstep(890.,2400.,distanceM))*(.65+.35*smoothstep(.6,2.8,px));
    gl_PointSize=clamp(4.35+px*1.39,4.35,52.);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying float strength;
   void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float r2=dot(q,q);
    vec3 glow=vec3(1.,.51,.12)*.48*exp(-5.4*r2);
    vec3 core=vec3(1.,.90,.67)*1.12*(1.-smoothstep(.018,.16,r2));
    gl_FragColor=vec4((glow+core)*strength,1.);
   }`
 })
 const points=new T.Points(g,mat)
 points.name=(mb?'Manhattan':'Brooklyn')+' Bridge · necklace'
 points.onBeforeRender=r=>{height.value=r.getCurrentViewport(viewport).w}
 f.kit.group.add(points)
}

function suspension(f:Front,mb:boolean){
 const lamps:number[]=[]
 const length=mb?MB:BB,anchor=mb?MA:BA
 const wires=new Wires(f)
 const cable=(u:number,side:number,outer:boolean):V=>{
  const s=station(u,length)
  const k=s<0?(1+2*s/length)**2:Math.max(0,1-s/anchor)
  const y=mb?(s<0?54.8+44.68*k:39.9+59.58*k**1.64):
    s<0?47.4+33.78*k:11.5+69.68*k**1.42
  const d=mb?outer?14.8:6.04:outer?12.77+3.39*k:2.49-1.21*k
  return [u,y,d*side]
 }
 for(const side of sides)for(const outer of [false,true]){
  for(const [start,end] of [[-length-anchor,-length],[-length,0],[0,anchor]]){
   const n=Math.round((end-start)/(mb?4.06:3.85))
   let a=cable(start,side,outer)
   for(let j=1;j<=n;j++){
    const u=mix(start,end,j/n),b=cable(u,side,outer)
    bar(f,a,b,mb?.55:.434,mb?0xb1c4c8:0xa7967d,true)
    const y=deck(u,mb)+(mb?6.1:3.95)
    if(outer&&j%3===1&&b[1]>y+.32&&Math.abs(station(u,length))>6)
     lamps.push(...f.at(u,b[1]+(mb?.41:.34),b[2]))
    if(b[1]>y+.28&&Math.abs(station(u,length))>((mb||outer)?9:24)){
     wires.add(b,[u,y,side*(mb?outer?14.8:6.04:outer?12.75:2.48)],mb?.091:.071)
    }
    a=b
   }
  }
  if(!mb){
   // The four diagonal fans distinguish Roebling's bridge from a pure suspension.
   for(const t of [-length,0])for(const sign of sides){
    for(let i=0;i<24;i++){
     const u=t+sign*(24.5+i*5.29),y=deck(u,false)+3.99
     wires.add([t+sign*5.48,77.93+(i%4)*.29,side*(outer?15.65:1.7)],
       [u,y,side*(outer?12.75:2.48)],i%4===0?.095:.067)
    }
   }
  }
 }
 wires.finish(mb)
 necklace(f,mb,lamps)
}
// First-return controls along the side roadway. These two carriageways
// stay separate well beyond the Manhattan anchorage (NOAA tile 985197).
function upperLift(u:number,length:number){
 if(u>=0)return 6.17*(1-clamp((station(u,length)-510)/251,0,1))
 return slope(station(u,length),[[0,6.17],[490,6.7],[550,6.31],[640,4.61],[700,2.86],[744,1.37]])
}
function deckPanels(f:Front,skin:Skin,mb:boolean){
 const length=mb?MB:BB,anchor=mb?MA:BA
 const knots=mb?[-MB-744,-MB-724,-MB-710,-MB-665,-MB-610,-MB-490,-MB-340,-MB-MA,-MB,0,MA,510,610,658,700,815]:
  [-BB-805,-BB-675,-BB-BA,-BB-26,-BB-17,-BB,-BB+17,-BB+26,-26,-17,0,17,26,BA,465,558,605,675]
 const edge=mb?15.65:13.08,paint=mb?blue:brown
 for(let k=1;k<knots.length;k++){
  const st=knots[k-1],end=knots[k],n=Math.ceil((end-st)/15.3)
  for(let j=0;j<n;j++){
   const a=mix(st,end,j/n),b=mix(st,end,(j+1)/n),u=(a+b)/2
   const ya=deck(a,mb),yb=deck(b,mb),s=station(u,length)
   const susp=s<anchor
   const w=edge+(susp?0:mb?0:2.07)
   const ha=mb?mbFoot(a):walk(a),hb=mb?mbFoot(b):walk(b)
   // Structural deck. Girders occupy the lower part of the clearance envelope.
   run(f,a,b,ya-.624,yb-.624,0,1.02,w*2,asphalt)
   skin.strip(a,b,ya,yb,0,w*2,asphalt,5)
   const haUpper=ya+upperLift(a,length)
   const hbUpper=yb+upperLift(b,length)
   if(!mb&&u<558){
    const wa=plaza(a),wb=plaza(b)
    skin.strip(a,b,ha,hb,0,wa*2,susp?0xb89777:concrete,susp?11:12,0,wb*2)
    skin.strip(a,b,ha-.32,hb-.32,0,wa*2,iron,0,0,wb*2)
    for(const q of sides)skin.wall(a,b,ha-.32,hb-.32,q*wa,.32,brown,0,q*wb)
   }
   for(const q of sides){
    run(f,a,b,ya-.87,yb-.87,q*(w-.35),.93,.57,susp?paint:ash)
    if(mb){
     // Two upper carriageways, lower centre roadway and the four track beds.
     const rail=s<565
     if(rail){
      skin.strip(a,b,ya+.02,yb+.02,q*10.43,8.29,0x333333,q<0?10:5)
      for(const z of [7.49,8.96,11.81,13.28])run(f,a,b,ya+.135,yb+.135,q*z,.21,.135,0xb3b4ab)
     }
     if(haUpper>ya+.04||hbUpper>yb+.04){
      run(f,a,b,haUpper-.569,hbUpper-.569,q*10.43,.89,8.69,0x585859)
      skin.strip(a,b,haUpper,hbUpper,q*10.43,8.69,0x5b5a59,5)
      for(const z of [6.13,14.73])run(f,a,b,haUpper+.42,hbUpper+.42,q*z,.88,.26,0x929d9c)
     }
     if(a>=-length-724&&b<=658){
      run(f,a,b,ha-.34,hb-.34,q*17.38,.44,3.19,0x82837f)
      skin.strip(a,b,ha,hb,q*17.38,3.19,0x98958d,13)
      for(const r of sides)run(f,a,b,ha-.105,hb-.105,q*17.38+r*1.542,.246,.108,navy)
      for(const z of [15.84,18.93])run(f,a,b,ha+1.33,hb+1.33,q*z,.093,.1,navy)
     }
    }else{
     if(q<0)skin.strip(a,b,ya+.015,yb+.015,-11.04,2.44,0x54776c)
     run(f,a,b,ya+.45,yb+.45,q*(w-.22),.86,.24,susp?copper:0xb8b6ac)
     if(u<558){
      // Painted timber rail tops return around the tower plazas.
      bar(f,[a,ha+1.13,q*(plaza(a)-.06)],[b,hb+1.13,q*(plaza(b)-.06)],.124,0x614932)
     }
    }
    if(susp){
     for(const z of [mb?14.8:12.74,mb?6.04:2.48]){
      const top=mb?6.03:4.09
      run(f,a,b,ya+top,yb+top,q*z,.36,.37,paint)
      run(f,a,b,ya+.08,yb+.08,q*z,.44,.44,paint)
      for(let r=0;r<2;r++){
       const v=mix(a,b,r*.5),x=mix(a,b,(r+1)*.5),j=deck(v,mb),l=deck(x,mb)
       if(mb||Math.abs(station((v+x)/2,length))>17||z>10){
        f.box(v,j+top*.5,q*z,.345,top,.36,paint)
        bar(f,[v,j+(r?top:0),q*z],[x,l+(r?0:top),q*z],mb?.41:.27,paint)
       }
      }
     }
    }
   }
   if(susp||mb){
    f.box(a,ya-1.11,0,.52,.61,w*2+.35,paint)
    if(!mb&&Math.abs(s)>20){
     for(const q of sides)f.box(a,ya+4,q*7.61,.23,.22,10.25,tan)
     // Leave the elevated timber walkway open between the inner trusses.
    }
   }
  }
 }
}
function deckDetail(dst:T.Group,palette:Finishes,terrain:HeightField,axis:Axis,mb:boolean){
 const length=mb?MB:BB,anchor=mb?MA:BA
 const start=mb?-MB-724:-BB-805,end=mb?658:558
 const chunks=Math.ceil((end-start)/181)
 for(let j=0;j<chunks;j++){
  const kit=new Kit(palette,terrain),f=axis.front(kit),skin=new Skin(f)
  const first=mix(start,end,j/chunks),last=mix(start,end,(j+1)/chunks)
  const n=Math.ceil((last-first)/3.52)
  const metal=mb?navy:copper
  for(let i=0;i<n;i++){
   const a=mix(first,last,i/n),b=mix(first,last,(i+1)/n)
   const h=mb?mbFoot(a):walk(a),y=mb?mbFoot(b):walk(b)
   const s=Math.abs(station(a,length)),susp=station(a,length)<anchor
   const road=deck(a,mb),h2=deck(b,mb)
   for(const side of sides){
    // Mottled paint, metal hand rails, individual stanchions and an open mesh.
    const d=side*(mb?18.93:plaza(a)-.06),e=side*(mb?18.93:plaza(b)-.06)
    const height=mb?2.51:1.14
    skin.wall(a,b,h+.18,y+.18,d,height-.27,mb?0x505454:0x584534,mb?3:6,e)
    f.box(a,h+height*.5,d,.106,height,.103,metal)
    bar(f,[a,h+.16,d],[b,y+.16,e],.13,metal)
    bar(f,[a,h+height-.07,d],[b,y+height-.07,e],.067,metal)
    if(mb){
     const z=side*15.84
     f.box(a,h+1.18,z,.118,2.41,.1,blue)
     skin.wall(a,b,h,y,z,2.32,navy,3)
     bar(f,[a,h+2.35,z],[b,y+2.35,z],.097,blue)
    }else if(susp&&s>27){
     bar(f,[a,road+4.01,side*2.47],[b,h2+.1,side*2.47],.129,0x947151)
     bar(f,[a,road+4.01,side*12.75],[b,h2+.1,side*12.75],.129,0x7f634d)
     if(i%2===0)bar(f,[a,road+4,side*2.47],[b+3.48,deck(b+3.48,false)+4,side*12.75],.137,brown)
    }
    if(i%3===0){
     const da=road+.035,db=h2+.035
     if(mb){
      skin.strip(a,b,da,db,side*1.77,.14,line)
      const lift=(u:number)=>upperLift(u,MB)
      skin.strip(a,b,da+lift(a),db+lift(b),side*10.42,.14,line)
     }else{
      skin.strip(a,b,da,db,side*6,.136,line)
      if(side===1)skin.strip(a,b,da,db,9.18,.139,line)
      else skin.strip(a,b,da,db,-10.98,.104,gold)
     }
    }
    if(i%2===0){
     const z=side*(mb?5.37:2.91)
     skin.strip(a,b,road+.035,h2+.035,z,.127,gold)
    }
   }
   if(i%11===0&&s>15){
    for(const side of sides){
     const z=side*(mb?14.74:12.74),l=mb?6.17:0
     if(mb&&station(a,length)>500)continue
     f.tube(a,road+l,z,.159,7.56,0x7a8180,'matte','rod')
     bar(f,[a,road+l+6.91,z],[a,road+l+7.76,z-side*2.9],.119,0x899294)
     f.box(a,road+l+7.77,z-side*3.1,.39,.18,1.11,0xbcbdb3)
     f.box(a,road+l+7.661,z-side*3.1,.334,.06,.94,0xf5e1bf,'dusk')
    }
   }
  }
  const bay=mb?manhattanBay:brooklynBay
  for(let k=Math.ceil(first/bay-.5);(k+.5)*bay<last;k++){
   const u=(k+.5)*bay
   if(mb){
    const h=mbFoot(u)
    for(const q of sides){
     f.tube(u,h,q*15.86,.097,3.48,navy,'matte','rod')
     f.box(u,h+3.44,q*16.46,.09,.121,1.26,blue)
     f.box(u,h+3.42,q*17.02,.558,.16,.38,navy)
     f.box(u,h+3.325,q*17.02,.48,.051,.313,0xffedcb,'dusk')
    }
   }else{
    const h=walk(u),d=plaza(u)-.15
    for(const q of d>3?sides:[1]){
     f.tube(u,h,q*d,.152,4.06,iron,'matte','rod')
     f.tube(u,h,q*d,.331,.51,iron,'matte','rod')
     f.box(u,h+3.84,q*(d-.46),.122,.13,1.07,iron)
     f.kit.put('ball',...f.at(u,h+4.13,q*(d-.9)),.46,.62,.46,0xf0dfae,'dusk')
     f.tube(u,h+4.36,q*(d-.9),.62,.32,iron,'matte','cone')
    }
   }
  }
  skin.finish('Handrails and lane markings',false)
  // Do not use transparent cutouts to cast rectangular shadow silhouettes.
  lod(dst,kit.flush('Deck furniture',false),f.at((first+last)/2,32,0),348)
 }
}

// Transverse barrel vault, with a skew option to carry Water St through
// the Manhattan Bridge anchorage without closing the street.
function vault(f:Front,skin:Skin,u:number,left:number,right:number,r:number,y:number,top:number,width:number,skew=0){
 const col=0xa49885
 const pt=(x:number,h:number,d:number):V=>[u+x+skew*d,h,d]
 const section=(x1:number,x2:number,low:number,high:number,d:number):V[]=>[
   pt(x1,low,d),pt(x2,low,d),pt(x2,high,d),pt(x1,high,d)]
 for(const [a,b] of [[-left,-r],[r,right]]){
  if(b-a<.001)continue
  skin.solid(section(a,b,-1,top,-width),section(a,b,-1,top,width),col)
 }
 const point=(t:number,w:number,d:number):V=>pt(Math.cos(t)*(r+w),y+Math.sin(t)*(r+w),d)
 for(let i=0;i<24;i++){
  const a=i*Math.PI/24,b=(i+1)*Math.PI/24
  const segment=(d:number):V[]=>[point(a,0,d),point(b,0,d),pt(r*Math.cos(b),top,d),pt(r*Math.cos(a),top,d)]
  skin.solid(segment(-width),segment(width),col)
  for(const q of sides){
   const band=(d:number):V[]=>[point(a,-.02,d),point(b,-.02,d),point(b,1.06,d),point(a,1.06,d)]
   skin.solid(band(width*q),band((width+.31)*q),i%4===0?stone:coping,0)
   bar(f,point(a,1.09,(width+.32)*q),point(b,1.09,(width+.32)*q),.16,ash)
  }
 }
}
function anchorages(f:Front,skin:Skin,mb:boolean){
 const l=mb?MB:BB,a=mb?MA:BA
 for(const q of sides){
  const u=q>0?a:-l-a
  if(mb){
   if(q>0)continue // Brooklyn-side barrel and masonry are built in archway.ts
   const x=u+17*q
   vault(f,skin,x,29.8,29.8,7.9,12.14,30.88,22.58,q===1?-.452:0)
   for(const sign of sides){
    const d=sign*21.5
    for(const v of [-14.6,14.6]){
     const pos=x+v-(q>0?.452*d:0)
     skin.block(pos,d,0,37.19,10.2,4.52,0xa99f8e,8.63,4.11)
     f.box(pos,23.23,d,10.7,.91,4.61,coping)
     f.box(pos,36.68,d,9.62,.71,4.66,coping)
     f.box(pos,37.52,d,9.96,.92,4.68,ash)
    }
    skin.block(u+10*q,d,29.91,42.32,32,4.36,0xad9e8a)
    f.box(u+10*q,42.5,d,32.42,.74,7.62,coping)
    f.box(u+10*q,43.29,d,33.54,.89,8.08,stone)
    f.box(u+10*q,44.03,d,32.66,.64,7.51,coping)
    for(let j=-2;j<=2;j++){
     const pos=u+10*q+j*5.32
     f.box(pos,39.93,d+sign*2.18,3.58,3.75,.19,0x655d52)
     f.box(pos,39.97,d+sign*2.31,3.1,3.29,.17,0x938a7c)
    }
    // Open galleries, with clear headroom above the two separated paths.
    f.box(u+10*q,40.26,sign*17.32,31.3,1.44,4.63,ash)
    skin.block(u+2*q,sign*12.01,24,32.3,29.9,8.8,ash)
   }
  }else{
   skin.block(u,0,-2,23.8,39.26,36.27,0xb3a795,37.14,35.52)
   f.box(u,23.79,0,38.26,.61,36.63,coping)
   skin.block(u,0,23.9,26.31,37.61,34.95,stone)
   for(const sign of sides){
    const d=sign*17.9
    for(const dz of [-14.6,0,14.6]){
     const x=u+dz
     skin.block(x,d,-2,25.6,4.34,1.33,ash)
     f.box(x,25.62,d,5.1,.74,1.71,coping)
    }
    for(let j=-1;j<=1;j+=2){
     const x=u+j*7.42
     f.box(x,13.61,d,7.6,10.2,.47,0x786e61)
     f.box(x,13.59,d+sign*.24,6.33,9.46,.22,0x302d2c)
     for(const k of [-1,0,1])f.box(x+1.7*k,13.65,d+sign*.37,.1,9.29,.15,iron)
    }
   }
  }
 }
}
function viaducts(f:Front,skin:Skin,mb:boolean){
 const rows=mb?[281,333,362,401,449,504,517,561,603,642,687]:
  [190,248,317,342,403,443,481,535,593,640]
 const stonePiers=mb?280:335
 for(const u of [...rows,...Array.from({length:mb?12:15},(_,i)=>-(mb?MB+298:BB+322)-i*30)]){
  const top=deck(u,mb)-1.15
  const road=Math.min(f.h(u),top-1.25)
  if(mb&&u>0&&u<=stonePiers)continue
  const width=mb?30.2:29.1
  f.box(u,top-.67,0,2.61,1.3,width,mb?blue:ash)
  for(const sign of sides){
   const d=sign*(mb?11.17:10.49)
   const base=Math.min(road,f.h(u,d))-2.13
   const high=top-base
   if(mb&&u>0){
    // Riveted open trestles under the Brooklyn approach.
    f.box(u,base+high/2,d,1.63,high,1.54,blue)
    f.box(u,base+1.8,d,3.09,4.2,2.76,ash)
    for(const r of sides){
     bar(f,[u,top-1,d],[u,top-5.81,d+r*3.91],.53,navy)
     f.box(u+r*.78,base+high/2,d,.14,high,1.84,azure)
    }
   }else{
    skin.block(u,d,base,top-1.25,3.83,5.3,ash,2.91,4.47)
    f.box(u,top-1.62,d,3.54,.79,5.23,coping)
   }
  }
 }
 if(!mb){
  vault(f,skin,454,28,27,7.9,13.03,21.43,9.09)
  vault(f,skin,493,12,10,5.7,14.38,21.27,9.09)
 }
}
function connectWalk(kit:Kit,path:V[],width:number){
 for(let j=1;j<path.length;j++){
  const [x,z,h]=path[j-1],[X,Z,H]=path[j]
  const f=kit.face([x,z],[X,Z])
  run(f,-.21,f.l+.21,h-.17,H-.17,0,.34,width,concrete)
  for(const q of sides){
   const d=q*(width*.5-.06)
   run(f,-.22,f.l+.22,h+.48,H+.48,d,.96,.169,0xa9a59b)
   run(f,-.22,f.l+.22,h+1.015,H+1.015,d,.09,.19,iron)
  }
 }
}

// Canal Street. Use the measured street elevation at the arch and a common
// grade for the approach, plaza, and camera. See docs/CANAL.md.
const portalU=-1231.75,portalD=4.56,portalY=19.44
const canalEnd=-1284
const canalEdges:XZ[]=[[canalEnd,18.34],[-1264,18.86],[-1236,portalY],[-1227,portalY],[-MB-744,19.79],[-MB-724,mbFoot(-MB-724)]]
const canalGrade=(u:number)=>slope(u,canalEdges)
const plazaWidths:XZ[]=[[-1284,28.3],[-1266,28.3],[-1236,13.341],[-1227,13.341],[-1218,19.18],[-1192,19.18]]
const canalWidth=(u:number)=>slope(u,plazaWidths)
const canalCenter=(u:number)=>portalD*clamp((-u-1192.056)/34.944,0,1)
const arcPoint=(side:number,t:number):XZ=>[portalU-2.88-30.34*t,portalD+side*(12.73+13.04*(1-(1-t)**2.12))]
function canalFloor(u:number,d:number){
 if(u<canalEnd||u> -MB-724)return
 if(u>=-MB-744&&Math.abs(Math.abs(d)-17.38)>1.5)return
 if(Math.abs(d-canalCenter(u))>canalWidth(u)-.14)return
 if(u>=-1218&&u< -MB-744){
  const t=(u+1218)/(1218-MB-744)
  for(const q of sides){
   const mid=mix(q*7.884+portalD*.67,q*10.43,t)
   if(Math.abs(d-mid)<mix(2.22,4.345,t))return mix(canalGrade(-1218)+.071,deck(-MB-744,true)+upperLift(-MB-744,MB),t)
  }
 }
 return canalGrade(u)
}
export const canalBin=1087221
export function canalSolids(){
 const solids:import('./data').Block[]=[]
 const pier=(poly:XZ[],base:number,top:number,ground=1)=>{
  solids.push([canalBin,20,base,top,1,0,0,[poly.flatMap(([u,d])=>manhattan.at(u,d))],'',ground])
 }
 const box=(a:number,b:number,d:number,e:number,y:number,h:number,f=1)=>pier([[a,d],[a,e],[b,e],[b,d]],y,h,f)
 for(const q of sides){
  const a=portalU-4.18,b=portalU+4.16
  box(a,b,portalD+q*5.47,portalD+q*11.93,18.4,40.82)
  for(let i=0;i<10;i++){
   const d=i*.548,e=d+.548
   box(a,b,portalD+q*d,portalD+q*e,26.16+Math.sqrt(Math.max(0,5.48**2-e*e)),37.25,0)
  }
  for(let j=0;j<8;j++){
   const [u,v]=arcPoint(q,j/8),[x,z]=arcPoint(q,(j+1)/8)
   pier([[u,v-q*.75],[u,v+q*1.75],[x,z+q*1.75],[x,z-q*.75]],17.7,31.1)
  }
 }
 return solids
}
function canal(group:T.Group,palette:Finishes,terrain:HeightField){
 const k=new Kit(palette,terrain),f=manhattan.front(k),s=new Skin(f)
 const span=portalU,m=portalD,y=portalY
 // A domed opening with a two-sided band of individual voussoirs.
 const face=k.face(manhattan.at(span,m),manhattan.at(span,m+1))
 const ashlar=new Skin(face)
 vault(face,ashlar,0,11.93,11.93,5.48,26.16,36.53,4.15)
 ashlar.finish('Canal Street barrel vault')
 const bone=0xd6cebc,ashwhite=0xbfb69e,rough=0x968d7b
 for(const q of sides){
  const d=m+q*8.654
  for(const [y1,y2,w,b,c] of [[17.53,20.16,6.97,9.05,rough],[20.16,20.59,7.01,9.29,bone],[20.59,21.08,6.94,8.98,ashwhite],[26.07,26.48,6.7,8.812,bone]]){
   s.block(span,d,y1,y2,b,w,c)
  }
  for(const side of sides){
   const a=span+side*4.109
   // Projecting obelisk, dark door, paired jambs and a triangular pediment.
   s.block(a,d,21.06,24.44,1.082,4.356,ashwhite)
   f.box(a+side*.57,22.395,d,.096,2.604,1.55,0x372f24)
   for(const v of sides)f.box(a+side*.61,22.568,d+v*.949,.245,2.948,.337,bone)
   f.box(a+side*.62,24.049,d,.61,.274,2.965,bone)
   for(const v of sides)bar(f,[a+side*.77,24.24,d+v*1.567],[a+side*.77,25.06,d],.244,bone)
   s.block(a,d,25.233,34.61,1.174,3.382,bone,.563,2.244)
   for(const v of sides){
    f.box(a+side*.574,27.456,d+v*1.705,.227,4.18,.328,ashwhite)
    bar(f,[a+side*.479,30.574,d+v*.112],[a+side*.459,31.91,d+v*1.692],.336,ashwhite)
   }
   for(let j=0;j<8;j++)f.box(a+side*.648,25.25+j*.166,d,.213,.049,3.041-j*.22,rough)
   f.box(a+side*.408,31.735,d,.21,3.683,1.289,ashwhite)
   k.put('ball',...f.at(a+side*.701,31.879,d),.465,.951,.951,bone)
  }
 }
 for(const [lo,hi,w,b,c] of [[35.55,35.82,24.41,8.872,ashwhite],[35.82,36.29,24.788,9.4,bone],
   [36.29,36.73,25.56,9.928,rough],[36.73,37.171,25.97,10.225,bone],[37.17,40.078,24.29,8.577,ashwhite],
   [40.078,40.328,24.48,8.896,rough],[40.328,40.768,25.1,9.126,bone]]){
  s.block(span,m,lo,hi,b,w,c)
 }
 for(const side of sides){
  f.box(span+side*4.303,38.798,m,.175,2.821,13.33,bone)
  for(let j=-16;j<=16;j++)f.box(span+side*4.817,36.022,m+j*.737,.458,.393,.413,bone)
  for(const v of sides){
   f.box(span+side*4.491,38.697,m+v*8.995,.298,2.813,2.976,bone)
   f.box(span+side*4.687,38.674,m+v*8.995,.21,2.322,2.484,rough)
   k.put('ball',...f.at(span+side*4.778,38.72,m+v*8.991),.52,1.436,1.436,ashwhite)
  }
 }
 // Two curving screens. Six radial Tuscan columns per side between
 // anchored ends, piers in the rear, paired shafts at the open ends.
 for(const q of sides){
  const point=(j:number)=>arcPoint(q,j/7)
  for(let j=0;j<7;j++){
   const [u,d]=point(j),[a,b]=point(j+1)
   for(const [c,h,l,w] of [[rough,18.931,1.523,3.39],[bone,19.673,.348,3.744],[ashwhite,29.381,.767,3.261],[bone,30.021,.542,3.536],[ashwhite,30.437,.277,3.778],[bone,30.743,.374,3.91]]){
    const g=k.face(f.xz(u,d),f.xz(a,b))
    g.box(g.l*.5,h,0,g.l+.247,l,w,c)
   }
   const v=mix(u,a,.5),z=mix(d,b,.5)
   s.block(v,z+q*1.486,19.24,29.171,2.672,1.151,ashwhite)
   f.box(v,29.717,z+q*1.576,2.28,1.518,.72,bone)
  }
  const shaft=(x:number,z:number)=>{
   const y0=canalGrade(x)
   const top=29.013
   f.tube(x,y0+.802,z,1.261,top-y0-.802,bone,'matte','drum')
   for(const [h,r,len] of [[y0+.279,1.876,.539],[y0+.817,1.637,.217],[y0+1.034,1.482,.149],[28.312,1.422,.177],[28.489,1.629,.281],[28.77,1.864,.226]])f.tube(x,h,z,r,len,ashwhite,'matte','drum')
   f.box(x,28.965,z,1.971,.382,1.971,bone)
   f.box(x,31.063,z,2.348,.422,2.384,ashwhite)
  }
  for(let j=1;j<=6;j++){
   const [u,d]=point(j)
   shaft(u,d-q*.77)
  }
  for(const r of [0,7]){
   const [x,d]=point(r)
   s.block(x,d,17.32,30.247,2.762,3.623,ashwhite)
   f.box(x,30.79,d,3.351,1.094,4.137,bone)
   if(r)for(const side of sides)shaft(x-1.57,d+1.198*side)
  }
 }

 // The lower roadway passes through the arch. The side decks flare to
 // meet the forecourt, finishing the two walkways beside the bridge.
 const top=(u:number)=>canalGrade(u)
 const width=canalWidth,center=canalCenter
 const trace=[canalEnd,-1274,-1266,-1264,-1256,-1248,-1242,-1236,-1227,-1218,-1208,-1199,-MB-744]
 for(let j=0;j<trace.length-1;j++){
  const a=trace[j],b=trace[j+1],x=center(a),z=center(b)
  const wa=width(a),wb=width(b),h=top(a),t=top(b)
  const rd=(u:number)=>mix(10.75,31.32,clamp((u+1226)/33.94,0,1))
  s.strip(a,b,h,t,x,rd(a),asphalt,5,z,rd(b))
  for(const q of sides){
   const ia=x+q*rd(a)/2,ib=z+q*rd(b)/2
   s.quad([a,h+.031,ia],[a,h+.031,x+q*wa],[b,t+.031,z+q*wb],[b,t+.031,ib],0xab9e8c,4)
   s.wall(a,b,h-.081,t-.081,ia,.115,bone,0,ib)
   s.wall(a,b,h-7.166,t-7.166,x+wa*q,7.17,rough,1,z+wb*q)
   s.strip(a,b,h+.043,t+.043,x+q*(rd(a)/2-.343),.139,line,0,z+q*(rd(b)/2-.343))
   for(let i=0;i<3;i++){
    const p=i/3,r=p+.159
    s.strip(mix(a,b,p),mix(a,b,r),mix(h,t,p)+.041,mix(h,t,r)+.041,mix(x,z,p)+q*1.721,.095,line,0,mix(x,z,r)+q*1.721)
   }
   if(j>5){
    const edge=(i:number)=>center(i)+q*(width(i)-.15)
    bar(f,[a,h+.641,edge(a)],[b,t+.641,edge(b)],.248,ashwhite)
    s.wall(a,b,h,t,edge(a),.547,ashwhite,1,edge(b))
   }
  }
 }
 for(const q of sides){
  const a=-MB-744,b=-MB-724,h=canalGrade(a),t=canalGrade(b)
  run(f,a,b,h-.219,t-.219,q*17.38,.438,3.19,0x95938b)
  for(const side of sides){
   const d=q*(17.38+side*1.5)
   for(const y0 of [.1,.633,1.13])run(f,a,b,h+y0,t+y0,d,.093,.109,navy)
   for(let i=0;i<=8;i++)f.box(mix(a,b,i/8),mix(h,t,i/8)+.56,d,.094,1.12,.086,blue)
  }
  // The upper carriageways join the approach from opposite sides.
  const rampBase=canalGrade(-1218)+.071,rampTop=deck(a,true)+upperLift(a,MB),mid=q*7.884+m*.67
  s.strip(-1218,a,rampBase,rampTop,mid,4.44,0x636163,5,q*10.43,8.69)
  for(const side of sides){
   const start=mid+side*2.22,end=q*10.43+side*4.345
   s.quad([-1218,rampBase,start],[a,rampTop,end],[a,h-.11,end],[-1218,rampBase-.145,start],0x777267,4)
   bar(f,[-1218,rampBase+.052,start],[a,rampTop+.052,end],.11,bone)
  }
  for(const u of [-1279,-1267.5,-1214,-1195]){
   const d=center(u)+q*(width(u)-1.973),l=top(u)
   f.tube(u,l,d,.119,6.9,iron)
   f.tube(u,l,d,.302,.873,iron)
   f.tube(u,l+6.874,d,.457,.058,iron)
   k.put('ball',...f.at(u,l+7.273,d),.517,.794,.517,0xe1d9b9,'lit')
   f.tube(u,l+7.566,d,.446,.268,iron,'matte','cone')
  }
 }
 s.finish('Canal Street forecourt')
 group.add(k.flush('Manhattan Bridge · arch and colonnade'))
}

export class BridgeMotion{
 readonly wind={value:0}
 readonly wheel=new T.Group()
 private frustum=new T.Frustum()
 private matrix=new T.Matrix4()
 private flags=[0,-BB].map(u=>{
  const [x,z]=brooklyn.at(u)
  return new T.Sphere(new T.Vector3(x,92,z),5)
 })
 private horses=new T.Sphere(new T.Vector3(-793.35,6,-1492.1),9)
 update(cam:T.PerspectiveCamera,dt:number,enabled:boolean){
  if(!enabled)return false
  const close=(s:T.Sphere,range:number)=>s.center.distanceToSquared(cam.position)<range*range
  const carousel=close(this.horses,245)
  if(!carousel&&!this.flags.some(s=>close(s,570)))return false
  this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const turning=carousel&&this.frustum.intersectsSphere(this.horses)
  const blowing=this.flags.some(s=>close(s,570)&&this.frustum.intersectsSphere(s))
  if(turning)this.wheel.rotation.y=(this.wheel.rotation.y-dt*.31)%(Math.PI*2)
  if(blowing)this.wind.value+=dt
  return turning||blowing
 }
}

function crossing(group:T.Group,palette:Finishes,terrain:HeightField,mb:boolean,motion?:BridgeMotion){
 const axis=mb?manhattan:brooklyn,name=mb?'Manhattan Bridge':'Brooklyn Bridge'
 const kit=new Kit(palette,terrain),f=axis.front(kit),skin=new Skin(f)
 for(const t of [0,mb?-MB:-BB]){
  if(mb)manhattanTower(f,skin,t)
  else brooklynTower(f,skin,t)
 }
 suspension(f,mb)
 deckPanels(f,skin,mb)
 anchorages(f,skin,mb)
 viaducts(f,skin,mb)
 if(!mb)connectWalk(kit,approach,3.88)
 skin.finish(name+' masonry and decks',true,motion)
 group.add(kit.flush(name))
 deckDetail(group,palette,terrain,axis,mb)
}
export function bridges(palette:Finishes,terrain:HeightField,motion=new BridgeMotion()):T.Group{
 const group=new T.Group()
 group.name='East River and the Heights'
 crossing(group,palette,terrain,false,motion)
 crossing(group,palette,terrain,true)
 canal(group,palette,terrain)
 promenade(group,palette,terrain)
 expressway(group,palette,terrain)
 carousel(group,palette,terrain,motion)
 courts(group,palette,terrain)
 pitches(group,palette,terrain)
 piers(group,palette,terrain)
 landing(group,palette,terrain)
 sailboats(group,palette,terrain)
 return group
}

// Heights Promenade and the two offset highway decks below. The DEM correctly
// describes Furman Street, so these surfaces must remain independent of it.
function bench(f:Front,u:number,y:number,d:number){
 for(let i=0;i<5;i++){
  f.box(u,y+.465,d+.264-i*.108,2.46,.071,.092,0x876444)
  f.box(u,y+.565+i*.095,d-.243-i*.022,2.46,.081,.069,0x806345)
 }
 for(const q of sides){
  const x=u+q*.92
  f.box(x,y+.231,d,.092,.46,.41,black)
  f.box(x,y+.385,d,.091,.095,.61,black)
  bar(f,[x,y+.356,d-.243],[x,y+.975,d-.419],.081,black)
  f.box(x,y+.646,d,.071,.056,.511,black)
  f.box(x,y+.51,d+.205,.057,.27,.057,black)
 }
}
function overlookDeck(kit:Kit,xz:XZ,y:number,r:number,start:number,arc:number){
 const [x,z]=xz
 kit.pole(x,y-1.15,z,2*r,1.15,0xb3aca1,'matte','disc')
 const n=Math.ceil(arc*r/2.39)
 for(let j=0;j<n;j++){
  const point=(i:number):XZ=>[x+Math.cos(start+arc*i/n)*(r-.17),z+Math.sin(start+arc*i/n)*(r-.17)]
  const f=kit.face(point(j),point(j+1))
  f.trim(y+.12,0,.25,.27,ash)
  f.trim(y+1.15,0,.095,.104,black)
  for(let k=0;k<10;k++)f.box(f.l*k/10,y+.65,0,.042,1.06,.042,black)
 }
}
function promenade(group:T.Group,palette:Finishes,terrain:HeightField){
 const kit=new Kit(palette,terrain),f=heights.front(kit),skin=new Skin(f)
 const n=41,L=promenadeEnd
 const rng=random(37848)
 const clear=(u:number)=>[39,117,217,350,428,477].some(i=>Math.abs(u-i)<6.8)
 for(let i=0;i<n;i++){
  const a=i*L/n,b=(i+1)*L/n,ya=promY(a),yb=promY(b)
  // Promenade concrete cantilever, expansion joints and garden shoulder.
  run(f,a,b,ya-.524,yb-.524,-9.5,1.039,19,0xa7a192)
  skin.strip(a,b,ya,yb,-9.5,19,0xc0bcb1,4)
  run(f,a,b,ya-.82,yb-.82,-.061,.26,.46,0x716e66)
  run(f,a,b,ya+.105,yb+.105,-.235,.22,.502,0xbab4a6)
  run(f,a,b,ya+1.159,yb+1.159,-.218,.109,.117,0x202725)
  run(f,a,b,ya+.951,yb+.951,-.218,.056,.067,0x28332e)
  run(f,a,b,ya+.356,yb+.356,-.218,.052,.061,0x27302e)
  skin.wall(a,b,ya+.223,yb+.223,-.218,.923,0x28302e,6)
  for(let k=0;k<5;k++){
   const u=mix(a,b,k/5)
   f.box(u,promY(u)+.689,-.22,.092,.978,.11,0x26332d)
   f.box(u,promY(u)+.262,-.22,.183,.138,.184,0x333c35)
  }
  if(i%2===1&&!clear(a)){
   f.tube(a,ya,-6.35,.31,.56,black,'matte','rod')
   f.tube(a,ya+.543,-6.35,.165,3.34,black,'matte','rod')
   f.tube(a,ya+3.84,-6.35,.365,.14,0x233336,'matte','rod')
   palette.lanterns.push(f.xz(a,-6.35))
   f.kit.put('ball',...f.at(a,ya+4.338,-6.35),.626,.917,.626,0xe3dcc4,'dusk')
   f.tube(a,ya+4.7,-6.35,.65,.28,0x263436,'matte','cone')
   f.tube(a,ya+4.96,-6.35,.115,.18,0x202722,'matte','rod')
  }
  for(let j=0;j<3;j++){
   const u=a+(b-a)*(j+.5)/3,y=promY(u)
   if(clear(u))continue
   f.box(u,y+.091,-12.42,(b-a)/3+.01,.181,9.07,0x706d41,'foliage')
   f.box(u,y+.17,-7.79,(b-a)/3+.012,.34,.283,ash)
   f.box(u,y+.62,-7.76,(b-a)/3+.02,.082,.097,0x2b342f)
   for(const z of [-1.45,0,1.45])f.box(u+z,y+.48,-7.76,.063,.46,.087,0x27332c)
   if(rng()<.72)bench(f,u,y,-6.78)
   for(let k=0;k<4;k++){
    const v=u+(rng()-.5)*3.71
    kit.put('hedge',...f.at(v,y+.423+rng()*.22,-8.5-rng()*1.31),
     .94+rng()*1.28,.59+rng()*.73,.78+rng()*.78,[0x505437,0x656039,0x495235,0x514834][k],'foliage',rng()*4)
   }
  }
  // Set-back retaining wall with two independent elevated carriageways.
  run(f,a,b,ya-8.26,yb-8.26,-9.2,15.72,1.53,0x77766c)
  for(const [drop,d] of [[5.44,-.62],[10.95,4.71]]){
   const y=ya-drop,h=yb-drop
   run(f,a,b,y-.54,h-.54,d,1.07,12.62,0xa69e8c)
   skin.strip(a,b,y,h,d,12.61,asphalt,5)
   run(f,a,b,y+.48,h+.48,d+6.21,.97,.3,0xa69f92)
   run(f,a,b,y+1.036,h+1.036,d+6.2,.15,.433,0x7e827b)
   run(f,a,b,y-.61,h-.61,d+6.32,.17,.11,0x665e57)
   for(const z of [-2.02,1.64])skin.strip(a,a+3.21,y+.02,y+.028,d+z,.156,line)
   f.box(a,y-.69,d,.39,.72,12.72,ash)
   bar(f,[a,y-3.23,d-6.1],[a,y-.7,d+3.5],.82,0x807a71)
  }
 }
 const ramp=(d:number)=>promY(427.6)+.109*(d+18.95)
 skin.solid([[423.64,ramp(-23.2),-23.2],[431.56,ramp(-23.2),-23.2],[431.56,ramp(-18.95),-18.95],[423.64,ramp(-18.95),-18.95]],
   [[423.64,ramp(-23.2)-.51,-23.2],[431.56,ramp(-23.2)-.51,-23.2],[431.56,ramp(-18.95)-.51,-18.95],[423.64,ramp(-18.95)-.51,-18.95]],concrete,4)
 skin.finish('Heights promenade and BQE decks',false)
 const north=northTurn.front(kit)
 north.box(25.3,promY(0)-.5,8.01,51.4,1,16.02,concrete)
 for(let i=0;i<21;i++){
  north.box(i*2.43,promY(0)+.57,.22,.11,1.14,.098,black)
  north.box(i*2.43+1.2,promY(0)+1.112,.22,2.45,.094,.107,black)
  north.box(i*2.43+1.2,promY(0)+.18,.22,2.45,.36,.339,ash)
 }
 overlookDeck(kit,overlook,promY(0)+.028,11.23,3.12,4.17)
 overlookDeck(kit,southEnd,promY(L)+.032,6.48,-.4,4.15)
 group.add(kit.flush('Brooklyn Heights Promenade'))
}
function expressway(group:T.Group,palette:Finishes,terrain:HeightField){
 const kit=new Kit(palette,terrain)
 // Centreline samples from NYC elevated structure outlines. Road levels
 // converge east of the crossing and at the Atlantic Avenue trench.
 const north:V[]=[[-1133.83,-944.89,13.64],[-1119,-974,13.44],[-1103,-1001,13.38],[-1070,-1034,13.51],[-995,-1098,14.1],
  [-954,-1124,15.21],[-916,-1143,17],[-860,-1166,19.45],[-808,-1181,20.51],[-769,-1185,20.06],[-729,-1186,19.78],[-694,-1185,19.45],
  [-625,-1176,19.12],[-535,-1161,20.89],[-449,-1145,21.34],[-324,-1120,20.85],[-281,-1105,21.75],[-246,-1088,22.21],
  [-196,-1050,21.84],[-155,-1005,21.75],[-109,-945,19.84],[-80,-921,18.72]]
 const south:V[]=[[-1300.2,-488.81,14.95],[-1332,-401,15.32],[-1358,-327,15.51],[-1370,-281,15.92],[-1376,-230,16.28],[-1378,-197,16.05],[-1380,-158,14.52]]
 for(const route of [north,south])for(let j=1;j<route.length;j++){
  const [x,z,h]=route[j-1],[X,Z,H]=route[j]
  const f=kit.face([x,z],[X,Z]),l=f.l
  for(const level of [0,1]){
   const fade=(v:number)=>route===north?clamp((v-4)/12,0,1):clamp((v-1)/5,0,1)
   const y=h-level*5.51*(1-fade(j-1)),k=H-level*5.51*(1-fade(j))
   const d=route===north?(level?-6.12:.68):(level?5.33:-1.28)
   run(f,-.84,l+.84,y-.57,k-.57,d,1.15,12.21,0x918a7c)
   run(f,-.89,l+.89,y-.06,k-.06,d,.14,11.8,asphalt)
   for(const q of sides)run(f,-.7,l+.7,y+.43,k+.43,d+q*5.91,.91,.39,0xb5afa0)
   for(let u=0;u<l-3.2;u+=10.24)for(const q of sides){
    run(f,u,u+3.17,mix(y,k,u/l)+.032,mix(y,k,(u+3.17)/l)+.032,d+q*1.8,.032,.147,line)
   }
   for(let i=0;i<Math.ceil(l/34);i++){
    const u=l*i/Math.ceil(l/34),b=f.h(u,d)-1.85,top=mix(y,k,u/l)-1
    if(top-b<2.41)continue
    f.box(u,(top+b)*.5,d,2.11,top-b,3.11,ash)
    f.box(u,top-.63,d,2.49,1.26,11.8,concrete)
   }
  }
 }
 group.add(kit.flush('Brooklyn-Queens Expressway approaches'))
}

// Crown maxima are observations of tree-like objects, not a tree census.
export function waterfrontTrees():import('./trees').Tree[]{
 const crowns:[number,number,number][]=[
 /* begin crown samples */
 [-1123,-1342,11],[-1088,-1338,22],[-1118,-1327,17],[-1137,-1325,22],[-1108,-1325,21],[-1116,-1321,17],
 [-1130,-1318,11],[-1130,-1305,12],[-1150,-1300,10],[-1138,-1299,21],[-1157,-1291,21],[-1170,-1285,9],
 [-1146,-1281,9],[-1175,-1277,10],[-1105,-1271,10],[-1156,-1270,13],[-1180,-1266,8],[-1150,-1265,23],
 [-1107,-1260,9],[-1172,-1259,15],[-1160,-1253,12],[-1152,-1251,15],[-1117,-1247,14],[-1177,-1245,9],
 [-1201,-1242,13],[-1167,-1240,9],[-1120,-1233,16],[-1170,-1233,9],[-1169,-1228,8],[-1154,-1227,21],
 [-1182,-1224,13],[-1124,-1224,14],[-1152,-1217,8],[-1216,-1212,23],[-1180,-1212,23],[-1134,-1211,20],
 [-1142,-1208,14],[-1223,-1204,6],[-1242,-1197,21],[-1141,-1194,13],[-1155,-1186,23],[-1141,-1186,11],
 [-1171,-1181,9],[-1147,-1178,14],[-1160,-1176,22],[-1183,-1167,10],[-1237,-1165,5],[-1140,-1165,21],
 [-1244,-1160,23],[-1227,-1160,5],[-1204,-1158,9],[-1216,-1158,9],[-1182,-1157,24],[-1237,-1154,6],
 [-1196,-1152,10],[-1204,-1151,10],[-1214,-1151,22],[-1158,-1127,4],[-1160,-1096,3],[-1163,-1088,3],
 [-1172,-1072,3],[-1225,-959,3],[-1227,-949,36],[-1264,-859,36],[-1278,-857,3],[-1280,-801,20],
 [-1304,-773,36],[-1299,-752,6],[-1319,-698,3],[-1402,-560,3],[-1394,-553,3],[-1410,-541,3],
 [-1402,-537,3],[-1417,-515,3],[-1448,-434,3],[-1459,-419,3],[-1467,-394,3],[-1487,-354,3],
 [-1491,-339,3],[-1501,-317,8],[-1506,-298,8],[-1511,-287,5],[-1518,-269,8],[-1528,-255,3],
 [-1533,-221,23],[-1544,-203,7],[-1537,-196,22],[-1543,-190,9],[-1548,-185,9],[-1562,-174,10],
 [-1548,-163,3],[-1717,-323,4],[-1710,-320,4],[-1698,-314,4],[-1686,-307,6],[-1673,-303,4],
 [-1659,-295,8],[-1637,-285,8],[-1687,-281,3],[-1623,-280,4],[-1731,-275,3],[-1684,-273,3],
 [-1741,-272,3],[-1629,-271,3],[-1607,-271,9],[-1650,-270,3],[-1635,-262,3],[-1726,-260,3],
 [-1642,-257,3],[-1692,-256,3],[-1636,-256,3],[-1606,-253,8],[-1589,-251,3],[-1749,-250,10],
 [-1692,-250,3],[-1592,-246,3],[-1609,-245,9],[-1683,-241,3],[-1634,-240,3],[-1599,-239,9],
 [-1592,-236,9],[-1669,-233,3],[-1603,-233,3],[-1585,-233,9],[-1688,-226,3],[-1653,-220,3],
 [-1607,-211,3],[-1623,-210,3],[-1608,-188,3],[-1593,-180,9],[-865,-1507,21],[-898,-1499,3],
 [-897,-1493,3],[-919,-1471,21],[-849,-1466,7],[-832,-1461,6],[-880,-1457,3],[-816,-1457,3],
 [-897,-1452,3],[-835,-1448,3],[-866,-1447,20],[-810,-1444,36],[-799,-1444,36],[-789,-1443,36],
 [-823,-1443,19],[-761,-1443,8],[-607,-1533,3],[-566,-1491,3],[-613,-1489,21],[-570,-1481,3],
 [-629,-1475,3],[-572,-1473,3],[-581,-1469,3],[-651,-1465,4],[-576,-1465,4],[-595,-1464,21],
 [-564,-1464,3],[-570,-1460,3],[-743,-1452,3],[-573,-1451,3],[-653,-1445,5],[-663,-1444,3],
 [-635,-1444,8],
 /* end crown samples */
 ]
 // Pier 3 opened after the LiDAR survey. Planting bands follow the aerial.
 const axis=new Axis(-1476,-859,156,71)
 const rng=random(48763)
 for(let i=0;i<47;i++){
  const u=16+rng()*134,d=i<21?14+rng()*14:i<42?72+rng()*16:28+rng()*42
  const [x,z]=axis.at(i<42?u:13+rng()*15,d)
  if(crowns.some(([a,b])=>(a-x)**2+(b-z)**2<18))continue
  crowns.push([x,z,4+rng()*6])
 }
 // Supplemental canopy at Old Fulton Street and the bridge-side garden.
 crowns.push([-1012,-1342,11],[-1013,-1333,10],[-977,-1345,8],[-967,-1352,13],
  [-962,-1360,14],[-968,-1362,12],[-984,-1364,9],[-994,-1394,13],[-987,-1388,10],
  [-978,-1396,22],[-971,-1395,22],[-966,-1382,19],[-955,-1374,13],
  [-983,-1412,15],[-982,-1418,8],[-956,-1398,21])
 return crowns.map(([x,z,diameter],i)=>[x,z,diameter,0,0,11815+i*137])
}

function carousel(group:T.Group,palette:Finishes,terrain:HeightField,motion:BridgeMotion){
 const pavilion=new Kit(palette,terrain),kit=new Kit(palette,terrain),detail=new Kit(palette,terrain)
 const x=-793.35,z=-1492.1,y=3.01
 const building=new Axis(x,z,1,0).front(pavilion)
 const brass=0xd4a355,rouge=0x95352c,ivory=0xe6d6a8
 const tau=2*Math.PI
 const ring=(a:number,r:number,h:number):V=>[Math.cos(a)*r,y+h,Math.sin(a)*r]
 // Jean Nouvel pavilion. The square envelope contains a circular roof light.
 building.box(0,y-.16,0,22.42,.33,22.52,0xc8c4bb)
 for(const s of sides){
  for(const q of sides){
   building.box(s*10.62,y+4.27,q*10.63,.24,8.52,.24,0xb4b9b5)
   building.box(s*9.11,y+4.26,q*9.11,.35,8.52,.35,0xd9dbd2)
  }
  for(let i=-4;i<5;i++){
   building.box(i*2.15,y+4.26,s*10.78,.046,8.51,.082,0x99a9ae)
   building.box(s*10.78,y+4.26,i*2.15,.082,8.51,.046,0x99a9ae)
  }
  for(const h of [.11,8.03,8.48]){
   building.box(0,y+h,s*10.77,21.78,.183,.24,0xb4bdbb)
   building.box(s*10.77,y+h,0,.24,.183,21.78,0xb4bdbb)
  }
 }
 const glass=new T.Mesh(new T.BoxGeometry(21.55,8.27,21.56),new T.ShaderMaterial({
  uniforms:palette.lights,transparent:true,depthWrite:false,
  vertexShader:`varying vec3 wp,wn;
    void main(){wp=(modelMatrix*vec4(position,1.)).xyz;wn=normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:common+`
   varying vec3 wp,wn;
   uniform samplerCube envTex;
   uniform float reflectOn;
   void main(){
    vec3 v=normalize(cameraPosition-wp);
    vec3 r=reflect(-v,wn);
    vec3 tint=skyColor(r)*vec3(.79,.92,.98);
    if(reflectOn>.5&&probe<.5)tint=mix(tint,textureCube(envTex,r).rgb,.53);
    float spec=pow(sat(dot(r,sun)),230.)*daylight;
    float fresnel=pow(1.-sat(dot(v,wn)),3.);
    gl_FragColor=vec4(finish(tint+vec3(.3*spec),wp),.23+.46*fresnel);
   }`
 }))
 glass.position.set(x,y+4.22,z);glass.name="Jane’s Carousel · clear pavilion"
 pavilion.group.add(glass)
 building.box(0,y+8.41,0,21.94,.65,21.91,0x959c99)
 building.tube(0,y+8.72,0,16.57,.39,0x394a4b,'matte','disc')
 building.tube(0,y+9.09,0,16.26,.22,0x78938c,'matte','disc')
 for(let i=0;i<32;i++)bar(building,ring(i*tau/32,.15,9.34),ring(i*tau/32,8.13,9.34),.056,0x435e5b)
 group.add(pavilion.flush("Jane’s Carousel · glass house"))
 const f=new Axis(x,z,1,0).front(kit),skin=new Skin(f)
 f.tube(0,y+.012,0,15.71,.22,0x895639,'matte','disc')
 f.tube(0,y+.232,0,15.55,.097,0xc79d6e,'matte','disc')
 f.tube(0,y+.328,0,6.97,3.96,rouge,'matte','disc')
 f.tube(0,y+3.81,0,15.71,.42,0x8e3026,'matte','disc')
 f.tube(0,y+4.16,0,15.81,.22,brass,'matte','disc')
 f.tube(0,y+6.72,0,1.42,.67,brass,'matte','disc')
 for(let i=0;i<40;i++){
  const a=i*tau/40,b=(i+1)*tau/40,m=(a+b)*.5
  skin.quad(ring(a,7.88,4.38),ring(b,7.88,4.38),ring(b,.51,6.81),ring(a,.51,6.81),i%2?0xdab779:0xa0412c)
  bar(f,ring(a,7.87,4.36),ring(a,.56,6.83),.056,ivory)
  bar(f,ring(a,7.79,3.79),ring(b,7.79,3.79),.125,brass)
  const [u,h,v]=ring(m,7.85,4.01)
  kit.put('hedge',...f.at(u,h,v),.19,.53,.92,i%3?ivory:0x8eb1a4,'matte',-m)
  for(const j of [0,.33,.66]){
   detail.put('hedge',...f.at(...ring(mix(a,b,j),7.89,3.756)),.129,.14,.129,0xffdf88,'lit')
  }
  if(i%2===0){
   const [d,l,w]=ring(a,3.51,2.01)
   kit.box(x+d,l,z+w,.16,3.08,.87,brass,-a)
   kit.box(x+d*1.02,l,z+w*1.02,.21,2.84,.71,0x76969b,-a,'glass')
   bar(f,ring(a,3.44,3.25),ring(a,7.79,3.89),.19,brass)
  }
 }
 // Three concentric rows of small original carved-horse silhouettes.
 const coats=[0xe4d6bd,0x804329,0xc79462,0xf1e4c2,0x4d3323,0xd6cbbb]
 const rng=random(1922)
 for(let i=0;i<16;i++)for(let j=0;j<3;j++){
  const a=tau*i/16+j*.036,r=4.23+1.31*j,h=1.24+.26*rng()
  const [px,py,pz]=ring(a,r,h)
  const horse=detail.face([x+px,z+pz],[x+px-Math.sin(a),z+pz+Math.cos(a)])
  const coat=coats[(i+3*j)%coats.length],trim=i%3===0?0x286762:rouge
  f.tube(px,y+.31,pz,.049,3.52,brass,'matte','rod')
  const mass=(u:number,v:number,d:number,w:number,c:number)=>{
   detail.put('hedge',...horse.at(u,py+v,0),d,w,w*.71,c,'matte',horse.yaw)
  }
  mass(0,0,1.42,.69,coat);mass(-.39,.017,.73,.72,coat)
  mass(.5,.286,.56,.79,coat);mass(.71,.638,.568,.397,coat)
  mass(.893,.568,.453,.232,coat);mass(.414,.51,.301,.486,0x453226)
  mass(-.08,.317,.71,.257,trim)
  bar(horse,[-.58,py+.16,0],[-.91,py-.55,0],.137,0x493327)
  bar(horse,[.57,py+.74,0],[.47,py+.973,0],.083,coat)
  for(const q of sides){
   const v=q*.138
   const p=(u:number,h:number):V=>[u,py+h,v]
   bar(horse,p(-.42,-.069),p(-.64,-.421),.136,coat)
   bar(horse,p(-.64,-.421),p(-.6+q*.185,-.844),.088,coat)
   bar(horse,p(.4,-.051),p(.59+q*.065,-.34+q*.148),.125,coat)
   bar(horse,p(.59+q*.065,-.34+q*.148),p(.42+q*.21,-.66+q*.15),.089,coat)
   horse.box(.73,py+.737,q*.116,.054,.055,.053,black)
  }
 }
 for(const a of [Math.PI/16,Math.PI+Math.PI/16]){
  const [u,v,d]=ring(a,5.01,.75)
  kit.box(x+u,v,z+d,2.27,.88,1.43,rouge,-a)
  kit.box(x+u,v+.472,z+d,2.38,.166,1.53,brass,-a)
 }
 skin.finish('Painted carousel canopy')
 // Only the turntable, canopy and riders rotate. The glass shell stays put.
 const center=motion.wheel,offset=new T.Group()
 center.name="Jane’s Carousel · turntable"
 center.position.set(x,y,z);offset.position.copy(center.position).negate()
 offset.add(kit.flush("Jane’s Carousel · Empire Fulton Ferry"))
 lod(offset,detail.flush('Carousel horses and bulbs',false),[x,y+3,z],165)
 center.add(offset);group.add(center)
}

const pier2=new Axis(-1392.28,-1025.35,146.45,65.88)
const pier5=new Axis(-1641.2,-521.9,176.6,80.5)
function stadiumLine(f:Front,u:number,d:number,y:number,w:number,l:number){
 f.box(u,y+.023,d,w,.023,l,line)
}
function courtCircle(f:Front,u:number,d:number,y:number,r:number,arc=Math.PI*2,start=0){
 const n=26
 const p=(i:number):V=>[u+r*Math.cos(start+i*arc/n),y+.042,d+r*Math.sin(start+i*arc/n)]
 for(let i=0;i<n;i++)bar(f,p(i),p(i+1),.085,line)
}
function courts(group:T.Group,palette:Finishes,terrain:HeightField){
 const kit=new Kit(palette,terrain),f=pier2.front(kit),skin=new Skin(f)
 const kit2=new Kit(palette,terrain),g=pier2.front(kit2)
 const steel=0x515654,y=3.255
 // Footprint BIN 3423335 includes large open courts between covered sections.
 // Five pitches of the retained warehouse roof, with alternating daylight slots.
 const roofs=[[36,160],[36,160],[109.7,160],[109.7,160],[0,136.5]]
 // Concrete apron, open practice areas, and the covered skate rink.
 f.box(80.14,y-.48,44.02,160.68,.914,88.49,0x969690)
 skin.strip(-.22,160.48,y-.019,y-.019,44.02,88.43,0xb9b6a9,4)
 for(const u of [48.9,72.92]){
  f.box(u,y-.11,17.77,22.08,.22,30.11,0x44566a)
  stadiumLine(g,u,17.77,y,15.35,.08)
  courtCircle(g,u,17.77,y,1.85)
  for(const q of sides){
   const d=17.77+q*13.85
   stadiumLine(g,u+q*7.65,17.77,y,.1,27.71)
   stadiumLine(g,u,d,y,15.4,.1)
   f.box(u,4.97,d+q*.41,.15,3.4,.18,steel)
   f.box(u,6.8,d,1.81,1.1,.103,line)
  }
 }
 f.box(134.7,y-.08,52.25,44,.18,28,0x6a8295)
 for(const q of sides){
  f.box(134.7,y+.42,52.25+14*q,44,.89,.15,line)
  f.box(134.7+22*q,y+.42,52.25,.15,.89,28,line)
 }
 const bay=17.63
 for(let j=0;j<5;j++){
  const [a,b]=roofs[j],d=bay*j
  for(const q of sides){
   const z=d+bay/2,D=z+q*bay/2
   skin.quad([a,12.89,z],[b,12.89,z],[b,9.83,D],[a,9.83,D],q>0?0xe5e5dd:0xbccece)
   for(let i=0;i<3;i++){
    const v=(i+.15)/3
    f.box((a+b)*.5,mix(12.75,9.69,v),mix(z,D,v),b-a,.27,.21,steel)
   }
   f.box((a+b)/2,9.73,D,b-a,.44,.35,steel)
   const count=Math.round((b-a)/10.8)
   for(let i=0;i<=count;i++){
    const u=mix(a,b,i/count)
    bar(f,[u,12.8,z],[u,9.7,D],.26,steel)
    f.box(u,9.37,(z+D)/2,.21,.36,bay/2,steel)
    if(j===0||q===1||j===4)f.box(u,6.31,D,.43,6.72,.39,steel)
    bar(g,[u,9.31,z],[u,11.68,mix(z,D,.33)],.148,steel)
    bar(g,[u,11.68,mix(z,D,.33)],[u,9.32,mix(z,D,.61)],.148,steel)
   }
  }
 }
 f.box(18,y-.32,33,35.91,.64,65.62,0x596c56)
 f.box(72.87,y-.32,53.12,73.48,.64,34.69,0x384655)
 for(const d of [0,65.4]){
  f.box(18,8.77,d,36,.34,.29,steel)
  for(let i=0;i<7;i++)f.box(i*6,6,d,.24,5.78,.21,steel)
 }
 for(const u of [48.9,72.92,96.94]){
  stadiumLine(g,u,53.12,y,15.35,.081)
  courtCircle(g,u,53.12,y,1.85)
  for(const q of sides){
   const d=53.12+q*14.08
   stadiumLine(g,u+q*7.65,53.12,y,.094,28.22)
   stadiumLine(g,u,d,y,15.35,.094)
   g.box(u,y+.01,d-q*2.8,4.86,.016,5.48,0x70979d)
   stadiumLine(g,u,d-q*5.65,y,4.95,.088)
   courtCircle(g,u,d-q*5.65,y,1.81)
   courtCircle(g,u,d-q*1.27,y,6.93,Math.PI,q<0?0:Math.PI)
   f.tube(u,y,d+q*.69,.185,3.51,steel,'matte','rod')
   f.box(u,y+3.52,d-q*.13,.21,.24,1.81,steel)
   f.box(u,y+3.53,d-q*1.08,1.86,1.1,.119,0xd6ded9)
   g.box(u,y+3.42,d-q*1.16,.72,.56,.042,0x975133)
   g.box(u,y+3.42,d-q*1.2,.61,.45,.039,line)
   const hoop=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2)
   kit2.put('ring',...g.at(u,y+3.051,d-q*1.51),.56,.56,.56,0xb94729,'matte',hoop)
  }
 }
 skin.finish('Pier 2 warehouse roof panels')
 group.add(kit.flush('Pier 2 · open sports sheds'))
 lod(group,kit2.flush('Pier 2 court details',false),f.at(76,y+3,45),498)
}
function pitches(group:T.Group,palette:Finishes,terrain:HeightField){
 const kit=new Kit(palette,terrain),f=pier5.front(kit),y=3.546
 f.box(87.31,y-.47,56,161.61,.94,95.35,0x486951,'foliage')
 for(let i=0;i<24;i+=2)f.box(9.88+i*6.73,y-.034,56,6.73,.079,95.25,0x4f7258,'foliage')
 for(const u of [33.74,87.31,140.88]){
  stadiumLine(f,u,56,y,50.6,.14)
  courtCircle(f,u,56,y,7.23)
  for(const q of sides){
   const d=56+q*43.35
   stadiumLine(f,u+q*25.3,56,y,.122,86.77)
   stadiumLine(f,u,d,y,50.73,.122)
   stadiumLine(f,u,d-q*13.72,y,31.7,.106)
   for(const s of sides){
    stadiumLine(f,u+s*15.82,d-q*6.8,y,.106,13.72)
    f.box(u+s*3.52,y+1.23,d,.11,2.46,.12,line)
    f.box(u+s*3.52,y+.06,d+q*.94,.094,.12,1.91,line)
   }
   f.box(u,y+2.4,d,7.17,.14,.14,line)
   f.box(u,y+.061,d+q*1.83,7.17,.12,.12,line)
  }
 }
 for(const q of sides)for(let i=0;i<=15;i++){
  const d=q>0?104:8.02,u=7+10.66*i
  const height=i%5?5.41:12.28
  f.tube(u,y,d,.152,height,navy,'matte','rod')
  if(height>8){
   f.box(u,y+height,d,2.46,.32,.31,navy)
   for(const k of [-1,0,1])f.box(u+.72*k,y+height+.26,d-q*.22,.58,.75,.37,0xd9ddd5)
  }
 }
 group.add(kit.flush('Pier 5 · three playing fields'))
}
function riverEdge(kit:Kit,points:XZ[],y:number,rail=true){
 for(let j=1;j<points.length;j++){
  const f=kit.face(points[j-1],points[j])
  f.trim(y-2.41,0,4.82,1.84,0x605d55)
  f.trim(y-.24,0,.51,2.21,0xaca898)
  f.trim(y-.013,0,.12,2.36,0xbeb7a3)
  const n=Math.ceil(f.l/3.37)
  if(rail)for(const h of [.35,.64,1.05])f.trim(y+h,0,h===1.05?.099:.047,.075,0x404441)
  for(let i=0;i<n;i++) {
   const v=i*f.l/n
   if(rail)f.box(v,y+.55,0,.108,1.1,.132,0x363c3b)
   if(i%3===0)f.box(v,y-2.16,0,.33,3.98,2.31,0x393834)
  }
 }
}
function piers(group:T.Group,palette:Finishes,terrain:HeightField){
 const kit=new Kit(palette,terrain)
 riverEdge(kit,[[-1077,-1348],[-1108,-1370],[-1277,-1171],[-1248,-1148]],2.62)
 riverEdge(kit,[[-1233,-959],[-1391.5,-1033],[-1436,-940],[-1302,-879],[-1283,-872]],2.78)
 riverEdge(kit,[[-1302,-781],[-1476,-859],[-1520,-768],[-1333,-683]],2.66)
 riverEdge(kit,[[-1465,-442],[-1641,-522],[-1688,-420],[-1519,-341]],2.78)
 riverEdge(kit,[[-1401.1,-562.15],[-1459.95,-438.5]],2.68)
 riverEdge(kit,[[-1549,-256],[-1727,-336],[-1770,-248],[-1587,-162]],2.64)
 riverEdge(kit,[[-963,-1467],[-933,-1495],[-905,-1512],[-780,-1518],[-775,-1484]],2.89)
 riverEdge(kit,apron.slice(0,3),2.31,false)
 // Rows of historic timber piles immediately south of Pier 1.
 const piles=new Axis(-1248,-1149,98,41).front(kit),rng=random(1832)
 for(let row=0;row<7;row++)for(let i=0;i<23;i++){
  if(rng()>.92)continue
  const d=5.2+row*3.07,u=1.2+4.13*i
  if(piles.h(u,d)>.14)continue
  const high=.42+rng()*.83
  piles.tube(u,-2.2,d,.49,high+2.2,0x443f36,'matte','rod')
  piles.tube(u,high-.13,d,.46,.17,0x797266,'matte','rod')
 }
 // Pier 3 re-used structural frame and its timber windscreen.
 const p=new Axis(-1476,-859,156,71).front(kit)
 p.box(82.7,8.82,8.41,146,.43,.31,0x363a38)
 for(let i=0;i<=18;i++)p.box(10+i*8.05,5.76,8.41,.22,6.12,.31,0x444745)
 for(let j=0;j<5;j++)p.box(29.84,3.35+j*.52,8.42,39.41,.22,.16,0x816447)
 marina(kit)
 group.add(kit.flush('Ferry landing, piers, marina and mooring piles'))
}


// Suppress the stepped 2 m DEM copy of the pontoons. The dry edge of Pier 5,
// its sports courts and the waterfront walkway are all outside this cutout.
// Run before building the near and far terrain meshes. Units are 2 cm per tick.
const marinaMask:number[]=[
 /* begin basin boundary */
 -1642.2,-522.5,-1544,-730,-1455,-702,-1405,-634,-1399.5,-584,-1402.5,-564.6,-1462.55,-441.99,
 /* end basin boundary */
]
export function adjustMarina(terrain:HeightField){
 // The custom gangway and floating dock replace a lower rasterized pier.
 // Leave water in its footprint so boots cannot float off the deck.
 for(let z=-1424;z<=-1376;z+=2)for(let x=-1094;x<=-1036;x+=2){
  const [u,d]=landingAxis.local(x,z)
  if((u>=12&&u<53&&Math.abs(d)<9)||(u>=-1&&u<13&&Math.abs(d)<4.5))
   terrain.data[(1152+z/2)*2049+1152+x/2]=-80
 }
 for(let z=-730;z<=-438;z+=2)for(let x=-1644;x<=-1398;x+=2){
  if(winding(marinaMask,x,z))terrain.data[(1152+z/2)*2049+1152+x/2]=-80
 }
}
function marina(kit:Kit){
 // NYC hydrographic structure 19280000197.0 includes the public pier. Only the
 // finger docks and floating breakwater within the basin are replaced here.
 const outline:XZ[]=[
 /* begin pontoon samples */
 [-1404.7,-595.9],[-1409.5,-598.8],[-1411.2,-606.7],[-1420.1,-611.0],[-1420.4,-612.5],[-1458.4,-629.5],
 [-1458.9,-628.5],[-1460.1,-629.0],[-1459.7,-629.9],[-1512.4,-658.3],[-1514.9,-653.7],[-1462.1,-625.3],
 [-1461.2,-627.0],[-1459.9,-626.4],[-1460.7,-624.7],[-1414.7,-603.9],[-1406.7,-567.7],[-1409.7,-561.3],
 [-1412.1,-561.7],[-1418.9,-565.0],[-1419.3,-564.2],[-1412.5,-560.9],[-1410.7,-559.2],[-1413.9,-552.4],
 [-1416.2,-552.8],[-1423.0,-556.1],[-1423.4,-555.2],[-1416.6,-551.9],[-1414.9,-550.3],[-1418.0,-543.6],
 [-1420.3,-544.0],[-1427.1,-547.3],[-1427.5,-546.5],[-1420.7,-543.2],[-1419.0,-541.5],[-1422.0,-535.1],
 [-1424.6,-535.5],[-1431.4,-538.8],[-1431.8,-537.9],[-1425.0,-534.7],[-1423.1,-532.8],[-1426.1,-526.3],
 [-1428.6,-526.7],[-1435.4,-529.9],[-1435.8,-529.1],[-1429.0,-525.8],[-1427.2,-524.0],[-1430.6,-517.0],
 [-1433.2,-517.5],[-1440.0,-520.7],[-1440.4,-519.9],[-1433.6,-516.6],[-1431.7,-514.8],[-1435.2,-507.7],
 [-1437.8,-508.1],[-1444.6,-511.4],[-1445.0,-510.6],[-1438.2,-507.3],[-1436.3,-505.5],[-1439.2,-499.5],
 [-1441.8,-499.9],[-1448.6,-503.2],[-1449.0,-502.4],[-1442.2,-499.1],[-1440.3,-497.3],[-1443.9,-490.1],
 [-1446.5,-490.5],[-1453.3,-493.8],[-1453.7,-492.9],[-1446.9,-489.6],[-1445.0,-487.8],[-1448.4,-481.0],
 [-1450.9,-481.4],[-1457.7,-484.7],[-1458.1,-483.9],[-1451.3,-480.6],[-1449.5,-478.8],[-1452.4,-472.9],
 [-1454.9,-473.3],[-1461.7,-476.6],[-1462.1,-475.8],[-1455.3,-472.5],[-1453.4,-470.7],[-1456.8,-464.0],
 [-1459.1,-464.3],[-1465.9,-467.6],[-1466.3,-466.8],[-1459.5,-463.5],[-1457.8,-461.8],[-1459.6,-458.2],
 [-1460.9,-458.8],[-1460.6,-459.6],[-1463.5,-460.9],[-1467.1,-452.9],[-1469.1,-453.8],[-1468.4,-455.5],
 [-1505.2,-472.2],[-1500.0,-482.9],[-1497.5,-482.7],[-1486.2,-477.3],[-1485.8,-478.1],[-1497.3,-483.6],
 [-1498.9,-485.3],[-1496.3,-490.9],[-1493.7,-490.6],[-1482.4,-485.2],[-1482.0,-486.1],[-1493.5,-491.6],
 [-1495.1,-493.2],[-1491.2,-501.4],[-1490.4,-501.0],[-1489.8,-502.1],[-1487.6,-501.9],[-1476.3,-496.5],
 [-1475.9,-497.3],[-1487.4,-502.8],[-1488.8,-504.2],[-1487.7,-506.5],[-1488.6,-506.9],[-1485.9,-512.6],
 [-1483.5,-512.4],[-1472.2,-506.9],[-1471.8,-507.8],[-1483.3,-513.3],[-1484.8,-514.8],[-1480.7,-523.5],
 [-1478.4,-523.3],[-1467.1,-517.8],[-1466.7,-518.7],[-1478.2,-524.2],[-1479.7,-525.6],[-1475.5,-534.5],
 [-1473.2,-534.1],[-1461.6,-528.7],[-1461.2,-529.6],[-1472.8,-535.0],[-1474.5,-536.6],[-1470.4,-545.3],
 [-1468.3,-544.9],[-1456.7,-539.5],[-1456.3,-540.4],[-1467.9,-545.8],[-1469.4,-547.3],[-1465.4,-555.9],
 [-1464.0,-556.2],[-1451.4,-550.1],[-1450.7,-551.7],[-1463.4,-557.8],[-1464.0,-558.8],[-1460.4,-566.6],
 [-1459.1,-566.8],[-1446.5,-560.8],[-1445.8,-562.3],[-1458.6,-568.4],[-1459.1,-569.3],[-1455.1,-577.8],
 [-1445.4,-573.4],[-1444.2,-576.2],[-1466.1,-585.9],[-1467.3,-583.2],[-1457.7,-578.9],[-1461.9,-569.8],
 [-1464.3,-570.2],[-1471.1,-573.5],[-1471.5,-572.7],[-1464.7,-569.4],[-1463.0,-567.7],[-1466.9,-559.3],
 [-1469.3,-559.7],[-1476.1,-563.0],[-1476.5,-562.1],[-1469.7,-558.9],[-1467.9,-557.2],[-1472.0,-548.5],
 [-1474.3,-548.8],[-1481.1,-552.1],[-1481.5,-551.3],[-1474.7,-548.0],[-1473.0,-546.3],[-1477.1,-537.5],
 [-1479.5,-537.9],[-1486.3,-541.2],[-1486.7,-540.3],[-1479.9,-537.1],[-1478.1,-535.4],[-1482.2,-526.8],
 [-1484.5,-527.2],[-1491.3,-530.5],[-1491.7,-529.6],[-1484.9,-526.3],[-1483.2,-524.7],[-1487.4,-515.9],
 [-1489.8,-516.3],[-1496.6,-519.6],[-1497.0,-518.8],[-1490.2,-515.5],[-1488.4,-513.7],[-1492.6,-504.9],
 [-1495.1,-505.3],[-1501.9,-508.6],[-1502.3,-507.7],[-1495.5,-504.5],[-1493.7,-502.7],[-1499.0,-491.7],
 [-1501.4,-492.1],[-1508.2,-495.3],[-1508.6,-494.5],[-1501.8,-491.2],[-1500.0,-489.5],[-1502.9,-483.5],
 [-1505.4,-483.9],[-1512.2,-487.2],[-1512.6,-486.3],[-1505.8,-483.1],[-1503.9,-481.3],[-1507.7,-473.4],
 [-1555.4,-494.9],[-1554.8,-496.1],[-1554.3,-495.8],[-1549.3,-506.9],[-1548.1,-507.1],[-1535.5,-501.1],
 [-1534.8,-502.5],[-1547.4,-508.6],[-1548.0,-509.8],[-1543.4,-519.1],[-1542.3,-519.3],[-1529.7,-513.3],
 [-1529.0,-514.7],[-1541.6,-520.7],[-1542.1,-521.7],[-1537.9,-530.2],[-1536.9,-530.4],[-1524.3,-524.4],
 [-1523.6,-525.8],[-1536.2,-531.9],[-1536.6,-532.8],[-1535.8,-533.0],[-1533.0,-538.4],[-1533.7,-538.8],
 [-1530.7,-544.7],[-1530.0,-545.0],[-1517.1,-538.6],[-1516.3,-540.1],[-1529.1,-546.4],[-1529.4,-547.3],
 [-1524.4,-557.4],[-1523.6,-557.7],[-1510.6,-551.3],[-1509.9,-552.9],[-1522.7,-559.2],[-1523.0,-560.1],
 [-1517.3,-570.7],[-1504.4,-564.3],[-1503.7,-565.8],[-1516.6,-572.5],[-1509.8,-585.6],[-1509.2,-585.8],
 [-1496.3,-579.4],[-1495.5,-580.9],[-1508.3,-587.3],[-1508.5,-588.0],[-1506.3,-592.3],[-1505.4,-592.6],
 [-1492.5,-586.2],[-1491.7,-587.7],[-1504.5,-594.1],[-1504.9,-595.0],[-1500.8,-602.9],[-1489.7,-597.1],
 [-1488.2,-599.9],[-1509.5,-610.9],[-1510.9,-608.2],[-1503.6,-604.4],[-1527.9,-557.2],[-1557.4,-496.9],
 [-1556.8,-496.6],[-1557.2,-495.8],[-1607.6,-518.6],[-1606.3,-521.4],[-1605.5,-521.0],[-1558.1,-619.7],
 [-1561.5,-621.3],[-1608.9,-522.7],[-1608.1,-522.3],[-1609.4,-519.5],[-1625.2,-526.6],[-1625.4,-526.1],
 [-1626.2,-526.4],[-1537.0,-711.1],[-1545.4,-715.2],[-1638.4,-522.5],[-1630.0,-518.5],[-1626.7,-525.2],
 [-1626.0,-524.8],[-1627.3,-522.0],[-1470.5,-450.9],[-1470.2,-451.4],[-1468.3,-450.5],[-1468.8,-449.4],
 [-1462.3,-446.4],[-1464.1,-442.7],[-1462.6,-442.0],[-1403.3,-565.5],[-1402.3,-565.6],[-1405.4,-580.4],
 [-1403.8,-580.7],[-1401.9,-568.6],[-1400.9,-575.2],
 /* end pontoon samples */
 ]
 const axis=new Axis(-1641.2,-521.9,176.6,80.5),skin=new Skin(axis.front(kit))
 const y=.18
 const loop=outline.map(([x,z])=>new T.Vector2(x,z))
 for(const [x,z] of outline){
  const [u,d]=axis.local(x,z)
  skin.positions.push(x,y,z);skin.local.push(u,y,d);skin.pigment.push(.664,.609,.537,2)
 }
 for(const tri of T.ShapeUtils.triangulateShape(loop,[]))skin.index.push(...tri)
 for(let i=0;i<loop.length;i++){
  const [u,d]=axis.local(...outline[i]),[v,e]=axis.local(...outline[(i+1)%outline.length])
  skin.wall(u,v,-1.85,-1.85,d,1.71,0x474746,0,e)
  skin.wall(u,v,-.14,-.14,d,.32,0x938672,0,e)
 }
 skin.finish('Pier 5 floating docks',false)
 // Dark guide piles, docking power pedestals and mooring stops.
 for(const [a,b] of [
  [[-1634,-520.7],[-1541,-713]], [[-1607.5,-521],[-1560,-620]],
  [[-1556.2,-495.5],[-1502.2,-603.5]], [[-1506.4,-472.8],[-1456,-579]],
  [[-1458.2,-456.5],[-1405.3,-566.5]], [[-1625,-524],[-1469,-453]]
 ] as [XZ,XZ][]){
  const f=kit.face(a,b),n=Math.ceil(f.l/18)
  for(let j=0;j<n;j++){
   const u=(j+.1)*f.l/n
   f.tube(u,-2,0,.39,4.1,0x444445,'matte','rod')
   f.tube(u,2.08,0,.41,.24,0xc5c0b3,'matte','cone')
   f.box(u+2.1,.542,.36,.38,.724,.42,0xd4d1c4)
  }
 }
 const dock=kit.face([-1510,-654],[-1493,-691])
 const branch=(u:number,d:number,l:number,w:number)=>{
  dock.box(u,-.945,d,l,1.79,w,0x584e47)
  dock.box(u,.045,d,l,.211,w,0xb5a995)
 }
 branch(dock.l/2,0,dock.l,3.89)
 branch(-.48,6.05,2.7,11.5)
 branch(4.9,10.77,9.18,2.08)
 for(let j=0;j<3;j++)branch(1.9+3.74*j,19.06,2.8,14.54)
}
function landing(group:T.Group,palette:Finishes,terrain:HeightField){
 const kit=new Kit(palette,terrain)
 // A floating platform and a separately graded, open gangway. Both
 // walking levels use these same endpoints. See docs/LANDING.md.
 const pier=landingAxis.front(kit),skin=new Skin(pier)
 const steel=0xc9c9bf,rail=0x585e5e,seal=0x282d31
 const at=(u:number,d:number,dy:number):V=>[u,rampLevel(u)+dy,rampCenter(u)+d]
 for(const [a,b] of [[-4.4,-1],[-1,16.3]]){
  const y=rampLevel(a),h=rampLevel(b)
  skin.strip(a,b,y,h,rampCenter(a),3.43,0xadaca4,9,rampCenter(b))
  run(pier,a,b,y-.213,h-.213,(rampCenter(a)+rampCenter(b))/2,.388,2.97,rail)
  for(const s of sides){
   for(const off of [-.104,.08,.54,1.11]){
    const r=off<.14?.141:off>.8?.079:.045
    bar(pier,at(a,s*1.65,off),at(b,s*1.65,off),r,steel,off>.14)
   }
   const n=Math.round((b-a)/1.92)
   for(let j=0;j<n;j++){
    const x=mix(a,b,j/n),w=mix(a,b,(j+1)/n)
    bar(pier,at(x,s*1.65,-.19),at(x,s*1.65,1.117),.083,steel)
    bar(pier,at(x,s*1.65,j%2?.09:1.05),at(w,s*1.65,j%2?1.05:.09),.054,steel)
   }
   skin.wall(a,b,y+.079,h+.079,rampCenter(a)+s*1.666,1.04,rail,3,rampCenter(b)+s*1.666)
  }
 }
 pier.box(32.455,-.77,0,33.59,3.47,9.57,0x3f484e)
 pier.box(32.455,.998,0,33.59,.217,9.7,0x9a9891)
 skin.strip(15.66,49.25,1.12,1.12,0,9.7,0xa2998e,5)
 for(const q of sides){
  pier.box(32.45,.54,q*4.787,33.64,.37,.25,seal)
  pier.box(32.45,1.135,q*4.64,33.55,.051,.165,gold)
  for(const u of [17.3,30.69,47.8]){
   pier.tube(u,-2.13,q*4.45,.65,7.28,0x414b4a,'matte','rod')
   pier.tube(u,5.14,q*4.45,.66,.28,0xd0cdc1,'matte','rod')
   for(const h of [1.22,1.48,4.8])pier.tube(u,h,q*4.45,.754,.112,seal,'matte','rod')
  }
  for(const [a,b] of [[16,22.4],[26.48,38.4],[42.89,49.06]]){
   for(const h of [1.3,1.74,2.24])pier.box((a+b)/2,h,q*4.46,b-a,.067,.069,steel)
   const n=Math.ceil((b-a)/1.7)
   for(let i=0;i<=n;i++)pier.box(mix(a,b,i/n),1.68,q*4.46,.085,1.12,.085,rail)
  }
  for(const u of [16,49.08]){
   const l=u<17?2.64:4.51
   for(const h of [1.3,1.74,2.24])pier.box(u,h,q*(4.46-l/2),.075,.067,l,steel)
   for(let i=0;i<=2;i++)pier.box(u,1.68,q*(4.46-i*l/2),.082,1.12,.082,rail)
  }
  for(const u of [20.9,27.6,38,43.38]){
   pier.box(u,.54,q*4.963,.52,1.76,.24,seal)
   pier.tube(u,1.12,q*4.154,.206,.354,0x3f4547)
   pier.tube(u,1.42,q*4.154,.312,.087,0x313538)
  }
  for(const u of [20.21,25.32,30.43,35.54,40.65,45.76]){
   pier.box(u,2.76,q*2.58,.137,3.28,.137,rail)
   pier.box(u,1.24,q*2.58,.271,.24,.271,seal)
   bar(pier,[u,3.49,q*2.58],[u,4.31,q*1.39],.098,steel)
   if(q>0)pier.box(u,4.31,0,.167,.19,6.6,rail)
  }
  pier.box(32.98,4.45,q*3.155,26.83,.21,.121,0x456383)
  for(const u of [24.78,34.6]){
   pier.box(u,1.592,q*2.26,3.89,.124,.576,0x90644a)
   for(const x of [-1.74,0,1.74])pier.box(u+x,1.36,q*2.26,.11,.473,.538,rail)
  }
 }
 pier.box(32.98,4.511,0,26.79,.158,6.24,0xb5b6b1)
 for(let j=0;j<31;j++)pier.box(19.71+.881*j,4.612,0,.034,.084,6.31,steel)
 for(const a of [-4.25,16.38])pier.box(a,rampLevel(a)+.022,rampCenter(a),.31,.04,3.19,gold)
 const plan=apron.map(([x,z])=>new T.Vector2(...landingAxis.local(x,z)))
 const level=(j:number):V=>[plan[j].x,2.309,plan[j].y]
 for(const [a,b,c] of T.ShapeUtils.triangulateShape(plan,[]))skin.quad(level(a),level(b),level(c),level(c),0xaf8b6a,2)
 skin.finish('Floating dock, gangway grating and timber landing')
 const corner=kit.face(apron[0],apron[1])
 for(const f of [kit.face(apron[0],corner.xz(18.52)),kit.face(corner.xz(23.06),apron[1]),kit.face(apron[1],apron[2]),kit.face(apron[7],apron[0])]){
  f.trim(3.419,0,.087,.151,0x79543c)
  f.trim(3.349,0,.081,.109,rail)
  f.trim(2.404,0,.104,.114,rail)
  const n=Math.ceil(f.l/2.53)
  for(let i=0;i<=n;i++){
   const u=i*f.l/n
   f.box(u,2.841,0,.092,1.093,.116,0x384445)
   f.box(u,2.391,0,.203,.205,.242,rail)
   if(i<n)for(let j=1;j<8;j++){
    const a=2.4+.112*j
    bar(f,[u,a,0],[u+f.l/n,a,0],.017,steel)
   }
  }
 }
 // Work platform indicative of the park's August–December 2026 maintenance notice.

 const barge=kit.face([-1044.3,-1355.09],[-1021.05,-1345.1])
 barge.box(11,-.61,0,23,2.57,7.94,0x453f38)
 barge.box(11,.75,0,23.12,.18,8.09,0x665a4a)
 for(const sign of sides)for(const u of [2,20])barge.tube(u,.76,sign*3.36,.52,1.02,0x323635,'matte','rod')
 barge.box(4,1.75,0,5.42,2.03,3.41,0x978569)
 barge.box(17,1.51,1.2,4.56,1.48,2.65,0x9a7e58)
 for(let j=0;j<4;j++)barge.box(10.8,1.08,j*1.26-2.6,6,.51,.44,0x5b594f)

 // Preserve the two generic service shells. Glazed waterfront frontages and
 // parapets follow individual exposed edges of the source outline.
 const facades:[XZ,XZ,number][]=[
  [[-1014.75,-1423.91],[-1003.24,-1445.9],6.31],
  [[-1007.84,-1420.29],[-1014.75,-1423.91],6.31],
  [[-1009.28,-1409.43],[-1005.63,-1416.4],6.31],
  [[-1000.08,-1402.23],[-1005.32,-1404.97],6.31],
  [[-951.81,-1416.74],[-960.31,-1408.77],6.65],
  [[-966.09,-1408.56],[-972.32,-1413.73],6.65]
 ]
 for(const [a,b,h] of facades){
  const f=kit.face(a,b),n=Math.round(f.l/2.35)
  f.trim(h-.35,-.071,.74,.265,0x484e4d)
  f.trim(h+.14,-.082,.252,.4,0x818479)
  f.trim(h-3.04,-.092,.17,.21,0x697272)
  f.trim(h-1.86,-.081,2.23,.14,0x69777b,'glass')
  for(let i=0;i<=n;i++)f.box(i*f.l/n,h-1.86,-.183,.127,2.41,.131,0xd3d4c9)
 }
 group.add(kit.flush('Fulton Ferry Landing and waterfront frontages'))
}
function sailboats(group:T.Group,palette:Finishes,terrain:HeightField){
 const kit=new Kit(palette,terrain)
 // Small moored craft are illustrative. All hulls extend into the water
 // plane, which in this terrain model lies 1.6 metres below the local datum.
 const boats:V[]=[[-1544,-511,11.1],[-1538,-524,10.34],[-1532,-535,13.17],
  [-1521,-553,13.5],[-1515,-566,9.45],[-1487,-482,11.84],[-1476,-506,12.53],
  [-1444,-460,10.12],[-1436,-478,12.6],[-1429,-492,12.57]]
 const rng=random(951)
 for(const [x,z,l] of boats){
  const axis=new Axis(x,z,.918,.39+rng()*.06),f=axis.front(kit),skin=new Skin(f)
  const cross=(t:number,w:number):V[]=>[[l*t,-1.89,-.65*w],[l*t,-.53,-w],[l*t,-.53,w],[l*t,-1.89,.65*w]]
  const profile=[[0,1.4],[.36,1.77],[.76,1.4],[1,.078]]
  for(let j=1;j<profile.length;j++){
   const [a,w]=profile[j-1],[b,v]=profile[j]
   skin.solid(cross(a,w),cross(b,v),0xdbdcd4,0)
  }
  f.box(l*.45,-.23,0,l*.54,.62,2.33,0xd1cdc4)
  f.box(l*.5,.16,0,l*.28,.31,2.27,0x384c56)
  f.box(l*.5,.38,0,l*.34,.15,2.49,line)
  f.box(l*.15,.24,0,2.1,.28,2.7,0x415f72)
  if(rng()>.39){
   f.tube(.51*l,-.41,0,.106,l*1.4,pale,'matte','rod')
   bar(f,[.13*l,1.87,0],[.51*l,1.87,0],.157,pale)
   for(const q of sides)bar(f,[.5*l,1.34*l,0],[.48*l,-.47,q*1.65],.044,0x60655f)
  }
  skin.finish('Marina hull')
 }
 lod(group,kit.flush('Illustrative boats',false),[-1510,2,-519],630)
}

// Surveyed deck heights are different from the bare-earth points below. A
// fixed crowd keeps the clear center lanes open and avoids the central pier.
export function waterfrontVisitors(){
 const people:[number,number,number,number,number][]=[]
 const rand=random(31625)
 const place=(axis:Axis,u:number,d:number,heading:number,key:number)=>{
  const [x,z]=axis.at(u,d)
  const level=bridgeFloor(x,z)
  if(level===undefined)return
  if(people.some(([a,b])=>(x-a)**2+(z-b)**2<.76**2))return
  people.push([x,z,heading,key,level])
 }
 const main=Math.atan2(brooklyn.dx,brooklyn.dz)
 place(brooklyn,40.6,1.33,main-1.28,1)
 place(brooklyn,41.57,1.19,main-1.72,5)
 place(brooklyn,29.1,-.92,main+.18,3)
 for(let u=-BB-626;u<530;u+=6.21+rand()*18.2){
  const s=station(u,BB)
  if(Math.abs(s)<22)continue
  const side=rand()>.48?1:-1
  const heading=main+(side>0?0:Math.PI)
  const d=.69+rand()*.58
  const key=u<60&&u>31?2:Math.floor(rand()*10)
  place(brooklyn,u,d*side,heading+(rand()-.5)*.61,key)
  if(rand()>.74)place(brooklyn,u+1.1,.65*side,heading+.02,(key+3)%10)
 }
 for(const at of [0,-BB]){
  for(const side of sides){
   place(brooklyn,at+12.8,side*5.17,main-.8,0)
   place(brooklyn,at+11.3,side*5.8,main+2.1,8)
   place(brooklyn,at-9.7,side*6.54,main-side*1.44,5)
   place(brooklyn,at-10.8,side*6.55,main-side*1.53,1)
  }
 }
 const prom=Math.atan2(heights.dx,heights.dz)
 for(let u=5;u<promenadeEnd-4;u+=9.4+rand()*16.6){
  const look=rand()<.41,d=look?-.98:-2.97-rand()*1.79
  const heading=prom+(look?-1.59:rand()<.5?0:Math.PI)
  const key=Math.floor(rand()*10)
  place(heights,u,d,heading+rand()*.27-.13,key)
  if(rand()>.56)place(heights,u+(look?1:.27),d+(look?-.07:.91),heading-.09,(key+4)%10)
 }
 // Seasonal visitors keep to one side of the Manhattan Bridge path.
 const east=Math.atan2(manhattan.dx,manhattan.dz)
 for(let u=-MB-697;u<639;u+=26+rand()*47){
  const d=17.38+(rand()>.47?1:-1)*(.628+rand()*.273)
  place(manhattan,u,d,east+(rand()>.57?0:Math.PI),Math.floor(rand()*10))
 }
 // Visitors occupy the sides of the timber landing and the pontoon.
 const west=new Axis(-1050,-1363,11,-29),north=new Axis(-1039,-1392,41,27)
 for(const [u,d,yaw,key] of [[5.1,4.4,-1.2,4],[5.45,5.5,1.3,7],[11.43,5.2,.43,2],[12.36,5.4,.51,3],[2.9,8.4,2.67,5],[25.64,3.4,-2,1],[26.5,3.31,-2.02,9],[7.88,13.92,1.13,8]])place(west,u,d,yaw,key)
 for(const [u,d,yaw,key] of [[6.14,3.42,2.42,1],[8.73,.74,2.6,3],[13.22,4.55,.79,0],[19.74,.88,2.52,5],[20.52,.873,2.52,7],[33.91,3.19,-.82,6],[39.7,5.14,-.52,3]])place(north,u,d,yaw,key)
 for(const [u,d,yaw,key] of [[22.3,2.9,2.23,2],[25.8,-1.34,.8,5],[28.43,1.84,2.7,3],[29.4,1.93,1.71,1],[37.4,2.67,2.4,7],[43.8,-2.35,-1.48,4]])place(landingAxis,u,d,yaw,key)
 return people
}
