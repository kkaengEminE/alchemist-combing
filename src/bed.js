import * as T from 'three'
import {V,group,mesh,shade,pebGeo,mineral,pebColor,specimen,stoneRange,groundGeometry} from './objects.js'
import {shore,rng,layer,shape} from './model.js'
import {height,water,EDGE} from './coast.js'
import {strandImage,minSwitch} from './strandImage.js'
const {sin,cos,hypot,floor,abs,min,max}=Math
const dims={screw:[.161,.045],pet:[.197,.084],ring:[.142,.026],gear:[.164,.043],plate:[.208,.02],wood:[.309,.063],film:[.204,.041],wrapper:[.18,.062],rope:[.267,.047]}
const tile=2
const token=(x,z)=>floor(x/tile)*128+floor(z/tile)
const dummy=new T.Object3D()
const cast=new T.Raycaster(),tmp=V(),screen=new T.Vector2()
function place(e,temporary=false){
 const o=e.o,r=rng(o.seed+766),w=o.size
 e.h=w*(.52+r()*.28);e.d=w*(.74+r()*.23)
 // Deeper layers settle into the hollow. Bound the depth so a new pebble is
 // always visible and can be reached, even after many throws from one spot.
 e.y=height(o.z)+e.h*(o.infill?.16:.59)-w*(.34*(1-Math.exp(-o.depth*.83)))
 if(o.loose)e.y=height(o.z)+e.h*.94+(o.z<EDGE?.077:0)
 dummy.position.set(o.x,e.y,o.z)
 dummy.rotation.set(o.z<EDGE?-.094:0,o.yaw,(o.seed%41-20)*.013,'XYZ')
 dummy.scale.set(w,e.h,e.d);dummy.updateMatrix()
 e.matrix=temporary?dummy.matrix:dummy.matrix.clone()
 // Smaller rocks switch earlier. Stagger similar sizes independently of
 // mineral type, so there is no ring where a whole row changes at once.
 e.ratio=minSwitch+.34*min(1,max(0,(w-.034)/.1))+.095*r()
 e.model=shape(o.seed)/6+(w>.099?4:0)
 const c=e.color=pebColor(o.hue,o.seed).multiplyScalar(o.infill?.76:1)
 c.b=(Math.round(c.b*4096/5)*5+o.seed%5)/4096
}
export function bed(scene){
 const ground=group(scene),items=group(scene),outline=group(scene),tiles=new Map(),byId=new Map(),junk=[]
 const rock=mineral(0,0,false,true)
 const models=Array.from({length:8},(_,index)=>groundGeometry(index))
 const image=strandImage(scene,rock,models,place)
 const edge=new T.MeshBasicMaterial({color:0xffefae,side:T.BackSide,depthWrite:false})
 const shell=mesh(outline,pebGeo(0,2),edge)
 shell.castShadow=shell.receiveShadow=false;shell.renderOrder=2
 const ring=mesh(outline,new T.RingGeometry(.949,1,48),new T.MeshBasicMaterial({color:0xffe7a2,side:T.DoubleSide,transparent:true,opacity:.87}))
 ring.rotation.x=-Math.PI/2-.094;ring.castShadow=false
 const frustum=new T.Frustum(),projection=new T.Matrix4(),lastPos=V(1e5,1e5,1e5),lastQ=new T.Quaternion()
 const stats={surface:0,active:0,detail:0,draws:0,reach:0,triangles:0,radius:0,images:image.strips}
 // Fixed-size graphics buffers are reused across seasons and when walking.
 const banks=[]
 for(const [index,g] of models.entries()){
  const capacity=index<4?3200:1700
  const ratio=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
  g.setAttribute('switchRatio',ratio.setUsage(T.DynamicDrawUsage))
  const m=new T.InstancedMesh(g,rock,capacity)
  m.setColorAt(0,new T.Color());m.count=0;m.frustumCulled=false;m.receiveShadow=true
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage)
  banks.push(m);ground.add(m)
 }
 let oldAspect=null,last=null,active=[],near=[],seed='',inReach=[],dirty=true,previousQuality=null
 function replace(o,on){
  const e=byId.get(o.loose?o.id:'s'+o.slot)
  if(e?.bucket){
   if(o.loose){
    if(on)land(o)
    else {image.remove(e);e.bucket.es.splice(e.bucket.es.indexOf(e),1);byId.delete(o.id);dirty=true;highlight(null)}
    return
   }
   e.o=on?o:layer(o);e.matrix=null;e.w=e.o.size;dirty=true
   image.update(e);highlight(null)
  }else{
   const part=byId.get(o.id)
   if(part){part.item.visible=part.shadow.visible=part.on=on;highlight(null)}
   else if(on){if(o.kind==='stone')land({...o,loose:true});else addSingle(o)}
  }
 }
 function addSingle(o){
  let isRock=o.kind==='stone',w=isRock?o.size:dims[o.kind][0],h=isRock?w*.68:dims[o.kind][1]
  const item=specimen(o)
  const y=height(o.z)+(o.z<EDGE?.085:0)+h
  item.scale.setScalar(w);item.position.set(o.x,y,o.z)
  item.rotation.order='XYZ';item.rotation.y=o.yaw;item.rotation.x=o.z<EDGE?-.095:0
  if(o.drift||o.loose)item.traverse(p=>p.castShadow=false)
  items.add(item)
  const shadow=shade(items,o.x,y-h-.018,o.z,w*1.33,w*1.14,o.z<EDGE)
  let e={o,item,shadow,w,h,y,on:true}
  byId.set(o.id,e);junk.push(e)
  return e
 }
 function rebuild(s){
  const key=[s.seed,s.day].join('/')
  if(seed===key)return
  seed=key;dirty=true
  items.clear();tiles.clear();byId.clear();junk.length=0;active=[];highlight(null)
  const surface=[]
  let packed=0
  for(const o of shore(s)){
   if(o.kind!=='stone'){addSingle(o);continue}
   if(o.loose){surface.push(land(o,true));continue}
   packed++
   const k=token(o.x,o.z)
   let bucket=tiles.get(k)
   if(!bucket){
    bucket={x:tile*(floor(o.x/tile)+.5),z:tile*(floor(o.z/tile)+.5),es:[]}
    tiles.set(k,bucket)
   }
   const e={o,bucket,w:o.size}
   bucket.es.push(e);byId.set('s'+o.slot,e);surface.push(e)
  }
  stats.surface=packed
  image.rebuild(surface)
 }
 function refresh(cam,quality){
  const a=cam.position,range=quality?5.88:4.41
  stoneRange.value=range;stats.radius=range
  projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  frustum.setFromProjectionMatrix(projection)
  stats.imageDraws=image.frame(frustum,cam,range)
  // Bank membership is cached between short steps. Keep enough extra
  // candidates that the GPU can select the right representation every frame.
  const buffer=.20
  if(!dirty&&oldAspect===cam.aspect&&previousQuality===quality&&lastPos.distanceToSquared(a)<.036&&1-Math.abs(cam.quaternion.dot(lastQ))<.00102)return
  oldAspect=cam.aspect;previousQuality=quality;dirty=false;lastPos.copy(a);lastQ.copy(cam.quaternion)
  const cells=[]
  stats.active=stats.detail=stats.draws=stats.triangles=0
  for(const m of banks)m.count=0
  for(const b of tiles.values()){
   if((a.x-b.x)**2+(a.z-b.z)**2<(range+buffer+1.42)**2)cells.push(b)
  }
  // Geometry and colour matrices are allocated only inside the active belt.
  for(const old of active)if(!cells.includes(old))for(const e of old.es)e.matrix=e.color=e.geometry=null
  active=cells;near=[]
  for(const b of cells)for(const e of b.es){
   const {x,z}=e.o,d=(x-a.x)**2+(z-a.z)**2
   if(d>(range*e.ratio+buffer)**2)continue
   let visible=true
   for(let j=0;j<4;j++){
    let p=frustum.planes[j]
    if(p.normal.x*x+p.normal.y*height(z)+p.normal.z*z+p.constant<-(.42+.106*Math.sqrt(d))){visible=false;break}
   }
   if(!visible)continue
   if(!e.matrix)place(e)
   const m=banks[e.model]
   m.geometry.attributes.switchRatio.setX(m.count,e.ratio)
   e.geometry=m.geometry
   m.setMatrixAt(m.count,e.matrix);m.setColorAt(m.count,e.color);m.count++
   if(d<6.02)near.push(e)
   if(e.model>=4)stats.detail++
  }
  for(const m of banks){
   m.visible=!!m.count
   if(!m.visible)continue
   for(const attribute of [m.instanceColor,m.instanceMatrix,m.geometry.attributes.switchRatio]){
    attribute.clearUpdateRanges();attribute.addUpdateRange(0,m.count*attribute.itemSize);attribute.needsUpdate=true
   }
   stats.active+=m.count;stats.draws++;stats.triangles+=m.count*m.geometry.index.count/3
  }
  stats.reach=near.length
 }
 function highlight(e){
  if(e!==last){
   last=e;outline.visible=!!e
   if(!e)return
   shell.visible=!!e.bucket;ring.visible=!shell.visible
   if(e.bucket){
    shell.geometry=e.geometry
    e.matrix.decompose(shell.position,shell.quaternion,shell.scale)
    shell.scale.multiplyScalar(1.087)
   }
  }
  if(e&&!e.bucket){
   ring.position.copy(e.item.position);ring.scale.setScalar(1.17*e.w)
  }
 }
 outline.visible=false
 function frame(t,cam,quality){
  const a=cam.position
  refresh(cam,quality);inReach=[]
  for(const e of junk){
   const {o,item,shadow}=e
   if(!e.on)continue
   let dist=(o.x-a.x)**2+(o.z-a.z)**2
   item.visible=shadow.visible=dist<520
   if(!item.visible)continue
   if(o.drift){
    const phase=t*.79+o.yaw
    const x=o.x+sin(phase*.67)*.28,z=o.z+.29*sin(phase),wave=water(x,z,t)
    const bob=max(height(z)+.056,wave)
    item.position.set(x,bob+e.h*.84,z)
    item.rotation.y=o.yaw+.185*cos(phase);item.rotation.x=-.11+.105*sin(phase*1.8)
    shadow.position.set(x,height(z)+.049,z)
   }
   if(dist<6.12)inReach.push(e)
  }
 }
 function aim(cam,x=innerWidth/2,y=innerHeight/2){
  screen.set(2*x/innerWidth-1,1-2*y/innerHeight)
  cast.setFromCamera(screen,cam)
  const {origin,direction:d}=cast.ray
  if(d.y>-.39)return null
  // Intersect the meshes for debris first, including the hole in a ring.
  let target=null,best=Infinity
  for(const e of inReach){
   const p=e.item.position
   e.item.updateWorldMatrix(true,true)
   if(cast.ray.distanceSqToPoint(p)>e.w*e.w*1.89)continue
   const hit=cast.intersectObject(e.item,true)[0]
   if(hit&&hit.distance<best){target=e;best=hit.distance}
  }
  // Broad phase in the plane of the strand, then test against the visible LOD.
  const t=(height(origin.z)-origin.y)/(d.y-.095*d.z)
  const x0=origin.x+d.x*t,z0=origin.z+d.z*t
  let close=null,score=.029
  for(const e of near){
   let {o,w}=e
   if((o.x-origin.x)**2+(o.z-origin.z)**2>4.84)continue
   if(abs(o.x-x0)>.5||abs(o.z-z0)>.5)continue
   tmp.set(o.x,e.y,o.z)
   let miss=cast.ray.distanceSqToPoint(tmp)
   // At most a finger-width of assistance over a narrow crack in the bed.
   // Any direct triangle intersection still wins over every near miss.
   const edgeGap=Math.sqrt(miss)-.82*w
   if(edgeGap<score){score=edgeGap;close=e}
   if(miss>w*w*1.48)continue
   const proxy=e.bucket.proxy??=new T.Mesh(e.geometry,rock)
   proxy.geometry=e.geometry
   proxy.matrixWorld.copy(e.matrix)
   let hit=cast.intersectObject(proxy,false)[0]
   if(hit&&hit.distance<best){target=e;best=hit.distance}

  }
  return target||close
 }
 function land(o,defer=false){
  // Gravel throws join the same low-cost batches. Repeated short throws
  // never accumulate individually drawn high-resolution handheld models.
  const k=token(o.x,o.z)
  let bucket=tiles.get(k)
  if(!bucket){
   bucket={x:tile*(floor(o.x/tile)+.5),z:tile*(floor(o.z/tile)+.5),es:[]}
   tiles.set(k,bucket)
  }
  const e={o,bucket,w:o.size}
  bucket.es.push(e);byId.set(o.id,e);dirty=true
  if(!defer)image.add(e)
  return e
 }
 return {stats,rebuild,show:replace,aim,highlight,frame,land}
}
