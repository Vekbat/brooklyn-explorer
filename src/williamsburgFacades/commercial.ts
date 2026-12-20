import type {Block} from '../data'
import {type Site,door,edges,glass,iron,shell} from './common'

const white=0xe3e3da,nickel=0xb0b9bc,blue=0x284650,red=0xdf392c
export function diner(s:Site,row:Block){
 const {body:k,detail}=s
 const fronts=shell(s,row,0x878787,0x535652),near=edges(detail,row)
 s.skin.finish(k,'Metropolitan · diner shell')
 for(const [i,f] of fronts.entries()){
  if(f.l<3.5)continue
  const grade=f.h(f.l/2),street=i===5||i===6||i===0
  f.trim(row[3]-.21,.044,.34,.204,iron)
  if(!street)continue
  const n=Math.round(f.l/2.48),pitch=f.l/n
  f.trim(grade+1.76,.052,4.39,.134,nickel,'metal')
  f.trim(grade+3.76,.188,.56,.611,blue)
  f.trim(grade+3.84,.511,.091,.04,red,'dusk')
  f.trim(grade+3.53,.498,.069,.045,white,'dusk')
  f.trim(grade+.2,.116,.48,.11,iron)
  for(let j=0;j<n;j++){
   const u=(j+.5)*pitch,g=f.h(u)
   if(i===5&&j===1){
    // Keep the door flush with the original front line.
    door(near[i],u,pitch-.19,iron)
    near[i].box(u,g+2.96,.19,pitch-.15,.94,.15,blue)
    detail.text(near[i],u,g+2.91,.284,1.58,.47,'518','#fceac4')
   }else{
    f.box(u,grade+2.21,.145,pitch-.182,2.33,.114,glass,'glass')
    near[i].box(u,grade+2.84,.216,pitch-.18,.074,.07,nickel,'metal')
    near[i].box(u,grade+2.2,.225,.071,2.34,.08,nickel,'metal')
    near[i].box(u,grade+1.03,.241,pitch-.05,.134,.267,white,'metal')
    for(let p=0;p<5;p++)near[i].box(u,grade+.48+p*.11,.158,pitch-.065,.045,.095,white,'metal')
   }
   if(i!==0){
    f.box(u,row[3]-2.08,.06,pitch-.28,2.29,.145,0x676d71,'metal')
    for(let n=-1;n<=1;n++)near[i].box(u+n*.45,row[3]-2.08,.154,.041,2.23,.056,nickel,'metal')
   }
  }
  if(i!==0){
   const u=f.l/2,w=f.l*.879,h=grade+5.29
   f.box(u,h,.281,w,1.99,.567,0x153440)
   for(const sign of [-1,1]){
    f.box(u,h+sign*.922,.567,w+.12,.086,.056,white,'metal')
    f.box(u+sign*w*.5,h,.568,.098,1.93,.066,nickel,'metal')
   }
   f.box(u+w*.306,h,.591,w*.317,1.53,.082,red,'dusk')
   k.text(f,u-w*.167,h,.614,w*.613,1.38,"Kellogg’s",'#ff6742',null,'italic bold 139px Georgia')
   k.text(f,u+w*.306,h,.651,w*.287,.946,'DINER','#fff4da',null,'bold 117px Arial',4)
  }
 }
 for(let i=0;i<3;i++){
  k.box(2631+i*2.5,row[3]+.49,-2545,1.7,.99,2.13,nickel)
  k.pole(2631+i*2.5,row[3]+.99,-2545,.94,.13,iron)
 }
}

export function vale(s:Site,rows:Block[]){
 const {body:k,detail}=s
 const [ground,terrace,tower]=rows
 for(const row of [ground,terrace]){
  const fronts=shell(s,row,blue,row===ground?0x6e774b:0x85857b)
  const near=edges(detail,row)
  for(const [i,f] of fronts.entries()){
   if(f.l<2.1)continue
   f.trim(row[3]-.293,.051,.581,.266,white)
   f.trim(row[3]-.77,.071,.168,.252,iron)
   const n=Math.ceil(f.l/3.14),pitch=f.l/n
   const entry=row===ground&&(i===8||i===9)
   const jDoor=i===9?n-5:Math.floor(n/2)
   for(let j=0;j<n;j++){
    const u=(j+.5)*pitch,y=row[9]?f.h(u):row[2],h=row[3]-.88-y
    f.box(u,y+h/2-.21,.033,pitch-.174,h+.42,.085,glass,'glass')
    f.box(j*pitch,y+h/2-.21,.062,.173,h+.42,.214,iron)
    near[i].box(u,y+h*.64,.101,pitch,.09,.119,iron)
    near[i].box(u,y+h*.49,.11,.067,h,.112,iron)
    if(!entry||j!==jDoor)continue
    door(near[i],u,pitch-.22,iron)
    f.box(u,y+3.21,.69,5.62,.283,1.62,iron)
    near[i].box(u,y+3.07,1.4,5.28,.04,.054,0xf7cc87,'dusk')
    detail.text(near[i],u,y+4.28,.205,5.89,.598,'THE WILLIAM VALE','#eee8d6',null,'500 109px Arial',6)
   }
  }
 }
 const fronts=shell(s,tower,0x293b46,0x595e60)
 s.skin.finish(k,'Wythe · hotel tower and podium')
 const near=edges(detail,tower),base=tower[2],top=tower[3]
 const rooms=15,skirt=base+13.5,step=(top-skirt-3.48)/rooms
 for(const [i,f] of fronts.entries()){
  const n=Math.max(1,Math.round(f.l/3.18)),pitch=f.l/n
  if(f.l<2.6)continue
  f.trim(base+6.66,.061,13.33,.144,0x20313a,'glass')
  for(let j=0;j<n;j++){
   const u=(j+.5)*pitch
   f.box(u,(top+skirt)*.5,.062,pitch-.119,top-skirt,.133,j%4?0x476172:0x354857,'glass')
   near[i].box(u,(top+skirt)*.5,.148,.088,top-skirt,.078,iron)
   near[i].box(u,base+6.67,.172,.091,13.34,.098,iron)
  }
  // Vale's white V-pairs run up through the dark amenity storeys.
  const count=Math.max(1,Math.round(f.l/12.58))
  for(let j=0;j<count;j++){
   const u=f.l*(j+.5)/count
   for(const sign of [-1,1])k.beam(f.at(u,base,.484),f.at(u+sign*f.l/(2*count),skirt,.484),1.055,white,'matte','box')
  }
  for(let j=0;j<=rooms;j++){
   const h=skirt+step*j
   f.trim(h,.352,.318,1.004,white)
   f.trim(h+.639,.724,.944,.095,0x68808a,'glass')
   near[i].trim(h+1.15,.734,.074,.114,iron)
   for(let l=1;l<n;l++)near[i].box(pitch*l,h+.688,.748,.063,.994,.097,iron)
  }
  f.trim(top-.263,.39,.53,1.19,white)
 }
}
