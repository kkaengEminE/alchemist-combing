// All workshop motion is in world metres. Main owns the inventory and
// commits an operation only after its final effect has finished.
import * as T from 'three'
import {group,V,torus,cyl,mat,flat,box,oval,stick,brass,shade,pi,specimen,batches} from './objects.js'
import {pattern} from './model.js'
import {sound} from './audio.js'
import {ease,clamp} from './coast.js'
import {splitStone} from './fracture.js'
const {sin,cos,max,min,hypot}=Math
const left=-.675,right=.675
function lathe(parent){
 const g=group(parent,right,0,0),spindle=group(g)
 const paint=mat(0x153b3f,.42,.26),copper=mat(0xb66e39,.33,.64)
 cyl(g,paint,0,.127,0,.521,.566,.127,52)
 cyl(g,copper,0,.189,0,.508,.509,.044,52)
 cyl(g,paint,0,.248,0,.468,.477,.082,52)
 for(let i=0;i<32;i++){
  const a=i*pi/16
  box(g,brass(),.47*sin(a),.24,.47*cos(a),.021,.046,.029).rotation.y=a
 }
 cyl(spindle,0x778984,0,.319,0,.427,.438,.112,72)
 for(let j=0;j<5;j++)torus(spindle,j===4?brass():0x556866,0,.376,0,.072+j*.086,.006,56).rotation.x=pi/2
 for(let i=0;i<6;i++){
  const a=i*pi/3
  stick(spindle,i===0?0xffdc9b:0x9ea79a,[.07*sin(a),.378,.07*cos(a)],[.416*sin(a+.4),.378,.416*cos(a+.4)],.006)
 }
 cyl(spindle,brass(),0,.376,0,.056,.056,.028,20)
 batches(spindle)
 return spindle
}
function stand(g,x,z,chosen){
 const base=group(g,x,0,z)
 cyl(base,mat(0x643924,.44),0,.096,0,.386,.407,.063,56)
 cyl(base,brass(),0,.136,0,.366,.385,.024,56)
 cyl(base,mat(0x132f34,.89),0,.157,0,.354,.36,.041,56)
 const rim=torus(base,chosen?flat(0xffe397):brass(),0,.179,0,.352,chosen?.014:.006,64)
 rim.rotation.x=pi/2
 return rim
}
function shine(prop,action){
 const progress={value:0},origin={value:V()},materials=new Map()
 prop.traverse(o=>{
  if(!o.isMesh)return
  const source=o.material
  if(!materials.has(source)){
   const m=source.clone(),gold=action==='gild'
   m.customProgramCacheKey=()=>action+':'+source.customProgramCacheKey()
   m.onBeforeCompile=(s,r)=>{
    source.onBeforeCompile(s,r)
    s.uniforms.done=progress;s.uniforms.startPoint=origin
    s.vertexShader='varying vec3 worldPt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldPt=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 worldPt;uniform float done;uniform vec3 startPoint;\n'+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       float delta=done*1.06-.05-length(worldPt-startPoint);
       float coat=smoothstep(-.035,.034,delta);
       ${gold?`
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.49,.026),coat);
        diffuseColor.rgb+=vec3(1.8,.88,.14)*(1.-smoothstep(.0,.039,abs(delta)));
        roughnessFactor=mix(roughnessFactor,.193,coat);`:`
        diffuseColor.rgb*=mix(vec3(1.),vec3(.78,.86,.94),done);
        roughnessFactor=mix(roughnessFactor,.105,done);`}
      `).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+(gold?'metalnessFactor=mix(metalnessFactor,.79,coat);':''))
   }
   materials.set(source,m)
  }
  o.material=materials.get(source)
 })
 return {origin,progress,dispose(){for(const m of materials.values())m.dispose()}}
}
function chisel(g){
 const tool=group(g)
 cyl(tool,mat(0xb6bec1,.34,.65),0,.218,0,.039,.014,.436,8)
 cyl(tool,0x733d27,0,.223,0,.051,.047,.224,12)
 for(const y of [.104,.335,.438])cyl(tool,brass(),0,y,0,.059,.059,.022,12)
 return tool
}
export function studio(desk){
 const {cam}=desk,ray=new T.Raycaster(),uv=new T.Vector2(),temp=V()
 const world=group(desk.s)
 let job=null
 const gallery=k=>k==='exhibit'||k==='design'
 function point(x,y){
  uv.set(2*x/innerWidth-1,1-2*y/innerHeight);ray.setFromCamera(uv,cam)
 }
 function project(p){
  temp.copy(p).project(cam)
  return {x:(temp.x+1)*innerWidth/2,y:(1-temp.y)*innerHeight/2}
 }
 function hit(obj){obj.updateWorldMatrix(true,true);return ray.intersectObject(obj,true)[0]}
 function clear(){
  if(!job)return
  job.surface?.dispose();job.cut?.dispose()
  desk.hammer.visible=false;desk.active.visible=true
  world.clear();job=null
 }
 function begin({action,stone,metal,items=[],index=0,done}){
  clear();desk.active.visible=false;cam.updateMatrixWorld()
  job={action,index,done,amount:0,drag:null,impact:null,hits:0,cool:0,active:false,pins:[],items:[],dust:[],timer:0}
  const j=job
  if(gallery(action)){
   for(let i=0;i<(action==='design'?3:6);i++){
    const x=((i%3)-1)*1.08,z=action==='design'?0:i<3?-.492:.452
    const ring=stand(world,x,z,i===index),base=group(world,x,.321,z)
    if(items[i]){
     const obj=specimen(items[i])
     obj.rotation.x=.41;obj.scale.setScalar(action==='design'?.352:.286)
     base.add(obj)
    }
    j.items.push({base,ring})
    j.pins.push([String(i),V(x,.3,z),V(x,.14,z+.41)])
   }
   return
  }
  const hammer=action==='hammer'
  const root=j.root=group(world,hammer?0:left,hammer?.398:.321,0)
  const rock=j.rock=specimen(stone)
  root.add(rock);rock.scale.setScalar(hammer?.509:.338)
  j.shadow=shade(world,root.position.x,.074,0,.472,.41)
  if(hammer){
   const stoneMesh=rock.children[0].children[0]
   j.cut=splitStone(root,stone,stoneMesh.material,stoneMesh.scale.clone().multiplyScalar(.509))
   j.pointer=chisel(world);j.pointer.visible=false
   j.result=stone.inside?specimen({kind:stone.inside,seed:stone.seed,hue:stone.hue,mark:pattern(stone,stone.inside)}):null
   if(j.result){j.result.visible=false;world.add(j.result)}
  }else{
   if(action==='gild'){
    const target=j.target=specimen(metal)
    target.scale.setScalar(.40);target.position.set(right,.231,0)
    target.rotation.set(.36,-.27,0)
    world.add(target);shade(world,right,.072,0,.481,.427)
    j.surface=shine(target,action)
   }else{
    j.spindle=lathe(world);j.surface=shine(rock,action)
   }
   j.focus=torus(world,flat(0xffdf99),right,.086,0,action==='gild'?.50:.598,.006,64)
   j.focus.rotation.x=pi/2
   j.pins.push(['target',V(right,action==='gild'?.23:.38,0),V(right,.12,.581)])
  }
  j.pins.push(['rock',root.position,V(root.position.x,.1,.559)])
  j.shine=new T.PointLight(action==='polish'?0x92ebff:0xffbd47,0,1.1)
  world.add(j.shine)
  for(let i=0;i<17;i++){
   const chip=oval(world,flat(action==='polish'?0xc1f8ff:i%3?0xffc960:0xfff1ba),0,0,0,.011,.023,.011,6)
   chip.visible=false;chip.castShadow=false;j.dust.push(chip)
  }
 }
 function release(){
  const j=job
  if(!j)return
  if(j.drag&&j.action==='hammer'&&j.drag.travel<6&&j.hits<3&&!j.impact)strike(j,j.drag.point)
  j.drag=null;j.active=false
 }
 function stop(){
  if(job){job.drag=null;job.active=false}
 }
 function strike(j,where){
  j.impact={t:0,where}
  j.pointer.position.copy(where);j.pointer.visible=true
  desk.hammer.visible=true
 }
 function down(x,y){
  const j=job
  if(!j||j.finish||j.impact||j.drag)return
  point(x,y)
  if(gallery(j.action)){
   const item=j.items.findIndex(m=>m.base.children.length&&hit(m.base))
   if(item>=0&&item!==j.index){document.querySelector('[data-act="focus:'+item+'"]')?.click();return}
   j.drag={x,y};return
  }
  const touched=hit(j.rock)
  const screen=project(j.root.position)
  if(!touched&&hypot(x-screen.x,y-screen.y)>max(22,innerHeight*.07))return
  const top=j.root.position.clone();top.y+=.21
  j.drag={x,y,travel:0,point:touched?.point||top,dx:x-screen.x,dy:y-screen.y}
  if(j.action!=='hammer'){
   sound('pickup')
   move(x,y)
  }
 }
 function move(x,y){
  const j=job,d=j?.drag
  if(!d||j.finish)return
  const dx=x-d.x,dy=y-d.y
  d.x=x;d.y=y
  if(gallery(j.action)){j.items[j.index].base.rotation.y+=dx*.014;return}
  d.travel+=hypot(dx,dy)
  if(j.action==='hammer'){
   if(d.travel>=6)j.root.rotation.y=clamp(j.root.rotation.y+dx*.01,-1.1,1.1)
   return
  }
  point(x-d.dx,y-d.dy)
  const plane=j.target?.position.y??.38
  const p=ray.ray.at((plane-ray.ray.origin.y)/ray.ray.direction.y,V())
  const x0=clamp(p.x,-1.34,1.34),z0=clamp(p.z,-.64,.704)
  const was=j.active,dist=hypot(x0-right,z0)
  const contact=j.target&&hit(j.target)
  // A broad pebble can touch the two sides of an open ring at once.
  j.active=j.target?!!contact||dist<.195:dist<.52
  const old=j.root.position
  const travel=hypot(x0-old.x,z0-old.z)
  const lift=j.target?(contact?.point.y??.305)+.206:.58
  old.set(x0,j.active?lift:.474,z0)
  j.root.rotation.z=clamp((x0-right)*.51,-.44,.44)
  j.root.rotation.y+=travel*1.22
  if(!j.active)return
  const location=contact?.point??V(x0,plane+.038,z0)
  j.spot=location
  if(j.amount===0){j.surface.origin.value.copy(location);sound(j.target?'metal':'polish')}
  if(was)j.amount=min(1,j.amount+min(travel,.11)*(j.target?.52:.38))
 }
 function burst(j,where){
  j.spark=.42;j.shine.position.copy(where)
  j.shine.position.y+=.1;j.source=where.clone()
 }
 function tick(dt){
  const j=job
  if(!j)return
  j.timer+=dt
  if(gallery(j.action)){
   const a=j.items[j.index]
   if(a&&!j.drag)a.base.rotation.y+=dt*.36
  }else{
   if(j.action==='hammer')hammerTick(j,dt)
   else rubTick(j,dt)
   j.shadow.position.x=j.root.position.x;j.shadow.position.z=j.root.position.z
   if(j.spark>0){
    j.spark=max(0,j.spark-dt)
    const t=1-j.spark/.42
    j.shine.intensity=j.spark*.94
    for(const [i,o] of j.dust.entries()){
     const a=i*2.42,d=t*(.185+(i%7)*.059)
     o.position.set(j.source.x+cos(a)*d,j.source.y+(.16+.05*(i%6))*t*4*(1-t)-t*t*.26,j.source.z+sin(a)*d)
     o.visible=t<.98&&o.position.y>.08
     o.rotation.z=a+t*4
    }
   }
  }
  for(const [name,pt,label] of j.pins){
   const el=document.getElementById('pin-'+name)
   if(!el)continue
   const l=project(label),q=project(pt)
   el.style.left=l.x+'px';el.style.top=l.y+'px'
   el.style.setProperty('--center',(q.y-l.y)+'px')
   el.hidden=!!(j.finish||(name==='rock'&&j.action!=='hammer'&&j.drag))
   if(name==='target'){
    const text=j.active?'접촉 중':j.target?'금속':'회전판'
    if(el.textContent!==text)el.textContent=text
    el.classList.toggle('lit',j.active)
   }
  }
  const bar=document.getElementById('progress'),num=document.getElementById('quantity')
  if(bar)bar.style.transform='scaleX('+j.amount+')'
  if(num)num.textContent=j.action==='hammer'?j.hits+' / 3':Math.floor(j.amount*100)+'%'
  if(j.finish){
   j.finish-=dt
   if(j.finish<=0){const fn=j.done;clear();fn()}
  }
 }
 function hammerTick(j,dt){
  const swing=j.impact
  if(swing){
   const q=min(1,swing.t+=dt/.46),a=ease(q/.53),up=ease((q-.53)/.47)
   const head=desk.hammer,w=swing.where
   head.rotation.set(.18,0,1.53-.96*(1-a+up*.67))
   const offset=V(-.29,.28,0).applyEuler(head.rotation)
   head.position.copy(w).sub(offset);head.position.y+=.447+(1-a)*.64+.27*up
   head.position.x+=(1-a)*.27
   if(a===1&&!swing.struck){
    swing.struck=true;sound('hammer');burst(j,w)
    j.hits++;j.amount=j.hits/3
    j.cut.breakAt(j.hits,0)
    if(j.hits===3){
     j.rock.visible=false;j.finish=1.21;j.pointer.visible=false
     if(j.result){sound('warm');j.result.visible=true}
    }
   }
   if(q===1){j.impact=null;j.pointer.visible=false;head.visible=false}
  }
  if(j.hits===3){
   const t=clamp((1.21-j.finish)/.52,0,1)
   j.cut.breakAt(3,t)
   if(j.result){
    j.result.scale.setScalar(.346*ease(t))
    j.result.position.set(0,.382+.33*sin(t*pi),.053)
    j.result.rotation.set(.4,t*.81,0)
   }
  }
 }
 function rubTick(j,dt){
  if(j.spindle)j.spindle.rotation.y+=dt*(j.active?8:1.65)
  if(j.finish){
   j.root.position.lerp(V(left,.326,0),min(1,11*dt))
   return
  }
  if(!j.drag){
   j.root.position.lerp(V(left,.321,0),min(1,13*dt))
   j.root.rotation.z*=max(0,1-11*dt)
  }
  j.cool-=dt
  if(j.active){
   j.amount=min(1,j.amount+dt*(j.target?.29:.36))
   if(j.cool<=0){burst(j,j.spot);sound(j.target?'rub':'polish');j.cool=.28}
  }
  j.surface.progress.value=j.amount
  if(j.spindle)j.rock.scale.y=.338*(1-j.amount*.24)
  if(j.amount>=1){
   j.finish=.63;j.drag=null;j.active=false
   sound(j.target?'gold':'warm')
   burst(j,j.spot)
  }
 }
 return {begin,clear,down,move,release,stop,tick,
  get active(){return !!job},get finishing(){return !!job?.finish}}
}
