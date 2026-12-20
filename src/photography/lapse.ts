import {zlibSync} from 'fflate'

export function surface(world:HTMLCanvasElement,longEdge:number){
 const c=document.createElement('canvas')
 const scale=Math.min(1,longEdge/Math.max(world.width,world.height))
 // H.264 encoders on phones expect even dimensions.
 c.width=Math.max(2,2*Math.round(world.width*scale/2))
 c.height=Math.max(2,2*Math.round(world.height*scale/2))
 return c
}
export function copy(c:HTMLCanvasElement,source:HTMLCanvasElement){
 const ctx=c.getContext('2d',{alpha:false})!
 ctx.drawImage(source,0,0,c.width,c.height)
 return ctx
}

// APNG uses ordinary PNG image data for frame zero. Each subsequent full
// frame gets its own zlib stream, so even old PNG readers see a real still.
const be=(n:number)=>new Uint8Array([n>>>24,n>>>16,n>>>8,n])
const crcTable=Uint32Array.from({length:256},(_,v)=>{
 for(let b=0;b<8;b++)v=(v>>>1)^(v&1?0xedb88320:0)
 return v
})
function chunk(name:string,...parts:Uint8Array[]){
 const n=parts.reduce((n,p)=>n+p.length,0),bytes=new Uint8Array(n+12)
 bytes.set(be(n));bytes.set(new TextEncoder().encode(name),4)
 let pos=8,crc=-1
 for(const p of parts){bytes.set(p,pos);pos+=p.length}
 for(let i=4;i<pos;i++)crc=(crc>>>8)^crcTable[(crc^bytes[i])&255]
 bytes.set(be(~crc),pos)
 return bytes
}
function animation(c:HTMLCanvasElement,frames:Uint8ClampedArray[]){
 const {width:w,height:h}=c
 if(frames.length<2)throw Error('Too few frames')
 const size=[be(w),be(h)]
 const parts=[new Uint8Array([137,80,78,71,13,10,26,10]),
  chunk('IHDR',...size,new Uint8Array([8,2,0,0,0])),
  chunk('acTL',be(frames.length),be(0))]
 let seq=0
 const row=new Uint8Array(h*(1+w*3))
 const delay=Math.round(6000/frames.length)
 frames.forEach((rgba,i)=>{
  // PNG Sub predictor. Omit the opaque alpha channel.
  let p=0,k=0
  for(let y=0;y<h;y++){
   row[p++]=1
   for(let x=0;x<w;x++,k+=4){
    for(let j=0;j<3;j++)row[p++]=rgba[k+j]-(x?rgba[k+j-4]:0)
   }
  }
  const data=zlibSync(row,{level:2})
  const ms=i===frames.length-1?delay+500:delay
  parts.push(chunk('fcTL',be(seq++),...size,be(0),be(0),new Uint8Array([ms>>8,ms,3,232,0,0])),
   i?chunk('fdAT',be(seq++),data):chunk('IDAT',data))
 })
 return new Blob([...parts,chunk('IEND')],{type:'image/apng'})
}

/** Fixed-size 2D copy. The renderer can change resolution during a take,
 * and its WebGL drawing buffer only survives until the frame is presented. */
export class Lapse{
 private video:HTMLCanvasElement
 private small:HTMLCanvasElement
 private samples:Uint8ClampedArray[]=[]
 private stream?:MediaStream
 private recorder?:MediaRecorder
 private chunks:Blob[]=[]
 private finishVideo?:(blob?:Blob)=>void
 private timeout=0
 private cancelled=false
 poster=''
 constructor(world:HTMLCanvasElement){
  this.video=surface(world,1280)
  this.small=surface(world,400)
  this.small.getContext('2d',{alpha:false,willReadFrequently:true})
 }
 private record(){
  try{
   if(!this.video.captureStream||typeof MediaRecorder==='undefined')return
   const stream=this.stream=this.video.captureStream(24)
   for(const type of ['video/mp4;codecs=avc1.42E020','video/mp4','video/webm;codecs=vp8','video/webm']){
    if(!MediaRecorder.isTypeSupported(type))continue
    try{
     const rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:4_000_000})
     rec.ondataavailable=e=>{if(e.data.size)this.chunks.push(e.data)}
     rec.onstop=()=>{
      const mime=rec.mimeType.split(';')[0]||type.split(';')[0]
      this.finishVideo?.(this.chunks.length?new Blob(this.chunks,{type:mime}):undefined)
     }
     rec.onerror=()=>this.release()
     rec.start()
     this.recorder=rec
     return
    }catch{/* Negotiated format can still lack a hardware encoder. */}
   }
  }catch{/* captureStream may be restricted by the browser. */}
  this.release()
 }
 frame(world:HTMLCanvasElement,progress:number){
  const first=!this.samples.length
  if(first){
   copy(this.video,world)
   this.record()
  }
  if(this.recorder)copy(this.video,world)
  // Retain a bounded backup (~11 MB for a 3:2 frame), even when an encoder
  // is present. Some devices only report an encoder failure on stop.
  if(first||progress>=this.samples.length/24){
   const c=this.small,ctx=copy(c,world)
   this.samples.push(ctx.getImageData(0,0,c.width,c.height).data)
   if(!this.poster||progress<.025)this.poster=c.toDataURL('image/jpeg',.85)
  }
 }
 async finish(){
  const rec=this.recorder
  let video:Blob|undefined
  if(rec?.state==='recording'){
   video=await new Promise<Blob|undefined>(resolve=>{
    this.finishVideo=resolve
    this.timeout=window.setTimeout(()=>resolve(undefined),3500)
    try{rec.stop()}catch{resolve(undefined)}
   })
  }
  this.release()
  if(this.cancelled)return
  return video??animation(this.small,this.samples)
 }
 private release(){
  clearTimeout(this.timeout)
  this.finishVideo?.()
  this.finishVideo=undefined
  const rec=this.recorder
  if(rec){
   rec.onstop=rec.onerror=rec.ondataavailable=null
   if(rec.state!=='inactive')try{rec.stop()}catch{}
  }
  this.recorder=undefined
  this.stream?.getTracks().forEach(t=>t.stop())
  this.stream=undefined
  this.chunks=[]
 }
 cancel(){
  this.cancelled=true
  this.release()
  this.samples=[]
  this.video.width=this.small.width=1
 }
}
