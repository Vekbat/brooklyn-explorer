import * as T from 'three'
import {Drawing,enamel,ivory,lamp,type Ink,type XYZ} from './drawing'

const blue:Ink=[0x37627b,.61],pearl:Ink=[0xaee1ff,.62],oak:Ink=[0xce8b58,.56]
const red:Ink=[0xd25c3c,.78],sides=[-1,1]
const level=-1.58

export function crossing(material:T.Material){
 const group=new T.Group()
 // Stand just south of the modern gangway. Follow the old street toward
 // South Street Seaport, stopping short of the modern Manhattan piers.
 const a=Math.atan2(-.465,-.885),dx=Math.cos(a),dz=Math.sin(a)
 const drawing=(u=0,d=0)=>new Drawing((x,y,z)=>[-1048+dx*(u+x)-dz*(d+z),level+y,-1371+dz*(u+x)+dx*(d+z)])
 const slip=drawing()
 for(const s of sides){
  // Paired lines of piles guide a landing. Splay the outer dolphins.
  for(let i=0;i<12;i++){
   const x=2+i*3,z=s*(8.85+Math.max(0,i-7)*.64)
   slip.box(x,1.98,z,.53,4.34,.52,blue)
   slip.box(x,4.13,z,.59,.25,.59,ivory)
   if(i%4===0)slip.box(x,4.53,z,.31,.57,.31,lamp)
   if(i<11)for(const y of [1.22,2.98])slip.box(x+1.5,y,z+s*Math.max(0,Math.min(i-6,1))*.32,3.2,.25,.32,oak)
  }
  slip.box(1,5.97,s*6,.5,6.1,.47,blue)
  slip.bar(1,6.48,s*6,1,8.45,s*3.82,.29,pearl)
  slip.bar(1,8.57,s*7,1,10.97,0,.36,blue)
  slip.box(1,9.17,s*6,.46,.7,.44,lamp)
 }
 slip.box(1,8.56,0,.4,.47,14.32,ivory)
 for(let i=0;i<23;i++)slip.box(5+i*.86,3.77-i*.046,0,.83,.23,12.4,oak)
 slip.finish(group,material,'Timber ferry slip',470)
 const first=drawing(49),second=drawing(367,-27)
 steamer(first,true);steamer(second,false)
 first.finish(group,material,'Double-ended steamer',880)
 second.finish(group,material,'Return crossing',880)
 // Short broken arcs suggest wakes across the river. They convey direction
 // without drawing a modern route line or changing the water simulation.
 const wakes=drawing()
 for(let i=0;i<148;i++){
  const x=13+i*3.45,z=3*Math.sin(i*.045),fade=Math.min(1,i/12,(148-i)/24)
  for(const s of sides){
   const w=3+Math.sin(i*.63)*1.7
   const edge=z+s*(5.3+Math.sin(i*.41)*1.92)
   const ink:Ink=[0xb4e5ff,fade*(.29+.18*Math.sin(i*1.07))]
   wakes.panel([x,.078,edge],[x+w,.078,edge+s*2],[x+w+.74,.078,edge+s*2.08],[x+.34,.078,edge],ink)
  }
 }
 wakes.finish(group,material,'Fulton Street to Fulton Street',860)
 return group
}

function steamer(g:Drawing,near:boolean){
 // Rounded double-ended plan, with a broad guard protecting the paddles.
 const plan=[[-22,2.6],[-21,4.1],[-18.5,5.87],[-15,6.7],[0,7.12],[15,6.7],[18.5,5.87],[21,4.1],[22,2.6]]
 for(const s of sides){
  for(let i=1;i<plan.length;i++){
   const [x,z]=plan[i-1],[u,v]=plan[i]
   const side=(y:number,k:number,wide:number,r:number,ink:Ink)=>g.panel(
    [x,y,s*z*wide],[u,y,s*v*wide],[u,k,s*v*r],[x,k,s*z*r],ink)
   side(-.12,2.04,.69,.9,blue)
   side(1.67,1.84,.92,.94,red)
   side(2.02,2.66,1,1,oak)
   side(2.58,2.75,1.008,1.008,ivory)
   side(2.74,2.74,0,1,pearl)
   side(3.72,3.8,1,1,ivory)
   if(near)for(let j=0;j<6;j++){
    g.box(x+(u-x)*j/6,3.25,s*(z+(v-z)*j/6),.065,1.04,.065,blue)
   }
  }
  g.box(s*21.93,1.21,0,.18,2.75,5.24,blue)
  g.box(s*22,2.58,0,.25,.3,5.25,ivory)
  // Two passenger saloons leave an open lane down the centre of the boat.
  const z=4.16*s
  g.box(0,3.37,z,30,1.25,3.57,blue)
  g.box(0,4.64,z,29.86,1.69,3.42,pearl)
  g.box(0,5.71,z,30.31,.46,3.83,blue)
  for(let i=-10;i<=10;i++){
   const x=i*1.4
   g.box(x,4.74,z+1.74*s,1.1,1.28,.056,i%4?lamp:ivory)
   g.box(x+.66,4.69,z+1.83*s,.11,1.72,.09,ivory)
   if(near)g.box(x,5.12,z+1.8*s,1.18,.06,.064,blue)
  }
  // The paddle boxes are cut away to show the spokes.
  const wheel=7.19*s
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,b=(i+1)*Math.PI/12
   const point=(angle:number,r:number):XYZ=>[r*Math.cos(angle),2.07+r*Math.sin(angle),wheel]
   g.bar(...point(a,3.76),...point(b,3.76),.21,ivory)
   if(i<12)g.panel([0,2.07,wheel],point(a,3.7),point(b,3.7),[0,2.07,wheel],blue)
   if(i%2===0)g.bar(0,2.07,wheel,...point(a,3.65),.165,oak)
  }
  for(let i=0;i<12;i++){
   const t=i*Math.PI/6
   g.box(.42*Math.cos(t),2.07+.42*Math.sin(t),wheel,.19,.19,.56,ivory)
  }
  g.box(0,2.07,wheel,.68,.68,.5,red)
  g.sign(0,4.32,wheel+s*.15,5.278,.784,'FULTON FERRY',s)
 }
 g.box(0,6.02,0,31,.16,12.65,[0xdaebf5,.36])
 g.box(0,6.21,0,31.4,.24,12.95,[0x386781,.51])
 for(const side of sides){
  g.sign(0,5.72,side*6.18,5.15,.67,'NEW YORK',side)
  for(let i=-12;i<=12;i++)if(Math.abs(i)>2)g.box(i*1.2,5.79,side*6.17,.109,.49,.13,ivory)
  for(let j=-8;j<=8;j++)g.box(j*1.7,6.84,side*6.29,.07,1.03,.07,blue)
  g.box(0,7.37,side*6.29,30,.078,.094,ivory)
 }
 for(const s of sides){
  // Raised pilot houses, lanterns and flags at both ends.
  const x=s*12.88
  g.box(x,6.84,0,4,1.72,4.55,blue)
  g.box(x,8.16,0,4,1.43,4.45,pearl)
  g.box(x,8.98,0,4.58,.24,5.03,ivory)
  g.box(x,9.22,0,4.32,.27,4.74,blue)
  g.box(x+s*1.74,9.64,0,.32,.63,.32,lamp)
  for(const t of sides)for(let j=-1;j<=1;j++){
   g.box(x+j*1.2,8.18,t*2.27,1,1.14,.09,enamel)
   g.box(x+t*2.03,8.18,j*1.36,.09,1.16,1.17,enamel)
  }
  g.box(x,10.97,0,.09,3.64,.09,ivory)
  g.panel([x,12.73,0],[x+2.53,12.1,0],[x+1.04,11.95,0],[x,11.63,0],red)
  // Trestle and rocking beam above the cabin roof.
  for(const t of sides){
   g.bar(3.89*t,6.09,s*1.2,0,11.8,s*1.2,.29,blue)
   g.bar(5.72*t,11.84+t*.55,s*.41,0,13.05,s*.41,.24,oak)
   g.bar(5.72*t,11.84+t*.55,s*.41,0,10.72,s*.41,.24,ivory)
  }
  g.box(s*5.64,8.74+s*.27,0,.28,6+s*.55,.34,blue)
 }
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,b=(i+1)*Math.PI/8
  const pt=(v:number,y:number,r:number):XYZ=>[-7.24+Math.cos(v)*r,y,Math.sin(v)*r]
  for(const [from,to,r,ink] of [[6.1,14,1.05,enamel],[12.1,13.28,1.06,red],[13.92,14.32,1.23,ivory]] as const){
   g.panel(pt(a,from,r),pt(b,from,r),pt(b,to,r),pt(a,to,r),ink)
  }
 }
}
