import {route,stride} from './navigation.js'
import {castTiming} from './cast.js'
import {furnishings,preview} from './fittings.js'
import * as T from 'three'
import {group,mesh,mat,flat,oval,torus,pi,V,textures,specimen,shade,pebGeo,loadMaps,brass} from './objects.js'
import {createHand} from './hand.js'
import {beachScene} from './land.js'
import {tableScene} from './desk.js'
import {rng,intensity} from './model.js'
import {bed} from './bed.js'
import {studio} from './studio.js'
import {returningLife} from './returningLife.js'
import {LAB,STORE,EDGE,HALF,open,door,clamp,ease,height,landing,advance,wrap} from './coast.js'
const {min,max,sin,cos,abs}=Math
export async function makeView(el){
 const renderer=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:'high-performance',alpha:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.autoClear=false
 await loadMaps(renderer)
 const land=beachScene(),desk=tableScene(),cam=new T.PerspectiveCamera(62,1,.024,220)
 const furnish=furnishings(land.s,desk)
 const hand=await createHand(),strand=bed(land.s)
 const tools=studio(desk),wildlife=returningLife(land.s)
 let walkSway=true
 const motions=group(land.s),falls=[],keys=new Set()
 const a={x:0,z:2.53,yaw:0,pitch:.71}
 let cast=null,afterglow=0,wind=0,glance=null,anim=null,walking=false,saveFall=null
 let mode='title',selected=null,held=null,holdT=0,dropT=-10,clock=0,
 stone=null,metal=null,spin=0,fly=null,dusk=0,quality=1,swivel=0,bobbing=0
 let beat=0,path=null
 function resize(){
  let w=innerWidth,h=innerHeight
  renderer.setPixelRatio(min(quality?1.5:1,devicePixelRatio)*(quality?1:.82))
  renderer.setSize(w,h,false)
  hand.resize(w,h)
  for(let c of [cam,desk.cam]){c.aspect=w/h;c.updateProjectionMatrix()}
  desk.cam.zoom=clamp(w/h/1.57,.68,1.05);desk.cam.updateProjectionMatrix()
 }
 addEventListener('resize',resize);resize()
 function season(s){
  furnish(s);strand.rebuild(s);land.refreshShadow()
  ;[a.x,a.z,a.yaw=0,a.pitch=.73]=s.pos
  if(!open(a.x,a.z)){a.x=0;a.z=2.53}
  swivel=0;spin=0;wind=0;anim=null;glance=null
  selected=null;held=null;falls.length=0;motions.clear();keys.clear()
  dropT=-10;cast=null;hand.put(null)
 }
 function remove(o){strand.show(o,false);selected=null;if(o.kind!=='stone')land.refreshShadow()}
 function turn(y,p,d,delay=0){
  anim={yaw:a.yaw,pitch:a.pitch,dx:wrap(y-a.yaw),dy:p-a.pitch,st:clock+delay,d}
 }
 function pick(o,age=0){
  remove(o);held=o;holdT=clock-age;hand.put(o);spin=0;wind=0;dropT=-10;cast=null
  if(age===0&&a.z<EDGE){
   const yaw=wrap(a.yaw)
   glance=[yaw,a.pitch]
   turn(clamp(yaw*.38,-.45,.45),.17,.46+abs(yaw)*.115)
  }
  hand.draw(clock,age,-1,0,0)
 }
 function release(back=false,toss=false,strength=0){
  if(!held)return
  if(back)strand.show(held,true)
  afterglow=hand.warmth
  cast=null
  if(toss){
   cast={...castTiming(strength,wind,clock-holdT),item:held,yaw:a.yaw,pitch:a.pitch,
    after:glance,launched:false}
   anim=null
  }else if(glance)turn(...glance,.39,.12)
  glance=null;dropT=clock;held=null;wind=0
 }
 // Sample the exact release pose even when the display skips over this
 // instant. Until here the pebble is still parented to the moving hand.
 function launch(){
  const {release,power,yaw,pitch,item,after}=cast
  const at=dropT+release
  hand.draw(at,at-holdT,release,spin,afterglow,cast)
  const {origin,rotation,radius}=hand.launch(cam)
  hand.put(null);cast.launched=true
  const body=landing(origin,yaw,pitch,power),obj=specimen(item)
  obj.scale.setScalar(radius);obj.position.copy(origin);obj.quaternion.copy(rotation)
  // Keep the angular momentum of the wrist around one fixed axis in flight.
  const axis=V(-1,-.09,-.23).normalize().applyQuaternion(cam.quaternion)
  motions.add(obj)
  falls.push({obj,rotation,axis,radius,body,item:{...item,loose:true},strength:power,after,at})
 }
 function canPick(){
  return !held&&clock-dropT>(cast?cast.duration-.058:.26)
 }
 function splash(f){
  const {x,y,z}=f.body
  f.splash=group(motions,x,y+.033,z);f.st=clock
  f.ring=torus(f.splash,flat(0xeff8ee),0,0,0,1,.021,36);f.ring.rotation.x=pi/2
  for(let i=0;i<18;i++)oval(f.splash,flat(i%2?0xcdede7:0xffffff),0,0,0,.014,.031,.014,6)
 }
 function physics(s,dt,sound){
  for(let i=falls.length-1;i>=0;i--){
   const f=falls[i],b=f.body
   if(!f.splash){
    // In the hand-off frame, only the part after release is in free flight.
    const elapsed=min(dt,max(0,clock-f.at))
    const hit=advance(b,elapsed,clock,f.radius*.69+(b.z<EDGE?.071:0))
    f.obj.position.set(b.x,b.y,b.z)
    f.obj.quaternion.setFromAxisAngle(f.axis,b.roll).multiply(f.rotation)
    if(hit==='tap')sound('bounce')
    if(hit==='sea'||hit==='rest'){
     f.obj.removeFromParent()
     if(f.after&&!held)turn(...f.after,.39,.22)
     if(hit==='sea'){
      sound('water');splash(f)
     }else{
      sound('bounce')
      const o=f.item
      o.x=b.x;o.z=b.z;o.yaw=b.roll;o.size=f.radius
      s.landed[o.id]=o;strand.land(o);falls.splice(i,1);saveFall?.()
     }
    }
   }else{
    const u=(clock-f.st)*1.36
    f.ring.scale.setScalar(u*(.54+f.strength*.42)+.046)
    f.splash.children.slice(1).forEach((v,j)=>{
     const p=min(1,u*1.52),k=.72+.72*f.strength
     v.position.set(sin(j*2.4)*p*.42*k,(sin(p*pi)*(.104+.022*j)) * k-.066,cos(j*2.4)*p*.42*k)
    })
    if(u>=1){f.splash.removeFromParent();falls.splice(i,1)}
   }
  }
 }
 // Resolve flights on sleep, save & exit, or entering the lab.
 function settle(s){
  if(cast&&!cast.launched)launch()
  cast=null
  for(const f of falls){
   if(f.splash)continue
   const b=f.body
   for(let j=0;j<420;j++){
    const hit=advance(b,.016,clock+j*.016,f.radius*.69+(b.z<EDGE?.071:0))
    if(hit==='sea')break
    if(hit==='rest'){
     const o={...f.item,x:b.x,z:b.z,yaw:b.roll,size:f.radius}
     s.landed[o.id]=o;strand.land(o);break
    }
   }
  }
  falls.length=0;motions.clear()
 }
 function bindTable(rock,junk){
  desk.active.clear()
  function pose(o,k){
   if(!o)return
   const obj=specimen(o)
   const base=group(desk.active,k*.675,.31,0)
   base.add(obj);obj.rotation.x=.36;obj.rotation.y=-.27
   obj.scale.setScalar(.358)
   const sh=shade(desk.active,k*.675,.08,0,.59,.46)
   return {base,obj,sh}
  }
  stone=pose(rock,-1);metal=pose(junk,1);swivel=0
 }
 function animate(action,duration,fn){
  if(fly)return
  const gold=action==='gild'||action==='forge'||action==='draw',impact=action==='hammer',subject=gold||['press','recycle','pendant'].includes(action)?metal:stone
  const sparks=group(desk.s,subject?.base.position.x||0,.29,0)
  const r=rng(399),fragments=[]
  const finish={value:-1.2},changes=[]
  if(action==='gild'&&metal){
   metal.obj.traverse(obj=>{
    if(!obj.isMesh)return
    const shaderMat=obj.material.clone()
    const src=obj.material
    shaderMat.onBeforeCompile=shader=>{
     shader.uniforms.gilt=finish
     shader.vertexShader='varying vec3 benchPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n benchPos=(modelMatrix*vec4(position,1.)).xyz;')
     shader.fragmentShader='varying vec3 benchPos; uniform float gilt;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
       float distanceFromStone=length(benchPos-vec3(.475,.41,0.));
       float edge=1.-smoothstep(gilt-.041,gilt+.01,distanceFromStone);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.49,.015),edge);
       diffuseColor.rgb+=vec3(1.7,1.,.4)*(1.-smoothstep(.008,.035,abs(gilt-distanceFromStone)));`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.19,edge);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,.78,edge);')
    }
    changes.push([obj,src,shaderMat]);obj.material=shaderMat
   })
  }
  for(let i=0;i<32;i++){
   let c=gold?(i%2?flat(0xffdf60):flat(0xfff4af)):impact?(i%2?mat(0xad8965):mat(0x596164)):flat(0xa9eadf)
   const rock=mesh(sparks,pebGeo(i,0),c)
   rock.scale.setScalar((impact?.096:.033)*(.32+r()))
   fragments.push([rock,r()*2*pi,.31+r()*.66,.24+r()*.6])
  }
  const bulb=new T.PointLight(gold?0xffba26:0xb1e4dc,0,3);sparks.add(bulb)
  const drop=action==='test'?oval(desk.s,flat(0xa4f2dc),-.675,.942,0,.036,.063,.036):null
  fly={drop,st:clock,action,duration,fn,sparks,fragments,bulb,gold,impact,subject,finish,changes};sparks.visible=false
 }
 function table(t,dt){
  if(tools.active){
   tools.tick(dt)
   renderer.clear();renderer.render(desk.s,desk.cam)
   return
  }
  if(stone){stone.obj.rotation.y=swivel-.385+.12*sin(t*.46);stone.base.position.y=.284+.01*sin(t*2)}
  if(metal){metal.obj.rotation.y=swivel+.26+.17*sin(t*.52);metal.base.position.y=.244}
  if(fly){
   let {st,action,duration,fn,sparks,fragments,bulb,gold,impact,subject,finish,changes}=fly
   let b=clamp((clock-st)/duration,0,1),p=clamp((b-.43)/.57,0,1)
   if(action==='test'&&stone){
    fly.drop.visible=b<.43
    fly.drop.position.y=1.1-.554*(b/.43)**2
    fly.drop.scale.y=.043+b*.087
   }else if(action==='gild'&&stone){
    finish.value=1.17*p
    const k=sin(pi*ease(b))
    stone.base.position.set(-.675+1.239*k,.284+.36*k+.239*sin(pi*k),0)
    stone.obj.rotation.x=.36+k*1.68
   }else if(impact&&stone){
    desk.hammer.visible=true;desk.hammer.rotation.z=1.33+1.71*min(1,b/.43)-1.23*p
    desk.hammer.position.set(-.64,.899+.89*(1-min(b/.43,1))+p*1.39,0)
    if(p>0)stone.obj.scale.setScalar(.358*max(0,1-p*6))
   }else if(subject){
    subject.obj.rotation.y+=6.28*ease(b)*2.0
    if(action==='draw')subject.obj.scale.set(.358+.246*sin(b*pi),.358*(1-.76*ease(b)),.358*(1-.72*ease(b)))
    else if(action==='press'||action==='recycle')subject.obj.scale.y=.358*(1-.87*ease(b))
    else subject.base.position.y+=.226*sin(b*pi)
   }
   if(p>0){
    sparks.visible=true;bulb.intensity=sin(pi*p)*(gold?3:1.23)
    for(let [m,u,v,y] of fragments){
     m.position.set(cos(u)*v*p,sin(pi*p)*y-.23*p,sin(u)*v*p);m.rotation.z=13*p
     if(p>.79)m.scale.multiplyScalar(.72)
    }
   }
   if(b===1){for(const [obj,src,m] of changes){obj.material=src;m.dispose()}fly.drop?.removeFromParent();fly=null;desk.hammer.visible=false;sparks.removeFromParent();fn()}
  }
  renderer.clear();renderer.render(desk.s,desk.cam)
 }
 function manual(){
  anim=glance=null
  if(cast)cast.after=null
  for(const f of falls)f.after=null
 }
 function navigate(key){
  manual();keys.clear();walking=false;selected=null
  path=key?route(a,key):null
 }
 function move(dt){
  if(path){
   const status=stride(a,path,dt)
   walking=status==='walking'
   if(walking)beat+=dt*10
   bobbing+=((walking?.018:0)-bobbing)*min(1,dt*9)
   if(status==='blocked'||status==='arrived'){
    const destination=status==='blocked'?'blocked':path.key
    path=null
    return destination
   }
   return
  }
  const side=+keys.has('KeyD')-Number(keys.has('KeyA'))
  const forth=+keys.has('KeyW')-Number(keys.has('KeyS'))
  const dx=+keys.has('ArrowRight')-Number(keys.has('ArrowLeft'))
  const dy=+keys.has('ArrowDown')-Number(keys.has('ArrowUp'))
  if(dx||dy)rotate(dx*dt*584,dy*dt*428)
  if(anim&&clock>=anim.st){
   const f=ease((clock-anim.st)/anim.d)
   a.pitch=anim.pitch+anim.dy*f;a.yaw=wrap(anim.yaw+anim.dx*f)
   if(f===1)anim=null
  }
  walking=!!(forth||side)
  const run=keys.has('ShiftLeft')||keys.has('ShiftRight')
  const speed=(run?5.5:2.61)*dt/max(1,Math.hypot(side,forth))
  if(walking){
   manual()
   let x=a.x+(side*cos(a.yaw)-forth*sin(a.yaw))*speed
   let z=a.z-(forth*cos(a.yaw)+side*sin(a.yaw))*speed
   if(open(x,a.z))a.x=x
   if(open(a.x,z))a.z=z
   beat+=dt*(run?12.4:8.64)
  }
  bobbing+=((walking?.023:0)-bobbing)*min(1,dt*9)
 }
 function render(s,t,dt,mouse,paused,sound,markers=true){
  clock=t
  if(mode==='desk'){table(t,dt);return {}}
  let title=mode==='title'||mode==='end'
  const arrived=!title&&!paused?move(dt):null
  dusk+=(Number(mode==='end'||(mode==='title'&&s.lit))-dusk)*min(dt*2.1,1)
  if(cam.fov!==(title?64:62)){cam.fov=title?64:62;cam.updateProjectionMatrix()}
  if(title){
   cam.position.set(.12*sin(t*.14),1.326+.034*sin(t*.33),2.92)
   cam.rotation.set(-.105+.004*sin(t*.21),-.017,0,'YXZ')
  }else{
   cam.position.set(a.x,1.44+height(a.z)+(walkSway?bobbing*sin(beat):0),a.z)
   cam.rotation.set(-a.pitch,a.yaw,0,'YXZ')
  }
  cam.updateMatrixWorld()
  land.frame(t,cam.position.x,dusk,s.lit,cam.position.z)
  wildlife(s,t,cam.position)
  strand.frame(t,cam,quality)
  if(!title){
   if(cast&&!cast.launched&&t-dropT>=cast.release){
    launch();sound('toss',cast.power)
   }
   if(cast&&t-dropT>=cast.duration)cast=null
   physics(s,dt,sound)
  }
  const place=door(a)
  selected=null
  if(!title&&!paused&&!path&&!arrived&&canPick()){
   selected=(mouse&&strand.aim(cam,...mouse))||strand.aim(cam)
  }
  strand.highlight(markers?selected:null)
  renderer.clear();renderer.render(land.s,cam)
  if(!title&&(held||t-dropT<(cast?.duration??.31))){
   const age=t-holdT,down=held?-1:t-dropT
   const delay=s.owned.sensor?.69:1.35
   const warm=held?intensity(held)*ease((age-.18)/delay):afterglow*(1-ease((down-(cast?.release??0))/.21))
   hand.draw(t,age,down,spin,warm,cast,wind)
   renderer.clearDepth();renderer.render(hand.scene,hand.camera)
  }
  return {arrived,selected:selected?.o,place,walking,casting:!!cast&&!canPick()}
 }
 function rotate(dx,dy){
  if(path)return
  if(mode==='desk')swivel+=dx*.015
  else if(mode==='beach'){
   if(abs(dx)+abs(dy)===0)return
   manual();a.yaw=wrap(a.yaw-dx*.0035);a.pitch=clamp(a.pitch+dy*.00335,-1.32,1.562)
  }
 }
 function inspect(canvas,o){
  const s=new T.Scene(),c=new T.PerspectiveCamera(31,canvas.width/canvas.height,.01,20)
  c.position.set(.23,3.3,3.64);c.lookAt(0,0,0)
  s.background=new T.Color(0x16363a);s.environment=textures.env;s.environmentIntensity=.7
  const key=new T.DirectionalLight(0xffecc2,2.23)
  key.position.set(-1.2,3,2);s.add(key,new T.HemisphereLight(0xfff0dd,0x749797,1.54))
  const rack=o.kind==='furniture',prop=rack?preview(o.s,o.slot):specimen(o)
  if(rack){c.position.set(0,1.501,3.173);c.lookAt(0,0,0)}
  else prop.rotation.set(.24,-.26,.06)
  s.add(prop)
  if(o.kind==='screw')prop.scale.setScalar(.87)
  let pixel=renderer.getPixelRatio()
  const w=Math.min(renderer.domElement.width/pixel,renderer.domElement.height*canvas.width/canvas.height/pixel,canvas.width)
  const h=w*canvas.height/canvas.width
  renderer.setViewport(0,0,w,h);renderer.clear();renderer.render(s,c)
  const ctx=canvas.getContext('2d')
  ctx.drawImage(el,0,el.height-h*pixel,w*pixel,h*pixel,0,0,canvas.width,canvas.height)
  renderer.setViewport(0,0,innerWidth,innerHeight)
 }
 return {navigate,get path(){return path},stats:strand.stats,tools,furnish,refreshShadow:land.refreshShadow,sway:b=>{walkSway=b},keys,a,inspect,season,pick,release,remove,bindTable,animate,render,rotate,resize,settle,
   get mode(){return mode},set mode(m){path=null;mode=m;keys.clear()},
   get busy(){return !!fly},get selected(){return selected?.o},get place(){return door(a)},
   hit:(x,y)=>canPick()?strand.aim(cam,x,y)?.o:null,quality:q=>{quality=q;resize()},
   resetLook(){manual();turn(0,.16,.46)},
   wind:f=>wind=f,spin:d=>spin+=d,saveOnLand:f=>saveFall=f
 }
}
