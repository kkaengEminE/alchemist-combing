import * as T from 'three'
import {mesh,pi} from './objects.js'
const noise=`
float hash(vec2 p) {
 vec3 p3=fract(p.xyx*vec3(.1031,.1231,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float fb(vec2 p){return .5*n(p)+.27*n(p*2.2)+.15*n(p*4.4)+.08*n(p*9.1);}
`
const sky=`
varying vec3 w;
uniform float tm;
uniform float dusk;
`+noise+`
void main(){
 vec3 dir=normalize(w-cameraPosition);
 vec3 sun=normalize(vec3(.112,.127,-1.));
 float dist=distance(dir,sun);
 float y=max(0.,dir.y);
 vec3 col=mix(vec3(1.,.79,.60),vec3(.28,.66,.79),smoothstep(-.018,.4,y));
 col=mix(col,vec3(.075,.29,.49),smoothstep(.33,1.,y));
 vec2 xy=dir.xz/(y+.075);
 float cloud=fb(xy*1.35+tm*.003);
 col=mix(col,vec3(1.,.89,.78),smoothstep(.525,.76,cloud)*smoothstep(.005,.145,y)*.86);
 col+=vec3(.28,.17,.075)*exp(-4.5*dist);
 col=mix(col,vec3(.98,.8,.61),.35*exp(-48.*y));
 col=mix(col,vec3(.075,.15,.27)+vec3(.34,.18,.12)*exp(-9.*y),dusk*.95);
 col+=vec3(1.,.82,.56)*((1.-smoothstep(.037,.039,dist))+.24*exp(-16.*dist))*(1.-dusk);
 col=mix(col,vec3(.97,.99,1.),step(.998,hash(floor(xy*122.)))*dusk);
 gl_FragColor=vec4(col,1.);
}`
const swell=`
float height(vec2 p){
 float slow=tm*1.08;
 float wave=sin(p.y*2.05-slow*1.6+.45*sin(p.x*1.48+.36*tm));
 return .018+.056*sin(slow+p.x*.41)+.027*wave+.012*sin(p.x*4.+p.y*6.-tm*2.)+.045*sin(p.y*1.57-slow*1.8+p.x*.62)*smoothstep(0.,5.,-p.y);
}`
const water=`
varying vec3 w;
uniform float tm;
uniform float dusk;
`+noise+swell+`
void main(){
 vec2 p=w.xz;
 vec3 view=normalize(cameraPosition-w);
 vec2 ripple=p*vec2(1.25,5.);
 float drift=tm*.61;
 float sm=n(ripple+drift*.65)+.65*n(ripple*2.9-drift*1.7)+.22*n(ripple*6.+drift*2.);
 float near=smoothstep(-7.,1.,p.y);
 float dep=height(p)-p.y*.095;
 float ref=pow(1.-max(view.y,0.),3.);
 vec3 deep=vec3(.083,.327,.441);
 vec3 col=mix(deep,vec3(.107,.588,.614),smoothstep(-15.,0.,p.y));
 col=mix(col,vec3(.4,.767,.713),.53*near+.28*(fb(p*.72+drift*.052)-.55));
 float chop=sm-.88;
 float front=cos(p.y*2.05-tm*1.728+.45*sin(p.x*1.48+.36*tm));
 float slope=chop*.85+.19*front+.07*cos(p.x*4.+p.y*6.-tm*2.);
 float shine=smoothstep(.03,.47,slope);
 col+=.6*vec3(.44,.39,.32)*shine;
 col+=vec3(.16,.137,.101)*chop;
 col=mix(col,vec3(.86,.79,.72),ref*.46);
 col+=.19*vec3(.88,.93,1.)*smoothstep(.225,.68,slope);
 float sp=abs(view.x+.112+chop*.138);
 float flare=exp(-sp*9.)*.312;
 float glint=smoothstep(.24,.29,slope-.1*view.y)*exp(-sp*(15.-view.y*8.));
 col+=vec3(1.,.79,.52)*(flare+glint*1.49);
 float fog=smoothstep(15.,112.,-p.y);
 col=mix(col,vec3(.62,.71,.77),fog*.72);
 float waveNoise=fb(p*vec2(2.,3.)+vec2(.19*tm,-.45*tm));
 float surf=smoothstep(.525,.72,waveNoise+.093*front)*smoothstep(-3.,0.,p.y);
 float line=1.-smoothstep(.011,.041,abs(dep-.036+(waveNoise-.5)*.064));
 float lace=smoothstep(.51,.78,fb(p*vec2(8.,11.)+waveNoise*3.-tm*.29));
 float breaker=1.-smoothstep(.025,.21,abs(sin(1.27*p.y-tm*.77+waveNoise*.54)));
 float foam=clamp(line*(.4+1.25*lace)+surf*.84+lace*breaker*near+.44*lace*near+.09*near,0.,1.);
 col=mix(col,vec3(.963,.968,.923),foam);
 col=mix(col,col*vec3(.235,.36,.55)+vec3(.015,.035,.064),dusk);
 gl_FragColor=vec4(col,mix(.36,.986,smoothstep(0.,.195,dep))+foam*.46);
}`
export function tide(scene){
 const uniforms={tm:{value:0},dusk:{value:0}}
 const skyM=new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 w;
 void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:sky})
 const skyBox=mesh(scene,new T.SphereGeometry(172,36,18),skyM)
 skyBox.renderOrder=-100;skyBox.castShadow=skyBox.receiveShadow=false
 const seaM=new T.ShaderMaterial({uniforms,transparent:true,vertexShader:`
 varying vec3 w; uniform float tm;
 `+swell+`
 void main(){w=(modelMatrix*vec4(position,1.)).xyz;w.y=height(w.xz);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:water})
 const plane=new T.PlaneGeometry(250,140,330,148),pos=plane.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)/125,z=(pos.getY(i)+70)/140
  pos.setX(i,22*x+103*Math.pow(x,9))
  pos.setY(i,14*z+126*z*z*z-70)
 }
 const surface=mesh(scene,plane,seaM,0,0,-67)
 surface.rotation.x=-pi/2;surface.castShadow=false;surface.receiveShadow=false
 return uniforms
}
