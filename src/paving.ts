// Flemish-grey granite blocks laid across the direction of travel. The angular
// high-frequency relief and joints fade before a course becomes smaller than a pixel.
export const stoneCourse=/*glsl*/`
uniform sampler2D paving;
void setts(vec2 uv, vec3 asphalt, vec3 sampleColor, inout vec3 roadColor, inout vec3 rib){
 vec2 pp=(uv-vec2(-912.,-1620.))*vec2(3./3584.,3./1536.);
 vec3 type=texture2D(paving,pp).rgb;
 float edge=max(abs(pp.x-.5),abs(pp.y-.5));
 float pct=smoothstep(.14,.68,max(type.r,type.g))*(1.-step(.499,edge));
 vec2 p=mat2(.99868,-.05135,.05135,.99868)*uv;
 float tileSize=max(length(dFdx(uv)),length(dFdy(uv)));
 float lane=smoothstep(.27,.73,type.b)*pct;
 float across=step(type.r,type.g);
 vec2 st=mix(p.yx,p,across);
 st+=.014*vec2(valueNoise(uv*7.),valueNoise(uv*4.51));
 st+=.0034*vec2(valueNoise(uv*42.),valueNoise(uv*48.81));
 vec2 dim=mix(vec2(.238,.132),vec2(.462,.312),lane);
 float row=floor(st.y/dim.y);
 st.x+=mix(.09*hash(vec2(row,31.17)),0.,lane)+mod(row,2.)*dim.x*.5;
 vec2 id=floor(st/dim),d=fract(st/dim)-.5;
 float a=hash(id+vec2(3.,4.)),b=hash(id+vec2(14.,17.));
 float radius=mix(.012+a*.013,.005,lane);
 vec2 u=abs(d)*dim-.5*dim+radius;
 float inner=radius-(length(max(u,0.))+min(0.,max(u.x,u.y)));
 float mortar=1.-smoothstep(.0005-tileSize*.5,.007+tileSize*.5,inner);
 float raised=1.-smoothstep(.003,.019+tileSize*.39,inner);
 float detail=1.-smoothstep(.037,.138,tileSize);
 vec3 mineral=vec3(.46,.454,.441)+vec3(.051,.063,.083)*lane;
 mineral+=mix(vec3(.072,.033,.019),vec3(-.037,-.017,.012),b)*detail;
 mineral+=vec3((a-.5)*.164+(b-.5)*.062)*detail;
 mineral+=(asphalt-.34)*.286+(sampleColor-.56)*.291;
 mineral*=1.-detail*(.27*mortar+.135*raised)*(1.-lane*.43);
 mineral*=1.-.055*(1.-detail);
 vec2 slope=normalize(d+vec2(.0001))*raised*(1.-mortar)*.735+(vec2(a,b)-.5)*.139+d*.204;
 slope=mix(slope.yx,slope,across);
 slope=mat2(.99868,.05135,-.05135,.99868)*slope;
 rib.xy=mix(rib.xy,rib.xy*.36+slope*detail*(1.-.74*lane),pct);
 roadColor=mix(roadColor,mineral,pct);
}`
