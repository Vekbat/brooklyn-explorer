import * as T from 'three'
import type {Furnishing} from './streets'
import type {XZ} from './kit'

// Two metres per texel. Store illuminance, not colour, so one texture works
// across twilight and night. The mast arm projects 2.68 m toward the road.
export function lampPools(tiles:Record<string,Furnishing>,lanterns:XZ[]) {
 const width=3392,depth=2880,light=new Uint8Array(width*depth)
 const pool=(x:number,z:number,r:number,power:number)=>{
  const u=(x+2304)/2-.5,v=(z+3968)/2-.5
  for(let j=Math.max(0,Math.floor(v-r));j<=Math.min(depth-1,v+r);j++)
   for(let i=Math.max(0,Math.floor(u-r));i<=Math.min(width-1,u+r);i++){
    const d=((i-u)**2+(j-v)**2)/(r*r)
    if(d>=1)continue
    const idx=i+j*width
    light[idx]=Math.min(255,light[idx]+Math.round(power*(1-d)**2/(1+d*3)))
   }
 }
 for(const tile of Object.values(tiles))for(const [kind,x,z,a] of tile.f)
  if(kind==='lamp')pool(x+2.68*Math.sin(a),z+2.68*Math.cos(a),7.6,255)
 // The custom streetscapes register lamp centres while building the
 // geometry. They can be on a raised deck or absent from the street pack.
 for(const [x,z] of lanterns)pool(x,z,5.35,232)
 // The canopy carries its own ring of bulbs above the turntable.
 pool(-793.35,-1492.1,9.5,248)
 const tex=new T.DataTexture(light,width,depth,T.RedFormat)
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.needsUpdate=true;tex.generateMipmaps=false
 return tex
}
