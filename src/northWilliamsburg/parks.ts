import * as T from 'three'
import survey from '../../data/northWilliamsburg.json'
import {type Front,Kit,random} from '../kit'
import {common} from '../light'
import {type Scene,type Add,rect,batch,frame,sides,cream,volume} from './layout'

// Reuse the near ground grid, including the same diagonal in every cell.
// Local coordinates drive antialiased markings, even on a compound slope.
function surface(k:Kit){
 const pos:number[]=[],uv:number[]=[],size:number[]=[],index:number[]=[]
 function patch(f:Front,l:number,w:number,kind:number){
  const r=rect(f,0,0,l*2,w*2),xs=r.filter((_,i)=>!(i%2)),zs=r.filter((_,i)=>i%2)
  const x0=Math.floor(Math.min(...xs)/2)*2,z0=Math.floor(Math.min(...zs)/2)*2
  const nx=Math.ceil((Math.max(...xs)-x0)/2),nz=Math.ceil((Math.max(...zs)-z0)/2)
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const x=x0+2*i,z=z0+2*j,a=x-f.a[0],b=z-f.a[1],n=pos.length/3
   pos.push(x,k.terrain.at(x,z)+.015,z)
   uv.push(a*f.dx+b*f.dz,b*f.dx-a*f.dz)
   size.push(l,w,kind)
   if(i<nx&&j<nz)index.push(n,n+nx+1,n+1,n+1,n+nx+1,n+nx+2)
  }
 }
 function finish(){
  const geo=new T.BufferGeometry()
  for(const [key,array,n] of [['position',pos,3],['uv',uv,2],['field',size,3]] as const)
   geo.setAttribute(key,new T.Float32BufferAttribute(array,n))
  geo.setIndex(index);geo.computeVertexNormals()
  const mat=new T.ShaderMaterial({
   uniforms:k.palette.lights,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   vertexShader:`attribute vec3 field;varying vec3 wp,wn,b;varying vec2 p;
    void main(){wp=position;wn=normal;b=field;p=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fragmentShader:common+`varying vec3 wp,wn,b;varying vec2 p;
    float edge(vec2 v,vec2 size){vec2 r=abs(v)-size;return max(r.x,r.y);}
    void main(){
     vec2 q=abs(p),s=b.xy;
     float px=max(.018,length(fwidth(p))*.42);
     if(max(q.x-s.x,q.y-s.y)>0.)discard;
     vec3 base;
     float line=500.;
     if(b.z>2.5){
      base=vec3(.415,.456,.457);
      line=min(abs(edge(q,s-.42)),abs(q.y-s.y*.69));
      float span=s.x*2./(b.z-2.);
      line=min(line,abs(mod(p.x+s.x+span*.5,span)-span*.5));
     }else if(b.z<.5){
      float goal=s.x-1.36;
      float key=edge(q-vec2(goal-2.08,0.),vec2(2.08,2.02));
      base=key<0.?vec3(.27,.47,.49):vec3(.17,.34,.41);
      if(q.y>s.y-.75||q.x>goal)base=vec3(.21,.375,.31);
      line=min(abs(edge(q,vec2(goal,s.y-.75))),min(q.x,abs(length(p)-1.32)));
      line=min(line,min(abs(key),abs(length(q-vec2(goal-4.16,0.))-1.57)));
      if(q.x<=goal)line=min(line,abs(length(q-vec2(goal-1.,0.))-min(s.x*.54,s.y-.99)));
     }else{
      float d=length(vec2(max(q.x-43.9,0.),q.y));
      if(b.z>1.5&&d>43.4)discard;
      if(b.z>1.5&&d>36.1){
       base=vec3(.645,.31,.221);
       line=abs(mod(d-36.1+.609,1.218)-.609);
       if(p.y<0.)line=min(line,abs(p.x-32.));
      }else{
       vec2 pitch=b.z>1.5?vec2(49.4,28.25):vec2(47.,27.6);
       base=mix(vec3(.18,.39,.265),vec3(.22,.43,.29),step(.5,fract(p.x/11.)));
       line=min(abs(edge(q,pitch)),min(q.x,abs(length(q)-9.15)));
       line=min(line,abs(edge(q-vec2(pitch.x-8.25,0.),vec2(8.25,20.16))));
       line=min(line,abs(edge(q-vec2(pitch.x-2.75,0.),vec2(2.75,9.16))));
      }
     }
     base*=.91+.18*valueNoise(wp.xz*14.);
     base=mix(base,vec3(.87,.852,.773),(1.-smoothstep(.024,.062+px,line))*min(1.,.09/px));
     vec3 n=normalize(wn);
     gl_FragColor=vec4(finish(illuminate(base,wp,n,1.,visibility(wp,n)),wp),1.);
    }`
  })
  const ground=new T.Mesh(geo,mat);ground.name='Athletics · grade and linework';k.group.add(ground)
 }
 return {patch,finish}
}

function hoop(f:Front,s:number,length:number,add?:Add){
 const u=s*(length*.5-.43),y=volume(f,add,u,0,.34,.36,3.6)
 add?.(rect(f,u-s*.68,0,1.6,1.84),y+2.92,y+4.05)
 if(add)return
 const k=f.kit,iron=0x505956
 f.box(u,y+1.56,0,.174,3.58,.17,iron)
 f.box(u-s*.47,y+3.34,0,.98,.14,.13,iron)
 k.beam(f.at(u,y+2.56),f.at(u-s*.89,y+3.33),.088,iron,'matte','box')
 const board=u-s*.91
 f.box(board,y+3.48,0,.094,1.088,1.812,0xd8d8cb)
 for(const sign of sides){
  f.box(board-s*.056,y+3.29,sign*.304,.022,.473,.04,0x993f27)
  f.box(board-s*.056,y+3.29+sign*.231,0,.022,.041,.643,0x993f27)
 }
 const x=board-s*.335
 f.box(board-s*.1,y+3.05,0,.18,.065,.14,0xb44721)
 for(let i=0;i<12;i++){
  const at=(j:number,h:number,r:number)=>f.at(x+r*Math.cos(j*Math.PI/6),y+h,r*Math.sin(j*Math.PI/6))
  k.beam(at(i,3.05,.232),at(i+1,3.05,.232),.032,0xc34e22,'matte','box')
  k.beam(at(i,3.04,.225),at(i+1,2.71,.132),.014,cream,'matte','box')
 }
}
function goal(f:Front,s:number,l:number,add?:Add){
 const u=l*s,y=f.h(u),k=f.kit
 add?.(rect(f,u+s*.8,0,1.78,7.57),y-.55,y+2.53,true)
 if(add)return
 for(const side of sides){
  const d=side*3.66
  f.box(u,y+1,d,.12,2.98,.12,cream)
  k.beam(f.at(u,y+2.42,d),f.at(u+s*1.62,y-.22,d),.085,cream,'matte','box')
 }
 f.box(u,y+2.44,0,.12,.118,7.42,cream)
 for(let i=-18;i<=18;i++)k.beam(f.at(u,y+2.43,i*.2),f.at(u+s*1.62,y-.11,i*.2),.019,cream,'matte','box')
 for(let i=1;i<13;i++)f.box(u+s*i*.124,y+2.43-i*.196,0,.017,.017,7.32,cream)
}
// Handball backboards follow the common edge of paired NYC court polygons.
const walls:[string,number,number,number,number,number,number][]=[
 ['Marcy Park South',2088,-1839.6,2116.5,-1835.35,8.56,2],
 ['Bushwick Playground',3648,-1180.5,3666.55,-1182.4,13.49,2],
 ['Rodney Park Center',2216,-1954.1,2231.5,-1947.22,12.55,2],
 ['Sternberg Park',2979.8,-1644.45,2991.4,-1645.86,18.92,1],
 ['McCarren Park',2615.36,-3245,2618.2,-3222.12,13.14,3],
 ['McCarren Park',2619.65,-3205.91,2622.6,-3182.6,12.91,3]
]
// Low slatted seats sit off the loop. Use the same small static footprints
// for walking and flight clearance. The planted bank is soft landscaping.
function waterfront(k:Kit,add?:Add,scene?:Scene){
 const seats=[
  [1719,-3400,1,0],[1726,-3401,1,0],[1750,-3451,1,0],[1738,-3450,.8,-.65],
  [1753,-3542,0,1],[1894,-3592,.77,.63],[1940,-3593,1,0],[1966,-3577,0,1]
 ]
 for(const [x,z,dx,dz] of seats){
  const f=frame(k,x,z,dx,dz),y=volume(f,add,0,0,2.32,.72,.96)
  if(add)continue
  for(const s of sides){
   f.box(s*.88,y+.12,0,.083,.61,.57,0x3f4945)
   f.box(s*.88,y+.61,-.3,.051,.61,.06,0x3f4945)
   f.box(s*.88,y+.665,0,.062,.04,.59,0x465442)
   f.box(s*.88,y+.55,.26,.055,.28,.052,0x465442)
  }
  for(let i=0;i<5;i++)f.box(0,y+.45,i*.118-.236,2.3,.078,.103,i%2?0xaf7950:0x966044)
  for(let i=0;i<3;i++)f.box(0,y+.626+i*.119,-.25,2.3,.101,.056,0x956040)
 }
 if(!scene)return
 const rand=random(24139)
 const bank=[[1666,-3398],[1689,-3422],[1704,-3454],[1719,-3494],
             [1732,-3543],[1744,-3581],[1757,-3614],[1775,-3654]]
 for(let i=1;i<bank.length;i++){
  const [x,z]=bank[i-1],[a,b]=bank[i]
  const count=Math.round(Math.hypot(a-x,b-z)*1.35)
  for(let j=0;j<count;j++){
   const t=(j+rand())/count,u=x+t*(a-x)+rand()*3.2,v=z+t*(b-z)
   const y=k.terrain.at(u,v)
   if(y<.15)continue
   const w=.65+rand()*.94
   k.put('hedge',u,y+.05,v,w,.51*w,.88*w,[0x716f62,0x626466,0x908879,0x554f47][j%4],'matte',rand()*6)
   if(j%3===0)k.put('hedge',u+.84,k.terrain.at(u+.84,v)+.13,v,1.21,.72,1.37,0x65653b,'foliage',rand()*6)
  }
 }
 batch(scene.root,k,'East River · bank and resting places',162)
}

export function parks(k:Kit,add?:Add,scene?:Scene){
 waterfront(k,add,scene)
 for(const [name,courts] of Object.entries(survey.courts)){
  const kit=scene?.kit()??k,paint=scene&&surface(kit)
  for(const [x,z,dx,dz,l,w] of courts){
   const f=frame(kit,x,z,dx,dz)
   paint?.patch(f,l/2-.025,w/2-.025,0)
   for(const s of sides)hoop(f,s,l,add)
  }
  paint?.finish()
  if(scene)batch(scene.root,kit,name+' · basketball',212)
 }
 for(const [name,a,b,c,d,depth,lanes] of walls){
  const kit=scene?.kit()??k,f=kit.face([a,b],[c,d])
  // Follow the drop towards the BQE trench at the east end of Marcy.
  const y=f.h(f.l/2),bottom=Math.min(f.h(0),y,f.h(f.l))-.65
  add?.(rect(f,f.l/2,0,f.l,.34),bottom,y+5.01,true)
  if(!scene)continue
  const paint=surface(kit)
  paint.patch(frame(kit,...f.xz(f.l/2),f.dx,f.dz),f.l/2,depth,2+lanes)
  paint.finish()
  f.trim((y+4.889+bottom)/2,0,y+4.889-bottom,.32,0x838987)
  f.trim(y+4.93,0,.13,.339,cream)
  for(const s of sides){
   f.trim(y+1.1,s*.165,.061,.016,cream)
   f.trim(y+4.617,s*.165,.081,.016,0x343f49)
  }
  const count=Math.round(f.l/1.91)
  for(let i=1;i<count;i++)f.box(i*f.l/count,y+2.41,0,.024,4.86,.33,0x636960)
  batch(scene.root,kit,name+' · handball',297)
 }
 for(const [x,z,dx,dz,l,w,kind] of [[1826.5,-3485.15,.773,.634,50,29.36,1],
                                    [2680.42,-3221.39,.126,.992,87.39,43.65,2]]){
  const kit=scene?.kit()??k,f=frame(kit,x,z,dx,dz)
  for(const s of sides)goal(f,s,kind===2?49.4:47,add)
  if(scene){
   const paint=surface(kit);paint.patch(f,l,w,kind);paint.finish()
   batch(scene.root,kit,kind===2?'McCarren · oval and field':'Bushwick Inlet · turf',395)
  }
 }
}

// Small groves frame the meadow and line N 9th. Keep the soccer apron,
// gateway, river views and path centrelines open.
export function parkTrees():import('../trees').Tree[]{
 const points=[
  [1677,-3397],[1683,-3397],[1688,-3409],[1701,-3414],[1710,-3412],
  [1706,-3404],[1714,-3417],[1719,-3442],[1724,-3448],[1730,-3458],
  [1735,-3472],[1744,-3493],[1752,-3490],[1757,-3480],
  [1762,-3464],[1768,-3459],[1779,-3453],[1787,-3448],[1799,-3439],
  [1806,-3432],[1814,-3426],[1822,-3419],[1830,-3411],[1841,-3405],
  [1850,-3397],[1859,-3390],[1868,-3385],[1876,-3378],
  [1781,-3420],[1774,-3427],[1768,-3411],[1779,-3401],[1795,-3392],
  [1767,-3519],[1754,-3560],[1764,-3562],
  [1758,-3592],[1762,-3607],[1772,-3627],[1784,-3650],
  [1835,-3639],[1842,-3633],[1868,-3613],[1889,-3596],[1896,-3590],
  [1930,-3596],[1941,-3616],[1960,-3615],[1974,-3595],
  [1981,-3557],[1983,-3569],[2002,-3534],[2018,-3570],[2025,-3566]
 ]
 return points.map(([x,z],i)=>[x,z,5+(i*7%11),i%11===2?1:0,0,72511+i*167])
}
