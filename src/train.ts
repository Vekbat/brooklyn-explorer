import * as T from 'three'
import {trainTrack} from './bridges'
import {common,type Uniforms} from './light'

// An eight-car, Brooklyn-bound express. Distances in metres along the bridge.
// Unoccupied scenery fades under the two viaducts. The cab is available over
// water and Brooklyn only, with the entire ride inside the flight polygon.
const cars=8,pitch=22.86,start=-460,finish=440,speed=16.2
const entry=-990,exit=556,period=exit-entry+cars*pitch+185
const vert=/*glsl*/`
 attribute vec4 pigment;
 varying vec4 paint;
 varying vec3 wp,wn,local;
 flat varying int car;
 void main(){
  paint=pigment;local=position;car=gl_InstanceID;
  wp=(instanceMatrix*vec4(position,1.)).xyz;
  wn=mat3(instanceMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const frag=common+/*glsl*/`
 varying vec4 paint;
 varying vec3 wp,wn,local;
 flat varying int car;
 uniform float station;
 float panel(vec2 p,vec2 halfSize,float aa){
  vec2 d=abs(p)-halfSize+.05;
  float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-.05;
  return 1.-smoothstep(-aa,aa,edge);
 }
 void main(){
  if(probe>.5)discard;
  float u=station-float(car)*22.86+local.x;
  float coverage=smoothstep(-990.,-910.,u)*(1.-smoothstep(480.,556.,u));
  if(coverage<1.&&hash(gl_FragCoord.xy)>=coverage)discard;
  vec3 n=gl_FrontFacing?normalize(wn):-normalize(wn);
  vec3 eye=normalize(cameraPosition-wp);
  vec3 reflection=reflect(-eye,n);
  float lit=visibility(wp,n);
  float code=paint.a;
  vec3 col=illuminate(paint.rgb,wp,n,.92,lit);
  float ao=smoothstep(.1,1.7,local.y);
  float detail=1.-smoothstep(30.,280.,distance(cameraPosition,wp));
  if(code>.5&&code<2.5){
   // Satin steel with fluted lower panels and a narrow, reflected sky band.
   float band=.5+.5*sin(local.y*62.8);
   col+=skyColor(reflection)*(.084+.074*smoothstep(-.12,.37,reflection.y));
   col+=vec3(.32,.27,.21)*pow(sat(dot(sun,reflection)),43.)*lit*daylight;
   col*=1.-.24*detail*band*(1.-smoothstep(1.93,2.06,local.y));
   if(code>1.5&&abs(n.y)<.1){
    float bay=mod(local.x+2.67,5.34)-2.67;
    float x=abs(bay);
    float aa=clamp(fwidth(local.x)+fwidth(local.y),.006,.163);
    float door=panel(vec2(x-2.67,local.y-2.23),vec2(.71,1.),aa);
    float frame=panel(vec2(x-2.67,local.y-2.23),vec2(.77,1.04),aa);
    col=mix(col,vec3(.065,.079,.085),frame*(1.-door));
    col*=1.-.65*door*smoothstep(2.63-aa,2.67+aa,x);
    vec2 win=vec2(x-(x>1.94?2.31:.91),local.y-2.586);
    vec2 size=vec2(x>1.94?.256:.737,.453);
    float rim=panel(win,size+.061,aa);
    float glass=panel(win,size,aa);
    vec3 interior=vec3(.16,.196,.215)+uDusk*vec3(.815,.607,.364);
    float variation=hash(vec2(floor(local.x/1.82),float(car)));
    interior*=.82+.18*variation;
    // Seat backs, upright poles and the occasional passenger silhouette.
    float passenger=length((win-vec2(variation-.5,-.159))*vec2(.81,1.));
    float silhouette=min(passenger-.113,length((win-vec2(variation-.5,-.505))*vec2(.74,.58))-.173);
    interior*=1.-.66*step(.21,variation)*(1.-smoothstep(-aa,aa,silhouette));
    interior*=1.-.34*detail*(1.-smoothstep(0.,.045,abs(win.x-.47)));
    interior+=skyColor(reflection)*(.285-.156*uDusk);
    col=mix(mix(col,vec3(.06,.075,.092),rim),interior,glass);
   }
  }else if(code>2.5&&code<3.5){
   col=paint.rgb*(.8+.38*uDusk);
  }else if(code>3.5&&code<4.5){
   // White-on-orange route bullet on the leading bulkhead.
   vec2 p=vec2(-local.z,local.y-3.519);
   float aa=clamp(fwidth(local.z)+fwidth(local.y),.005,.082);
   float disc=1.-smoothstep(.209-aa,.209+aa,length(p));
   vec2 d=p-vec2(-.022,0.);
   float glyph=abs(length(vec2(max(0.,d.x),d.y))-.097)-.023;
   glyph=min(glyph,max(abs(d.x+.055)-.023,abs(d.y)-.115));
   glyph=max(glyph,-.069-d.x);
   vec3 sign=mix(vec3(1.,.264,.026),vec3(1.),1.-smoothstep(-aa,aa,glyph));
   col=mix(vec3(.04,.047,.054),sign,disc);
  }else if(code>4.5&&code<5.5){
   bool head=car==0&&local.x>0.;
   bool tail=car==7&&local.x<0.;
   if(head||tail)col=head?vec3(1.6,1.44,1.03):vec3(1.,.04,.015);
  }else if(code==6.&&detail>0.){
   // Recessed speedometer and twin pressure gauges on the sloping desk.
   float z=local.z;
   float dial=z<-.117?-.193:z>.117?.193:0.;
   vec2 p=vec2(z-dial,(local.x-10.873)/.866);
   float size=dial==0.?.104:.067;
   float d=length(p)/size,aa=clamp(fwidth(d),.008,.16);
   float angle=atan(p.x,p.y);
   float rim=1.-smoothstep(aa,aa*2.+.052,abs(d-.952));
   float tick=1.-smoothstep(.21,.38,abs(fract(angle*4.5+.5)-.5));
   tick*=smoothstep(.664,.75,d)*(1.-smoothstep(.81,.86,d))*(1.-step(2.52,abs(angle)));
   float needle=abs(angle-(dial==0.?-.27:sign(dial)*.94));
   float pin=1.-smoothstep(.01,.038+aa,needle*d);
   pin*=1.-smoothstep(.65,.74,d);
   vec3 face=vec3(.027,.048,.052)+vec3(.39,.47,.41)*tick;
   face+=vec3(.93,.433,.166)*pin+vec3(.271,.31,.32)*rim;
   col=mix(col,face,detail*(1.-smoothstep(1.,1.+aa,d)));
  }else if(code==7.){
   // Wired privacy glass in the partition. No fictitious view into the saloon.
   vec2 grid=abs(fract(local.zy*36.)-.5);
   float mesh=1.-smoothstep(.012,.08,min(grid.x,grid.y));
   col=vec3(.144,.195,.217)+vec3(.13,.093,.042)*uDusk;
   col*=.72+.32*smoothstep(2.32,3.13,local.y)-.23*mesh*detail;
   col+=skyColor(reflection)*.084;
  }
  gl_FragColor=vec4(finish(col*(.63+.37*ao),wp),1.);
 }`

// Local car coordinates: +X toward Brooklyn, +Z to the driver's right.
// The windscreen is an actual opening in the shell, with an instrument sill,
// roof return, rim and two side windows that also work when looking around.
function coach(){
 const positions:number[]=[],normals:number[]=[],colors:number[]=[],index:number[]=[]
 const steel=0xb3b9b8,trim=0x535f64,black=0x1b2127,panel=0x34414b
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,col:number,code=0,tilt=0)=>{
  const shape=new T.BoxGeometry(w,h,d)
  if(tilt)shape.rotateZ(tilt)
  const a=shape.attributes.position,n=shape.attributes.normal,first=positions.length/3
  for(let i=0;i<a.count;i++){
   positions.push(a.getX(i)+x,a.getY(i)+y,a.getZ(i)+z)
   normals.push(n.getX(i),n.getY(i),n.getZ(i))
   colors.push((col>>16)/255,((col>>8)&255)/255,(col&255)/255,code)
  }
  for(const id of shape.index!.array)index.push(first+id)
  shape.dispose()
 }
 box(0,.953,0,22.45,.396,2.88,trim,1)
 box(0,1.51,0,22.51,.749,2.985,steel,1)
 box(0,3.529,0,22.51,.447,2.994,steel,1)
 box(0,3.787,0,22.41,.16,2.74,0x8d9599,1)
 box(0,3.884,0,22.17,.06,2.26,0x757d80,1)
 box(0,.655,0,22.85,.213,.288,black)
 box(0,.582,0,9.824,.428,2.21,panel)
 for(const s of [-1,1]){
  box(7.944*s,.461,0,3.625,.633,1.961,black)
  for(const offset of [-.955,.955])box(7.944*s+offset,.207,0,.422,.414,1.76,0x3a3a39)
  box(s*7.78,3.988,0,4.925,.196,1.787,0x666e73)
  box(s*7.78,4.091,0,4.517,.019,1.394,0x363e43)
  box(-.474,2.265,s*1.492,18.798,2.148,.063,steel,2)
  box(0,3.336,s*1.496,22.362,.093,.066,trim,1)
  box(0,1.167,s*1.493,22.36,.083,.073,trim,1)
  box(0,2.224,s*1.037,.054,2.215,.053,0xd1c299,1)
  box(-.48,1.545,s*1.154,18.636,.335,.562,0x4a7181)
  box(-.48,1.866,s*1.356,18.675,.416,.179,0x517c8e)
  box(-.84,3.27,s*.842,19.48,.054,.164,0xffdb98,3)
  // Recess the cab windows above real sills, ahead of the saloon doors.
  box(10.01,1.6,s*1.467,2.24,.889,.115,steel,1)
  box(10.01,3.233,s*1.467,2.24,.19,.115,steel,1)
  box(9.037,2.595,s*1.467,.235,1.25,.115,steel,1)
  for(const x of [9.157,11.029])box(x,2.59,s*1.424,.074,1.181,.137,black)
  for(const y of [2.052,3.131])box(10.093,y,s*1.421,1.894,.058,.124,black)
  box(10.04,2.006,s*1.367,2.092,.051,.196,trim)
  for(const side of [-1,1]){
   box(s*11.142,2.587,side*1.405,.188,1.512,.18,trim,1)
   box(s*11.095,2.587,side*1.293,.154,1.443,.072,black)
   box(s*11.27,1.588,side*1.138,.066,.314,.453,black)
   box(s*11.307,1.59,side*1.138,.026,.219,.349,0x343838,5)
   if(s<0){
    box(-9.948,2.59,side*1.424,.121,1.486,.13,black)
    box(-10.072,2.59,side*1.428,.082,1.484,.122,steel,1)
   }
  }
  box(s*11.146,1.929,0,.198,.115,2.87,black)
  box(s*11.155,3.275,0,.188,.121,2.87,black)
  box(s*11.277,3.514,0,.056,.466,.857,black,4)
 }
 box(-11.196,2.591,0,.11,1.264,2.682,0x3a4850)
 // The partition conceals the simplified passenger shell, including its
 // exterior-only window artwork, even at the extremes of a full yaw turn.
 box(8.975,2.23,0,.125,2.29,2.932,0x5c6869)
 box(9.052,2.542,0,.046,1.493,.86,black)
 box(9.086,2.542,0,.034,1.437,.806,0x788586)
 box(9.112,2.668,0,.025,.727,.597,black)
 box(9.13,2.668,0,.012,.658,.537,0x56676d,7)
 box(9.152,2.224,-.32,.093,.053,.051,trim)
 box(9.21,2.228,-.246,.041,.037,.198,0xb7b8a9,1)
 for(const s of [-1,1]){
  box(9.057,2.626,s*.935,.067,1.23,.829,panel)
  box(9.104,2.626,s*.935,.031,1.15,.757,0x667478)
  for(let j=0;j<5;j++)box(9.126,2.995-j*.043,s*.935,.033,.02,.582,black)
  box(9.14,2.164,s*1.186,.049,.121,.039,trim)
  box(10.008,3.277,s*1.322,2.05,.069,.243,panel)
 }
 box(10.003,1.889,0,2.019,.027,2.858,0x222b30)
 box(10.924,1.953,0,.631,.217,2.685,panel)
 box(10.945,2.062,0,.466,.04,2.616,0x151e24)
 box(10.635,2.016,0,.069,.048,2.64,black)
 box(10.889,2.107,0,.278,.07,.629,black,0,Math.PI/6)
 box(10.875,2.14,0,.243,.007,.585,0x171f22,6,Math.PI/6)
 for(const s of [-1,1]){
  const z=s*.435
  box(10.86,2.095,z,.193,.031,.147,black)
  box(10.853,2.114,z,.123,.013,.018,trim)
  box(10.859,2.168,z,.023,.111,.02,0xbac0b4,1,s*.24)
  box(10.845,2.218,z,.053,.042,.103,0x242729)
  for(let j=0;j<3;j++){
   box(10.92,2.089,s*(.605+j*.067),.085,.021,.043,black)
   box(10.93,2.101,s*(.605+j*.067),.019,.006,.027,j===0?0xba723e:0x61957b,3)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geometry.setAttribute('pigment',new T.Float32BufferAttribute(colors,4))
 geometry.setIndex(index)
 return geometry
}

// A very light reflection on actual openings. Both side views retain
// parallax through the truss. Only the occupied cab needs this glass pass.
function cabGlass(lights:Uniforms){
 const g=new T.PlaneGeometry(1.87,1.075)
 const mat=new T.ShaderMaterial({
  uniforms:lights,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   varying vec3 wp,wn;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    wn=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:common+`
   varying vec3 wp,wn;
   void main(){
    if(probe>.5)discard;
    vec3 ray=normalize(wp-cameraPosition);
    vec3 n=normalize(wn);
    float edge=pow(1.-sat(abs(dot(n,ray))),3.);
    vec3 c=skyColor(reflect(ray,n))*vec3(.72,.86,.91);
    gl_FragColor=vec4(c,.079+.29*edge);
   }`
 })
 mat.forceSinglePass=true
 const windows=new T.Group()
 windows.name='D train · cab glazing'
 for(const side of [-1,1]){
  const pane=new T.Mesh(g,mat)
  pane.position.set(10.093,2.59,side*1.419)
  windows.add(pane)
 }
 return windows
}

export class Train{
 readonly group=new T.Group()
 readonly body=new T.Object3D()
 readonly train:T.InstancedMesh
 private glass:T.Group
 private station:T.IUniform<number>
 private sphere=new T.Sphere(new T.Vector3(),101)
 private frustum=new T.Frustum()
 private matrix=new T.Matrix4()
 private car=new T.Object3D()
 private elapsed=0
 u=-142
 constructor(lights:Uniforms){
  this.station=lights.railHead
  const mat=new T.ShaderMaterial({uniforms:{...lights,station:this.station},vertexShader:vert,fragmentShader:frag})
  this.train=new T.InstancedMesh(coach(),mat,cars)
  this.sphere.center.set(...trainTrack(this.u-(cars-1)*pitch*.5))
  this.train.name='Eight-car D express'
  this.group.name='Manhattan Bridge · Brooklyn-bound D'
  this.glass=cabGlass(lights)
  this.glass.visible=false
  this.body.add(this.glass)
  this.group.add(this.train,this.body)
  this.layout()
 }
 private layout(){
  this.station.value=this.u
  for(let i=0;i<cars;i++){
   // Pitch each car on the chord between its two trucks.
   const u=this.u-i*pitch
   const [x,y,z]=trainTrack(u-7.944),[a,b,c]=trainTrack(u+7.944)
   const car=i?this.car:this.body
   car.position.set((x+a)/2,(y+b)/2,(z+c)/2)
   car.rotation.set(0,Math.atan2(z-c,a-x),Math.atan2(b-y,15.888),'YZX')
   car.updateMatrix()
   this.train.setMatrixAt(i,car.matrix)
  }
  this.train.instanceMatrix.needsUpdate=true
  this.train.boundingSphere=this.sphere
 }
 pick(ray:T.Raycaster){
  if(!this.group.visible||this.u<start||this.atEnd)return false
  const hit=ray.intersectObject(this.train,false)[0]
  if(!hit)return false
  const u=this.u-(hit.instanceId??0)*pitch
  return u>entry+6&&u<exit-6
 }
 board(picked:boolean){
  if(!picked)this.u=start
  this.sphere.center.set(...trainTrack(this.u-(cars-1)*pitch*.5))
  this.layout();this.group.visible=true;this.glass.visible=true
 }
 get atEnd(){return this.u>=finish}
 get sway(){return Math.sin(this.elapsed*7.81)*.0012+Math.sin(this.elapsed*15.14)*.00036}
 update(cam:T.PerspectiveCamera,dt:number,aboard:boolean){
  const was=this.group.visible
  this.glass.visible=aboard
  if(dt>0){
   this.elapsed+=dt
   this.u+=dt*speed
   if(aboard)this.u=Math.min(this.u,finish)
   else if(this.u>entry+period)this.u-=period
   this.sphere.center.set(...trainTrack(this.u-(cars-1)*pitch*.5))
  }
  this.group.visible=aboard||(this.u<exit+pitch*cars&&this.u>=entry&&this.sphere.center.distanceToSquared(cam.position)<1650**2)
  if(!this.group.visible){
   this.station.value=-2000
   return was
  }
  if(dt>0||!was)this.layout()
  if(!dt)return !was
  this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  return !was||aboard||this.frustum.intersectsSphere(this.sphere)
 }
}
