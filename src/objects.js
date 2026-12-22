import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import bolt from '../assets/bolt.glb'
import shore from '../assets/shore.jpg'
import normal from '../assets/normal.jpg'
import wood from '../assets/table.jpg'
import {rng,shape} from './model.js'
export const V=(...v)=>new T.Vector3(...v), pi=Math.PI
export const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();p?.add(g);g.position.set(x,y,z);return g}
const cache=new Map()
function cached(k,f){if(!cache.has(k))cache.set(k,f());return cache.get(k)}
export const mat=(c,r=.68,m=0)=> c?.isMaterial?c:cached('m'+c+','+r+','+m,()=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}))
export const flat=c=>cached('f'+c,()=>new T.MeshBasicMaterial({color:c}))
export function mesh(p,g,c,x=0,y=0,z=0){
 const a=new T.Mesh(g,mat(c));a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p?.add(a);return a
}
export function box(p,c,x,y,z,a,b,d,rad=0){
 const geo=cached('b'+[a,b,d,rad],()=>rad?new RoundedBoxGeometry(a,b,d,2,rad):new T.BoxGeometry(a,b,d))
 return mesh(p,geo,c,x,y,z)
}
export function oval(p,c,x,y,z,a,b=a,d=a,n=18){
 const o=mesh(p,cached('o'+n,()=>new T.SphereGeometry(1,n,Math.round(n*.72))),c,x,y,z);o.scale.set(a,b,d);return o
}
export function cyl(p,c,x,y,z,a,b,h,n=28){
 const geo=cached('y'+[a,b,h,n],()=>new T.CylinderGeometry(a,b,h,n))
 return mesh(p,geo,c,x,y,z)
}
export function torus(p,c,x,y,z,a,b,n=40){
 return mesh(p,cached('t'+[a,b,n],()=>new T.TorusGeometry(a,b,9,n)),c,x,y,z)
}
export function stick(p,c,a,b,r,h=r,n=9){
 const v=V(...a),u=V(...b),m=v.clone().lerp(u,.5)
 const ob=cyl(p,c,m.x,m.y,m.z,h,r,v.distanceTo(u),n)
 ob.quaternion.setFromUnitVectors(V(0,1,0),u.sub(v).normalize());return ob
}
export function batches(root){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(),set=new Map()
 root.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(!set.has(m))set.set(m,[])
  let geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  set.get(m).push(geom)
 })
 root.clear()
 for(const [m,gs] of set){mesh(root,mergeGeometries(gs),m);for(const g of gs)g.dispose()}
}
export function drawn(w,h,paint){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 paint(cv.getContext('2d'),w,h)
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export const textures={}
let screw
export async function loadMaps(renderer){
 const loader=new T.TextureLoader()
 await Promise.all(Object.entries({shore,normal,wood}).map(async ([k,u])=>{
  let t=await loader.loadAsync(u);t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=8;if(k!=='normal')t.colorSpace=T.SRGBColorSpace
  textures[k]=t
 }))
 const env=drawn(512,256,(g,w,h)=>{
  let l=g.createLinearGradient(0,0,0,h)
  ;['#80b7dc','#c9e6f2','#ffedd2','#8c6648','#272c36','#928372'].forEach((v,i)=>l.addColorStop([0,.39,.48,.515,.71,1][i],v))
  g.fillStyle=l;g.fillRect(0,0,w,h)
  for(let i=0;i<4;i++){g.fillStyle=i%2?'#133047':'#fff8db';g.fillRect(135*i,28,35,112)}
 })
 env.mapping=T.EquirectangularReflectionMapping
 const gen=new T.PMREMGenerator(renderer)
 textures.env=gen.fromEquirectangular(env).texture;gen.dispose();env.dispose()
 const bytes=Uint8Array.from(atob(bolt.split(',')[1]),c=>c.charCodeAt(0)).buffer
 const v=new DataView(bytes),l=v.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,l)))
 function attr(i){
  const a=j.accessors[i],view=j.bufferViews[a.bufferView],type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType],n=a.type==='VEC3'?3:1
  return new T.BufferAttribute(new type(bytes,28+l+(a.byteOffset||0)+(view.byteOffset||0),a.count*n),n)
 }
 screw=mergeGeometries(j.meshes.map(({primitives:[p]})=>new T.BufferGeometry().setAttribute('position',attr(p.attributes.POSITION)).setAttribute('normal',attr(p.attributes.NORMAL)).setIndex(attr(p.indices))))
 textures.shade=drawn(64,64,g=>{
  const l=g.createRadialGradient(32,32,0,32,32,32)
  l.addColorStop(0,'#161119e8');l.addColorStop(.55,'#16111988');l.addColorStop(1,'#16111900');g.fillStyle=l;g.fillRect(0,0,64,64)
 })
}
export function shade(p,x,y,z,r,rz=r,land=false){
 const m=cached('shadow',()=>new T.MeshBasicMaterial({map:textures.shade,transparent:true,depthWrite:false,opacity:.78}))
 let o=mesh(p,cached('sq',()=>new T.PlaneGeometry(2,2)),m,x,y,z)
 o.castShadow=o.receiveShadow=false;o.scale.set(r,rz,1);o.rotation.x=-pi/2-(land?.095:0)
 return o
}
// Smooth asymmetrical shapes. Mineral bands are drawn in object space.
export function pebGeo(seed,detail=2){
 return cached('p'+[seed%23,detail],()=>{
 const r=rng((seed%23+1)*4531),g=new T.IcosahedronGeometry(1,detail),a=g.attributes.position
 const fx=r()*1.5+1.5,fy=r()*2+2,fz=3+r()*2
 for(let i=0;i<a.count;i++){
  let x=a.getX(i),y=a.getY(i),z=a.getZ(i)
  const t=1+.084*Math.cos(x*fx+z*1.6)*Math.sin(y*fy+.6)+.055*Math.sin(z*fz+x*2)
  a.setXYZ(i,x*t+.11*z*y,y*t+.06*x,z*t+.1*x*y)
 }
 g.setAttribute('normal',a.clone())
 return g
 })
}
// Weathered colours vary within each family. The same colour travels from
// ground to palm to bench. There is no link between pigment and charge.
const palette=[
 [0x748d83,0x596964,0x84978d,0x677776,0x547a7b,0x3b8580],
 [0xa56c50,0x945e48,0xb6937c,0xab8e7e,0x736059,0xba7454],
 [0x8498ab,0x595c6b,0x79808c,0x5c7284,0x818794,0x9cabb0],
 [0x36393e,0x55565c,0x333336,0x424242,0x43454f,0x555952],
 [0xb59b81,0x978365,0xcab49b,0xd3c1ab,0xb09d7b,0xe3dace],
 [0x82686c,0x6c6269,0x957b78,0x837a77,0x675c5d,0x756873]
]
export function pebColor(hue,seed){
 return new T.Color(palette[hue][Math.floor(seed/53)%6]).multiplyScalar(.76+(seed%37)*.012)
}
// Keep a fixed silhouette for each model, including its distant image.
// Ground minerals are shaded in object space and need no UV seam vertices.
export function groundGeometry(index){
 const g=pebGeo((index%4)*6,index<4?1:2).clone()
 g.deleteAttribute('uv')
 return mergeVertices(g)
}
export const stoneRange={value:5.88}
export function mineral(hue,seed,shine=false,beach=false){
 const c=beach?new T.Color(1,1,1):pebColor(hue,seed)
 return cached('stone'+[c.getHex(),shine,beach,seed%5],()=>{
 const m=new T.MeshStandardMaterial({color:c,roughness:shine?.2:.57,metalness:.035,envMapIntensity:.43})
 m.onBeforeCompile=s=>{
  s.uniforms.endRange=stoneRange
  s.uniforms.angle={value:(seed%5+1)*.71}
  s.vertexShader='attribute float switchRatio; varying vec3 localP; varying float seam; varying float wet; uniform float angle; uniform float endRange;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   localP=position;seam=angle;wet=0.;
   #ifdef USE_INSTANCING_COLOR
   seam=(mod(floor(instanceColor.b*4096.+.5),5.)+1.)*.71;
   wet=1.-smoothstep(.66,3.33,instanceMatrix[3].z);
   #ifndef PEBBLE_CARD
    if(distance(instanceMatrix[3].xz,cameraPosition.xz)>=switchRatio*endRange){
     gl_Position=vec4(2.,2.,2.,1.);return;
    }
   #endif
   #endif`)
  s.fragmentShader='varying vec3 localP;varying float seam; varying float wet;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 p=localP;
  float layer=dot(p,vec3(.26*sin(seam*3.),.77,.31))+.035*sin(p.x*5.+p.z*4.)+.012*sin(p.z*13.+p.x*10.)+.004*sin(p.x*26.+p.y*7.)+.65*seam;
  float grain=fract(sin(dot(floor(p*126.),vec3(32.17,75.35,411.4)))*4374.5);
  // Average sub-pixel grain and hairlines as their footprint shrinks.
  // Otherwise they sparkle on both meshes and images during movement.
  float footprint=length(fwidth(p));
  #ifdef USE_INSTANCING_COLOR
   grain=mix(grain,.5,smoothstep(.007,.024,footprint));
  #endif
  float line=1.-smoothstep(.009,.026,abs(fract(layer*1.03)-.54));
  line+=.62*(1.-smoothstep(.002,.01,abs(fract(layer*1.03)-.60)));
  line+=.28*(1.-smoothstep(.03,.13,abs(fract(layer*1.03)-.35)));
  float fine=1.,band=1.;
  #ifdef USE_INSTANCING_COLOR
   fine=1.-smoothstep(.018,.073,footprint);
   band=1.-smoothstep(.085,.26,footprint);
   line=mix(.09,line,fine);
  #endif
  diffuseColor.rgb*=.86+.085*band*sin(layer*22.)+.043*fine*cos(layer*131.)+.25*grain;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.81,.65),line*(.028+.03*grain+.25*step(2.79,seam)));
  diffuseColor.rgb+=vec3(.032)*smoothstep(.981,.997,grain);
  #ifdef USE_INSTANCING_COLOR
   diffuseColor.rgb*=(.44+.56*smoothstep(-.18,.58,p.y))*(1.-.27*wet);
  #endif`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor-=wet*.21;')
 }
 return m
 })
}
function packet(g,bag){
 const print=cached('print'+bag,()=>new T.MeshStandardMaterial({map:drawn(512,512,(ctx,w,h)=>{
  ctx.fillStyle=bag?'#cddee7':'#bd4624';ctx.fillRect(0,0,w,h)
  ctx.fillStyle=bag?'#318e95':'#ffc258';ctx.beginPath();ctx.ellipse(256,245,191,128,-.31,0,2*pi);ctx.fill()
  ctx.lineWidth=8;ctx.strokeStyle='#fff0c1';ctx.stroke()
  ctx.fillStyle=bag?'#fffbde':'#693221';ctx.textAlign='center'
  ctx.save();ctx.translate(260,250);ctx.rotate(-.27);ctx.font='italic 900 87px Georgia';ctx.fillText(bag?'THANK':'CRISP',0,15)
  ctx.font='bold 33px Georgia';ctx.fillText(bag?'YOU':'SEA SALT',0,65);ctx.restore()
  ctx.fillStyle=bag?'#419ca9':'#f5c066'
  for(let y of [0,472])for(let i=0;i<64;i++)ctx.fillRect(i*8,y,4,39)
 }),roughness:.32,metalness:bag?.08:.42,side:T.DoubleSide}))
 const crinkle=cached('wrap'+bag,()=>{
  const a=new T.PlaneGeometry(1.29,1.62,23,23);a.rotateX(-pi/2)
  const v=a.attributes.position,r=rng(522)
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),z=v.getZ(i),f=(1-1.7*x*x)*(1-1.51*z*z)
   v.setXYZ(i,x+.07*Math.sin(9*z)+.04*Math.sin(5*x+z),f*(bag?.05:.226)+.08*r()+.063*Math.sin(x*11+z*7),z+.071*Math.cos(x*5+z*4))
  }
  a.computeVertexNormals();return a
 })
 mesh(g,crinkle,print)
 if(bag)for(let k of [-1,1]){
  const loop=torus(g,0xe6edef,k*.463,.052,-.91,.224,.071,14);loop.rotation.x=1.48;loop.scale.y=1.39
 }
}
export const brass=()=>mat(0xc78942,.29,.68),gold=()=>mat(0xffbb21,.19,.78)
// The cabochon retains its original mineral and inclusions after setting.
function jewel(p,o,x,y,z,w,h,d){
 const a=oval(p,mineral(o.hue,o.seed,true),x,y,z,w,h,d,36)
 if(!o.mark)return a
 const pale=mat(0xffedb8,.18,.46),azure=mat(0x7adace,.16,.26)
 const pos=(x,z)=>[x,Math.sqrt(Math.max(0,1-x*x-z*z))+.015,z]
 const veins=group(p,x,y,z);veins.scale.set(w,h,d)
 if(o.mark==='eye'){
  for(let i=0;i<4;i++){
   const r=.13+i*.145
   torus(veins,i%2?azure:pale,0,Math.sqrt(1-r*r)+.01,0,r,.026).rotation.x=pi/2
  }
  oval(veins,mat(0x092630,.12,.3),0,1.01,0,.11,.035,.11)
 }else if(o.mark==='star'){
  for(let i=0;i<6;i++){
   const ang=i*pi/3+.3
   for(let j=0;j<6;j++){
    const point=n=>pos(n*.134*Math.cos(ang),n*.134*Math.sin(ang))
    stick(veins,pale,point(j),point(j+1),.038-.005*j,.033-.005*j)
   }
  }
  oval(veins,pale,0,1.02,0,.12,.04,.12)
 }else{
  for(let k=0;k<2;k++)for(let n=-10;n<10;n++){
   const point=i=>pos(i*.08,.18*Math.sin(i*.35)+.23*k-.13)
   stick(veins,k?azure:pale,point(n),point(n+1),k?.025:.052)
  }
 }
 return a
}
function setting(g,o){
 const silver=mat(0xcddedb,.21,.72),navy=mat(0x123346,.34,.44),amber=gold()
 if(o.style==='drop'){
  for(const dir of [-1,1]){
   const e=group(g,dir*.428,0,0)
   e.rotation.y=dir*-.16
   torus(e,silver,0,.04,-.49,.246,.042).rotation.x=pi/2
   for(const t of [-.24,-.067,.102])torus(e,amber,0,.062,t,.106,.028).rotation.x=t<-.1||t>0?pi/2:0
   const halo=torus(e,amber,0,.1,.417,.31,.044)
   halo.rotation.x=pi/2;halo.scale.y=1.21
   jewel(e,o,0,.096,.417,.291,.18,.35)
   oval(e,silver,0,.12,.842,.067)
  }
  return
 }
 if(o.style==='compass'||o.style==='watch'){
  const clock=o.style==='watch'
  cyl(g,brass(),0,-.07,0,.764,.7,.2,64)
  cyl(g,clock?mat(0xffedbc,.53):navy,0,.033,0,.71,.71,.036,56)
  for(const r of [.53,.725])torus(g,amber,0,.066,0,r,r>.7?.048:.014).rotation.x=pi/2
  torus(g,amber,0,0,-.894,.146,.039).rotation.x=pi/2
  box(g,brass(),0,0,-.761,.138,.144,.17,.021)
  for(let i=0;i<48;i++){
   const t=i*pi/24,l=!(i%(clock?4:6))
   box(g,clock?navy:amber,.626*Math.sin(t),.064,.626*Math.cos(t),l?.043:.015,.021,l?.145:.054).rotation.y=t
  }
  if(clock){
   for(const side of [-1,1]){
    const wheel=group(g,side*.286,.072,.134)
    cyl(wheel,navy,0,0,0,.212,.212,.029)
    torus(wheel,brass(),0,.028,0,.146,.034).rotation.x=pi/2
    for(let i=0;i<12;i++){
     const a=i*pi/6
     box(wheel,brass(),.177*Math.cos(a),.021,.177*Math.sin(a),.062,.04,.053).rotation.y=-a
    }
    oval(wheel,amber,0,.05,0,.049)
   }
   jewel(g,o,0,.117,-.287,.17,.114,.17)
   for(let a of [-1.18,.655]){
    stick(g,navy,[0,.161,0],[.513*Math.sin(a),.16,-.513*Math.cos(a)],.052,.006)
   }
   oval(g,amber,0,.171,0,.079)
  }else{
   for(let i=0;i<8;i++){
    const t=i*pi/4,d=i%2?.415:.59
    stick(g,i%2?silver:i===4?mat(0xd45438,.24,.34):amber,[0,.131,0],[d*Math.sin(t),.13,d*Math.cos(t)],.122,.007,4)
   }
   torus(g,brass(),0,.176,0,.222,.031).rotation.x=pi/2
   jewel(g,o,0,.187,0,.205,.139,.205)
  }
  return
 }
 if(o.style==='sun'){
  const base=group(g,0,-.06,0);base.rotation.x=.65
  for(const x of [-.056,.056])torus(base,amber,0,0,x,.57,.062,56)
  for(const side of [-1,1])stick(base,brass(),[side*.49,.29,0],[side*.253,.585,0],.088,.061)
  cyl(base,brass(),0,.565,0,.424,.31,.126,38)
  torus(base,amber,0,.641,0,.36,.044).rotation.x=pi/2
  for(let i=0;i<12;i++){
   const t=i*pi/6
   oval(base,amber,.392*Math.cos(t),.67,.392*Math.sin(t),.096,.051,.046).rotation.y=-t
  }
  jewel(base,o,0,.65,0,.319,.222,.319)
  return
 }
 if(o.style==='moon'){
  cyl(g,navy,0,-.05,0,.821,.76,.128,64)
  torus(g,silver,0,.025,0,.804,.04,64).rotation.x=pi/2
  const crescent=cached('lunar-arc',()=>{
   const sh=new T.Shape()
   sh.moveTo(.17,.685);sh.bezierCurveTo(-.92,.88,-.98,-.745,.14,-.711)
   sh.bezierCurveTo(-.46,-.36,-.52,.344,.17,.685)
   const geo=new T.ExtrudeGeometry(sh,{depth:.042,bevelSize:.024,bevelThickness:.022,bevelSegments:3,curveSegments:40})
   return geo.rotateX(-pi/2)
  })
  mesh(g,crescent,silver,0,.056,0)
  for(let i=0;i<5;i++){
   const t=i*.49-.98,x=.625*Math.cos(t),z=.625*Math.sin(t)
   oval(g,amber,x,.088,z,.025,.024,.093,8)
   oval(g,amber,x,.088,z,.077,.024,.024,8)
  }
  torus(g,amber,.071,.116,0,.353,.026).rotation.x=pi/2
  jewel(g,o,.071,.113,0,.332,.219,.332)
  return
 }
 jewel(g,o,0,0,0,.54,.275,.54)
}
export function specimen(o){
 let g=group(null),k=o.kind,c=o.gold?gold():mat(0x9c9290,.44,.55),rim=o.gold?mat(0xffdb57,.19,.7):mat(0x664536,.6,.18)
 if(k==='stone'){
  let p=mesh(g,pebGeo(shape(o.seed),9),mineral(o.hue,o.seed))
  let r=rng(o.seed+766)
  p.scale.set(1,.52+r()*.28,.74+r()*.23)
 }else if(k==='screw'){
  mesh(g,screw,c).rotation.z=1.476
  g.scale.setScalar(1.28)
 }else if(k==='pet'){
  const pt=[[.02,-.90],[.25,-.94],[.31,-.87],[.29,-.77],[.26,-.73],[.31,-.69],[.31,-.28],[.29,-.19],[.29,.3],[.32,.41],[.31,.52],[.155,.74],[.155,.82],[0,.82]]
  const plastic=mat(0xaadddf,.21,.22)
  mesh(g,cached('bottle',()=>new T.LatheGeometry(pt.map(v=>new T.Vector2(...v)),18)),plastic)
  cyl(g,0x12768d,0,.052,0,.303,.303,.46)
  for(let y of [-.72,-.575,-.44,-.29,.357,.49])torus(g,plastic,0,y,0,.295,.025,20).rotation.x=pi/2
  for(let y of [-.17,.255])cyl(g,0xfdf2d8,0,y,0,.306,.306,.04)
  cyl(g,0xd35630,0,.89,0,.177,.177,.19)
  cyl(g,0x175171,0,.79,0,.167,.167,.036)
  g.rotation.z=1.44
 }else if(k==='film'||k==='wrapper'){
  packet(g,k==='film')
 }else if(k==='wood'){
  const pale=mat(0xbc9061,.83)
  stick(g,pale,[-.98,0,.23],[.94,.02,-.13],.174,.118,9)
  stick(g,pale,[.21,0,0],[.58,.093,.379],.10,.042)
  for(let i=0;i<9;i++){
   let a=i*pi*2/9
   stick(g,i%3?0x80583d:0xdcbd8e,[-.96,.163*Math.cos(a),.224+.167*Math.sin(a)],[.91,.02+.109*Math.cos(a),-.124+.113*Math.sin(a)],.015,.011,4)
  }
 }else if(k==='rope'){
  const g1=cached('winding',()=>{
   const pts=[]
   for(let i=0;i<=144;i++){
    const t=i/144,a=t*6.41*pi,l=.26+.42*t
    pts.push(V(l*Math.sin(a)+Math.max(t-.907,0)*5,.04*Math.sin(a*3),l*Math.cos(a)*.89))
   }
   return new T.TubeGeometry(new T.CatmullRomCurve3(pts),161,.079,7,false)
  })
  const rope=cached('twine',()=>{
   const t=drawn(256,128,c=>{
    c.fillStyle='#38797a';c.fillRect(0,0,256,128)
    for(let j=0;j<=20;j++){
     c.beginPath();c.moveTo(j*16,-1);c.lineTo(j*16-64,129);c.lineWidth=6;c.strokeStyle='#d5bb88';c.stroke()
    }
   });t.wrapS=T.RepeatWrapping;t.repeat.x=7;return new T.MeshStandardMaterial({map:t})
  })
  mesh(g,g1,rope)
 }else if(k==='ring'||k==='gear'){
  torus(g,c,0,0,0,k==='gear'?.565:.68,k==='gear'?.249:.19).rotation.x=pi/2
  if(k==='gear'){
   for(let i=0;i<12;i++){let a=i*pi/6;box(g,c,.79*Math.sin(a),0,.79*Math.cos(a),.237,.26,.32,.028).rotation.y=a}
   torus(g,rim,0,.18,0,.5,.078).rotation.x=pi/2
  }
 }else if(k==='plate'){
  box(g,c,0,0,0,1.84,.14,1.22,.052)
  for(let x of [-.78,.78])for(let z of [-.46,.46])cyl(g,rim,x,.075,z,.052,.052,.024,12)
  for(let z of [-.26,0,.26])box(g,c,0,.072,z,1.32,.024,.077,.012)
 }else if(k==='gem'){
  const stone=mat(o.mark?0x3933bb:0x1777ef,.12,.46)
  if(o.mark)for(let n=0;n<3;n++)box(g,mat(0xabfaff,.08,.25),0,.465,0,.91,.017,.039,.007).rotation.y=n*pi/3
  cyl(g,stone,0,.22,0,.54,.9,.48,8);cyl(g,mat(0x185cc5,.19,.4),0,-.21,0,.89,.18,.39,8)
 }else if(k==='fossil'){
  let a=mesh(g,pebGeo(4,3),mat(0x80674c));a.scale.set(1,.35,.9)
  for(let i=0;i<42;i++){let b=i*.309,r=.085+i*.0146
   const q=oval(g,o.mark?(i%3===0?gold():brass()):0xf4cf8e,r*Math.cos(b),.35,r*Math.sin(b),r*.345,.06+r*.16,r*.21,10)
   q.rotation.y=-b
  }
 }else if(k==='cab'||k==='pendant'){
  if(k==='cab')jewel(g,o,0,0,0,.77,.39,.77)
  else setting(g,o)
  if(k==='pendant'&&(!o.style||o.style==='clock')){
   const bronze=mat(0x9a5326,.36,.62)
   cyl(g,bronze,0,-.054,0,.775,.74,.156,54)
   for(let r of [.54,.594,.748])torus(g,r===.594?bronze:gold(),0,.037,0,r,.033).rotation.x=pi/2
   for(let i=0;i<24;i++){
    const t=i*pi/12
    box(g,brass(),.788*Math.sin(t),-.045,.788*Math.cos(t),.089,.106,.137,.013).rotation.y=t
    if(!(i%3))oval(g,gold(),.668*Math.sin(t),.06,.668*Math.cos(t),.047,.035,.047,10)
   }
   for(let i=0;i<3;i++){
    const loop=torus(g,brass(),.022*Math.sin(i),0,-.898-.149*i,.121,.03)
    loop.rotation.x=i===1?.27:pi/2
   }
   for(let i=0;i<3;i++)torus(g,gold(),0,.246,0,.175+i*.015,.019).rotation.set(pi/2,0,i*.47)
   stick(g,gold(),[0,.285,0],[.38,.24,-.18],.026,.001)
   oval(g,gold(),0,.27,0,.045)
  }
 }else if(k==='copper'){
  let a=mesh(g,pebGeo(20,0),mat(0xd97942,.3,.68));a.scale.set(.8,.55,.8)
 }else if(k==='wire'){
  cyl(g,mat(0x593827),0,0,0,.376,.376,.94)
  for(const y of [-.457,.457]){
   cyl(g,brass(),0,y,0,.612,.612,.087)
   torus(g,gold(),0,y*1.1,0,.459,.023).rotation.x=pi/2
   cyl(g,0x372d29,0,y*1.1,0,.152,.152,.012)
  }
  for(let i=-6;i<=6;i++)torus(g,gold(),0,i*.061,0,.493,.041,36).rotation.x=pi/2+.042*Math.sin(i)
  stick(g,gold(),[.381,0,.312],[.81,-.386,.621],.026)
 }else if(k==='resin'){
  for(let i=0;i<3;i++)box(g,mat(i===1?0x157787:0x4dbfab,.27,.2),0,.176*(i-1),0,1.38,.195,.97,.052).rotation.y=i*.23
 }
 if(o.fine){
  const steps=o.engraved?2:1
  for(let i=-steps;i<=steps;i++)torus(g,mat(0xffef8d,.05,.9),i*.22,.17,0,.14,.026).rotation.x=pi/2
 }
 const outer=group(null);outer.add(g);return outer
}
