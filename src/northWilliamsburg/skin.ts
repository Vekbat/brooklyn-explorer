import * as T from 'three'
import {type Kit,type V} from '../kit'
import {common} from '../light'

// Continuous strips and non-rectangular envelopes. Unlike boxes these meet
// exactly at both a bend in plan and a change in elevation.
export class Skin {
 position:number[]=[]
 color:number[]=[]
 triangle(a:V,b:V,c:V,tint:number){
  this.position.push(...a,...b,...c)
  for(let i=0;i<3;i++)this.color.push((tint>>16)/255,(tint>>8&255)/255,(tint&255)/255)
 }
 quad(a:V,b:V,c:V,d:V,tint:number){
  this.triangle(a,b,c,tint);this.triangle(a,c,d,tint)
 }
 finish(k:Kit,name:string){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.position,3))
  g.setAttribute('tint',new T.Float32BufferAttribute(this.color,3));g.computeVertexNormals()
  const m=new T.Mesh(g,new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:k.palette.lights,
   vertexShader:`attribute vec3 tint;varying vec3 wp,wn,col;
    void main(){wp=position;wn=normal;col=tint;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fragmentShader:common+`varying vec3 wp,wn,col;
    void main(){
     vec3 n=normalize(gl_FrontFacing?wn:-wn);
     float grain=.955+.09*valueNoise(wp.xz*6.+wp.y*4.);
     vec3 c=illuminate(col*grain,wp,n,.96,visibility(wp,n));
     gl_FragColor=vec4(finish(c,wp),1.);
    }`
  }))
  m.layers.enable(1);m.name=name;k.group.add(m)
 }
}
