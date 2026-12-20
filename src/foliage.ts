/**
 * Eight original normalized tree assemblies. Branch centre lines are shared by
 * the shadow-casting geometry and the projections used at long range.
 */
import * as T from 'three'
import {random} from './kit'
import {clamp} from './data'

type V=T.Vector3
type Point={p:V,r:number}
type Stem={points:Point[],sides:number,tone:number}
type Spray={start:V,end:V,across:V,variant:number,color:number}
type TreeModel={wood:Stem[],tips:Spray[],kind:number}
type Rng=()=>number
const point=(p:V,r:number)=>({p,r})
const tip=(a:Point[])=>a[a.length-1].p
const pi=Math.PI
const up=new T.Vector3(0,1,0)
const east=new T.Vector3(1,0,0)
const direction=(a:number,e:number)=>new T.Vector3(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e))
const sig=(r:Rng)=>2*r()-1
const golden=pi*(3-Math.sqrt(5))
export const variants=8
export const pine=5
export const column=6
export const holly=7
export const cell=352
export const span=1.22

// Terminal branchlets are small, fixed fans in three dimensions. Nothing
// turns to face the viewer on a nearby tree.
function spray(model:TreeModel,r:Rng,p:V,v:V,length:number,width:number,roll:number){
 const across=new T.Vector3().crossVectors(v,Math.abs(v.y)>.94?east:up)
 across.normalize().applyAxisAngle(v,roll).multiplyScalar(width*.5)
 const variant=Math.floor(r()*4)+(model.kind===holly?8:model.kind>=pine?4:0)
 const color=.77+.35*r()
 model.tips.push({start:p,end:p.clone().addScaledVector(v,length),across,variant,color})
}

function curve(model:TreeModel,r:Rng,origin:V,az:number,elev:number,radius:number,length:number,
 n:number,sides:number,lift:number,rough:number){
 const a=[point(origin,radius)]
 const wander=sig(r)*.29
 for(let j=0;j<n;j++){
  const t=(j+1)/n
  az+=wander/n+rough*sig(r)
  elev+=lift/n+rough*sig(r)
  const p=tip(a).clone().addScaledVector(direction(az,elev),length*(.85+.30*r())/n)
  a.push(point(p,radius*(1-.748*t)*(.954+.084*r())))
 }
 model.wood.push({points:a,sides,tone:.82+.25*r()})
 return a
}

function broadleaf(model:TreeModel,r:Rng,variant:number){
 const trunk:Point[]=[]
 const start=[.312,.292,.233,.277,.257][variant]
 const width=[.86,.91,1.16,1.08,1.04][variant]
 const shootAngle=r()*2*pi
 const lean=direction(shootAngle,0)
 const turn=direction(shootAngle+pi*.5,0)
 // Root flare, cylindrical bole, then a tapering leader with a wandering tip.
 const main=[-.027,.005,.018,.044,.087,.141,.186]
 for(let i=0;i<15;i++)main.push(start+i*(.861-start)/14)
 for(const y of main){
  const age=Math.max(0,y)
  const p=lean.clone().multiplyScalar(age*.053+age*age*sig(r)*.019)
  p.addScaledVector(turn,Math.sin(age*14)*age*.017+sig(r)*.0019)
  p.y=y
  const rad=.01355*(1+.86*Math.exp(-age*68))*(1-.94*clamp((age-start+.079)/(.933-start),0,1))
  trunk.push(point(p,rad))
 }
 model.wood.push({points:trunk,sides:12,tone:1})
 const n=[9,11,12,11,10][variant]
 for(let j=0;j<n;j++){
  const ring=7+Math.round(12*j/n)
  const origin=trunk[ring],a=j*golden+r()*.6
  const vertical=variant===0?.22:variant===2?-.12:variant===4?.095:0
  const elev=.137+vertical+j/n*.655+r()*.285
  const length=(.394-.197*Math.pow(j/n,2))*(.80+r()*.24)*width
  const limb=curve(model,r,origin.p,a,elev,origin.r*(.48+r()*.22),length,6,5,.49+sig(r)*.3,.133)
  // An occasional younger leader rises from the shoulder of an old limb.
  if(variant>=2&&j%4===1&&j<8){
   const fork=curve(model,r,limb[2].p,a+.43,1.22,limb[2].r*.744,length*.82,6,4,.183,.184)
   for(let k=1;k<7;k++){
    const shoot=a+golden*k
    const stem=curve(model,r,fork[k].p,shoot,.55+r()*.57,fork[k].r*.51,.104+r()*.06,3,3,.16,.243)
    for(let t=1;t<4;t++)spray(model,r,stem[t].p,direction(shoot+sig(r)*.88,.63+.8*r()),.081,.106,r()*pi)
   }
  }
  const nr=(variant===2&&j%3===0)?4:3
  for(let i=0;i<nr;i++){
   const f=limb[Math.round(2+i*3.4/nr)]
   const angle=a+((i+j)%2===1?1:-1)*(.39+.91*r())
   const tilt=Math.min(1.47,elev*.512+.087+r()*.53)
   const twig=curve(model,r,f.p,angle,tilt,f.r*(.45+r()*.23),length*(.284+.25*r()),4,3,.445+sig(r)*.37,.212)
   const t=.089+.065*r()
   for(let s=1;s<5;s++){
    const base=twig[s].p
    const side=(s%2===0?-1:1)*(.56+1.22*r())
    const v=s===4?base.clone().sub(twig[s-1].p).normalize():direction(angle+side,tilt*.45+.879*r())
    const len=(s===4?1.13:.91)*t*(.69+.44*r())
    spray(model,r,base,v,len,len*(.7+.34*r()),sig(r)*1.7)
    if(s===4)spray(model,r,base,direction(angle-.82,tilt+.274),len*.83,len*.62,r()*pi)
   }
  }
  for(let k=2;k<=6;k++){
   const o=limb[k].p
   const d=k===6?o.clone().sub(limb[k-1].p).normalize():direction(a+sig(r)*1.8,.43+r()*.92)
   const len=.096+.09*r()
   spray(model,r,o,d,len,len*(.66+r()*.38),sig(r)*1.45)
  }
 }
 for(let i=0;i<7;i++){
  const angle=i*golden
  spray(model,r,trunk[trunk.length-1-i%3].p,direction(angle,.546+r()),.092+.082*r(),.12,angle)
 }
}

function evergreen(model:TreeModel,r:Rng){
 const trunk:Point[]=[]
 const n=12
 const narrow=model.kind===column,round=model.kind===holly
 const skirt=narrow?.059:round?.156:.143
 for(const y of [-.027,.008,.026,.046,...Array.from({length:n+1},(_,j)=>skirt+j*(.942-skirt)/n),.972]){
  trunk.push(point(new T.Vector3(.012*Math.sin(4*y),y,.005*Math.cos(7*y)),.0136*(1+Math.exp(-Math.max(y,0)*74))*(1-.97*y)))
 }
 model.wood.push({points:trunk,sides:10,tone:.85})
 for(let j=0;j<n;j++){
  const o=trunk[4+j],p=j/n
  const w=round?Math.pow(Math.sin(.44+p*2.67),.63):narrow?Math.pow(1-p,.507):Math.pow(1-p,.779)
  for(let k=0;k<6;k++){
   const angle=j*golden+pi*k/3+sig(r)*.23
   const len=(w*(round?.289:narrow?.237:.251)+.025)*(.733+r()*.376)
   const elev=(narrow?.69+.57*p:round?-.106+.64*p:-.159+.354*p)+sig(r)*.161
   const bough=curve(model,r,o.p,angle,elev,o.r*.305,len,3,3,.37,.093)
   for(let m=0;m<3;m++){
    const start=bough[m].p
    for(const s of [-1,1]){
     const v=direction(angle+s*(.23+.62*r()),elev+.19+sig(r)*.28)
     const length=len*(.40+.26*r())+.018
     spray(model,r,start,v,length,length*(.9+r()*.57),r()*.84+s*.68)
    }
   }
   spray(model,r,bough[3].p,direction(angle,elev+.346),.085*w+.025,.078*w+.034,1.36*r())
  }
 }
 for(let i=0;i<6;i++)spray(model,r,trunk.at(-2)!.p,direction(i*golden,.9+r()*.61),.107,.068,i*golden)
}

function grow(index:number):TreeModel{
 const model:TreeModel={wood:[],tips:[],kind:index}
 const r=random(6521+index*5729)
 if(index>=pine)evergreen(model,r)
 else broadleaf(model,r,index)
 // Keep all projections within the same UV footprint even on asymmetric crowns.
 let h=.86,radius=.295
 for(const t of model.tips){
  h=Math.max(h,t.end.y+Math.abs(t.across.y))
  radius=Math.max(radius,Math.abs(t.end.x)+Math.abs(t.across.x),Math.abs(t.end.z)+Math.abs(t.across.z))
 }
 const k=Math.min(1,.565/radius)
 const scale=new T.Vector3(k,1/h,k)
 const seen=new Set<V>()
 for(const {points} of model.wood)for(const {p} of points){
  if(!seen.has(p)){p.multiply(scale);seen.add(p)}
 }
 for(const t of model.tips){t.end.multiply(scale);t.across.multiply(scale)}
 return model
}

// Rings shared between successive sections avoid slits in the trunk on bends.
function bark(model:TreeModel){
 const pos:number[]=[],normals:number[]=[],colors:number[]=[],index:number[]=[],radial:number[]=[]
 const rnd=random(2467)
 for(const {points,sides,tone} of model.wood){
  const axis=points[1].p.clone().sub(points[0].p).normalize()
  const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.92?east:up)
  for(let j=0;j<points.length;j++){
   const {p,r}=points[j]
   const tangent=points[Math.min(points.length-1,j+1)].p.clone().sub(points[Math.max(0,j-1)].p).normalize()
   u.addScaledVector(tangent,-u.dot(tangent)).normalize()
   const v=new T.Vector3().crossVectors(tangent,u)
   const k=pos.length/3
   for(let i=0;i<sides;i++){
    const a=i*pi*2/sides
    const normal=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a))
    const root=p.y<.043?1+(.17+.14*Math.cos(a*5))*Math.max(0,1-20*p.y):1
    const offset=normal.clone().multiplyScalar(r*root*(1+.055*sig(rnd)))
    const q=p.clone().add(offset)
    pos.push(q.x,q.y,q.z);normals.push(normal.x,normal.y,normal.z)
    radial.push(offset.x,offset.y,offset.z)
    const lightness=tone*(.295+.025*Math.sin(a*3)+.027*sig(rnd))
    colors.push(lightness*1.07,lightness*.954,lightness*.849)
    if(j>0){
     const a=k+i,b=k+(i+1)%sides
     index.push(a-sides,b-sides,a,b-sides,b,a)
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.Int16BufferAttribute(normals.map(x=>Math.round(32767*x)),3,true))
 geo.setAttribute('radial',new T.Float32BufferAttribute(radial,3))
 geo.setAttribute('color',new T.Uint8BufferAttribute(colors.map(x=>Math.round(x*255)),3,true))
 geo.setIndex(index)
 return geo
}

// Shadows use actual woody geometry. Dense evergreen sprays need a small
// opaque volume of their own because the depth-only pass ignores alpha maps.
// One tapered cluster per bough keeps the spaces between whorls open.
function shadowSprays(model:TreeModel){
 if(model.kind<pine)return
 const pos:number[]=[],index:number[]=[]
 for(const stem of model.wood.slice(1)){
  const a=stem.points[0].p,b=tip(stem.points)
  const dir=b.clone().sub(a),size=dir.length()
  const axis=dir.clone().cross(up).normalize()
  const center=a.clone().addScaledVector(dir,.67)
  const k=pos.length/3
  for(const p of [a,b.clone().addScaledVector(dir,.19),
    center.clone().addScaledVector(axis,size*.44),center.clone().addScaledVector(up,size*.27),
    center.clone().addScaledVector(axis,-size*.44),center.clone().addScaledVector(up,-size*.265)])pos.push(p.x,p.y,p.z)
  for(let j=0;j<4;j++){
   const m=k+2+j,n=k+2+(j+1)%4
   index.push(k,m,n,k+1,n,m)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex(index)
 return g
}

function fans(model:TreeModel){
 const pos:number[]=[],normals:number[]=[],uv:number[]=[],color:number[]=[],index:number[]=[]
 for(const t of model.tips){
  const dir=t.end.clone().sub(t.start)
  const n=new T.Vector3().crossVectors(t.across,dir).normalize()
  const k=pos.length/3
  for(const v of [0,1])for(const u of [0,1]){
   const p=(v?t.end:t.start).clone().addScaledVector(t.across,u*2-1)
   pos.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z)
   uv.push((t.variant%4+.005+u*.99)*.25,1-(Math.floor(t.variant/4)+.995-.99*v)/3)
   color.push(t.color*.27,t.color*.236,t.color*.2)
  }
  index.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Int16BufferAttribute(normals.map(x=>Math.round(x*32767)),3,true))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Uint8BufferAttribute(color.map(x=>Math.round(x*255)),3,true))
 g.setIndex(index)
 return g
}

function surface(w:number,h:number){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c.getContext('2d')!
}

const size=192
// Original twig and conifer sprays. Local coordinates run up from the stem.
function detail(ctx:CanvasRenderingContext2D,j:number,summer=false){
 const r=random(j*43271+519)
 const needles=j>=4&&j<8,berry=j>=8
 const bloom=summer?random(943+j*541):undefined
 ctx.save();ctx.translate((j%4+.5)*size,(1+Math.floor(j/4))*size)
 ctx.beginPath();ctx.rect(-size*.47,-size*.965,size*.94,size*.957);ctx.clip()
 ctx.lineCap='round';ctx.strokeStyle='#fff';ctx.fillStyle='#fff'
 const branch=(x:number,y:number,angle:number,length:number,width:number,depth:number)=>{
  const n=depth>2?5:depth>0?3:2
  const bend=sig(r)*.43
  for(let i=0;i<n;i++){
   const a=angle+bend*i/n+sig(r)*.125
   const px=x,py=y
   x+=Math.sin(a)*length/n;y-=Math.cos(a)*length/n
   ctx.lineWidth=Math.max(.56,width*(1-i/n*.56))
   ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.stroke()
   if(bloom&&depth<=1){
    // Let the same fine stems carry alternating leaves. Use a separate
    // stream so drawing the blades never changes the branch pattern.
    for(const side of [-1,1]){
     const l=7+9*bloom(),w=l*(.33+.27*bloom())
     const shade=Math.round(136+bloom()*112)
     ctx.save()
     ctx.translate(x,y);ctx.rotate(a+side*(.25+bloom()*1.58))
     ctx.fillStyle='rgb('+shade+','+shade+','+shade+')'
     ctx.beginPath();ctx.moveTo(0,0)
     ctx.bezierCurveTo(w,-l*.12,w*.87,-l*.63,0,-l)
     ctx.bezierCurveTo(-w*.94,-l*.68,-w*.98,-l*.22,0,0)
     ctx.fill()
     ctx.globalAlpha=.31;ctx.lineWidth=.74
     ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-l*.84);ctx.stroke()
     ctx.restore()
    }
   }
   if(needles){
    const count=depth===0?9:6
    for(let k=0;k<count;k++){
     const f=r()
     const xo=px+(x-px)*f,yo=py+(y-py)*f,side=k%2===0?-1:1
     const a1=a+side*(.14+.97*r()),needle=5+r()*10
     ctx.lineWidth=.67+r()*.74
     ctx.beginPath();ctx.moveTo(xo,yo);ctx.lineTo(xo+Math.sin(a1)*needle,yo-Math.cos(a1)*needle);ctx.stroke()
    }
   }
   if(berry&&depth<2){
    const d=r()>.5?1:-1,l=6+r()*7
    for(const side of [d,-d]){
     const o=a+side*(.45+r()*.89)
     ctx.beginPath();ctx.ellipse(x+Math.sin(o)*l*.88,y-Math.cos(o)*l*.88,l,l*.42,o-pi*.5,0,2*pi);ctx.fill()
    }
   }
   if(depth===0&&i===n-1&&r()<.54){
    ctx.beginPath();ctx.arc(x,y,.49+r()*.71,0,2*pi);ctx.fill()
   }
   if(depth>0&&(i>0||r()>.6)){
    const side=(i+j+depth)%2===0?-1:1
    branch(x,y,a+side*(.35+r()*.75),length*(.27+.27*r()),width*.62,depth-1)
   }
  }
 }
 branch(0,.3,sig(r)*.16,112+22*r(),2.6+r(),3)
 for(const side of [-1,1])branch(0,.1,side*(.12+.46*r()),73+r()*44,1.7+r(),2)
 ctx.restore()
}

// Three orthographic projections from one branch graph. The red, green and
// blue channels of each cell store coverage from front, side and overhead.
function project(model:TreeModel,atlas:CanvasRenderingContext2D,detail:HTMLCanvasElement,index:number,leavesOnly=false){
 const width=cell*2
 const scratch=surface(width,width)
 const k=width/span
 scratch.imageSmoothingQuality='high'
 atlas.imageSmoothingQuality='high' 
 for(let view=0;view<3;view++){
  const x=(v:V)=>view===1?v.z:v.x,y=(v:V)=>view===2?v.z:v.y
  scratch.save()
  scratch.translate(width*.5,view===2?width*.5:width*.944);scratch.scale(k,-k)
  scratch.strokeStyle='#fff';scratch.lineCap='round'
  if(!leavesOnly)for(const {points} of model.wood)for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j]
   scratch.lineWidth=Math.max(.73/k,a.r+b.r)
   scratch.beginPath();scratch.moveTo(x(a.p),y(a.p));scratch.lineTo(x(b.p),y(b.p));scratch.stroke()
  }
  scratch.globalAlpha=leavesOnly?.96:model.kind>=pine?.885:.695
  for(const t of model.tips){
   const w=t.across,axis=t.end.clone().sub(t.start)
   scratch.save()
   scratch.transform(x(w)*2,y(w)*2,-x(axis),-y(axis),x(t.end)-x(w),y(t.end)-y(w))
   scratch.drawImage(detail,t.variant%4*size,Math.floor(t.variant/4)*size,size,size,0,0,1,1)
   scratch.restore()
  }
  scratch.restore()
  scratch.globalCompositeOperation='source-in'
  scratch.fillStyle=['#f00','#0f0','#00f'][view]
  scratch.fillRect(0,0,width,width)
  atlas.drawImage(scratch.canvas,index%4*cell,Math.floor(index/4)*cell,cell,cell)
  scratch.globalCompositeOperation='source-over'
  scratch.clearRect(0,0,width,width)
 }
}
export function winterGrove(){
 const tips=surface(size*4,size*3)
 for(let i=0;i<12;i++)detail(tips,i)
 const atlas=surface(cell*4,cell*2)
 atlas.fillStyle='#000';atlas.fillRect(0,0,cell*4,cell*2)
 atlas.globalCompositeOperation='lighter'
 const shapes=[]
 for(let i=0;i<variants;i++){
  const model=grow(i)
  project(model,atlas,tips.canvas,i)
  shapes.push({wood:bark(model),tips:fans(model),shadow:shadowSprays(model)})
 }
 const map=new T.CanvasTexture(atlas.canvas)
 const foliage=new T.CanvasTexture(tips.canvas)
 return {shapes,map,foliage}
}

// A diamond inside each spray leaves gaps in the depth-only shadow pass.
// The projected area still follows the individual shoot's tilt and roll.
function leafShade(model:TreeModel){
 const p:number[]=[],index:number[]=[]
 for(const {start,end,across} of model.tips){
  const i=p.length/3
  const mid=start.clone().lerp(end,.55)
  for(const v of [start,mid.clone().addScaledVector(across,.82),end,mid.addScaledVector(across,-.82)])p.push(v.x,v.y,v.z)
  index.push(i,i+1,i+2,i,i+2,i+3)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geometry.setIndex(index)
 return geometry
}

// Recreate only the five deterministic broadleaf graphs on the first switch
// to June. The near sprays, far coverage and shadows share one set of tips.
export function summerGrove(){
 const tips=surface(size*4,size)
 for(let j=0;j<4;j++)detail(tips,j,true)
 const atlas=surface(cell*4,cell*2)
 atlas.fillStyle='#000';atlas.fillRect(0,0,cell*4,cell*2)
 atlas.globalCompositeOperation='lighter'
 const shapes=[]
 for(let i=0;i<pine;i++){
  const model=grow(i)
  for(const shoot of model.tips){
   shoot.across.multiplyScalar(1.27)
   shoot.end.lerp(shoot.start,-.12)
  }
  project(model,atlas,tips.canvas,i,true)
  shapes.push({tips:fans(model),shadow:leafShade(model)})
 }
 return {shapes,map:new T.CanvasTexture(atlas.canvas),foliage:new T.CanvasTexture(tips.canvas)}
}
