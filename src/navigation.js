import {trail,trailX,shops,lamps,open,wrap,clamp,LAB,SHIFT} from './coast.js'

export const destinations={
 desk:['연금술 작업장','솔숲길 끝 · 감정, 연금, 재활용','home'],
 shop:['닻별 상점','황금과 고물 매입 · 판매 상자 정산','shop'],
 collector:['표본상','보석, 화석, 희귀 연마석 매입','gem'],
 tools:['황동 공구점','장비, 감정 시약, 작업장 증축','hammer'],
 shore:['몽돌해변','물가로 돌아가기','sun']
}
const road=10.14
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
export function route(a,key){
 const points=[]
 let last=[a.x,a.z],remaining=0
 function add(x,z){
  const d=distance(last,[x,z])
  if(d<.00001)return
  remaining+=d;last=[x,z];points.push(last)
 }
 const inside=a.z>trail[0][1]
 if(inside){
  // Exit the narrow aisle on either side of the table before turning.
  if(a.z>17.5+SHIFT)add(a.x,16.7+SHIFT)
  add(trailX(last[1]),last[1])
  if(key!=='desk'){
   for(let i=trail.length-1;i>=0;i--)if(trail[i][1]<last[1])add(...trail[i])
   add(trail[0][0],road)
  }
 }else if(a.z<8.74){
  const pole=lamps.find(x=>Math.abs(x-a.x)<(x===-3?1.34:.56))
  const gap=pole===undefined?a.x:pole+(pole<a.x?1:-1)*(pole===-3?1.42:.74)
  if(key==='shore')add(gap,2.68)
  else{
   if(pole!==undefined)add(gap,Math.min(a.z+1.2,7.82))
   add(gap,road)
  }
 }else if(a.z>10.35||key==='shore')add(a.x,road)
 if(key==='desk'){
  if(!inside)add(trail[0][0],road)
  for(const p of trail)if(p[1]>last[1])add(...p)
  add(LAB,16.2+SHIFT)
 }else if(key==='shore'){
  if(last[1]>8){
   let x=last[0]
   for(const pole of lamps)if(Math.abs(x-pole)<1.4)x=pole+(x<pole?-1.45:1.45)
   add(x,road);add(x,2.68)
  }
 }else{
  const x=shops[key]
  add(x,road);add(x,10.96)
 }
 return {key,points,remaining,length:remaining,speed:0,settle:0}
}
// Advance the player in metres, with the same collision boundary as WASD.
// No camera tween through a wall, even when the tab resumes at a low FPS.
export function stride(a,path,dt){
 const p=path.points[0],dx=p?p[0]-a.x:0,dz=p?p[1]-a.z:0,d=Math.hypot(dx,dz)
 let yaw=p?Math.atan2(-dx,-dz):path.key==='shore'?0:Math.PI
 // Lead the turn with the gaze while the player's feet stay on the path.
 const next=path.points[1]
 if(next&&d<1.8){
  const change=wrap(Math.atan2(p[0]-next[0],p[1]-next[1])-yaw)
  if(Math.abs(change)<2.3)yaw+=change*.67*(1-d/1.8)
 }
 const delta=wrap(yaw-a.yaw),turn=dt*3.4
 a.yaw=wrap(a.yaw+clamp(delta*(1-Math.exp(-9*dt)),-turn,turn))
 const pitch=p?(a.z>17&&a.z<22&&path.key==='desk'?-.079:.105):path.key==='shore'?.59:.095
 a.pitch+=(pitch-a.pitch)*(1-Math.exp(-6*dt))
 if(!p){
  path.settle+=dt
  return path.settle>.36&&Math.abs(delta)<.04&&Math.abs(a.pitch-pitch)<.04?'arrived':'turning'
 }
 const speed=Math.min(a.z>13.2?3.12:4.46,1.6+path.remaining*1.6)
 path.speed+=(speed-path.speed)*(1-Math.exp(-6*dt))
 const step=Math.min(d,dt*path.speed*clamp(1.55-Math.abs(delta),0,1))
 if(!step)return 'turning'
 const n=Math.ceil(step/.055)
 for(let i=1;i<=n;i++)if(!open(a.x+dx*step*i/(n*d),a.z+dz*step*i/(n*d)))return 'blocked'
 a.x+=dx*step/d;a.z+=dz*step/d;path.remaining=Math.max(0,path.remaining-step)
 if(step===d)path.points.shift()
 return 'walking'
}
