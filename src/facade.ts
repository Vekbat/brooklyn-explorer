import {common} from './light'
export const facadeVert=/*glsl*/`
 attribute float grade;
 attribute vec4 spec;
 attribute vec4 surface;
 varying vec3 wp;
 varying vec3 wn;
 varying float baseSlope;
 varying vec4 cell;
 varying vec4 kind;
 void main(){
  wp=position;wn=normal;cell=spec*(1./128.);kind=surface;baseSlope=grade*.01;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
export const facadeFrag=common+/*glsl*/`
 uniform sampler2D brick;
 uniform sampler2D brickN;
 uniform sampler2D photo;
 uniform samplerCube envTex;
 uniform vec3 probeCenter;
 uniform vec3 tileData;
 uniform float reflectOn;
 varying vec3 wp;
 varying vec3 wn;
 varying float baseSlope;
 varying vec4 cell;
 varying vec4 kind;
 float lineAA(float d,float w,float fuzz){return 1.-smoothstep(w-fuzz,w+fuzz,abs(d));}
 vec3 glassColor(vec3 n,vec3 dir,vec2 st,vec2 bay,float seed,float style,float dist,float vis,float facing,float rough){
  float noise=hash(bay+seed),n2=hash(bay.yx+13.22+seed);
  vec3 reflected=reflect(-dir,n);
  // Slight bowing of individual sealed glazing units. No motion on static surfaces.
  reflected.xz+=sin(vec2(st.y*3.14,st.x*3.14))*.016*(noise-.5);
  reflected.y+=.012*(n2-.5)+sin(st.y*6.28)*.004;
  vec3 env=skyColor(normalize(reflected));
  if(reflectOn>.5&&probe<.5&&dist<460.){
    vec3 loc=wp-probeCenter;
    vec3 parallax=normalize(reflected+loc/max(46.,length(loc)*1.95));
    vec3 actual=textureCube(envTex,parallax,rough).rgb;
    env=mix(env,actual,1.-smoothstep(145.,455.,length(loc)));
  }else if(reflected.y<.37){
    vec3 urban=mix(vec3(.18,.21,.255),vec3(.47,.475,.47),valueNoise(reflected.xz*vec2(14.,18.)));
    env=mix(urban*(1.-.77*uNight),env,smoothstep(.06,.41,reflected.y));
  }
  vec3 tint=vec3(.64,.807,.90);
  if(style==8.)tint=vec3(.36,.40,.455);
  if(style==6.)tint=vec3(.61,.785,.862);
  if(style==11.)tint=vec3(.64,.854,.96);
  float fres=pow(1.-facing,4.);
  vec3 pane=mix(vec3(.046,.072,.095),env*tint,(.53+.24*noise+.21*fres));
  // Recessed shades and rooms at different depths. Position the back plane on a view ray.
  vec2 look=vec2(dot(dir,vec3(-n.z,0.,n.x)),dir.y)/max(.13,dot(wn,dir));
  vec2 back=st-look*.32;
  float shade=step(n2,.35)*step(.14+noise*.8,back.y);
  float width=step(noise,.34)*step(.1+.64*n2,abs(back.x-.5)*2.);
  float inside=step(0.,min(min(back.x,back.y),min(1.-back.x,1.-back.y)));
  vec3 curtain=mix(vec3(.68,.685,.645),vec3(.275,.314,.36),n2);
  curtain*=.82+.12*cos(back.x*47.);
  float bulb=hash(bay*8.2+seed);
  float light=max(step(.961,bulb),uDusk*smoothstep(.625,.737,bulb));
  vec3 room=mix(vec3(.065,.075,.071),vec3(.58,.402,.197)+uDusk*vec3(.42,.291,.155),light);
  room+=step(.85,back.y)*step(.88,noise)*vec3(.4,.36,.22);
  room=mix(room,curtain,max(shade,width));
  room*=.62+.38*inside;
  // Roller shades, drapes and warm highlights often continue across
  // two or three adjacent bays. Group them on a floor, not across corners.
  if(style==6.||style==7.||style==11.||style==16.){
    float elevation=dot(floor(n.xz*4.+.5),vec2(197.,53.));
    float stagger=hash(vec2(bay.y,seed+elevation));
    vec2 suite=vec2(floor((bay.x+stagger*3.)/2.5),bay.y)+vec2(elevation,seed);
    float pull=hash(suite+.68),fabric=hash(suite+3.57),warm=hash(suite+23.);
    float lower=.024+floor(9.*pull)*.116;
    vec2 rear=st-look*.083;
    float lip=1.-smoothstep(.012,.026,abs(rear.y-lower));
    float visible=1.-smoothstep(140.,410.,dist);
    float roller=step(.455,fabric)*smoothstep(lower-.008,lower+.012,rear.y);
    float linen=step(fabric,.225)*smoothstep(.17+.196*pull,.205+.194*pull,abs(rear.x-.5));
    float open=1.-max(roller,linen);
    vec3 cloth=mix(vec3(.394,.411,.421),vec3(.738,.687,.59),hash(suite+7.3));
    cloth*=.91+.07*noise+.057*linen*cos(rear.x*49.)*visible;
    cloth*=1.-.37*roller*lip*visible;
    float heat=max(step(.898,warm),uDusk*smoothstep(.534,.674,warm));
    vec3 interior=mix(vec3(.069,.082,.086),vec3(.474,.325,.169)+uDusk*vec3(.487,.332,.196),heat);
    interior+=vec3(.114,.115,.109)*step(.77,back.y);
    interior*=.61+.39*inside;
    float reflection=mix(.643,.361,1.-open)+.082*(noise-.5);
    vec3 glass=mix(mix(cloth,interior,open),env*tint,mix(reflection,1.,fres));
    pane=mix(pane,glass,.64*visible+.16);
    room=mix(room,mix(cloth,interior,open),visible);
    light=heat;shade=roller;width=linen;
  }
  pane=mix(pane,room,(.25+.22*max(shade,width))*(1.-fres)*(style==8.?.35:1.));
  pane+=vec3(.325,.187,.071)*light*uDusk*(1.-fres)*(1.-.62*max(shade,width));
  pane+=pow(max(dot(normalize(reflected),sun),0.),700.)*vec3(1.,.86,.62)*vis;
  return pane;
 }
 void main(){
  vec3 toEye=cameraPosition-wp;
  float dist=length(toEye);
  vec3 dir=toEye/dist;
  vec3 n=normalize(wn);
  float vis=visibility(wp,n);
  float s=floor(kind.x+.5), seed=kind.y;
  float r=hash(vec2(seed,13.67)),r2=hash(vec2(4.74,seed));
  float retail=kind.z;
  float height=cell.y;
  float floors=kind.w;
  vec2 local=(wp.xz-tileData.xy)/256.+.5;
  if(s==17.){
   vec3 c;
   if(n.y>.9){
    float rough=valueNoise(wp.xz*1.71)*.12+valueNoise(wp.xz*34.)*.135;
    c=vec3(.434,.398,.339)*(.85+rough);
    c*=.934+.125*step(.73,fract(wp.x*.267+wp.z*.082));
   }else{
    float bay=cell.x/1.24;
    vec2 uv=vec2(bay,cell.y);
    c=mix(vec3(.029,.216,.169),vec3(.118,.317,.28),hash(vec2(floor(bay)+seed,4.)));
    c*=.894+.14*valueNoise(uv*vec2(24.,.92));
    c*=.61+.39*smoothstep(-.12,.44,cell.y);
    c*=1.-.33*(1.-smoothstep(.005,.017,abs(fract(bay)-.5)));
    c=mix(c,vec3(.201,.204,.195),step(cell.w-.078,cell.y));
    c=mix(c,vec3(.13,.153,.124),step(cell.y,.13));
   }
   gl_FragColor=vec4(finish(illuminate(c,wp,n,.93,vis),wp),1.);return;
  }
  if(s==18.){
   float slab=cell.w/kind.w;
   float x=cell.x/max(1.,cell.z)*floor(cell.z/4.38+.5);
   float y=fract(cell.y/slab);
   float side=smoothstep(.93,.99,abs(fract(x)-.5)*2.);
   vec3 c=mix(vec3(.095,.098,.106),vec3(.46,.451,.441),side);
   c*=.66+.34*smoothstep(.139,.614,y);
   c=mix(c,vec3(.482,.465,.437),1.-smoothstep(.044,.081,y));
   c=mix(c,vec3(.611,.246,.095),.66*step(.063,y)*step(y,.344));
   if(n.y>.9)c=vec3(.479,.466,.428)*(.95+.087*valueNoise(wp.xz*3.76));
   gl_FragColor=vec4(finish(illuminate(c,wp,n,.9,vis),wp),1.);return;
  }
  if(n.y>.9){
    vec3 aerial=overhead(wp.xz);
    if(tileData.z>.5&&all(lessThan(abs(local-.5),vec2(.499))))aerial=texture2D(photo,local).rgb;
    float farRoof=smoothstep(38.,152.,dist);
    float detail=1.-smoothstep(47.,193.,dist);
    float grey=dot(aerial,vec3(.26,.61,.13));
    // Use imagery as a low-frequency roof cue. At walking distance the
    // photograph is softer than the 3D equipment, so bring in membrane grain.
    float value=.307+.387*r;
    if(s==5.||s==6.||s==7.)value=.565+.14*r;
    if(s==9.)value=.417;
    if(s==8.||s==13.||s==10.&&wp.y>140.)value=.242;
    vec3 c=vec3(1.,.998,.976)*value;
    if(detail>.0){
      vec2 uv=cell.xz;
      float scale=max(.002,length(fwidth(uv))*.59);
      float strip=1.04+.52*r2;
      float width=uv.y/strip;
      float run=8.4+2.73*r;
      float joint=fract((uv.x+hash(vec2(floor(width),seed))*run)/run)*run;
      float split=fract(width)*strip;
      float seal=min(min(joint,run-joint),min(split,strip-split));
      float seam=1.-smoothstep(.009,.026+scale,seal);
      float lip=1.-smoothstep(.012,.028+scale,abs(split-.049));
      float m=1.-smoothstep(.015,.163,scale);
      float patina=valueNoise(uv*vec2(.367,.51))-.5;
      float grit=(valueNoise(uv*42.)-.5)*.093*(1.-smoothstep(.01,.047,scale));
      c*=1.+detail*(.025*(hash(vec2(floor(width),seed))-.5)+patina*.094+grit+.095*lip*m-.274*m*seam);
      c+=vec3(.055,.061,.066)*pow(1.-max(dir.y,0.),3.)*detail;
    }
    float photoMix=(tileData.z>.5?.682:.33)*(.064+.936*farRoof);
    // The March survey's baked shadows do not track winter sun angles.
    photoMix*=mix(.26,1.,smoothstep(.045,.41,sun.y));
    if(s==9.)photoMix*=.14;
    if(s==8.||s==13.||s==10.&&wp.y>140.)photoMix*=.235;
    aerial*=1.-.27*smoothstep(.51,.98,grey);
    c=mix(c,mix(aerial,vec3(grey),.13),photoMix);
    gl_FragColor=vec4(finish(illuminate(c,wp,n,1.,vis),wp),1.);return;
  }
  float face=clamp(dot(n,dir),.01,1.);
  vec3 tangent=vec3(-n.z,0.,n.x);
  float unit=cell.w/max(floors,1.);
  float lengthM=cell.z;
  float x=cell.x;
  float y=height;
  float spacing=2.68;
  vec2 openSize=vec2(.51,.59);
  vec3 col=vec3(.6);
  bool brickwork=false;
  bool zinc=false;
  bool blank=false;
  float raised=0.;
  if(s==0.){ // stoop-front masonry
    spacing=2.15;openSize=vec2(.49,.60);
    col=mix(vec3(.39,.254,.206),vec3(.66,.489,.368),r);
    if(r2>.78)col=mix(vec3(.55,.489,.407),vec3(.81,.753,.635),r);
    brickwork=r2<.42;
  }else if(s==1.||s==2.){
    spacing=s==2.?3.26:2.48;
    openSize=s==2.?vec2(.75,.692):vec2(.55,.59);
    col=mix(vec3(.39,.204,.142),vec3(.731,.462,.318),r);
    if(r2>.72)col=vec3(.64,.551,.436);
    if(s==2.&&r2<.25)col=vec3(.355,.328,.322);
    brickwork=true;
  }else if(s==3.||s==7.||s==16.){
    spacing=s==7.?2.65:2.9;
    col=mix(vec3(.57,.56,.526),vec3(.89,.87,.808),r);
    openSize=vec2(.775,.778);
    if(s==7.){col=vec3(.84,.84,.818);openSize=vec2(.83,.91);}
    if(s==16.){col=vec3(.803,.794,.75);openSize=vec2(.74,.763);spacing=3.32;}
  }else if(s==4.||s==11.||s==10.){
    spacing=1.54;openSize=vec2(.955,.948);
    col=s==11.?vec3(.405,.494,.519):vec3(.323,.343,.357);
    if(s==10.){col=vec3(.605,.456,.332);openSize=vec2(.79,.747);spacing=2.05;}
  }else if(s==5.){ // terracotta podium
    col=vec3(.653,.642,.627);spacing=2.;openSize=vec2(.96,.978);
    blank=true;
  }else if(s==6.){ // standing-seam zinc
    spacing=3.48;openSize=vec2(.747,.651);zinc=true;col=vec3(.414,.488,.534);
    if(wp.y>100.45)blank=true;
  }else if(s==8.||s==13.){
    spacing=1.36;openSize=vec2(.833,.92);col=vec3(.27,.217,.172);
    if(s==13.){blank=true;col=vec3(.141,.123,.108);}
  }else if(s==9.||s==12.){
    spacing=s==9.?4.6:2.65;
    openSize=s==9.?vec2(.564,.766):vec2(.491,.615);
    col=mix(vec3(.65,.616,.575),vec3(.812,.796,.756),r);
  }else if(s==14.||s==24.){
    col=mix(vec3(.354,.242,.183),vec3(.629,.551,.447),r2);
    if(r>.67)col=mix(vec3(.37,.371,.359),vec3(.714,.698,.629),r2);
    brickwork=r<.68;blank=true;
  }else{col=vec3(.445,.434,.414);blank=true;}
  if(lengthM<1.1&&s!=8.)blank=true;
  float shopHeight=min(5.2,cell.w*.97);
  bool podium=s==5.;
  bool store=(retail>.5||podium||s==24.)&&y<shopHeight && s!=9.&&s!=14.&&lengthM>2.8;
  if(store){unit=shopHeight;openSize=vec2(.96,.887);spacing=1.53;col=vec3(.218,.232,.235);blank=false;}
  else if(retail>.5&&s!=9.&&s!=5.&&cell.w>7.){
   unit=(cell.w-shopHeight)/max(1.,floors-1.);y-=shopHeight;
  }
  if(podium&&!store){
   if(n.x>.6&&n.z>.33&&wp.y<26.7&&wp.y>17.45){
    blank=false;unit=4.38;y=wp.y-17.6;col=vec3(.285,.318,.343);
   }
  }
  float bays=max(1.,floor(lengthM/spacing+.5));
  float w=lengthM/bays;
  vec2 uv=vec2(x/w,y/unit);
  vec2 ids=floor(uv);
  vec2 st=fract(uv);
  float turn=hash(ids+vec2(seed,19.24));
  float detail=1.-smoothstep(235.,760.,dist);
  float pix=max(length(fwidth(wp)),.001);
  float aa=min(.14,.43*pix);
  float ao=(.69+.31*smoothstep(-.1,5.6,height+1.));
  if(height<0.)ao=.62;
  if(s==0.||s==1.||s==2.||s==12.)ao*=.91+.09*r2;
  float corner=min(x,lengthM-x);
  vec3 wallN=n;
  float rib=0.;
  if(brickwork&&dist<245.){
   vec2 buv=vec2(x,-height)/1.35;
   vec3 br=texture2D(brick,buv).rgb;
   float l=dot(br,vec3(.3,.5,.2));
   col*=mix(vec3(1.),vec3(.53+1.04*l)*(.87+.24*br),.95);
   vec3 bn=texture2D(brickN,buv).xyz*2.-1.;
   wallN=normalize(n+(bn.x*tangent+vec3(0.,bn.y,0.))*.36);
  }
  if(s==14.&&dist<301.){
   vec2 walls=vec2(x,height);
   float cap=cell.w-y;
   float stain=(valueNoise(walls*vec2(1.613,.27))-.5)*.118+(valueNoise(walls*vec2(7.46,.834))-.5)*.081;
   col*=1.+stain-.138*(1.-smoothstep(.05,.675,y))-.14*exp(-abs(cap)*1.846);
   if(!brickwork){
    vec2 cement=walls/vec2(.414,.203);
    cement.x+=floor(cement.y)*.5;
    vec2 cellD=min(fract(cement),1.-fract(cement))*vec2(.414,.203);
    float seam=(1.-smoothstep(.002,.01+aa,min(cellD.x,cellD.y)))*(1.-smoothstep(.027,.116,pix));
    col*=.947+.106*hash(floor(cement)+seed)-.27*seam;
   }
   col=mix(col,vec3(.263,.261,.245),1.-smoothstep(.056,.075+aa,cap));
  }
  if(podium&&!store&&blank){
   float flutes=sin(y*36.)*.059+sin(y*72.)*.033;
   col+=flutes*(1.-smoothstep(.055,.19,pix));
   col*=1.-.217*lineAA(fract(x/1.95),.012,aa*.4);
   col*=1.-.21*lineAA(fract(y/1.05),.015,aa);
  }
  if(s==9.||s==12.||s==0.){
   vec2 tile=vec2((x+floor(y/.51)*.67)/1.46,y/.51);
   col*=.973+.05*hash(floor(tile)+seed);
   col*=1.-.176*lineAA(min(fract(tile).x,fract(tile).y),.009,min(.2,aa));
  }
  if(zinc||s==13.){
   float pair=fract(x/.369);
   float val=hash(vec2(floor(x/.369)+seed,floor(y/unit)));
   col*=.86+.225*val;
   col+=(.071*lineAA(pair,.043,aa*2.)-.106*lineAA(pair-.936,.041,aa*2.))*(1.-smoothstep(.09,.22,pix));
   col+=.065*sat(dot(reflect(-dir,n),normalize(vec3(-1.,.48,.6))));
   col*=1.-.445*lineAA(st.y,.019,aa*.35);
  }
  if(s==8.)col=mix(vec3(.136,.115,.107),vec3(.522,.383,.22),step(2.35,mod(ids.x,3.))*.52+turn*.18);
  if(s==4.||s==11.)col+=.054*step(.42,r2);
  if(s==3.||s==7.||s==16.){
    float vert=lineAA(st.x,.04,aa*.28);
    col*=1.-.107*vert;
    if(s==16.)col+=.023*(turn-.5);
  }
  vec2 offset=(st-.5)*vec2(w,unit);
  vec2 halfW=openSize*.5*vec2(w,unit);
  if(s==6.){offset.y-=.12;offset.x+=.062*sin(4.3*ids.x+ids.y*.73);}
  if(s==9.)offset.y-=.28;
  vec2 inside=halfW-abs(offset);
  float edge=min(inside.x,inside.y);
  float border=blank?0.:1.-smoothstep(.006,.08+aa,abs(edge));
  float recess=(s<=2.||s==9.||s==12.)?.155:.074;
  vec3 frame=mix(vec3(.119,.121,.117),vec3(.264,.288,.282),r);
  if(s==8.||s==10.)frame=vec3(.272,.208,.136);
  if(zinc)frame=vec3(.084,.105,.119);
  vec3 wall=illuminate(col,wp,wallN,ao,vis);
  if(s==0.||s==1.||s==12.||s==9.) {
   float sill=(1.-smoothstep(.061,.109+aa,abs(offset.y+halfW.y+.085)))*step(-.17,inside.x);
   float lintel=(1.-smoothstep(.064,.13+aa,abs(offset.y-halfW.y-.118)))*step(-.19,inside.x);
   wall=mix(wall,illuminate(col*1.15,wp,n,ao,vis),sat(sill+lintel));
   wall*=1.-.16*lineAA(offset.y+halfW.y+.186,.038,aa)*step(-.15,inside.x);
  }
  if(!blank&&y>=-.002){
   vec2 ray=vec2(dot(dir,tangent),dir.y)/max(face,.11);
   vec2 deep=offset-ray*recess;
   vec2 inner=halfW-abs(deep);
   float interior=min(inner.x,inner.y);
   float pane=smoothstep(-aa,.032+aa,min(edge,interior));
   vec3 win=glassColor(n,dir,deep/(2.*halfW)+.5,ids,seed,s,dist,vis,face,dist*.001);
   float bar=0.;
   if(s==0.||s==1.||s==9.||s==12.)bar=lineAA(deep.y-.09,.034,aa);
   else if(s==2.)bar=max(lineAA(deep.y,.04,aa),lineAA(abs(deep.x)-halfW.x*.333,.037,aa));
   else if(s==6.)bar=lineAA(deep.x-halfW.x*.37,.026,aa);
   else if(s==3.||s==7.)bar=lineAA(deep.x,.03,aa);
   else if(s==16.)bar=lineAA(deep.x-.57*halfW.x,.036,aa)*step(.44,turn);
   if(store)bar=max(lineAA(deep.y-.88,.052,aa),lineAA(deep.y+1.83,.061,aa));
   if(s==11.||s==4.||s==8.)win*=1.-.24*step(.73,st.y);
   win=mix(win,frame*.83,bar*detail);
   win*=.848+.152*smoothstep(0.,.17,interior);
   win*=1.-.08*(1.-ao);
   vec3 jamb=illuminate(frame,wp,n,.89,vis);
   wall=mix(wall,jamb,(.83*border+step(.055,edge)*(1.-border))*(.6+.4*detail));
   wall=mix(wall,win,pane);
   float avg=clamp(openSize.x*openSize.y,0.,.95);
   wall=mix(wall,mix(illuminate(col,wp,n,ao,vis),win,avg),smoothstep(.35,1.7,pix));
  }
  if(s==8.||s==13.){
   float groove=min(st.x,1.-st.x);
   wall*=.68+.32*smoothstep(.008,.107+aa,groove);
   wall+=vec3(.21,.136,.061)*lineAA(st.x-.065,.019,aa)*(.48+.52*vis);
  }
  if(baseSlope> -90.&&dist<350.){
    // A stepped stone base covers the low part of basement bays on hills.
    float above=height-baseSlope;
    float plinth=retail>.5?.143:.48+.082*r2;
    plinth=max(plinth,plinth-.13-baseSlope);
    if(above<plinth+.12+aa){
      vec2 stones=vec2(x/1.073,above/.39);
      float mortar=1.-smoothstep(.006,.021+aa,min(fract(stones).x,fract(stones).y));
      vec3 rock=mix(vec3(.347,.319,.285),vec3(.582,.565,.515),r2);
      rock*=.95+.083*hash(floor(stones)+seed)-.165*mortar;
      rock*=.62+.38*smoothstep(.0,.46,above);
      rock+=.124*lineAA(above-plinth+.048,.047,aa);
      rock*=1.-.34*lineAA(above-plinth+.121,.021,aa);
      wall=mix(wall,illuminate(rock,wp,n,.91,vis),(1.-smoothstep(plinth-aa,plinth+.013+aa,above))*(1.-smoothstep(165.,340.,dist)));
    }
  }
  if(kind.z>.5&&height<.35)wall*=.65;
  wall+=vec3(.486,.282,.114)*lamplight(wp+n*1.65,height)*ao;
  gl_FragColor=vec4(finish(wall,wp),1.);
 }
`
