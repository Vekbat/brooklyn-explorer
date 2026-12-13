/** 386 Flatbush Avenue Extension, exterior. Dimensions in local metres.
 * Reconstructed from the two OTI wall lines and April 2026 photographic evidence.
 * All shop glass, brick, lettering, clocks and fabric are generated here. */
import * as T from 'three'
import {Kit,type XZ,type V,Front,Finishes} from './kit'
import {type Block,type HeightField,touch} from './data'
import {common,un} from './light'
export const juniorsBin=3000369

const rouge=0xbe1b24, doorRed=0xa6111d, brick=0xc3bdaa, bright=0xd3b87b
const brass=0xa2895d, umber=0x6a5846, lead=0x373831, chrome=0xbab6a9
const cream=0xffe5a1, grey=0x6b615c, glint=0xe9cf93,base=11.24
const vertexShader=/*glsl*/`
 varying vec3 wp; varying vec3 wn; varying vec2 uv0;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  wn=normalize(mat3(modelMatrix)*normal);
  uv0=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const fragmentShader=common+/*glsl*/`
 varying vec3 wp; varying vec3 wn; varying vec2 uv0;
 uniform sampler2D artwork;
 uniform float emission;
 uniform float clock;
 uniform float localMinute;
 float hand(vec2 p,float a,float len,float w){
  vec2 v=vec2(sin(a),cos(a));
  float f=dot(v,p);
  return (1.-smoothstep(w,w+.01,length(p-v*clamp(f,-.054,len))));
 }
 void main(){
  vec4 ink=texture2D(artwork,uv0);
  if(ink.a<.4)discard;
  vec3 n=normalize(wn);
  float vis=visibility(wp,n);
  vec3 c=ink.rgb;
  if(clock>.5&&uv0.y<.125){
   vec2 p=vec2(uv0.x-.5,uv0.y*8.-.5);
   float hands=max(hand(p,localMinute*PI/30.,.342,.019),hand(p,localMinute*PI/360.,.218,.025));
   c=mix(c,vec3(.118,.086,.073),max(hands,1.-smoothstep(.025,.056,length(p))));
  }
  vec3 col=illuminate(c,wp,n,.97,vis);
  col+=emission*(c*vec3(.27,.128,.078)+vec3(.29,.19,.093)*smoothstep(.53,.91,c.g));
  gl_FragColor=vec4(finish(col,wp),1.);
 }`
function print(k:Kit,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void,lit=0,clock=false){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d')!
 c.textBaseline='middle';c.textAlign='center'
 draw(c)
 const tex=new T.CanvasTexture(canvas)
 tex.anisotropy=touch?4:8
 return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{...k.palette.lights,artwork:un(tex),emission:un(lit),clock:un(clock?1:0)},polygonOffset:true,polygonOffsetUnits:-1,side:T.DoubleSide})
}
function panel(f:Front,x:number,y:number,d:number,w:number,h:number,material:T.Material){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),material)
 m.position.set(...f.at(x,y,d));m.rotation.y=f.yaw
 f.kit.group.add(m)
}
function wallFinish(k:Kit){
 const mat=print(k,1024,256,c=>{
  c.fillStyle='#958b7e';c.fillRect(0,0,1024,256)
  const noise=(a:number)=>Math.sin(a*1911.347)*.5+.5
  for(let row=0;row<20;row++)for(let col=-1;col<29;col++){
   const n=row*29+col
   const x=(col+row%2*.5)*1024/29,y=row*12.8
   const value=185+Math.floor(noise(n)*14)
   c.fillStyle='rgb('+value+','+(value-6)+','+(value-17)+')'
   c.fillRect(x,y,34.35,11.63)
   c.fillStyle='#fff2';c.fillRect(x,y+.4,34,.99)
   c.fillStyle='#3c2d2022';c.fillRect(x,y+10.8,34,.77)
  }
  for(let i=0;i<6500;i++){
   c.fillStyle=i%2?'#ffffff12':'#47393316'
   c.fillRect(1024*noise(i+2),256*noise(i*117),1+noise(i)*2,1.5)
  }
 })
 const img=mat.uniforms.artwork.value as T.Texture
 img.wrapS=img.wrapT=T.RepeatWrapping
 return mat
}
function masonry(f:Front,finish:T.ShaderMaterial){
 const top=20.91
 f.trim(15.48,.022,10.62,.126,brick)
 const geo=new T.PlaneGeometry(f.l,top-14.77)
 const uv=geo.getAttribute('uv')
 for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*f.l/6.38,uv.getY(j)*(top-14.77)/1.46)
 const m=new T.Mesh(geo,finish)
 m.position.set(...f.at(f.l*.5,(top+14.77)*.5,.093));m.rotation.y=f.yaw;f.kit.group.add(m)
 f.trim(top-.035,.069,.19,.317,lead,'metal')
 f.trim(top-.173,.077,.087,.154,grey)
 f.trim(15.534,.109,.158,.258,brass,'metal')
 f.trim(14.807,.205,.268,.478,umber)
 f.trim(14.537,.333,.177,.76,bright,'metal')
 f.trim(14.462,.597,.075,.21,0xffe8b0,'lit')
 f.trim(14.36,.304,.135,.679,0x493e34,'metal')
}
function valance(k:Kit){
 return print(k,640,256,c=>{
  const shade=c.createLinearGradient(0,0,0,256)
  shade.addColorStop(0,'#4a1520');shade.addColorStop(.32,'#963343')
  shade.addColorStop(.88,'#77232d');shade.addColorStop(1,'#511f26')
  c.fillStyle=shade;c.fillRect(0,0,640,256)
  for(let i=0;i<=19;i++){
   c.fillStyle='#eddfd5';c.fillRect(i*640/19-3,0,6,256)
  }
  c.strokeStyle='#eee7de';c.lineWidth=4;c.fillStyle='#783440'
  c.beginPath();c.ellipse(320,137,101,66,0,0,Math.PI*2);c.fill();c.stroke()
  c.fillStyle='#fff4e3';c.font='italic bold 54px Georgia';c.fillText('Junior’s',320,139,183)
 })
}
function bow(f:Front,x:number,w:number,canvas:T.Material){
 const y=18.09
 const pos:number[]=[],uv:number[]=[],normals:number[]=[],ix:number[]=[]
 const n=touch?6:10
 for(let i=0;i<=n;i++){
  const a=i/n*Math.PI/2
  for(let j=0;j<=1;j++){
   const offset=.191+Math.sin(a)*.946
   pos.push(...f.at(x+w*(j-.5),y+.864*(Math.cos(a)-1),offset))
   normals.push(-f.dz*Math.sin(a),Math.cos(a),f.dx*Math.sin(a))
   uv.push(j,1-i/n)
  }
  const q=i*2
  if(i<n)ix.push(q,q+2,q+1,q+1,q+2,q+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix)
 const mesh=new T.Mesh(g,canvas)
 mesh.layers.enable(1);f.kit.group.add(mesh)
 for(const sign of [-1,1]){
  // Close the arc with a flush fabric end so there are no stepped edges.
  const xy=x+sign*w*.5
  const end:number[]=[]
  for(let j=0;j<n;j++){
   const p=(i:number)=>f.at(xy,y+.864*(Math.cos(i/n*Math.PI/2)-1),.191+.946*Math.sin(i/n*Math.PI/2))
   end.push(...f.at(xy,y-.864,.191),...p(j),...p(j+1))
  }
  const side=new T.BufferGeometry()
  side.setAttribute('position',new T.Float32BufferAttribute(end,3))
  const uv:number[]=[]
  for(let i=0;i<end.length/3;i++)uv.push(.014,.32)
  side.setAttribute('uv',new T.Float32BufferAttribute(uv,2));side.computeVertexNormals()
  f.kit.group.add(new T.Mesh(side,canvas))
 }
 f.box(x,y+.043,.192,w+.053,.081,.118,lead,'metal')
 f.box(x,y-.864,1.12,w+.03,.041,.051,0x6c2531)
}
function upper(f:Front,fromCorner:boolean,fabric:T.Material){
 const center=(m:number)=>fromCorner?m:f.l-m
 const count=7
 for(let j=0;j<count;j++){
  const x=center(2.02+4.765*j),w=j===0?3.108:2.925
  f.box(x,16.787,.121,w,2.644,.113,0x473e33)
  f.box(x,16.754,.187,w-.18,2.455,.041,0x192029,'glass')
  for(let i=-1;i<=1;i++)f.box(x+i*w/4,16.76,.232,.063,2.512,.107,0x34291c,'metal')
  f.box(x,16.893,.213,w,.061,.09,0x29271e,'metal')
  f.box(x,15.51,.188,w+.245,.124,.355,0xa6987f)
  bow(f,x,w+.36,fabric)
  if(!touch&&j%2===1){
   const u=center(4.17+4.76*j)
   f.kit.beam(f.at(u,20.48,.077),f.at(u,20.668,.85),.047,lead)
   f.box(u,20.661,.851,.496,.183,.325,lead,'metal')
   f.box(u,20.568,.811,.436,.035,.237,glint,'lit')
  }
 }
}
function storefront(f:Front,fromCorner:boolean){
 const at=(v:number)=>fromCorner?v:f.l-v
 const g=f.h(at(.5),.365)
 const top=14.329
 // Two faces of the red vestibule and central bronze pier.
 for(let n=0;n<4;n++){
  const x=at(.55+n*.79)
  f.box(x,g+1.419,.146,.793,3.467,.134,0x452528)
  f.box(x,g+1.17,.225,.742,2.129,.107,0x342a20,'glass')
  f.box(x,g+2.73,.225,.708,.812,.119,0x251e19,'glass')
  f.box(x,g+.158,.268,.76,.301,.114,rouge,'metal')
  f.box(x,g+2.285,.296,.821,.14,.159,doorRed,'metal')
  f.box(at(.17+n*.79),g+1.57,.272,.097,3.422,.16,doorRed,'metal')
  if(n===2||n===1){
   f.box(x,g+1.111,.326,.612,.055,.081,chrome,'metal')
   f.box(x+(n===1?1:-1)*(fromCorner?1:-1)*.254,g+1.103,.349,.048,.452,.077,bright,'metal')
  }
 }
 f.box(at(3.325),g+1.468,.268,.122,3.379,.124,doorRed,'metal')
 f.box(at(1.72),top-.078,.299,3.267,.153,.175,doorRed,'metal')
 const width=(f.l-3.34)/25
 for(let i=0;i<25;i++){
  const x=at(3.34+width*(i+.5))
  const ground=f.h(x,.253)-.159,y=(top+ground)/2
  const band=fromCorner?i<4||i%4===0:i<2
  const cafe=!fromCorner&&i>=3&&i<15
  f.box(x,y,.151,width+.006,top-ground,.186,0x22201b)
  f.box(x,ground+.21,.227,width,.472,.101,cafe?umber:chrome,'metal')
  f.box(x,(top+ground+.408)*.5,.262,width-.032,top-ground-.45,.071,cafe?0x472d1c:0x3b3532,'glass')
  if(!cafe){
   const stripe=band?(i%5===0?0xbcb7ad:rouge):0x9e281f
   f.box(x,ground+.682,.29,width,.59,.053,stripe,'metal')
   f.box(x,top-.574,.29,width,.707,.067,stripe,'metal')
   for(let j=0;j<4;j++)f.box(x,ground+.987+j*.341,.314,width,.025,.03,0x8b7b66,'metal')
  }
  for(const h of [ground+.43,ground+.955,top-.941,top-.086])f.box(x,h,.347,width+.009,.061,.091,brass,'metal')
  f.box(at(3.35+i*width),y,.345,.093,top-ground,.13,brass,'metal')
  if(!touch){
   f.box(x,top-.178,.383,width*.73,.028,.031,0xfbd998,'lit')
   f.box(at(3.39+i*width),y,.409,.013,top-ground,.021,glint,'metal')
  }
 }
 // A shallow projecting glass dining room runs along DeKalb. It leaves a
 // continuous sidewalk outside the street-facing band of glazing.
 if(!fromCorner){
  const start=at(19.62),end=at(6.65),projection=1.492
  const a=f.kit.face(f.xz(start,projection),f.xz(end,projection))
  const b=f.kit.face(f.xz(end,projection),f.xz(end+1.348,.327))
  const c=f.kit.face(f.xz(start-1.22,.327),f.xz(start,projection))
  for(const seg of [a,b,c]){
   const count=seg===a?9:1,d=seg.l/count,y=seg.h(seg.l*.5)-.2
   seg.trim((y+14.276)*.5,-.096,14.276-y,.151,0x352717,'glass')
   seg.trim(y+.25,-.083,.576,.219,0x837054)
   seg.trim(14.211,-.086,.331,.276,0x837867,'metal')
   for(let i=0;i<=count;i++)seg.box(i*d,(y+14.23)*.5,.027,.088,14.23-y,.177,0x817461,'metal')
   if(seg===b)seg.box(.63,12.365,.122,.042,.71,.091,bright,'metal')
  }
  f.box((start+end)/2,14.268,.713,end-start+.062,.211,1.658,grey,'metal')
 }
}
function letters(c:CanvasRenderingContext2D,label:string,x:number,y:number,w:number,font:string,tint:string,bulbs=false){
 c.save()
 c.font=font
 c.lineJoin='round';c.lineWidth=4.6;c.strokeStyle='#604125'
 c.strokeText(label,x-6,y+6,w)
 c.fillStyle='#774328';c.fillText(label,x-4,y+5,w)
 c.strokeStyle='#c29453';c.lineWidth=2.5;c.strokeText(label,x,y,w)
 c.fillStyle=tint;c.fillText(label,x,y,w)
 if(bulbs){
  c.globalCompositeOperation='source-atop'
  c.fillStyle='#fff4b9'
  for(let u=x-w*.5;u<=x+w*.5;u+=12)for(let j=27;j<125;j+=12){
   c.beginPath();c.arc(u,j,3.85,0,Math.PI*2);c.fill()
  }
 }
 c.restore()
}
function marquees(f:Front,fromCorner:boolean){
 const k=f.kit
 const m=print(k,2048,152,c=>{
  if(fromCorner){
   letters(c,'cocktails',223,87,414,'bold 96px Georgia','#ecac41',true)
   letters(c,'Junior’s',770,74,595,'italic bold 147px Georgia','#de2c25')
   letters(c,'RESTAURANT',1447,86,657,'bold 107px Arial','#d52229')
   letters(c,'BAR',1916,87,214,'bold 100px Arial','#efab3f',true)
  }else{
   letters(c,'cocktails',277,91,443,'bold 103px Georgia','#efb14c',true)
   letters(c,'Junior’s',837,78,568,'italic bold 154px Georgia','#db2828')
   letters(c,'RESTAURANT',1484,86,590,'bold 112px Arial','#cf2023')
   letters(c,'BAR',1910,93,219,'bold 103px Arial','#ecab41',true)
  }
 },.68)
 // Simulated dimensional type sits proud of the bronze band.
 const w=18.01,x=fromCorner?w*.5+.53:f.l-w*.5-.53
 panel(f,x,15.343,.612,w,1.374,m)
 f.trim(14.856,.353,.095,.659,0xb59c6f,'metal')
 // Small downlights underneath the gold eyebrow.
 for(let i=.54;i<f.l;i+=1.46)f.tube(i,14.275,.514,.087,.069,0xffdb87,'lit','rod')
 if(!fromCorner){
  const m=print(k,512,106,c=>{
   letters(c,'B A R',254,63,486,'bold 88px Arial','#a6111c')
  })
  f.box(6.027,14.276,.547,9.14,.958,.917,0x48594a)
  f.box(6.027,14.259,1.064,3.32,.769,.137,0xf2d998,'lit')
  panel(f,6.027,14.243,1.143,2.94,.688,m)
 }
}
function spire(k:Kit,f:Front,g:Front){
 // Bisect a 66.5° corner. The west and east panels of the reticulated
 // projecting blade show the same lettering to uphill and downhill viewers.
 const corner=f.b
 const sum=f.dx+g.dx,cross=f.dz+g.dz,len=Math.hypot(sum,cross)
 const point=(u:number,v:number):XZ=>[corner[0]+(u*sum-v*cross)/len,corner[1]+(u*cross+v*sum)/len]
 const frame=k.face(point(-.58,1.109),point(.58,1.109))
 const ground=k.terrain.at(...corner)
 k.pole(...[corner[0],ground-.22,corner[1]] as V,.594,14.61-ground,0xb09252,'metal','tube')
 frame.box(.58,14.614,-.441,1.192,.394,1.195,brass,'metal')
 frame.box(.58,14.472,-.435,1.26,.088,1.15,bright,'metal')
 frame.box(.58,14.837,-.586,.742,.49,.763,brass,'metal')
 frame.box(.58,18.502,-.488,1.07,7.074,.984,brass,'metal')
 frame.box(.58,22.124,-.462,1.237,.233,1.18,glint,'metal')
 frame.box(.58,22.293,-.472,1.363,.097,1.25,brass,'metal')
 const sign=print(k,256,2048,c=>{
  const label='JUNIORS'
  c.textAlign='center';c.lineJoin='round';c.font='bold 247px Arial'
  for(let i=0;i<7;i++){
   const y=135+256*i
   c.lineWidth=10;c.strokeStyle='#92502c'
   c.strokeText(label[i],120,y+13,196)
   c.lineWidth=7;c.strokeStyle='#b26c2f';c.strokeText(label[i],129,y,196)
   c.fillStyle='#da1a24';c.fillText(label[i],129,y,196)
  }
  c.fillStyle='#fff4e5';c.fillRect(3,1795,250,250)
  c.font='bold 35px Arial';c.fillStyle='#94272e'
  for(let i=1;i<=12;i++){
   const a=i/6*Math.PI
   c.fillText(''+i,128+100*Math.sin(a),1921-101*Math.cos(a),39)
  }
 },.31,true)
 const l=k.face(point(-.58,.094),point(-.58,1.109)),r=k.face(point(.58,1.109),point(.58,.094))
 for(const side of [l,r,frame]){
  const mid=side.l/2
  side.trim(18.518,.043,7.077,.181,0xdabe81,'metal')
  for(let j=0;j<9;j++)side.trim(14.97+j*.886,.133,.034,.063,0xb69350,'metal')
  for(const i of [0,side.l])side.box(i,18.517,.114,.044,7.133,.085,glint,'metal')
  panel(side,mid,18.515,.191,side.l-.122,7.05,sign)
 }
}
function plant(k:Kit){
 const details=k.face([71.3,83.12],[76.18,83.33])
 const steel=0x6e7270
 for(const pos of [[4.667,10.764,2.95],[7.125,6.216,3.357],[14.2,4.1,3.942],[21.45,4.18,3.32],[21.322,11.289,1.891],[16.7,13.11,1.92]]){
  const [u,v,size]=pos
  details.box(u,20.67,v,size,1.195,2.081,steel,'metal')
  details.box(u,21.269,v,size+.144,.129,2.22,chrome,'metal')
  for(const t of [-1,1]){
   details.tube(u+t*size*.245,21.286,v,.853,.118,lead,'metal')
   details.tube(u+t*size*.245,21.339,v,.151,.117,grey,'metal')
  }
 }
 for(let i=1;i<8;i++)details.tube(18.78,20.067,16.4-3.127*i,.482,1.96,0xc3c5bd,'metal')
}
function crossing(k:Kit){
 const f=k.face([108.08,105.31],[107.533,103.856])
 const ground=f.h(0)
 f.tube(0,ground-.08,0,.115,5.103,0x9d9f99,'metal')
 f.tube(0,ground,0,.267,.726,0x797d75,'metal')
 f.tube(0,ground+.68,0,.292,.114,0x8e928b,'metal')
 f.tube(0,ground+4.99,0,.134,.075,0x959891,'metal')
 const y=ground+2.944
 f.box(-.289,y,0,.486,.545,.379,0xd69125)
 f.box(-.289,y,.198,.458,.489,.098,0x383632)
 f.box(-.289,y,.241,.4,.423,.018,0x15191a)
 f.box(-.292,y-.016,.252,.114,.116,.015,0xf55411,'lit')
 for(let i=0;i<4;i++)f.box(-.339+i*.031,y+.061,.253,.021,.107,.018,0xf76916,'lit')
 f.box(-.365,y,.251,.04,.092,.012,0xfe7017,'lit')
 for(const side of [-1,1])f.box(-.289+side*.211,y,.27,.023,.456,.19,0x23282a)
 f.box(-.288,y+.217,.27,.444,.025,.192,0x23282a)
 f.box(.862,ground+4.589,0,1.813,.409,.072,0x1e674e)
 f.box(.674,ground+4.245,0,1.459,.242,.079,0x235d4a)
 k.text(f,.859,ground+4.586,.046,1.728,.372,'DeKalb Av','#fff',null,'600 118px Arial')
 k.text(f,.671,ground+4.246,.051,1.414,.21,'Harry Rosen Way','#f5f5ef',null,'600 116px Arial')
}
export function juniorsCollisions(rows:Block[]):Block[]{
 const parts:Block[]=[]
 const a=rows.find(b=>b[0]===juniorsBin&&b[9])![7][0]
 const add=(lo:number,hi:number,path:XZ[])=>parts.push([-18000-parts.length,0,lo,hi,1,0,0,[path.flat()],'',1])
 const corner:XZ=[a[10],a[11]]
 const dx=(a[10]-a[0])/Math.hypot(a[10]-a[0],a[11]-a[1]),dz=(a[11]-a[1])/Math.hypot(a[10]-a[0],a[11]-a[1])
 const point=(u:number,v:number):XZ=>[corner[0]-dx*u-dz*v,corner[1]-dz*u+dx*v]
 add(base-.82,14.41,[point(21,.03),point(19.64,1.53),point(6.64,1.53),point(5.23,.03)])
 add(14.31,22.38,[[103.81,105.51],[104.49,104.91],[105.62,105.77],[104.91,106.95]])
 add(10.37,16.22,[[107.94,105.19],[107.94,105.44],[108.21,105.44],[108.21,105.19]])
 return parts
}
export function juniors(palette:Finishes,elev:HeightField,rows:Block[]){
 const k=new Kit(palette,elev)
 const footprint=rows.find(b=>b[0]===juniorsBin&&b[9])![7][0]
 if(footprint.length!==12)throw Error('Review changed address geometry for 33 DeKalb')
 const corner:XZ=[footprint[10],footprint[11]]
 const dekalb=k.face([footprint[0],footprint[1]],corner)
 const flatbush=k.face(corner,[footprint[8],footprint[9]])
 const material=wallFinish(k),canopies=valance(k)
 for(const face of [dekalb,flatbush]){
  masonry(face,material);upper(face,face===flatbush,canopies)
  storefront(face,face===flatbush);marquees(face,face===flatbush)
 }
 spire(k,dekalb,flatbush)
 plant(k);crossing(k)
 return k.flush('Junior’s · DeKalb and Flatbush')
}
