import access from '../data/yardAccess.json'
import eastRoutes from '../data/eastRoutes.json'
import {insideYard,restrictedGround,schaeferPier} from './north'
import {type Atlas,type Block,clamp,contains,rad,extents} from './data'
import {destinations,eye,Navigation,shot,type Shot} from './navigation'

// Two neighborhood outlines cut repeatedly across the same Navy Street
// sidewalk. Give the approach a single district transition at the bend,
// without moving the survey polygons or changing playable land.
function navyApproach(x:number,z:number){
 if(x<141||x>218||z< -1265||z> -1100)return
 for(let i=1;i<eastRoutes.navy.length;i++){
  const [a,b]=eastRoutes.navy[i-1],dx=eastRoutes.navy[i][0]-a,dz=eastRoutes.navy[i][1]-b
  const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
  if((x-a-t*dx)**2+(z-b-t*dz)**2<49)return z< -1134?'Vinegar Hill':'Fort Greene'
 }
}

export type Approach=[string,number,number,number,number,number?]
type Place={title:string,point:Shot,sub:string}
type Entrance=[number,number,number,string,string]
type Centerline={r:number[],length:number,mid:number}
type Candidate={name:string,simple:string,x:number,z:number,yaw:number,lines?:string,road?:Centerline}
const visitsKey='brooklyn.city.visited.v1'
type Character={name:string,x:number,z:number,w:number,angle:number,width:number}
type Camera={x:number,z:number,scale:number}
type Hit={x:number,y:number,w:number,h:number,px:number,py:number,to:Place}
type Cell={foot:Path2D,roads:Path2D[],chars:Character[]}
const color='#dfff68'
const floor=Math.floor
function path(trace:Path2D,a:number[],closed=true){
 trace.moveTo(a[0],a[1])
 for(let j=2;j<a.length;j+=2)trace.lineTo(a[j],a[j+1])
 if(closed)trace.closePath()
}
function polygonSet(polys:number[][][]){
 const p=new Path2D()
 for(const rings of polys)for(const r of rings)path(p,r)
 return p
}
export function titleCase(raw:string){
 return raw.toLowerCase().replace(/\b[a-z]/g,t=>t.toUpperCase())
  .replace(/Dekalb/gi,'DeKalb').replace(/Flatbush Ave Ext$/,'Flatbush Ave Ext.').replace(/Bqe/g,'BQE')
  .replace(/\bRdwy\b/g,'Roadway').replace(/\bPlz\b/g,'Plaza').replace(/\bLn$/,'Lane')
  .replace(/Bklyn/g,'Brooklyn').replace(/Mc([a-z])/g,(_,v)=>'Mc'+v.toUpperCase()).replace(/\bSt$/,'Street').replace(/Metrotech/g,'MetroTech').replace(/\b([1-5]) Ave$/,(_,a)=>['','First','Second','Third','Fourth','Fifth'][Number(a)]+' Avenue')
}
export function normalize(s:string){
 const avenues:Record<string,string>={first:'1',second:'2',third:'3',fourth:'4',fifth:'5'}
 return s.toLowerCase()
 .replace(/\b(north|south|n|s)\s*(\d+)(?:st|nd|rd|th)?\b/g,(_,d,n)=>d[0]+n)
 .replace(/\broadway\b/g,'rdwy').replace(/\bplaza\b/g,'plz').replace(/\blane\b/g,'ln')
 .replace(/\b(first|second|third|fourth|fifth)(?=\s+ave)/g,v=>avenues[v])
 .replace(/\b(\d+)(st|nd|rd|th)(?=\s+(?:ave|st))/g,'$1')
 .replace(/^(\d+[a-z]?)\s+(\d+)(?=\s+(?:ave|st))/,'$1n$2')
 .replace(/[^a-z\d]/g,'').replace(/avenue/g,'ave').replace(/street/g,'st').replace(/place/g,'pl').replace(/boulevard/g,'blvd').replace(/square/g,'sq').replace(/terrace/g,'ter').replace(/road$/g,'rd').replace(/brooklyn(?:ny)?(?:112\d{2})?$/,'')
}

// Walk the polyline by arc length so bends do not put the pin in a building.
function roadSample(r:number[],distance:number){
 for(let i=2;i<r.length;i+=2){
  const dx=r[i]-r[i-2],dz=r[i+1]-r[i-1],d=Math.hypot(dx,dz)
  if(d>0&&distance<=d)return {x:r[i-2]+dx*distance/d,z:r[i-1]+dz*distance/d,yaw:Math.atan2(dx,-dz)/rad}
  distance-=d
 }
 return {x:r.at(-2)!,z:r.at(-1)!,yaw:Math.atan2(r.at(-2)!-r.at(-4)!,r.at(-3)!-r.at(-1)!)/rad}
}
function roadPin(r:number[],nav:Navigation){
 let length=0
 for(let i=2;i<r.length;i+=2)length+=Math.hypot(r[i]-r[i-2],r[i+1]-r[i-1])
 if(length<=1)return
 let mid=length/2
 const inside=(p:{x:number,z:number})=>nav.coverage.inside(p.x,p.z)&&!restrictedGround(p.x,p.z)
 if(!inside(roadSample(r,mid))){
  // A short end may be the only section inside the core, as on First Avenue.
  const end=[0,length].find(d=>inside(roadSample(r,d)))
  if(end===undefined)return
  let a=end,b=mid
  while(Math.abs(b-a)>.25){
   const m=(a+b)/2
   if(inside(roadSample(r,m)))a=m;else b=m
  }
  mid=(a+end)/2
 }
 const pin=roadSample(r,mid)
 if(inside(pin))return {...pin,road:{r,length,mid}}
}

export class Chart{
 lotById=new Map<number,string>()
 coast:Path2D
 private onLand=document.createElement('canvas').getContext('2d')!
 private manhattan:Path2D
 private governors:Path2D
 parks:Path2D
 border:Path2D
 veil:Path2D
 districts=new Map<string,Path2D>()
 visited=new Set<string>()
 private visitor=new Path2D()
 private candidates:Candidate[]=[]
 zones:{name:string,rings:number[][],limits:ReturnType<typeof extents>}[]
 grid=new Map<number,Cell>()
 addresses:{name:string,simple:string,front?:number[],point?:Shot}[]=[]
 spots:Hit[]=[]
 miniCam:Camera={x:0,z:0,scale:0}
 mapCam:Camera={...this.miniCam}
 mapLow=.09
 private touches=new Map<number,{x:number,y:number}>()
 cancelTouches(){this.touches.clear()}
 miniBuffer=document.createElement('canvas')
 constructor(public nav:Navigation,public atlas:Atlas,coast:number[][][],blocks:Block[],fronts:number[][],addresses:Approach[],entrances:Entrance[]){
  this.coast=polygonSet(coast)
  for(const line of access.lines)path(this.visitor,line.flat(),false)
  this.manhattan=polygonSet(coast.filter(r=>contains(r,-2400,-1850)))
  this.governors=polygonSet(coast.filter(r=>contains(r,-3030,322)))
  this.parks=polygonSet(atlas.parks)
  this.border=polygonSet(atlas.core)
  this.veil=new Path2D(this.border);this.veil.rect(-20000,-20000,40000,40000)
  for(const [name,polys] of Object.entries(atlas.zones).filter(([name])=>name!=='Fulton Ferry'&&name!=='Bridge Plaza'))this.districts.set(name,polygonSet(polys))
  try{
   const saved=JSON.parse(localStorage.getItem(visitsKey)||'[]')
   if(Array.isArray(saved))for(const name of saved)if(this.districts.has(name))this.visited.add(name)
  }catch{} // Local browsing still works with storage disabled.
  for(const [x,z,ang,name,lines] of entrances){
   if(!nav.coverage.inside(x,z))continue
   const yaw=Math.atan2(Math.cos(ang),Math.sin(ang))/rad
   this.candidates.push({name,simple:normalize(name),x:x-4.9*Math.cos(ang),z:z+4.9*Math.sin(ang),yaw,lines})
  }
  this.zones=Object.entries(atlas.zones).flatMap(([name,polys])=>polys.map(rings=>({name,rings,limits:extents(rings[0])})))
  const bucket=(x:number,z:number)=>{
   const k=floor(x/256)*100+floor(z/256)
   if(!this.grid.has(k))this.grid.set(k,{foot:new Path2D(),roads:[new Path2D(),new Path2D(),new Path2D()],chars:[]})
   return this.grid.get(k)!
  }
  for(const block of blocks){
   if(!block[9])continue
   if(block[0]>0&&block[0]!==3000000&&/^\d[\dA-Z-]*\s+\S/i.test(block[8])){
    const existing=this.lotById.get(block[0])
    this.lotById.set(block[0],existing===undefined||existing===block[8]?block[8]:'')
   }
   const rings=block[7],{x,z}=extents(rings[0])
   const p=bucket(x,z).foot
   for(const ring of rings)path(p,ring)
  }
  for(const [text,r,type,width] of atlas.roads){
   const {x,z}=extents(r)
   const cell=bucket(x,z)
   path(cell.roads[width>=54?2:width>=34?1:0],r,false)
   if(!text||r.length<4||type!=='1'&&type!=='6')continue
   // Exclude internal delivery road aliases that collide with public names.
   // South Street also crosses the recessed public forecourt.
   // First Avenue has an accessible end on Navy Street.
   if((insideYard(x,z)&&text!=='1 AVE')||text==='SOUTH ST'&&x>930&&x<1050&&z< -770||
      text==='WASHINGTON AVE'&&x>1300&&x<1340&&z< -1400&&z> -1480)continue
   const u=r[r.length-2]-r[0],v=r[r.length-1]-r[1],length=Math.hypot(u,v)
   const name=titleCase(text).replace(/ Street$/,' St').replace(/ Avenue$/,' Ave')
   const angle=Math.atan2(v,u)
   if(!/^(?:UNNAMED ST|BIKE PATH|PEDESTRIAN PATH|PEDESTRIAN AND BIKE PATH LINK)$/.test(text)){
    const pin=roadPin(r,nav)
    if(pin)this.candidates.push({name:titleCase(text),simple:normalize(text),...pin})
   }
   if(type!=='1')continue
   cell.chars.push({x,z,name,w:length,angle:Math.abs(angle)>Math.PI*.5?angle+Math.PI:angle,width})
  }
  const seen=new Set()
  for(const [raw,x,z,heading,,pitch=10] of addresses){
   const simple=normalize(raw)
   if(seen.has(simple))continue
   seen.add(simple)
   this.addresses.push({name:titleCase(raw),simple,point:shot([x,z,eye,heading,pitch])})
  }
  for(const f of fronts){
   const b=blocks[f[0]]
   if(!b?.[8]||seen.has(normalize(b[8]))||!/^\d/.test(b[8]))continue
   seen.add(normalize(b[8]))
   this.addresses.push({name:titleCase(b[8]),simple:normalize(b[8]),front:f})
  }
  this.addresses.sort((a,b)=>a.simple.localeCompare(b.simple,'en',{numeric:true}))
 }
 visit(name:string){
  if(!this.districts.has(name)||this.visited.has(name))return
  this.visited.add(name)
  try{localStorage.setItem(visitsKey,JSON.stringify([...this.visited]))}catch{}
 }
 district(x:number,z:number){
  const approach=navyApproach(x,z)
  if(approach)return approach
  for(const v of this.zones){
   const l=v.limits
   if(x>=l.l&&x<=l.a&&z>=l.t&&z<=l.b&&contains(v.rings,x,z))return v.name
  }
  if(x>1067&&x<1110&&z> -1984&&z< -1948&&contains(schaeferPier,x,z))return 'South Williamsburg'
  if(x< -2350&&z> -310&&this.onLand.isPointInPath(this.governors,x,z,'evenodd'))return 'Governors Island'
  if(z< -960&&this.onLand.isPointInPath(this.manhattan,x,z,'evenodd'))return 'Lower Manhattan'
  if(x< -1000||z< -1100){
   if(!this.onLand.isPointInPath(this.coast,x,z,'evenodd'))return x< -1370&&z> -955?'New York Harbor':'East River'
  }
  return 'Brooklyn'
 }
 private approach(c:Candidate):[number,number]|undefined{
  const p=this.nav.nearest(c.x,c.z,8)
  if(p&&this.nav.coverage.inside(...p))return p
  if(!c.road)return
  // Some roads pass under whole blocks. Prefer a clear point along the same
  // centerline to a wider circular search that might pick a parallel street.
  const {r,length,mid}=c.road
  for(let offset=1;offset<=Math.min(length,80);offset+=2){
   for(const at of [mid-offset,mid+offset]){
    if(at<0||at>length)continue
    const {x,z}=roadSample(r,at)
    if(this.nav.coverage.inside(x,z)&&this.nav.fits(x,z,this.nav.floor(x,z)+eye,true))return [x,z]
   }
  }
 }
 addressMatches(q:string){
  const result:Place[]=[]
  if(!q)return result
  const wanted=q.replace(/^(?:mta|subway|line|train)/,'').replace(/(?:train|subway|station|line)$/,'')
  const pos=this.nav.pos
  const matched=new Set<string>()
  const nearby=this.candidates.filter(c=>{
   if(!c.lines)return q.length>=2&&c.simple.includes(q)
   const routes=c.lines.toLowerCase().split(/\s+/)
   const line=wanted.length<=4&&[...wanted].every(l=>routes.includes(l))
   // MTA uses Av even where the city street index spells out Avenue.
   return line||wanted.length>=2&&(c.simple.includes(wanted)||
    normalize(c.name.replace(/\bAv\b/g,'Ave')).includes(wanted))
  }).sort((a,b)=>Number(b.simple===q)-Number(a.simple===q)||
    Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z))
  for(const c of nearby){
   // Flushing Av serves two separate stations roughly 700 m apart.
   const id=c.lines?'station:'+c.simple+':'+c.lines.split(/\s+/).sort().join(','):'road:'+c.simple
   if(matched.has(id))continue
   const p=this.approach(c)
   if(!p)continue
   matched.add(id)
   result.push({title:c.name+(c.lines?' Station':''),sub:(c.lines?'Subway · '+c.lines:'Street')+' · '+this.district(...p),point:shot([...p,eye,c.yaw,c.lines?-5:4])})
   if(result.length===30)return result
  }
  const seen=new Set(destinations.map(x=>normalize(x.title)))
  for(const {name,simple,front,point} of this.addresses){
   if(!simple.startsWith(q)||seen.has(simple))continue
   if(point){
    const h=this.nav.nearest(point.x,point.z,10)
    if(!h||!this.nav.coverage.inside(point.x,point.z)||!this.nav.coverage.inside(...h))continue
    result.push({title:name,sub:this.district(...h),point:{...point,x:h[0],z:h[1]}})
    if(result.length>=30)break
    continue
   }
   if(!front)continue
   const [,x,z,u,v,d]=front
   const w=Math.hypot(u-x,v-z)||1
   const nx=(z-v)/w,nz=(u-x)/w
   const a=(x+u)*.5+nx*(d+1.25),b=(z+v)*.5+nz*(d+1.25)
   const h=this.nav.nearest(a,b,5)
   if(!h||!this.nav.coverage.inside(a,b)||!this.nav.coverage.inside(...h))continue
   result.push({title:name,sub:this.district(...h),point:shot([h[0],h[1],eye,Math.atan2(-nx,nz)/rad,7])})
   if(result.length>=30)break
  }
  return result
 }
 cells(view:Camera,w:number,h:number){
  const result:Cell[]=[]
  for(let i=floor((view.x-w/2/view.scale)/256)-1;i<=floor((view.x+w/2/view.scale)/256)+1;i++)
  for(let j=floor((view.z-h/2/view.scale)/256)-1;j<=floor((view.z+h/2/view.scale)/256)+1;j++){
   const item=this.grid.get(i*100+j);if(item)result.push(item)
  }
  return result
 }
 street(x:number,z:number){
  let best=Infinity,label=''
  for(const cell of this.cells({x,z,scale:1},140,140))for(const s of cell.chars){
   const u=x-s.x,v=z-s.z
   const d=Math.max(0,Math.abs(u*Math.cos(s.angle)+v*Math.sin(s.angle))-s.w*.5)
   const f=d*d+(-u*Math.sin(s.angle)+v*Math.cos(s.angle))**2
   if(f<best){best=f;label=s.name}
  }
  return best<3100?label:''
 }
 base(ctx:CanvasRenderingContext2D,w:number,h:number,c:Camera,small:boolean){
  const k=c.scale,tiles=this.cells(c,w,h)
  ctx.save()
  ctx.fillStyle='#112d40';ctx.fillRect(0,0,w,h)
  ctx.translate(w*.5,h*.5);ctx.scale(k,k);ctx.translate(-c.x,-c.z)
  ctx.fillStyle='#222c31';ctx.fill(this.coast)
  ctx.fillStyle='#29534b';ctx.fill(this.parks)
  ctx.lineCap='round';ctx.lineJoin='round'
  if(k>.124){
   ctx.fillStyle=small?'#424f54':'#39474d'
   for(const tile of tiles)ctx.fill(tile.foot)
  }
  for(let j=0;j<3;j++){
   ctx.lineWidth=Math.max([.68,1,1.5][j]/k,[7,10.6,16][j])
   ctx.strokeStyle=['#5a676f','#76838a','#8c989d'][j]
   for(const tile of tiles)ctx.stroke(tile.roads[j])
  }
  const bridges=new Path2D()
  path(bridges,[-1854,-2386,-960,-1454,-493,-966,-474,-810],false)
  path(bridges,[-997,-2646,-542,-1565,-241,-850],false)
  path(bridges,[-211,-2957,691,-2597,1144,-2417,1837,-2141,1860,-2129,1877,-2113,1983,-2005,2000,-1993,2120,-1937,2330,-1840],false)
  ctx.lineWidth=Math.max(1.72/k,18);ctx.strokeStyle='#819097';ctx.stroke(bridges)
  ctx.lineWidth=Math.max(.7/k,8);ctx.strokeStyle='#425258';ctx.stroke(bridges)
  if(!small){
   ctx.fillStyle='rgba(175,226,126,.095)'
   for(const name of this.visited)ctx.fill(this.districts.get(name)!,'evenodd')
   ctx.fillStyle='rgba(5,12,20,.47)';ctx.fill(this.veil,'evenodd')
   ctx.lineWidth=1.5/k;ctx.strokeStyle='#ccedbbd9';ctx.stroke(this.border)
  }
  ctx.strokeStyle='#f2efcf';ctx.lineWidth=Math.max(1.4/k,3);ctx.stroke(this.visitor)
  if(this.nav.trail){
   const p=new Path2D()
   path(p,this.nav.trail.points.flatMap(row=>row.slice(0,2)),false)
   ctx.strokeStyle='#14251a';ctx.lineWidth=4.4/k;ctx.stroke(p)
   ctx.strokeStyle=color;ctx.lineWidth=2.2/k;ctx.stroke(p)
  }
  ctx.restore()
  if(k<(small?.27:.29))return
  const labels=tiles.flatMap(t=>t.chars).filter(s=>s.w*k>4.1*s.name.length&&Math.abs(s.x-c.x)*k<w*.48&&Math.abs(s.z-c.z)*k<h*.44)
     .sort((a,b)=>b.width-a.width||b.w-a.w)
  const used:Character[]=[]
  ctx.font=(small?'500 9px':'500 11px')+' "Inter Variable", sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle'
  for(const s of labels){
   if(!small&&!this.nav.coverage.inside(s.x,s.z))continue
   if(used.some(a=>s.name===a.name||Math.hypot(a.x-s.x,a.z-s.z)*k<(small?45:69)))continue
   if(small&&(Math.hypot(s.x-c.x,s.z-c.z)*k<20||Math.abs(s.x-c.x)*k+Math.abs(Math.cos(s.angle))*s.name.length*2.1>w/2-24||Math.abs(s.z-c.z)*k+Math.abs(Math.sin(s.angle))*s.name.length*2.1>h/2-25))continue
   used.push(s)
   ctx.save()
   ctx.translate((s.x-c.x)*k+w*.5,(s.z-c.z)*k+h*.5);ctx.rotate(s.angle)
   ctx.strokeStyle='#1b252ee6';ctx.lineWidth=2.6;ctx.fillStyle='#dce0e0'
   ctx.strokeText(s.name,0,0);ctx.fillText(s.name,0,0);ctx.restore()
   if(small&&used.length>=4)break
  }
 }
 marker(ctx:CanvasRenderingContext2D,x:number,z:number,small=true){
  ctx.save();ctx.translate(x,z);ctx.rotate(this.nav.yaw*rad)
  const r=small?60:47
  const fov=2*Math.atan(Math.tan(this.nav.camera.fov*rad*.5)*this.nav.camera.aspect)
  const g=ctx.createRadialGradient(0,0,5,0,0,r)
  g.addColorStop(0,'#dfff686c');g.addColorStop(1,'#dfff6800')
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,-Math.PI/2-fov/2,-Math.PI/2+fov/2);ctx.closePath()
  ctx.fillStyle=g;ctx.fill()
  ctx.fillStyle=color;ctx.strokeStyle='#152020';ctx.lineWidth=2;ctx.lineJoin='round'
  ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,8);ctx.lineTo(0,4.5);ctx.lineTo(-8,8);ctx.closePath()
  ctx.stroke();ctx.fill()
  ctx.restore()
 }
 context(canvas:HTMLCanvasElement,w:number,h:number){
  const d=Math.min(2,devicePixelRatio||1)
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  const g=canvas.getContext('2d')!;g.setTransform(d,0,0,d,0,0);return g
 }
 mini(canvas:HTMLCanvasElement,redraw=false){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const ctx=this.context(canvas,w,h)
  const {x,z}=this.nav.pos,k=clamp(w/(446+this.nav.h*3.4),.098,.54)
  const c=this.miniCam
  if(redraw||Math.abs(c.x-x)*k>19||Math.abs(c.z-z)*k>19||Math.abs(c.scale-k)>k*.23||!c.scale){
   c.x=x;c.z=z;c.scale=k
   this.base(this.context(this.miniBuffer,w+56,h+56),w+56,h+56,c,true)
  }
  ctx.drawImage(this.miniBuffer,-28+(c.x-x)*c.scale,-28+(c.z-z)*c.scale,w+56,h+56)
  this.marker(ctx,w/2,h/2)
 }
 full(canvas:HTMLCanvasElement,fit=false){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const ctx=this.context(canvas,w,h),c=this.mapCam
  const wasOverview=c.scale<=this.mapLow+1e-7&&Math.abs(c.x-1000)<.001&&Math.abs(c.z+1290)<.001
  this.mapLow=Math.min(w/6540,h/5600)
  if(fit||wasOverview){c.x=1000;c.z=-1290;c.scale=this.mapLow}
  else c.scale=clamp(c.scale,this.mapLow,2.65)
  this.base(ctx,w,h,c,false)
  const xp=(x:number)=>(x-c.x)*c.scale+w/2,yp=(z:number)=>(z-c.z)*c.scale+h/2
  this.spots=[]
  const poi=['City Point','Fort Greene Park','Brooklyn Navy Yard','Clinton Hill','Williamsburg','Domino Park','Wallabout','South Williamsburg','Graham Avenue','Lee Avenue','McCarren Park','DUMBO','Boerum Hill','Brooklyn Heights','Cobble Hill','Vinegar Hill','Fulton Ferry','Bridge Plaza','The Promenade','Brooklyn Bridge','BAM','Borough Hall','Brooklyn Paramount','Fulton Mall','Flatbush & DeKalb','7 DeKalb','Williamsburgh Savings Bank']
  for(const p of destinations)if(p.point.mode==='walk'&&!poi.includes(p.title))poi.push(p.title)
  const selected=poi.map(title=>destinations.find(p=>p.title===title)!).filter(Boolean)
  ctx.font='560 '+(w<460?'10':'12')+'px "Inter Variable",sans-serif'
  ctx.textBaseline='middle';ctx.textAlign='center'
  let order=0
  for(const place of selected){
   const important=order++<14
   const x=xp(place.point.x),y=yp(place.point.z)
   if(x<0||x>w||y<0||y>h)continue
   const text=place.title,ww=ctx.measureText(text).width+16,hh=w<460?21:24
   let tx=0,ty=0,found=false
   const options=important?[[0,-22],[0,22],[ww/2+11,0],[-ww/2-11,0],[ww/2-4,22],[-ww/2+4,-22],[ww/2-4,-22],[-ww/2+4,22]]:[[0,-22],[0,22]]
   for(const [u,v] of options){
    tx=clamp(x+u,ww/2+4,w-ww/2-4);ty=y+v
    if(ty<hh/2+3||ty>h-hh/2-3||tx+ww/2>w-67&&ty>h-164||Math.abs(tx-x)<ww/2+2&&Math.abs(ty-y)<hh/2+4)continue
    if(!this.spots.some(t=>Math.abs(t.x-tx)<(t.w+ww)/2+4&&Math.abs(t.y-ty)<hh+4||Math.abs(t.px-tx)<ww/2+6&&Math.abs(t.py-ty)<hh/2+6)){found=true;break}
   }
   if(!found)continue
   this.spots.push({x:tx,y:ty,px:x,py:y,w:ww,h:hh,to:place})
   ctx.beginPath();ctx.roundRect(tx-ww/2,ty-hh/2,ww,hh,7)
   ctx.fillStyle='#0c151bf2';ctx.fill();ctx.strokeStyle='#b6c5d24d';ctx.lineWidth=1;ctx.stroke()
   ctx.fillStyle='#f4f7f8';ctx.fillText(text,tx,ty+.3)
   ctx.beginPath();ctx.arc(x,y,3.6,0,Math.PI*2)
   ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#111e26';ctx.lineWidth=1.5;ctx.stroke()
  }
  this.marker(ctx,xp(this.nav.pos.x),yp(this.nav.pos.z),false)
 }
 zoom(f:number,canvas:HTMLCanvasElement,px=canvas.clientWidth/2,py=canvas.clientHeight/2){
  const c=this.mapCam
  const before=c.scale
  c.scale=clamp(c.scale*f,this.mapLow,2.65)
  c.x=clamp(c.x+(px-canvas.clientWidth/2)*(1/before-1/c.scale),-2560,4160)
  c.z=clamp(c.z+(py-canvas.clientHeight/2)*(1/before-1/c.scale),-4010,1420)
  this.full(canvas)
 }
 attach(canvas:HTMLCanvasElement,select:(spot:Place)=>void){
  const c=this.mapCam
  this.full(canvas,true)
  const touches=this.touches;touches.clear()
  let moved=false,travel=0,scheduled=false
  const schedule=()=>{
   if(!scheduled){scheduled=true;requestAnimationFrame(()=>{this.full(canvas);scheduled=false})}
  }
  const distance=()=>{
   const [a,b]=Array.from(touches.values())
   return b?Math.hypot(b.x-a.x,b.y-a.y):0
  }
  canvas.onpointerdown=e=>{
   if(e.isTrusted)canvas.setPointerCapture(e.pointerId)
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
   moved=touches.size>1;travel=0
  }
  canvas.onpointermove=e=>{
   const p=touches.get(e.pointerId);if(!p)return
   const dx=e.clientX-p.x,dy=e.clientY-p.y,old=distance()
   p.x=e.clientX;p.y=e.clientY
   travel+=Math.hypot(dx,dy)
   if(travel>6)moved=true
   if(!moved)return
   if(touches.size>1){
    if(old>4&&touches.size===2){
     const [a,b]=Array.from(touches.values()),r=canvas.getBoundingClientRect()
     const px=(a.x+b.x-r.width)*.5-r.left,py=(a.y+b.y-r.height)*.5-r.top
     const prev=c.scale
     c.scale=clamp(prev*distance()/old,this.mapLow,2.65)
     c.x=clamp(c.x+(px-dx*.5)/prev-px/c.scale,-2560,4160)
     c.z=clamp(c.z+(py-dy*.5)/prev-py/c.scale,-4010,1420)
    }
   }else{
    c.x=clamp(c.x-dx/c.scale,-2560,4160)
    c.z=clamp(c.z-dy/c.scale,-4010,1420)
   }
   schedule()
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{touches.delete(e.pointerId)}
  canvas.onpointerup=e=>{
   if(!touches.delete(e.pointerId)||moved)return
   const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top
   const spot=this.spots.find(t=>Math.abs(t.x-x)<t.w/2+3&&Math.abs(t.y-y)<t.h/2+3||Math.hypot(t.px-x,t.py-y)<9)
   if(spot){select(spot.to);return}
   const v=c.x+(x-b.width/2)/c.scale,u=c.z+(y-b.height/2)/c.scale
   const p=this.nav.nearest(v,u,65)
   if(!p){this.nav.notice('Choose open ground inside the map');return}
   select({title:'',sub:'',point:shot([p[0],p[1],eye,this.nav.yaw,6])})
  }
  canvas.onwheel=e=>{e.preventDefault();this.zoom(Math.exp(-e.deltaY*.0022),canvas,e.offsetX,e.offsetY)}
 }
}
