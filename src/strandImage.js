// One reusable atlas of depth images for the whole coast. The static image
// strips keep only transforms, tint, shape and a size-dependent handoff.
// A stone never moves, scales or changes shape as the player moves.
import * as T from 'three'
import {HALF} from './coast.js'
import {AZ,EL,SPAN,STEP,HORIZON,SIDE,bakeRelief} from './relief.js'

export const minSwitch=.565
const strips=6,width=HALF*2/strips
const stripAt=x=>Math.min(strips-1,Math.max(0,Math.floor((x+HALF)/width)))

function reliefMaterial(rock,models){
 const raw=models.map(g=>({positions:g.attributes.position.array,indices:g.index.array}))
 const {pixels,width,height,layers}=bakeRelief(raw)
 const atlas=new T.DataArrayTexture(pixels,width,height,layers)
 atlas.format=T.RGFormat
 atlas.minFilter=T.LinearMipmapLinearFilter
 atlas.magFilter=T.LinearFilter
 atlas.generateMipmaps=true
 atlas.needsUpdate=true
 const mat=rock.clone()
 mat.defines.PEBBLE_CARD=1
 mat.alphaToCoverage=true
 mat.onBeforeCompile=(s,renderer)=>{
  // Some browsers cannot allocate a multisampled default framebuffer.
  if(!renderer.getContext().getContextAttributes()?.antialias)s.defines.CARD_BINARY=1
  rock.onBeforeCompile(s)
  s.uniforms.relief={value:atlas}
  // Orient the quad in unscaled object space. Even an oblong, tilted pebble
  // therefore keeps its projected width and height at grazing angles.
  const shared=`
   flat varying vec4 cardView;
   flat varying mat3 cardNormal;
   flat varying vec3 cardCell;
   flat varying vec2 cardMix;
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    flat varying vec4 cardShadowEye;
   #endif
  `
  s.vertexShader=shared+s.vertexShader.replace('void main() {',`
   attribute float modelLayer;
   void main() {
    if (distance(instanceMatrix[3].xz,cameraPosition.xz)<switchRatio*endRange) {
     gl_Position=vec4(2.,2.,2.,1.);return;
    }
   `).replace('localP=position;',`
    mat3 axes=mat3(instanceMatrix);
    vec4 clip=projectionMatrix*modelViewMatrix*instanceMatrix[3];
    float pad=1.25*length(axes[0]);
    if(any(greaterThan(abs(clip.xy),clip.ww+pad*(1.+vec2(projectionMatrix[0].x,projectionMatrix[1].y))))){
     gl_Position=vec4(2.,2.,2.,1.);return;
    }
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
     cardShadowEye=directionalShadowMatrix[0]*vec4(cameraPosition,1.);
    #endif
    vec3 invSize=1./vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
    vec3 cam=(cameraPosition-instanceMatrix[3].xyz)*axes*invSize;
    vec3 eye=normalize(cam);
    vec3 right=normalize(vec3(eye.z,0.,-eye.x));
    vec3 up=cross(eye,right);
    cardView=vec4(eye,length(cam));
    cardNormal=normalMatrix*mat3(axes[0]*invSize.x,axes[1]*invSize.y,axes[2]*invSize.z);
    transformedNormal=normalize(cardNormal*eye);
    vec2 cell=vec2(fract(atan(eye.x,eye.z)*0.1591549431)*${AZ}.,
                   clamp(asin(eye.y)*${1/STEP}.+${HORIZON}.,0.,${EL-1}.));
    cardCell=vec3(floor(cell),modelLayer);
    cardMix=fract(cell);
    transformed=(right*position.x+up*position.y)*${SPAN};
    localP=transformed;
   `)
  // Interpolate neighbouring views, including across the azimuth wrap.
  // Restore the surface depth for occlusion against water, junk and other
  // stones. The same mineral shader lights the images and the real meshes.
  s.fragmentShader=shared+`
   uniform highp sampler2DArray relief;
   uniform mat4 projectionMatrix;
   vec2 imageAt(vec2 cell,vec2 uv,float lod) {
    return textureLod(relief,vec3((cell+uv)/vec2(${AZ}.,${EL}.),cardCell.z),lod).rg;
   }
  `+s.fragmentShader.replace('vec3 p=localP;',`
    vec3 eye=cardView.xyz;
    vec3 right=normalize(vec3(eye.z,0.,-eye.x));
    vec2 uv=vec2(dot(localP,right),dot(localP,cross(eye,right)))/${SPAN}+.5;
    // Restrict mip filtering to the padded interior of a single view.
    // Sample footprints are evaluated before the silhouette discard.
    vec2 dx=dFdx(uv)*${SIDE}.,dy=dFdy(uv)*${SIDE}.;
    float lod=clamp(.5*log2(max(dot(dx,dx),dot(dy,dy)))-.32,0.,2.);
    lod*=smoothstep(5.8,11.,length(vViewPosition));
    vec2 a=cardCell.xy;
    vec2 b=vec2(mod(a.x+1.,${AZ}.),min(a.y+1.,${EL-1}.));
    vec2 sampleRG=mix(mix(imageAt(a,uv,lod),imageAt(vec2(b.x,a.y),uv,lod),cardMix.x),
                      mix(imageAt(vec2(a.x,b.y),uv,lod),imageAt(b,uv,lod),cardMix.x),cardMix.y);
    #if defined(ALPHA_TO_COVERAGE) && !defined(CARD_BINARY)
     if(sampleRG.g<.08)discard;
    #else
     if(sampleRG.g<.5)discard;
    #endif
    diffuseColor.a=smoothstep(.08,.92,sampleRG.g);
    float reliefZ=(sampleRG.r/sampleRG.g-.5)*${SPAN};
    vec3 p=localP*(1.-reliefZ/cardView.w)+eye*reliefZ;
    gl_FragDepth=gl_FragCoord.z+.5*projectionMatrix[3].z*gl_FragCoord.w*reliefZ/(cardView.w-reliefZ);
   `).replace('#include <normal_fragment_begin>',
    T.ShaderChunk.normal_fragment_begin.replace('normalize( vNormal )','normalize(cardNormal*p)'))
    .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace(
      'vDirectionalShadowCoord[ i ]','mix(vDirectionalShadowCoord[ i ],cardShadowEye,reliefZ/cardView.w)'))
 }
 return mat
}
export function strandImage(parent,rock,models,place){
 const material=reliefMaterial(rock,models)
 const parts=Array.from({length:strips},(_,i)=>{
  const left=i*width-HALF
  const bounds=new T.Box3(new T.Vector3(left-.32,-.26,-.73),new T.Vector3(left+width+.32,1.28,8.49))
  return {entries:[],cards:null,bounds}
 })
 const corner=new T.Vector3()
 // Skip even the image batches when all four view rays meet the lowest
 // possible beach surface inside the fully 3D disk.
 function closeView(cam,range){
  const h=cam.position.y+.26,rad=range*minSwitch-.22
  const v=Math.tan(cam.fov*Math.PI/360)/cam.zoom
  for(let i=0;i<4;i++){
   corner.set((i&1?1:-1)*cam.aspect*v,(i&2?1:-1)*v,-1).applyQuaternion(cam.quaternion)
   if(corner.y>=0||h*Math.hypot(corner.x,corner.z)>=-corner.y*rad)return false
  }
  return true
 }
 function frame(frustum,cam,range){
  let draws=0
  const close=closeView(cam,range)
  for(const p of parts){
   p.cards.visible=!close&&frustum.intersectsBox(p.bounds)
   if(p.cards.visible)draws++
  }
  return draws
 }
 function make(part,capacity){
  const g=new T.PlaneGeometry(1,1)
  for(const name of ['switchRatio','modelLayer'])g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(capacity),1))
  const m=new T.InstancedMesh(g,material,capacity)
  m.frustumCulled=false;m.receiveShadow=true;m.count=0
  const old=part.cards
  if(old){old.removeFromParent();old.geometry.dispose();old.dispose()}
  parent.add(m)
  part.cards=m
 }
 function write(e){
  const m=e.strip.cards,i=e.card
  if(e.o.loose)e.strip.bounds.max.z=Math.max(e.strip.bounds.max.z,e.o.z+.32)
  const temporary=!e.matrix
  if(temporary)place(e,true)
  m.setMatrixAt(i,e.matrix);m.setColorAt(i,e.color)
  if(temporary)e.matrix=e.color=null
  m.geometry.attributes.switchRatio.setX(i,e.ratio)
  m.geometry.attributes.modelLayer.setX(i,e.model)
 }
 function flush(part,offset=0,count=part.entries.length){
  const m=part.cards
  m.count=part.entries.length
  for(const a of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.switchRatio,m.geometry.attributes.modelLayer]){
   if(!a||!count)continue
   a.addUpdateRange(offset*a.itemSize,count*a.itemSize);a.needsUpdate=true
  }
 }
 function fill(part){
  if(!part.cards||part.cards.instanceMatrix.count<part.entries.length)
   make(part,part.entries.length+128)
  for(const e of part.entries)write(e)
  flush(part)
 }
 function add(e,defer=false){
  const p=e.strip=parts[stripAt(e.o.x)]
  e.card=p.entries.push(e)-1
  if(defer)return
  if(!p.cards||p.cards.instanceMatrix.count<=e.card)fill(p)
  else {write(e);flush(p,e.card,1)}
 }
 function remove(e){
  const p=e.strip,last=p.entries.pop()
  if(e!==last){
   last.card=e.card;p.entries[e.card]=last;write(last)
  }
  flush(p,e.card,Number(last!==e))
 }
 function rebuild(entries){
  for(const p of parts){p.entries.length=0;p.bounds.max.z=8.49}
  for(const e of entries)add(e,true)
  for(const p of parts){
   fill(p)
  }
 }
 function update(e){write(e);flush(e.strip,e.card,1)}
 return {rebuild,update,add,remove,strips,frame}
}
