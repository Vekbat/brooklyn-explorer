import type {Block} from './data'
type Add=(x:number,y:number,z:number,nx:number,ny:number,nz:number,u:number,width:number)=>void
/** 11 Hoyt. Model the migrating pairs of precast window bays as real folds in
 * the shell, so the silhouette, shadows and angled reflections all agree. */
export function hoytElevation(b:Block,edge:number,idx:number[],first:number,add:Add){
 const [,,base,top,floors,,,rings]=b,r=rings[0]
 const next=(edge+2)%r.length
 const x=r[edge],z=r[edge+1],dx=r[next]-x,dz=r[next+1]-z
 const length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length
 const count=[10,14,6,14][edge/2]||Math.ceil(length/3.29)
 const w=length/count,height=(top-base)/floors
 function projection(u:number,v:number){
  if(u<.0001||u>=count-.0001)return 0
  const c=Math.ceil(u*.5)-1
  const pos=u-c*2
  // One pair projects while its neighbors recede. Keep the common jamb fixed.
  const phase=(v+(c*3.45)+(edge===4?5:edge)*3.31)/13.5
  const r=phase-Math.floor(phase)
  const opening=Math.min(1,r*5,(1-r)*8)
  const depth=1.03*opening*(.5+.5*Math.cos(2*Math.PI*(r-.35)))**.38+.059
  const peak=.99+.052*Math.sin(v*.21+c*1.9)
  const t=Math.min(1,Math.max(0,Math.min(pos/peak,(2-pos)/(2-peak))))
  return (.64*t+.36*t*t)*depth*Math.min(1,v*.4)
 }
 const h=(i:number)=>base+height*i
 const send=(u:number,v:number,d:number,a:number,g:number,off:number)=>{
  const len=Math.hypot(1,a,g)
  add(x+tx*u*w+tz*d,h(v),z+tz*u*w-tx*d,(tz-a*tx)/len,-g/len,(-tx-a*tz)/len,off*w,w)
 }
 let index=first
 for(let j=0;j<count;j++)for(let k=0;k<4;k++){
  const u0=j+k*.25,u1=u0+.25
  for(let i=0;i<floors;i++){
   const a=projection(u0,i),b=projection(u1,i),c=projection(u0,i+1),d=projection(u1,i+1)
   const side=(b+d-a-c)*2/w
   const slope=(c+d-a-b)*.5/height
   send(u0,i,a,side,slope,k*.25);send(u0,i+1,c,side,slope,k*.25)
   send(u1,i,b,side,slope,k*.25+.25);send(u1,i+1,d,side,slope,k*.25+.25)
   idx.push(index,index+1,index+2,index+2,index+1,index+3)
   index+=4
  }
  // Cap projecting parapets against the mapped flat roof.
  const edge=(u:number,d:number)=>add(x+tx*u*w+tz*d,top,z+tz*u*w-tx*d,0,1,0,0,w)
  edge(u0,0);edge(u0,projection(u0,floors));edge(u1,0);edge(u1,projection(u1,floors))
  idx.push(index,index+2,index+1,index+2,index+3,index+1)
  index+=4
 }
}
