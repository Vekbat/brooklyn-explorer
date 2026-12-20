/** Domino Park and the refinery ensemble. Site controls and exclusions in
 * dominoSite.ts, reference photography and accuracy notes in docs/DOMINO.md. */
import * as T from 'three'
import {type Block,type HeightField} from './data'
import {type Finishes,Kit} from './kit'
import {common,un} from './light'
import {cladding,masonry} from './dominoFacades'
import {frame,point,site,nearby,stack,glassEdge,spring,vaultEnd,mast,parts,kiosk} from './dominoSite'
import {waterfront} from './dominoPark'
export {adjustDomino,dominoBins} from './dominoSite'
export {dominoTrees,dominoSolids} from './dominoPark'

function letters(k:Kit){
 // Draw on an unbacked carrier so the sky and mullions show through.
 // The two words have different slopes. The upper line rises to the south.
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=672
 const ctx=canvas.getContext('2d')!
 function word(text:string,font:string,x:number,y:number,w:number,h:number,tilt:number){
  ctx.save();ctx.font=font;ctx.textBaseline='alphabetic'
  const size=ctx.measureText(text)
  ctx.translate(x,y);ctx.transform(1,tilt,0,1,0,0)
  ctx.scale(w/size.width,h/size.actualBoundingBoxAscent)
  ctx.lineJoin='round'
  ctx.lineWidth=12;ctx.strokeStyle='#2f2317';ctx.strokeText(text,0,0)
  ctx.lineWidth=7;ctx.strokeStyle='#ffd32d';ctx.strokeText(text,0,0)
  ctx.fillStyle='#ffcb17';ctx.fillText(text,0,0)
  ctx.lineWidth=1.35;ctx.strokeStyle='#fff6a1';ctx.strokeText(text,0,0)
  ctx.restore()
 }
 // High loop and swept foot of the capital D. Keep the two flourishes
 // distinct in the small mip levels used across the river.
 const loop=new Path2D('M52 254 C-3 234 54 107 144 106 C273 104 227 348 77 397 L122 167')
 ctx.lineCap='round'
 for(const [width,color] of [[42,'#44321a'],[35,'#ffcd11'],[13,'#ffeb6c'],[7,'#f4bb15']] as const){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(loop)
 }
 word('omino','italic 260px Georgia, serif',201,373,790,307,-.178)
 word('SUGAR','italic bold 260px Arial, sans-serif',21,625,961,142,0)
 const texture=new T.CanvasTexture(canvas)
 texture.anisotropy=4
 const mat=new T.ShaderMaterial({
  uniforms:{...k.palette.lights,lettering:un(texture)},
  vertexShader:`varying vec3 wp; varying vec2 st;
   void main(){wp=(modelMatrix*vec4(position,1.)).xyz;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:common+`
   uniform sampler2D lettering;varying vec3 wp;varying vec2 st;
   void main(){
    vec4 glyph=texture2D(lettering,st);
    if(glyph.a<.23)discard;
    vec3 color=mix(glyph.rgb,vec3(1.,.844,.156),uDusk*.88);
    gl_FragColor=vec4(finish(color,wp),1.);
   }`})
 const f=k.face(site(-20.49,0),site(-20.49,1))
 const sign=new T.Mesh(new T.PlaneGeometry(20.64,13.55),mat)
 sign.name='Domino Sugar · river sign'
 sign.position.set(...f.at(20.75,57.65,.29));sign.rotation.y=f.yaw
 k.group.add(sign)
 for(let i=0;i<5;i++){
  const x=11.8+i*4.49
  f.box(x,56.05,0,.19,11.4,.19,0x303936)
  k.beam(f.at(x,60.6),f.at(x,50.6,-3.6),.138,0x333f40,'matte','box')
 }
 for(const y of [52.1,54.5,57.7,60.24])f.box(20.75,y,.12,19.8,.146,.163,0x41433e)
}

function refinery(k:Kit,trim:Kit){
 const f=frame(k),[u,v]=stack
 f.box(u,30.6,v,6.15,57.2,8.86,0x814835)
 for(const y of [16.61,32.5,43.71,57.5]){
  for(let i=-7;i<=7;i++)f.box(u-3.228,y,v+i*.51,.238,.528,.262,0x78422d)
  f.box(u-3.281,y+.357,v,.25,.18,7.62,0xb07b55)
 }
 for(const z of [v-3.47,v+3.47]){
  f.box(u-3.235,24.87,z,.274,38,.316,0x713c29)
  f.box(u-3.26,48.97,z,.53,8.14,.46,0x805035)
 }
 for(const y of [10.45,25,38.66,50.15])for(const z of [v-3.78,v+3.78])
  f.box(u-3.38,y,z,.174,.59,.71,0xa88269)
 for(const y of [7,18.5,24,33,34.7,42,53.65,57.38,58.6]){
  f.box(u,y,v,6.48,.36,9.11,0x6e3c2e)
  f.box(u,y+.29,v,6.51,.19,9.22,0xa57454)
 }
 for(const z of [v-3.87,v+3.87])f.box(u-3.11,30,z,.35,57,.72,0x94543a)
 const wall=k.face(site(u-3.14,0),site(u-3.14,1))
 wall.box(v,6.22,.033,1.92,4,.15,0x27272b)
 wall.box(v,6.54,.12,.059,3.36,.071,0x957252)
 for(let j=0;j<12;j++){
  const a=Math.PI*j/12,b=a+Math.PI/12
  trim.beam(wall.at(v+Math.cos(a),8.23+Math.sin(a),.18),wall.at(v+Math.cos(b),8.23+Math.sin(b),.18),.24,0xaa6949,'matte','box')
 }
 k.text(wall,v,55.46,.1,5.38,1.14,'HAVEMEYERS','#f7e6ce','#694536','bold 126px Georgia')
 k.text(wall,v,54.28,.1,3.85,1.28,'& ELDER','#f3e0cb','#694536','bold 120px Georgia')
 // Flattened oval flue. High returns at the rim reach 84.8 m NAVD88.
 for(let j=0;j<13;j++){
  const y=59+j*1.94,w=5.92-j*.036,d=8.38-j*.046
  k.put('tube',...f.at(u,y,v),w+.16,.128,d+.16,0x3c3632,'matte',f.yaw)
 }
 k.put('tube',...f.at(u,84.49,v),5.76,.62,8.06,0x533b32,'matte',f.yaw)
 k.put('tube',...f.at(u,84.82,v),5.08,.05,7.27,0x211e1b,'matte',f.yaw)
 for(const z of [-vaultEnd,-23,-11.5,0,11.5,23,vaultEnd]){
  const q=(i:number)=>point(-glassEdge*Math.cos(i*Math.PI/16),spring+glassEdge*Math.sin(i*Math.PI/16),z)
  for(let i=0;i<16;i++)trim.beam(q(i),q(i+1),.215,0x344349,'metal','box')
 }
 f.box(.5,75,0,7.9,1.58,40,0x525a59)
 for(let i=-8;i<=8;i++)for(const x of [-2.13,2.35]){
  f.box(x,76,i*2.26,2.3,.75,2.08,0xa49e92)
  f.tube(x,76.39,i*2.26,1.35,.11,0x303432,'matte','rod')
 }
 letters(k)
}

function neighborhood(k:Kit,detail:Kit){
 const f=frame(k),d=frame(detail)
 // A yellow luffing jib over the active north tower at Site B.
 const [x,z]=mast,steel=0xe4a234
 for(const a of [-1,1])for(const b of [-1,1])f.box(x+a,99,z+b,.245,157,.245,steel)
 for(let h=25;h<176;h+=4){
  for(const a of [-1,1])k.beam(point(x-a,h,z+1),point(x+a,h+4,z+1),.135,steel,'matte','box')
  f.box(x,h,z,2.25,.187,2.25,steel)
 }
 f.box(x,178,z,11,2.7,3.6,steel)
 f.box(x+5,177.7,z,3.2,4.29,3.8,0x605c4f)
 f.box(x-2.6,180.5,z,2.65,2.5,2.6,0x363e46)
 for(const dir of [-1,1]){
  const foot=point(x-3,179,z+dir),tip=point(x-32,217,z+dir)
  k.beam(foot,tip,.32,steel,'matte','box')
  k.beam(point(x+4,179,z+dir),tip,.119,0x33312a,'matte','box')
 }
 for(let i=0;i<=17;i++)f.box(x-3-29*i/17,179+38*i/17,z,.33,.33,2.32,steel)
 // Terrace parapets, louvres and storefront transoms.
 for(const p of parts)if(p.ground||p.floors>4){
  for(let i=0;i<p.plan.length;i++){
   const front=detail.face(site(...p.plan[(i+1)%p.plan.length]),site(...p.plan[i]))
   if(!p.ground){front.trim(p.top-.12,.03,.23,.26,0xaca997);continue}
   if(p.bin===kiosk)continue
   const n=Math.max(1,Math.round(front.l/5.2))
   for(let j=0;j<n;j++){
    const x=(j+.5)*front.l/n,h=front.h(x)
    front.box(x,h+3.71,.37,front.l/n-.06,.174,.93,0x373c39)
    front.box(x,h+3.59,.49,front.l/n-.35,.07,.088,0xe7bd84,'dusk')
    front.box(j*front.l/n,h+1.96,.12,.258,4.42,.33,0x6b6660)
   }
  }
 }
 // Distinctive water-tank clusters on the stepped mechanical crowns.
 for(let i=0;i<3;i++)d.tube(8+3.6*i,139.1,-193,3.22,2.6,0xbab1a1)
 for(let i=0;i<4;i++)d.tube(7+3.6*i,178,170,3.08,2.7,0xa09d90)
 // 325 Kent's pergola bridges the courtyard without sealing the opening.
 for(let i=0;i<=11;i++)d.box(50.65,57.32,75+i*1.81,14.36,.23,.17,0x837666)
 for(const z of [75,94.91])d.box(50.65,56.66,z,14.36,1.68,.21,0x62594f)
 for(const z of [67,103]){
  for(let i=0;i<5;i++)d.box(49+i*5.67,56.56,z,4.84,1.46,4.13,0x727977)
 }
}

export function domino(materials:Finishes,height:HeightField,_rows:Block[]):T.Group{
 const root=new T.Group(),mass=new Kit(materials,height),detail=new Kit(materials,height)
 root.name='Domino Park'
 root.add(cladding(mass));masonry(root,detail)
 refinery(mass,detail);neighborhood(mass,detail)
 root.add(mass.flush('Domino · chimney and skyline'))
 nearby(root,detail.flush('Domino · piers, cornices and shopfronts'),0,0,434)
 waterfront(root,materials,height)
 return root
}
