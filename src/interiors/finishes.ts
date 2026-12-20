import * as T from 'three'
import {Room,pi,tau,both} from './room'
import type {Material} from 'three'

export function grain(c:CanvasRenderingContext2D,random:()=>number,amount=22){
 const w=c.canvas.width,h=c.canvas.height,pixels=c.getImageData(0,0,w,h),data=pixels.data
 for(let i=0;i<data.length;i+=4){
  const v=(random()-.5)*amount
  for(let j=0;j<3;j++)data[i+j]+=v
 }
 c.putImageData(pixels,0,0)
}
export function marble(r:Room,color:string,u=1,v=1,polished=false){
 return r.stone(r.paint(512,512,(c,w,h)=>{
  c.fillStyle=color;c.fillRect(0,0,w,h)
  for(let i=0;i<110;i++){
   c.beginPath()
   const y=r.random()*h,freq=r.random()*.04,amp=r.random()*29
   for(let x=0;x<=w;x+=5)c.lineTo(x,y+Math.sin(x*freq)*amp+Math.sin(x*.009)*48+r.random()*4)
   c.strokeStyle=i%3?'#fff7e712':'#482f2510';c.lineWidth=.5+r.random()**3*7;c.stroke()
  }
  grain(c,r.random,14)
 },u,v),polished)
}
export function tiles(r:Room,u:number,v:number,palette:string[],joint:string,brick=false,polished=false){
 return r.stone(r.paint(512,512,c=>{
  c.fillStyle=joint;c.fillRect(0,0,512,512)
  const w=brick?64:128,h=brick?32:128
  for(let y=0;y<512;y+=h)for(let x=brick&&y/h%2?-w/2:0;x<512;x+=w){
   c.fillStyle=palette[Math.floor(r.random()*palette.length)]
   c.fillRect(x,y,w-2,h-2)
   c.fillStyle='#ffead236';c.fillRect(x,y,w-2,1.5)
   c.fillStyle='#1c080d44';c.fillRect(x,y+h-3,w-2,1.5)
   for(let i=0;i<70;i++){
    c.fillStyle=i%3?'#1c080d09':'#ffebd916'
    c.fillRect(x+r.random()*(w-6),y+r.random()*(h-5),r.random()*6,r.random()*4)
   }
  }
  grain(c,r.random,brick?42:23)
 },u,v),polished)
}

export function textPanel(r:Room,text:string,color:string,paper:string,size=64){
 return r.lit(0xffffff,r.paint(1024,128,(c,w,h)=>{
  c.fillStyle=paper;c.fillRect(0,0,w,h)
  c.fillStyle=color;c.font='bold '+size+'px Georgia,serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,w/2,h*.54,w*.94)
 }))
}
export function glazing(r:Room,top:string,bottom:string){
 return r.lit(0xffffff,r.paint(256,512,(c,w,h)=>{
  const gradient=c.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,top);gradient.addColorStop(.72,bottom);gradient.addColorStop(1,top)
  c.fillStyle=gradient;c.fillRect(0,0,w,h)
  for(let i=0;i<22;i++){
   c.fillStyle='#45556b17'
   c.fillRect(r.random()*w,h*(.4+r.random()*.6),r.random()*w*.23,h)
  }
  grain(c,r.random,14)
 }))
}
// Fanlights with radial muntins. Local +z faces the walker.
export function windowBay(r:Room,width:number,height:number,f:Material,arched=true){
 const radius=width/2,y=arched?height-radius:height
 r.panel(0,y/2,0,width,y,f)
 if(arched){
  const g=r.geometry('fan',()=>new T.CircleGeometry(1,36,0,pi))
  r.shape(g,0,y,0,radius,radius,1,f)
  r.arch(0,y,0,radius,.16,.26,0xc9b38f)
  r.arch(0,y,.05,radius*.42,.04,.09,r.bronze)
  for(let i=1;i<10;i++){
   const a=i*pi/10
   r.rod([0,y,.04],[Math.cos(a)*radius,y+Math.sin(a)*radius,.04],.026,r.bronze)
  }
 }
 for(let i=-2;i<=2;i++)r.box(i*radius/2,y/2,.04,i%2?.042:.094,y,.105,r.bronze)
 const n=Math.ceil(y/1.24)
 for(let i=0;i<=n;i++)r.box(0,i*y/n,.05,width,i%n?.05:.14,.11,r.bronze)
 r.box(0,-.087,.08,width+.52,.17,.4,0xd3bf9c)
}
export function dial(r:Room){
 return r.lit(0xffffff,r.paint(512,512,c=>{
  c.fillStyle='#342520';c.fillRect(0,0,512,512)
  c.translate(256,256);c.fillStyle='#fff2c7';c.beginPath();c.arc(0,0,255,0,tau);c.fill()
  c.fillStyle='#38271b';c.textAlign='center';c.font='bold 42px Georgia,serif'
  for(let i=0;i<60;i++){
   c.fillRect(i%5?-1.5:-4,-246,i%5?3:8,i%5?12:21)
   if(!(i%5)){c.save();c.translate(0,-194);c.rotate(-i*tau/60);c.fillText(String(i/5||12),0,15);c.restore()}
   c.rotate(tau/60)
  }
  for(const [angle,length,width] of [[-.98,132,15],[1.047,192,10]]){
   c.save();c.rotate(angle);c.fillRect(-width/2,-length,width,length+34);c.restore()
  }
  c.beginPath();c.arc(0,0,17,0,tau);c.fill()
 }))
}
export function clock(r:Room,radius:number,face:Material){
 r.shape(r.geometry('dial',()=>new T.CircleGeometry(1,48)),0,0,.06,radius,radius,1,face)
 r.shape(r.geometry('dial rim',()=>new T.TorusGeometry(1,.07,8,48)),0,0,.078,radius,radius,radius,r.gold)
}
export function doors(r:Room,w:number,h:number){
 for(const side of both){
  r.box(side*w*.25,h*.5,0,w*.495,h,.14,0x442e26)
  r.box(side*w*.25,h*.61,.08,w*.39,h*.65,.04,0x1d2830)
  for(const j of both)r.box(side*w*.25+j*w*.193,h*.61,.11,.035,h*.65,.05,r.bronze)
  r.box(side*.14,h*.43,.19,.04,.51,.06,r.gold)
 }
 r.box(0,h+.1,0,w+.36,.21,.4,r.bronze)
}
