import type {QuayTiles} from './quays'

type Index={
 x0:number,z0:number,xyz:number[],tris:number[],
 base:Uint16Array,head:Uint32Array,next:Uint32Array
}

/** Both resolutions draw the same clipped caps. Index those faces once,
 * independently of streaming, and leave separate decks to Navigation. */
export function quayFloor(tiles:QuayTiles):(x:number,z:number)=>number|undefined{
 const rows=new Map<number,Map<number,Index>>()
 for(const [key,[cells,xyz,tris]] of Object.entries(tiles)){
  const [tx,tz]=key.split('_').map(Number)
  let row=rows.get(tz)
  if(!row)rows.set(tz,row=new Map())
  // Each replaced 8 m cell owns sixteen 2 m buckets. Zero marks an
  // untouched cell in base and the end of a face list in head/next.
  const base=new Uint16Array(32*32),head=new Uint32Array(1+16*cells.length)
  const next=new Uint32Array(1+tris.length/3)
  for(let i=0;i<cells.length;i++)base[cells[i]]=1+16*i
  row.set(tx,{x0:tx*256-128,z0:tz*256-128,xyz,tris,base,head,next})
  // scripts/quays.py clips before triangulating each 2 m square. A face
  // lies in just one square, even when a vertex touches the next square.
  for(let t=0;t<tris.length;t+=3){
   const a=3*tris[t],b=3*tris[t+1],c=3*tris[t+2]
   const i=Math.floor(Math.min(xyz[a],xyz[b],xyz[c])/200)
   const j=Math.floor(Math.min(xyz[a+2],xyz[b+2],xyz[c+2])/200)
   const k=base[(i>>2)+32*(j>>2)]+(i&3)+4*(j&3),id=1+t/3
   next[id]=head[k];head[k]=id
  }
 }
 const at=(x:number,z:number,u:number,v:number)=>{
  const tile=rows.get(Math.floor((v+64)/128))?.get(Math.floor((u+64)/128))
  if(!tile)return
  const {x0,z0,xyz,tris,base,head,next}=tile
  const i=u-x0/2,j=v-z0/2,start=base[(i>>2)+32*(j>>2)]
  if(!start)return
  const px=(x-x0)*100,pz=(z-z0)*100
  for(let id=head[start+(i&3)+4*(j&3)];id;id=next[id]){
   const t=(id-1)*3,a=3*tris[t],b=3*tris[t+1],c=3*tris[t+2]
   const dx=px-xyz[a],dz=pz-xyz[a+2]
   const bx=xyz[b]-xyz[a],bz=xyz[b+2]-xyz[a+2]
   const cx=xyz[c]-xyz[a],cz=xyz[c+2]-xyz[a+2]
   const det=bx*cz-bz*cx
   const s=(dx*cz-dz*cx)/det,r=(bx*dz-bz*dx)/det
   if(s>=-1e-9&&r>=-1e-9&&s+r<=1+1e-9)
    return (xyz[a+1]*(1-s-r)+xyz[b+1]*s+xyz[c+1]*r)*.01
  }
  return -1.6
 }
 return (x,z)=>{
  const i=Math.floor(x/2),j=Math.floor(z/2),y=at(x,z,i,j)
  if(y!==-1.6)return y
  // A shoreline ending exactly on a grid line can have a dry face only
  // on the other side. Test that face at the original point, without bias.
  if(x===2*i&&z===2*j)return Math.max(y,at(x,z,i-1,j)??y,at(x,z,i,j-1)??y,at(x,z,i-1,j-1)??y)
  if(x===2*i)return at(x,z,i-1,j)??y
  if(z===2*j)return at(x,z,i,j-1)??y
  return y
 }
}
