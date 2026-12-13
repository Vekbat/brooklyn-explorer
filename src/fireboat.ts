// 1 Water Street. Survey dimensions, concessions and assumptions in docs/LANDING.md.
import * as T from 'three'
import {type Block,HeightField,touch} from './data'
import {type V,type XZ,Front,Kit,Finishes} from './kit'
import {Skin} from './bridges'

export const fireboatBins=new Set([3395552,3335853])
const cladding=0xece7d9,trim=0xeee9db,pine=0x21453d,deep=0x173631
const zinc=0x414445,red=0x973f31,ridge=0x733429,glass=0x273532
const axis:XZ=[-999.08,-1355.37],end:XZ=[-984.56,-1345.44]
const roof=12.18,deck=2.309
const past=[-1023.75,-1376.15] as XZ,across=[-1015.0,-1370.25] as XZ

// Use the source ID for both solids and reserve the extra height for the
// monitor at the back of the building. Do not change global row indices.
export function fireboat(rows:Block[],palette:Finishes,height:HeightField){
 const h=rows.find(b=>b[0]===3395552)
 if(!h)throw Error('Check the OTI footprint for 1 Water Street')
 const k=new Kit(palette,height)
 const g=k.face(axis,end),booth=k.face(past,across)
 const outline=(f:Front,u:number,d:number,w:number,b:number)=>[f.xz(u,d),f.xz(u+w,d),f.xz(u+w,d+b),f.xz(u,d+b)].flat()
 const extra:Block[]=[
  [h[0],1,roof-.96,h[3],1,h[5],0,[outline(g,6.75,-7.54,4.35,4.15)],'1 WATER STREET',0],
  [-16202,1,deck,deck+3.92,1,3612,0,[outline(booth,3.03,3.06,4.46,4.44)],'',1]
 ]
 h[3]=roof;h[4]=2
 station(k);smokestack(k);terrace(k);seats(k);threshold(k)
 const group=new T.LOD()
 group.position.set(-1001,10,-1361)
 const detail=k.flush('Fireboat Station and Fulton Ferry Landing')
 detail.position.copy(group.position).negate()
 group.addLevel(detail,0)
 const far=new Kit(palette,height),fb=far.face(axis,end)
 fb.box(8.78,6.08,-3.77,17.59,7.96,7.54,cladding)
 fb.box(8.78,10.91,-3.77,16.97,1.864,7.24,red)
 fb.box(8.925,14.08,-5.46,4.35,5.513,4.154,trim)
 fb.box(8.925,17.839,-5.46,4.559,3.288,4.26,pine)
 fb.box(8.925,19.835,-5.46,4.854,.813,4.74,red)
 const mass=far.flush('Fireboat Station beyond the river')
 mass.position.copy(detail.position)
 group.addLevel(mass,touch?528:770,.12)
 return {extra,group}
}
function hip(f:Front,s:Skin,x:number,z:number,w:number,b:number,y:number,t:number,cap:number,capDepth:number){
 const ring=(u:number,d:number,l:number):V[]=>[[x-u/2,l,z-d/2],[x+u/2,l,z-d/2],[x+u/2,l,z+d/2],[x-u/2,l,z+d/2]]
 const edge=ring(w,b,y),top=ring(cap,capDepth,t)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  s.quad(edge[i],edge[j],top[j],top[i],red,7)
  f.kit.beam(f.at(...edge[i]),f.at(...top[i]),.096,ridge,'matte','box')
  f.kit.beam(f.at(...edge[i]),f.at(...edge[j]),.127,0x432e25,'matte','box')
 }
 f.box(x,t,z,cap+.062,.074,capDepth+.062,ridge)
 f.box(x,y-.083,z,w-.04,.17,b-.041,trim)
 f.box(x,y-.023,z,w+.023,.081,b+.023,pine)
}
function sash(f:Front,x:number,y:number,w:number,h:number,double=false,door=false){
 f.box(x,y,.032,w+.279,h+.214,.088,pine)
 f.box(x,y,.088,w+.127,h+.068,.031,deep)
 const n=double?2:1,b=w/n
 for(let i=0;i<n;i++){
  const u=x+(i-(n-1)/2)*b
  f.box(u,y,.114,b-.086,h-.099,.028,glass,'glass')
  for(let j=0;j<2;j++)f.box(u+(j-.5)*.328*b,y,.139,.024,h-.076,.021,pine)
  for(let j=-1;j<=1;j++)f.box(u,y+j*.247*h,.151,b-.063,j?.026:.072,.038,pine)
  if(door){
   f.box(u,y-h*.321,.164,b-.019,h*.389,.054,deep)
   f.box(u,y-h*.32,.199,b-.184,h*.307,.046,pine)
   f.box(u+.34*b,y-.19,.242,.047,.311,.067,0xb4975e,'metal')
  }
 }
 if(double)f.box(x,y,.158,.129,h,.06,deep)
 f.box(x,y+.5*h+.101,.093,w+.368,.106,.214,pine)
 if(!door)f.box(x,y-.5*h-.098,.109,w+.329,.126,.245,pine)
}
function station(k:Kit){
 const f=k.face(axis,end),s=new Skin(f),w=f.l,b=7.54
 const bay=(u:number,d:number,p:number,q:number)=>k.face(f.xz(u,d),f.xz(p,q))
 const river=bay(0,-b,0,0),street=bay(w,0,w,-b),back=bay(w,-b,0,-b)
 s.block(w/2,-b/2,2.13,9.86,w,b,cladding,w,b,8)
 f.box(w/2,2.254,-b/2,w+.12,.434,b+.12,0x9b9785)
 f.box(w/2,2.52,-b/2,w+.187,.145,b+.17,trim)
 const trimRun=(a:Front)=>{
  for(const x of [.071,a.l-.071])a.box(x,6.154,.02,.166,7.449,.098,trim)
  a.trim(9.661,.068,.196,.153,trim)
  a.trim(9.789,.131,.117,.165,pine)
 }
 for(const p of [f,river,street,back])trimRun(p)
 for(const x of [1.41,4.781,7.919,11.073,15.512])sash(f,x,7.963,x===1.41||x>15?2.008:1.067,2.357,x===1.41||x>15)
 sash(f,1.484,4.126,2.052,1.649,true)
 sash(f,4.758,4.126,1.048,1.649);sash(f,7.91,3.825,1.117,2.752,false,true)
 for(const x of [1.606,3.77,5.934]){
  sash(street,x,4.172,1.095,1.623)
  sash(street,x,7.952,1.095,2.361)
 }
 for(const x of [1.3,3.166,4.374,6.24]){
  sash(river,x,7.953,1.012,2.295)
  sash(river,x,x===3.166||x===4.374?3.811:4.116,1.013,x===3.166||x===4.374?2.823:1.771,false,x===3.166||x===4.374)
 }
 for(const x of [1.542,4.22,13.511,16.062]){
  sash(back,x,7.95,1.15,2.362)
  sash(back,x,4.171,1.18,1.646)
 }
 sash(back,8.724,3.775,1.944,2.741,true,true)
 const south=bay(11.03,1.04,16.21,1.04)
 s.block(13.62,.512,2.145,5.366,5.18,1.056,cladding,5.18,1.056,8)
 for(const x of [.092,5.088])south.box(x,3.879,.024,.188,3.091,.096,trim)
 for(const x of [12.292,14.948])sash(bay(x,1.04,x+1,1.04),0,4.068,.931,1.497)
 hip(f,s,13.62,.63,5.764,1.684,5.439,6.162,3.997,.051)
 hip(f,s,w/2,-b/2,w+1.097,b+1.147,9.982,roof,w-b,.078)
 // A narrow projecting hood over the paired entrance on the river end.
 const hood=new Skin(river)
 for(const i of [-1,1]){
  const x=3.77+i*1.448
  hood.quad([x,5.431,-.011],[x,5.431,1.085],[3.77,6.192,1.085],[3.77,6.192,-.011],red,7)
  k.beam(river.at(x,5.425,1.09),river.at(3.77,6.186,1.09),.138,ridge,'matte','box')
  k.beam(river.at(x-i*.19,4.856,.097),river.at(x-i*.19,5.398,.898),.113,pine,'matte','box')
 }
 hood.quad([2.394,5.386,1.03],[5.137,5.386,1.03],[3.77,6.123,1.03],[3.77,6.123,1.03],0xa95443,8)
 hood.finish('Entry gable')
 river.box(3.77,5.414,.547,2.883,.122,1.166,trim)
 // Red brick chimney with corbelled courses and a flue.
 f.box(13.2,11.378,-.735,.598,3.475,.632,0x96563e)
 for(let i=0;i<22;i++)f.box(13.2,10.502+i*.119,-.735,.611,.017,.646,0xc89e7a)
 for(let i=0;i<3;i++)f.box(13.2,12.819+i*.115,-.735,.667+i*.063,.103,.67+i*.064,0x844732)
 f.tube(13.2,13.123,-.737,.26,.378,zinc)
 // Monitor tower and lookout, above the bridge-facing wall.
 const cx=8.925,cz=-5.465
 s.block(cx,cz,10.021,16.73,4.35,4.15,cladding,4.35,4.15,8)
 f.box(cx,17.88,cz,4.087,2.522,3.946,deep)
 f.box(cx,16.29,cz,4.756,.231,4.61,pine)
 f.box(cx,16.71,cz,4.657,.762,4.543,pine)
 f.box(cx,17.056,cz,4.783,.11,4.67,deep)
 for(const a of [bay(6.75,-3.39,11.1,-3.39),bay(11.1,-b,6.75,-b),bay(6.75,-b,6.75,-3.39),bay(11.1,-3.39,11.1,-b)]){
  for(const t of [.097,.903]){
   a.box(a.l*t,16.49,.313,.172,1.039,.172,pine)
   k.beam(a.at(a.l*t,15.603,-.025),a.at(a.l*t,16.267,.246),.156,deep,'matte','box')
  }
  for(let i=0;i<4;i++){
   const w=a.l/4,x=w*(i+.5)
   a.box(x,18.059,-.032,w-.14,1.801,.122,0x213237,'glass')
   a.box(x,18.058,.055,.038,1.803,.055,pine)
   for(let j=-1;j<2;j++)a.box(x,18.061+j*.46,.049,w-.06,.042,.051,pine)
   a.box(x,16.665,.198,w-.137,.416,.088,0x29574b)
  }
  for(let i=0;i<=4;i++)a.box(i*a.l/4,18.015,.041,.129,1.999,.118,pine)
  a.trim(19.013,.057,.143,.298,deep)
  a.trim(19.193,.109,.162,.377,pine)
 }
 hip(f,s,cx,cz,5.457,5.211,19.361,20.481,.116,.135)
 f.tube(cx,20.47,cz,.073,1.259,zinc,'metal','rod')
 f.box(cx,21.335,cz,.914,.047,.067,zinc)
 s.finish('Clapboard and shingled roof · 1 Water Street')
}


// The small Smokestack Building has its own footprint and height measurement.
function smokestack(k:Kit){
 const f=k.face([-1010.59,-1367.08],[-1012.9,-1363.54]),w=f.l
 const s=new Skin(f)
 s.block(w/2,-1.433,2.23,5.765,w,2.866,0xe4dcc9,w,2.866,8)
 s.block(2.728,-3.645,2.24,5.62,2.972,1.572,0xdfd6c3,2.972,1.572,8)
 for(const x of [-.146,w+.146]){
  s.quad([x,5.77,.286],[x,5.77,-3.025],[w/2,6.935,-3.025],[w/2,6.935,.286],0x994d40,7)
  k.beam(f.at(x,5.77,.299),f.at(w/2,6.935,.299),.139,ridge,'matte','box')
  f.box(x,5.733,-1.351,.128,.124,3.314,ridge)
 }
 for(const d of [-2.877,.014])s.quad([0,5.753,d],[w,5.753,d],[w/2,6.925,d],[w/2,6.925,d],0xe4dcc9,8)
 f.box(w/2,6.94,-1.38,.111,.116,3.356,red)
 f.box(2.738,5.61,-3.647,3.318,.222,1.94,red)
 f.box(3.52,5.625,-2.275,.536,2.91,.506,0x9c5d45)
 f.box(3.52,7.04,-2.275,.642,.136,.611,0x795141)
 for(const u of [.096,w-.096])f.box(u,3.954,.064,.168,3.391,.183,trim)
 f.box(w/2,4.124,.089,3.659,1.748,.152,0x50443b)
 for(const x of [1.203,3.025]){
  f.box(x,4.087,.178,1.691,1.559,.093,0x332a24,'glass')
  f.box(x+.037,4.085,.256,.04,1.533,.065,0xc9b797)
 }
 f.box(w/2,3.391,.359,3.857,.132,.762,0x835d3b)
 f.box(w/2,4.975,.179,3.884,.135,.439,0x804d37)
 f.box(w/2,5.481,.137,3.662,.691,.288,0xf0e9d7)
 k.text(f,w/2,5.454,.289,3.39,.421,'LUKE’S LOBSTER','#233442',null,'700 118px Georgia',4)
 const side=k.face(f.xz(w,0),f.xz(w,-4.404))
 sash(side,1.512,4.128,1.635,1.54,true)
 sash(side,3.529,3.758,1.024,2.604,false,true)
 s.finish('Smokestack Building')
}
function terrace(k:Kit){
 const f=k.face(past,across),h=deck
 const dark=0x294337,sand=0xe4dcc7,post=0xede5cf,oak=0x9b7351
 // Open trellis and shuttered seasonal counter with a single winter cover.
 f.box(5.26,h+1.544,5.28,4.47,3.088,4.44,0xd4c7aa)
 f.box(5.26,h+3.107,5.28,4.694,.186,4.73,post)
 f.box(5.26,h+3.332,5.28,4.372,.301,4.391,sand)
 for(const t of [0,10.51]){
  for(const a of [.154,2.651,5.25,7.821,10.36]){
   f.box(a,h+1.653,t,.135,3.305,.135,post)
   if(a!==.154&&a!==10.36)f.box(t,h+1.653,a,.135,3.305,.135,post)
  }
  f.box(5.25,h+3.284,t,10.649,.223,.162,post)
  f.box(t,h+3.284,5.25,.162,.223,10.644,post)
 }
 for(const d of [2.62,7.9])f.box(d,h+3.296,5.25,.114,.129,10.45,post)
 for(let i=0;i<25;i++)f.box(5.25,h+3.42,.085+i*.431,10.586,.086,.091,post)
 const corners:XZ[]=[[0,0],[10.51,0],[10.51,10.51],[0,10.51]]
 for(let i=0;i<4;i++){
  const r=k.face(f.xz(...corners[i]),f.xz(...corners[(i+1)%4]))
  // Closed winter serving shutters face outward from each side.
  r.box(5.25,h+2.062,3.016,4.217,1.737,.119,dark)
  r.box(5.25,h+1.204,2.754,4.887,.155,.741,oak)
  for(let j=0;j<12;j++)r.box(5.25,h+1.347+j*.131,2.932,4.108,.026,.049,0x476050)
  for(let j=0;j<25;j++)r.box(.238+j*.417,h+3.042,-.023,.417,.334,.142,j%2?dark:sand)
 }
}
function seats(k:Kit){
 const steel=0x434846,timber=0x937358
 const bench=(a:XZ,b:XZ)=>{
  const p=k.face(a,b)
  for(const u of [.305,p.l-.305]){
   p.box(u,deck+.246,0,.198,.49,.507,steel)
   p.box(u,deck+.672,-.242,.079,.497,.082,steel)
   p.box(u,deck+.573,.035,.069,.064,.604,steel)
  }
  for(let j=0;j<5;j++)p.trim(deck+.474,-.191+j*.091,.071,.083,timber)
  for(let j=0;j<3;j++)p.trim(deck+.674+j*.114,-.237,.102,.052,timber)
 }
 const west=k.face([-1050,-1363],[-1039,-1392])
 for(const u of [4.3,9,13.7])bench(west.xz(u,2.06),west.xz(u+3.723,2.06))
 const north=k.face([-1039,-1392],[-998,-1365])
 for(const u of [4.6,13.2,21.95,31.26,40.3])bench(north.xz(u,1.764),north.xz(u+3.413,1.764))
 for(const u of [3.63,9.29,17.8,27.83,37.62]){
  north.tube(u,deck,1.86,.5,.795,0x3a4741)
  north.tube(u,deck+.759,1.86,.552,.081,0x1c2828)
  north.tube(u,deck+.84,1.86,.322,.014,0x122021)
 }
 for(const u of [3.412,27.14]){
  west.tube(u,deck+.002,2.624,3.074,.025,0xc3b69a)
  west.tube(u,deck+.028,2.624,2.357,.012,0x8f907b)
  for(let i=0;i<8;i++){
   const t=.25*i*Math.PI
   west.tube(u+.838*Math.sin(t),deck+.041,2.624+.838*Math.cos(t),.382,.012,0x575f57)
  }
 }
}

// Service bollards and a timber access walk on the landward edge, located
// relative to the entrance. Meter-scale placement is interpretive.
function threshold(k:Kit){
 const f=k.face(axis,end)
 const river=k.face(f.xz(0,-7.54),f.xz(0,0))
 const post=(x:number,z:number,h:number)=>{
  const y=k.terrain.at(x,z)
  k.pole(x,y-.13,z,.167,.167+h,zinc)
  k.pole(x,y+h-.11,z,.193,.047,0x999087)
  k.pole(x,y+h+.038,z,.147,.046,0x39423e)
 }
 for(let i=0;i<8;i++)post(...f.xz(-.044+i*2.407,2.834),.889)
 for(let i=0;i<6;i++)post(...f.xz(-2.04-1.82*i,2.84+.096*i*i),.878)
 for(let i=0;i<8;i++)post(...f.xz(20.21+i*2.54,3.91-.42*i),.86)
 const iron=0x31443b
 for(const s of [-1,1]){
  const x=3.77+s*1.297
  for(let i=0;i<3;i++)river.tube(x,2.156,.373+i*.83,.057,1.16,iron)
  k.beam(river.at(x,3.321,.325),river.at(x,3.321,2.105),.059,iron)
 }
 for(const [w,y,d] of [[2.761,2.287,2.471],[2.72,2.371,2.122]])river.box(3.77,y,d/2,w,.104,d,0xb3aa94)
 for(const x of [7.906])f.box(x,2.297,.358,1.722,.192,.824,0xbebbad)
 for(const x of [-2.61,17.33]){
  const d=x<0?-.5:3.123
  const y=f.h(x,d)
  f.tube(x,y-.071,d,.151,5.017,iron)
  for(const [a,h,r] of [[0,.256,.498],[.228,.539,.319],[.792,.078,.282],[4.23,.321,.285],[4.54,.104,.55],[5.269,.105,.617],[5.366,.087,.39],[5.445,.135,.137]])f.tube(x,y+a,d,r,h,iron)
  f.tube(x,y+4.62,d,.49,.669,0xded4b4,'glass')
  for(const q of [-.196,.196])for(const r of [-.184,.184])f.box(x+q,y+4.95,d+r,.038,.69,.041,iron)
 }
}
