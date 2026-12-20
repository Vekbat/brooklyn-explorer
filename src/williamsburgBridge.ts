/** Williamsburg Bridge and Broadway elevated, static scenery. See docs/WILLIAMSBURG_BRIDGE.md. */
import * as T from 'three'
import {touch,type HeightField} from './data'
import {Kit,type Finishes,type V} from './kit'
import {common} from './light'
import {Alignment,anchor,ascent,bridge,broadway,center,east,lifts,panel,pathSections,platformY,railSupports,
 roadSupports,roadY,sides,span,split,stairHalfWidth,stairRun,stairs,stationY,trackY,turn,west,width} from './williamsburgBridgeLayout'
export {marcyEntrances,williamsburgBridgeSolids} from './williamsburgBridgeLayout'

const iron=0x424d55,web=0x657680,flange=0x91a0ab,silver=0xb5bec1,dark=0x273239
const rail=0x918274,tar=0x49494a,slate=0x343b40,rose=0xa03955,pink=0xd66b81
const granite=0x978675,ash=0x766c61,cap=0xbab1a0,verdigris=0x537a73,bulb=0xf7dfae
const mix=T.MathUtils.lerp

// World-space instancing by section. Decorative batches drop out independently
// of the structural silhouette and do not get rendered into both shadow maps.
class Steel extends Kit {
 constructor(materials:Finishes,height:HeightField,public axis:Alignment){super(materials,height)}
 plate(u:number,y:number,d:number,l:number,h:number,w:number,c:number,lit=false){
  this.box(...this.axis.point(u,y,d),l,h,w,c,this.axis.yaw,lit?'dusk':'matte')
 }
 strut(a:V,b:V,d:number,c:number){this.beam(this.axis.point(...a),this.axis.point(...b),d,c,'matte','box')}
 // Extrude a horizontal section down a grade, with square joints at either end.
 run(a:number,b:number,y:number,z:number,d:number,w:number,h:number,c:number){
  const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),this.axis.yaw)
  const q=yaw.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.atan2(z-y,b-a)))
  this.put('box',...this.axis.point((a+b)/2,(y+z)/2,d),Math.hypot(b-a,z-y)+.045,h,w,c,'matte',q)
 }
 attach(root:T.Group,name:string,range=0,shadows=true){
  const group=this.flush(name,shadows)
  if(!range){root.add(group);return}
  const lod=new T.LOD(),bounds=new T.Box3().setFromObject(group)
  bounds.getCenter(lod.position)
  group.position.copy(lod.position).negate()
  lod.name=name+' · distance'
  lod.addLevel(group,0)
  lod.addLevel(new T.Group(),bounds.getSize(new T.Vector3()).length()/2+range*(touch?.72:1),.1)
  root.add(lod)
 }
}

// The bent frames have four independent legs per side. Above the floor they
// taper in both directions. Under the roadway the open arched portal is visible
// from the piers, especially from the north.
function tower(k:Steel,detail:Steel,t:number){
 const tiers=[8,17.8,27.6,36.2,40,49.5,57.8,66,74.2,82.3,90.5,98.8]
 const column=(a:number,q:number,b:number,y:number):V=>{
  const f=Math.max(0,y-39)/60
  return [t+a*(panel-3.58*f),y,q*(14.86+3.66*b-4.52*f)]
 }
 for(const q of sides){
  const d=q*14.86
  k.plate(t,.55,d,18.65,6.9,13.2,ash)
  k.plate(t,5.32,d,16.6,2.9,11.45,granite)
  k.plate(t,6.99,d,17.12,.6,12,cap)
  detail.plate(t,4.02,d,17.35,.36,12.1,cap)
  // Granite coursing, timber fender collars and the service landing.
  for(const side of sides){
   for(let i=-4;i<=4;i++){
    detail.plate(t+i*2,1.16,d+side*6.74,.43,6.69,.49,0x433e39)
    detail.plate(t+i*2,4.34,d+side*6.74,.5,.31,.56,iron)
   }
   for(const h of [.05,1.8,3.15])detail.plate(t,h,d+side*6.84,18.81,.45,.4,ash)
   for(const h of [4.9,5.72,6.5])detail.plate(t,h,d+side*5.72,16.6,.061,.12,ash)
   for(let i=-3;i<=3;i++)detail.plate(t+side*9.51,1.04,d+i*2,.46,6.58,.44,0x463e36)
  }
  detail.plate(t,4.61,q*21.6,5.6,.31,2.27,web)
  for(const a of sides)detail.plate(t+a*.48,6.02,q*21.1,.084,3.67,.09,flange)
  for(let i=0;i<10;i++)detail.plate(t,4.83+i*.3,q*21.1,1.07,.082,.09,web)
  for(const a of sides){
   for(const b of sides){
    const x=t+a*panel,z=d+q*b*3.66
    k.plate(x,7.66,z,3.12,.8,3.12,iron)
    k.strut([x,7.94,z],[x,10.4,z],1.72,web)
    detail.plate(x,8.1,z,2.74,.26,2.74,flange)
    for(const [y,next] of [[9.2,39],[39,99.9]])k.strut(column(a,q,b,y),column(a,q,b,next),1.23,web)
    for(const y of tiers.slice(1,-1)){
     const [cx,,cz]=column(a,q,b,y)
     detail.plate(cx,y,cz,1.51,.52,1.48,flange)
    }
   }
   for(let i=0;i<tiers.length-1;i++){
    const y=tiers[i],h=tiers[i+1]
    const leg=(b:number,alt:number)=>column(a,q,b,alt)
    k.strut(leg(-1,h),leg(1,h),.54,web)
    if(a>0)k.strut(leg(1,h),column(-a,q,1,h),.52,web)
    if(i===3)continue
    for(const b of sides){
     k.strut(leg(b,y),leg(-b,h),.425,web)
     k.strut(leg(b,y),column(-a,q,b,h),.425,b>0?flange:web)
    }
    // Finer internal lacing behind each pair of outer diagonals.
    if(a>0)detail.strut(leg(1,(y+h)/2),column(-a,q,1,(y+h)/2),.192,iron)
   }
  }
  // Patinated hooded saddles above the transverse box girders.
  for(const b of sides){
   const z=q*(10.35+b*3.35)
   k.plate(t,102,z,8,2.32,3.44,iron)
   k.plate(t,103.55,z,7.96,1.06,3.58,verdigris)
   for(const a of sides){
    detail.plate(t+3.86*a,102.47,z,.4,2.49,3.74,web)
    for(const r of sides)detail.plate(t+3.38*a,102.5,z+1.35*r,.36,1.92,.29,flange)
   }
   detail.plate(t,104.18,z,8.3,.24,3.86,0x69948b)
   detail.plate(t,104.44,z,8.3,.27,.36,verdigris)
  }
  for(const a of sides){
   k.plate(t+a*7.05,38.79,q*19.35,2.53,.65,4.2,flange)
   detail.strut([t+a*7.05,35.5,q*17.1],[t+a*7.05,38.6,q*21.22],.42,web)
   detail.plate(t+a*7.05,40.63,q*21,.19,3.74,.19,iron)
   detail.plate(t+a*7.05,42.49,q*21,.59,.54,.59,bulb,true)
  }
  detail.plate(t,105.35,q*13.68,.18,2.24,.18,web)
  detail.plate(t,106.52,q*13.68,.34,.49,.34,0xef4833,true)
 }
 for(const a of sides){
  const x=t+a*panel
  k.plate(x,34.98,0,1.06,1.22,23,iron)
  for(let i=0;i<16;i++){
   const arch=(j:number):V=>[x,20.8+12.4*Math.sin(j*Math.PI/16),10.8*Math.cos(j*Math.PI/16)]
   k.strut(arch(i),arch(i+1),.88,web)
   if(i%2===0){
    const [,,d]=arch(i)
    detail.strut(arch(i),[x,34.72,d],.39,web)
   }
  }
  for(const q of sides){
   for(const [y,h] of [[53,73],[73,95]]){
    const v=column(a,q,-1,y),w=column(a,-q,-1,h)
    k.strut(v,w,.54,flange)
    detail.strut([v[0],y+.96,v[2]],[w[0],h+.96,w[2]],.22,iron)
    for(let i=0;i<12;i++){
     const along=(f:number,dy:number):V=>[mix(v[0],w[0],f),mix(y,h,f)+dy,mix(v[2],w[2],f)]
     detail.strut(along(i/12,i%2),along((i+1)/12,(i+1)%2),.135,web)
    }
   }
   k.strut(column(a,q,-1,93),[t+2.8*a,99,3.84*q],.8,web)
  }
  k.plate(t+2.93*a,99.87,0,1.15,2.87,34.2,iron)
  detail.plate(t+2.93*a,98.54,0,1.43,.32,34.58,flange)
 }
 k.plate(t,101.31,0,8.24,.82,35.42,web)
 k.plate(t,102.05,0,7.85,.72,34.51,verdigris)
}

// Geometry ribbons keep sub-pixel suspenders continuous on a phone. There are
// no hangers on the backstays, which pass through the side-span truss.
function cables(root:T.Group,materials:Finishes){
 const positions:number[]=[],directions:number[]=[],radii:number[]=[],indices:number[]=[],lights:number[]=[]
 const wire=(a:V,b:V,r:number)=>{
  const i=positions.length/3
  const direction=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize().toArray()
  for(const v of [a,a,b,b]){positions.push(...v);directions.push(...direction)}
  radii.push(-r,r,-r,r)
  indices.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 for(const q of sides)for(const pair of sides){
  const cable=(i:number):V=>{
   const u=i*panel
   if(i>0||i< -80){
    const f=Math.max(u,-span-u)/anchor
    return bridge.point(u,102.1-76*f,q*(10.25+4.77*f+pair*(3.35+1.74*f)))
   }
   const f=(1+2*u/span)**2
   return bridge.point(u,51.2+50.9*f,q*(10.25+pair*(.61+2.74*f)))
  }
  for(let i=-110;i<30;i++){
   const a=cable(i),b=cable(i+1)
   wire(a,b,.24)
   if(i> -80&&i<0)wire(a,bridge.point(i*panel,roadY(i*panel)-.45,q*(10.2+pair*.37)),.062)
   if(pair===1&&i%2===0&&a[1]>40)lights.push(a[0],a[1]+.33,a[2])
  }
 }
 // Lamps along both parapets and at the tower landings share the bead pass.
 for(const q of sides){
  for(let i=-109;i<30;i+=4){
   const u=i*panel
   lights.push(...bridge.point(u,roadY(u)+1.18,q*18.06))
  }
  for(const t of [-span,0]){
   for(const a of sides)lights.push(...bridge.point(t+a*7.05,42.66,q*21))
   lights.push(...bridge.point(t,106.72,q*13.68))
  }
 }
 const viewport=new T.Vector4(),pixels={value:760}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('tangentAxis',new T.Float32BufferAttribute(directions,3))
 g.setAttribute('radius',new T.Float32BufferAttribute(radii,1))
 g.setIndex(indices)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{...materials.lights,pixels},
  vertexShader:`
   attribute vec3 tangentAxis;
   attribute float radius;
   uniform float pixels;
   varying vec2 width;
   varying vec3 wp;
   void main(){
    vec3 s=cross(tangentAxis,cameraPosition-position);
    float z=-(viewMatrix*vec4(position,1.)).z;
    float px=2.*max(0.,z)/(projectionMatrix[1][1]*pixels);
    width=vec2(radius+sign(radius)*px,abs(radius));
    wp=position+s*(width.x*inversesqrt(max(dot(s,s),.000001)));
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:common+`
   varying vec2 width;
   varying vec3 wp;
   void main(){
    float px=max(fwidth(width.x),.0001);
    float alpha=sat(min(width.y*2./px,(width.y-abs(width.x))/px+.5));
    vec3 c=mix(vec3(.24,.29,.33),vec3(.54,.61,.65),step(.1,width.y));
    gl_FragColor=vec4(finish(c*mix(.17,.71+.17*daylight,1.-sqrt(uNight)),wp),alpha);
   }`
 })
 mat.forceSinglePass=true
 const ropes=new T.Mesh(g,mat)
 ropes.name='Williamsburg · four cradled cables and hangers'
 const bulbs=new T.BufferGeometry()
 bulbs.setAttribute('position',new T.Float32BufferAttribute(lights,3))
 const glow=new T.Points(bulbs,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  uniforms:{...materials.lights,pixels},
  vertexShader:`
   uniform float uDusk,uFog,uSnow,pixels;
   varying float power;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    float d=length(p.xyz);
    power=uDusk*exp(-d*(.00024+.0026*uFog+.001*uSnow))*(1.-smoothstep(1300.,2550.,d));
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(5.2+pixels*projectionMatrix[1][1]*.78/max(1.,-p.z),4.,45.);
   }`,
  fragmentShader:`
   varying float power;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float q=dot(p,p);
    gl_FragColor=vec4(power*(vec3(1.04,.92,.72)*exp(-64.*q)+vec3(.55,.34,.12)*exp(-18.*q)),1.);
   }`
 }))
 glow.name='Williamsburg · necklace lights'
 ropes.onBeforeRender=glow.onBeforeRender=r=>{pixels.value=r.getCurrentViewport(viewport).w}
 root.add(ropes,glow)
}

// Two stiffening trusses, raised pink paths and transverse floor beams.
function truss(k:Steel,fine:Steel){
 const chord=10.21
 for(let i=-110;i<30;i++){
  const a=i*panel,b=a+panel,y=roadY(a),z=roadY(b)
  k.plate(a,y+11.27,0,.32,.47,20.58,web)
  fine.plate(a,y-1.29,0,.4,.96,35.96,iron)
  fine.plate(a,y-1.81,0,.57,.13,36.01,web)
  fine.strut([a,y+11.26,i%2?chord:-chord],[b,z+11.26,i%2?-chord:chord],.17,web)
  for(const q of sides){
   const d=chord*q
   k.plate(a,y+5.09,d,.47,12.46,.49,web)
   k.strut([a,y+(i%2?-.61:11.3),d],[b,z+(i%2?11.3:-.61),d],.49,flange)
   if(i%2)continue
   const v=b+panel,h=roadY(v)
   k.run(a,v,y+11.36,h+11.36,d,.66,.71,web)
   k.run(a,v,y+4.61,h+4.61,6.95*q,4.68,.54,rose)
   fine.run(a,v,y+4.92,h+4.92,6.95*q,4.58,.14,0xbdaaa4)
   for(const edge of [4.72,9.15]){
    fine.run(a,v,y+6.71,h+6.71,edge*q,.135,.16,pink)
    fine.run(a,v,y+5.64,h+5.64,edge*q,.09,.12,rose)
    for(let j=0;j<4;j++){
     const u=a+j*panel/2
     fine.plate(u,roadY(u)+5.78,edge*q,.14,2.08,.14,rose)
    }
   }
   // Paired box stringers and exposed flanges underneath the slab.
   for(const beam of [4.2,10.21,16.6])fine.run(a,v,y-1.53,h-1.53,q*beam,.39,.59,web)
   fine.run(a,v,y-.22,h-.22,q*18,.19,.2,silver)
   fine.run(a,v,y+.41,h+.41,q*18,.18,.19,iron)
   fine.strut([a,y-1.62,q*10],[b,z-1.62,q*17.84],.21,web)
   fine.strut([a,y+4.31,q*4.7],[a,y+11.23,d],.23,web)
   fine.plate(a,y+11.15,d,1.1,1,.72,iron)
  }
 }
}

function anchorage(k:Steel,fine:Steel,u:number,q:number){
 const y=roadY(u)
 k.plate(u,(y-3)/2,0,35.2,y+1,43,granite)
 k.plate(u,y-1.26,0,35.8,1.12,43.65,cap)
 k.plate(u,y-.69,0,36.2,.24,43.88,ash)
 for(const side of sides){
  k.plate(u,y+1.24,side*20.33,34.95,4.1,2.33,granite)
  k.plate(u,y+3.4,side*20.33,35.36,.42,2.57,cap)
  for(let i=-2;i<=2;i++){
   fine.plate(u+i*7.62,y/2,side*21.55,1.3,y-2,.52,ash)
   fine.plate(u+i*7.62,y-3,side*21.59,2.14,1.1,.64,cap)
  }
  for(let j=0;j<16;j++)fine.plate(u,y-3.7-j*1.16,side*21.51,35,.052,.09,ash)
 }
 // Riveted intermediate tower supporting the non-suspended side span.
 const s=q>0?88:-span-88,top=roadY(s)-1
 for(const side of sides){
  const y0=Math.max(0,k.terrain.at(...bridge.at(s,side*11)))
  for(const a of sides){
   for(const d of [6.75,14.8]){
    k.plate(s+4.5*a,(y0+top-1)/2,side*d,1.22,top-y0+1,1.22,web)
    k.plate(s+4.5*a,y0+.47,side*d,1.72,1.79,1.72,ash)
   }
   for(let i=0;i<4;i++){
    const low=mix(y0+1,top,i/4),hi=mix(y0+1,top,(i+1)/4)
    k.strut([s+4.5*a,low,side*14.8],[s-4.5*a,hi,side*14.8],.46,flange)
    for(const r of sides)k.strut([s+4.5*a,low,side*(r>0?14.8:6.75)],[s+4.5*a,hi,side*(r>0?6.75:14.8)],.46,web)
    if(a>0)fine.plate(s,hi,side*14.8,9.3,.4,.53,iron)
   }
  }
 }
}

// Four paired roadways continue through the braced anchorage. The central
// rail bed rides on its own girders where it rises above the approach.
function roadway(k:Steel,fine:Steel|undefined,start:number,end:number){
 const n=Math.ceil((end-start)/19)
 for(let i=0;i<n;i++){
  const a=mix(start,end,i/n),b=mix(start,end,(i+1)/n),y=roadY(a),z=roadY(b),w=(width(a)+width(b))/2
  const elevated=a>=anchor||b<=-span-anchor
  k.run(a,b,y-.78,z-.78,0,w*2,1.16,iron)
  k.run(a,b,y-.15,z-.15,0,w*2-.06,.3,tar)
  for(const q of sides){
   k.run(a,b,y+.4,z+.4,q*(w-.21),.4,.86,flange)
   fine?.run(a,b,y+.9,z+.9,q*(w-.21),.36,.16,silver)
   fine?.run(a,b,y+.24,z+.24,q*4.36,.36,.54,cap)
   fine?.run(a,b,y+.035,z+.035,q*10.3,.15,.034,0xd8b766)
   for(const d of [7.3,(w+10.3)/2])for(const t of [.1,.58])
    fine?.run(mix(a,b,t),mix(a,b,t+.22),mix(y,z,t)+.04,mix(y,z,t+.22)+.04,q*d,.145,.04,0xeee9dd)
   if(i%2===0&&a<split){
    fine?.plate(a,y+3.75,q*(w-.4),.133,7.65,.133,iron)
    fine?.strut([a,y+7.38,q*(w-.4)],[a,y+8.15,q*(w-2.55)],.13,flange)
    fine?.plate(a,y+8.13,q*(w-2.9),.32,.19,1.16,bulb,true)
   }
   if(elevated){
    fine?.run(a,b,y-.94,z-.94,q*(w-.07),.25,.79,web)
    fine?.run(a,b,y-1.36,z-1.36,q*(w-.07),.38,.13,flange)
    for(const d of [3,9,15])fine?.run(a,b,y-1.42,z-1.42,q*d,.42,.35,web)
   }
  }
  if(a< -1280||a>=split)continue
  const e=Math.min(split,b),v=trackY(a),h=trackY(e)
  k.run(a,e,v-.56,h-.56,0,8.21,1.05,slate)
  for(const d of [-1.7,1.7])for(const r of sides)
   fine?.run(a,e,v+.073,h+.073,d+r*.718,.122,.15,rail)
  const gap=v-y
  if(gap>1.15)for(const q of sides){
   k.plate(a,y+gap/2-.34,3.51*q,.74,gap-.48,.83,web)
   fine?.strut([a,y+.05,3.51*q],[a,v-1,1.61*q],.27,web)
  }
  if(elevated)for(const q of sides)k.run(a,e,v+.48,h+.48,q*4.08,.18,.95,iron)
 }
 for(const u of roadSupports){
  if(u<start||u>end)continue
  const y=roadY(u)
  k.plate(u,y-1.64,0,.98,.83,2*width(u)-.2,web)
  fine?.plate(u,y-2.1,0,1.2,.14,2*width(u),iron)
  for(const d of [-16,-4,4,16]){
   const base=k.terrain.at(...bridge.at(u,d))-.52
   k.plate(u,(y-1.42+base)/2,d,.86,y-1.42-base,.79,web)
   fine?.plate(u,base+.95,d,1.14,1.93,1.07,granite)
   for(const q of sides){
    fine?.strut([u,y-4.31,d],[u,y-1.94,d+q*2.73],.42,iron)
    fine?.plate(u,(y-1.42+base)/2,d+.39*q,1,y-1.42-base,.105,flange)
   }
  }
 }
}

// The red promenade rails flare out above the carriageways on the Brooklyn
// side, then descend on the outsides of the viaduct. No landing surface.
function paths(k:Steel){
 for(const q of sides){
  const line=pathSections(q,k.terrain)
  for(let i=1;i<line.length;i++){
   const [u,y,d]=line[i-1],[v,h,e]=line[i],a=bridge.at(u,d),b=bridge.at(v,e)
   const prev=k.axis
   k.axis=new Alignment(...a,(b[1]-a[1])/(b[0]-a[0]))
   const l=Math.hypot(b[0]-a[0],b[1]-a[1])
   k.run(0,l,y-.27,h-.27,0,3.63,.51,rose)
   k.run(0,l,y,h,0,3.52,.12,cap)
   for(const side of sides){
    k.run(0,l,y+1.49,h+1.49,side*1.72,.15,.16,pink)
    k.run(0,l,y+.75,h+.75,side*1.72,.095,.17,rose)
    for(let s=0;s<l;s+=3.1)k.plate(s,mix(y,h,s/l)+.77,side*1.72,.14,1.6,.14,rose)
   }
   // Brackets sit outside the traffic lanes. Their higher ends stay
   // clear of the cross streets, including at Bedford and Driggs.
   if(i>=3)for(let s=2;s<l;s+=10.75){
    const top=mix(y,h,s/l)-.49,bottom=roadY(mix(u,v,s/l))-1
    k.plate(s,top,0,.42,.32,3.9,iron)
    if(Math.abs(top-bottom)>.2)k.plate(s,(top+bottom)/2,-1.48*q,.36,Math.abs(top-bottom)+.23,.36,web)
    k.plate(s,bottom,-2.35*q,.55,.43,3.3,iron)
    k.strut([s,bottom,-1.52*q],[s,top,1.61*q],.25,web)
   }
   k.axis=prev
  }
 }
}

function track(k:Steel,fine:Steel,a:number,b:number,y:number,z:number,d:number,spread:number,spreadEnd=spread){
 const n=Math.ceil((b-a)/.97)
 const third=spread>=3.56
 k.run(a-.34,b+.34,y-.61,z-.61,d,third?12.39:10.65,1.08,iron)
 k.run(a-.34,b+.34,y-.16,z-.16,d,third?12.3:10.58,.23,slate)
 for(const q of sides){
  const edge=d+q*(third?6.05:5.14)
  k.run(a-.08,b+.08,y+.21,z+.21,edge,.21,.53,web)
  fine.run(a,b,y+.91,z+.91,edge,.083,.095,flange)
  fine.run(a,b,y-1.21,z-1.21,edge,.39,.19,web)
  fine.run(a,b,y-1.19,z-1.19,d+q*2.1,.36,.18,web)
 }
 for(let j=0;j<n;j++){
  const u=mix(a,b,j/n),h=mix(y,z,j/n)
  fine.plate(u,h,d,.21,.11,third?11.16:8.7,j%3?0x524235:0x473c36)
  if(j%3===0)for(const q of sides)fine.plate(u,h+.56,d+q*(third?6.05:5.14),.084,.96,.084,web)
 }
 for(const q of third?[-1,0,1]:sides)for(const side of sides){
  const x=d+q*spread+side*.718,w=d+q*spreadEnd+side*.718
  fine.strut([a-.16,y+.136,x],[b+.16,z+.136,w],.141,silver)
 }
 // Cross ties pick up the lateral girders beneath the track bed.
 for(let u=a;u<b;u+=5.6){
  fine.plate(u,mix(y,z,(u-a)/(b-a))-1.22,d,.36,.365,third?12.42:10.74,web)
 }
}

function trestle(k:Steel,fine:Steel,s:number,d:number,y:number,offset:number){
 const steel=0x455d59,lip=0x799286
 k.plate(s,y-1.53,d,.79,.94,2*offset+1.87,steel)
 fine.plate(s,y-2.02,d,.92,.13,2*offset+2.05,lip)
 for(const q of sides){
  const z=d+q*offset,base=k.terrain.at(...k.axis.at(s,z))-.3,top=y-1.91
  k.plate(s,(base+top)/2,z,.42,top-base,.56,steel)
  fine.plate(s,base+.56,z,.76,1.11,.68,iron)
  fine.plate(s,base+1.19,z,.69,.29,.68,lip)
  fine.plate(s,top-.12,z,.77,.4,.76,lip)
  fine.strut([s,top-1.64,z],[s,top,d+q*(offset-2)],.33,steel)
  for(const side of sides)fine.plate(s,(base+top)/2,z+.27*side,.59,top-base,.073,lip)
  for(let i=0;i<4;i++)fine.plate(s,top+.16,d+q*(offset-1.13+i*.38),.96,.117,.105,web)
  fine.plate(s,top+.36,d+q*1.45,.89,.16,1.38,bulb,true)
 }
}

const green=0x34564e,mint=0x618878,rust=0x8c4144,cranberry=0xb7514e,cream=0xd3c7ad,glass=0x466264

function station(k:Steel,fine:Steel){
 const signs:T.Matrix4[]=[]
 function sign(s:number,y:number,d:number,rot:number,scale=1){
  const mat=new T.Matrix4().makeRotationY(broadway.yaw+rot)
  mat.scale(new T.Vector3(scale,scale,scale))
  mat.setPosition(...broadway.point(s,y,d))
  signs.push(mat)
 }
 for(const q of sides){
  const d=center+q*7.52,edge=center+q*9.41
  k.plate(0,platformY-.53,d,149,1.06,4,green)
  k.plate(0,platformY-.09,d,149,.21,4.04,cap)
  fine.plate(0,platformY+.027,d-q*1.78,149,.05,.46,0xffbf25)
  k.plate(-17.5,22.71,edge,114,2.49,.18,cream)
  k.plate(56.5,21.61,edge,36,.23,.14,green)
  fine.plate(56.5,22.59,edge,36,.089,.1,dark)
  // Interrupted canopies leave a stretch of open platform at each end.
  for(const [a,b] of [[-73,-60],[-39,38]]){
   const l=b-a,s=(a+b)/2
   k.plate(s,24.61,d,l,.32,4.43,rust)
   fine.plate(s,24.83,d,l,.19,.33,cranberry)
   for(const r of sides){
    k.plate(s,24.23,d+r*2.11,l,.45,.2,green)
    fine.plate(s,24.65,d+r*2.22,l,.21,.11,cranberry)
    for(let t=a+1;t<b-1;t+=5.1)fine.plate(t,24.15,d+r*1.16,2.18,.12,.22,bulb,true)
   }
   for(let t=a+.3;t<b;t+=3.1)fine.plate(t,24.79,d,.08,.07,4.39,cranberry)
  }
  for(let s=-73;s<74;s+=4.55){
   const roof=s< -60||s>=-39&&s<38
   fine.plate(s,s<38?22.8:22.02,edge,s<38?.129:.077,s<38?2.75:1.19,.18,green)
   if(roof){
    fine.plate(s,22.9,d,.163,2.91,.17,green)
    fine.plate(s,24.22,d,.24,.24,4.32,mint)
    for(const r of sides)fine.strut([s,23.26,d],[s,24.21,d+r*1.42],.117,green)
   }
   fine.plate(s,20.25,d,.31,.37,3.97,iron)
   fine.strut([s,18.58,center+q*5.74],[s,20.29,edge],.245,green)
  }
  for(const s of [-65,-30,19,32]){
   fine.plate(s,23.19,edge+q*.13,3.25,.8,.11,dark)
   sign(s,23.2,edge+q*.2,q>0?0:Math.PI,1.19)
  }
  // Cross-street fare houses with deep red eaves and cream spandrels.
  const mid=center+q*11.62
  k.plate(0,20.97,mid,13.13,.98,7.2,green)
  k.plate(0,22.94,mid,12.91,3.08,6.89,cream)
  k.plate(0,24.72,mid,13.8,.53,7.87,rust)
  k.plate(0,25.07,mid,11.54,.37,6.7,cranberry)
  for(let s=-5;s<=5;s+=2){
   fine.plate(s,23.26,mid+q*3.46,1.74,1.65,.1,glass)
   fine.plate(s,22.39,mid+q*3.51,1.85,.12,.16,green)
   fine.plate(s,23.27,mid+q*3.52,.075,1.7,.08,mint)
   fine.plate(s,20.32,mid,.33,.37,7.21,iron)
  }
  for(const r of sides){
   fine.plate(6.49*r,23.16,mid,.12,1.76,5.86,glass)
   for(let i=-3;i<=3;i++)fine.plate(r*6.58,23.16,mid+i,.09,1.78,.13,green)
  }
 }
 for(const [s,d] of lifts){
  const ground=k.terrain.at(...broadway.at(s,d))-.2,q=Math.sign(d)
  k.plate(s,(ground+25.52)/2,d,3.15,25.52-ground,3.6,glass)
  k.plate(s,25.85,d,3.53,.69,3.97,rust)
  k.plate(s,26.32,d,3,.39,3.51,cranberry)
  k.plate(s,20.97,d-q*2,3.41,1.04,4,green)
  k.plate(s,23.16,d-q*2,3.13,3.38,4,cream)
  for(const r of sides){
   for(const a of sides)fine.plate(s+r*1.51,(ground+25.52)/2,d+a*1.79,.23,25.52-ground,.22,mint)
   fine.plate(s+1.6,ground+1.35,d+r*.46,.13,2.45,.89,flange)
  }
  for(let y=ground+.4;y<25.46;y+=1.38)fine.plate(s,y,d,3.25,.115,3.74,green)
  fine.plate(s+1.65,ground+2.93,d,.18,.77,2.94,dark)
  sign(s+1.76,ground+2.93,d,Math.PI/2)
 }
 for(const [s,d] of stairs){
  const y=k.terrain.at(...broadway.at(s,d))+.015,r=ascent(s),v=s+r*stairRun
  const steps=48,half=stairHalfWidth(s,d)
  const incline=(offset:number,z:number,w:number,h:number,c:number)=>{
   if(r>0)k.run(s,v,y+offset,platformY+offset,z,w,h,c)
   else k.run(v,s,platformY+offset,y+offset,z,w,h,c)
  }
  incline(-.137,d,2*half+.08,.28,green)
  incline(2.95,d,2*half+.29,.2,rust)
  for(let i=0;i<steps;i++){
   const u=s+r*(i+.5)*stairRun/steps,top=mix(y,platformY,(i+1)/steps)
   fine.plate(u,top-.116,d,stairRun/steps+.012,.22,2*half-.06,i%2?granite:cap)
   fine.plate(u-r*.148,top-.007,d,.056,.035,2*half-.06,silver)
  }
  for(const side of sides){
   const z=d+side*half
   incline(.35,z,.122,.86,green)
   incline(.96,z,.12,.12,silver)
   incline(2.74,z,.17,.35,green)
   for(let i=0;i<=6;i++){
    const u=mix(s,v,i/6),h=mix(y,platformY,i/6)
    fine.plate(u,h+1.42,z,.127,2.9,.14,mint)
    fine.plate(u,h+.44,z,.18,.94,.17,green)
    if(i===0)fine.plate(u,h+.27,z,.26,.61,.26,iron)
    if(i<6)fine.strut([u,h+1,z],[u+r*stairRun/6,h+2.63+(platformY-y)/6,z],.053,green)
   }
  }
  k.plate(s-r*.137,y+2.81,d,.3,.71,2*half+.56,dark)
  k.plate(s-r*.136,y+3.21,d,.39,.16,2*half+.71,cranberry)
  k.plate(s,y+2.42,d,.28,.11,2*half+.04,bulb,true)
  sign(s-r*.304,y+2.81,d,-r*Math.PI/2,(2*half+.46)/2.72)
 }
 // All entrance and platform signs share a single canvas and draw call.
 const canvas=document.createElement('canvas')
 canvas.width=660;canvas.height=160
 const ctx=canvas.getContext('2d')!,w=canvas.width
 ctx.textBaseline='middle'
 ctx.fillStyle='#111519';ctx.fillRect(0,0,w,160)
 ctx.fillStyle='#f4f4ec';ctx.fillRect(0,9,w,5)
 ctx.textAlign='left';ctx.font='bold 83px Helvetica, Arial, sans-serif'
 ctx.fillText('Marcy Av',19,89,w-318)
 for(const [i,glyph] of ['J','M','Z'].entries()){
  const x=w-239+i*91
  ctx.fillStyle=i===1?'#f26528':'#99633f';ctx.beginPath();ctx.arc(x,85,42,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 60px Helvetica, Arial, sans-serif'
  ctx.fillText(glyph,x,89)
 }
 const lettering=new T.CanvasTexture(canvas)
 lettering.anisotropy=4
 const mat=new T.ShaderMaterial({
  uniforms:{...fine.palette.lights,lettering:{value:lettering}},
  vertexShader:`
   varying vec2 st;
   varying vec3 wp;
   void main(){
    st=uv;
    wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:common+`
   varying vec2 st;
   varying vec3 wp;
   uniform sampler2D lettering;
   void main(){
    vec3 ink=texture2D(lettering,st).rgb;
    gl_FragColor=vec4(finish(ink*mix(.87,.76,uNight),wp),1.);
   }`
 })
 const boards=new T.InstancedMesh(new T.PlaneGeometry(2.72,.658),mat,signs.length)
 boards.name='Marcy Av · wayfinding'
 signs.forEach((m,i)=>boards.setMatrixAt(i,m))
 boards.computeBoundingSphere()
 fine.group.add(boards)
}

export function williamsburgBridge(materials:Finishes,height:HeightField):T.Group{
 const root=new T.Group()
 root.name='Williamsburg Bridge · Marcy Av'
 const steel=(axis:Alignment=bridge)=>new Steel(materials,height,axis)
 for(const t of [-span,0]){
  const k=steel(),fine=steel()
  tower(k,fine,t)
  anchorage(k,fine,t===0?197:-span-199,t===0?1:-1)
  const label='Williamsburg · '+(t===0?'Brooklyn':'Manhattan')+' tower'
  k.attach(root,label)
  fine.attach(root,label+' · bracing',510,false)
 }
 cables(root,materials)
 const k=steel(),fine=steel()
 truss(k,fine)
 k.attach(root,'Williamsburg · trusses',1470)
 fine.attach(root,'Williamsburg · railings and floor beams',385,false)
 // Manhattan beyond the anchorage is outside the playable envelope.
 // Keep the deck and piers there and omit close-up road fittings.
 const road=steel()
 const points=[west,-span-anchor,-span,0,anchor,465,705,split,east]
 for(let i=1;i<points.length;i++){
  const start=points[i-1],end=points[i],trim=i===1?undefined:steel()
  roadway(road,trim,start,end)
  trim?.attach(root,'Williamsburg · deck fittings '+i,300,false)
 }
 road.attach(root,'Williamsburg · road and rail deck')
 const path=steel()
 paths(path)
 path.attach(root,'Williamsburg · approach paths',570,false)
 const arc=steel(),rails=steel()
 for(const c of turn){
  arc.axis=rails.axis=c.axis
  track(arc,rails,0,c.length,c.start,c.end,0,1.7+1.92*c.splay,1.7+1.92*c.splayEnd)
  if(c.pier)trestle(arc,rails,0,0,c.start,4.2)
 }
 arc.attach(root,'Jamaica Line · plaza curve',1100)
 rails.attach(root,'Jamaica Line · plaza ties',225,false)
 const el=steel(broadway),trim=steel(broadway)
 for(let s=-112;s<286;s+=20)track(el,trim,s,s+20,stationY(s),stationY(s+20),center,3.62)
 // The BQE is depressed here. Keep the long span free of columns.
 for(const q of sides){
  const d=center+q*5.64
  el.run(31,81,stationY(31)-1.62,stationY(81)-1.62,d,.53,1.43,green)
  trim.run(31,81,stationY(31)-2.38,stationY(81)-2.38,d,.69,.11,mint)
  for(let s=31;s<81;s+=2.6)trim.plate(s,stationY(s)-1.72,d,.095,1.17,.66,mint)
 }
 for(const s of railSupports)trestle(el,trim,s,center,stationY(s),5.6)
 el.attach(root,'Jamaica Line · Broadway',1170)
 trim.attach(root,'Jamaica Line · steelwork',250,false)
 const marcy=steel(broadway),finish=steel(broadway)
 station(marcy,finish)
 marcy.attach(root,'Marcy Av · platforms and entrances',840)
 finish.attach(root,'Marcy Av · steps and canopies',200,false)
 return root
}
