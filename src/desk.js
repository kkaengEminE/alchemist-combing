import * as T from 'three'
import {rng} from './model.js'
import {V,group,mesh,mat,flat,box,cyl,oval,torus,stick,batches,pi,pebGeo,textures,brass,shade,drawn} from './objects.js'
import {lights} from './land.js'
const {cos,sin}=Math
function pad(){
 const t=drawn(1536,896,(c,w,h)=>{
  let r=rng(5125);c.fillStyle='#214542';c.fillRect(0,0,w,h)
  c.globalAlpha=.13
  for(let i=0;i<98000;i++){
   c.fillStyle=r()<.48?'#c2be91':'#0f101a'
   c.fillRect(r()*w,r()*h,r()*4+1,r()*2)
  }
  c.globalAlpha=.78;c.strokeStyle='#d9af69';c.lineWidth=3;c.setLineDash([10,7]);c.strokeRect(20,20,w-40,h-40);c.setLineDash([])
  c.lineWidth=1;c.strokeRect(36,36,w-72,h-72)
  c.translate(w/2,h/2)
  for(const x of [-302,302]){
   c.save();c.translate(x,0)
   for(const rad of [234,241,262]){c.beginPath();c.arc(0,0,rad,0,2*pi);c.stroke()}
   for(let i=0;i<60;i++){
    c.rotate(pi/30);c.beginPath();c.moveTo(0,242);c.lineTo(0,i%5?248:260);c.stroke()
   }
   c.restore()
  }
  c.lineWidth=3
  for(let y of [-315,315]){
   c.beginPath();c.moveTo(-43,y);c.lineTo(0,y+24);c.lineTo(43,y);c.lineTo(0,y-24);c.closePath();c.stroke()
   for(let k of [-1,1]){c.beginPath();c.moveTo(82*k,y);c.lineTo(547*k,y);c.stroke()}
  }
  for(let k of [-1,1]){c.beginPath();c.moveTo(k*32,0);c.lineTo(0,45);c.lineTo(-k*32,0);c.lineTo(0,-45);c.stroke()}
 })
 return new T.MeshStandardMaterial({map:t,roughness:.92})
}
function mallet(p){
 const g=group(p)
 stick(g,0x865132,[0,-.61,0],[0,.26,0],.062,.045,14)
 box(g,mat(0x646567,.35,.58),0,.28,0,.51,.16,.164,.028)
 box(g,mat(0x959399,.35,.61),-.23,.28,0,.10,.185,.18,.02)
 for(let i=0;i<6;i++)cyl(g,i===5?brass():0x5c382f,0,-.56+i*.055,0,.068,.067,.041,16)
 return g
}
function jar(p,x,z,scale,c){
 const g=group(p,x,0,z);g.scale.setScalar(scale)
 const base=mat(c,.24,.22)
 cyl(g,base,0,.24,0,.213,.212,.465)
 cyl(g,base,0,.512,0,.121,.212,.10)
 cyl(g,base,0,.591,0,.124,.124,.097)
 cyl(g,brass(),0,.665,0,.151,.15,.077)
 cyl(g,0xebd6ad,0,.229,0,.217,.217,.193)
 for(const u of [-.066,.066])cyl(g,0xa59066,0,.229+u,0,.218,.218,.009)
}
export function tableScene(){
 const s=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.04,26)
 s.background=new T.Color(0x2b2423)
 cam.position.set(0,3.36,2.77);cam.lookAt(0,.10,.055)
 lights(s,true)
 let wood=new T.MeshStandardMaterial({color:0xa58d76,map:textures.wood,roughness:.74})
 textures.wood.repeat.set(1.65,1.25)
 box(s,wood,0,-.106,0,11,.21,6.5,.04)
 const p=group(s)
 box(p,0x774633,0,.024,0,3.46,.07,2.04,.035)
 mesh(p,new T.PlaneGeometry(3.414,1.992),pad(),0,.061,0).rotation.x=-pi/2
 for(let x of [-1.61,1.61])for(let z of [-.906,.906])cyl(p,brass(),x,.077,z,.029,.032,.025)
 const supplies=group(s)
 for(let i=0;i<5;i++)jar(supplies,.48+i*.355,-1.56-.15*cos(i*2),[.65,.81,1.14,.78,.97][i],[0x407465,0xb16c39,0x396065,0x793f32,0xc47a45][i])
 const base=mat(0x234740,.42,.28)
 cyl(p,base,-1.78,.078,-1.46,.423,.451,.14)
 cyl(p,brass(),-1.78,.163,-1.46,.226,.37,.063)
 stick(p,brass(),[-1.78,.147,-1.46],[-1.78,1.35,-1.46],.042)
 stick(p,brass(),[-1.78,1.21,-1.46],[-1.05,1.23,-1.25],.046)
 const lamp=group(p,-1.09,1.18,-1.25);lamp.rotation.z=.43
 cyl(lamp,base,0,0,0,.159,.414,.32)
 cyl(lamp,brass(),0,-.149,0,.421,.425,.034)
 oval(lamp,flat(0xffe6ad),0,-.184,0,.374,.083,.374)
 const glow=new T.PointLight(0xffc27a,3.2,5.4,1.55);glow.position.set(-.991,.889,-.988);s.add(glow)
 const tool=mallet(supplies);tool.rotation.set(-pi/2,0,.99);tool.position.set(-.48,.13,-1.45)
 for(let i=0;i<3;i++)stick(p,i===2?brass():0x928477,[1.83+i*.102,.093,-.25],[1.792+i*.15,.09,.74],.031,.019)
 for(let i=0;i<4;i++)box(p,0xe2d2aa,-2.044,.07+i*.031,-.16,.853,.03,1.186).rotation.y=.43+i*.056
 for(let i=0;i<6;i++)torus(p,brass(),-1.51+i*.16,.087,1.34+.21*sin(i*3.56),.084,.02).rotation.x=pi/2
 batches(p);batches(supplies)
 const active=group(s),hammer=mallet(s);batches(hammer);hammer.visible=false
 return {s,cam,active,hammer,supplies}
}
