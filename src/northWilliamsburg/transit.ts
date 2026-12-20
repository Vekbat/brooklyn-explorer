import * as T from 'three'
import survey from '../../data/northWilliamsburg.json'
import {Kit,type Front} from '../kit'
import {common,un} from '../light'
import {batch,frame,steel,sides,volume,type Add,type Scene} from './layout'

type Entry=[number,number,number,string,string]
export const entrances=survey.entrances as Entry[]
const green=0x18513e,silver=0x94a199,black=0x151e20
// One atlas for every location, with separate local draw groups. Text is
// generated once and does not require an external font, image or map.
function identifiers(){
 const c=document.createElement('canvas')
 c.width=768;c.height=1024
 const ctx=c.getContext('2d')!
 const labels=[...new Set(entrances.map(s=>s[3]))]
 for(const [i,label] of labels.entries()){
  const y=i*192
  ctx.fillStyle='#101519';ctx.fillRect(0,y,768,192)
  ctx.fillStyle='#fff';ctx.fillRect(12,y+9,744,5)
  ctx.font='bold 72px Arial'
  ctx.fillText(label,16,y+86,735)
  ctx.font='bold 56px Arial';ctx.fillText('Subway',18,y+160)
  const lines=entrances.find(s=>s[3]===label)![4].split(' ')
  for(const [j,line] of lines.entries()){
   const x=704-98*j
   ctx.fillStyle=line==='G'?'#66b842':'#87898a'
   ctx.beginPath();ctx.arc(x,y+141,44,0,Math.PI*2);ctx.fill()
   ctx.fillStyle='#fff';ctx.font='bold 70px Arial';ctx.fillText(line,x-26,y+165)
  }
 }
 return {labels,texture:new T.CanvasTexture(c)}
}
function boards(k:Kit,atlas:ReturnType<typeof identifiers>){
 const pos:number[]=[],uv:number[]=[]
 function sign(f:Front,y:number,d:number,name:string){
  const j=atlas.labels.indexOf(name)
  f.box(0,y,d,1.78,.47,.072,black)
  for(const [u,v] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
   pos.push(...f.at((u-.5)*1.74,y+(v-.5)*.435,d+.045))
   uv.push(u,1-(j+1-v)*192/1024)
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  k.group.add(new T.Mesh(g,new T.ShaderMaterial({
   uniforms:{...k.palette.lights,lettering:un(atlas.texture)},
   vertexShader:`varying vec2 st;varying vec3 wp,wn;
    void main(){st=uv;wn=normal;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fragmentShader:common+`varying vec2 st;varying vec3 wp,wn;uniform sampler2D lettering;
    void main(){vec3 c=texture2D(lettering,st).rgb;
    gl_FragColor=vec4(finish(max(c*.64,illuminate(c,wp,wn,1.,visibility(wp,wn))),wp),1.);}`
  })))
 }
 return {sign,finish}
}
function stair(f:Front,y:number){
 // Dark stair well with a receding run of nosings and returned rails.
 for(let i=0;i<8;i++){
  const d=2.02-i*.572
  f.box(0,f.h(0,d)+.034,d,1.78,.068,.58,i<4?0x474645-i*0x0e0e0d:0x101313)
  if(i<5)f.box(0,f.h(0,d)+.079,d+.26,1.55,.024,.052,0xd9b355-i*0x20200d)
 }
 for(const s of sides){
  const u=s*.865
  for(const d of [-2.23,0,2.23]){
   const h=d===-2.23?2.04:1.24
   f.box(u,y+h*.5-.13,d,.126,h+.26,.13,green)
   f.box(u,y+h+.008,d,.155,.065,.158,green)
  }
  f.box(u,y+.045,0,.143,.31,4.63,steel)
  for(const h of [.22,1.14])f.box(u,y+h,0,.098,.093,4.48,green)
  for(let i=0;i<26;i++)f.box(u,y+.66,-2.1+i*.165,.033,.897,.033,green)
  f.box(u*.85,y+.905,1.21,.056,.058,2.02,silver)
  f.kit.beam(f.at(u*.85,y+.91,.22),f.at(u*.85,y+.16,-.9),.058,silver,'matte','box')
 }
 f.box(0,y+.63,-2.25,1.81,1.35,.117,green)
 f.box(0,y+1.39,-2.16,1.51,.073,.16,0xffe6b4,'dusk')
 f.box(-.86,y+2.37,-2.2,.105,.79,.105,green)
 f.kit.put('ball',...f.at(-.86,y+2.78,-2.2),.343,.343,.343,0x53c693)
 f.box(-.86,y+2.716,-2.2,.316,.077,.316,0xf4fad0,'dusk')
}
function lift(f:Front,y:number){
 f.box(0,y+1.74,0,2.14,3.99,2.57,0x516363,'glass')
 for(const side of sides){
  for(const s of sides)f.box(side*1.055,y+1.78,s*1.263,.107,4.05,.11,silver)
  f.box(side*.433,y+1.151,1.281,.842,2.341,.078,steel)
  f.box(side*.433,y+1.51,1.324,.669,1.32,.033,0x517075,'glass')
 }
 f.box(0,y+3.8,0,2.27,.18,2.69,silver)
 f.box(0,y+2.91,1.252,2.18,.085,.17,0xffe7bf,'dusk')
 f.box(.965,y+1.13,1.32,.085,.244,.032,0x92c5dd,'dusk')
}
export function stations(k:Kit,add?:Add,scene?:Scene){
 const atlas=scene&&identifiers()
 const groups=new Map<string,ReturnType<typeof boards>&{kit:Kit}>()
 for(const [i,[x,z,a,name]] of entrances.entries()){
  const lifting=survey.lifts.includes(i)
  const station=name==='Metropolitan Av/Lorimer St'?(z> -2400?'Union at Grand':x<2750?'Union':'Lorimer'):name
  if(atlas&&scene&&!groups.has(station)){
   const kit=scene.kit()
   groups.set(station,{kit,...boards(kit,atlas)})
  }
  const group=groups.get(station)
  const f=frame(group?.kit??k,x,z,Math.sin(a),Math.cos(a))
  const y=volume(f,add,0,0,lifting?2.28:1.88,lifting?2.7:4.68,lifting?3.93:2.14)
  if(!group)continue
  if(lifting)lift(f,y)
  else stair(f,y)
  group.sign(f,y+(lifting?2.61:1.77),lifting?1.303:-2.21,name)
 }
 if(scene)for(const [name,group] of groups){
  group.finish()
  batch(scene.root,group.kit,'Subway · '+name,184)
 }
}
