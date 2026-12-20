import type {HeightField} from './data'

// The existing elevated carriageway ends at (1908,-1300), bearing along
// (43,-101). U follows traffic, V measures across the six lanes. Both long
// edges of the NYC deck polygon cross the highway at U + 0.5 V ≈ constant.
const dx=43/Math.hypot(43,101),dz=-101/Math.hypot(43,101)
const half=13.22,length=156,front=52.36,back=76.92

export function insideBedfordCut(x:number,z:number){
 if(x<1890||x>1990||z< -1455||z> -1290)return false
 const u=dx*(x-1908)+dz*(z+1300),v=dx*(z+1300)-dz*(x-1908)
 return u>0&&u<length&&Math.abs(v)<half&&(u+.5*v<front||u+.5*v>back)
}

// Open the two mouths in the ground without discarding the walkable
// Bedford deck. Limit the cut to the inner range of the Wallabout LOD.
export const bedfordOpening=/*glsl*/`
 if(wp.x>1890.&&wp.x<1990.&&wp.z> -1455.&&wp.z< -1290.&&
    distance(cameraPosition,vec3(1410.,0.,-840.))<1010.){
  vec2 p=wp.xz-vec2(1908.,-1300.);
  float u=dot(p,vec2(${dx},${dz})),v=dot(p,vec2(${-dz},${dx}));
  if(u>0.&&u<${length}.&&abs(v)<${half}&&(u+.5*v<${front}||u+.5*v>${back}))discard;
 }`

// Share the elevated highway's material and draw call. UV.x encodes lane
// distance (or a wall flag); UV.y continues the dashed centreline phase.
export function bedfordTrench(h:HeightField,points:number[],colors:number[],uv:number[],idx:number[],phase:number){
 type Vertex=[number,number,number]
 const world=(u:number,v:number):[number,number]=>[1908+dx*u-dz*v,-1300+dz*u+dx*v]
 function face(a:Vertex,b:Vertex,c:Vertex,d:Vertex,color:number,lanes=false){
  const i=points.length/3
  for(const [u,v,y] of [a,b,c,d]){
   const [x,z]=world(u,v)
   points.push(x,y,z)
   const shade=lanes?Math.min(1,.59+Math.max(0,Math.abs(u+.5*v-64.5)-11)*.044):1
   colors.push(shade*(color>>16)/255,shade*((color>>8)&255)/255,shade*(color&255)/255)
   uv.push(lanes?v:30,phase+u)
  }
  idx.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 // Interpolate the trench through the bridge using the bare earth at
 // both abutments. Cover the vertex-height transition at all four edges.
 const floor=(u:number)=>4.67+.00025*(u-57)**2
 const edge=(u:number,v:number)=>h.at(...world(u,v))
 for(let i=0;i<length;i+=3){
  const j=i+3,a=floor(i),b=floor(j)
  face([i,-half,a],[i,half,a],[j,-half,b],[j,half,b],0x565550,true)
  for(const s of [-1,1]){
   const v=s*half,t=v-s*.28
   face([i,s*.4,a],[i,0,a+.96],[j,s*.4,b],[j,0,b+.96],0xb4ac99)
   const rim=(u:number,y:number)=>{
    // The highway retaining wall stops under Bedford. Keep it below
    // both the rendered sidewalk and the street-level collision plane.
    const d=u+.5*v
    return Math.max(y+.94,edge(u,v)+(d>front-3&&d<back+3?-.12:.49))
   }
   const p=rim(i,a),q=rim(j,b)
   face([i,v,a-.4],[i,v,p],[j,v,b-.4],[j,v,q],i%6?0x878275:0x908b7d)
   face([i,v,p],[i,t,p],[j,v,q],[j,t,q],0xcfc8b5)
   face([i,t,p],[i,t,p-.36],[j,t,q],[j,t,q-.36],0xaaa493)
  }
 }
 for(const u of [0,length]){
  const y=floor(u)
  face([u,-half,y],[u,half,y],[u,-half,y-2],[u,half,y-2],0x464846)
 }
 // The concrete fascias follow Bedford's fitted grade and skew.
 for(const end of [front,back]){
  const a=end+half*.5,b=end-half*.5
  const y=edge(a,-half),z=edge(b,half)
  face([a,-half,y+.04],[b,half,z+.04],[a,-half,y-.84],[b,half,z-.84],0x7c827b)
  face([a,-half,y-.84],[b,half,z-.84],[a,-half,y-1.1],[b,half,z-1.1],0x38494b)
 }
}
