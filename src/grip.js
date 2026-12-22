import * as T from 'three'

// Subdivide the skinned hand while sharing each geometric seam's control points.
// UVs stay on their original islands. The four strongest joint weights are retained.
export function smoothHand(g){
 const {position:pos,uv,skinWeight:weight,skinIndex:bone}=g.attributes
 const weld=new Map(),points=[],ids=[],edgeMap=new Map(),index=[],tex=[],source=[]
 for(let i=0;i<pos.count;i++){
  const v=new T.Vector3().fromBufferAttribute(pos,i)
  const key=v.toArray().map(c=>Math.round(c*1e6)).join(',')
  if(!weld.has(key)){
   weld.set(key,points.length)
   const joints=[]
   for(let j=0;j<4;j++)if(weight.getComponent(i,j)>0)joints.push([bone.getComponent(i,j),weight.getComponent(i,j)])
   points.push({v,joints,adj:new Set()})
  }
  ids.push(weld.get(key));tex.push(uv.getX(i),uv.getY(i))
 }
 const edges=new Map()
 function edge(a,b,opposite){
  const i=ids[a],j=ids[b]
  const key=Math.min(i,j)*65536+Math.max(i,j)
  if(!edgeMap.has(key))edgeMap.set(key,{i,j,opp:[]})
  const e=edgeMap.get(key);e.opp.push(ids[opposite])
  points[i].adj.add(j);points[j].adj.add(i)
  const texKey=Math.min(a,b)*65536+Math.max(a,b)
  if(edges.has(texKey))return edges.get(texKey)
  const id=ids.length
  edges.set(texKey,id);ids.push(e)
  tex.push((uv.getX(a)+uv.getX(b))*.5,(uv.getY(a)+uv.getY(b))*.5)
  return id
 }
 const tri=g.index.array
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i],b=tri[i+1],c=tri[i+2],x=edge(a,b,c),y=edge(b,c,a),z=edge(c,a,b)
  index.push(a,x,z,b,y,x,c,z,y,x,y,z)
 }
 function mix(parts){
  let p=new T.Vector3(),weights=new Map()
  for(let [i,w] of parts){
   p.addScaledVector(points[i].v,w)
   for(let [k,v] of points[i].joints)weights.set(k,(weights.get(k)||0)+v*w)
  }
  let influences=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4)
  while(influences.length<4)influences.push([0,0])
  const sum=influences.reduce((acc,pair)=>acc+pair[1],0)
  return {p,normal:new T.Vector3(),bones:influences.map(e=>e[0]),weights:influences.map(e=>e[1]/sum)}
 }
 for(let [i,p] of points.entries()){
  let n=p.adj.size,k=n>2?.285:0
  p.result=mix([[i,1-k],...[...p.adj].map(j=>[j,k/n])])
 }
 for(let e of edgeMap.values()){
  let k=e.opp.length===2?.125:0
  e.result=mix([[e.i,.5-k],[e.j,.5-k],...e.opp.map(i=>[i,k])])
 }
 const positions=[],indices=[],weights=[]
 for(let i of ids){
  let v=(typeof i==='number'?points[i]:i).result
  source.push(v);positions.push(v.p.x,v.p.y,v.p.z);indices.push(...v.bones);weights.push(...v.weights)
 }
 let a=new T.Vector3(),b=new T.Vector3()
 for(let i=0;i<index.length;i+=3){
  let v=source[index[i]],u=source[index[i+1]],w=source[index[i+2]]
  a.subVectors(u.p,v.p).cross(b.subVectors(w.p,v.p))
  v.normal.add(a);u.normal.add(a);w.normal.add(a)
 }
 let out=new T.BufferGeometry()
 out.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 out.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 out.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 out.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 out.setAttribute('normal',new T.Float32BufferAttribute(source.flatMap(p=>p.normal.normalize().toArray()),3))
 out.setIndex(index)
 return out
}

// Determine contact along each finger using the real skinned surface in pebble space.
// Sample rest positions before subdivision for speed. Stone coordinates have radius ~1.
export function fitGrip(hand,coarse,pose,base){
 const digits=['Thumb','Index','Middle','Ring']
 const probes=digits.map(()=>[])
 const skin=coarse.attributes
 for(let i=0;i<skin.position.count;i++){
  const id=skin.skinIndex.getX(i),name=hand.skeleton.bones[id].name.split('_')
  if(digits.includes(name[0])&&['Intermediate','Distal','Proximal'].includes(name[1])){
   probes[digits.indexOf(name[0])].push(i)
  }
 }
 const sign=[-1,1,1,1]
 const range=[[-14,8],[-7,20],[-8,23],[-11,12]]
 const local=new T.Vector3(),posed=new T.Vector3(),pt=new T.Vector3()
 const matrices=hand.skeleton.bones.map(()=>new T.Matrix4()),transform=new T.Matrix4()
 const q=new T.Vector3(),warp=new T.Vector3()
 function distance(p,coef){
  const d=p.length()
  if(d>1.51)return d
  // Invert the smooth radial deformation used by pebGeo for a closer contact test.
  q.copy(p).normalize()
  for(let step=0;step<2;step++){
   warp.set(.11*q.y*q.z,.06*q.x,.10*q.x*q.y)
   q.subVectors(p,warp).normalize()
  }
  const {x,y,z}=q
  const r=1+.084*Math.cos(x*coef[0]+z*1.6)*Math.sin(y*coef[1]+.6)+.055*Math.sin(z*coef[2]+x*2)
  return p.distanceTo(warp)/r
 }
 function gap(j,coef){
  let shortest=Infinity
  for(let i of probes[j]){
   local.fromBufferAttribute(skin.position,i);posed.set(0,0,0)
   for(let k=0;k<4;k++){
    const w=skin.skinWeight.getComponent(i,k)
    if(w>0)posed.addScaledVector(pt.copy(local).applyMatrix4(matrices[skin.skinIndex.getComponent(i,k)]),w)
   }
   if(posed.lengthSq()<2.4)shortest=Math.min(shortest,distance(posed,coef))
  }
  return shortest
 }
 return (stone,coef)=>{
  const out=Object.fromEntries(Object.entries(base).map(([n,angles])=>[n,angles.slice()]))
  stone.updateWorldMatrix(true,false)
  transform.copy(stone.matrixWorld).invert()
  const bounds=range.map(v=>v.slice()),skeleton=hand.skeleton
  for(let step=0;step<7;step++){
   for(let [j,name] of digits.entries()){
    let v=(bounds[j][0]+bounds[j][1])*.5
    out[name][j===0?1:0]=base[name][j===0?1:0]+v*sign[j]
   }
   pose(1,out)
   hand.parent.updateWorldMatrix(true,true)
   for(let j=0;j<matrices.length;j++){
    matrices[j].multiplyMatrices(transform,skeleton.bones[j].matrixWorld).multiply(skeleton.boneInverses[j])
   }
   for(let j=0;j<digits.length;j++){
    let dest=gap(j,coef)>(j===3?1.022:.984)?0:1
    bounds[j][dest]=(bounds[j][0]+bounds[j][1])*.5
   }
  }
  return out
 }
}
