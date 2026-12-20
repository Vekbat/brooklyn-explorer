/**
 * Local, measured building frames. Distances are metres and all Y values are
 * NAVD88, including the clock and lantern levels. See scripts/landmarks.py.
 */
import * as T from 'three'
import { Kit, Front, Finishes, Coating, XZ, V } from './kit'
import { Block, HeightField, rad, touch } from './data'

const hall=3000256, academy=3059185, bank=3059183, theatre=3338887, visitor=3388341, memorial=-3388341
const marble=0xd4cfc6, white=0xe6e1d5, gray=0xaba79e, dark=0x282927, iron=0x353733, oxidized=0x54867b
const buff=0xcbbda5, cream=0xdccfb4, gold=0xc19448, bronze=0x574834, slate=0x696764
const pi=Math.PI, up=new T.Vector3(0,1,0), axisX=new T.Vector3(1,0,0), axisZ=new T.Vector3(0,0,1)
const signs=[-1,1]
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

/** Rectified axes match the optional orthophoto and roof checks. */
class Site {
 c:number;s:number
 constructor(readonly x:number,readonly z:number,angle:number){
  this.c=Math.cos(angle*rad);this.s=Math.sin(angle*rad)
 }
 pt(u:number,d:number):XZ{return [this.x+u*this.c-d*this.s,this.z+u*this.s+d*this.c]}
 local(x:number,z:number):XZ{
  const u=x-this.x,d=z-this.z
  return [u*this.c+d*this.s,d*this.c-u*this.s]
 }
 ring(p:XZ[]){return p.flatMap(([u,d])=>this.pt(u,d))}
 rect(x:number,z:number,w:number,l:number){return this.ring([[x,z],[x+w,z],[x+w,z+l],[x,z+l]])}
 front(k:Kit,u=0,d=0){return k.face(this.pt(u,d),this.pt(u+1,d))}
}
const civic=new Site(-617,-195,4), tower=new Site(447,608,-6.28), bam=new Site(444,473,-8.63)
const park=new Site(631.29,-87.68,41.08), courts=new Site(636.98,48.39,24.62)
const pavilion=new Site(698.37,-136.44,41.08)
const procession=new Site(park.x,park.z,43.83)
const flights=[[ -107.5,-94.4,33],[-77,-63,33],[-47.4,-33.8,34]]
let ground:HeightField|undefined

/** Contradictory tree points within the memorial and the blue court enclosure. */
export function validLandmarkTree([x,z]:readonly number[]){
 if(x<580||x>700||z< -93||z>100)return true
 if((x-park.x)**2+(z-park.z)**2<25)return false
 const [u,d]=courts.local(x,z)
 return Math.abs(u)>44.36||Math.abs(d)>18.43
}

/** Accessible treads are continuous slopes at walking scale, with the solids
 * checked separately by Streets. These surfaces all sit directly on terrain.
 */
export function landmarkFloor(x:number,z:number,referenceY=Infinity):number|undefined{
 if(x>=-635&&x<=-599&&z>=-227&&z<=-206){
  const [u,v]=civic.local(x,z)
  const d=-v-20.87
  if(d>=-5.6&&d<=6.784&&Math.abs(u)<=9.45+.251*Math.max(d,0)){
   const h=23.46-.49555*Math.max(0,d)
   // Low approach from the sides is blocked by the stair cheek, not teleported upward.
   if(h<referenceY+.1)return h
  }
 }
 if(x>530&&x<724&&z> -183&&z< -45){
  if(Math.abs(x-park.x)<14&&Math.abs(z-park.z)<14){
   const [u,v]=park.local(x,z),a=Math.max(Math.abs(u),Math.abs(v))
   if(a<=5.38)return 32.325
   if(a<6.54&&Math.min(Math.abs(u),Math.abs(v))<1.22)return mix(32.325,31.785,(a-5.38)/1.16)
   if(a<=8.51)return 31.785
   if(a<9.4&&Math.min(Math.abs(u),Math.abs(v))<1.22)return mix(31.785,31.33,(a-8.51)/.89)
  }
  const [u,v]=procession.local(x,z)
  if(ground&&Math.abs(v)<15.24)for(const [start,end] of flights){
   if(u>=start&&u<=end)return ground.at(x,z)+.158
  }
  if(Math.abs(x-pavilion.x)<13&&Math.abs(z-pavilion.z)<13){
   const [a,b]=pavilion.local(x,z)
   if(Math.abs(a)<6.25&&b>=6.25&&b<=8.67)return 30.61-.435*Math.max(0,b-7.33)
  }
 }
 if(ground&&x>413&&x<475&&z>457&&z<480){
  const [u,v]=bam.local(x,z),j=Math.round((.44-u)/7.6)
  if(Math.abs(j)<=2&&Math.abs(u-.44+j*7.6)<1.434&&v< -.11&&v> -3.71){
   const h=ground.at(...bam.pt(.44-j*7.6,-2.24))
   const steps=Math.max(3,Math.ceil((14.03-h)/.156))
   return Math.max(h,mix(14.03,h,Math.max(0,-v-.68)/(.299*steps)))
  }
 }
 if(x>430&&x<470&&z>627&&z<646){
  const [u,v]=tower.local(x,z)
  if(Math.abs(u)<5.21&&v>=30.25&&v<=33.12)return 14.96-.355*Math.max(0,v-31.77)
 }
}
function circle(site:Site,u:number,d:number,r:number){
 return Array.from({length:16},(_,j)=>site.pt(u+r*Math.cos(j*pi/8),d+r*Math.sin(j*pi/8))).flat()
}


// Preserve references from the street index. Only append additional upper volumes.
// Rings use the same winding as the building batch, opposite the decorative faces.
export function adjustLandmarks(blocks:Block[]):void{
 if(blocks.some(row=>row[0]===memorial))return
 const initial=blocks.length
 for(let i=0;i<initial;i++){
  const b=blocks[i],id=b[0]
  if(id===theatre){
   b[1]=b[9]?14:12
   b[6]=0
   // Rectify the two street edges of the taller office wing against the main footprint.
   if(b[2]===40.38){
    const r=b[7][0]
    b[7][0]=[140.42,47.82,...r.slice(2,-6),168.45,108.92,149.25,107.81,147.3,106.22]
   }
   continue
  }
  if(!b[9]||![bank,hall,academy,visitor].includes(id))continue
  const tier=(lo:number,hi:number,n:number,r:number[],style=12)=>{
   blocks.push([id,style,lo,hi,n,b[5],0,[r],'',0])
  }
  b[6]=0
  if(id===hall){
   // The source envelope includes the projecting portico, which is open above the stairs.
   b[1]=14;b[3]=23.38;b[4]=1
   // The upper entrance landing is walkable between the columns.
   for(let j=0;j<6;j++)tier(23.42,35.39,1,circle(civic,8.13-j*3.25,-19.48,.568),14)
   tier(19.64,21.93,1,civic.rect(-9.419,-23.43,18.838,3.87),14)
   tier(23.38,37.16,3,civic.ring([[-24.42,-15.48],[24.48,-15.2],[24.48,16.11],[7.43,16.11],
      [7.43,12.56],[-8.4,12.56],[-8.4,15.79],[-24.42,15.79]]),14)
  }else if(id===bank){
   // Highest-return terraces. The central shaft is offset west of the banking hall.
   b[1]=14;b[3]=41.48;b[4]=3
   tier(41.48,83.72,12,tower.ring([[-14.35,-26.1],[-13.19,-26.1],[-13.19,-29.29],[6.62,-29.29],
    [6.62,-14.5],[10.3,-14.5],[10.3,19.4],[14.32,19.4],[14.32,30.3],[-14.35,30.3],
    [-14.35,19.15],[-12.33,19.15],[-12.33,-13.8],[-14.35,-13.8]]))
   tier(83.72,94.66,3,tower.ring([[-9.6,-28.95],[6.38,-28.95],[6.38,-14.33],[8.05,-14.33],[8.05,19.42],
    [14.12,19.42],[14.12,26.04],[4.03,26.04],[4.03,29.6],[-8.75,29.6],[-8.75,26.16],[-10.68,26.16],
    [-10.68,10.3],[-11.58,10.3],[-11.58,-4.3],[-9.6,-4.3]]))
   tier(94.66,101.56,2,tower.ring([[-8.95,-23.7],[.02,-23.7],[.02,-28.8],[6.28,-28.8],[6.28,-14.27],
    [7.81,-14.27],[7.81,19.55],[13.63,19.55],[13.63,25.67],[-8.95,25.67],[-8.95,10.2],
    [-11.48,10.2],[-11.48,-4.22],[-8.95,-4.22]]))
   tier(101.56,131.51,8,tower.ring([[-8.85,-9.92],[3.65,-9.92],[3.65,-3.98],[6.38,-3.98],[6.38,9.54],
    [3.65,9.54],[3.65,15.48],[-8.85,15.48],[-8.85,9.54],[-11.58,9.54],[-11.58,-3.98],[-8.85,-3.98]]))
   tier(131.51,155.57,5,tower.rect(-8.84,-3.46,12.48,12.48),14)
  }else if(id===academy){
   b[1]=12;b[3]=32.29;b[4]=4
   // The stage house and auditorium roofs rise above the Lafayette Avenue foyer.
   tier(32.29,35.35,1,bam.ring([[-12,7.54],[17.34,7.54],[17.34,12.2],[25.64,12.2],[25.64,18.7],
    [17.57,18.7],[17.57,30.51],[5.45,30.51],[5.45,18.51],[-12,18.51]]),14)
   tier(32.29,40.61,2,bam.rect(5.45,34.65,12.31,25.76),14)
   tier(32.29,37.33,1,bam.rect(-27.89,44.55,27.98,15.84),14)
  }else if(id===visitor){b[1]=14;b[3]=36.29;b[4]=1}
 }
 // NYC's footprint layer has no building row for the monument. Add a low solid
 // perimeter for ground collision. Its granite shaft and urn are individual meshes.
 blocks.push([memorial,14,31.24,31.53,1,3208,0,[park.rect(-5.22,-5.22,10.44,10.44)],'Prison Ship Martyrs Monument',1])
 blocks.push([memorial,14,31.51,67.36,1,3208,0,[circle(park,0,0,2.159)],'',0])
 blocks.push([memorial,14,31.45,39.68,1,3208,0,[circle(park,0,0,2.827)],'',0])
}

const face=(f:Front,a:number,b:number,c:number,d:number)=>f.kit.face(f.xz(a,b),f.xz(c,d))
const rectFaces=(f:Front,x:number,z:number,w:number,l:number)=>[
 face(f,x,z+l,x+w,z+l),face(f,x+w,z+l,x+w,z),face(f,x+w,z,x,z),face(f,x,z,x,z+l)
]
function turn(yaw:number,axis:T.Vector3=axisZ,angle=0){
 return new T.Quaternion().setFromAxisAngle(up,yaw).multiply(new T.Quaternion().setFromAxisAngle(axis,angle))
}
function diagonal(f:Front,x:number,y:number,d:number,w:number,h:number,t:number,c:number,angle:number,m:Coating='matte'){
 f.kit.put('box',...f.at(x,y,d),w,h,t,c,m,turn(f.yaw,axisZ,angle))
}
function disk(f:Front,x:number,y:number,d:number,diameter:number,depth:number,c:number,m:Coating='matte'){
 f.kit.put('disc',...f.at(x,y,d),diameter,depth,diameter,c,m,turn(f.yaw,axisX,pi/2))
}

// The sculpted parts lack repeated transforms. Batch them per site and finish,
// with the same world-space shader and shadow passes as the instanced kit.
class Stonework {
 points:number[]=[]
 colors:number[]=[]
 constructor(readonly k:Kit){}
 triangle(a:V,b:V,c:V,color:number){
  this.points.push(...a,...b,...c)
  for(let j=0;j<3;j++)this.colors.push(color>>16,(color>>8)&255,color&255)
 }
 quad(a:V,b:V,c:V,d:V,col:number){this.triangle(a,b,c,col);this.triangle(c,d,a,col)}
 finish(name:string){
  if(!this.points.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
  geo.setAttribute('stoneColor',new T.Uint8BufferAttribute(this.colors,3,true))
  geo.computeVertexNormals();geo.computeBoundingSphere()
  const base=this.k.palette.get('matte')
  const material=new T.ShaderMaterial({
   vertexShader:'attribute vec3 stoneColor;\n'+base.vertexShader.replace('albedo=vec3(1.);','albedo=stoneColor;'),
   fragmentShader:base.fragmentShader,uniforms:base.uniforms,defines:base.defines,side:T.DoubleSide
  })
  const mesh=new T.Mesh(geo,material);mesh.layers.enable(1);mesh.name=name+' stonework';this.k.group.add(mesh)
 }
 // Faceted annular strips for the archivolts, impost course and radial keystones.
 arc(f:Front,x:number,y:number,d:number,r:number,t:number,depth:number,c:number,n=20){
  const point=(j:number,dr:number,dd:number)=>f.at(x+(r+dr)*Math.cos(j*pi/n),y+(r+dr)*Math.sin(j*pi/n),d+dd)
  for(let i=0;i<n;i++){
   const next=i+1
   const a=point(i,0,0),b=point(i,t,0),p=point(next,t,0),q=point(next,0,0)
   this.quad(a,b,p,q,i%2?c:c-0x040404)
   this.quad(a,q,point(next,0,-depth),point(i,0,-depth),c-0x151515)
   this.quad(p,b,point(i,t,-depth),point(next,t,-depth),c)
  }
 }
}
function arcade(s:Stonework,f:Front,x:number,y:number,d:number,w:number,h:number,t:number,c:number,g=0x243137){
 const r=w*.5,top=y+h-r
 // Lower halves of the circular panes are hidden within the glazing below.
 disk(f,x,top,d,w,.079,g,'glass')
 f.box(x,(y+top)/2,d+.012,w,top-y,.084,g,'glass')
 for(const a of signs)f.box(x+a*(r+t/2),(y+top)/2,d+.065,t,top-y,.24,c)
 s.arc(f,x,top,d+.19,r,t,.24,c)
 f.box(x,y-.05,d+.079,w+2*t+.18,.19,.38,c)
}
function railing(f:Front,u:number,y:number,d:number,w:number,h:number,c:number,spacing=.23){
 const n=Math.ceil(w/spacing)
 for(let i=0;i<=n;i++)f.box(u+w*i/n,y+h/2,d,i%10===0?.058:.027,h,.034,c,'metal')
 for(const h1 of [.1,h])f.box(u+w/2,y+h1,d,w,.048,.052,c,'metal')
}
function lamp(f:Front,x:number,d:number,branches=false){
 f.kit.palette.lanterns.push(f.xz(x,d))
 const y=f.h(x,d)
 for(const [bottom,h,w] of [[-.14,.33,.43],[.18,.45,.246],[.58,.27,.16],[.83,2.67,.099],[3.36,.22,.21]])
  f.tube(x,y+bottom,d,w,h,iron,'metal','rod')
 const head=(u:number,b:number)=>{
  f.tube(u,b,d,.31,.09,iron,'metal')
  f.kit.put('ball',...f.at(u,b+.32,d),.37,.6,.37,0xf2deb3,'dusk')
  f.tube(u,b+.53,d,.43,.22,iron,'metal','cone')
  f.tube(u,b+.74,d,.082,.089,iron,'metal')
 }
 head(x,y+3.58)
 if(branches)for(const side of signs){
  f.kit.beam(f.at(x,y+3,d),f.at(x+.55*side,y+3.41,d),.06,iron)
  head(x+.55*side,y+3.39)
 }
}
function clock(f:Front,x:number,y:number,d:number,r:number,hanson=false){
 const c=hanson?0xc8bba1:0xf3f0e4
 disk(f,x,y,d,r*2.19,.22,hanson?bronze:gray)
 disk(f,x,y,d+.13,r*2.09,.14,dark)
 disk(f,x,y,d+.22,r*1.99,.08,c,'dusk')
 if(hanson){
  disk(f,x,y,d+.28,r*1.28,.06,bronze)
  disk(f,x,y,d+.33,r*1.19,.05,c,'dusk')
 }
 for(let i=0;i<60;i++){
  const a=i*pi/30,major=i%5===0
  const dist=r*(major?.816:.952)
  const u=x+Math.sin(a)*dist,v=y+Math.cos(a)*dist
  diagonal(f,u,v,d+.298,(major?.045:.014)*r,r*(major?.25:.055),.045,dark,-a)
  if(major&&hanson){
   for(const j of signs)diagonal(f,u+j*.056*r*Math.cos(a),v-j*.056*r*Math.sin(a),d+.299,.016*r,r*.21,.046,dark,-a)
   diagonal(f,x+.814*r*Math.sin(a+pi/12),y+.814*r*Math.cos(a+pi/12),d+.305,.037*r,r*.366,.045,bronze,-a-pi/12)
  }
 }
 const pivot=d+(hanson?.48:.402)
 f.hands(x,y,pivot,r,dark)
 disk(f,x,y,pivot+.064,r*.127,.074,bronze)
}

type Carve=(main:Kit,close:Kit,sculpt:Stonework,detail:Stonework,blocks:Block[])=>void

export function landmarks(palette:Finishes,terrain:HeightField,blocks:Block[]):T.Group{
 ground=terrain
 const group=new T.Group();group.name='Civic and cultural landmarks'
 const site=(name:string,site:Site,centerY:number,range:number,build:Carve)=>{
  const shell=new Kit(palette,terrain),near=new Kit(palette,terrain)
  const sculpt=new Stonework(shell),detail=new Stonework(near)
  build(shell,near,sculpt,detail,blocks)
  sculpt.finish(name);detail.finish(name)
  const solid=shell.flush(name),fine=near.flush(name+' detail')
  // Position the LOD pivot in the building, keeping all world-space vertices unchanged.
  const lod=new T.LOD()
  lod.position.set(site.x,centerY,site.z);fine.position.copy(lod.position).negate()
  lod.addLevel(fine,0);lod.addLevel(new T.Group(),range*(touch?.72:1),.095)
  solid.add(lod);group.add(solid)
 }
 site('Prison Ship Martyrs Monument',park,44,345,monument)
 site('Fort Greene Park',park,26,385,grounds)
 site('Brooklyn Borough Hall',civic,36,355,boroughHall)
 site('Brooklyn Academy of Music',bam,25,350,music)
 site('Brooklyn Paramount',new Site(153,81,0),27,405,paramount)
 site('One Hanson Place',tower,82,510,hanson)
 return group
}

function monument(main:Kit,k:Kit,s:Stonework,t:Stonework){
 const f=park.front(main),g=park.front(k)
 const grayStone=0xb6b0a6, edge=0xc9c4b8
 // Two square granite plinths on the summit terrace.
 f.box(0,31.28,0,16.83,.72,16.83,grayStone)
 f.box(0,31.71,0,16.98,.15,16.98,edge)
 f.box(0,31.96,0,10.62,.45,10.62,grayStone)
 f.box(0,32.24,0,10.82,.17,10.82,edge)
 for(const q of rectFaces(g,-8.42,-8.42,16.84,16.84)){
  for(let i=0;i<3;i++)q.box(8.42,31.399+i*.15,.74-.31*i,2.38,.176,.41,grayStone)
  for(let i=0;i<4;i++)q.box(8.42,31.814+i*.137,-2.05-.291*i,2.38,.157,.322,grayStone)
  for(let i=1;i<14;i++)q.box(i*16.84/14,31.42,.004,.016,.42,.022,slate)
 }
 // Tapered granite drums, twenty concave flutes around the axis and staggered joints.
 const shaft=(row:number,j:number):V=>{
  const a=j*pi/40,h=row/20
  const r=3.11-.807*h+.078*Math.sin(h*pi)-.096*Math.sin((j%4)*pi/4)
  return f.at(r*Math.sin(a),32.3+34.61*h,r*Math.cos(a))
 }
 const blocks=[0xcfcac1,0xbfbcb2,0xcac6bf,0xc7c4be,0xc6c1b6]
 for(let j=0;j<80;j++)for(let i=0;i<20;i++){
  const key=Math.floor((j+2*(i%2))/4)
  const color=blocks[(i*7+key*11+key*i)%5]
  s.quad(shaft(i,j),shaft(i,j+1),shaft(i+1,j+1),shaft(i+1,j),color)
 }
 for(let i=1;i<20;i++)for(let j=0;j<80;j++){
  const e=(p:V,dy:number):V=>[p[0]+(p[0]-park.x)*.002,p[1]+dy,p[2]+(p[2]-park.z)*.002]
  const a=shaft(i,j),b=shaft(i,j+1)
  t.quad(e(a,-.011),e(b,-.011),e(b,.011),e(a,.011),0x827f77)
 }
 for(const [h,r,len,c] of [[66.8,4.65,.34,grayStone],[67.09,4.87,.13,edge],[67.22,4.96,.21,grayStone],
  [67.42,5.22,.13,edge],[67.52,5.45,.22,grayStone],[67.73,5.78,.24,grayStone],[67.96,6.06,.21,grayStone]]){
   f.tube(0,h,0,r,len,c,'matte','disc')
 }
 f.box(0,68.59,0,6.55,.92,6.55,edge)
 f.box(0,69.1,0,6.61,.14,6.61,grayStone)
 for(const q of rectFaces(g,-3.275,-3.275,6.55,6.55)){
  railing(q,.1,69.15,-.08,6.35,.94,iron,.154)
  // Greek key at the abacus.
  for(let j=0;j<10;j++){
   const x=(j+.5)*.655
   q.box(x,68.6,.018,.63,.56,.035,grayStone)
   q.box(x,68.6,.042,.54,.46,.03,edge)
   q.box(x+.044,68.6,.06,.27,.22,.02,grayStone)
   q.box(x+.082,68.6,.074,.18,.11,.02,edge)
  }
 }
 // Door faces the southwest path.
 f.box(0,33.94,3.01,1.57,3.29,.32,grayStone)
 f.box(0,33.92,3.2,1.13,2.89,.15,0x30342f,'metal')
 g.box(0,33.92,3.29,.99,2.78,.058,0x42695e,'metal')
 for(let i=0;i<3;i++){
  g.box(0,33.11+i*.834,3.338,.79,.72,.05,0x263c36,'metal')
  g.box(0,33.11+i*.834,3.373,.65,.58,.038,0x536f61,'metal')
 }
 g.box(.39,33.6,3.43,.04,.44,.09,gold,'metal')
 // Copper brazier with open X bracing above the observation deck.
 f.tube(0,69.12,0,4.27,.48,0x797d70,'metal','frustum')
 f.tube(0,69.53,0,3.49,.46,oxidized,'metal','frustum')
 f.tube(0,69.97,0,3,.36,oxidized,'metal','frustum')
 const bp=(a:number,y:number,r:number)=>f.at(Math.sin(a)*r,y,Math.cos(a)*r)
 for(let i=0;i<4;i++){
  const a=i*pi/2
  main.beam(bp(a,69.49,1.39),bp(a,73.53,1.8),.223,oxidized,'metal','box')
  for(const j of signs)main.beam(bp(a,70,1.37),bp(a+j*pi/2,73.06,1.59),.124,oxidized,'metal','box')
  k.put('ball',...bp(a,73.59,1.78),.38,.45,.42,0x75968a,'metal')
 }
 for(const [y,d,h,c] of [[72.5,1.25,.38,iron],[72.83,1.84,.34,oxidized],[73.15,2.46,.25,oxidized],
   [73.36,2.94,.23,oxidized],[73.57,3.41,.15,0x36554b],[73.7,3.65,.16,oxidized],
   [73.84,3.51,.24,0x527970],[74.04,3.77,.11,oxidized],[74.14,3.5,.16,0x43675e]]){
  f.tube(0,y,0,d,h,c,'metal','tube')
 }
 main.put('dome',...f.at(0,74.24),3.31,1.53,3.31,oxidized,'metal')
 f.tube(0,74.9,0,.36,.49,oxidized,'metal','cone')
 for(let i=0;i<24;i++){
  const a=i*pi/12
  k.beam(bp(a,74.11,1.78),bp(a,74.4,1.88),.082,0x71998c,'metal','taper')
 }
}

// Make the paved areas follow the same metre-scale terrain samples as walking.
function surface(s:Stonework,f:Front,u:number,v:number,w:number,l:number,c:number,offset=.051){
 const nx=Math.ceil(w/1.8),nz=Math.ceil(l/1.8)
 const p=(a:number,b:number):V=>{
  const x=u+w*a/nx,z=v+l*b/nz
  return f.at(x,f.h(x,z)+offset,z)
 }
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)s.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),c)
}
// Close the gaps between the public sidewalk layer and recessed entrances.
// Pavers are tessellated against the exact same bare-earth field as the navigator.
function paving(t:Stonework,f:Front,u:number,d:number,w:number,l:number){
 const nx=Math.round(w/1.213),nz=Math.max(1,Math.round(l/1.23))
 const pt=(i:number,j:number,h=0)=>{
  const a=u+w*i/nx,b=d+l*j/nz
  return f.at(a,f.h(a,b)+.049+h,b)
 }
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const c=0xb3ada1-0x010101*((i*7+j*3+i*j)%8)
  t.quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),c)
  t.quad(pt(i,j,.003),pt(i,j+1,.003),pt(i+.011,j+1,.003),pt(i+.011,j,.003),0x77736a)
  t.quad(pt(i,j,.003),pt(i,j+.011,.003),pt(i+1,j+.011,.003),pt(i+1,j,.003),0x77736a)
 }
}
function parkBench(f:Front,x:number,d:number){
 const y=f.h(x,d)
 for(const i of signs){
  const u=x+i*.74,h=f.h(u,d)
  f.box(u,(h+y)/2+.17,d,.094,.59+y-h,.47,iron,'metal')
  f.box(u,y+.675,d-.24,.057,.58,.063,iron,'metal')
 }
 for(let i=0;i<5;i++)f.box(x,y+.49,d+(i-2)*.106,2.11,.052,.092,0x827259)
 for(let i=0;i<4;i++)f.box(x,y+.614+i*.121,d-.24,2.11,.105,.055,0x8d785d)
}
function grounds(main:Kit,k:Kit,s:Stonework,t:Stonework){
 const f=park.front(k),stone=0xafa89e
 // Three granitic flights facing the former entrance from Myrtle Avenue.
 const stairs=procession.front(k)
 for(const [start,end,n] of flights){
  for(let i=0;i<n;i++){
   const u=mix(start,end,(i+.5)/n),step=(end-start)/n
   const p=(j:number,edge:number,h=0)=>{
    const v=30.48*(j/18-.5)
    return stairs.at(u+edge*step,stairs.h(u,v)+.158+h,v)
   }
   for(let j=0;j<18;j++){
    const a=p(j,-.5),b=p(j+1,-.5)
    t.quad(a,b,p(j+1,.5),p(j,.5),i%3?0xb7b0a6:0xbab3a9)
    t.quad(p(j,-.5,-.271),p(j+1,-.5,-.271),b,a,0x8c867f)
   }
  }
 }
 // Granite crypt entrance in the central flight, registered to BIN 3388339.
 const crypt=k.face([576.09,-142.13],[574.66,-140.68])
 const mid=crypt.l/2
 crypt.box(mid,23.015,-2.61,2.946,3.963,5.491,stone)
 crypt.box(mid,25.054,-2.61,3.164,.252,5.819,0xc4beb3)
 crypt.box(mid,22.595,.164,1.888,2.849,.17,0x5f5b52)
 crypt.box(mid,22.534,.284,1.643,2.734,.138,0x264038,'metal')
 crypt.box(mid,24.113,.217,2.167,.246,.225,marble)
 for(let i=0;i<7;i++)crypt.box(mid+(i-3)*.213,22.48,.378,.052,2.663,.046,0x657566,'metal')
 for(let i=0;i<4;i++)crypt.box(mid,21.58+i*.614,.388,1.653,.041,.065,0x738573,'metal')
 for(let i=0;i<8;i++)crypt.trim(21.54+i*.437,.149,.016,.029,0x777469)
 // The warm brick borders pick out the axial plan in winter.
 for(const j of signs){
  surface(t,f,-32.35,j*17.96-.62,64.7,1.24,0x986653)
  surface(t,f,-10.63,j*10.8-.62,21.26,1.24,0x9e6a56)
  surface(t,f,j*10.76-.61,-10.24,1.22,20.48,0xa5715d)
  surface(t,f,j*32.16-.55,-32.5,1.1,65,0x986451)
  for(const i of [-24,-14,-5.2,5.2,14,24])parkBench(j===-1?f:face(f,0,0,-1,0),i,-17.05)
  for(const u of [-30,-10,10,30])lamp(f,u,j*17)
 }
 for(const u of [-29.8,-17.73,17.73,29.8])surface(t,f,u-.49,-17.3,.98,34.6,0x9e6952)
 // The eagles use compact faceted silhouettes on fluted pedestals.
 for(const x of signs)for(const z of signs){
  const u=x*17.35,d=z*17.62,h=f.h(u,d)
  const a=face(f,u,d,u+z,d-x),eagle=0x38413d
  a.box(0,h+.225,0,1.69,.573,1.69,gray)
  a.tube(0,h+.41,0,1.336,2.6,marble,'matte','crown')
  a.tube(0,h+2.932,0,1.344,.331,marble,'matte','crown')
  a.box(0,h+.509,.767,.879,.381,.666,marble)
  a.box(0,h+.736,.843,.687,.112,.546,iron)
  for(let j=0;j<8;j++){
   const angle=j*pi/4
   a.tube(.617*Math.sin(angle),h+.557,.617*Math.cos(angle),.118,2.642,gray,'matte','rod')
  }
  k.put('ball',...a.at(0,h+1.226,.893),.565,.906,.496,eagle,'metal')
  k.put('ball',...a.at(.034,h+1.635,1.048),.289,.284,.369,eagle,'metal')
  k.beam(a.at(.041,h+1.664,1.154),a.at(.052,h+1.589,1.322),.126,0x715f42,'metal','taper')
  for(const side of signs){
   k.put('ball',...a.at(.162*side,h+.882,.925),.221,.299,.321,eagle,'metal')
   for(let i=0;i<9;i++){
    const v=.38+.043*i
    k.beam(a.at(.187*side,h+1.062+i*.082,.864),a.at(v*side,h+1.453+i*.132,.704),.133,eagle,'metal','taper')
   }
  }
 }
 // Park house. The open side facing the monument has two fluted columns in antis.
 const house=pavilion.front(main)
 const front=face(house,-6.24,6.25,6.24,6.25)
 paving(t,front,-.3,0,13.08,11.39)
 const near=face(pavilion.front(k),-6.24,6.25,6.24,6.25)
 for(const side of rectFaces(house,-6.24,-6.25,12.48,12.5)){
  side.trim(33,.036,6.44,.18,0xc8c0b4)
  side.trim(35.94,.12,.26,.53,gray)
  side.trim(36.21,.15,.19,.72,marble)
  for(let i=0;i<5;i++)side.box(1.88+i*2.18,33.99,.16,1.02,2.42,.079,dark,'glass')
 }
 house.box(0,36.44,0,13.21,.25,13.21,gray)
 house.box(0,37.39,0,7.36,1.89,7.36,0x9daa9c)
 house.box(0,38.42,0,7.7,.25,7.7,0xbcb8ac)
 for(const q of rectFaces(pavilion.front(k),-3.68,-3.68,7.36,7.36)){
  for(let j=0;j<5;j++){
   const u=(j+.5)*q.l/5
   q.box(u,37.46,.046,1.25,1.01,.14,0x526158)
   for(const side of signs)diagonal(q,u,37.46,.15,1.59,.098,.096,marble,side*.636)
  }
 }
 for(const side of signs){
  front.box(6.24+side*4.68,33.1,.44,3.13,5.93,.95,0xd4cabe)
  front.tube(6.24+side*1.76,30.48,.93,.69,5.54,marble)
  front.box(6.24+side*1.76,35.82,.93,.87,.4,.84,white)
  for(let i=0;i<12;i++){
   const a=i*pi/6
   near.tube(6.24+side*1.76+.345*Math.cos(a),30.47,.93+.345*Math.sin(a),.054,5.22,white,'matte','rod')
  }
 }
 front.box(6.24,33.12,.28,6.35,5.85,.18,0x998f7f)
 front.box(6.24,32.4,.41,1.8,3.94,.15,0x322e29)
 front.box(6.24,36.13,.62,12.71,.72,2.36,marble)
 for(const u of [1.55,10.93]){
  near.box(u,33.54,.951,.94,1.457,.082,0x8b7d65)
  near.box(u,33.54,1.01,.806,1.328,.07,0x645944)
  near.box(u,33.54,1.062,.584,.063,.042,0xb2a489)
 }
 for(let i=0;i<9;i++)for(const u of [1.55,10.93])near.box(u,30.85+i*.559,.936,3.08,.016,.051,0xa9a396)
 for(let j=0;j<23;j++)near.box((j+.5)*12.48/23,36.58,.64,.276,.228,.535,white)
 k.text(near,6.24,36.17,1.827,4.5,.412,'FORT GREENE PARK','#765f42',null,'500 119px Georgia',4)
 for(const j of signs){
  near.box(6.24+j*.408,32.343,.512,.797,3.559,.069,0x41362b)
  near.box(6.24+j*.408,32.68,.562,.689,2.399,.042,0x283129,'glass')
  near.box(6.24+j*.124,31.561,.616,.046,.587,.056,gold,'metal')
 }
 
 for(let j=0;j<4;j++)front.box(6.24,30.39-j*.154,1.18+j*.354,12.64,.22,.58,gray)
 // Six courts aligned to planimetrics. The color change and net line are visible in the 2024 mosaic.
 const c=courts.front(k)
 surface(t,c,-44.15,-18.41,88.3,36.82,0x75836c,.064)
 for(let j=0;j<6;j++){
  const x=(j-2.5)*14.6
  surface(t,c,x-5.49,-11.89,10.98,23.78,0x516b7d,.087)
  const stripe=(a:number,b:number,u:number,v:number)=>{
   const n=Math.ceil(Math.hypot(u-a,v-b)/2)
   for(let m=0;m<n;m++){
    const p=(i:number):V=>{const w=x+mix(a,u,i/n),d=mix(b,v,i/n);return c.at(w,c.h(w,d)+.104,d)}
    k.beam(p(m),p(m+1),.045,white,'road','box')
   }
  }
  for(const side of signs){
   const w=side*5.49
   stripe(w,-11.89,w,11.89);stripe(side*4.115,-11.89,side*4.115,11.89)
   stripe(-5.49,side*11.89,5.49,side*11.89);stripe(-4.115,side*6.4,4.115,side*6.4)
   c.tube(x+w*1.17,c.h(x+w*1.17),0,.085,1.15,iron,'metal','rod')
  }
  stripe(0,-6.4,0,6.4)
  const h=c.h(x)
  for(let i=0;i<10;i++)c.box(x,h+.17+i*.094,0,12.85,.027,.028,dark)
  c.box(x,h+1.085,0,12.93,.056,.04,white)
 }
 for(const q of rectFaces(c,-44.36,-18.43,88.72,36.86)){
  const n=Math.round(q.l/3.2)
  for(let j=0;j<n;j++){
   const x=q.l*j/n,v=q.l*(j+1)/n
   q.tube(x,q.h(x)-.1,0,.079,3.25,0x324b42,'metal','rod')
   for(let i=0;i<2;i++)k.beam(q.at(x,q.h(x)+3.11-1.51*i),q.at(v,q.h(v)+3.11-1.51*i),.047,0x314a41)
  }
 }
}

function boroughHall(main:Kit,k:Kit,s:Stonework,t:Stonework){
 const base=civic.front(main),close=civic.front(k)
 // The principal entrance and its 6-column Ionic porch face Columbus Park.
 const front=face(base,24.5,-15.22,-24.43,-15.48)
 const wing=(q:Front,n:number,north=false,doors=false)=>{
  const r=k.face(q.a,q.b),span=q.l/(n+.7)
  q.trim(27.47,.04,19.51,.21,marble)
  q.trim(21.05,.07,4.29,.32,0xb9b4ac)
  for(const [y,h,d,c] of [[23.43,.31,.36,white],[27.52,.21,.28,white],[27.79,.09,.16,gray],
     [35.41,.26,.29,white],[36.39,.34,.47,marble],[36.67,.17,.59,white],[37.17,.72,.45,slate]]){
   q.trim(y,d/2,h,d+.21,c)
  }
  for(let i=0;i<n;i++){
   const u=span*(i+.85)
   // The two main floors, attic and lower plinth have different opening proportions.
   for(const [j,y,h,w] of [[0,21.48,1.93,1.24],[1,25.46,2.92,1.31],[2,30.75,3.56,1.39],[3,34.32,.94,1.22]]){
    if(north&&i>=5&&i<=9&&j===0)continue
    const door=doors&&Math.abs(i-(n-1)/2)<=1&&j===(north?1:0)
    const height=door?3.64:h,center=door?(north?25.2:20.98):y
    q.box(u,center,.236,w+.17,height+.15,.115,gray)
    q.box(u,center,.304,w,height,.069,0x333736)
    q.box(u,center,.348,w-.15,height-.15,.04,0x253138,'glass')
    r.box(u,y-h/2-.066,.31,w+.48,.116,.376,white)
    if(j===2||door){
     r.box(u,y+h/2+.2,.32,w+.49,.31,.35,0xb7b1a6)
     r.box(u,y+h/2+.37,.37,w+.68,.127,.51,white)
    }
    const rows=Math.round(h/.57)
    for(let j=1;j<rows;j++)r.box(u,center+(j/rows-.5)*height,.388,w-.11,j===rows/2?.052:.026,.048,iron)
    for(let j=1;j<4;j++)r.box(u+(j/4-.5)*(w-.11),center,.39,j===2?.051:.025,height-.09,.038,iron)
    if(door){
     r.box(u,center-.54,.412,w,2.5,.13,bronze,'metal')
     for(const side of signs)r.box(u+.28*side,center-.45,.5,.43,2.13,.05,0x28251e)
    }
   }
  }
  for(let y=19.63;y<35.35;y+=.56)r.trim(y,.157,.011,.018,0x948f85)
  for(const u of [.54,q.l-.54])r.box(u,29.52,.216,.58,11.85,.19,0xd0cbbf)
 }
 wing(front,15,true,true)
 wing(face(base,-24.42,-15.46,-24.42,15.79),9)
 wing(face(base,24.48,16.11,24.48,-15.21),9)
 wing(face(base,-24.42,15.79,-8.4,15.79),5)
 wing(face(base,7.43,16.11,24.48,16.11),5)
 wing(face(base,-8.4,12.56,7.43,12.56),5,false,true)
 for(const q of [face(base,-8.4,15.79,-8.4,12.56),face(base,7.43,12.56,7.43,16.11)])q.trim(28,.03,18.57,.17,marble)
 const p=face(base,9.15,-19.72,-9.15,-19.72),q=k.face(p.a,p.b)
 p.box(9.15,21.32,-2.1,18.35,4.22,4.63,0xbfb8ae)
 p.box(9.15,23.35,-1.61,18.83,.26,5.66,white)
 for(let i=0;i<20;i++){
  const depth=1.15+(i+.5)*.337,y=23.46-(i+1)*.167
  p.box(9.15,(y+19.72)/2,depth,18.93+i*.17,y-19.72,.357,i%3?0xb7b0a6:0xbeb8b0)
  q.box(9.15,y-.023,depth+.176,18.968+i*.17,.05,.036,0xdad4c9)
 }
 for(const side of signs){
  const rail=(v:number,dy:number)=>q.at(9.15+side*(9.29+v*1.76),24.26-3.27*v+dy,1.24+v*6.48)
  k.beam(rail(0,0),rail(1,0),.049,iron)
  for(let i=0;i<=10;i++)k.beam(rail(i/10,-.98),rail(i/10,.007),.038,iron)
 }
 for(let i=0;i<6;i++){
  const u=1.02+i*3.25
  p.box(u,23.56,-.24,1.75,.21,1.69,gray)
  for(const [bottom,d,h,c] of [[23.66,1.7,.16,white],[23.82,1.45,.12,marble],[23.94,1.57,.12,white],
   [24.06,1.22,10.93,marble],[34.96,1.38,.18,white],[35.14,1.53,.34,white]]){
   p.tube(u,bottom,-.24,d,h,c)
  }
  p.box(u,35.5,-.24,1.93,.19,1.72,white)
  for(let j=0;j<20;j++){
   const a=j*pi/10
   q.tube(u+.604*Math.sin(a),24.04,-.24+.604*Math.cos(a),.09,10.96,white,'matte','rod')
  }
  for(const side of signs){
   k.put('ring',...q.at(u+side*.66,35.17,.46),.582,.582,1.36,white,'matte',q.yaw)
   disk(q,u+side*.66,35.17,.499,.232,.1,0xc5bbac)
  }
 }
 p.trim(35.97,-1.73,.79,5.5,marble)
 p.trim(36.47,-1.73,.22,5.72,white)
 p.trim(36.79,-1.73,.45,5.94,marble)
 p.trim(37.054,-1.73,.111,6.18,white)
 for(let i=0;i<48;i++)q.box(.14+i*.383,36.76,1.265,.168,.22,.24,white)
 s.triangle(p.at(-.48,37.1,1.03),p.at(18.78,37.1,1.03),p.at(9.15,39.78,1.03),marble)
 for(const side of signs){
  const u=9.15+side*9.89
  s.quad(p.at(u,37.05,1.25),p.at(9.15,39.87,1.25),p.at(9.15,39.87,-6.1),p.at(u,37.05,-6.1),0x89847b)
  for(const [y,d,h,c] of [[38.18,1.1,.12,gray],[38.37,1.21,.17,white],[38.64,1.17,.157,marble],[38.81,1.26,.097,slate]]){
   diagonal(p,9.15+side*4.95,y,d,10.54,h,.44,c,-side*.278)
  }
 }
 // Sloping stainless roof pitches with two rows of skylights and lead gutters.
 for(const side of signs){
  const x=12.5*side
  s.quad(base.at(x-12.5,37.14,-15.1),base.at(x-12.5,39.82,0),base.at(x+12.5,39.82,0),base.at(x+12.5,37.14,-15.1),0x817f79)
  s.quad(base.at(x-12.5,39.82,0),base.at(x-12.5,37.17,12.54),base.at(x+12.5,37.17,12.54),base.at(x+12.5,39.82,0),0x8c8a82)
  s.triangle(base.at(x+12.5*side,37.15,-15.11),base.at(x+12.5*side,37.15,12.58),base.at(x+12.5*side,39.83,0),0x817c76)
  for(const u of [5.92,17.74]){
   const w=u<10?2.46:6.13
   const v=8.2*side
   const pt=(j:number,h:number)=>base.at(j,39.95-Math.abs(v)*(side>0?.21:.178)+h,v)
   for(const b of signs){
    const x1=u*b
    k.put('box',...pt(x1,.1),w,.17,4.9,0x536169,'glass',turn(base.yaw,axisX,side>0?.208:-.175))
    for(let j=0;j<8;j++)k.put('box',...pt(x1+w*(j/7-.5),.23),.048,.092,5.1,gray,'metal',turn(base.yaw,axisX,side>0?.208:-.175))
   }
  }
 }
 // Lantern, belfry, clock stage and its gilded crowning figure.
 const drum=civic.front(main,-.19,.91),df=civic.front(k,-.19,.91)
 for(const [h,l,w,c] of [[41.74,4.65,9.41,marble],[44.13,.41,10.04,white],[44.73,.95,9.49,marble],[45.27,.25,9.86,white]]){
  drum.box(0,h,0,w,l,w,c)
 }
 drum.tube(0,45.26,0,7.77,1.52,marble,'matte','crown')
 drum.tube(0,46.59,0,8.21,.37,white,'matte','crown')
 drum.tube(0,47,0,2.47,2.5,bronze,'metal','frustum')
 drum.tube(0,46.91,0,3.04,.35,dark,'metal')
 drum.tube(0,49.44,0,.37,2.79,iron,'metal')
 for(let i=0;i<8;i++){
  const a=i*pi/4
  const x=Math.sin(a),z=Math.cos(a)
  const corner=(j:number)=>drum.xz(3.36*x+j*1.39*z,3.36*z-j*1.39*x)
  const panel=main.face(corner(-1),corner(1)),u=panel.l/2
  const lantern=k.face(panel.a,panel.b)
  panel.tube(0,46.79,0,.51,5.97,marble)
  lantern.tube(0,46.81,0,.76,.34,white)
  lantern.tube(0,52.15,0,.76,.52,white)
  for(const side of signs)panel.box(u+side*.99,49.8,-.23,.47,5.97,.57,marble)
  panel.box(u,52.43,-.23,2.86,1.01,.75,marble)
  t.arc(lantern,u,50.96,.125,.78,.46,.54,white,12)
  if(i%2===0){
   panel.box(u,55.31,-.07,3.18,3.24,.75,marble)
   clock(lantern,u,55.43,.41,1.111)
  }
  lantern.tube(0,57.14,0,.33,.61,white)
  k.put('ball',...lantern.at(0,57.88,0),.49,.66,.49,white)
 }
 for(const [h,w,l,c] of [[52.58,8.36,.49,white],[53.05,7.8,.37,gray],[53.41,7.99,.38,white],[53.76,7.21,3.15,marble],
   [56.76,7.74,.32,white],[57.02,7.39,.31,gray],[57.27,7.51,.22,white]]){
  const quat=turn(drum.yaw+pi/8)
  main.put('crown',...drum.at(0,h+l*.5),w,l,w,c,'matte',quat)
 }
 main.put('dome',...drum.at(0,57.37),6.8,6.74,6.8,0x496b60,'metal')
 for(let j=0;j<12;j++){
  const a=j*pi/6
  const pt=(i:number)=>df.at(3.422*Math.cos(a)*Math.cos(i*.21),57.36+3.398*Math.sin(i*.21),3.422*Math.sin(a)*Math.cos(i*.21))
  for(let i=0;i<7;i++)k.beam(pt(i),pt(i+1),.084,0x719584)
 }
 drum.tube(0,60.61,0,1.5,.36,bronze,'metal')
 drum.tube(0,60.94,0,1.17,.33,dark,'metal')
 const gild=0xe0ac44
 drum.tube(0,61.2,0,1.12,2.18,gild,'metal','taper')
 main.put('ball',...drum.at(0,63.61),.88,1.69,.74,gild,'metal',drum.yaw)
 main.put('ball',...drum.at(0,64.72),.56,.74,.56,gild,'metal')
 for(const j of signs){
  main.beam(drum.at(j*.28,64.12),drum.at(j*.61,63.33,.03),.21,gild)
  main.beam(drum.at(j*.61,63.33,.03),drum.at(j*.91,63.65-j*.36,-.12),.154,gild)
 }
 k.beam(df.at(-.91,63.36,-.12),df.at(-1.21,62.2,-.12),.045,gild)
 k.beam(df.at(.91,63.45,-.12),df.at(.91,64.52,-.12),.044,gild)
 for(const side of signs){
  const garden=face(close,side*10,-21,side*23.81,-21)
  railing(garden,0,garden.h(0),0,garden.l,1.03,iron,.174)
  for(let j=0;j<13;j++){
   const h=garden.h(j+1,-side)
   k.put('hedge',...garden.at(j+.82,h+.44,side),1.48,.87+.22*(j%2),1.67,0x505d3b,'foliage')
  }
  lamp(close,side*12.24,-25.62,true)
 }
}

// The restored Lafayette Avenue elevation of BAM's Peter Jay Sharp Building.
function music(main:Kit,k:Kit,s:Stonework,t:Stonework){
 const front=main.face([471.16,468.74],[417.66,476.87])
 const q=k.face(front.a,front.b),center=q.l*.5
 const limestone=0xcfc7b4, glaze=0x1a423e,terra=0x994832,celadon=0x619380
 const sides=[main.face([417.66,476.87],[424.67,537.21]),main.face([480.28,528.75],[471.16,468.74])]
 const cornice=(f:Front)=>{
  const a=k.face(f.a,f.b)
  for(const [y,h,d,c] of [[14.3,.25,.18,cream],[14.56,.12,.28,gray],[14.73,.13,.32,marble],
    [18.69,.2,.3,cream],[18.9,.13,.42,slate],[19.08,.22,.38,cream],[19.31,.12,.37,celadon],
    [19.45,.11,.31,white],[19.66,.1,.28,buff],[31.73,.23,.34,buff],[32.02,.22,.42,cream],
    [32.31,.27,.45,bronze],[32.55,.21,.72,white],[32.76,.17,.64,glaze],[32.9,.15,.71,cream],
    [33.28,.67,.52,terra],[33.64,.13,.62,white]]){
   f.trim(y,d*.5,h,d+.2,c)
  }
  const supports=Math.round(f.l/.71)
  for(let i=0;i<supports;i++){
   const x=(i+.5)*f.l/supports
   a.box(x,32.36,.602,.27,.284,.387,bronze)
   a.box(x,32.72,.767,.188,.127,.055,terra)
   a.box(x,19.056,.49,.175,.19,.084,0xb48249)
  }
  for(let j=0;j<=Math.round(f.l/2.94);j++){
   const x=f.l*j/Math.round(f.l/2.94)
   a.box(x,33.29,.53,j%2===0?.49:.18,.71,.42,cream)
   if(j%2===0){
    a.box(x,33.31,.751,.349,.53,.054,terra)
    for(const side of signs)diagonal(a,x+side*.13,33.85,.39,.118,.56,.26,0xc08c4f,-side*.43)
   }
  }
 }
 front.trim(22.44,.038,19.84,.199,limestone)
 front.trim(13.23,.074,2.34,.26,0xb2a896)
 cornice(front)
 // Limestone trim around a pale brick field. Break its courses at the water table.
 for(let j=0;j<72;j++)q.trim(19.88+.15*j,.143,.012,.015,0xaca695)
 paving(t,q,-.525,.001,q.l+.99,6.47)
 const entry=14.03,spacing=7.6
 for(let j=-2;j<=2;j++){
  const x=center+j*spacing
  arcade(s,front,x,20.08,.234,4.91,9.34,.39,cream,0x163c41)
  t.arc(q,x,26.965,.5,2.75,.21,.167,0xb39270)
  t.arc(q,x,26.965,.525,2.95,.098,.109,cream)
  for(const side of signs){
   q.box(x+side*2.922,23.41,.46,.158,7.16,.186,0xb19470)
   for(let i=0;i<21;i++)q.box(x+side*2.85,20.15+i*.325,.59,.206,.181,.181,marble)
  }
  for(let i=0;i<29;i++){
   const a=(i+.5)*pi/29
   diagonal(q,x+2.88*Math.cos(a),26.96+2.88*Math.sin(a),.59,.166,.203,.173,marble,a)
  }
  q.box(x,30.07,.464,.33,.44,.37,0xad9068)
  q.box(x,19.998,.41,5.98,.36,.39,cream)
  // Patinated mullions and stained-glass rosettes.
  for(let i=-3;i<=3;i++)q.box(x+i*.659,22.64,.321,.067,5.06,.093,glaze,'metal')
  for(let i=0;i<4;i++)q.box(x,21.22+i*1.34,.348,4.96,.088,.1,glaze,'metal')
  const cy=26.52
  for(const [r,w,c] of [[2.05,.067,glaze],[1.78,.09,glaze],[1.13,.091,glaze],[.51,.058,0xb6965f]]){
   const n=26
   for(let i=0;i<n;i++){
    const a=i*2*pi/n
    diagonal(q,x+r*Math.sin(a),cy+r*Math.cos(a),.354,r*2*pi/n+.036,w,.08,c,-a,'metal')
   }
  }
  for(let i=0;i<12;i++){
   const a=i*pi/6
   diagonal(q,x+1.263*Math.sin(a),cy+1.263*Math.cos(a),.367,.072,1.525,.09,glaze,-a,'metal')
   diagonal(q,x+.82*Math.sin(a),cy+.82*Math.cos(a),.416,.177,.223,.067,0x81998c,-a+.785)
  }
  q.box(x,16.08,.26,3.37,4.21,.32,0xad9979)
  q.box(x,16.06,.454,2.83,4.15,.064,0x3c3027)
  for(const sign of signs){
   q.box(x+sign*.67,15.75,.509,1.26,3.37,.067,bronze,'metal')
   q.box(x+sign*.67,15.94,.565,1.03,2.43,.052,0x141917,'glass')
   q.box(x+sign*.156,15.11,.63,.043,.616,.073,gold,'metal')
   q.box(x+sign*1.48,16.12,.47,.218,4.01,.29,cream)
   q.box(x+sign*1.416,14.22,1.27,.21,.62,2.16,gray)
  }
  q.box(x,17.81,.52,2.64,.39,.076,0x956d3d,'metal')
  q.box(x,18.141,.515,3.44,.198,.34,cream)
  q.box(x,18.036,.678,2.56,.038,.198,0xf7cd89,'lit')
  const far=q.h(x,2.1),steps=Math.max(3,Math.ceil((entry-far)/.156))
  for(let i=0;i<steps;i++){
   const y=mix(entry,far,i/steps)
   q.box(x,y-.128,.55+i*.299,2.753,.252,.358,i<4?0x9e866d:gray)
  }
  for(const side of signs){
   k.beam(q.at(x+side*1.19,14.95,.61),q.at(x+side*1.19,far+.94,.55+steps*.299),.051,bronze)
   k.beam(q.at(x+side*1.19,far+.94,.55+steps*.299),q.at(x+side*1.19,far,.55+steps*.299),.049,bronze)
  }
 }
 k.text(q,center,31.15,.193,19.45,1.023,'THE BROOKLYN ACADEMY OF MUSIC','#302e29',null,'500 119px Georgia',4)
 for(const side of signs){
  k.text(q,center+side*15.22,31.15,.196,2.41,.997,side===1?'1907':'1859','#302e29',null,'500 110px Georgia',5)
  k.text(q,center+side*23.2,15.78,.199,5.21,.532,'PETER JAY SHARP BUILDING','#31332e',null,'600 100px Arial',7)
 }
 // Gently sagging laminated glass, steel arms and continuous narrow edge detail.
 for(let j=0;j<5;j++){
  const start=center+(j-2.5)*7.97
  const y=(a:number)=>18.55-.64*Math.sin(pi*a)
  for(let i=0;i<12;i++){
   const a=i/12,b=(i+1)/12,h=y(b)-y(a)
   diagonal(q,start+7.97*(a+b)/2,(y(a)+y(b))/2,2.63,Math.hypot(7.97/12,h)+.016,.074,5.28,0x607c79,Math.atan2(h,7.97/12),'glass')
   k.beam(q.at(start+a*7.97,y(a),5.27),q.at(start+b*7.97,y(b),5.27),.068,0x969f98)
  }
  for(const side of signs){
   const u=start+3.985+side*3.95
   k.beam(q.at(u,15.43,.126),q.at(u,18.39,4.58),.158,slate)
   k.beam(q.at(u,18.41,.17),q.at(u,18.41,5.28),.108,slate)
  }
 }
 for(let j=0;j<2;j++){
  const side=sides[j],section=j===0?face(side,0,0,15.76,0):face(side,side.l-15.76,0,side.l,0)
  const a=k.face(section.a,section.b)
  section.trim(22.2,.083,20.29,.24,limestone)
  cornice(section)
  arcade(s,section,7.88,19.95,.29,4.08,9.41,.42,cream)
  for(const x of [6.29,9.47]){
   a.tube(x,19.83,.647,.55,5.9,cream)
   a.box(x,25.45,.714,.78,.42,.728,white)
  }
  section.box(7.88,25.89,.59,4.28,.56,.88,marble)
  section.box(7.88,15.41,.31,3.15,4.96,.34,cream)
  section.box(7.88,15.23,.522,2.49,4.53,.21,0x382f2b)
  k.text(a,7.88,31.14,.298,4.01,.941,j===0?'OPERA':'MUSIC','#302e29',null,'500 118px Georgia',7)
  const yz=j===0?15.74:0, back=face(side,yz,0,yz+side.l-15.74,0)
  back.trim(22.73,.026,19.36,.179,0xb8af9c)
  back.trim(31.94,.163,.54,.41,gray)
  for(let i=0;i<10;i++){
   const x=(i+.5)*back.l/10
   back.box(x,23.17,.12,3.39,9.13,.21,0xa99d88)
   back.box(x,23.07,.226,3.08,8.74,.153,limestone)
   for(const m of signs)back.box(x+m*.591,29.58,.188,.912,2.52,.134,0x283435,'glass')
   back.box(x,15.31,.196,2.47,4.45,.139,0x675e50)
  }
 }
 // Raised skylights, plenum runs and exhausts over the two auditorium wings.
 const deck=bam.front(main)
 for(const x of [-17,-8]){
  deck.box(x,37.85,53,6.1,.99,11.7,slate)
  deck.box(x,38.38,53,5.48,.13,11.21,0x5c6767,'glass')
 }
 for(const z of [21,29]){
  deck.box(-10.5,33.93,z,14.43,3.35,3.81,0xc3bdb0)
  for(let i=0;i<3;i++)deck.tube(-15+i*1.32,35.63,z,1.16,.26,iron,'metal','tube')
 }
}

// The Flatbush / DeKalb corner belongs to Long Island University's own larger BIN.
function paramount(main:Kit,k:Kit,s:Stonework,t:Stonework){
 const west=main.face([140.42,47.82],[147.3,106.22]),south=main.face([149.25,107.81],[168.45,108.92])
 const corner=main.face(west.b,south.a),hall=main.face(south.b,[208.88,110.17])
 const tan=0xb49a7d, brick=0xa99076, light=0xc9b298,glass=0x223239, navy=0x192239
 for(const f of [west,corner,south]){
  const q=k.face(f.a,f.b), n=f===west?21:f===south?7:1
  const pitch=f.l/n
  f.trim(30.43,.083,42.16,.28,tan)
  f.trim(51.56,.085,.18,.58,light)
  f.trim(15.36,.14,10.02,.43,0xa6917a)
  // Deep brick piers and pairs of sash windows above the two-story lobby.
  for(let i=0;i<n;i++){
   const u=(i+.5)*pitch
   if(i>0&&i%2===1){
    f.box(i*pitch,35.94,.286,.315,32.22,.32,0xbca286)
    q.box(i*pitch-.13,35.94,.445,.048,32.25,.058,0xcbb79d)
   }
   for(let j=0;j<8;j++){
    const y=22.62+j*3.691
    f.box(u,y,.252,1.54,2.18,.157,0x453f37)
    f.box(u,y,.354,1.37,1.96,.067,glass,'glass')
    q.box(u,y+.12,.399,1.417,.074,.042,iron,'metal')
    q.box(u,y-1.121,.36,1.723,.12,.31,light)
    if((i*23+j*47)%19<3){
     q.box(u+.099,y-.761,.613,.871,.409,.587,0xb6b2a9,'metal')
     q.box(u+.099,y-.761,.918,.706,.312,.041,slate)
     for(let a=0;a<4;a++)q.box(u+.099,y-.89+.084*a,.954,.711,.024,.04,0xa7a598)
    }
   }
  }
  for(let i=0;i<n;i++){
   const u=(i+.5)*pitch
   f.box(u,18.914,.417,pitch-.847,1.773,.217,0x1e2423)
   f.box(u,18.921,.546,pitch-1.025,1.566,.086,glass,'glass')
  }
  if(f!==corner)for(let y=16.85;y<51.4;y+=.59)q.trim(y,.225,.014,.022,0x857461)
  for(let y=10.14;y<16.28;y+=.515)q.trim(y,.361,.014,.023,0x706258)
 }
 main.pole(149.02,51.49,106.08,.104,11.61,0x908e86)
 const side=k.face(hall.a,hall.b)
 hall.trim(25.32,.034,30.17,.24,tan)
 hall.trim(39.97,.126,.43,.43,light)
 hall.trim(10.94,.11,4.52,.47,0x908174)
 for(let i=0;i<9;i++){
  const u=(i+.5)*hall.l/9
  hall.box(u,25.09,.23,.49,28.22,.379,0xbda286)
  side.box(u,26.46,.446,.174,20.69,.125,brick)
  if(i%3!==1)side.box(u,29.43,.52,1.824,.86,.107,0x625e58)
  if(i%2===1){
   side.box(u,11.48,.432,2.27,3.3,.23,0x454641)
   side.box(u,11.46,.574,.055,3.32,.072,light)
  }
 }
 // Recessed portals, brass handles and the theatre's low ticket window.
 const lobby=(f:Front,start:number,end:number,n:number,base:number)=>{
  const pitch=(end-start)/n
  f.box((start+end)/2,base+1.863,.462,end-start+.25,3.915,.212,bronze,'metal')
  for(let i=0;i<n;i++){
   const u=start+pitch*(i+.5)
   f.box(u,base+1.865,.596,pitch-.11,3.793,.145,glass,'glass')
   f.box(u,base+.229,.686,pitch-.044,.386,.088,0x78603f,'metal')
   f.box(u,base+3.07,.729,pitch+.009,.084,.074,0xa08658,'metal')
   f.box(u+pitch*.5-.042,base+1.925,.718,.079,3.843,.09,0xb08a52,'metal')
   f.box(u+(i%2?1:-1)*.277,base+1.364,.804,.053,.781,.066,gold,'metal')
  }
 }
 const w=k.face(west.a,west.b),d=k.face(south.a,south.b)
 paving(t,w,-.1,.02,w.l+.47,4.89)
 lobby(w,w.l-17.02,w.l-6.68,8,11.04)
 lobby(d,.73,7.13,5,10.65)
 w.box(w.l-11.85,14.26,.821,10.21,.79,.163,0x2c2d2f)
 k.text(w,w.l-11.85,14.27,.916,8.18,.52,'BROOKLYN PARAMOUNT','#e1bf77',null,'500 115px Georgia',6)
 for(let i=0;i<3;i++){
  const u=11.12+i*3.037
  d.box(u,12.53,.53,2.282,3.66,.226,bronze)
  d.box(u,12.52,.679,2.041,3.377,.116,0x29293a,'glass')
 }
 const booth=w.l-3.38
 w.box(booth,12.93,.54,3.41,4.23,.28,0x867355)
 w.box(booth,12.88,.717,2.96,1.91,.172,0x182628,'glass')
 w.box(booth,11.903,.914,3.29,.118,.711,bronze,'metal')
 w.box(booth,14.158,.777,3.09,.615,.139,navy)
 k.text(w,booth,14.158,.856,2.57,.417,'TICKETS','#ecd9ab',null,'600 112px Georgia',12)
 // University frontage and the canopy farther north, separated from the venue.
 for(let i=0;i<6;i++){
  const x=3.2+i*6.02
  w.box(x,15.58,.424,4.741,8.47,.226,0x242623)
  w.box(x,15.58,.555,4.546,8.29,.078,0x29343b,'glass')
  for(let j=1;j<4;j++)w.box(x+(j-2)*1.13,15.59,.633,.072,8.3,.094,iron,'metal')
  for(const y of [14.714,17.44])w.box(x,y,.625,4.648,.119,.121,iron,'metal')
 }
 lobby(w,14.121,24.5,8,11.21)
 w.box(19.3,15.8,2.01,14.39,.195,3.8,0x707973,'metal')
 w.box(19.3,16,3.974,14.521,.512,.239,0x273434,'metal')
 k.text(w,19.3,16.03,4.116,13.86,.832,'LONG ISLAND UNIVERSITY','#e4dfca',null,'500 116px Georgia',5)
 for(let i=0;i<4;i++){
  const u=12.11+i*4.8
  k.beam(w.at(u,16.1,3.94),w.at(u,18.74,.27),.049,iron)
  w.box(u,20.28,.93,.021,2.31,1.46,i%2===0?0x124679:navy)
  const flag=face(w,u,.211,u,1.643),reverse=face(w,u,1.643,u,.211)
  for(const side of [flag,reverse])k.text(side,.711,20.52,.026,1.39,.711,'LIU','#faf7ea',null,'900 134px Arial')
 }
 // Continuous wrap-around canopy with a chamfered, illuminated central sign.
 const L=w.l,A=w.xz(L-20.4,3.85),B=w.xz(L-1.61,3.85),C=d.xz(1.44,3.85),D=d.xz(18.49,3.85)
 w.box(L-10.995,14.92,1.81,18.83,.294,4.12,bronze,'metal')
 d.box(9.96,14.92,1.9,17.08,.294,4,bronze,'metal')
 const marquees=[k.face(A,B),k.face(B,C),k.face(C,D),k.face(w.xz(L-20.4),A),k.face(D,d.xz(18.49))]
 const head=marquees[1]
 const vertex=(v:XZ,y:number):V=>[v[0],y,v[1]]
 const canopy=[B,C,d.xz(1.44),d.a,w.b,w.xz(L-1.61)]
 for(let i=1;i<canopy.length-1;i++){
  t.triangle(vertex(B,14.763),vertex(canopy[i],14.763),vertex(canopy[i+1],14.763),0x705639)
  t.triangle(vertex(B,16.327),vertex(canopy[i],16.327),vertex(canopy[i+1],16.327),0x564633)
 }
 for(const f of marquees){
  f.trim(15.547,-.08,1.636,.297,navy)
  for(const [y,h,c] of [[14.746,.139,gold],[14.97,.092,0xc7a364],[16.167,.089,gold],[16.394,.163,0xca9c52]]){
   f.trim(y,.083,h,.298,c,'metal')
  }
  for(let i=0;i<f.l;i+=.222){
   for(const y of [14.865,16.283])f.box(i,y,.156,.073,.081,.091,0xfbd897,'lit')
   if(f===head)continue
   if(f.l>6)for(let j=0;j<4;j++)f.box(i,14.729,-.44-j*.786,.081,.083,.074,0xfed98f,'lit')
  }
  if(f.l>6&&f!==head){
   // Use a permanent venue name, never a fabricated show listing.
   k.text(f,f.l*.5,15.549,.094,12.6,.68,'BROOKLYN  PARAMOUNT','#edce8c',null,'500 105px Georgia',19)
  }
 }
 const x=head.l/2
 k.text(head,x,15.563,.1,head.l-.205,.953,'BROOKLYN PARAMOUNT','#f2cf83',null,'600 123px Georgia',5)
 // Fluted gilt fan, round central medallion and scrolling side leaves.
 for(let i=-14;i<=14;i++){
  const n=Math.abs(i)/14,h=.207+1.39*(1-n)
  const u=x+i*(head.l-.33)/29
  head.box(u,16.404+h*.5,-.075,.301,h,.228,navy)
  diagonal(head,u,16.459+h-.05,.102,.39,.124,.182,gold,-Math.sign(i)*.41,'metal')
  head.box(u,16.522+h*.42,.085,.082,h*.81,.093,0xa77b3f,'metal')
 }
 for(const j of signs)for(let i=0;i<3;i++){
  const u=x+j*(.977+i*.916),y=16.93-.116*i
  k.put('ring',...head.at(u,y,.205),.809-.09*i,.619-.08*i,.398,gold,'metal',head.yaw)
 }
 disk(head,x,17.132,.228,1.205,.144,gold,'metal')
 disk(head,x,17.132,.334,.975,.114,navy)
 k.text(head,x,17.132,.413,.784,.671,'P','#edcb8a',null,'italic 600 141px Georgia')
 // Auditorium ventilators and the large white lower roof seen in the 2024 ortho.
 const roof=main.face([149.25,107.81],[168.45,108.92])
 for(const x of [30.5,42.4])for(const z of [-32.35,-23.79])roof.tube(x,40.37,z,1.38,.84,slate,'metal')
}

// 1 Hanson Place, originally the Williamsburgh Savings Bank Tower.
function hanson(main:Kit,k:Kit,s:Stonework,t:Stonework,blocks:Block[]){
 const bankHall=tower.front(main)
 const ashland=face(bankHall,-14.41,-26.13,-14.41,30.35)
 const entry=face(bankHall,-14.41,30.35,14.37,30.35)
 const north=face(bankHall,13.23,-29.34,-13.23,-29.34)
 const rear=face(bankHall,13.23,19.33,13.23,-29.34)
 const stone=0xc1b49b, goldTrim=0xc59b5d
 // Tall arched banking windows with tripartite screens, set above a granite plinth.
 for(const f of [entry,ashland,north,rear,face(bankHall,14.37,30.35,14.37,19.33)]){
  const q=k.face(f.a,f.b),sign=f===entry
  const h=f===entry?14.78:f===ashland?14.12:f===rear?12.41:14.08
  f.trim(26.1,.06,30.71,.23,stone)
  f.trim(h+.15,.1,3.27,.31,0x89776a)
  f.trim(h+1.79,.167,.326,.39,cream)
  f.trim(34.71,.194,.74,.47,buff)
  f.trim(35.25,.224,.33,.724,cream)
  f.trim(40.3,.134,1.7,.43,stone)
  f.trim(40.91,.22,.26,.63,buff)
  f.trim(41.38,.189,.27,.72,cream)
  for(let i=0;i<25;i++)q.trim(16.54+i*.72,.181,.019,.012,0x9b8e75)
  const count=Math.round((f.l-2.65)/2)
  for(let i=0;i<count;i++){
   const u=1.33+(i+.5)*(f.l-2.66)/count
   arcade(t,q,u,35.47,.325,1.32,3.82,.17,cream)
   q.tube(u-.881,35.42,.553,.201,3.03,0x877668,'matte','rod')
   q.box(u-.881,38.265,.568,.353,.32,.289,cream)
   q.box(u,34.83,.397,.224,.57,.47,gray)
  }
  const n=f===ashland||f===rear?3:f===entry||f===north?1:0
  for(let i=0;i<n;i++){
   const x=f.l*.5+(i-(n-1)/2)*9.56
   const width=sign?8.54:7.61,top=32.99,archHeight=top-h-1.93,cy=top-width*.5
   arcade(s,f,x,h+1.93,.312,width,archHeight,.457,cream,0x253032)
   t.arc(q,x,cy,.57,width*.5+.417,.312,.23,0xad9a7a)
   t.arc(q,x,cy,.632,width*.5+.73,.146,.285,cream)
   for(let a=0;a<24;a++){
    const p=(a+.5)*pi/24
    const r=width*.5+.614
    diagonal(q,x+r*Math.cos(p),cy+r*Math.sin(p),.632,.238,.13,.102,white,p)
   }
   for(let j=-4;j<=4;j++){
    const dx=j*width/9.43,ry=Math.sqrt((width*.5)**2-dx*dx),y1=cy+ry
    q.box(x+dx,(y1+h+4.61)/2,.436,.074,y1-h-4.61,.091,bronze,'metal')
   }
   for(let j=0;j<8;j++){
    const y=21.1+1.392*j
    q.box(x,y,.433,2*Math.sqrt((width*.5)**2-Math.max(0,y-cy)**2),.076,.096,bronze,'metal')
   }
   for(const side of signs){
    q.box(x+side*(width*.5+.656),(cy+h+1.9)/2,.46,.33,cy-h-1.9,.34,buff)
    q.box(x+side*(width*.5+.475),cy,.53,.944,.47,.419,cream)
   }
   q.box(x,h+2.93,.52,width+.702,6.117,.275,stone)
   q.box(x,h+5.93,.686,width+.726,.34,.526,cream)
   for(let j=-1;j<=1;j++){
    const u=x+width*j/3.12,y=sign?h+.071:h+1.61
    arcade(t,q,u,y,.747,width/4.06,h+5.43-y,.221,buff,0x151c20)
    if(sign){
     for(const side of signs){
      q.box(u+side*.491,y+1.731,.845,.951,3.382,.132,bronze,'metal')
      q.box(u+side*.491,y+1.981,.934,.767,2.347,.12,0x172027,'glass')
      q.box(u+side*.111,y+1.182,1.02,.072,.914,.078,gold,'metal')
     }
    }
   }
   for(let j=0;j<4;j++)q.tube(x+width*(j-1.5)/3.12,h+.04,.947,.383,4.566,0x887066)
  }
  if(f.l>15)for(const side of signs){
   const x=f.l*.5+side*(f.l*.5-4.59)
   arcade(s,f,x,h+2.42,.344,2.61,10.65,.28,cream)
   q.box(x,h+7.063,.436,.098,9.392,.122,iron,'metal')
   for(let j=0;j<6;j++)q.box(x,h+3.41+j*1.486,.436,2.522,.081,.127,iron,'metal')
  }
  if(sign){
   const x=entry.l/2
   for(const side of signs){
    const u=x+side*7.034
    q.box(u,17.184,.262,2.999,.878,.162,cream)
    k.text(q,u,17.284,.354,2.852,.24,'THE WILLIAMSBURGH','#594b3a',null,'600 119px Georgia',4)
    k.text(q,u,17.018,.354,2.46,.248,'SAVINGS BANK','#594b3a',null,'600 119px Georgia',5)
   }
   for(let i=0;i<4;i++)q.box(x,14.881-.113*i,1.416+i*.319,10.37,.182,.415,0xb8ae9c)
  }
 }
 // Project the limestone piers to the same modules as the shader's individual openings.
 for(const row of blocks){
  if(row[0]!==bank||row[9]||row[2]>=131)continue
  const lo=row[2],hi=row[3],r=row[7][0]
  for(let i=0;i<r.length;i+=2){
   const j=(i+2)%r.length
   const f=main.face([r[j],r[j+1]],[r[i],r[i+1]])
   const top=hi>120
   if(f.l<1.4)continue
   const n=Math.max(1,Math.round(f.l/2.65)),pitch=f.l/n
   f.trim(hi-.28,.124,.61,.401,buff)
   f.trim(hi+.046,.167,.147,.556,cream)
   for(let p=0;p<=n;p++){
    const w=p===0||p===n?.56:p%2?.213:.524
    f.box(p*pitch,(lo+hi)/2,.073,w,hi-lo+.48,.291,stone)
   }
   if(n<2)continue
   const a=k.face(f.a,f.b)
   if(top||hi===83.72){
    const y=hi-(top?4.7:3.89)
    a.trim(y+1.82,.193,top?4.662:3.61,.246,stone)
    for(let p=0;p<n;p++){
     const x=pitch*(p+.5)
     arcade(t,a,x,y+.103,.44,pitch*.61,top?3.592:2.947,.201,cream)
     a.box(x,y-.17,.433,.63,.54,.16,0x9d8c71)
    }
    for(let p=0;p<f.l;p+=.66)diagonal(a,p,hi-.375,.371,.32,.32,.15,cream,.785)
   }
  }
 }
 // The clock shaft, paired belfry arches and drum lie west of the building's footprint center.
 const stage=tower.front(main,-2.6,2.78),detail=tower.front(k,-2.6,2.78)
 const square=rectFaces(stage,-6.24,-6.24,12.48,12.48)
 for(const f of square){
  const a=k.face(f.a,f.b)
  const x=f.l*.5
  f.trim(143.63,.068,24.49,.201,buff)
  f.trim(149.58,.23,.33,.57,cream)
  f.trim(138.86,.203,.379,.478,cream)
  for(const j of signs){
   f.box(x+j*5.314,143.59,.269,1.53,24.75,.602,stone)
   f.box(x+j*5.361,142.376,.596,.51,22.22,.342,cream)
   f.box(x+j*5.287,155.862,.211,1.93,.896,.836,buff)
   f.box(x+j*5.287,156.451,.103,1.37,.41,.743,cream)
   f.box(x+j*1.824,152.59,.346,3.582,5.668,.433,stone)
   arcade(s,f,x+j*1.355,150.24,.634,2.291,4.555,.299,cream,0x1c2222)
   a.tube(x+j*2.56,150.11,.824,.38,3.796,marble)
   a.box(x+j*2.56,153.58,.832,.592,.4,.596,cream)
  }
  for(let j=-2;j<=2;j++)f.box(x+j*1.709,135.186,.231,.967,6.679,.239,0xb7a887)
  clock(f,x,144.461,.561,4.075,true)
  f.trim(155.38,.174,.474,.817,cream)
 }
 for(const [h,d,l,c] of [[155.48,13.26,.71,buff],[156.14,12.94,.599,cream],[156.683,12.63,5.776,buff],
   [162.4,12.864,.417,cream],[162.77,12.58,.535,buff],[163.26,12.888,.228,cream],[163.43,12.343,.497,bronze]]){
  stage.tube(0,h,0,d,l,c,'matte','disc')
 }
 for(let j=0;j<24;j++){
  const a=j*pi/12
  const p=(q:number)=>detail.xz(6.34*Math.sin(a)+q*Math.cos(a),6.34*Math.cos(a)-q*Math.sin(a))
  const f=k.face(p(-.826),p(.826))
  arcade(t,f,.826,158.54,.104,.852,3.401,.186,cream)
  f.box(.814,157.418,.092,1.239,1.284,.17,stone)
 }
 main.put('dome',...stage.at(0,163.854),12.326,14.13,12.326,0x856033,'metal')
 for(let j=0;j<20;j++){
  const a=j*pi/10
  const pos=(i:number)=>stage.at(6.225*Math.cos(a)*Math.cos(i*pi/20),163.853+7.13*Math.sin(i*pi/20),6.225*Math.sin(a)*Math.cos(i*pi/20))
  for(let i=0;i<10;i++)main.beam(pos(i),pos(i+1),.139,goldTrim,'metal')
 }
 stage.tube(0,170.86,0,1.35,.266,goldTrim,'metal','tube')
 stage.tube(0,171.12,0,.109,3.311,iron,'metal','rod')
}
