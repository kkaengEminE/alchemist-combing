import {armMotion,loosen} from './cast.js'
import {smoothHand,fitGrip} from './grip.js'
import {rng,shape} from './model.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import rigFile from '../assets/hand_r.gltf'
import skinFile from '../assets/caucasian_realistic_baseColor.png'
import reliefFile from '../assets/hands_normal.png'
import ormFile from '../assets/hands_occlusionRoughnessMetallic.png'
import {V,group,mesh,mat,torus,pi,textures,specimen,drawn} from './objects.js'

const clamp=n=>Math.max(0,Math.min(1,n))
const ease=n=>{n=clamp(n);return n*n*(3-2*n)}
const rad=pi/180
const orient=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,0,1),V(-1,0,0),V(0,-1,0)))

// Each pair is flexion and lateral spread in the proximal joint's local frame.
// The other two flexion values roll the pad over the pebble.
const curl={
 Thumb:[18,-9,11,15],
 Index:[6,6,20,30],
 Middle:[6,0,28,28],
 Ring:[20,3,35,27],
 Little:[37,8,41,31]
}
function handPose(rig){
 const fingers={}
 for(let name in curl){
  let names=name==='Thumb'?['Metacarpal','Proximal','Distal']:['Proximal','Intermediate','Distal']
  fingers[name]=names.map(n=>{
   let bone=rig.getObjectByName(name+'_'+n+'_R')
   return {bone,rest:bone.quaternion.clone()}
  })
 }
 return (amount,pose=curl)=>{
  for(const [finger,joints] of Object.entries(fingers)){
   let [knuckle,spread,mid,end]=pose[finger]
   joints.forEach(({bone,rest},j)=>{
    bone.quaternion.copy(rest)
    if(j===0)bone.rotateX(spread*rad*amount)
    bone.rotateZ([knuckle,mid,end][j]*rad*amount)
   })
  }
 }
}
// A gilded horizon and reflected sun. Projection follows bind-pose skin through
// knuckle bends, so the mark stays on the back of the hand rather than the camera.
function sunMark(){
 const t=drawn(768,768,(g,w,h)=>{
  g.fillStyle='#000';g.fillRect(0,0,w,h)
  g.translate(w*.5,h*.5);g.scale(6,6)
  g.strokeStyle=g.fillStyle='#fff';g.lineCap='round';g.lineJoin='round'
  function line(points,width=.88){
   g.lineWidth=width;g.beginPath();for(let [x,y] of points)g.lineTo(x,y);g.stroke()
  }
  function arc(x,y,r,a=0,b=360,width=.85){
   g.beginPath();g.lineWidth=width;g.arc(x,y,r,a*rad,b*rad);g.stroke()
  }
  function glint(x,y,l){
   g.beginPath()
   for(let i=0;i<8;i++){let a=pi*i/4,f=i%2?.255:1;g.lineTo(x+Math.cos(a)*f*l*.69,y+Math.sin(a)*f*l)}
   g.fill()
  }
  arc(0,1,16,188,352,.79)
  arc(0,1,11,187,353,1.14)
  arc(0,1,14.1,213,241,.52);arc(0,1,14.1,299,327,.52)
  line([[-21,1],[-11,1],[-6,-.2],[0,1.3],[6,-.2],[11,1],[21,1]],1.02)
  line([[-12,4.7],[-5.1,3.8],[0,5],[5.1,3.8],[12,4.7]],.78)
  glint(0,-4,4.4);glint(0,-19.6,2.9)
  for(let s of [1,-1]){
   arc(18*s,-3,.45);arc(11*s,-15.7,.48)
   line([[s*17,4],[s*14,8.6],[s*5.2,15.8],[s*2.6,19.3]],.78)
   line([[s*14.8,10],[s*8,17.7]],.57)
   arc(8.4*s,7.4,.42);arc(6*s,9.2,.25)
   line([[s*4.7,21.4],[s*9.7,27.4],[s*11,36],[s*6.6,48]],.74)
   line([[s*14,-6],[s*22,-15],[s*24,-25]],.65)
   glint(s*24,-28,1.8)
  }
  glint(0,11,2.8);glint(0,22.8,4)
  line([[0,29],[0,36],[0,44]],1)
  arc(0,32,3,0,360,.68)
 })
 t.colorSpace=T.NoColorSpace
 return t
}
function decorate(rig){
 const gold=mat(0xeaba64,.258,.76),shadow=mat(0x864721,.34,.58)
 function band(finger,y,rx,rz,ox,oz,width){
  const target=rig.getObjectByName(finger+'_Proximal_R')
  const g=group(target,ox*.001,y*.001,oz*.001)
  g.scale.set(rx*.001,1,rz*.001)
  mesh(g,new T.CylinderGeometry(1,1,width*.001,40),gold)
  const ridge=(offset,r,c)=>{
   let a=torus(g,c,0,offset*.001,0,1,.069,48);a.rotation.x=pi/2
   a.scale.z=.001*r/.069
  }
  ridge(-width*.47,.48,gold);ridge(width*.47,.48,gold)
  if(width>2.5)ridge(0,.37,shadow)
 }
 band('Ring',21,11.1,10.6,-2.76,1.5,4.4)
 band('Middle',26,11.2,10.86,-3.68,1.72,1.7)
}
function seaSkin(map,detail,orm,heat){
 const skin=new T.MeshStandardMaterial({map,normalMap:detail,normalScale:new T.Vector2(.142,.142),aoMap:orm,roughnessMap:orm,roughness:1.59,color:0xe2efeb})
 const mark=sunMark()
 skin.onBeforeCompile=shader=>{
  shader.uniforms.heat=heat
  shader.uniforms.mark={value:mark}
  shader.vertexShader='varying vec3 restPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n restPoint=position*1000.;')
  shader.fragmentShader='varying vec3 restPoint; uniform sampler2D mark; uniform float heat;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.610,.292,.164),.45);
    vec2 m=vec2(-restPoint.y-1.,restPoint.z+48.);
    float ink=texture2D(mark,vec2(.5)+vec2(m.x,-m.y)/128.).r*smoothstep(5.,19.,restPoint.x);
    float knuckle=1.-smoothstep(5.,23.,abs(restPoint.z+80.));
    diffuseColor.rgb*=vec3(1.+.047*knuckle,1.-.061*knuckle,1.-.058*knuckle);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.165,.056),ink*.085*heat);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(max(.54,roughnessFactor),.46,ink*heat);')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=ink*vec3(.48,.306,.125)*heat;
    totalEmissiveRadiance+=vec3(.039,.023,.005)*heat*exp(-.0048*dot(m,m))*smoothstep(8.,19.,restPoint.x);`)
 }
 return skin
}

function tailoring(root){
 // Elliptical wrist cross-sections taper out into a folded jacket sleeve.
 function cuff(color,rings,fold=0){
  let pts=[],uv=[],idx=[],n=80
  for(let j=0;j<rings.length;j++){
   let [z,x,y]=rings[j]
   for(let i=0;i<=n;i++){
    let a=i*2*pi/n,f=(Math.sin(a*8+z*.027)+.52*Math.cos(11*a-.4)+.32*Math.sin(21*a+z*.035))*fold
    pts.push((Math.cos(a)*(x+f)-1.7)/1000,(Math.sin(a)*(y+f)-3)/1000,z/1000)
    uv.push(i/n,j/(rings.length-1))
    let k=(n+1)*j+i
    if(j&&i)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return mesh(root,g,color)
 }
 const leather=mat(0x70402b,.59),gold=mat(0xe4af57,.265,.75)
 cuff(mat(0x184650,.78),[[16,23,28],[17,35,44],[20,37,46],[43,39,47],[46,38,47],[49,41,51],[55,43,53],[130,53,65],[210,59,70],[329,63,75],[550,77,79]],1.05)
 cuff(leather,[[9,13,16],[8,26,35],[9,31,39],[11,32,40],[19,32.6,40],[21,34,42],[23,34,42],[24,32,40]])
 cuff(gold,[[11,31,39],[12,32.5,40.5],[14,32.5,40.5],[15,31.8,39.7]])
 cuff(gold,[[32,39,47],[33,40.5,48.5],[36,40.5,48.5],[37,39,47]],.9)
 cuff(mat(0x0f2c3c,.69),[[39,37,46],[41,40,49],[43,40,49],[45,38,47]],1.0)
}
export async function createHand(){
 const loader=new T.TextureLoader()
 const [file,map,detail,orm]=await Promise.all([new GLTFLoader().parseAsync(rigFile,''),...[skinFile,reliefFile,ormFile].map(f=>loader.loadAsync(f))])
 for(const t of [map,detail,orm]){t.flipY=false;t.anisotropy=4}
 map.colorSpace=T.SRGBColorSpace
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.1,4)
 scene.environment=textures.env;scene.environmentIntensity=.36
 const light=new T.DirectionalLight(0xfff5e4,1.72)
 light.position.set(-.8,1.3,.12);light.target.position.set(0,0,-1);scene.add(light,light.target)
 light.castShadow=true;light.shadow.mapSize.set(1024,1024)
 Object.assign(light.shadow.camera,{left:-.21,right:.21,top:.21,bottom:-.21,near:.2,far:4})
 light.shadow.bias=-.000065;light.shadow.normalBias=.00048
 scene.add(new T.HemisphereLight(0xfff5e5,0x8197a8,1.27))
 const rim=new T.DirectionalLight(0xffd998,3.2);rim.position.set(-1,1.17,-1.53);scene.add(rim)
 const fill=new T.DirectionalLight(0xb6e4ff,.6);fill.position.set(1,-.3,.3);scene.add(fill)
 const anchor=group(scene),swing=group(anchor),wrist=group(swing),basis=group(wrist),arm=group(swing)
 basis.quaternion.copy(orient);arm.quaternion.copy(orient)
 // Pivot just under the leather strap. Only the hand and its prop flick;
 // the sleeve continues along the line of the forearm.
 basis.position.set(0,0,-.012).applyQuaternion(orient)
 const openPose=Object.fromEntries(Object.keys(curl).map(name=>[name,[]]))
 const rig=file.scene
 const heat={value:0},skin=seaSkin(map,detail,orm,heat)
 const glow=new T.PointLight(0xffbb67,0,.22,1.85)
 const hand=rig.getObjectByName('mesh_Hand_R')
 hand.material=skin;hand.castShadow=hand.receiveShadow=true;hand.frustumCulled=false
 const coarse=hand.geometry;hand.geometry=smoothHand(coarse)
 basis.add(rig);tailoring(arm);decorate(rig);basis.add(glow)
 const pose=handPose(rig),solve=fitGrip(hand,coarse,pose,curl)
 let contact=curl,coef=null,angle=Infinity,temperature=0,lateral=1
 const socket=group(basis),head=group(socket)
 const cfg={yaw:33,pitch:-6,roll:18,distance:.91,u:.667,v:.599,center:[-45,23,-109],turn:-58,slope:5,size:49,curl}
 function resize(w,h){
  let span=Math.max(0,Math.min(1,(w/h-.63)/.82))
  lateral=Math.min(1,w/h/.64)
  camera.fov=27+19*(1-span)
  camera.setViewOffset(w,h,-(cfg.u-.5)*span*w,-(cfg.v-.5)*h,w,h)
  camera.updateProjectionMatrix()
 }
 function put(o){
  head.clear()
  temperature=0
  if(o){
   head.add(specimen(o))
   cfg.size=49.5+Math.min(2.5,Math.max(-2.5,(o.size-.091)*64))
   const r=rng((shape(o.seed)%23+1)*4531)
   coef=[r()*1.5+1.5,r()*2+2,r()*2+3];angle=Infinity
  }
 }
 function draw(t,age,down,turn,warm=1,cast=null,wind=0){
  temperature=warm
  heat.value=warm*(.96+.04*Math.sin(3*t))
  glow.position.set(.053,.03,-.13);glow.intensity=.00057*heat.value
  const motion=armMotion(wind,cast,down)
  const lifting=(1-ease(age/.41))*(1-motion.raise)
  const drift=lifting+(cast?0:ease(down/.30))
  socket.position.fromArray(cfg.center).multiplyScalar(.001)
  socket.rotation.set(cfg.slope*rad,0,cfg.turn*rad)
  head.rotation.set(.08,turn+.07*Math.sin(t*.76),-.12)
  head.scale.setScalar(cfg.size*.001)
  arm.position.copy(socket.position).applyQuaternion(orient).negate()
  wrist.position.copy(arm.position).sub(basis.position)
  wrist.rotation.set(motion.flex,0,motion.twist,'ZXY')
  swing.rotation.set((cfg.pitch+1.45*Math.sin(t*1.26))*rad+drift*.47+motion.pitch,
    (cfg.yaw+2.35*Math.sin(t*.81))*rad+drift*.24+motion.yaw,
    (cfg.roll+1.55*Math.sin(t*.67))*rad-drift*.13+motion.roll,'ZXY')
  anchor.position.set(.056*drift+motion.x*lateral,Math.sin(t*1.79)*.003-.44*drift+motion.y,-cfg.distance+.07*drift+motion.z)
  if(head.children.length&&Math.abs(angle-head.rotation.y)>.033){
   angle=head.rotation.y
   contact=solve(head.children[0].children[0].children[0],coef)
  }
  pose(1-.21*lifting,cast?loosen(openPose,contact,down-cast.release):contact)
 }
 // Project the prop from the hand camera into the landscape with matching
 // apparent size and orientation, so the throw starts at the fingertips.
 function launch(cam){
  const point=head.getWorldPosition(new T.Vector3())
  const scale=cam.projectionMatrix.elements[5]/camera.projectionMatrix.elements[5]
  const depth=Math.max(.34,-point.z*scale*1.66)
  const origin=point.project(camera)
  origin.z=0
  origin.applyMatrix4(cam.projectionMatrixInverse)
  origin.multiplyScalar(depth/-origin.z).applyMatrix4(cam.matrixWorld)
  const rotation=cam.quaternion.clone().multiply(head.getWorldQuaternion(new T.Quaternion()))
  return {origin,rotation,radius:head.scale.x*1.66}
 }
 return {scene,camera,resize,put,draw,launch,get warmth(){return temperature}}
}
