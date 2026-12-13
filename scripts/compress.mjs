// Only creates sidecars for models and text resources where the saving is meaningful.
// PNG/WebP/JPEG and deflated GIS layers are already compressed.
import {readdir,readFile,writeFile} from 'node:fs/promises'
import {gzip} from 'node:zlib'
import {promisify} from 'node:util'
if(process.env.VERCEL){
 console.log('Skipping precompressed .gz sidecars on Vercel (edge compression handles responses)')
 process.exit(0)
}
const encode=promisify(gzip)
const root=new URL('../dist/',import.meta.url)
let before=0,after=0,count=0
for(const asset of await readdir(root,{recursive:true})){
 if(!/\.(js|json|html|css|glb)$/.test(asset))continue
 const file=new URL(asset,root)
 const data=await readFile(file)
 if(data.length<1536)continue
 const compressed=await encode(data,{level:9})
 if(compressed.length>data.length*.92)continue
 await writeFile(new URL(asset+'.gz',root),compressed)
 before+=data.length;after+=compressed.length;count++
}
console.log(`Saved ${((before-after)/1e6).toFixed(2)} MB across ${count} compressed resources`)
