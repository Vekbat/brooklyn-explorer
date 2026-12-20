import {unzlibSync, strFromU8} from 'fflate'
import * as T from 'three'
export const tileOf=(x:number)=>Math.floor((x+128)/256)
export const tileKey=(x:number,z:number)=>tileOf(x)+'_'+tileOf(z)
export const clamp=T.MathUtils.clamp
export const rad=Math.PI/180
export const touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>1
export type Block=[id:number,style:number,base:number,top:number,floors:number,seed:number,retail:number,rings:number[][],address:string,baseFlag:number]
export type Relief=[x:number,z:number,step:number,w:number,d:number,height:number[]]
export type Distant=[base:number,h:number,ring:number[],id:number,style?:number,ground?:number]
export async function binary(path:string){
 const r=await fetch('/world/'+path+'.bin')
 if(!r.ok)throw Error('Failed to load '+path+' ('+r.status+')')
 return unzlibSync(new Uint8Array(await r.arrayBuffer()))
}
export const records=async <A>(path:string):Promise<A>=>JSON.parse(strFromU8(await binary(path)))
export async function texture(path:string,repeat=false,aniso=2){
 const mobile=touch&&(/^(world\/(?:outer\.webp|approach\.webp|land\.png|paving\.png|ground\/-?[01]_-?[01]\.webp)|material\/sky\.webp)$/.test(path))
 const url=(mobile?'/mobile/':'/')+path
 let tex:T.Texture
 if((path.startsWith('world/ground/')||path==='world/approach.webp')&&typeof createImageBitmap==='function'){
  // Avoid decoding the first time a streetscape or a reflection needs this tile.
  const response=await fetch(url)
  if(!response.ok)throw Error('Failed to load '+path+' ('+response.status+')')
  const blob=await response.blob()
  try{
   const page=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'})
   tex=new T.Texture(page)
   tex.addEventListener('dispose',()=>page.close())
  }catch{
   // Older Safari implementations support only part of ImageBitmapOptions.
   const object=URL.createObjectURL(blob)
   try{tex=await new T.TextureLoader().loadAsync(object)}finally{URL.revokeObjectURL(object)}
  }
 }else tex=await new T.TextureLoader().loadAsync(url)
 tex.flipY=false
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=aniso
 tex.colorSpace=T.NoColorSpace
 tex.needsUpdate=true
 return tex
}
// One R8 sampler for all surveys. Two pages cover Brooklyn, overlapping
// by two metres to keep bilinear filtering continuous across z = -256.
// The third page runs north/south to stay within 4096 px on mobile.
// The north survey supersedes the right edge of page 0 and uses only
// 3840 columns of page 2. Split the 1280 m east survey between those two
// free strips. Each includes its neighbour's texel for linear filtering.
const page=4096*2048,eastSplit=1056
export function roadIndex(x:number,z:number){
 const i=Math.floor(x),j=Math.floor(z)
 if(i>=2688&&i<4480&&j>=-4224&&j< -128)return 3*page+(i-2688)*4096+j+4224
 if(i>=1152&&i<2688&&j>=-4224&&j< -3968)return 3*page+(1792+j+4224)*4096+i-1152
 if(i>=640&&i<2688&&j>=-3968&&j< -128)return 2*page+(i-640)*4096+j+3968
 if(i>=1408&&i<2688&&j>=-128&&j<1664){
  const u=i-1408
  return (j+128)*4096+(u<eastSplit?3000+u:2*page+3841+u-eastSplit)
 }
 if(i< -2304||i>=1792||j< -2303||j>=1791)return -1
 return i+2304+(j< -256?(j+2303)*4096:page+(j+257)*4096)
}
export async function inkBoundary(){
 const [bytes,north,east,full]=await Promise.all([binary('roadmask'),binary('wburg-roadmask'),binary('east-roadmask'),binary('full-roadmask')])
 if(bytes.length!==2*page||north.length!==page||east.length!==1280*1792||full.length!==page)throw Error('Roadbed mask dimensions changed')
 const data=new Uint8Array(4*page)
 data.set(full,3*page)
 data.set(bytes.subarray(4096,page+4096))
 data.set(bytes.subarray(page-4096,2*page-4096),page)
 data.set(north,2*page)
 for(let j=0;j<1792;j++){
  const start=j*1280
  data.set(east.subarray(start,start+eastSplit+1),j*4096+3000)
  data.set(east.subarray(start+eastSplit-1,start+1280),2*page+j*4096+3840)
 }
 const tex=new T.DataArrayTexture(data,4096,2048,4)
 tex.format=T.RedFormat
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.generateMipmaps=false;tex.needsUpdate=true
 return tex
}
function metres(a:Int16Array,stride:number,u:number,v:number){
 const i=Math.min(u|0,stride-2),j=Math.min(v|0,a.length/stride-2),f=u-i,g=v-j,n=i+j*stride
 return ((a[n]*(1-f)+a[n+1]*f)*(1-g)+(a[n+stride]*(1-f)+a[n+stride+1]*f)*g)*.02
}
export class HeightField {
 constructor(public data:Int16Array,public islands:Relief[]=[],public north?:Int16Array,public east?:Int16Array,public full?:Int16Array){ }
 static async open(){
  const [bytes,islands,approach,north,east,full]=await Promise.all([binary('terrain'),records<Relief[]>('islands'),
   records<Relief>('approach'),binary('wburg-terrain'),binary('east-terrain'),binary('full-terrain')])
  islands.push(approach)
  if(full.byteLength!==1665*1921*2||bytes.byteLength!==2049*2049*2||north.byteLength!==1153*1921*2||east.byteLength!==(513*897+65*65)*2)throw Error('Terrain size mismatch')
  const n=new Int16Array(north.buffer,north.byteOffset,north.byteLength/2)
  const e=new Int16Array(east.buffer,east.byteOffset,east.byteLength/2)
  // Bedford crosses the BQE on a deck. Patch the bare-earth trench only
  // within the original northern grid, without rewriting its source pack.
  const deck=e.subarray(513*897)
  for(let j=0;j<65;j++)n.set(deck.subarray(j*65,j*65+65),(1272+j)*1153+743)
  // Decode centimetre-step differences in place, then apply the corrections
  // over the old grid at its exact shared sample coordinates.
  const f=new Int16Array(full.buffer,full.byteOffset,full.byteLength/2)
  for(let i=1;i<f.length;i++)f[i]+=f[i-1]
  for(let j=0;j<1793;j++)for(let i=0;i<769;i++)f[(j+128)*1665+i]+=n[j*1153+384+i]
  return new HeightField(new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2),islands,n,e.subarray(0,513*897),f)
 }
 at(x:number,z:number){
  if(this.full&&x>=1152&&x<=4480&&z>=-4224&&z<=-384)
   return metres(this.full,1665,(x-1152)*.5,(z+4224)*.5)
  if(this.east&&x>=1664&&x<=2688&&z>=-128&&z<=1664)
   return metres(this.east,513,(x-1664)*.5,(z+128)*.5)
  if(this.north&&x>=384&&x<=2688&&z>=-3968&&z<=-128)
   return metres(this.north,1153,(x-384)*.5,(z+3968)*.5)
  if(x< -2304||z< -2176)for(const [ox,oz,s,w,d,p] of this.islands){
   const u=(x-ox)/s,v=(z-oz)/s
   if(u<0||v<0||u>=w-1||v>=d-1)continue
   const i=u|0,j=v|0,n=j*w+i,f=u-i,g=v-j
   return Math.max(-1.6,((p[n]*(1-f)+p[n+1]*f)*(1-g)+(p[n+w]*(1-f)+p[n+w+1]*f)*g)*.05)
  }
  return metres(this.data,2049,clamp(x*.5+1152,0,2047.99999),clamp(z*.5+1152,0,2047.99999))
 }
}
export function winding(r:number[],x:number,z:number){
 let inside=false
 for(let i=0,j=r.length-2;i<r.length;j=i,i+=2) {
  const xi=r[i],zi=r[i+1],xj=r[j],zj=r[j+1]
  if((zi>z)!=(zj>z) && x<(xj-xi)*(z-zi)/(zj-zi)+xi)inside=!inside
 }
 return inside
}
export function contains(rings:number[][],x:number,z:number){
 return winding(rings[0],x,z)&&!rings.slice(1).some(r=>winding(r,x,z))
}
export function extents(r:number[]){
 let l=Infinity,t=Infinity,b=-Infinity,a=-Infinity
 for(let j=0;j<r.length;j+=2){l=Math.min(l,r[j]);a=Math.max(a,r[j]);t=Math.min(t,r[j+1]);b=Math.max(b,r[j+1])}
 return {l,t,a,b,x:(l+a)*.5,z:(t+b)*.5}
}
export class Streets {
 hash=new Map<number,Block[]>()
 constructor(public blocks:Block[],public heights:HeightField) {
  for(const b of blocks) {
   const {l,t,a,b:s}=extents(b[7][0])
   for(let x=Math.floor((l-1)/32);x<=Math.floor((a+1)/32);x++)
   for(let z=Math.floor((t-1)/32);z<=Math.floor((s+1)/32);z++){
    const k=x*4096+z
    if(!this.hash.has(k))this.hash.set(k,[])
    this.hash.get(k)!.push(b)
   }
  }
 }
 candidates(x:number,z:number){return this.hash.get(Math.floor(x/32)*4096+Math.floor(z/32))||[]}
 touches(b:Block,x:number,z:number,r:number){
   if(contains(b[7],x,z))return true
   if(r<=0)return false
   for(const p of b[7])for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const a=x-p[j],d=z-p[j+1],u=p[i]-p[j],v=p[i+1]-p[j+1]
    const f=clamp((a*u+d*v)/(u*u+v*v||1),0,1)
    if((a-u*f)**2+(d-v*f)**2<r*r)return true
   }
   return false
 }
 roof(x:number,z:number,r:number,min:number){
  let top=min
  for(const b of this.candidates(x,z))if(b[3]>top&&this.touches(b,x,z,r))top=b[3]
  return top
 }
 solid(x:number,z:number,y?:number,r=.31){return !!this.blockAt(x,z,y,r)}
 blockAt(x:number,z:number,y?:number,r=.31){
  for(const b of this.candidates(x,z)){
   if(y!==undefined && (y>b[3]+.3||(!b[9]&&y<b[2]-.1)))continue
   if(y===undefined&&!b[9])continue
   if(this.touches(b,x,z,r))return b
  }
 }
 free(x:number,z:number){return this.heights.at(x,z)>.12&&!this.solid(x,z)}
 nearby(x:number,z:number,limit=72):[number,number]|null{
  if(this.free(x,z))return [x,z]
  for(let d=.6;d<=limit;d+=.8)for(let i=0;i<32;i++){
   const a=i*.19634954,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d
   if(this.free(u,v))return [u,v]
  }
  return null
 }
}
export type Atlas={roads:[string,number[],string,number][],parks:number[][][],zones:Record<string,number[][][]>,boundary:number[][][],core:number[][][]}
