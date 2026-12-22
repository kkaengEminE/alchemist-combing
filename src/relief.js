// Orthographic depth images of the actual indexed stone silhouettes. Each
// layer in the texture array is one model. R stores premultiplied signed
// front depth, G stores coverage. This has no dependence on the beach seed,
// time, lighting, screen size or player position.
export const AZ=32, EL=11, SIDE=56, SPAN=2.44, STEP=1/6, HORIZON=3
const W=AZ*SIDE,H=EL*SIDE
const n=SIDE*2 // 2x2 supersampling keeps oblique silhouettes from crawling.
export function bakeRelief(models){
 const pixels=new Uint8Array(W*H*2*models.length)
 const depth=new Uint8Array(n*n)
 for(let layer=0;layer<models.length;layer++){
  const {positions,indices}=models[layer]
  const v=new Float32Array(positions.length)
  for(let row=0;row<EL;row++)for(let col=0;col<AZ;col++){
   const theta=col*2*Math.PI/AZ,phi=(row-HORIZON)*STEP
   const c=Math.cos(theta),s=Math.sin(theta),u=Math.sin(phi),h=Math.cos(phi)
   for(let k=0;k<v.length;k+=3){
    const x=positions[k],y=positions[k+1],z=positions[k+2],forward=x*s+z*c
    v[k]=(x*c-z*s)*n/SPAN+n*.5-.5
    v[k+1]=(y*h-u*forward)*n/SPAN+n*.5-.5
    v[k+2]=(y*u+h*forward)*255/SPAN+127.5
   }
   depth.fill(0)
   for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,d=indices[i+2]*3
    const x=v[a],y=v[a+1],z=v[a+2]
    const bx=v[b]-x,by=v[b+1]-y,dx=v[d]-x,dy=v[d+1]-y
    const area=bx*dy-by*dx
    if(area<=1e-6)continue
    const x0=Math.max(0,Math.ceil(Math.min(x,v[b],v[d])))
    const x1=Math.min(n-1,Math.floor(Math.max(x,v[b],v[d])))
    const y0=Math.max(0,Math.ceil(Math.min(y,v[b+1],v[d+1])))
    const y1=Math.min(n-1,Math.floor(Math.max(y,v[b+1],v[d+1])))
    const db=(v[b+2]-z)/area,dd=(v[d+2]-z)/area
    for(let j=y0;j<=y1;j++){
     let t=(x0-x)*dy-(j-y)*dx,r=(j-y)*bx-(x0-x)*by
     for(let k=j*n+x0,end=j*n+x1;k<=end;k++,t+=dy,r-=by){
      if(t<-.00001||r<-.00001||t+r>area+.00001)continue
      depth[k]=Math.max(depth[k],z+t*db+r*dd+.5)
     }
    }
   }
   for(let y=0;y<SIDE;y++){
    let at=((layer*H+row*SIDE+y)*W+col*SIDE)*2
    for(let i=2*y*n,stop=i+n;i<stop;i+=2){
     const a=depth[i],b=depth[i+1],c=depth[i+n],d=depth[i+n+1]
     pixels[at++]=(a+b+c+d+2)>>2
     pixels[at++]=Math.round(((a>0)+(b>0)+(c>0)+(d>0))*63.75)
    }
   }
  }
 }
 return {pixels,width:W,height:H,layers:models.length}
}
