export type Print={id:string,title:string,subtitle:string,poster:string,file:Blob}
export const limit=12
const dbName='brooklyn.city.photo-roll.v1'
const store='prints'

/** Keep the roll separate from Saved. A private or full browser still has
 * a working camera and export buttons for the current session. */
export class Roll{
 prints:Print[]=[]
 persistent=true
 private db?:IDBDatabase
 readonly ready:Promise<void>
 constructor(){
  this.ready=new Promise(resolve=>{
   const session=()=>{this.persistent=false;resolve()}
   try{
    const open=indexedDB.open(dbName,1)
    open.onupgradeneeded=()=>open.result.createObjectStore(store,{keyPath:'id'})
    open.onblocked=open.onerror=session
    open.onsuccess=()=>{
     if(!this.persistent){open.result.close();return}
     const db=this.db=open.result
     db.onversionchange=()=>{db.close();session()}
     const read=db.transaction(store).objectStore(store).getAll()
     read.onsuccess=()=>{
      this.prints=read.result.reverse().slice(0,limit).filter(v=>v.file instanceof ArrayBuffer&&
       ['image/png','image/apng','video/mp4','video/webm'].includes(v.mime)&&
       typeof v.title==='string'&&typeof v.poster==='string'&&v.poster.startsWith('data:image/jpeg;'))
       .map(v=>({...v,file:new Blob([v.file],{type:v.mime})}))
      resolve()
     }
     read.onerror=session
    }
   }catch{session()}
  })
 }
 async change(item:Print,remove=false){
  await this.ready
  if(remove)this.prints=this.prints.filter(p=>item.id!==p.id)
  else this.prints.unshift(item)
  this.prints.length=Math.min(limit,this.prints.length)
  if(!this.db||!this.persistent)return
  try{
   // WebKit can open an ephemeral database but abort a Blob transaction.
   // Store encoded bytes, leaving MIME and the small JPEG preview separate.
   const file=remove?undefined:await item.file.arrayBuffer()
   if(!remove&&!this.prints.includes(item))return
   const tx=this.db.transaction(store,'readwrite'),table=tx.objectStore(store)
   if(remove)table.delete(item.id)
   else{
    table.put({...item,file,mime:item.file.type})
    const keys=table.getAllKeys()
    keys.onsuccess=()=>{for(const key of keys.result.slice(0,-limit))table.delete(key)}
   }
   await new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject()})
  }catch{this.persistent=false}
 }
}

export function print(title:string,subtitle:string,poster:string,file:Blob):Print{
 return {id:Date.now()+'-'+crypto.getRandomValues(new Uint32Array(2)).join('-'),title,subtitle,poster,file}
}

export function exportsFor(item:Print){
 const ext:Record<string,string>={'image/png':'png','image/apng':'apng','video/mp4':'mp4','video/webm':'webm'}
 const format=ext[item.file.type]
 const name='Brooklyn-'+item.id.split('-')[0]+'.'+format
 const file=new File([item.file],name,{type:item.file.type})
 const payload={files:[file],title:item.title}
 let shareable=false
 try{shareable=!!navigator.share&&navigator.canShare(payload)}catch{}
 return {format:format.toUpperCase(),share:shareable?()=>navigator.share(payload):undefined,download:()=>{
  const a=document.createElement('a')
  a.download=name;a.href=URL.createObjectURL(file)
  document.body.append(a);a.click();a.remove()
  // Give Safari time to hand the URL to its download manager.
  window.setTimeout(()=>URL.revokeObjectURL(a.href),30_000)
 }}
}
