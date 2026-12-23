// The water shader, feet, props and thrown pebbles share these metres.
export const HALF=36, EDGE=8.16, ROAD=10.65, LAB=30, SHIFT=10, STORE=-9, COLLECTOR=2, TOOLS=9
export const height=z=>Math.min(z,EDGE)*.095
export const water=(x,z,t)=>.018+.056*Math.sin(t*1.08+x*.41)+.027*Math.sin(z*2.05-t*1.728+.45*Math.sin(x*1.48+.36*t))+.012*Math.sin(x*4+z*6-t*2)
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x))
export const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
export const trail=[[24.8,13.2],[24.8,14.6],[25.7,16.4],[28.66,18.5],[LAB,20.4],[LAB,22.75],[LAB,24.46],[LAB,16.2+SHIFT]]
export const lamps=[-33,-23,-15,-3,3.5,14,24,33]
export const shops={shop:STORE,collector:COLLECTOR,tools:TOOLS}
export function trailX(z){
 const i=trail.findIndex(p=>p[1]>=z)
 if(i===0)return trail[0][0]
 if(i<0)return LAB
 const [x0,z0]=trail[i-1],[x1,z1]=trail[i]
 return x0+(x1-x0)*(z-z0)/(z1-z0)
}
export function open(x,z){
 if(Math.abs(x)>HALF-.10||z<-.24||z>18.9+SHIFT)return false
 if(z<=13.2)return z<=12.48||(Math.abs(x-STORE)>3.33&&Math.abs(x-COLLECTOR)>2.91&&Math.abs(x-TOOLS)>2.91)
 if(z<13.2+SHIFT)return Math.abs(x-trailX(z))<=1.38
 const dx=Math.abs(x-LAB)
 if(z<13.99+SHIFT)return dx<1.3
 return dx<=2.72&&(z<=17.54+SHIFT||dx>=2.22)
}
export function door(a){
 if(a.z>15.28+SHIFT&&Math.abs(a.x-LAB)<2.7)return 'desk'
 if(a.z>10.55&&a.z<=13.2)for(const [name,x] of Object.entries(shops)){
  if(Math.abs(a.x-x)<(name==='shop'?3.67:2.99))return name
 }
 return ''
}
export function landing(o,yaw,pitch,charge){
 // A relaxed underhand throw. At full wind-up the wrist adds loft.
 const speed=2.75+10.8*charge,tilt=clamp(.24+.225*charge-pitch,-1.35,1.31)
 const horiz=speed*Math.cos(tilt)
 return {x:o.x,y:o.y,z:o.z,vx:-Math.sin(yaw)*horiz,vy:speed*Math.sin(tilt),vz:-Math.cos(yaw)*horiz,
  hits:0,age:0,spin:4+16*charge,roll:0}
}
export function advance(f,dt,t,r=.06){
 // Semi-implicit Euler substeps limit penetration on fast throws.
 const n=Math.max(1,Math.ceil(dt*150)),d=dt/n
 let knock=false
 for(let i=0;i<n;i++){
  f.age+=d;f.roll+=d*f.spin
  f.vy-=9.81*d
  let x=f.x+f.vx*d,z=f.z+f.vz*d
  if((z>12.5&&(!open(x,f.z)||!open(f.x,z)||!open(x,z)))||Math.abs(x)>HALF-.04){
   if(!open(x,f.z)||Math.abs(x)>HALF-.04){f.vx*=-.38;x=f.x}
   if(!open(x,z)){f.vz*=-.37;z=f.z}
   knock=true
  }
  f.x=x;f.z=z;f.y+=d*f.vy
  const sea=water(x,z,t-dt+(i+1)*d),floor=height(z)
  if((sea>=floor||z<-.24)&&f.y<=sea+.006){f.y=sea;return 'sea'}
  if(f.y<floor+r){
   f.y=floor+r
   let slope=z<EDGE?.095:0
   const impact=(f.vy-f.vz*slope)/(1+slope*slope)
   if(impact<0){
    f.vy-=1.37*impact;f.vz+=1.37*impact*slope
    f.vx*=.57;f.vz*=.57;f.spin*=.65;f.hits++;knock=true
    if(f.hits>=3||f.vy<.39||f.age>4)return 'rest'
   }
  }
 }
 return knock?'tap':''
}
