import * as T from 'three'
import {rng} from './model.js'
import {V,group,mesh,mat,flat,box,cyl,oval,torus,stick,batches,pi,pebGeo,textures,brass} from './objects.js'
import {port} from './port.js'
import {tide} from './tide.js'
const sin=Math.sin,cos=Math.cos
import {EDGE} from './coast.js'
export function lights(s,desk=false){
 s.environment=textures.env;s.environmentIntensity=desk?.65:.54
 const h=new T.HemisphereLight(desk?0xffedcf:0xfff6ec,desk?0x927669:0xa2a8ba,desk?1.06:1.34)
 s.add(h)
 const sun=new T.DirectionalLight(desk?0xffe0ad:0xffdda3,desk?2.05:2.09)
 sun.position.set(...(desk?[-3,4,2]:[3,6,-5]));sun.castShadow=true
 let b=desk?2.6:12
 Object.assign(sun.shadow.camera,{left:-b,right:b,bottom:-b,top:b,near:.1,far:42})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=desk?.003:.012;sun.shadow.bias=-.00034;sun.shadow.radius=2
 s.add(sun,sun.target)
 return [sun,h]
}
function house(root,x,y,z,size){
 const g=group(root,x,y,z);g.scale.setScalar(size)
 box(g,0xf6d8ac,0,.85,0,3,1.7,2)
 for(let k of [-1,1])box(g,0xb0422b,k*.8,1.96,0,1.94,.18,2.34).rotation.z=-k*.41
 box(g,0x75463b,.84,2.24,-.32,.31,.93,.35)
 box(g,0x315368,0,.6,1.012,.55,1.2,.055)
 for(let k of [-1,1])box(g,0x5d8286,k,1,1.014,.47,.55,.03)
}
function beacon(root){
 const g=group(root,15,2.44,-24)
 let white=mat(0xffefd3),red=mat(0xd4422b),dk=mat(0x273945)
 const radius=h=>1.15-.065*h
 for(let i=0;i<5;i++)cyl(g,i%2?red:white,0,.685+i*1.37,0,radius((i+1)*1.37),radius(i*1.37),1.376,32)
 for(let i=0;i<3;i++){
  let h=1.03+i*2.39
  box(g,dk,0,h,radius(h),.265,.565,.11)
  box(g,dk,-radius(h),h,0,.12,.55,.25)
 }
 cyl(g,dk,0,6.91,0,1.137,.77,.36)
 cyl(g,red,0,7.15,0,1.185,1.185,.17)
 torus(g,dk,0,7.73,0,1.066,.043).rotation.x=pi/2
 cyl(g,brass(),0,7.91,0,.64,.64,1.39)
 for(let i=0;i<12;i++){
  let t=i*pi/6,x=cos(t),z=sin(t)
  cyl(g,dk,x*1.07,7.43,z*1.07,.032,.032,.68,6)
  if(i%2===0)cyl(g,dk,x*.67,7.89,z*.67,.046,.046,1.33,8)
 }
 cyl(g,dk,0,8.56,0,.96,.96,.137)
 cyl(g,red,0,8.96,0,.105,1.018,.74)
 oval(g,brass(),0,9.46,0,.19)
 stick(g,dk,[0,9.45,0],[0,10,0],.042)
 house(root,18.28,2.27,-23,1.023);house(root,12.6,2.31,-23,.61)
}
function boat(s,x,y,z,scale){
 const g=group(s,x,y,z);g.scale.setScalar(scale)
 const hull=cyl(g,0x394b55,0,.29,0,.98,.75,.6,12);hull.scale.set(2.56,1,1)
 cyl(g,0xb46035,0,.53,0,1.05,1.01,.16,12).scale.set(2.58,1,1)
 stick(g,0x614035,[0,.51,0],[0,6.4,0],.046,.043)
 for(let sign of [-1,1]){
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([.1*sign,1,0,2.32*sign,1.16,.04,.1*sign,sign>0?5.985:5.24,0],3))
  geo.computeVertexNormals();let m=new T.MeshBasicMaterial({color:sign>0?0xfff2d7:0xeaa470,side:T.DoubleSide})
  mesh(g,geo,m)
 }
 return g
}
function cliffs(s,r){
 const bg=group(s)
 for(let j=0;j<3;j++){
  for(let i=0;i<34;i++){
   const x=-111+i*6.7,z=-91+j*19+r()*4
   let h=(.5+r()*.52)*Math.max(0,1.5+9*sin(x*.083+1.7*j)+6*sin(x*.132+j)+6)
   h*=Math.min(Math.pow(Math.abs((x-6)/35),.75),1)
   if(x>-15&&x<25)h*=.38
   let o=mesh(bg,pebGeo(i,1),[0x9aa2ae,0x708594,0x486a73][j],x,-1,z)
   o.rotation.z=(r()-.5)*.48;o.scale.set(9,h,7)
  }
 }
 for(let k=0;k<2;k++){
  const cx=k?-30:16,cz=k?-18:-24,wd=k?15:10
  for(let i=0;i<145;i++){
   const a=r()*pi*2,dist=r(),x=cos(a)*dist*wd,z=sin(a)*dist*6
   let b=mesh(bg,pebGeo(i+1,1),[0x5c6463,0x4f565b,0x6f6763,0x716755][i%4],cx+x,-.28,cz+z)
   let h=(1-dist)*2.9+.45+r()*.83
   b.scale.set(r()*2.1+1.07,h,r()*1.83+.93)
  }
  oval(bg,0x78823f,cx,.58,cz,wd*.77,2.18,4.75,24)
  for(let i=0;i<65;i++){
   let x=(r()-.5)*wd*1.4,z=(r()-.5)*4.5
   let y=2.79-.037*x*x-.12*z*z
   if(!k&&(x<3.6&&x>-4.2))continue
   let h=(.96+r()*2.65)*(k?2.18:1)
   stick(bg,0x473c37,[cx+x,y-.55,cz+z],[cx+x,y+h*.6,cz+z],.13,.058)
   for(let l=0;l<3;l++)cyl(bg,[0x1a4840,0x325641,0x446044][i%3],cx+x,y+h*(.414+l*.219),cz+z,0,h*(.261-.038*l),h*.67,8)
  }
 }
 for(let i=0;i<53;i++){
   const x=(r()-.5)*41,z=-2.28-r()*14
   if(Math.abs(x)<6||r()<.45)continue
   const b=mesh(bg,pebGeo(i,1),0x4c4c50,x,-.12,z),w=r()**2*1.55+.4
   b.scale.set(w,w*(.25+r()*.55),w*.83)
 }
 beacon(bg);batches(bg);bg.children.forEach(o=>{o.castShadow=false;o.receiveShadow=false})
}
function shingle(s){
 const d=EDGE+9
 const floorGeo=new T.PlaneGeometry(102,d*Math.hypot(1,.095))
 const albedo=textures.shore,norm=textures.normal
 // Fine aggregate below the loose stones, not a second painted pebble layer.
 albedo.repeat.set(220,37);norm.repeat.copy(albedo.repeat)
 const m=new T.MeshStandardMaterial({map:albedo,normalMap:norm,normalScale:new T.Vector2(.36,.36),color:0x837269,roughness:.88,envMapIntensity:.18})
 const z=EDGE-d/2
 const floor=mesh(s,floorGeo,m,0,z*.095-.004,z);floor.rotation.x=-pi/2-Math.atan(.095);floor.castShadow=false
}
export function beachScene(){
 const s=new T.Scene(),r=rng(48932),time=tide(s),[sun,hemi]=lights(s)
 s.fog=new T.FogExp2(0xffe3c9,.0124)
 shingle(s);cliffs(s,r);const town=port(s,r)
 // A stabilized sun projection avoids redrawing a large static shadow map
 // for every head movement. The hand and the workbench have separate lights.
 let prevX=1e3,prevZ=1e3
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
 const ship=boat(s,-11.2,.08,-25,.49),far=boat(s,-4,.02,-39,.30)
 const gulls=[]
 for(let i=0;i<9;i++){
  let g=group(s,-9+r()*19,3+r()*3,-17-r()*16),w=.17+r()*.29
  for(let k of [-1,1]){
   let wing=group(g)
   stick(wing,flat(0x3b424b),[0,0,0],[w*.5*k,.115,0],.034,.022,5)
   stick(wing,flat(0x3b424b),[w*.5*k,.115,0],[w*k,.064,0],.022,.002,5)
  }
  gulls.push(g)
 }
 const beacon=group(s,15,10.35,-24)
 let lamp=oval(beacon,flat(0xfff0af),0,0,0,.72,.57,.72)
 let beam=mesh(beacon,new T.CylinderGeometry(.25,2.9,28,30,1,true),new T.MeshBasicMaterial({color:0xffe392,transparent:true,opacity:.135,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}),0,0,14);beam.rotation.x=-pi/2
 function frame(t,x,evening,lit,z){
  town(t)
  if(Math.abs(prevX-x)>2.25||Math.abs(prevZ-z)>2.25){
   prevX=x;prevZ=z
   sun.position.set(x+5,11,z-8);sun.target.position.set(x,0,z)
   sun.shadow.needsUpdate=true
  }
  time.tm.value=t;time.dusk.value=evening
  beacon.visible=lit;beacon.rotation.y=-.6+sin(t*.66)*1.134;lamp.scale.y=.65+.074*sin(t*4)
  
  sun.intensity=2.09*(1-.94*evening);hemi.intensity=1.34*(1-.7*evening);s.environmentIntensity=.54*(1-.82*evening)
  s.fog.color.set(0xffe3c9).lerp(new T.Color(0x355273),evening)
  ship.rotation.set(sin(t*.91)*.055,-.31,sin(t*1.26)*.046);ship.position.y=.075+.097*sin(t*.94)
  far.rotation.z=.031*cos(t)
  for(let i=0;i<gulls.length;i++){
   const g=gulls[i];g.position.x=sin(t*.053+6.2*(i+1)*1.48)*18
   g.rotation.z=.137*sin(t+i);g.children[0].rotation.z=.29*sin(t*3.7+i);g.children[1].rotation.z=-g.children[0].rotation.z
  }
 }
 return {s,frame,refreshShadow:()=>{sun.shadow.needsUpdate=true}}
}
