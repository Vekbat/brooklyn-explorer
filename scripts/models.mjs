import fs from 'node:fs/promises'
import {NodeIO} from '@gltf-transform/core'
import {simplify,prune,weld,textureCompress} from '@gltf-transform/functions'
import {MeshoptSimplifier} from 'meshoptimizer'
import sharp from 'sharp'
const items=JSON.parse(await fs.readFile('data/props.json','utf8'))
const io=new NodeIO()
await MeshoptSimplifier.ready
await fs.mkdir('public/models',{recursive:true})
for(const [k,files] of Object.entries(items))for(const id of files){
 const doc=await io.read('cache/glbs/'+id+'.glb')
 const people=k==='people'
 for(const m of doc.getRoot().listMaterials()){
  m.setMetallicRoughnessTexture(null).setNormalTexture(null).setOcclusionTexture(null)
 }
 await doc.transform(prune(),weld(),
 simplify({simplifier:MeshoptSimplifier,ratio:people?.32:.24,error:people?.003:.004}),
 textureCompress({encoder:sharp,targetFormat:'jpeg',resize:people?[512,512]:[768,768],quality:86}))
 const p=doc.getRoot().listMeshes()[0].listPrimitives()[0]
 console.log(id,Math.round(p.getIndices().getCount()/3),p.getAttribute('POSITION').getMax([]).map(x=>x.toFixed(2)).join(','))
 await io.write('public/models/'+id+'.glb',doc)
}
