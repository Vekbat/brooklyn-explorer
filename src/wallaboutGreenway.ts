import * as T from 'three'
import type {HeightField} from './data'
import type {Finishes,XZ} from './kit'
import {common} from './light'

// The two-way path stays on the yard side of all three streets. Separate
// control points round the corner onto Williamsburg Street West and Kent.
export const greenway:XZ[]=[
 [933.89,-771.1],[979.89,-768.85],[1033.88,-765.88],[1120.87,-760.78],
 [1290.87,-751.47],[1406.88,-744.74],[1476.93,-742.0],[1486.12,-742.19],
 [1494.37,-743.24],[1665.28,-779.23],[1693.34,-784.65],[1697.04,-785.98],
 [1699.73,-789.07],[1701.28,-793.27],[1706.72,-814.81],[1717.61,-861.71],
 [1739.67,-959.21],[1740.07,-967.53],[1729.45,-1031.89],[1726.66,-1042.3],
 [1721.2,-1052.1],[1689.38,-1084.53],[1680.29,-1092.45],[1672.77,-1100.48],
 [1657.71,-1117.89],[1604.94,-1174.46],[1547.42,-1234.48],[1513.43,-1270.47],
 [1465.01,-1321.02],[1449.67,-1336.08],[1432.11,-1356.2],[1349.45,-1443.57],
 [1342.76,-1449.25],[1339.51,-1454.27],[1338.55,-1459.6],[1339.39,-1465.18]
]
const verts=/* glsl */`
 varying vec3 wp;
 varying vec2 st;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const frag=common+/* glsl */`
 varying vec3 wp;
 varying vec2 st;
 float stroke(vec2 p,vec2 a,vec2 b){
  vec2 s=b-a;
  return length(p-a-s*clamp(dot(p-a,s)/dot(s,s),0.,1.));
 }
 float symbol(vec2 p){
  float mark=stroke(p,vec2(0.,.2),vec2(0.,1.65));
  mark=min(mark,stroke(vec2(abs(p.x),p.y),vec2(0.,1.65),vec2(.31,1.14)));
  // Two wheels and a frame in plan. Reverse the other lane's stencil.
  vec2 q=p+vec2(0.,1.42);
  mark=min(mark,abs(length((q-vec2(.14,.55*sign(q.y)))*vec2(1.36,1.))-.325));
  vec2 hub=vec2(.14,-.55),pedal=vec2(.14,-.04),saddle=vec2(-.26,-.25);
  mark=min(mark,stroke(q,hub,saddle));
  mark=min(mark,stroke(q,hub,pedal));
  mark=min(mark,stroke(q,saddle,pedal));
  mark=min(mark,stroke(q,saddle,vec2(.14,.55)));
  mark=min(mark,stroke(q,vec2(.14,.55),vec2(-.34,.29)));
  mark=min(mark,stroke(q,vec2(-.34,.29),vec2(-.34,.51)));
  mark=min(mark,stroke(q,vec2(-.29,-.42),vec2(-.29,-.13)));
  return 1.-smoothstep(.036,.066,mark);
 }
 void main(){
  float d=distance(cameraPosition,wp),u=abs(st.x),v=st.y;
  float near=1.-smoothstep(26.,105.,d);
  float grit=valueNoise(wp.xz*36.)*.09+valueNoise(wp.xz*3.7)*.055;
  vec3 c=vec3(.225,.246,.243)+grit;
  // Bright conflict-zone surfaces at paved gates, dark pavement between.
  vec2 p=wp.xz;
  if((p.y>-780.&&(abs(p.x-1121.)<8.||abs(p.x-1291.)<12.))||
     (p.y<-1318.&&p.y>-1358.&&abs(p.x-1437.)<12.)||p.y<-1449.)
    c=vec3(.094,.376,.258)+grit;
  float line=1.-smoothstep(.035,.056,u);
  c=mix(c,vec3(.97,.78,.29),line*step(fract(v/3.6),.43)*near);
  vec2 stencil=vec2(u-.731,(mod(v,49.)-24.)*sign(st.x));
  float paint=smoothstep(1.344,1.363,u)*(1.-smoothstep(1.428,1.451,u));
  if(abs(stencil.y)<2.55&&near>.01)paint=max(paint,symbol(stencil));
  c=mix(c,vec3(.895,.88,.794),paint*near);
  if(u>1.475)c=vec3(.601,.582,.547)+grit-.16*step(fract(v/1.8),.016);
  vec3 n=vec3(0.,1.,0.);
  gl_FragColor=vec4(finish(illuminate(c,wp,n,.95,visibility(wp,n))+pavementLight(wp,c),wp),1.);
 }`

export function path(materials:Finishes,height:HeightField){
 const mat=new T.ShaderMaterial({uniforms:materials.lights,vertexShader:verts,fragmentShader:frag,
  polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1.45})
 const group=new T.Group()
 group.name='Brooklyn Waterfront Greenway'
 const normal=greenway.map((_,i)=>{
  const a=greenway[Math.max(0,i-1)],b=greenway[Math.min(greenway.length-1,i+1)]
  const l=Math.hypot(b[0]-a[0],b[1]-a[1])
  return [(a[1]-b[1])/l,(b[0]-a[0])/l]
 })
 let distance=0
 for(const [first,last] of [[0,6],[6,15],[15,25],[25,greenway.length-1]]){
  const p:number[]=[],uv:number[]=[],indices:number[]=[]
  for(let i=first;i<last;i++){
   const a=greenway[i],b=greenway[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])
   const n=Math.ceil(l/1.24)
   for(let j=i===first?0:1;j<=n;j++){
    const t=j/n
    for(let k=-3;k<=3;k++){
     const lip=Math.abs(k)===3,d=lip?Math.sign(k)*1.63:k*.79
     const coord=(m:number)=>a[m]+(b[m]-a[m])*t+d*(normal[i][m]*(1-t)+normal[i+1][m]*t)
     const x=coord(0),z=coord(1),q=p.length/3
     p.push(x,height.at(x,z)+(lip?-.025:.099),z)
     uv.push(d,distance+l*t)
     if(k<3&&q>=7)indices.push(q-7,q-6,q,q,q-6,q+1)
    }
   }
   distance+=l
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  const m=new T.Mesh(g,mat)
  m.name='Greenway · protected two-way path'
  group.add(m)
 }
 return group
}
