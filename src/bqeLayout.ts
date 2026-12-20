import survey from '../data/bqeCut.json'
import type {XZ} from './kit'

// Keep the same orthonormal frame as Bedford's open cut. In particular,
// the first two retaining walls start at exactly its north endpoints.
const dx=43/Math.hypot(43,101),dz=-101/Math.hypot(43,101)
export const toWorld=(u:number,v:number):XZ=>[1908+dx*u-dz*v,-1300+dz*u+dx*v]
export const toRoad=(x:number,z:number):XZ=>[dx*(x-1908)+dz*(z+1300),dx*(z+1300)-dz*(x-1908)]

export const openings=survey.cuts.map(([a,b,c,d],i)=>{
 // Traverse the two skew fascias and the two retaining walls in order.
 const ring=[a,b,d,c]
 const planes=ring.map(([u,v],j)=>{
  const [s,t]=ring[(j+1)%4]
  const l=Math.hypot(s-u,t-v),x=(t-v)/l,y=(u-s)/l
  return [x,y,-x*u-y*v]
 })
 return {ring,planes,lo:Math.min(a[0],b[0]),hi:Math.max(c[0],d[0]),i}
})

export function insideBqeCut(x:number,z:number){
 if(x<1950||x>2310||z< -2140||z> -1430)return false
 const [u,v]=toRoad(x,z)
 return openings.some(({lo,hi,planes})=>u>=lo&&u<=hi&&planes.every(([a,b,c])=>a*u+b*v+c>=-1e-5))
}

// Derive the shader and walking exclusion directly from the same four
// half-planes. Bounds avoid testing all six spans for every ground pixel.
function gl(n:number){return n.toFixed(9)}
export const bqeOpening=/*glsl*/`
 if(wp.x>1950.&&wp.x<2310.&&wp.z> -2140.&&wp.z< -1430.){
  vec2 offsetBQE=wp.xz-vec2(1908.,-1300.);
  vec3 uvBQE=vec3(dot(offsetBQE,vec2(${dx},${dz})),dot(offsetBQE,vec2(${-dz},${dx})),1.);
  ${openings.map(({lo,hi,planes})=>`if(uvBQE.x>=${gl(lo)}&&uvBQE.x<=${gl(hi)}&&
   ${planes.map(p=>`dot(uvBQE,vec3(${p.map(gl).join(',')}))>=0.`).join('&&')})discard;`).join('\n')}
 }`
