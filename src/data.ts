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
// One channel for roadbed coverage. Keep striping inside the actual curb line.
// Texture origin and world resolution follow scripts/ramps.py.
export async function inkBoundary(){
 const bytes=await binary('roadmask')
 if(bytes.length!==4096*4096)throw Error('Roadbed mask dimensions changed')
 const tex=new T.DataTexture(bytes,4096,4096,T.RedFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.generateMipmaps=false;tex.needsUpdate=true
 return tex
}
export class HeightField {
 constructor(public data:Int16Array,public islands:Relief[]=[]){ }
 static async open(){
  const [bytes,islands,approach]=await Promise.all([binary('terrain'),records<Relief[]>('islands'),records<Relief>('approach')])
  islands.push(approach)
  if(bytes.byteLength!==2049*2049*2)throw Error('Terrain size mismatch')
  return new HeightField(new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2),islands)
 }
 at(x:number,z:number){
  if(x< -2304||z< -2176)for(const [ox,oz,s,w,d,p] of this.islands){
   const u=(x-ox)/s,v=(z-oz)/s
   if(u<0||v<0||u>=w-1||v>=d-1)continue
   const i=u|0,j=v|0,n=j*w+i,f=u-i,g=v-j
   return Math.max(-1.6,((p[n]*(1-f)+p[n+1]*f)*(1-g)+(p[n+w]*(1-f)+p[n+w+1]*f)*g)*.05)
  }
  const a=this.data,u=clamp(x*.5+1152,0,2047.99999),v=clamp(z*.5+1152,0,2047.99999)
  const i=u|0,j=v|0, f=u-i,g=v-j, n=i+j*2049
  return ((a[n]*(1-f)+a[n+1]*f)*(1-g)+(a[n+2049]*(1-f)+a[n+2050]*f)*g)*.02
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
