// Render the normal beach and a mesh-only reference with the same camera.
// The reference and the readback exist only in this test, never in the game.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const entry=`
import * as T from 'three'
import {loadMaps,groundGeometry,stoneRange,mineral} from './src/objects.js'
import {reset} from './src/model.js'
import {height} from './src/coast.js'
import {beachScene} from './src/land.js'
import {bed} from './src/bed.js'
const w=960,h=800
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(w,h);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const c=document.createElement('canvas')
c.width=w;c.height=h
const ctx=c.getContext('2d',{willReadFrequently:true})
const cam=new T.PerspectiveCamera(62,w/h,.024,220)
async function run(){
 await loadMaps(renderer)
 const land=beachScene(),s=land.s,strand=bed(s)
 strand.rebuild(reset(404))
 const layer=s.children.filter(m=>m.isInstancedMesh&&m.geometry.attributes.modelLayer)
 const groups=s.children.filter(m=>m.isGroup&&m.children.some(a=>a.isInstancedMesh))
 const items=layer.reduce((n,m)=>n+m.count,0)
 // Build a local reference using the exact same fixed transforms and tints.
 const material=mineral(0,0,false,true)
 const models=Array.from({length:8},(_,i)=>{
  const g=groundGeometry(i),max=7600
  g.setAttribute('switchRatio',new T.InstancedBufferAttribute(new Float32Array(max).fill(1),1))
  const m=new T.InstancedMesh(g,material,max)
  m.frustumCulled=false;m.receiveShadow=true;m.count=0
  s.add(m)
  return m
 })
 const matrix=new T.Matrix4(),col=new T.Color()
 for(const m of layer){
  for(let i=0;i<m.count;i++){
   m.getMatrixAt(i,matrix)
   const e=matrix.elements
   if(Math.abs(e[12])>14)continue
   const q=models[m.geometry.attributes.modelLayer.getX(i)]
   m.getColorAt(i,col)
   q.setMatrixAt(q.count,matrix);q.setColorAt(q.count,col);q.count++
   if(q.count>q.instanceMatrix.count)throw Error('Reference overflow')
  }
 }
 const results=[],screens={}
 const render=()=>{
  renderer.render(s,cam)
  ctx.drawImage(renderer.domElement,0,0)
  return ctx.getImageData(0,0,w,h).data
 }
 for(const quality of [1,0]){
  const summary={quality,frames:0,avg:0,worst:0,outliers:0,near:0}
  const views=Array.from({length:13},(_,i)=>[3.44-i*.33,2.36,Math.PI/2,.395])
  views.push([-.6,4.5,-1.14,.4],[1.65,6.4,.025,.46],[1.6,1,3.14,.37])
  for(const [x,z,yaw,pitch] of views){
   cam.position.set(x,1.44+height(z),z)
   cam.rotation.set(-pitch,yaw,0,'YXZ');cam.updateMatrixWorld()
   land.frame(4,x,0,false,z)
   for(const m of models)m.visible=false
   for(const g of groups)g.visible=true
   strand.frame(4,cam,quality)
   const actual=render()
   if(summary.frames===3&&quality)screens.game=c.toDataURL('image/png')
   for(const group of groups)group.visible=false
   for(const m of layer)m.visible=false
   for(const m of models)m.visible=!!m.count
   stoneRange.value=15
   const ref=render()
   if(summary.frames===3&&quality)screens.mesh=c.toDataURL('image/png')
   // Trace the ray to the sloping beach. Exclude sky and distant scenery
   // beyond the mesh reference, and score the pickup area separately.
   const inv=new T.Matrix4().extractRotation(cam.matrixWorld)
   const ray=new T.Vector3()
   let sum=0,n=0,large=0,close=0
   for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2){
    ray.set((2*i/w-1)*cam.aspect,1-2*j/h,-1/Math.tan(cam.fov*Math.PI/360)).applyMatrix4(inv)
    const d=Math.hypot(ray.x,ray.z)*1.35/(.095*ray.z-ray.y)
    if(d<0||d>9)continue
    const k=(j*w+i)*4
    const delta=(Math.abs(actual[k]-ref[k])+Math.abs(actual[k+1]-ref[k+1])+Math.abs(actual[k+2]-ref[k+2]))/3
    if(d<2.2){if(delta>8)close++;continue}
    n++;sum+=delta;if(delta>35)large++
   }
   summary.frames++
   summary.avg+=sum/n
   summary.worst=Math.max(summary.worst,sum/n)
   summary.outliers=Math.max(summary.outliers,large/n)
   summary.near+=close
  }
  summary.avg/=summary.frames
  results.push(summary)
 }
 return {results,screens,items}
}
window.checkTransition=run`
const js=await build({stdin:{contents:entry,resolveDir:process.cwd()},format:'iife',bundle:true,write:false,loader:{'.glb':'dataurl','.jpg':'dataurl'}})
const b=await chromium.launch({channel:'chromium',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[]
try{
 const p=await b.newPage()
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
 await p.addScriptTag({content:js.outputFiles[0].text})
 const {results,screens,items}=await p.evaluate(()=>window.checkTransition())
 mkdirSync('shots',{recursive:true})
 for(const [key,img] of Object.entries(screens))writeFileSync('shots/transition-'+key+'.png',Buffer.from(img.split(',')[1],'base64'))
 console.log('Images:',items,results)
 assert.deepEqual(errors,[])
 assert.equal(items,38629)
 for(const r of results){
  assert.ok(r.worst<5&&r.outliers<.04,'Visible disagreement with the reference')
  assert.ok(r.near<80,'The pickup area must stay in fixed 3D')
 }
}finally{if(errors.length)console.error(errors[0]);await b.close()}
