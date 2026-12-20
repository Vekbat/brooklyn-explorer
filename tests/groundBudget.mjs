import assert from 'node:assert/strict'

// Inspect what the driver actually linked. Unused uniforms in the common
// shader source do not consume units, but every element of an active array does.
export async function groundBudget(page){
 const result=await page.evaluate(()=>{
  const {renderer,scene}=window.bk,gl=renderer.getContext()
  const limit=gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)
  const samplers=new Set(Object.getOwnPropertyNames(WebGL2RenderingContext)
   .filter(k=>/^(?:UNSIGNED_INT_|INT_)?SAMPLER_/.test(k))
   .map(k=>gl[k]))
  const programs=new Set(),tiles=[]
  scene.traverse(o=>{
   if(!o.material?.defines?.NEAR_GROUND)return
   const pr=renderer.properties.get(o.material).currentProgram?.program
   if(!pr||programs.has(pr))return
   programs.add(pr)
   const linked=gl.getProgramParameter(pr,gl.LINK_STATUS)
   const units={}
   if(linked)for(let i=0;i<gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i++){
    const u=gl.getActiveUniform(pr,i)
    if(u&&samplers.has(u.type))units[u.name]=u.size
   }
   tiles.push({linked,units,count:Object.values(units).reduce((a,b)=>a+b,0)})
  })
  return {limit,tiles}
 })
 assert(result.tiles.length,'No detailed ground tile rendered')
 for(const tile of result.tiles){
  assert(tile.linked&&tile.units.classes&&tile.units.photo,JSON.stringify(tile))
  assert(tile.count<=Math.min(16,result.limit),'Ground exceeds the mobile texture budget '+JSON.stringify(tile))
 }
 return result
}
