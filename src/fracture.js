import * as T from 'three'
import {V,group,mesh,mat,pebGeo} from './objects.js'
import {shape} from './model.js'

// Cut the same non-indexed mesh used on the bench. Each intersected
// triangle contributes one edge to both exposed faces.
export function splitStone(root,o,surface,scale){
 const geometry=pebGeo(shape(o.seed),9)
 const pos=geometry.attributes.position
 const shards=[],seam=[]
 // Offset slightly so the cut never runs along a row of vertices.
 const sideDistance=p=>p.x+.105*p.z-.013
 for(const side of [-1,1]){
  const shell=[],face=[]
  function tri(buffer,a,b,c){buffer.push(...a.toArray(),...b.toArray(),...c.toArray())}
  for(let i=0;i<pos.count;i+=3){
   const inside=[],ends=[]
   for(let j=0;j<3;j++){
    const a=V().fromBufferAttribute(pos,i+j),b=V().fromBufferAttribute(pos,i+(j+1)%3)
    const da=sideDistance(a)*side,db=sideDistance(b)*side
    if(da>=0)inside.push(a)
    if((da<0)!==(db<0)){
     const edge=a.lerp(b,da/(da-db))
     inside.push(edge);ends.push(edge)
    }
   }
   for(let j=2;j<inside.length;j++)tri(shell,inside[0],inside[j-1],inside[j])
   if(ends.length===2){
    tri(face,V(.013,0,0),ends[0],ends[1])
    if(side===1)seam.push(...ends)
   }
  }
  const piece=group(root)
  piece.scale.copy(scale);piece.visible=false
  for(const data of [shell,face]){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
   if(data===shell)geo.setAttribute('normal',geo.attributes.position.clone())
   else geo.computeVertexNormals()
   mesh(piece,geo,data===shell?surface:new T.MeshStandardMaterial({color:0xbaa390,side:T.DoubleSide,roughness:.92}))
  }
  shards.push(piece)
 }
 const cracks=new T.LineSegments(new T.BufferGeometry().setFromPoints(seam),new T.LineBasicMaterial({color:0xffe08a}))
 cracks.scale.copy(scale).multiplyScalar(1.012)
 cracks.visible=false;root.add(cracks)
 return {
  breakAt(count,t){
   if(count<3){
    cracks.visible=count>0
    cracks.geometry.setDrawRange(0,Math.floor(seam.length*(count===1?.62:1)/2)*2)
    cracks.material.color.set(count===1?0xffda7b:0x342318)
    return
   }
   cracks.visible=false
   const f=1-(1-t)**3
   shards.forEach((piece,i)=>{
    const sign=i?1:-1
    piece.visible=true
    piece.position.set(sign*f*.585,Math.sin(t*Math.PI)*.19-f*.028,0)
    piece.rotation.z=-sign*.92*f
   })
  },
  dispose(){
   for(const piece of shards){
    piece.children[0].geometry.dispose()
    piece.children[1].geometry.dispose();piece.children[1].material.dispose()
   }
   cracks.geometry.dispose();cracks.material.dispose()
  }
 }
}
