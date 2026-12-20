import * as T from 'three'

// One shared stamp. The arch and its rising sun repeat on the field notebook.
// Normal depth testing keeps the marker behind walls and passing vehicles.
function stamp(){
 const paper=document.createElement('canvas')
 paper.width=paper.height=256
 const c=paper.getContext('2d')!
 c.translate(128,113)
 const brass=c.createLinearGradient(-65,-100,80,110)
 for(const [offset,color] of [[0,'#ffe9ac'],[.34,'#c2873a'],[.52,'#fff0b0'],[.81,'#ca8538'],[1,'#ffda80']] as const)brass.addColorStop(offset,color)
 const ink='#271d14'
 function disc(radius:number,color:string|CanvasGradient){
  c.beginPath();c.arc(0,0,radius,0,2*Math.PI);c.fillStyle=color;c.fill()
 }
 c.lineJoin='round';c.lineCap='round'
 c.beginPath();c.moveTo(-42,80);c.lineTo(0,133);c.lineTo(42,80)
 c.lineWidth=13;c.strokeStyle=ink;c.stroke();c.fillStyle=brass;c.fill()
 disc(111,ink);disc(103,brass);disc(92,ink);disc(88,brass);disc(79,'#252921')
 c.lineWidth=12;c.strokeStyle=brass
 c.beginPath();c.moveTo(-39,40);c.lineTo(-39,-9);c.arc(0,-9,39,Math.PI,2*Math.PI)
 c.lineTo(39,40);c.moveTo(-49,40);c.lineTo(49,40);c.stroke()
 c.beginPath();c.arc(0,25,21,Math.PI,2*Math.PI);c.fillStyle=brass;c.fill()
 const texture=new T.CanvasTexture(paper)
 texture.colorSpace=T.SRGBColorSpace
 return new T.SpriteMaterial({map:texture,depthWrite:false,toneMapped:false})
}

export class Markers extends T.Group{
 private material?:T.SpriteMaterial
 private pool:T.Sprite[]=[]
 private used=0
 constructor(){
  super()
  this.name='Brass field markers'
 }
 place(id:string,x:number,y:number,z:number,distance:number){
  const i=this.used++
  if(!this.pool[i]){
   const sprite=new T.Sprite(this.material??=stamp())
   this.add(sprite);this.pool.push(sprite)
  }
  const marker=this.pool[i]
  marker.name=id;marker.visible=true
  marker.position.set(x,y+1.42,z)
  // Limit apparent size at close range, taper away at the edge of visibility.
  const size=Math.min(1.15,distance*.082)*(1-T.MathUtils.smoothstep(distance,37,51))
  marker.scale.set(size,size,1)
 }
 finish(){
  this.visible=this.used>0
  for(let j=this.used;j<this.pool.length;j++)this.pool[j].visible=false
  this.used=0
 }
}
