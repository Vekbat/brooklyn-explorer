/**
 * Surveyed frames and outer envelopes along Cadman Plaza and at Clark Street.
 * u and v are metres along the block. Y is NAVD88, including the roof peaks.
 * See docs/CIVIC.md and scripts/civic.py for source and comparison checks.
 */
import * as T from 'three'
import park from '../data/civic.json'
import {Block, HeightField, rad, touch} from './data'
import {Finishes, Kit, Front, V, XZ} from './kit'

const post=3000242, pier=3001937, clark=3335928, memorial=3335882
export const civicBins=new Set([post,pier,clark,memorial])
const pale=0xcdc8bc, granite=0xbcb7ad, ivory=0xdad5c9, shade=0x8d887d, brown=0x76574d
const iron=0x353631, glass=0x192525, slate=0x434950, seam=0x656b70, copper=0x639588
const pi=Math.PI
type Plan=XZ[]
const rect=(a:number,b:number,c:number,d:number):Plan=>[[a,b],[c,b],[c,d],[a,d]]

class Site {
 c:number;s:number
 constructor(readonly x:number,readonly z:number,readonly angle:number){
  this.c=Math.cos(angle*rad);this.s=Math.sin(angle*rad)
 }
 pt(u:number,v:number):XZ{return [this.x+u*this.c-v*this.s,this.z+u*this.s+v*this.c]}
 ring(plan:Plan){return plan.flatMap(([u,v])=>this.pt(u,v))}
 face(k:Kit,u=0,v=0,x=u+1,z=v){return k.face(this.pt(u,v),this.pt(x,z))}
 faces(k:Kit,plan:Plan){
  return plan.map(([u,v],i)=>this.face(k,...plan[(i+1)%plan.length],u,v))
 }
}
const po=new Site(-584.43,-559.06,2.3), pp=new Site(-732.88,-513.62,21.3)
const cap=new Site(...pp.pt(55.52144,26.05048),-12.39)
const st=new Site(-900.06,-809.45,20.05), war=new Site(-659.95,-836.27,2.1)

// Recurring plans share a perimeter between the collidable solids and their pitched roofs.
const north:Plan=[[1.245,2.51],[24.1,0],[38.11,.01],[70.595,.67],[70.6,59.51],[71.34,59.52],
 [71.34,67.54],[54.51,67.54],[54.51,53.14],[42.69,53.14],[42.69,18.61],[29.27,18.61],
 [29.27,53.14],[17.38,53.14],[17.38,67.54],[0,67.54],[0,58.17],[1.245,58.17]]
const upper:Plan=[[4.64,5.56],[24.1,3.24],[38.11,3.25],[67.27,3.87],[67.28,64.1],
 [57.65,64.1],[57.65,14.78],[14.13,14.78],[14.13,64.1],[4.64,64.1]]
const mansard:Plan=[[.02,67.54],[70.22,67.54],[70.22,81.83],[71.83,81.83],[71.83,99.67],
 [62.71,99.66],[62.71,97.98],[43.26,97.98],[31.37,98.49],[7.75,98.49],[7.75,99.08],[0,99.08]]
const turret=rect(.02,91.32,7.75,99.08)
const podium:Plan=[[.85,22.2],[14.88,21.54],[35.95,7.56],[40.6,14.55],[50.83,7.77],
 [70.49,36.71],[59.68,44.18],[59.91,70.04],[50.81,70.14],[50.8,71.65],[14.34,72.04],
 [14.32,71],[5.51,71.06],[5.47,68.33],[1.8,68.37],[1.71,59.1],[.29,59.1],[0,31.54],[.96,31.53]]
const office:Plan=[[7.4,22.12],[15.97,21.59],[36.01,7.93],[40.55,14.64],[50.75,7.98],[70.31,37.07],
 [59.65,44.27],[59.82,64.61],[48.42,64.72],[48.42,66.6],[17.15,66.94],[17.15,65.29],
 [7.83,65.4],[7.69,53.5],[6.12,53.52],[5.91,34.21],[7.48,34.2]]
const roof:Plan=[[10.61,25.16],[17.02,24.84],[35.1,12.48],[39.69,19.19],[49.88,12.47],[65.87,36.17],
 [56.45,42.59],[56.63,61.45],[45.39,61.56],[45.39,63.48],[20.1,63.82],[20.1,62.17],
 [11,62.25],[10.89,50.29],[9.29,50.31],[9.13,37.41],[10.67,37.4]]
// The oblique spire shares a wall with the tower. Wrap the support and notch
// the upper roof around it so neither the roof nor the podium cuts through.
const spur:Plan=[[57.6432,15.4418],[66.1301,28.1722]]
const shaft:Plan=[...office.slice(0,5),[56.3479,16.3053],...spur,[64.8852,29.0021],...office.slice(5)]
const skirt:Plan=[...podium.slice(0,5),[56.541,16.1767],...spur,[65.1389,28.833],...podium.slice(5)]
const officeRoof:Plan=[...roof.slice(0,5),[53.662,18.0755],[44.8892,23.924],[53.395,36.6827],
 [62.2383,30.7872],...roof.slice(5)]
const wing:Plan=[[55.09,22.3],[70.5,22.3],[70.5,61.74],[35.55,61.76],[35.55,45.19],[55.09,45.19]]

/** Keep all original indices and ground rings (including the postal light court). */
export function adjustCivic(rows:Block[]){
 const divided=new Set(rows.filter(b=>!b[9]&&civicBins.has(b[0])).map(b=>b[0]))
 for(const b of rows.slice()){
  const id=b[0]
  if(!civicBins.has(id)||!b[9]||divided.has(id))continue
  const tier=(s:Site,p:Plan,y:number,top:number,floors=1,style=14)=>{
   rows.push([id,style,y,top,floors,b[5],0,[s.ring(p)],'',0])
  }
  if(id===post){
   b[1]=14;b[3]=45.36;b[4]=3;b[6]=0
   tier(po,north,45.36,56.14,2,14)
   tier(po,upper,56.14,62.85)
   tier(po,[[14.13,14.78],[57.65,14.78],[57.65,53.14],[42.69,53.14],[42.69,18.61],
     [29.27,18.61],[29.27,53.14],[14.13,53.14]],56.14,61.06)
   tier(po,[[3.83,67.54],[17.4,67.54],[17.4,63.22],[54.49,63.22],[54.49,67.54],[66.78,67.54],
     [66.78,94.53],[7.75,94.53],[7.75,91.32],[3.83,91.32]],45.36,51.44)
   tier(po,turret,45.36,65.19,3)
   tier(po,rect(2.4,93.7,5.37,96.7),65.19,71.02)
   tier(po,rect(3.51,94.82,4.26,95.58),71.02,74.63)
   tier(po,rect(65.91,87.82,68.03,94.17),51.44,53.62)
   tier(po,rect(66.75,88,67.28,93.6),53.62,56.12)
  }else if(id===pier){
   b[1]=1;b[3]=32.17;b[4]=1;b[5]=9
   tier(pp,skirt,32.17,54.19,5,1)
   tier(pp,shaft,54.19,77.98,6,1)
   tier(pp,shaft,77.98,82.16,1,12)
   tier(pp,shaft,82.16,108.89,7,1)
   tier(pp,shaft,108.89,113.53,1,12)
   tier(pp,officeRoof,113.53,122.28)
   tier(cap,rect(-7.65,-7.65,7.65,7.65),113.53,127.35,2,12)
   tier(cap,rect(-3.82,-3.82,3.82,3.82),127.35,135.51)
   tier(cap,rect(-1.6,-1.6,1.6,1.6),135.51,141.58)
   tier(cap,rect(-.38,-.38,.38,.38),141.58,145)
  }else if(id===clark){
   b[1]=12;b[3]=29.47;b[4]=1
   tier(st,rect(13.85,45.11,35.55,61.75),29.47,38.19,2,12)
   tier(st,[[41.95,6.39],[45.44,6.39],[45.44,.03],[70.45,.03],[70.45,22.3],[55.09,22.3],
     [55.09,14.88],[45.44,14.88],[45.44,29.6],[41.95,29.6]],29.47,51.88,6,12)
   tier(st,[[45.44,.03],[70.45,.03],[70.45,8.51],[65.33,8.51],[65.33,20.63],[55.13,20.63],
     [55.13,8.51],[45.44,8.51]],51.88,56.13,1,12)
   tier(st,wing,29.47,64.17,10,12)
   tier(st,rect(42.3,49.8,55.86,54.6),64.17,68.57)
   tier(st,rect(58.91,29.52,66.93,38.59),64.17,76.86,3,12)
   tier(st,rect(61.97,32.9,63.87,35.22),76.86,79.82)
  }else if(id===memorial){b[1]=14;b[3]=34.38;b[4]=1;b[6]=0}
 }
}

// One batch per site and distance. Use the shared sun, cubemap, haze and shadow
// samplers so glass and masonry respond to changes in time and surroundings.
class Skin {
 p:number[]=[];c:number[]=[]
 constructor(readonly k:Kit){}
 tri(a:V,b:V,c:V,colour:number,finish=0){
  this.p.push(...a,...b,...c)
  for(let i=0;i<3;i++)this.c.push(colour>>16,(colour>>8)&255,colour&255,finish)
 }
 quad(a:V,b:V,c:V,d:V,colour:number,m=0){this.tri(a,b,c,colour,m);this.tri(a,c,d,colour,m)}
 panel(f:Front,x:number,y:number,d:number,w:number,h:number,colour:number,m=0){
  this.quad(f.at(x-w*.5,y,d),f.at(x+w*.5,y,d),f.at(x+w*.5,y+h,d),f.at(x-w*.5,y+h,d),colour,m)
 }
 finish(name:string){
  if(!this.p.length)return
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  geom.setAttribute('cladding',new T.Uint8BufferAttribute(this.c,4,true))
  geom.computeVertexNormals();geom.computeBoundingSphere()
  const ref=this.k.palette.get('matte')
  const surface = new T.ShaderMaterial({
   uniforms:ref.uniforms,side:T.DoubleSide,defines:ref.defines,
   vertexShader:'attribute vec4 cladding;varying float skin;\n'+ref.vertexShader.replace(
    'albedo=vec3(1.);','albedo=cladding.rgb;skin=cladding.a*255.;'),
   fragmentShader:'varying float skin;\n'+ref.fragmentShader.replace(
    'vec3 n=normalize(wn);','vec3 n=normalize(wn)*(gl_FrontFacing?1.:-1.);').replace(
    'vec3 c=illuminate(base,wp,n,ambient,vis);',/*glsl*/`
    vec2 run=normalize(vec2(n.z,-n.x)+vec2(.00001));
    float u=dot(wp.xz,run);
    if(skin>.5 && skin<3.5){
     vec2 brick=skin<1.5?vec2(1.19,.414):skin<2.5?vec2(.32,.206):vec2(.484,14.);
     float row=wp.y/brick.y;
     vec2 xy=vec2(u/brick.x+(skin<2.5?.5*floor(row):0.),row);
     vec2 mask=abs(fract(xy+.5)-.5);
     vec2 aa=min(vec2(.32),.5*fwidth(xy));
     vec2 joint=1.-smoothstep(vec2(.022)-aa,vec2(.03)+aa,mask);
     float grain=hash(floor(xy));
     float pixel=length(fwidth(wp));
     float strength=1.-smoothstep(.12,.72,pixel);
     base*=1.+strength*((grain-.5)*(skin<1.5?.09:.18)-.22*max(joint.x,joint.y));
     base*=.962+.071*valueNoise(vec2(u*.44,wp.y*.218));
    }
    if(skin>4.5 && skin<5.5){
     vec2 q=mat2(.9993,-.0366,.0366,.9993)*wp.xz;
     float cell=floor(q.y/3.68);
     float join=1.-smoothstep(.007,.048+fwidth(q.y),abs(fract(q.y/3.68)-.5)*3.68);
     float near=1.-smoothstep(.014,.134,length(fwidth(wp)));
     vec2 st=wp.xz*vec2(71.,47.);
     base*=.89+.076*valueNoise(wp.xz*.924)+.086*valueNoise(wp.xz*.185)+.041*hash(vec2(cell,1.));
     vec2 uv=q*.438;
     vec2 leaf=fract(uv)-vec2(.2+.6*hash(floor(uv)),.2+.6*hash(floor(uv)+1.));
     float grain=1.-smoothstep(.006,.022+length(fwidth(uv)),length(leaf*vec2(.86,1.51)));
     base=mix(base,vec3(.61,.435,.27),grain*(1.-smoothstep(.035,.084,length(fwidth(uv)))));
     base*=1.+near*((valueNoise(st)-.5)*.4-.061*join);
    }
    if(skin>5.5 && skin<6.5){
     vec2 grid=vec2(u/2.27,wp.y/.937);
     grid.x+=floor(grid.y)*.414;
     vec2 m=abs(fract(grid+.5)-.5);
     vec2 r=min(vec2(.26),.5*fwidth(grid));
     vec2 line=1.-smoothstep(.008-r,.012+r,m);
     base*=.977+.054*hash(floor(grid))-.123*max(line.x,line.y);
    }
    vec3 c=illuminate(base,wp,n,ambient,vis);
    if(skin>3.5 && skin<4.5){
     vec3 r=reflect(-eye,n),sky=skyColor(r);
     vec3 view=sky*(.36+.64*smoothstep(.01,.36,r.y));
     if(reflectOn>.5 && probe<.5){
      vec3 loc=wp-probeCenter;
      vec3 dir=normalize(r+loc/max(38.,length(loc)*1.6));
      view=mix(view,textureCube(envTex,dir).rgb,1.-smoothstep(142.,340.,length(loc)));
     }
     float fres=pow(1.-sat(dot(n,eye)),4.);
     c=mix(base*.73,view*vec3(.70,.83,.87),.43+fres*.40);
     c+=vec3(.96,.91,.79)*vis*pow(sat(dot(r,sun)),390.);
    }
    `)
  })
  const mesh=new T.Mesh(geom,surface)
  mesh.name=name+' stone, glass and roofs';mesh.layers.enable(1)
  this.k.group.add(mesh)
 }
}

function hip(a:Skin,s:Site,b:Plan,t:Plan,lo:number,hi:number,col=slate,m=2,closed=true){
 const f=s.face(a.k)
 const at=([u,v]:XZ,y:number)=>f.at(u,y,v)
 b.forEach((p,i)=>{
  const j=(i+1)%b.length
  if(!closed&&j===0)return
  const p0=at(p,lo),p1=at(b[j],lo),p2=at(t[j],hi),p3=at(t[i],hi)
  a.tri(p1,p0,p3,col,m)
  if(t[i][0]!==t[j][0]||t[i][1]!==t[j][1])a.tri(p1,p3,p2,col,m)
 })
}
function point(a:Skin,s:Site,x:number,z:number,w:number,d:number,lo:number,hi:number,metal=false){
 const p=rect(x-w/2,z-d/2,x+w/2,z+d/2)
 hip(a,s,p,Array(4).fill([x,z]),lo,hi,metal?copper:slate,metal?3:2)
 const f=s.face(a.k)
 for(const [u,v] of p)a.k.beam(f.at(u,lo,v),f.at(x,hi,z),.117,metal?0x578b7d:seam,'metal','box')
}
function rooflines(main:Skin,id:number){
 if(id===post){
  point(main,po,3.885,95.2,8.57,8.61,65.1,76)
  hip(main,po,rect(62.31,81.627,72.181,100.047),[[67.082,86.31],[67.082,86.31],[67.082,95.4],[67.082,95.4]],45.28,57.14)
  po.face(main.k).box(67.082,57.162,90.855,.168,.131,9.322,iron,'metal')
  hip(main,po,mansard,[[3.83,67.54],[66.78,67.54],[66.78,81.83],[68.88,84.95],[68.88,95.71],[64.42,95.71],
    [62.71,94.53],[43.26,94.53],[31.37,94.53],[7.75,94.53],[6.1,95.13],[3.83,95.13]],45.32,51.44)
  hip(main,po,[[1.245,2.51],[24.1,0],[38.11,.01],[70.595,.67],[70.6,59.51],[71.34,59.52],
    [71.34,67.54],[54.51,67.54],[54.51,53.14]],
   [[4.64,5.56],[24.1,3.24],[38.11,3.25],[67.27,3.87],[67.28,59],[67.28,59.52],
    [67.28,64.1],[57.65,64.1],[57.65,53.14]],56.14,62.85,slate,2,false)
  hip(main,po,[[17.38,53.14],[17.38,67.54],[0,67.54],[0,58.17],[1.245,58.17],[1.245,2.51]],
    [[14.13,53.14],[14.13,64.1],[4.64,64.1],[4.64,58.17],[4.64,57.51],[4.64,5.56]],56.14,62.85,slate,2,false)
 }else if(id===pier){
  hip(main,pp,[...office.slice(5),...office.slice(0,5)],[...roof.slice(5),...roof.slice(0,5)],113.49,122.28,copper,3,false)
  hip(main,pp,[office[4],shaft[5]],[roof[4],officeRoof[5]],113.49,122.28,copper,3,false)
  hip(main,pp,[shaft[8],office[5]],[officeRoof[8],roof[5]],113.49,122.28,copper,3,false)
  point(main,cap,0,0,15.95,15.95,127.26,146.83,true)
 }else if(id===clark){
  point(main,st,62.92,34.055,8.74,9.75,76.79,80.79,true)
 }
}

export function civic(materials:Finishes,height:HeightField,rows:Block[]){
 const group=new T.Group();group.name='Cadman Plaza and Clark Street'
 const make=(id:number,name:string,s:Site,u:number,v:number,y:number,build:(base:Skin,near:Skin)=>void)=>{
  if(!rows.some(b=>b[0]===id&&b[9]))return
  const main=new Skin(new Kit(materials,height)), near=new Skin(new Kit(materials,height))
  rooflines(main,id);build(main,near)
  for(const a of [main,near]){
   const [x,z]=s.pt(u,v), label=name+(a===main?'':' close')
   a.finish(label)
   const g=a.k.flush(label)
   if(!g.children.length)continue
   const lod=new T.LOD();lod.position.set(x,y,z);lod.name=label+' LOD'
   g.position.copy(lod.position).negate()
   lod.addLevel(g,0);lod.addLevel(new T.Group(),(a===main?(id===post?980:id===memorial?782:1720):(id===post?196:238))*(touch?.72:1),.084)
   group.add(lod)
  }
 }
 make(post,'Duberstein Courthouse and Post Office',po,36,50,43,courthouse)
 make(pier,'One Pierrepont Plaza',pp,32,43,73,pierrepont)
 make(clark,'Clark Street and Henry Street',st,46,33,47,stGeorge)
 make(memorial,'Brooklyn War Memorial',war,15.43,8.31,28,warMemorial)
 return group
}






// Segmental stone trim. The glass, reveal and arch have different depths,
// while the joints in the individual voussoirs disappear at city scale.
function semicircle(a:Skin,f:Front,u:number,h:number,d:number,r:number,c:number,m=0,steps=10){
 const p=(i:number)=>f.at(u+r*Math.cos(i*pi/steps),h+r*Math.sin(i*pi/steps),d)
 const o=f.at(u,h,d)
 for(let i=0;i<steps;i++)a.tri(o,p(i),p(i+1),c,m)
}
function archivolt(a:Skin,f:Front,u:number,h:number,d:number,r:number,w:number,c:number,steps=12,joints=false){
 const p=(i:number,t:number,offset=0)=>f.at(u+t*Math.cos(i*pi/steps),h+t*Math.sin(i*pi/steps),d+offset)
 for(let i=0;i<steps;i++){
  const j=i+(joints?.963:1)
  a.quad(p(i,r),p(i,r+w),p(j,r+w),p(j,r),c)
  if(joints)a.quad(p(j,r),p(j,r+w),p(i+1,r+w),p(i+1,r),shade)
  if(w>.16)a.quad(p(i,r,-.084),p(i,r),p(i+1,r),p(i+1,r,-.084),shade)
 }
}
function aperture(a:Skin,d:Skin,f:Front,u:number,y:number,w:number,h:number,arched=true,
                  lights=3,frame=.25,depth=.08,entry=false){
 const t=d.k.face(f.a,f.b),r=w*.5,sy=y+h-(arched?r:0),top=sy-y
 const c=entry?0x131915:0x304345,blank=0x38362e
 a.panel(f,u,y,depth+.014,w+.13,top,blank)
 a.panel(f,u,y+.094,depth+.043,w-.145,top-.092,c,4)
 if(arched){
  semicircle(a,f,u,sy,depth+.015,r+.062,blank)
  semicircle(a,f,u,sy,depth+.045,r-.074,c,4)
  archivolt(a,f,u,sy,depth+.181,r+.08,frame,pale,12)
  if(frame>.24&&(!touch||entry)){
   archivolt(d,t,u,sy,depth+.21,r+.102,frame-.07,ivory,11,true)
   if(entry)archivolt(d,t,u,sy,depth+.249,r+.09,.064,granite,16)
  }
 }else{
  f.box(u,sy+.125,depth+.111,w+.56,.225,.265,pale)
  d.panel(t,u,sy+.018,depth+.25,w+.18,.052,shade)
 }
 for(const sign of [-1,1]){
  const x=u+sign*(r+.105)
  a.panel(f,x,y,depth+.086,.153,top,shade)
  if(frame>=.205&&(!touch||entry))t.box(x,y+top*.5,depth+.151,.151,top,.246,granite)
  if(arched)t.box(x+sign*frame*.21,sy+.022,depth+.179,frame+.21,.177,.233,ivory)
 }
 if(!entry)f.box(u,y,depth+.13,w+.47,.185,.285,pale)
 for(let j=1;j<lights;j++){
  const x=w*(j/lights-.5)
  const height=top+(arched&&!entry&&lights===3?Math.sqrt(r*r-x*x):0)
  a.panel(f,u+x,y,depth+.091,lights===3?.132:.086,height,iron)
  if(lights===3)t.box(u+x,y+.5*height,depth+.137,.093,height,.126,pale)
 }
 const transom=arched?sy:sy-.8
 a.panel(f,u,transom-.04,depth+.097,w,.111,iron)
 if(entry) {
  const bottom=f.h(u)
  t.box(u,bottom+1.51,depth+.149,Math.min(3.84,w-.16),3.04,.165,0x202221)
  for(const sign of [-1,1]){
   const x=u+sign*.544
   t.box(x,bottom+1.31,depth+.261,1.047,2.61,.116,0x776c5a)
   d.panel(t,x,bottom+.632,depth+.334,.816,1.831,glass,4)
   t.box(x-sign*.365,bottom+1.17,depth+.411,.044,.583,.116,0xa99270,'metal')
  }
 }else if(top>2.07)d.panel(t,u,y+top*.53,depth+.115,w,.083,iron)
}

// Gable face, rake, recessed sides and a small ridge extending into the roof.
function gable(a:Skin,f:Front,x:number,y:number,d:number,w:number,h:number,l:number,col:number,capColor:number){
 const p=f.at(x-w*.5,y,d),q=f.at(x+w*.5,y,d),r=f.at(x,y+h,d)
 const p1=f.at(x-w*.5,y,d-l),q1=f.at(x+w*.5,y,d-l),r1=f.at(x,y+h,d-l)
 a.tri(p,q,r,col,1);a.quad(p,r,r1,p1,capColor);a.quad(r,q,q1,r1,capColor)
 a.tri(p1,r1,q1,granite,1)
 for(const sign of [-1,1])a.k.beam(f.at(x+sign*(w*.52),y-.04,d+.05),f.at(x,y+h+.11,d+.05),.213,col,'matte','box')
}
function dormer(a:Skin,d:Skin,f:Front,x:number,y:number,double=false){
 const w=double?3.53:2.04
 f.box(x,y+1.41,-1.365,w,2.94,2.68,granite)
 gable(a,f,x,y+2.8,.043,w+.16,1.53,3.54,ivory,slate)
 for(const q of double?[-.754,.754]:[0]){
  const r=double?.565:.619
  a.panel(f,x+q,y+.092,.052,2*r,1.74,iron)
  semicircle(a,f,x+q,y+1.832,.054,r,iron,0,7)
  a.panel(f,x+q,y+.19,.082,2*r-.178,1.08,0x415054,4)
  a.panel(f,x+q,y+1.38,.081,2*r-.178,.44,0x435355,4)
  archivolt(d,f,x+q,y+1.832,.139,r,.167,pale,8)
 }
 f.box(x,y+.051,.082,w+.19,.193,.312,pale)
}
function courses(f:Front,high:boolean,near:Front){
 for(const y of high?[25.1,31.37,37.32,44.78,50.19,55.84]:[25.1,31.37,37.32,44.78]){
  const cornice=y===44.78||y===55.84
  f.trim(y,.138,cornice?.421:.249,cornice?.682:.487,pale)
  f.trim(y+.35,.12,.143,.561,ivory)
  near.trim(y-.198,.162,.074,.446,shade)
  if((cornice||y===31.37)&&(!touch||y===31.37)){
   const n=Math.floor(f.l/.768)
   for(let j=0;j<n;j++)near.box(f.l*(j+.5)/n,y-.33,.249,.286,.296,.273,granite)
  }
 }
}
function postalBays(a:Skin,d:Skin,f:Front,n:number,high=false,entries:number[]=[],dormers=true){
 const t=d.k.face(f.a,f.b), pitch=f.l/n
 a.panel(f,f.l*.5,17.54,.064,f.l+.039,high?38.61:27.86,pale,1)
 a.panel(f,f.l*.5,17.39,.081,f.l+.037,8.19,granite,1)
 courses(f,high,t)
 for(let i=0;i<n;i++){
  const x=(i+.5)*pitch,entry=entries.includes(i)
  const h=entry?f.h(x)-.064:25.91
  aperture(a,d,f,x,h,entry?Math.min(4.42,pitch*.798):Math.min(2.92,pitch*.586),30.44-h,true,2,.533,.105,entry)
  const w=Math.min(2.78,pitch*.56)
  aperture(a,d,f,x,32.61,w,3.621,false,3,.273,.096)
  aperture(a,d,f,x,38.61,w,4.69,true,3,.364,.096)
  if(high){
   aperture(a,d,f,x,45.79,w-.09,3.34,false,2,.18,.096)
   aperture(a,d,f,x,50.96,w-.09,3.83,true,2,.217,.096)
  }
  if(!entry&&f.h(x)<22.98){
   const h=Math.min(1.708,24.6-f.h(x)-.367)
   const w=Math.min(2.63,pitch*.52)
   a.panel(f,x,24.51-h,.137,w,h,0x343735)
   t.box(x,24.59,.177,w+.263,.171,.307,pale)
   for(let j=0;j<5;j++)d.panel(t,x+w*(j-2)/5,24.51-h,.18,.089,h,0x555752)
   d.panel(t,x,24.51-h*.5,.183,w,.091,iron)
  }
  if(dormers)dormer(a,d,f,x,high?56.19:45.38,!high&&i===Math.floor(n/2))
 }
}
function courthouse(a:Skin,d:Skin){
 const f=po.face(a.k)
 // Four-storey original on Johnson Street and the seven-storey extension north to Tillary.
 postalBays(a,d,po.face(a.k,7.75,98.49,24.92,98.49),3)
 postalBays(a,d,po.face(a.k,43.26,97.98,62.71,97.98),4)
 postalBays(a,d,po.face(a.k,62.71,99.66,71.83,99.67),2,false,[],false)
 postalBays(a,d,po.face(a.k,0,67.54,0,91.32),4,false,[0,1,2])
 postalBays(a,d,po.face(a.k,0,58.17,0,67.54),2,true)
 postalBays(a,d,po.face(a.k,1.24,2.51,1.245,58.17),10,true,[7])
 postalBays(a,d,po.face(a.k,71.83,99.67,71.83,81.83),3,false,[],false)
 postalBays(a,d,po.face(a.k,70.22,81.83,70.22,67.54),3)
 postalBays(a,d,po.face(a.k,71.34,67.54,71.34,59.52),1,true,[0])
 postalBays(a,d,po.face(a.k,70.6,59.51,70.595,.67),11,true,[1])
 postalBays(a,d,po.face(a.k,70.595,.67,38.11,.01),6,true)
 postalBays(a,d,po.face(a.k,38.11,.01,24.1,0),3,true,[0,1,2])
 postalBays(a,d,po.face(a.k,24.1,0,1.24,2.51),4,true)
 // Upper returns of the taller wing are visible from the glass roof.
 for(const [x,z,u,v,n] of [[0,67.54,17.38,67.54,3],[54.51,67.54,71.34,67.54,3],
   [17.38,53.14,29.27,53.14,2],[42.69,53.14,54.51,53.14,2]]){
  const t=po.face(a.k,x,z,u,v),middle=v<60
  a.panel(t,t.l*.5,45.35,.057,t.l,middle?15.754:10.797,pale,1)
  for(let i=0;i<n;i++){
   const x=(i+.5)*t.l/n
   for(const h of middle?[46,51,56]:[51.83])aperture(a,d,t,x,h,2.52,3.12,false,2,.142,.096)
   if(!middle)dormer(a,d,t,x,56.19)
  }
  t.trim(middle?60.98:56.048,.159,.281,.446,granite)
 }
 // Skylight above the original courtrooms, then the taller glazed addition.
 const lower=rect(17.9,71.41,54.46,83.73),ridge=rect(21.96,74.62,50.41,76.79)
 hip(a,po,lower,ridge,51.46,53.57,0x5b8483,4)
 f.box(36.18,53.53,75.705,28.53,.093,2.19,0x739593,'glass')
 for(let i=0;i<=17;i++){
  const crest=21.96+i*28.45/17,edge=17.9+i*36.56/17
  for(const [x,z] of [[74.62,71.41],[76.79,83.73]]){
   a.k.beam(f.at(crest,53.6,x),f.at(edge,51.49,z),.125,ivory,'metal','box')
  }
  f.box(crest,53.61,75.71,.126,.125,2.19,pale,'metal')
 }
 for(const [x0,z0,x1,z1] of [[29.27,53.14,29.27,18.6],[29.27,18.6,42.69,18.6],[42.69,18.6,42.69,53.14]]){
  const p=po.face(a.k,x0,z0,x1,z1)
  a.panel(p,p.l*.5,45.4,.057,p.l,15.57,0x4e7773,4)
  for(let i=0;i<p.l;i+=1.91)p.box(i,53.15,.121,.107,15.611,.118,pale,'metal')
  for(let i=0;i<=4;i++)p.trim(45.43+i*3.879,.117,.157,.101,0x858c82)
 }
 postalGate(a,d)
 bellTower(a,d)
}



function bellTower(a:Skin,d:Skin){
 const base=po.face(a.k)
 for(const [i,f] of po.faces(a.k,turret).entries()){
  const t=d.k.face(f.a,f.b),x=f.l*.5
  if(i>1)postalBays(a,d,f,1,false,[],false)
  a.panel(f,x,45.33,.069,f.l+.095,19.94,pale,1)
  f.trim(45.34,.164,.287,.533,ivory)
  f.trim(50.49,.129,.187,.48,granite)
  f.trim(55.41,.116,.39,.421,granite)
  for(const q of [-1,1]){
   aperture(a,d,f,x+q*.96,46.32,1.39,5.81,true,1,.245,.096)
   t.tube(x+q*1.86,46.29,.26,.253,4.107,ivory,'matte','rod')
  }
  archivolt(a,f,x,50.01,.17,2.22,.366,pale)
  const r=1.88
  a.panel(f,x,55.79,.099,2*r,3.14,0x101517)
  semicircle(a,f,x,58.93,.099,r,0x101517)
  archivolt(a,f,x,58.93,.291,r,.38,shade,14)
  archivolt(a,f,x,58.93,.433,r+.37,.376,ivory,14)
  archivolt(d,t,x,58.93,.485,r+.65,.21,pale,19,true)
  for(const q of [-1,1])for(let j=0;j<3;j++){
   const offset=x+q*(r+.182+.279*j)
   f.box(offset,57.364,.273,.271,3.122,.513,j===1?pale:granite)
   t.box(offset,58.815,.411,.337,.361,.382,ivory)
  }
  // Semicircular projecting stone balcony, recessed arch above.
  for(const [y,w,h,col] of [[54.71,2.01,.249,shade],[54.96,2.68,.23,granite],[55.17,3.29,.231,ivory],
                            [55.39,3.77,.262,granite],[55.63,4.08,.244,pale],[55.84,3.84,1.08,granite],[56.85,4.11,.205,ivory]]){
   f.tube(x,y,-.783,w,h,col)
  }
  for(let j=-5;j<=5;j++){
   const b=j*.201
   t.tube(x+1.9*Math.sin(b),55.92,1.9*Math.cos(b)-.783,.103,.949,ivory,'matte','rod')
  }
  f.trim(62.19,.136,.244,.533,granite);f.trim(64.33,.27,.457,.808,pale)
  f.trim(64.84,.28,.256,.941,ivory);f.trim(65.1,.24,.219,.914,shade)
  for(let j=0;j<8;j++){
   const x=(j+.5)*f.l/8
   a.panel(f,x,62.53,.096,.595,.89,0x68655e)
   semicircle(a,f,x,63.42,.096,.298,0x68655e,0,5)
   t.box(x+.391,63.22,.198,.199,1.609,.277,granite)
  }
  dormer(a,d,f,x,65.03)
 }
 base.tube(3.885,75.71,95.2,.214,2.1,iron,'metal','rod')
 for(const [y,diam] of [[76.11,.649],[76.75,.45],[77.55,.309]]){
  a.k.put('ball',...base.at(3.885,y,95.2),diam,diam,diam,iron,'metal')
 }
}
function postalGate(a:Skin,d:Skin){
 const f=po.face(a.k,0,98.49), t=po.face(d.k,0,98.49),x=35.16
 a.panel(f,x,18,.075,8.91,27.39,pale,1)
 a.panel(f,26,18,-1.602,2.2,27.39,granite,1)
 f.box(x,31.5,.178,8.14,.424,.52,granite)
 f.box(x,44.73,.139,8.76,.46,.667,ivory)
 aperture(a,d,f,x,22.31,5.68,7.87,true,2,1.02,.115,true)
 for(const q of [-1,1]){
  t.tube(x+q*2.79,22.41,.415,.443,4.807,granite)
  t.tube(x+q*2.79,26.89,.415,.71,.418,pale)
 }
 for(let i=-1;i<=1;i++){
  aperture(a,d,f,x+i*1.61,32.44,1.374,5.08,true,1,.17,.104)
  for(const j of [32.39,34.64,36.25]){
   t.box(x+i*1.61,j,.228,1.384,.1,.123,pale)
  }
 }
 semicircle(a,f,x,37.38,.123,2.488,glass,4)
 archivolt(a,f,x,37.38,.215,2.488,.54,granite,16)
 archivolt(d,t,x,37.38,.285,2.74,.289,ivory,24,true)
 for(const q of [-1,1])f.box(x+.812*q,38.57,.217,.208,2.362,.283,pale)
 gable(a,f,x,46.75,.154,8.99,4.758,4.78,pale,slate)
 f.box(x,45.874,-1.636,8.764,1.86,3.528,pale)
 for(let i=-1;i<=1;i++)a.panel(f,x+i*1.712,45.241,.154,1.217,1.268,glass,4)
 for(const q of [-1,1])aperture(a,d,f,x+q*.87,47.11,1.19,2.05,true,1,.178,.192)
 f.box(x,46.79,.211,8.942,.211,.49,ivory)
 for(const [u,v] of [[29.22,.145],[41.14,.27]]){
  for(const [y,r,h,c] of [
    [19.9,2.264,8.411,granite],[28.25,2.289,.299,pale],[28.53,2.251,.422,granite],
    [28.93,2.329,.355,ivory],[29.26,2.472,.318,granite],[29.55,2.579,.484,pale],
    [30,2.64,.211,ivory],[30.2,2.489,.844,granite],[31,2.62,.323,ivory],
    [31.31,2.323,5.868,pale],[37.16,2.496,.388,ivory],[37.51,2.39,.283,granite],
    [37.77,2.26,4.84,pale],[42.56,2.242,.398,granite],[42.93,2.351,.298,ivory],
    [43.21,2.395,.418,granite],[43.61,2.294,.937,pale],[44.54,2.454,.373,ivory],
    [44.91,2.264,2.637,pale],[47.52,2.472,.274,granite],[47.79,2.362,.269,ivory]
  ])f.tube(u,y,v,2*r,h,c)
  f.tube(u,48.04,v,4.88,5.782,slate,'matte','cone')
  f.tube(u,53.8,v,.113,1.212,iron,'metal','rod')
  for(let i=-1;i<=1;i++){
   const b=1.164*i,c=Math.cos(b),s=Math.sin(b)
   const p=(x:number,r:number)=>f.xz(u+s*r+x*c,v+c*r-x*s)
   const g=a.k.face(p(-1,2.308),p(1,2.308))
   aperture(a,d,g,1,32.68,.87,3.73,false,1,.188,.042)
   const slit=a.k.face(p(-1,2.251),p(1,2.251))
   a.panel(slit,1,39.04,.062,.421,2.161,iron)
   const o=a.k.face(p(-1,2.255),p(1,2.255))
   a.panel(o,1,45.86,.053,.598,1.25,iron)
   semicircle(a,o,1,47.11,.053,.299,iron,0,6)
  }
  for(let i=-6;i<=6;i++){
   const theta=i*.229
   t.tube(u+2.391*Math.sin(theta),43.811,v+2.391*Math.cos(theta),.207,.58,ivory,'matte','rod')
  }
 }
}

// Original low-relief studies for the memorial. Folded garments are lofted
// between successively offset sections. The two figures have distinct poses.
function relief(a:Skin,d:Skin,f:Front,x:number,mother:boolean){
 const hue=0xc7bdac,light=0xd4caba,shadow=0xa39a8a,k=a.k
 const pose=(u:number,y:number,z:number):V=>f.at(x+u,25.481+y,z)
 const piece=(u:number,y:number,z:number,w:number,h:number,l:number,c=hue)=>
  k.put('ball',...pose(u,y,z),w,h,l,c,'matte',f.yaw)
 const limb=(p:V,q:V,w:number,c=hue)=>k.beam(pose(...p),pose(...q),w,c,'matte','rod')
 const robe=(sections:number[][],colour:number,n:number)=>{
  const row=([u,y,z,w,t,groove]:number[],i:number)=>{
   const angle=i*pi*2/n
   const wave=groove*(.61*Math.cos(angle*7+y*.39)+.34*Math.cos(angle*11-y*.29))
   return pose(u+(w+wave)*Math.sin(angle),y,z+(t+wave)*Math.cos(angle))
  }
  for(let i=1;i<sections.length;i++)for(let j=0;j<n;j++){
   const p=sections[i-1],q=sections[i]
   a.quad(row(p,j),row(p,j+1),row(q,j+1),row(q,j),colour)
  }
 }
 const shift=mother?-.234:.115
 robe([[0,.061,.547,1.062,.751,.209],[.047,.284,.578,1.019,.708,.216],
  [.12,1.88,.554,.87,.632,.157],[.108,3.98,.616,.72,.502,.128],[0,4.92,.604,.744,.532,.098],
  [shift*.6,5.77,.62,.998,.574,.089],[shift*.7,6.08,.547,.891,.516,.065],[shift,6.26,.547,.461,.392,.043],
  [shift,6.38,.507,.274,.285,.009]],hue,32)
 for(const q of [-1,1])piece(q*.518,.148,1.04,.643,.283,.648)
 piece(shift,6.312,.653,.614,.763,.589,shadow)
 piece(shift,6.817,.727,.816,1.093,.836)
 piece(shift,7.125,.646,.916,.702,.896,shadow)
 piece(shift,7.037,.934,.817,.213,.298,hue)
 for(const q of [-1,1])piece(shift+q*.158,6.872,1.088,.185,.063,.051,shade)
 piece(shift+.018,6.661,1.025,.44,.413,.154)
 piece(shift-.037,6.784,1.119,.113,.235,.148)
 piece(shift,6.517,1.011,.326,.211,.171)
 if(mother){
  limb([-1,5.712,.651],[-.93,4.91,1.073],.48)
  limb([-.93,4.91,1.073],[.293,5.049,1.147],.391,light)
  piece(.37,5.017,1.129,.437,.29,.31,light)
  limb([.621,5.79,.498],[1.133,4.362,.536],.524,hue)
  limb([1.133,4.362,.536],[.944,3.638,1.093],.441)
  // Smaller child to the outside of the eastern figure.
  piece(1.039,3.89,1.018,.639,.72,.65)
  piece(1.073,4.091,.989,.611,.473,.659,shadow)
  robe([[.953,2.24,.866,.416,.35,.064],[1.036,3.42,.856,.381,.379,.051],
   [1.053,3.611,.891,.206,.289,.026]],light,14)
  limb([.731,3.215,1.052],[.22,3.74,1.218],.213)
  limb([1.299,3.251,.987],[1.453,2.733,1.118],.198)
  for(const q of [-1,1])limb([.986+q*.182,2.371,.862],[1.183+q*.22,1.662,.91],.265)
 }else{
  for(const q of [-1,1]){
   limb([q*.911,5.84,.663],[q*.985,5.132,1.125],.552)
   limb([q*.985,5.132,1.125],[q*.078,4.917+q*.131,1.436],.424,light)
   piece(q*.114,4.951+q*.13,1.418,.471,.373,.373)
  }
  limb([-.973,5.632,.621],[-1.14,4.81,.553],.536)
  robe([[-.962,.273,.272,.511,.437,.108],[-.861,2.9,.341,.441,.476,.118],
   [-.794,5.22,.278,.416,.49,.11],[-.627,5.887,.412,.389,.474,.096]],granite,16)
 }
 for(let i=-2;i<=2;i++){
  const dx=i*.291
  d.k.beam(pose(dx+.053,3.9,1.068),pose(dx*1.391,.433,1.187),.086,light,'matte','rod')
 }
}

function warMemorial(a:Skin,d:Skin){
 const outline=rect(0,0,30.884,16.627)
 const [rear,east,front,west]=war.faces(a.k,outline)
 for(const f of [front,west,east,rear]){
  a.panel(f,f.l*.5,21.9,.074,f.l+.089,12.517,0xc2bcaf,6)
  a.panel(f,f.l*.5,21.85,.095,f.l+.129,3.605,0xa09c94,6)
  f.trim(25.421,.097,.094,.237,granite)
  f.trim(34.185,.023,.443,.258,granite)
  f.trim(34.445,.021,.102,.321,pale)
 }
 const n=war.face(d.k,0,16.627,30.884,16.627)
 for(const x of [2.034,28.819]){
  front.box(x,24.744,.649,3.17,1.45,1.729,0xada79d)
  front.box(x,25.399,.627,3.26,.146,1.807,granite)
  relief(a,d,front,x,x>15)
 }
 // A short excerpt from the memorial, reflowed to keep it readable.
 const tile=document.createElement('canvas')
 tile.width=2048;tile.height=724
 const ctx=tile.getContext('2d')!
 const lines=['THIS MEMORIAL IS DEDICATED','TO THE HEROIC MEN AND WOMEN','OF THE BOROUGH OF BROOKLYN',
  'WHO FOUGHT FOR LIBERTY','IN THE SECOND WORLD WAR','1941–1945']
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='56px Georgia';ctx.letterSpacing='8px'
 lines.forEach((line,i)=>{
  ctx.fillStyle='#e8e3d3';ctx.fillText(line,1024,72+i*117)
  ctx.fillStyle='#615b51';ctx.fillText(line,1024,69+i*117)
 })
 const decal=new T.CanvasTexture(tile);decal.anisotropy=4
 const engraving=new T.Mesh(new T.PlaneGeometry(16.62,5.88),new T.MeshBasicMaterial({
  map:decal,transparent:true,opacity:.694,depthWrite:false,toneMapped:false
 }))
 engraving.position.set(...n.at(15.442,29.179,.119));engraving.rotation.y=n.yaw
 engraving.name='War Memorial dedication excerpt';d.k.group.add(engraving)
 // South planting strip and hedge pockets agree with the orthophoto.
 for(let row=0;row<5;row++){
  const x=3.35+row*6.08
  n.box(x,n.h(x,2.48),2.48,5.376,.225,2.572,0x675542)
  for(let j=0;j<16;j++){
   const u=x+(j%8-3.5)*.634,v=2.997-.836*(j>>3)
   const h=.719+.213*Math.sin(17.45*j+row*1.17)
   d.k.put('hedge',...n.at(u,n.h(u,v)+h*.49,v),1.263,h,1.13,
    [0x586032,0x655a38,0x605430,0x455032][(row+j)%4],'foliage',j*3.14)
   for(let i=0;i<(touch?2:4);i++){
    const t=j*1.936+i*1.571,p=u+.332*Math.cos(t),q=v+.288*Math.sin(t)
    const top=n.h(p,q)+h*(.835+.205*Math.cos(t))
    d.k.put('hedge',...n.at(p,top,q),.635,h*.693,.585,i===1?0x4d5737:0x67643c,'foliage',t)
   }
  }
 }
 // Side entrance panels and recessed access at the rear. Retain the two
 // real approaches. Their accessibility grade comes from the existing DEM.
 for(const f of [east,west,rear]){
  const x=f.l*.5,y=f.h(x),w=f===rear?5.283:3.838,h=f===rear?4.92:6.647
  f.box(x,y+h*.5,.155,w+.819,h+.364,.272,0xada799)
  f.box(x,y+h*.5,.303,w+.285,h+.135,.13,shade)
  f.box(x,y+h*.5,.355,w,h,.104,0x59645b,'metal')
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   const u=x+(j-1.5)*w*.25,v=y+(.5+i)*h*.2
   f.box(u,v,.423,w*.25-.093,h*.2-.108,.095,0x838c80,'metal')
   f.box(u,v,.478,w*.25-.294,h*.2-.295,.062,0x71796e,'metal')
  }
  for(const q of [-1,1])f.box(x+q*.161,y+1.16,.587,.043,.342,.136,iron,'metal')
 }
 const top=war.face(a.k)
 for(const x of [1.4,15.42,29.13]){
  top.tube(x,34.36,8.2,.592,.463,0x7b7d78,'metal','rod')
  top.tube(x,34.82,8.2,.887,.151,pale,'metal','rod')
 }
 parkGround(a,d)
}


function parkGround(a:Skin,d:Skin){
 const height=a.k.terrain
 const level=(x:number,z:number)=>{
  const x0=Math.floor(x/2)*2,z0=Math.floor(z/2)*2
  const u=(x-x0)*.5,v=(z-z0)*.5
  return u+v<=1?height.at(x0,z0)*(1-u-v)+height.at(x0+2,z0)*u+height.at(x0,z0+2)*v:
   height.at(x0+2,z0+2)*(u+v-1)+height.at(x0+2,z0)*(1-v)+height.at(x0,z0+2)*(1-u)
 }
 const [coords,faces]=park.turf,vertices:V[]=[]
 for(let i=0;i<coords.length;i+=2){
  const x=coords[i]*.01,z=coords[i+1]*.01
  vertices.push([x,level(x,z)+.032,z])
 }
 for(let i=0;i<faces.length;i+=3)a.tri(vertices[faces[i]],vertices[faces[i+1]],vertices[faces[i+2]],0x485f3f,5)
 // Narrow flush concrete curb. Follow the same diagonal as the ground so
 // the line remains attached when the underlying walk bends or changes slope.
 for(let i=1;i<park.edge.length;i++){
  const [x,z]=park.edge[i-1],[u,v]=park.edge[i],count=Math.ceil(Math.hypot(u-x,v-z)/1.72)
  const f=d.k.face([x,z],[u,v])
  for(let j=0;j<count;j++){
   const t=(j+.5)/count
   f.box(f.l*t,level(x+(u-x)*t,z+(v-z)*t)+.002,-.085,f.l/count-.016,.136,.235,0xbdb7aa)
  }
 }
 // Four curved granite treads near the grade change. Interpolate between
 // the measured 2 m terrain stations. No walk collider is added at the nosings.
 const step=(u:number,j:number,top:number):V=>{
  const x=-645.57+u,z=-797.632-u*u*.00691+u*.0334+j*.495
  const y=level(x,z-j*.495)+.144-top*.086
  return [x,Math.max(y,level(x,z)+.024),z]
 }
 for(let i=-17;i<17;i++)for(let j=0;j<4;j++){
  const p=step(i,j+1,j),q=step(i+1,j+1,j)
  a.quad(step(i,j,j),p,q,step(i+1,j,j),j%2?pale:0xc5bfb2)
  a.quad(p,[p[0],p[1]-.207,p[2]],[q[0],q[1]-.207,q[2]],q,0x817d73)
 }
 for(const [x,z] of [[-665.61,-800.016],[-625.47,-798.773]]){
  const y=level(x,z)
  a.k.pole(x,y-.337,z,4.83,.413,granite,'matte','tube')
  a.k.pole(x,y+.071,z,4.912,.146,pale,'matte','tube')
  a.k.pole(x,y+.217,z,4.483,.036,0x54463b,'matte','tube')
  a.k.pole(x,y+.218,z,.873,.264,iron,'metal','rod')
  a.k.pole(x,y+.469,z,.455,1.28,iron,'metal','rod')
  a.k.pole(x,y+1.72,z,.196,13.837,0x969c9b,'metal','rod')
  a.k.put('ball',x,y+15.612,z,.32,.32,.32,0x997e3b,'metal')
 }
 for(const [x,z,u,v] of park.seats){
  const f=d.k.face([x,z],[x+u,z+v]),y=f.h(0)
  for(let i=0;i<5;i++)f.box(0,y+.441,.244-i*.093,2.27,.056,.082,i%2?0x51402e:0x66523e)
  for(let i=0;i<4;i++)f.box(0,y+.548+i*.104,-.198-i*.028,2.27,.094,.051,i%2?0x614c36:0x564230)
  for(const u of [-.879,.879]){
   f.box(u,y+.39,.027,.063,.066,.516,iron,'metal')
   f.box(u,y+.641,.034,.056,.052,.504,iron,'metal')
   const brace=(a:number,h:number,b:number,t:number)=>
    d.k.beam(f.at(u,y+h,a),f.at(u,y+t,b),.057,iron,'metal','box')
   brace(-.155,-.108,-.319,.913);brace(.125,-.111,.213,.657)
  }
 }
 for(const [x,z] of park.lamps){
  const h=height.at(x,z)
  for(const [y,w,l] of [[-.12,.436,.284],[.152,.287,.821],[.931,.325,.134],
   [1.035,.145,2.812],[3.836,.244,.136],[3.951,.447,.113],[4.609,.489,.102],[4.689,.138,.183]]){
   d.k.pole(x,h+y,z,w,l,0x2c302e,'metal','rod')
  }
  d.k.palette.lanterns.push([x,z])
  d.k.pole(x,h+4.053,z,.417,.575,0xdddbc5,'dusk','rod')
  for(const q of [-1,1])d.k.pole(x+q*.202,h+4.049,z,.039,.593,iron,'metal','rod')
 }
}

function pediment(a:Skin,d:Skin,f:Front,y:number,w:number,h:number){
 const t=d.k.face(f.a,f.b),x=f.l*.5,W=w*.5,top=h*.816
 const color=0xc3b9a8
 const q=[[x-W,y-.34],[x+W,y-.34],[x+W,y+h*.18],[x+W*.83,y+h*.18],
  [x+W*.304,y+top],[x+W*.304,y+h],[x-W*.304,y+h],[x-W*.304,y+top],
  [x-W*.83,y+h*.18],[x-W,y+h*.18]] as Plan
 const pt=(i:number,d:number)=>f.at(q[i][0],q[i][1],d)
 const faces=T.ShapeUtils.triangulateShape(q.map(v=>new T.Vector2(...v)),[])
 for(const [i,j,k] of faces){
  a.tri(pt(i,.19),pt(j,.19),pt(k,.19),color,6)
  a.tri(pt(i,-1.019),pt(k,-1.019),pt(j,-1.019),shade,6)
 }
 for(let i=1;i<q.length;i++){
  const j=(i+1)%q.length
  a.quad(pt(i,.19),pt(i,-1.019),pt(j,-1.019),pt(j,.19),granite)
  a.k.beam(pt(i,.22),pt(j,.22),.229,pale,'matte','box')
 }
 // Circular copper vent with stone recess and horizontal slats.
 const center=y+.425*h,r=h*.179
 const circle=(s:number,t:number,depth:number)=>f.at(x+s*Math.cos(t),center+s*Math.sin(t),depth)
 for(let j=0;j<22;j++){
  const from=j*pi*2/22,to=(j+1)*pi*2/22
  a.tri(f.at(x,center,.25),circle(r,from,.25),circle(r,to,.25),brown)
  a.quad(circle(r,from,.26),circle(r+.157,from,.26),circle(r+.157,to,.26),circle(r,to,.26),shade)
 }
 for(let j=-5;j<=5;j++){
  const dy=j*r*.166
  t.box(x,center+dy,.328,2*Math.sqrt(r*r-dy*dy),.068,.079,0x9a7561,'metal')
 }
 f.box(x,y+h+.083,.051,w*.338,.274,1.831,granite)
}

function pierrepont(a:Skin,d:Skin){
 const m=pp.face(a.k),p=cap.face(a.k)
 for(const [i,f] of pp.faces(a.k,shaft).entries()){
  const t=d.k.face(f.a,f.b)
  for(const y of [54.25,77.96,82.17,108.79,113.59]){
   f.trim(y,.066,.243,.308,y===54.25?brown:granite)
   t.trim(y+.218,.11,.083,.262,pale)
  }
  if(f.l>12){
   for(const sign of [-1,1]){
    const x=f.l*.5+sign*(f.l*.5-.121)
    f.box(x,95.48,.05,.228,26.49,.214,0x775446)
    f.box(x,66.14,.05,.228,23.66,.214,0x775446)
   }
  }
  // Center the stone frontispiece on the major roof bays. The northeast
  // spire covers the middle of the oblique plaza elevation.
  if([1,10,13,18].includes(i))pediment(a,d,f,113.52,Math.min(21.97,f.l*.798),9.051)
 }
 for(const f of pp.faces(a.k,skirt)){
  f.trim(54.26,.06,.259,.407,granite)
  f.trim(32.14,.051,.181,.32,brown)
  f.trim(53.83,.069,.152,.279,pale)
 }
 for(const f of cap.faces(a.k,rect(-7.65,-7.65,7.65,7.65))){
  f.trim(127.276,.113,.255,.418,granite)
  f.trim(126.927,.081,.159,.36,pale)
  f.trim(122.472,.061,.194,.247,shade)
  pediment(a,d,f,127.19,13.271,6.263)
 }
 p.tube(0,146.06,0,.398,1.032,0xc4a55b,'metal','cone')
 // Penthouse and grouped coolers sit inside the angled roof screen.
 m.box(46.108,124.125,44.68,10.206,3.743,10.284,0x777471)
 for(const f of pp.faces(a.k,rect(41.005,39.538,51.211,49.822))){
  const t=d.k.face(f.a,f.b)
  f.trim(125.944,.073,.256,.313,0xb2b1a8)
  a.panel(f,f.l*.5,122.798,.059,f.l-.849,2.759,0x515456)
  for(let i=0;i<11;i++)t.trim(122.835+i*.268,.096,.063,.122,0x999d98)
 }
 for(const [x,z] of [[16,52.4],[22,52.4],[28,52.4],[34,52.4],[22.24,28],[28.24,28],[34.24,28]]){
  m.box(x,123.563,z,5.36,2.61,4.572,0x929089)
  for(const q of [-1,1]){
   m.tube(x+q*1.219,124.82,z,2.302,.25,pale,'matte','rod')
   m.tube(x+q*1.219,125.06,z,1.889,.13,0x464643,'matte','rod')
  }
 }
 const facade=pp.face(d.k,76.59,43.09,47.18,0)
 facade.trim(31.956,.107,.373,.486,0x93776a)
 const count=13
 for(let i=0;i<count;i++){
  const u=(i+.5)*facade.l/count
  const y=facade.h(u)
  facade.box(u,(32+y)*.5,.16,.377,32-y+.15,.371,0x907566)
  facade.box(u,y+.342,.194,.453,.876,.423,0x777471)
 }
}

function stGeorge(a:Skin,d:Skin){
 const south=st.face(a.k,13.84,61.77,70.51,61.74),east=st.face(a.k,70.51,61.74,70.47,0)
 for(const f of st.faces(a.k,wing)){
  const t=d.k.face(f.a,f.b)
  f.trim(63.81,.251,.41,.801,granite)
  f.trim(64.19,.267,.191,.932,ivory)
  f.trim(60.77,.154,.292,.508,pale)
  f.trim(36.32,.108,.317,.493,granite)
  const count=Math.round(f.l/.706)
  for(let i=0;i<count;i++)t.box(f.l*(i+.5)/count,63.47,.285,.289,.326,.273,granite)
  for(const q of [-1,1]){
   const u=f.l*.5+q*(f.l*.5-.207)
   t.box(u,48.612,.073,.354,24.063,.264,0xc8c1b0)
  }
 }
 for(const f of st.faces(a.k,rect(58.91,29.52,66.93,38.59))){
  f.trim(76.81,.146,.289,.518,0x4b7064)
  f.trim(76.47,.148,.174,.471,granite)
  f.trim(73.03,.105,.324,.403,granite)
  for(const q of [-1,1])f.box(f.l*.5+q*(f.l*.5-.183),70.519,.075,.328,11.921,.244,granite)
 }
 for(const f of [east,south]){
  const t=d.k.face(f.a,f.b)
  f.trim(29.46,.171,.266,.484,pale)
  f.trim(29.815,.141,.198,.534,granite)
  const access=f===south?46.368-13.84:61.74-44.512
  const width=f===south?5.57:6.41,threshold=f.h(access)
  for(const [start,end] of [[.02,access-width*.5-.17],[access+width*.5+.17,f.l-.01]]){
   const count=Math.round((end-start)/5.883),span=(end-start)/count
   for(let i=0;i<count;i++){
    const u=start+span*(i+.5),h=t.h(u)
    const fascia=[0x443432,0x343a38,0x524036,0x313835,0x433e37][i%5]
    t.box(u,28.716,.134,span-.084,.899,.313,fascia)
    t.box(u,28.223,.257,span-.114,.083,.482,0x9f9784,'metal')
    t.box(u,(h+29.21)*.5,.108,.229,29.38-h,.26,0x595953)
    t.box(u-span*.5,(h+29.3)*.5,.157,.352,29.49-h,.361,0x9e988e)
    t.box(u-span*.25,h+.253,.121,span*.447,.736,.26,0x535450)
    t.box(u+.763,h+2.764,.197,1.356,.125,.146,iron)
    t.box(u+1.36,h+1.38,.151,.114,2.79,.131,iron)
   }
  }
  // MTA station 334 has two street easements, rather than outdoor staircases.
  // The Henry marquee collapsed in August 2025. Neither canopy is assumed.
  f.box(access,(threshold+29.414)*.5,.095,width,29.527-threshold,.181,0x343632)
  a.panel(f,access,threshold+.056,.224,width-.664,3.909,glass,4)
  for(const q of [-1,1]){
   t.box(access+q*(width*.5-.122),(29.42+threshold)*.5,.207,.338,29.56-threshold,.404,0x918b7e)
   t.box(access+q*1.492,threshold+1.64,.268,.117,3.4,.16,iron)
   t.box(access+q*.854,threshold+1.402,.298,1.543,2.769,.157,0x54564e)
   d.panel(t,access+q*.854,threshold+.628,.39,1.305,2.018,0x203030,4)
   t.box(access+q*.243,threshold+1.244,.437,.041,.618,.086,0x96958a,'metal')
  }
  t.box(access,threshold+3.219,.252,width-.423,.714,.293,0x1a1b1b)
  d.k.text(t,access,threshold+3.24,.416,3.692,.42,'Clark St    2   3','#eeeae1',null,'600 113px Arial')
 }
}
