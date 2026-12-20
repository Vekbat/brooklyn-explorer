// Inspect the actual masks selected at runtime, including Williamsburg overrides.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'

const revised=area=>new Set(JSON.parse(readFileSync('data/'+area+'-ground.json')).revised)
const east=revised('east'),north=revised('wburg')
const masks=new Map()
async function sample(x,z){
 const i=Math.floor((x+128)/256),j=Math.floor((z+128)/256),key=i+'_'+j
 if(!masks.has(key)){
  const prefix=east.has(key)?'east-':north.has(key)?'wburg-':''
  const {data,info}=await sharp('public/world/ground/'+prefix+key+'.png').raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height,info.channels],[1024,1024,4])
  for(let n=0;n<data.length;n+=4){
   if(data[n+2]&&(data[n]||data[n+1]>127))assert.fail('Turf covers a road or walk in '+key+' at '+n/4)
  }
  masks.set(key,data)
 }
 const u=Math.floor(4*(x-i*256+128)),v=Math.floor(4*(z-j*256+128))
 return masks.get(key)[(u+v*1024)*4+2]
}
for(const [x,z] of [
 // Pratt sculpture lawn, east quad and Clinton Avenue gardens on both sides.
 [1550,-37],[1576,19.6],[1635,23],[1677,-36],[1664,24],[1663.9,24],
 [1251,-27],[1252,2],[1269,130],[1234,109],[1291,259],
 // Meadow straddles four tiles.
 [1647,-910],[1647,-888],[1689,-916],[1678,-884]
])assert.equal(await sample(x,z),255,'Missing turf at '+[x,z])
for(const [x,z] of [
 // Quad crossing, Ryerson Street, walks to the stoops, meadow gate and loop.
 [1595,21],[1566,11],[1250,-21.3],[1251,7.1],[1270,136.4],
 [1711,-863],[1701,-873],[1692,-882],[1662,-922],[1678,-870]
])assert.equal(await sample(x,z),0,'Blocked path at '+[x,z])
assert.equal(masks.size,8)
console.log('East lawn masks, street and walk clearance verified on',masks.size,'tiles')
