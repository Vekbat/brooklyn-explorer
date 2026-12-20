import {type QuayTiles,quayWalls,patchMask,appendQuay} from './quays'
import {stoneCourse} from './paving'
import {river} from './river'
import * as T from 'three'
import {texture,touch,HeightField} from './data'
import {Buildings} from './buildings'
import {Uniforms,un,common} from './light'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bqeOpening} from './bqeLayout'
import {bedfordOpening} from './bedfordCut'
import survey from '../data/wburg-ground.json'
import full from '../data/full-ground.json'
import east from '../data/east-ground.json'

const maskVersions:Record<string,string>=full.maskVersions
const revised=new Set(survey.revised)
const revisedEast=new Set(east.revised)

const groundVert=/*glsl*/`
 varying vec3 wp;
 varying vec3 wn;
 varying vec2 st;
 void main(){
   wp=position;wn=normal;st=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
// Keep the detailed tile within WebGL 2's minimum of 16 fragment
// samplers. Additional skyline relief is needed only beyond these tiles.
const relief=/*glsl*/`
 #ifndef NEAR_GROUND
 uniform sampler2D cityHeight;
 vec3 reliefShade(vec3 stone,vec2 place,float outside){
   vec2 uv=(place+3900.)/6144.;
   if(outside<.001||any(greaterThan(abs(uv-.5),vec2(.497))))return stone;
   float h=texture2D(cityHeight,uv).r*510.;
   float nearRoof=texture2D(cityHeight,uv+sun.xz*(8./6144.)).r*510.;
   float heightEdge=smoothstep(1.,14.,nearRoof-h);
   float shade=1.-.21*heightEdge*(.38+.62*daylight);
   // Hairline reveals demarcate the street network and give sunlight
   // a surface where low-rise buildings are omitted from the model.
   float street=1.-smoothstep(1.,6.,h);
   float joint=street*smoothstep(.0,5.,nearRoof);
   return stone*mix(1.,shade-.07*street-.12*joint,outside);
 }
 #endif
`
const groundFrag=common+river+relief+stoneCourse+/*glsl*/`
 varying vec3 wp;
 varying vec3 wn;
 varying vec2 st;
 uniform sampler2D road,pave,grass,roadN,paveN,grassN,photo,classes;
 uniform float entered;
 void main(){
   ${bedfordOpening}
   ${bqeOpening}
   vec3 n=normalize(wn);
   // Use the geometric slope for snow, including the vertical skirts.
   if(uSnow>.0){
    vec3 slope=cross(dFdx(wp),dFdy(wp));
    if(slope.y>0.)n=normalize(slope);
   }
   float dist=distance(wp,cameraPosition);
   if(wp.y<.03){gl_FragColor=vec4(finish(water(wp),wp),1.);return;}
   float outside=smoothstep(0.0,260.0,distFromCore(wp.xz));
   vec3 aerial=overhead(wp.xz);
   float vis=visibility(wp,n);
   float ao=1.;
   vec3 c=aerial;
   float lum=dot(c,vec3(.27,.5,.23));
   c=mix(c,c*.76+vec3(.082),.65);
   // The last aerial column ends within the east flight margin. Use the
   // same inland fade as the horizon, including when a near tile loads.
   c=mix(c,vec3(.465,.452,.434),apronAt(wp.xz));
   #ifdef CANAL
    // Background relief under the Manhattan end of the crossing. The UVs
    // are north-up in grid coordinates. Fade out before the other meshes.
    vec2 inset=min(st,1.-st)*vec2(1280.,768.);
    float weight=smoothstep(.6,48.,min(inset.x,inset.y))*(1.-smoothstep(440.,1250.,dist));
    vec3 block=texture2D(photo,vec2(st.x,1.-st.y)).rgb;
    vec3 desat=mix(block,vec3(dot(vec3(.29,.51,.20),block)),.26);
    c=mix(c,.77*desat+vec3(.099,.095,.094),.94*weight);
   #endif
   #ifdef NEAR_GROUND
    vec4 mask=texture2D(classes,st);
    float walk=smoothstep(.44,.56,mask.g);
    float curb=1.-smoothstep(.025,.122,abs(mask.g-.514));
    float pavement=mask.r*(1.-walk);
    float turf=mask.b;
    // The city mask projects the lower BQE median onto Bedford Avenue.
    // Retain the two sidewalk strips but clear the false median above.
    if(abs(wp.x-1933.)<27.&&abs(wp.z+1359.)<32.){
     vec2 b=wp.xz-vec2(1933.45,-1359.13);
     float middle=(1.-smoothstep(6.8,7.3,abs(dot(b,vec2(-.762,.648)))))*
                  (1.-smoothstep(25.,29.,abs(dot(b,vec2(.648,.762)))));
     pavement=max(pavement,middle);
     walk*=1.-middle;
     curb*=1.-middle;
     mask.g*=1.-middle;
    }
    vec3 ortho=texture2D(photo,st).rgb;
    float detail=(1.-smoothstep(60.,270.,dist));
    float lightness=dot(ortho,vec3(.23,.55,.22));
    vec3 corrected=mix(ortho,vec3(lightness),.16);
    corrected=corrected*(1.-.24*lightness)+.085;
    vec2 uv=wp.xz;
    vec2 rp=uv/5.21+vec2(valueNoise(uv*.43),valueNoise(uv*.56))*.042;
    vec2 rq=mat2(.641,-.767,.767,.641)*uv*.119;
    vec2 fp=mat2(.998,-.058,.058,.998)*uv/3.;
    float blend=smoothstep(.12,.91,valueNoise(uv*.199));
    vec3 asphalt=mix(texture2D(road,rp).rgb,texture2D(road,rq).rgb,blend);
    vec3 stone=texture2D(pave,fp).rgb;
    vec3 lawn=texture2D(grass,uv*.27).rgb;
    float variation=valueNoise(uv*.32)*.06+valueNoise(uv*.092)*.09;
    asphalt=mix(vec3(dot(asphalt,vec3(.33))),asphalt,.48)*vec3(.82,.855,.9)+variation*.52;
    stone=stone*vec3(.935,.935,.924)+variation-.035;
    float bound=length(max(abs(dFdx(uv)),abs(dFdy(uv))));
    float local=1.-smoothstep(.032,.167,bound);
    vec2 cell=fp*2.;
    float plaza=step(-39.,uv.x)*step(uv.x,27.)*step(83.,uv.y)*step(uv.y,130.+min(0.,(uv.x+11.)*.518));
    float court=step(48.,uv.y)*step(uv.y,108.)*step(-9.,uv.x)*step(uv.x,26.-(uv.y-47.)*.572);
    // Fleet uses long scored concrete slabs beside the building, continuous
    // across the glazed bays. Leave Albee Square's brick module to the south.
    vec2 fleet=mat2(.528352,.849025,-.849025,.528352)*(uv-vec2(4.48,69.12));
    float slabs=step(2.94,fleet.x)*step(fleet.x,41.04)*step(-.25,fleet.y)*step(fleet.y,5.83);
    plaza=max(plaza,court)*(1.-slabs);
    cell=mix(cell,(fleet-vec2(19.53,.584))/vec2(1.514,1.606)+.5,slabs);
    walk=max(walk,slabs*(1.-pavement));
    vec2 plazaSt=mat2(.8828,-.4697,.4697,.8828)*uv;
    cell=mix(cell,plazaSt/vec2(1.12,.55),plaza);
    cell.x+=.5*mod(floor(cell.y+.5),2.)*plaza;
    vec2 jointDistance=abs(fract(cell)-.5)*mix(vec2(1.5),vec2(1.12,.55),plaza);
    float joint=min(jointDistance.x,jointDistance.y);
    float tint=hash(floor(cell+.5));
    stone+=(tint-.5)*mix(.051,.152,plaza);
    stone*=mix(vec3(.975,.971,.97),vec3(.963,.899,.804),plaza);
    float band=1.-smoothstep(.07,.083+bound,abs(fract(plazaSt.x/4.48)-.45));
    stone*=1.-band*.162*plaza*local;
    if(slabs>.5){
     stone+=.062+.014*(valueNoise(fleet*6.)-.5);
     stone*=1.-.145*step(.93,abs(tint-.5)*2.)*local;
     stone*=1.-.08*(1.-smoothstep(.004,.023+bound,abs(fleet.y-3.795)))*local;
     // Project both tree cuts and the sill into the terrain. A level plate
     // here would bridge the sloping sidewalk at its downhill corners.
     vec2 p=abs(fleet-vec2(19.694,1.318))-vec2(2.159,1.174);
     float apron=max(p.x,p.y);
     vec3 sill=stone*.756+vec3(.017,.016,.022);
     sill+=.171*(1.-smoothstep(.0,.008+bound,abs(apron)))*local;
     stone=mix(stone,sill,1.-smoothstep(.004,.015+bound,apron));
     vec2 g=abs(fleet-vec2(21.86,4.31))-vec2(1.071,.51);
     vec2 h=abs(fleet-vec2(26.21,4.26))-vec2(1.071,.51);
     float pit=min(max(g.x,g.y),max(h.x,h.y));
     vec3 soil=vec3(.271,.193,.124)+.13*(valueNoise(fleet*22.)-.5)+.054*(valueNoise(fleet*113.)-.5);
     soil+=vec3(.155,.089,.025)*smoothstep(.79,.842,valueNoise(fleet*37.))*local;
     soil=mix(soil,vec3(.43,.383,.33),smoothstep(-.058,-.041,pit));
     soil*=.75+.25*smoothstep(-.052,-.006,pit);
     stone=mix(stone,soil,1.-smoothstep(-.009,.012+bound,pit));
    }
    stone*=1.-(1.-smoothstep(.002,.011+bound*.71,joint))*.418*local;
    vec3 dormant=lawn*vec3(.751,.782,.533)+variation*.18;
    float clump=valueNoise(uv*.087)+.37*valueNoise(uv*.61);
    lawn=mix(dormant,lawn*vec3(.576,.933,.551),mix(.42*clump,.93,uSummer));
    vec3 n1=mix(texture2D(roadN,rp).xyz,texture2D(roadN,rq).xyz,blend)*2.-1.;
    vec3 grit=asphalt;
    if(wp.z<-1110. && wp.z>-1630. && wp.x>-915. && wp.x<285.)setts(uv,grit,stone,asphalt,n1);
    // Hospital Center's circular forecourt is inside a lot, so the city
    // road table stops at its two approaches. Trace the 2024 paving in metres.
    if(abs(uv.x-426.)<36.&&abs(uv.y-90.)<34.){
      vec2 pos=uv-vec2(426.42,87.8);
      vec2 localM=vec2(dot(pos,vec2(.99434,-.10626)),dot(pos,vec2(.10626,.99434)));
      float outline=length(vec2(localM.x,min(0.,localM.y)));
      float pad=(1.-smoothstep(15.38,15.55,outline))*(1.-smoothstep(32.29,32.4,localM.y));
      float earth=max(1.-smoothstep(7.86,8.12,length(localM)),(1.-smoothstep(7.13,7.24,abs(localM.x)))*smoothstep(5.,7.,localM.y)*(1.-smoothstep(22.,22.15,localM.y)));
      turf=max(turf,earth);
      pavement=max(pavement,pad*(1.-earth));
      asphalt*=1.-.18*pad;
      walk=mix(walk,0.,pad);
      curb=max(curb,(1.-smoothstep(.052,.18,abs(outline-15.45)))*(1.-smoothstep(27.,27.63,localM.y)));
    }
    // The OTI parks polygon covers the paved Old Fulton forecourt too.
    // Darken the approach and leave two planting beds at the western curb.
    if(uv.x < -948. && uv.x > -1090. && uv.y < -1313. && uv.y > -1409.){
      vec2 p=uv+vec2(991.,1355.);
      float pad=step(p.y,23.-.37*p.x)*step(-22.+.676*p.x,p.y)
                *step(p.x,37.-.19*p.y)*step(-22.-.723*p.y,p.x);
      float drive=step(-23.+.688*p.x,p.y)*step(p.y,-12.+.674*p.x)*step(-6.,p.x);
      float bed1=length((p+vec2(21.,-13.))/vec2(4.13,5.57));
      float bed2=length((p+vec2(22.,-22.))/vec2(4.04,4.32));
      float earth=1.-smoothstep(.971,1.,min(bed1,bed2));
      turf=mix(turf,earth,pad);
      pavement=max(pavement,pad*drive);
      walk=max(walk,pad*(1.-drive));
      stone*=mix(vec3(1.),vec3(.799,.807,.821),pad);
      curb=max(curb,pad*(1.-smoothstep(.017,.065,abs(1.-min(bed1,bed2)))));
    }
    float entrance=max(walk,plaza*(1.-pavement));
    vec3 courtStone=mix(stone*(.797+variation*.6),lawn,.16*step(.57,valueNoise(uv*.43)));
    vec3 surf=mix(mix(courtStone,stone,entrance),asphalt,pavement);
    surf=mix(surf,lawn,turf);
    // Slight winter damp along the salted gutter. Keep the curb lip pale.
    float gutter=(1.-smoothstep(.08,.29,abs(mask.g-.24)))*pavement*detail;
    surf*=1.-gutter*(.055+.072*valueNoise(uv*.53));
    surf+=curb*.086;
    surf*=1.-.155*(1.-smoothstep(.021,.224,abs(mask.g-.308)));
    vec3 n2=texture2D(paveN,fp).xyz*2.-1.;
    vec3 n3=texture2D(grassN,uv*.27).xyz*2.-1.;
    vec3 texN=mix(mix(n2,n1*.56,pavement),n3,turf);
    n=normalize(n+vec3(texN.x,0.,texN.y)*detail*.48);
    float mat=sat(walk+pavement+turf);
    surf=mix(mix(surf,corrected,.195),surf,mat);
    surf=mix(surf,corrected,mix(.074,.803,smoothstep(55.,245.,dist))*(1.-turf*.64));
    ao=1.-.59*(1.-mask.a*mask.a);
    c=mix(c,surf,smoothstep(.0,.42,entered));
   #endif
   #ifndef CANAL
    c=fringeStone(c,outside);
    #ifndef NEAR_GROUND
     c=reliefShade(c,wp.xz,outside);
    #endif
   #endif
   c=illuminate(c,wp,n,ao,vis)+pavementLight(wp,c)*(.44+.56*ao);
   gl_FragColor=vec4(finish(c,wp),1.);
 }`
const outerFrag=common+river+relief+/*glsl*/`
 varying vec3 wp;
 uniform sampler2D land;
 void main(){
  if(max(abs(wp.x+256.),abs(wp.z+256.))<1908.) discard;
  if(wp.x>1164.&&wp.x<4468.&&wp.z> -4212.&&wp.z< -396.)discard;
  if(wp.x>396.&&wp.x<2676.&&wp.z> -3956.&&wp.z<1652.)discard;
  vec2 st=(wp.xz+6144.)/10240.;
  // The survey ends on land to the east and southeast. Continue that
  // plain into haze without sampling stretched border texels. Keep the
  // actual harbour open on the southwest edge.
  float outside=smoothstep(0.,260.,distFromCore(wp.xz));
  float solid=texture2D(land,st).r;
  float apron=apronAt(wp.xz);
  float inland=max(step(.998,st.x),smoothstep(-3300.,-2350.,wp.x));
  solid=mix(solid,inland,apron);
  vec3 aerial=overhead(wp.xz);
  vec3 landCol=aerial*.79+vec3(.085,.079,.072);
  // Preserve the surveyed ground grade across both northern edges, then
  // ease into the horizon palette over the first 150 metres outside.
  vec2 beyond=max(abs(wp.xz-vec2(1536.,-1152.))-vec2(1152.,2816.),vec2(0.));
  float blend=smoothstep(0.,150.,length(beyond));
  landCol=mix(mix(aerial,aerial*.76+vec3(.082),.65),landCol,blend);
  if(landCol.r>.811&&landCol.g>.815&&landCol.b>.808&&wp.x< -5000.)landCol=vec3(.35,.36,.352);
  landCol=mix(landCol,vec3(.465,.452,.434),apron);
  landCol=reliefShade(fringeStone(landCol,outside),wp.xz,outside);
  landCol=illuminate(landCol,wp,vec3(0.,1.,0.),1.,1.);
  vec3 surface=finish(mix(water(wp),landCol,solid),wp);
  gl_FragColor=vec4(surface,1.);
 }`

function grid(h:HeightField,cx:number,cz:number,n:number,patch?:QuayTiles[string]){
 const mask=patchMask(patch),shift=n===32?0:2
 const replaced=(i:number,j:number)=>mask&&mask[(i>>shift)+32*(j>>shift)]
 const geo=new T.BufferGeometry()
 const p:number[]=[],uv:number[]=[],idx:number[]=[]
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=cx-128+256*i/n,z=cz-128+256*j/n
  p.push(x,h.at(x,z),z);uv.push(i/n,j/n)
  const k=j*(n+1)+i
  if(i<n&&j<n&&!replaced(i,j))idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
 }
 // Vertical skirts conceal the T-junction between two sampling resolutions
 for(let k=0;k<4;k++){
  let prev=0
  for(let i=0;i<=n;i++){
   const a=[i,n*(n+1)+i,i*(n+1),i*(n+1)+n][k],b=p.length/3
   p.push(p[a*3],p[a*3+1]-4,p[a*3+2]);uv.push(uv[2*a],uv[2*a+1])
   if(i>0&&!(k<2?replaced(i-1,k?n-1:0):replaced(k===2?0:n-1,i-1)))idx.push(prev,a,b,prev,b,b-1)
   prev=a
  }
 }
 if(patch)appendQuay(patch,p,uv,idx,cx-128,cz-128,n)
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 // Overview shaders sample world coordinates and never use local UVs.
 if(n===128)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere()
 // Skirts share the rim positions, but their vertical faces must not tilt
 // the lit surface. Both LODs sample the same two-metre terrain gradient.
 const normal=geo.getAttribute('normal')
 function rim(i:number){
  const x=p[3*i],z=p[3*i+2]
  const dx=h.at(x-2,z)-h.at(x+2,z),dz=h.at(x,z-2)-h.at(x,z+2)
  const w=1/Math.hypot(dx,4,dz)
  normal.setXYZ(i,dx*w,4*w,dz*w)
 }
 for(let i=0;i<=n;i++){
  rim(i);rim(n*(n+1)+i)
  if(i&&i<n){rim(i*(n+1));rim(i*(n+1)+n)}
 }
 // Signed normalized 16-bit normals cut memory for both grid levels.
 const packed=new Int16Array(normal.count*3)
 for(let i=0;i<packed.length;i++)packed[i]=Math.round(normal.array[i]*32767)
 geo.setAttribute('normal',new T.BufferAttribute(packed,3,true))
 return geo
}
interface Section{
 x:number;z:number;key:string;mesh:T.Mesh;far:T.BufferGeometry;near?:T.BufferGeometry;material?:T.ShaderMaterial;
 distance:number;loading?:boolean;failed?:number;born?:number
}
export class Land {
 group=new T.Group()
 sections:Section[]=[]
 private empty=new T.BufferGeometry()
 private regions:{x:number;z:number;overview:T.Mesh;tiles:Section[]}[]=[]
 active=0
 loaded=0
 far:T.ShaderMaterial
 revision=0
 settledRevision=0
 quays:T.Mesh
 approach?:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
 attempt=-Infinity
 constructor(public h:HeightField,public buildings:Buildings,public lights:Uniforms,sectors:number[][],land:T.Texture,private shore:QuayTiles={}){
  this.quays=quayWalls(shore,lights)
  this.far=new T.ShaderMaterial({vertexShader:groundVert,fragmentShader:groundFrag,uniforms:lights})
  const ok=new Set([...sectors,...survey.tiles,...east.tiles,...full.tiles].map(([i,j])=>i+'_'+j))
  // Group distant inland tiles into 768 m overview patches. Keep docks
  // and their exact quay cuts on their original grid at every distance.
  const patches=new Map<string,Section[]>()
  // The overlapping sheets share one mesh and one cache entry per tile.
  for(let i=-8;i<=17;i++)for(let j=-16;j<=6;j++){
   if((i>10||j< -15)&&(i<5||j> -2))continue
   if(j< -8&&i<2)continue
   const x=i*256,z=j*256,key=i+'_'+j
   const sparse=!shore[key]&&(i>10||j< -15)
   const far=sparse?this.empty:grid(h,x,z,32,shore[key])
   const mesh=new T.Mesh(far,this.far);mesh.name='Ground '+key;mesh.renderOrder=1
   this.group.add(mesh)
   const s={key,x,z,mesh,far,distance:1e6}
   if(ok.has(key))this.sections.push(s)
   if(sparse){
    mesh.visible=false
    const id=Math.floor((i-11)/3)+'_'+Math.floor((j+16)/3)
    if(!patches.has(id))patches.set(id,[])
    patches.get(id)!.push(s)
   }
  }
  for(const tiles of patches.values()){
   const overview=new T.Mesh(mergeGeometries(tiles.map(t=>grid(h,t.x,t.z,16))),this.far)
   overview.name='Inland overview';overview.renderOrder=1
   overview.geometry.computeBoundingSphere()
   const {x,z}=overview.geometry.boundingSphere!.center
   this.group.add(overview)
   this.regions.push({x,z,overview,tiles})
  }
  for(const [ox,oz,step,w,d,hgt] of h.islands){
   const island=new T.PlaneGeometry((w-1)*step,(d-1)*step,w-1,d-1).rotateX(-Math.PI/2)
   const vertices=island.getAttribute('position')
   for(let j=0;j<d;j++)for(let i=0;i<w;i++){
    const k=j*w+i
    vertices.setXYZ(k,ox+step*i,hgt[k]*.05,oz+step*j)
   }
   island.computeVertexNormals()
   const mesh=new T.Mesh(island,this.far)
   mesh.name=ox< -2304?'Harbor island':'Manhattan approach';mesh.renderOrder=1
   if(oz< -2176&&ox>=-2176)this.approach=mesh
   this.group.add(mesh)
  }
  const horizon=new T.PlaneGeometry(26000,26000).rotateX(-Math.PI/2).translate(0,-1.61,0)
  const mesh=new T.Mesh(horizon,new T.ShaderMaterial({vertexShader:groundVert,fragmentShader:outerFrag,depthFunc:T.LessDepth,uniforms:{...lights,land:un(land)}}))
  mesh.renderOrder=3;this.group.add(mesh)
 }
 async load(s:Section) {
  s.loading=true;this.active++
  const path='world/ground/'+s.key
  const maskPath=revisedEast.has(s.key)?'world/ground/east-'+s.key:revised.has(s.key)?'world/ground/wburg-'+s.key:path
  const maskUrl=maskPath+'.png'+(maskVersions[s.key]?'?v='+maskVersions[s.key]:'')
  try{
   const [image,mask]=await Promise.allSettled([texture(path+'.webp',false,touch?2:5),texture(maskUrl,false,touch?2:5)])
   if(image.status==='rejected'||mask.status==='rejected'){
    if(image.status==='fulfilled')image.value.dispose()
    if(mask.status==='fulfilled')mask.value.dispose()
    throw Error('Incomplete ground tile '+s.key)
   }
   const photo=image.value,classes=mask.value
   if(s.distance>720){photo.dispose();classes.dispose();return}
   s.material=new T.ShaderMaterial({uniforms:{...this.lights,classes:un(classes),photo:un(photo),entered:un(0)},vertexShader:groundVert,fragmentShader:groundFrag,defines:{NEAR_GROUND:1}})
   if(!s.near)s.near=grid(this.h,s.x,s.z,128,this.shore[s.key])
   s.mesh.geometry=s.near;s.mesh.material=s.material
   this.buildings.patch(s.key,photo)
   // Use the first rendered frame as the time origin, including fixed-step captures.
   s.born=undefined
   this.loaded++;this.revision++
  }catch{
   s.failed=performance.now()
   console.warn('Using overview at',s.key)
  }finally{s.loading=false;this.active--}
 }
 unload(s:Section){
  if(!s.material)return
  this.buildings.patch(s.key,null)
  s.mesh.geometry=s.far;s.mesh.material=this.far
  s.near?.dispose();s.near=undefined
  s.material.uniforms.photo.value.dispose();s.material.uniforms.classes.value.dispose()
  s.material.dispose();s.material=undefined;this.loaded--;this.revision++
 }
 update(x:number,z:number,now:number,reduced=false){
  // Swap whole patches outside the photo streaming radius. Hysteresis
  // prevents repeated allocation while orbiting near a patch boundary.
  for(const region of this.regions){
   const {overview,tiles}=region
   const close=Math.hypot(region.x-x,region.z-z)<(overview.visible?1450:1650)
   if(close!==overview.visible)continue
   overview.visible=!close
   for(const s of tiles){
    if(!close){this.unload(s);s.far.dispose()}
    s.far=close?grid(this.h,s.x,s.z,32):this.empty
    s.mesh.geometry=s.far;s.mesh.visible=close
   }
  }
  const max=touch?6:13
  const sheet=this.approach
  if(sheet&&sheet.material===this.far&&z< -1590&&x< -200&&now>this.attempt+30000){
   this.attempt=Infinity
   void texture('world/approach.webp',false,4).then(photo=>{
    sheet.material=new T.ShaderMaterial({vertexShader:groundVert,fragmentShader:groundFrag,uniforms:{...this.lights,photo:un(photo)},defines:{CANAL:1}})
    this.revision++
   }).catch(()=>{this.attempt=performance.now()})
  }
  let settled=true
  for(const s of this.sections){
   s.distance=Math.hypot(x-s.x,z-s.z)
   if(!s.material)continue
   const seconds=reduced?.42:(now-(s.born??=now))*.001
   if(reduced)s.born=now-420
   s.material.uniforms.entered.value=seconds
   if(seconds<.42)settled=false
  }
  this.sections.sort((a,b)=>a.distance-b.distance)
  for(let i=max+2;i<this.sections.length;i++)if(this.sections[i].material)this.unload(this.sections[i])
  for(let i=0;i<max&&this.active<(touch?2:3);i++){
   const s=this.sections[i]
   if(!s.material&&!s.loading&&s.distance<560&&(!s.failed||now-s.failed>30000))void this.load(s)
  }
  // One final reflection pass after all new tiles have finished fading in.
  if(settled&&!this.active)this.settledRevision=this.revision
 }
}
