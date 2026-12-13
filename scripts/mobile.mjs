/** Reduce the largest texture allocations, transfer and decode cost on mobile Safari. */
import sharp from 'sharp'
import {mkdir, readdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../public/',import.meta.url)))
for(const d of ['world/ground','material'])await mkdir('mobile/'+d,{recursive:true})
for(const [name,w] of [['world/outer.webp',2048],['world/approach.webp',1280],['world/land.png',1024],['world/paving.png',1792],['material/sky.webp',2048]]){
 await sharp(name).resize({width:w}).toFile('mobile/'+name)
}
for(const name of await readdir('world/ground')){
 if(!name.endsWith('.webp'))continue
 const image=sharp('world/ground/'+name)
 if((await image.metadata()).width>1024)await image.resize(1024).webp({quality:86}).toFile('mobile/world/ground/'+name)
}
