import {group,box,cyl,torus,oval,stick,pi,mat,brass,gold,flat,batches} from './objects.js'
import {LAB,SHIFT,EDGE,height} from './coast.js'
const wood=0x6f3929,edge=0x492a22,paint=0x1e5356
const {sin,cos}=Math
// Each tool is built and batched once. The desk, the room and the editor
// share its geometry; rearranging the shelf only changes group transforms.
const cache=new Map()
function make(key,create){
 if(!cache.has(key)){
  const g=group(null)
  create(g);batches(g);cache.set(key,g)
 }
 return cache.get(key).clone()
}
function tool(g,key){
 const trim=brass(),gilt=gold(),iron=mat(0x26373c,.42,.38),blue=mat(0x5fbcc0,.21,.5)
 box(g,edge,0,.054,0,1.32,.11,.82,.034)
 box(g,trim,0,.117,0,1.29,.024,.8)
 if(key==='lab'){
  box(g,wood,0,.52,0,1.22,.81,.76,.032)
  for(const x of [-.286,.286])for(let i=0;i<3;i++){
   const y=.278+i*.239
   box(g,edge,x,y,.393,.548,.219,.06,.016)
   box(g,i===2?paint:0x9e5b35,x,y,.423,.496,.163,.035,.009)
   box(g,trim,x,y,.454,.184,.093,.038,.013)
   oval(g,gilt,x,y,.492,.045)
  }
  box(g,edge,0,.963,0,1.317,.089,.821,.034)
  for(const x of [-.594,.594])box(g,trim,x,.53,.394,.04,.81,.04)
 }else if(key==='herbs'){
  for(let i=0;i<3;i++){
   const x=(i-1)*.391,r=i===1?.244:.19,y=i===1?.619:.466
   const bottle=mat([0x1e7166,0xca7836,0x6e8b8a][i],.28,.28)
   cyl(g,bottle,x,y*.5+.096,0,r,r,y)
   cyl(g,bottle,x,y+.161,0,r*.49,r,.13)
   cyl(g,trim,x,y+.276,0,.114,.112,.123)
   cyl(g,0xeed299,x,y*.55+.116,0,r+.004,r+.005,.167)
   for(let j=-1;j<=1;j++){
    const dx=x+j*.162,h=y+.661-.057*j*j
    stick(g,0x739660,[x,y+.316,0],[dx,h,0],.018)
    oval(g,i===1?0x809350:0x427c5f,dx,h,0,.064,.165,.061,9).rotation.z=-j*.452
   }
  }
 }else if(key==='hammer'){
  cyl(g,wood,-.119,.287,0,.391,.422,.321,12)
  for(const y of [.214,.4])cyl(g,iron,-.119,y,0,.426,.425,.039,12)
  oval(g,0x727776,-.149,.573,.036,.259,.209,.221,9)
  stick(g,wood,[.468,.206,.099],[-.044,1.03,.049],.057)
  const head=group(g,-.044,1.03,.049)
  head.rotation.z=.56
  box(head,iron,0,0,0,.648,.193,.231,.026)
  box(head,trim,0,0,0,.13,.206,.241,.013)
 }else if(key==='polish'){
  for(const x of [-.44,.44])box(g,paint,x,.337,0,.148,.404,.417,.014)
  cyl(g,iron,0,.634,0,.456,.456,.251,36).rotation.x=pi/2
  torus(g,blue,0,.634,.136,.369,.068)
  cyl(g,trim,0,.634,.159,.114,.096,.209).rotation.x=pi/2
  box(g,trim,0,.307,.318,.863,.064,.239,.021)
 }else if(key==='scan'){
  const lens=group(g,0,.823,.061)
  lens.rotation.x=-.32
  cyl(lens,blue,0,0,0,.414,.414,.053).rotation.x=pi/2
  torus(lens,trim,0,0,0,.427,.064)
  for(const x of [-.506,.506]){
   cyl(g,paint,x,.469,0,.054,.081,.7)
   oval(g,gilt,x,.828,.048,.089)
  }
  cyl(g,trim,0,.18,0,.45,.474,.12)
  torus(lens,gilt,0,0,.047,.293,.009)
  for(let i=0;i<12;i++)box(lens,trim,.344*sin(i*pi/6),.344*cos(i*pi/6),.03,.027,.076,.024).rotation.z=-i*pi/6
 }else if(key==='press'){
  for(const x of [-.44,.44]){
   cyl(g,paint,x,.515,0,.075,.083,.784)
   cyl(g,trim,x,.187,0,.125,.137,.129)
  }
  box(g,paint,0,.923,0,1.081,.152,.406,.051)
  cyl(g,iron,0,.912,0,.084,.084,.672)
  for(let i=0;i<10;i++)torus(g,trim,0,.624+i*.061,0,.089,.017,14).rotation.x=pi/2+.18
  box(g,trim,0,.526,0,.689,.107,.607,.036)
  box(g,blue,0,.219,0,.674,.161,.569,.022)
  stick(g,trim,[-.433,1.222,0],[.433,1.222,0],.027)
  for(let x of [-.433,.433])oval(g,wood,x,1.222,0,.075)
 }else{
  // Wire-drawing rollers or the small carriage of a clockmaker's lathe.
  const lathe=key==='lathe'
  for(const x of [-.44,.44]){
   box(g,paint,x,.478,0,.18,.687,.5,.034)
   box(g,trim,x,.796,0,.204,.066,.545,.02)
  }
  for(let y of lathe?[.58]:[.412,.724]){
   const r=lathe?.186:.14
   cyl(g,iron,0,y,0,r,r,1.17).rotation.z=pi/2
   for(let j=-5;j<=5;j++)torus(g,lathe?trim:gilt,.055*j,y,0,r,.028,22).rotation.y=pi/2
  }
  const wheel=group(g,lathe?-.355:.448,.637,.331)
  torus(wheel,trim,0,0,0,.323,.044)
  for(let k=0;k<6;k++)stick(wheel,trim,[0,0,0],[.32*sin(k*pi/3),.32*cos(k*pi/3),0],.024)
  oval(wheel,gilt,0,0,.02,.081)
  if(lathe){
   cyl(g,trim,.287,.928,.04,.251,.258,.091).rotation.x=pi/2
   cyl(g,0xffedbb,.287,.928,.095,.213,.213,.026).rotation.x=pi/2
   for(const dx of [-.106,.147])stick(g,iron,[.287,.928,.12],[.287+dx,1.038,.12],.018)
  }
 }
}
function shelf(s,slot=-1,start=slot>=3?3:0){
 const root=group(null)
 root.add(make('shelf',g=>{
  box(g,edge,0,-.098,0,4.92,.201,1.198,.065)
  box(g,brass(),0,-.075,.597,4.814,.038,.019)
  for(const x of [-1.6,0,1.6]){
   box(g,paint,x,.008,0,1.47,.018,.951,.01)
   for(const u of [-.673,.673])for(const v of [-.421,.421])oval(g,brass(),x+u,.02,v,.033,.018,.033)
  }
 }))
 s.layout.slice(start,start+3).forEach((key,i)=>{
  const x=(i-1)*1.6
  if(key){
   const prop=make(key,g=>tool(g,key))
   prop.position.set(x,.023,0);prop.rotation.y=(1-i)*.102;root.add(prop)
  }
  if(slot===i+start)box(root,flat(0xffd888),x,-.066,.61,1.377,.049,.018)
 })
 return root
}
export function preview(s,slot){
 const g=shelf(s,slot)
 g.position.y=-.47
 return g
}
export function furnishings(land,desk){
 const racks=[1,-1].map(k=>{
  const rack=group(land,LAB+k*3.225,height(EDGE)+.99,16.296+SHIFT)
  rack.rotation.y=-k*pi/2;rack.scale.setScalar(.744)
  return rack
 })
 const rear=group(desk.s,0,.12,-1.34)
 rear.scale.setScalar(.493)
 let signature
 return s=>{
  const next=s.layout.join('.')
  if(next===signature)return
  signature=next
  desk.supplies.visible=!s.layout.slice(0,3).some(Boolean)
  rear.clear()
  if(!desk.supplies.visible)rear.add(shelf(s))
  racks.forEach((world,i)=>{
   world.clear()
   if(i*3>=s.layout.length)return
   world.add(shelf(s,-1,i*3))
   world.add(make('cabinet',g=>{
    box(g,wood,0,-.729,0,4.704,1.077,1.094,.035)
    for(let x of [-1.54,0,1.54]){
     box(g,edge,x,-.706,.56,1.483,.986,.047,.023)
     box(g,paint,x,-.706,.601,1.336,.837,.039)
     torus(g,brass(),x,-.55,.668,.096,.023,18)
    }
    box(g,edge,0,-1.202,0,4.787,.139,1.156)
   }))
  })
 }
}
