/** Non-prismatic crowns of the Lower Manhattan and distant Midtown skyline.
 * Shells and setbacks below the crowns are tracked separately in data/horizon.json.
 */
import * as T from 'three'
import {common,Uniforms} from './light'
import {rad} from './data'
type Pt=[x:number,y:number,z:number]
const vertex=/*glsl*/`
 varying vec3 wp,wn;
 varying float kind;
 attribute float surfaceKind;
 void main(){
  wp=position;wn=normal;kind=surfaceKind;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`
const fragment=common+/*glsl*/`
 varying vec3 wp,wn;
 varying float kind;
 void main(){
  vec3 n=normalize(wn);
  vec3 v=normalize(cameraPosition-wp);
  float k=floor(kind+.5);
  vec3 c=mix(vec3(.34,.36,.37),vec3(.69,.656,.575),step(1.5,k));
  if(k==3.)c=vec3(.179,.335,.316);
  if(k==4.)c=vec3(.716,.725,.733);
  if(k==5.)c=vec3(.225,.544,.499);
  if(k==6.)c=vec3(.957,.682,.21);
  c=illuminate(c,wp,n,.9,1.);
  if(k==1.){
   vec3 r=reflect(-v,n);
   float sky=smoothstep(-.115,.32,r.y);
   vec3 glass=mix(vec3(.155,.235,.318),skyColor(r)*vec3(.73,.855,.98),.29+.48*sky);
   float fres=pow(1.-abs(dot(n,v)),3.);
   float spandrel=smoothstep(.03,.18,abs(fract((wp.y-60.)/4.1)-.95));
   float shade=.94+.09*hash(vec2(floor(wp.y/4.1),4.));
   c=mix(glass,vec3(.357,.49,.591),.22);
   c*=.85+.23*max(0.,dot(n,sun))+.06*n.y;
   c=mix(c,c*shade*(.79+.21*spandrel),1.-smoothstep(1.65,4.,fwidth(wp.y)));
   c+=fres*.105+vec3(.88,.9,1.)*pow(sat(dot(sun,r)),185.)*.58*daylight;
   c*=mix(vec3(1.),vec3(.195,.263,.437),sqrt(uNight));
   float bay=dot(wp.xz,vec2(.5,.386));
   vec2 office=vec2(bay,wp.y/4.1);
   float light=hash(floor(office*vec2(.37,1.)));
   float lit=smoothstep(.49,.82,light)*spandrel*(.25+.75*step(.25,fract(bay)));
   float solid=1.-smoothstep(1.85,6.,fwidth(wp.y));
   c+=uDusk*vec3(.782,.784,.703)*mix(.081,lit,solid);
   if(wp.y>387.)c=mix(c*.849,vec3(.583,.732,1.),uDusk*.774);
  }
  if(k==4.)c+=uDusk*vec3(.688,.762,.929);
  if(k==3.||k==5.)c+=uDusk*vec3(.165,.367,.323);
  if(k==6.)c+=uDusk*vec3(1.,.667,.232);
  gl_FragColor=vec4(finish(c,wp),1.);
 }`
export function crowns(u:Uniforms){
 const p:number[]=[],normals:number[]=[],coating:number[]=[]
 let cx=0,cz=0,co=1,si=0
 const site=(x:number,z:number,yaw:number)=>{cx=x;cz=z;co=Math.cos(yaw*rad);si=Math.sin(yaw*rad)}
 const point=(x:number,y:number,z:number):Pt=>[cx+co*x-si*z,y,cz+si*x+co*z]
 function tri(a:Pt,b:Pt,c:Pt,k:number){
  const ab=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const ac=new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2])
  const n=ab.cross(ac).normalize()
  if(n.x*(a[0]-cx)+n.z*(a[2]-cz)<0)n.multiplyScalar(-1)
  for(const pt of [a,b,c]){
   p.push(...pt);normals.push(n.x,n.y,n.z);coating.push(k)
  }
 }
 function ring(y:number,r:number,top:number,r2:number,n:number,k:number,off=0){
  const at=(i:number,y:number,r:number)=>point(Math.sin(i*2*Math.PI/n+off)*r,y,Math.cos(i*2*Math.PI/n+off)*r)
  for(let i=0;i<n;i++){
   const a=at(i,y,r),b=at(i+1,y,r),c=at(i+1,top,r2),d=at(i,top,r2)
   tri(a,b,d,k);tri(b,c,d,k)
   if(r2>0)tri(c,d,point(0,top,0),k)
  }
 }
 // Eight interlocking triangular faces meet the square parapet at 45 degrees.
 site(-2550.12,-2444.19,29.33)
 const foot=[[-30.47,-30.47],[30.47,-30.47],[30.47,30.47],[-30.47,30.47]]
 const top=[[0,-30.47],[30.47,0],[0,30.47],[-30.47,0]]
 const base=(i:number)=>point(foot[i%4][0],60.2,foot[i%4][1])
 const cap=(i:number)=>point(top[i%4][0],421,top[i%4][1])
 for(let i=0;i<4;i++){
  tri(base(i),base(i+1),cap(i),1)
  tri(base(i+1),cap(i+1),cap(i),1)
  tri(point(0,421,0),cap(i),cap(i+1),2)
 }
 ring(421,19.7,425,19.7,24,0)
 ring(425,12,438,9.5,16,0)
 for(const y of [426,432,438])ring(y,19, y+1.4,19,32,4)
 ring(438,3.72,466,3.05,12,4)
 ring(466,3.13,522,2.04,12,0)
 ring(522,2.19,545.7,1.1,10,4)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  const ax=point(Math.cos(a)*19,438,Math.sin(a)*19)
  const da=point(Math.cos(a+.017)*19,438,Math.sin(a+.017)*19)
  tri(ax,da,point(0,495,0),4)
 }
 site(-2254.37,-1772.78,38.1)
 ring(234.95,16.9,257.4,3.33,4,3,Math.PI*.25)
 ring(257.3,2.26,269,.35,6,4)
 ring(268,.52,292,.24,5,0)
 site(-2084.2,-1713.25,-50.68)
 ring(254.9,6.94,262.3,3.5,8,2);ring(262.2,3.55,269,2.52,8,2);ring(269,2.2,296,.44,7,4)
 site(-2127.24,-2374.1,31)
 ring(226.8,11.56,247.1,2.85,4,3,Math.PI*.25);ring(247,2.35,251,1.28,8,3)
 for(const i of [-1,1])for(const j of [-1,1]){
  tri(point(i*9.5,221,j*10),point(i*12,221,j*10),point(i*11,234,j*11),2)
 }
 site(-230,-6380,29);ring(380,7.8,396,5,12,4);ring(396,2.3,459,1.28,7,4)
 site(643,-6735,29);ring(284.9,12.6,302,2.5,8,4);ring(301.9,2.5,332,.32,8,4)
 site(361,-6890,29);ring(412.9,2.28,445,.65,6,4)
 // The outer star fort is an OTI footprint. Above it the pedestal, robe and
 // torch are a distant silhouette with the NPS overall dimensions, in metres.
 site(-5201.45,194.1,-43)
 const stage=(base:number,r:number,y:number,s:number,k=2)=>ring(base,r,y,s,4,k,Math.PI*.25)
 stage(10.1,23.2,14,21.7)
 stage(14,20.9,20,19.7);stage(20,20.3,21.5,20.4)
 stage(21.4,18.8,37.3,14.3);stage(37.2,15.6,38.8,15.6)
 stage(38.8,14.6,45.4,13.6);stage(45.4,15.54,47.41,15.54)
 stage(47.41,12.41,51.82,11.01)
 const halo=(x:number,y:number,z:number,rx:number,rz:number,i:number,fold=0)=>{
  const a=i*Math.PI/9,s=1+fold*(Math.cos(7*a)+.42*Math.sin(5*a))
  return point(x+rx*s*Math.cos(a),51.82+y,z+rz*s*Math.sin(a))
 }
 type Level=[number,number,number,number,number,number?]
 function loft(rows:Level[],kind=5){
  for(let j=1;j<rows.length;j++){
   const step=(i:number,k:number)=>{const [x,y,z,w,d,f]=rows[k];return halo(x,y,z,w,d,i,f)}
   for(let i=0;i<18;i++){
    const a=step(i,j-1),b=step(i+1,j-1),c=step(i+1,j),d=step(i,j)
    tri(a,b,d,kind);tri(b,c,d,kind)
   }
  }
 }
 loft([[0,0,0,6.87,5.84,.12],[-.6,3.8,-.26,6.61,5.68,.115],[-.92,12,.27,5.3,4.12,.1],[-.53,17,.82,5.35,4.24,.058],[.34,22.4,.11,5.28,3.61,.075],[.47,25.8,-.25,6.78,3.46,.051],[.12,27.4,-.54,4.24,2.97,.044],[0,28.6,.21,1.59,1.71],[0,29.76,.8,1.82,2.18],[0,32.2,.5,2.07,2.59],[0,33.86,.18,1.66,1.85],[0,34.5,-.19,.1,.19]])
 loft([[-5.41,21.8,1.79,2.41,3.26],[-7.16,23.04,1.35,2.23,2.84],[-4.57,26.6,-.6,2.49,2.11]])
 loft([[5.21,21.16,1.2,2.77,2.63,.07],[6.29,26.83,.46,3.18,2.46,.06],[7.62,30.2,.83,2.06,1.81],[8.13,34.69,1.77,1.47,1.39],[8.1,37.93,2.43,1.01,1.18],[8.2,39.46,2.5,1.34,1.19],[8.2,40.25,2.5,1.21,1.3]])
 loft([[8.2,37.75,2.5,.84,.81],[8.2,40.28,2.51,1.03,1.07],[8.2,41.79,2.51,2.48,2.44],[8.2,42.4,2.51,2.16,2.17]])
 loft([[8.2,42.4,2.51,1.46,1.26],[8.42,44.04,2.69,1.83,1.25],[7.44,46.05,2.52,.02,.02]],6)
 for(let i=-3;i<=3;i++){
  const a=i*Math.PI/6.32
  const tip=point(5.66*Math.sin(a),84.38+5.21*Math.cos(a),.01)
  tri(point(2.3*Math.sin(a-.21),84.4+1.39*Math.cos(a-.21),1.31),point(2.3*Math.sin(a+.21),84.4+1.39*Math.cos(a+.21),1.27),tip,5)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geom.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geom.setAttribute('surfaceKind',new T.Float32BufferAttribute(coating,1))
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
 const dst=new T.Mesh(geom,mat);dst.name='New York skyline crowns'
 return dst
}
