import {V,group,mat,oval,stick,batches,shade} from './objects.js'
import {rng} from './model.js'
import {height} from './coast.js'

const {sin,cos,abs,PI}=Math
function crab(p){
 const shell=mat(0xd25c32,.28),light=mat(0xf09545,.4)
 oval(p,shell,0,.09,0,.142,.075,.094,12)
 for(const s of [-1,1]){
  for(let k=0;k<3;k++){
   const z=k*.068-.07
   stick(p,shell,[s*.08,.08,z],[s*.17,.093,z*1.47],.013)
   stick(p,light,[s*.17,.093,z*1.47],[s*.205,0,z*2.06],.011,.003)
  }
  stick(p,light,[s*.108,.092,.06],[s*.17,.19,.116],.021)
  oval(p,shell,s*.17,.183,.13,.056,.048,.04,10)
  oval(p,light,s*.156,.224,.14,.026,.044,.018,8).rotation.z=s*.4
  oval(p,0x251712,s*.061,.151,.063,.018,.026,.017,9)
 }
 batches(p)
}
function sandpiper(p){
 const down=0xffeed3,wing=0x8e7760,black=0x312622
 oval(p,down,0,.202,0,.11,.109,.185,14)
 oval(p,wing,0,.255,-.029,.108,.069,.166,12)
 oval(p,down,0,.34,.14,.085,.081,.091,12)
 oval(p,wing,0,.386,.134,.078,.046,.079,12)
 stick(p,black,[0,.344,.21],[0,.308,.374],.018,.003)
 for(const s of [-1,1]){
  oval(p,black,s*.075,.354,.177,.013,.013,.013,9)
  oval(p,wing,s*.082,.235,-.058,.037,.067,.172,12).rotation.x=.29
  stick(p,0xb67c33,[s*.04,.16,0],[s*.043,0,-.02],.012,.008)
  stick(p,0xb67c33,[s*.043,.01,-.02],[s*.043,.01,.059],.008)
 }
 batches(p)
}
// Generate wildlife only after restoration. The time-independent anchor
// points are the same across days, without adding physics or pickup targets.
export function returningLife(scene){
 const zones=[]
 function build(index){
  const mid=[-22.5,0,22.5][index],r=rng(index+4312)
  const flowers=group(scene),animals=[]
  for(let i=0;i<33;i++){
   const x=mid+(r()-.5)*(index===1?19.8:23),z=7.35+r()*.48
   const y=height(z)+.10,h=.14+r()*.265
   stick(flowers,0x56825d,[x,y,z],[x,y+h,z],.01,.005,5)
   for(let k=0;k<3;k++)oval(flowers,0x69a27b,x+.045*(k-1),y+h*.33,z,.026,.113,.022,6).rotation.z=.93-k
   for(let k=0;k<5;k++){
    const t=k*PI*.4
    oval(flowers,index===1?0xfff6db:index===2?0xe2bcfb:0xffbd79,x+.043*cos(t),y+h+.044*sin(t),z,.036,.037,.026,6)
   }
   oval(flowers,0xf3ab48,x,y+h,z-.026,.033,.033,.023,7)
  }
  batches(flowers)
  for(let j=0;j<6;j++){
   const bird=j%2===1,x=mid+(j-2.5)*(index===1?3.23:3.85),z=bird?1.26+r()*.81:2.18+r()*1.42
   const base=group(scene),g=group(base)
   if(bird)sandpiper(g);else crab(g)
   shade(base,0,-.035,0,.29,.224,true)
   g.children.forEach(o=>o.castShadow=false)
   animals.push({g,base,bird,x,z,j})
  }
  return {flowers,animals,mid}
 }
 return (s,t,camera)=>{
  for(let i=0;i<3;i++){
   const count=s.tidy?.[i]||0
   if(!zones[i]&&count<2)continue
   const {flowers,animals,mid}=zones[i]??=build(i)
   flowers.visible=count>=2&&abs(camera.x-mid)<34
   for(const {g,base,bird,x,z,j} of animals){
    base.visible=count>=4&&abs(camera.x-x)<13
    if(!base.visible)continue
    const k=t*.81+j*7.1,px=x+.57*sin(k),pz=z+.15*sin(k*1.7)
    const shy=Math.max(0,1.78-Math.hypot(camera.x-px,camera.z-pz))
    base.position.set(px,height(pz)+.128,pz)
    g.rotation.y=bird?1.59*Math.tanh(6*cos(k)):.44*sin(k)+PI
    g.rotation.x=bird?-.25+.44*Math.sin(k*3):0
    g.position.y=.017*abs(sin(k*11))+(bird?shy*.29:0)
    base.position.z-=shy*(bird?.47:.93)
   }
  }
 }
}
