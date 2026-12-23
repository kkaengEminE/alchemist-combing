// The quay faces -Z. The workshop is open on the sea side.
import * as T from 'three'
import {V,group,mesh,mat,flat,box,cyl,oval,torus,stick,batches,pi,pebGeo,textures,brass,drawn} from './objects.js'
import {rng} from './model.js'
import {height,EDGE,ROAD,LAB,STORE,HALF,SHIFT,COLLECTOR,TOOLS,trail,trailX,lamps} from './coast.js'
const {sin,cos}=Math
const oak=0x754331,beam=0x482d28,cream=0xe7c997,iron=0x2a3d40,red=0xa03d25,teal=0x287170,copper=0xaf5a32,slate=0x555356
const stone=0x9a8772,gilt=0xe8b356
const glass=mat(0xffc661,.41,.09);glass.emissive.set(0xff8d29);glass.emissiveIntensity=.66
const metal=mat(0xa55731,.39,.46)
const tileColor=mat(0x276963,.49,.31)
const brass2=mat(0xe3a453,.342,.47)
const Y=height(EDGE)
function flagstone(){
 const c=drawn(1024,1024,(g,w,h)=>{
  const r=rng(338)
  g.fillStyle='#665649';g.fillRect(0,0,w,h)
  const n=13
  for(let j=0;j<n;j++){
   const y=j*h/n
   let x=j%2?-76:0
   for(let i=0;i<8;i++){
    const len=i===7?1024-(j%2?76:0)-x:103+r()*43
    const f=119+Math.floor(38*r()),d=Math.floor(r()*17)
    for(const u of [x,x+1024]){
     g.fillStyle='rgb('+(f+19)+','+(f+9)+','+(f-1-d)+')'
     g.beginPath();g.roundRect(u+2,y+2,len-4,h/n-5,6+d*.3);g.fill()
     g.strokeStyle='#5d473d';g.lineWidth=1.4;g.stroke()
     g.lineWidth=2;g.strokeStyle='#f9dfaa80';g.beginPath();g.moveTo(u+6,y+6);g.lineTo(u+len-7,y+6);g.stroke()
    }
    x+=len
   }
  }
  for(let i=0;i<140000;i++){
   g.fillStyle=r()<.52?'#ffd8ae2a':'#2d282531'
   g.fillRect(r()*w,r()*h,1+r()*5,1+r()*3)
  }
 })
 c.wrapS=c.wrapT=T.RepeatWrapping;c.repeat.set(22,1)
 return new T.MeshStandardMaterial({map:c,bumpMap:c,bumpScale:.032,roughness:.82,color:0xcebda8})
}
function sign(g,x,y,z,w,h,str,bg='#174649'){
 const texture=drawn(768,176,(c,W,H)=>{
  c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle='#dfb15e';c.lineWidth=6;c.strokeRect(7,7,W-14,H-14)
  c.lineWidth=1.75;c.strokeRect(18,18,W-36,H-36)
  c.fillStyle='#ffe5a6';c.font='bold 83px AppleMyungjo, Noto Serif CJK KR, serif';c.textAlign='center';c.textBaseline='middle';c.fillText(str,W/2,H/2+6,548)
  for(let u of [55,W-55]){
   c.beginPath();c.moveTo(u,55);c.lineTo(u+15,88);c.lineTo(u,121);c.lineTo(u-15,88);c.fill()
  }
 })
 box(g,beam,x,y,z,w+.085,h+.088,.13)
 mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}),x,y,z-.071).rotation.y=pi
}
function gear(g,x,y,z,r,count=16){
 let m=group(g,x,y,z)
 m.scale.setScalar(r)
 for(let k of [1,.28])torus(m,brass2,0,0,0,k,.104,32)
 cyl(m,metal,0,0,.01,.165,.165,.29,12).rotation.x=pi/2
 for(let i=0;i<count;i++){
  const u=i*2*pi/count
  box(m,brass2,1.068*sin(u),1.068*cos(u),0,.227,.244,.155).rotation.z=-u
  if(i%2===0)stick(m,brass2,[.28*sin(u),.28*cos(u),0],[sin(u),cos(u),0],.079,.057,6)
 }
 batches(m);return m
}
function lantern(g,x,y,z,sz=1){
 const l=group(g,x,y,z);l.scale.setScalar(sz)
 cyl(l,iron,0,.36,0,.055,.267,.182,6)
 cyl(l,glass,0,.079,0,.187,.143,.401,6)
 for(let u=0;u<6;u++){
  const a=u*pi/3
  stick(l,iron,[.147*sin(a),-.123,.147*cos(a)],[.195*sin(a),.289,.195*cos(a)],.016,.016,5)
 }
 cyl(l,iron,0,-.156,0,.178,.069,.12,6)
 torus(l,brass2,0,.46,0,.064,.018,12)
}
function windowFrame(g,x,y,z,s=1){
 const f=group(g,x,y,z)
 f.scale.setScalar(s);box(f,beam,0,0,0,1.19,1.64,.131)
 box(f,glass,0,0,-.081,1.024,1.48,.032)
 for(let i of [-1,0,1])box(f,oak,i*.275,0,-.105,.038,1.46,.06)
 for(let i of [-1,1]){
  box(f,oak,0,i*.25,-.11,1.02,.051,.06)
  box(f,beam,0,i*.816,-.16,1.39,.103,.35)
  box(f,teal,i*.798,0,-.064,.36,1.51,.09)
  for(let j of [-1,1])box(f,iron,i*.798,j*.47,-.125,.38,.055,.036)
 }
}
function roof(g,r,base,z,depth,tint,rise){
 const len=Math.hypot(r,rise),ang=Math.atan2(rise,r)
 for(const k of [-1,1]){
  let wing=group(g,k*r*.5,base+rise*.5,z);wing.rotation.z=-k*ang
  box(wing,tint,0,0,0,len+.21,.19,depth)
  for(let j=0;j<9;j++)box(wing,tint,(j-4)*len/9,.096,0,len/9+.022,.066,depth+.045).rotation.z=.112*k
  for(let i=-5;i<=5;i++)box(wing,tint===tileColor?metal:oak,0,.159,i*(depth-.12)/10,len+.17,.05,.045)
  box(wing,beam,0,-.024,-depth*.5-.034,len+.336,.234,.15)
  box(wing,brass2,0,.063,-depth*.5-.108,len+.395,.042,.045)
 }
 stick(g,metal,[0,base+rise+.09,z-depth/2-.13],[0,base+rise+.09,z+depth/2+.05],.122,.122,10)
 for(let i=0;i<15;i++){
  let h=rise/15
  box(g,cream,0,base+(i+.5)*h,z,2*r*(1-(i+.21)/15),h+.034,depth-1.21)
 }
}
function pipe(g,x,y,z,h,w){
 cyl(g,metal,x,y+h*.5,z,w,w,h,18)
 for(let b of [.045,.31,.85,.966])cyl(g,brass2,x,y+h*b,z,w*1.21,w*1.21,.096,18)
 cyl(g,iron,x,y+h+.014,z,w*.8,w*.79,.03,16)
}
function flask(g,x,y,z,sc,k){
 const b=group(g,x,y,z);b.scale.setScalar(sc)
 const tint=mat([0x127f7c,0x924738,0x365268,0x669055,0xc57529][k%5],.23,.19)
 oval(b,tint,0,.163,0,.145,.165,.145,10)
 cyl(b,tint,0,.319,0,.069,.095,.178,9)
 cyl(b,brass2,0,.426,0,.074,.074,.052,10)
 cyl(b,cream,0,.162,0,.148,.148,.063,12)
}
function laboratory(root,rotors){
 const g=group(root,LAB,0,13.54)
 for(let k of [-1,1]){
  box(g,cream,2.93*k,1.895,0,2.94,3.79,.34)
  box(g,cream,4.22*k,1.895,3.02,.36,3.79,6.16)
  for(let y of [.21,.51,.81]){
   for(let i=0;i<4;i++)box(g,i%2?stone:slate,(1.85+i*.742)*k,y,-.24,.727,.286,.192)
  }
  for(let x of [1.53,4.28])box(g,beam,x*k,1.92,-.18,.22,3.84,.39)
  windowFrame(g,k*2.885,2.017,-.19,1.063)
  lantern(g,k*1.58,2.34,-.623,1.26)
  stick(g,beam,[k*1.56,2.95,-.29],[k*1.56,2.95,-.72],.062)
  stick(g,beam,[k*1.52,2.31,-.139],[k*.76,3.19,-.139],.128,.128,6)
  for(let j=0;j<6;j++){
   box(g,oak,k*3.78,.239+j*.572,3.13,.58,.094,5.37)
   if(j===5)break
   for(let i=0;i<10;i++){
    let z=.845+i*.527
    if((i+j)%3===1){
     for(let u=0;u<3;u++)box(g,[red,teal,cream][u],k*3.71,.491+j*.572,z+u*.143,.368,.419,.102)
    }else flask(g,k*3.71,.284+j*.572,z,.66+.16*(i%3),i+j)
   }
  }
 }
 // Open timber frame, mezzanine and gable.
 box(g,0x815338,0,2,6.04,8.6,4,.19)
 box(g,beam,0,3.385,-.115,8.93,.61,.427)
 box(g,beam,0,3.768,2.93,8.8,.156,6.2)
 roof(g,4.91,3.732,2.99,7.58,tileColor,2.97)
 for(let k of [-1,1]){
  stick(g,beam,[4.12*k,3.767,-.242],[0,6.485,-.242],.129,.129,4)
  box(g,beam,2.214*k,4.328,-.158,.146,1.252,.246)
  stick(g,beam,[.79*k,3.788,-.245],[2.226*k,4.916,-.245],.096,.096,4)
 }
 cyl(g,iron,0,4.908,-.25,.97,.98,.23,42).rotation.x=pi/2
 cyl(g,glass,0,4.908,-.384,.893,.893,.053,48).rotation.x=pi/2
 torus(g,metal,0,4.908,-.453,.94,.092)
 rotors.push([gear(root,LAB,4.908,12.96,.741,20),.111],[gear(root,LAB+.99,4.55,12.939,.245,10),-.327])
 sign(g,0,3.32,-.45,2.91,.634,'연금술 작업장')
 for(let i=0;i<3;i++)pipe(g,-3.63+.44*i,3.831,1.65,3.32+i*.604,.136)
 // Copper observatory and the brass refractor.
 const dome=group(g,3.43,0,3.49)
 cyl(dome,stone,0,4.875,0,1.744,1.811,2.01,16)
 cyl(dome,beam,0,5.66,0,1.92,1.94,.442,20)
 for(let i=0;i<14;i++){
  let a=i*pi/7
  box(dome,glass,1.735*sin(a),5.008,1.735*cos(a),.44,.61,.046).rotation.y=a
 }
 oval(dome,metal,0,5.847,0,1.955,2.204,1.955,24)
 for(let y of [5.76,6.14,7.84])torus(dome,brass2,0,y,0,y>7?.842:1.95,.078).rotation.x=pi/2
 for(let i=0;i<10;i++){
  let a=i*pi/5
  for(let j=0;j<9;j++){
   const pt=u=>[1.955*sin(a)*cos(u),5.86+2.2*sin(u),1.955*cos(a)*cos(u)]
   stick(dome,brass2,pt(j*pi/18),pt((j+1)*pi/18),.048,.048,5)
  }
 }
 pipe(dome,0,7.89,0,.74,.184);oval(dome,brass2,0,8.743,0,.183)
 const scope=group(dome,0,6.57,-.728);scope.rotation.set(-.46,-.36,0,'YXZ')
 for(let [z,w,c] of [[-.65,.34,iron],[-1.69,.382,brass2],[-2.6,.433,metal]]){
  cyl(scope,c,0,0,z,w,w,1.146,24).rotation.x=pi/2
  torus(scope,brass2,0,0,z-.52,w+.025,.058)
 }
 cyl(scope,mat(0x3f9099,.12,.46),0,0,-3.19,.399,.399,.06).rotation.x=pi/2
 // Furniture, zodiac wheel, alembic, retorts and work light.
 for(let i=-2;i<=2;i++)box(g,beam,i*1.817,1.846,5.89,.125,3.71,.22)
 for(let k of [-1,1]){
  windowFrame(g,2.74*k,1.99,5.81,.97)
  for(let j=0;j<3;j++)pipe(g,k*(2.027+.209*j),0,5.45,2.75+.372*j,.081)
 }
 rotors.push([gear(root,LAB,2.273,18.928,.878),-.067],[gear(root,LAB-1.23,2.661,18.907,.36),.159])
 torus(g,metal,0,2.273,5.426,1.091,.056)
 const star=group(g,0,2.273,5.22)
 for(let i=0;i<3;i++)torus(star,brass2,0,0,0,.664+i*.069,.024).rotation.set(i*.62,i*1.01,i*.34)
 oval(star,glass,0,0,0,.213)
 box(g,oak,0,.41,4.984,4.003,.84,1.49)
 box(g,beam,0,.87,4.984,4.219,.144,1.628)
 box(g,teal,0,.956,4.836,2.06,.027,1.066)
 for(let k of [-1,1]){
  for(let y of [.254,.64]){
   box(g,0x935536,k*.96,y,4.21,1.83,.31,.076)
   torus(g,brass2,k*.96,y,4.161,.081,.019,16)
  }
  for(let j=0;j<3;j++)flask(g,k*(1.198+j*.309),.94,4.646+.172*cos(j*3),1.066+j*.233,j+3)
 }
 cyl(g,metal,-1.49,1.152,5.302,.43,.47,.41)
 oval(g,metal,-1.49,1.581,5.302,.403,.406,.403)
 pipe(g,-1.49,1.826,5.302,.422,.142)
 stick(g,brass2,[-1.49,2.2,5.302],[-.798,1.53,5.169],.061,.041)
 for(let k of [-1,1]){
  lantern(g,1.86*k,2.622,3.28,1.3)
  stick(g,iron,[k*1.86,3.179,3.28],[k*1.86,3.75,3.28],.021)
 }
 // Planked floor, brass inlays and a rug under the great wheel.
 const board=new T.MeshStandardMaterial({map:textures.wood,color:0x866443,roughness:.8})
 for(let i=-7;i<=7;i++)box(g,board,i*.542,.015,3.061,.533,.036,5.944)
 const rug=group(g,0,.048,2.576)
 box(rug,0x8c3724,0,0,0,3.29,.014,2.86)
 for(let u of [-1,1]){
  for(let a of [1.46,1.56])box(rug,gilt,a*u,.012,0,.024,.011,2.71)
  for(let a of [1.26,1.342])box(rug,gilt,0,.012,a*u,3.12,.012,.025)
 }
 for(let r of [.35,.72,.876,1.122])torus(rug,gilt,0,.011,0,r,.016).rotation.x=pi/2
 for(let i=0;i<16;i++){
  const a=i*pi/8
  stick(rug,gilt,[.36*sin(a),.014,.36*cos(a)],[.69*sin(a),.014,.69*cos(a)],.038,.006,6)
  box(rug,cream,.966*sin(a),.015,.966*cos(a),.111,.013,.111).rotation.y=a+.786
 }
 for(let i=0;i<4;i++)box(g,oak,0,3.622,.65+i*1.49,8.355,.174,.267)
 for(let k of [-1,1]){
  for(let j=0;j<3;j++){
   box(g,beam,4.392*k,1.86,1+j*2,.12,3.75,.157)
   box(g,beam,4.392*k,.64,1+j*2,.12,.181,1.99)
  }
  pipe(g,4.58*k,0,1.602,3.06,.099)
 }
 const lamp=new T.PointLight(0xffac55,8,6.41,1.7)
 lamp.position.set(LAB,2.71,17.406);root.add(lamp)
 batches(g)
}
function market(root){
 const g=group(root,STORE,0,13.52)
 box(g,cream,0,2.245,2.718,7.687,4.49,5.56)
 roof(g,4.33,4.475,2.73,6.8,red,2.77)
 for(let i=-3;i<=3;i++)box(g,beam,i*1.25,2.251,-.127,.14,4.5,.246)
 for(let y of [3.11,4.461])box(g,beam,0,y,-.166,7.84,.217,.219)
 for(let x of [-2.543,0,2.543])windowFrame(g,x,3.78,-.218,.628)
 for(let k of [-1,1]){
  stick(g,beam,[k*3.717,4.597,-.229],[0,7.044,-.229],.104,.104,5)
  box(g,beam,k*1.149,5.353,-.156,.137,1.706,.234)
  box(g,beam,k*3.213,1.347,-1.19,.113,2.692,.113)
  lantern(g,k*3.213,1.902,-1.435,.886)
 }
 box(g,0x794833,0,5.69,-.246,1.35,1.35,.168)
 torus(g,brass2,0,5.69,-.391,.529,.07)
 for(let j=0;j<8;j++){
  const a=j*pi/4
  stick(g,brass2,[0,5.69,-.385],[.715*sin(a),5.69+.715*cos(a),-.385],.032,.044)
 }
 box(g,beam,0,1.467,-.217,6.34,2.779,.109)
 for(let j=0;j<3;j++){
  box(g,oak,0,.817+.536*j,-.396,6.229,.078,.449)
  for(let i=0;i<17;i++)flask(g,(i-8)*.349,.86+.536*j,-.435,.71+.19*((i+j)%3),i+j)
 }
 box(g,oak,0,.431,-.635,6.217,.87,.987)
 box(g,beam,0,.909,-.71,6.556,.118,1.169)
 for(let i=-9;i<=9;i++)box(g,beam,i*.328,.442,-1.145,.027,.802,.025)
 for(let i=0;i<8;i++){
  let x=(i%4)*.363-2.652
  box(g,i%2?stone:oak,x,1.109+.198*Math.floor(i/4),-.984,.364,.212,.4)
  flask(g,1.571+(i%4)*.327,.971,-.744-.348*Math.floor(i/4),.77+.11*(i%6),i)
 }
 for(let i=-7;i<=7;i++){
  const c=i%2?0xb0462b:0xf7daa1,x=i*.468
  box(g,c,x,2.858,-.927,.471,.106,1.928).rotation.x=-.313
  box(g,c,x,2.456,-1.83,.471,.28,.103)
  oval(g,c,x,2.331,-1.83,.236,.128,.052,12)
 }
 sign(g,0,2.575,-1.96,2.73,.598,'닻별 상점','#783a29')
 box(g,stone,2.76,5.423,3.081,.687,1.815,.563)
 box(g,beam,2.76,6.416,3.081,.83,.181,.678)
 batches(g)
}
function greenery(s,r){
 const g=group(s)
 for(let i=0;i<238;i++){
  const end=i<120
  const x=end?(i%2?1:-1)*(37.51+r()*14):r()*114-57,z=end?r()*26-3:21+r()*22
  if(z>13&&z<34&&x>18&&x<39)continue
  let hw=1+r()*3.6
  const b=mesh(g,pebGeo(i,1),[0x625a51,0x625c57,0x464849,0x74705e][i%4],x,Y-.641,z)
  b.scale.set(Math.min(hw,Math.abs(x)-35.72>0?Math.abs(x)-35.72:hw),hw*(.63+r()),hw*.94)
  if(i%3)continue
  let h=hw*1.6+2+r()*5
  stick(g,beam,[x,0,z],[x,h*.8,z],.265,.079,7)
  for(let j=0;j<5;j++)cyl(g,[0x284b3d,0x395948,0x55704a][j%3],x,h*(.366+.111*j),z,.094,h*(.238-.029*j),h*.426,9)
 }
 for(let i=0;i<31;i++){
  const x=r()*154-77,z=41+r()*11
  let q=mesh(g,pebGeo(i,2),[0x556955,0x4c655b,0x7a8272][i%3],x,1,z)
  q.scale.set(5+r()*11,4+r()*13,10)
 }
 for(let i=0;i<115;i++){
  let x=r()*72-36,z=8.03+r()*.426
  if(Math.abs(x-8)<3.5||Math.abs(x+9)<3.5||Math.abs(x)<2.5)continue
  for(let j=0;j<10;j++){
   let u=x+(r()-.5)*.362,h=.078+.212*r()
   stick(g,[0x9d9b50,0x787e3b,0xc4ae64][j%3],[u,Y-.049,z],[u+(r()-.5)*.24,Y+h,z+(r()-.5)*.163],.014,.001,3)
  }
 }
 batches(g)
}
function barrel(g,x,z,scale=1){
 const base=group(g,x,0,z);base.scale.setScalar(scale)
 for(let i=0;i<2;i++)cyl(base,oak,0,.238+i*.474,0,i?.351:.406,i?.406:.351,.476,14)
 for(let y of [.068,.205,.76,.893]){
  const r=y>.79||y<.161?.367:.388
  cyl(base,iron,0,y,0,r,r,.064,14)
 }
 cyl(base,0xa16a40,0,.962,0,.314,.326,.021,14)
}
function addons(root){
 const row=group(root)
 for(const [x,h,z] of [[-4.383,1.04,14.082],[-13.067,.86,13.801],[12.96,.92,13.712],[-22,1.13,14.229]]){
  barrel(row,x,z,h)
  box(row,oak,x+.754,.328,z+.137,.634,.656,.625)
  for(let u of [-1,1])box(row,0xa56b42,x+.754,.328,z-.191,.069,.809,.033).rotation.z=u*.782
 }
 for(const [x,z,w] of [[0,15.86,8.228],[-13.374,15.35,2.143],[13.883,15.16,2.21]]){
  for(let n=0;n<15;n++){
   const u=x+(n/14-.5)*w
   box(row,oak,u,.608,z,.91*w/14,1.219,.101)
   box(row,0x9d623d,u,1.233,z,.92*w/14,.074,.124)
  }
  for(let y of [.25,.996])box(row,beam,x,y,z-.076,w+.38,.127,.092)
 }
 for(let k of [-1,1]){
  const m=group(row,STORE+3.868*k,0,15.949)
  m.rotation.y=-k*pi/2
  windowFrame(m,0,2.952,0,1.209)
  for(let j of [-1,0,1])box(m,beam,2.24*j,2.22,-.055,.14,4.421,.145)
  for(let j of [.5,1.47,4.19])box(m,beam,0,j,-.065,4.84,.18,.17)
 }
 batches(row)
}
function traders(root){
 for(const [x,caption,tint,cloth] of [[COLLECTOR,'표본상',teal,'#1e5457'],[TOOLS,'황동 공구점',copper,'#693c28']]){
  const g=group(root,x,0,13.68)
  box(g,cream,0,2.062,2.51,6.26,4.124,5.1)
  roof(g,3.42,4.18,2.53,6.2,tint,1.97)
  for(let dx of [-2.92,0,2.92])box(g,beam,dx,2.071,-.099,.195,4.14,.22)
  for(let dx of [-1.52,1.52])windowFrame(g,dx,3.442,-.188,.656)
  for(let dx of [-2.62,2.62]){
   box(g,beam,dx,1.32,-1.023,.141,2.64,.141)
   lantern(g,dx,1.87,-1.281,.9)
  }
  for(let y of [2.71,4.12])box(g,beam,0,y,-.165,6.377,.158,.233)
  box(g,beam,0,1.23,-.225,5.48,2.31,.137)
  box(g,tint,0,.46,-.68,5.312,.907,.956)
  box(g,oak,0,.919,-.7,5.48,.109,1.064)
  for(let y of [.129,.793])box(g,brass2,0,y,-1.173,5.253,.039,.033)
  for(let i=-5;i<=5;i++){
   box(g,i%2?tint:cream,i*.513,2.732,-.966,.515,.117,1.889).rotation.x=-.27
   box(g,i%2?tint:cream,i*.513,2.374,-1.86,.515,.255,.107)
  }
  sign(g,0,2.508,-1.947,2.63,.595,caption,cloth)
  for(let i=-3;i<=3;i++){
   const dx=i*.663
   if(x===TOOLS){
    gear(g,dx,1.662,-.386,.239+i%2*.031,12)
    box(g,oak,dx,1.064,-.823,.396,.177,.294)
    cyl(g,brass2,dx,1.219,-.822,.174,.172,.137,12)
   }else{
    box(g,oak,dx,1.016,-.819,.53,.117,.421)
    mesh(g,new T.OctahedronGeometry(.216),[0x62b3c7,0xb36a79,0xa898cf,0x568575][Math.abs(i)],dx,1.286,-.836).scale.y=1.47
    flask(g,dx,1.513,-.488,.93,i+4)
   }
  }
  if(x===COLLECTOR)box(g,oak,0,1.473,-.445,5.17,.08,.375)
  batches(g)
 }
}
function pineTrail(root){
 const g=group(root),r=rng(253)
 // Place the stepping stones along the same centreline as the walker.
 for(let i=1;i<trail.length-2;i++){
  const [x0,z0]=trail[i-1],[x1,z1]=trail[i],d=Math.hypot(x1-x0,z1-z0)
  const length=i===trail.length-3?d+.49:d
  const count=Math.ceil(length/.52)
  for(let j=0;j<count;j++){
   const t=(j+.47)/count,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t
   const row=group(g,x,.003,z);row.rotation.y=Math.atan2(x1-x0,z1-z0)
   for(let k=-1;k<=1;k++){
    const slab=mesh(row,pebGeo(j+k+4,1),[0x9c8b70,0xad9878,0xb09b7b][k+1],k*.675+.11*r(),-.042,r()*.077)
    slab.scale.set(.43+r()*.094,.084+r()*.031,.31+r()*.107)
   }
  }
 }
 // Leave headroom on the inside of each bend. The lower bank is lined
 // with moss, little copper-coloured flowers and fronds between the rocks.
 for(const k of [-1,1])for(let j=0;j<64;j++){
  const z=13.58+(j+r()*.42)*.148,f=trailX(z)
  const x=f+k*(1.51+r()*.289)
  const w=.093+r()*.147
  for(let u=0;u<6;u++){
   const a=pi*u/3+.36*j
   const leaf=oval(g,[0x59723c,0x758e47,0x546e3c][u%3],x+cos(a)*w*.53,w*.52,z+sin(a)*w*.53,w*.25,w,.038,6)
   leaf.rotation.set(0,-a,-.6-.44*r(),'YXZ')
  }
  if(j%4===0){
   const top=w+.14
   stick(g,0x506335,[x,0,z],[x,top,z],.012,.009,5)
   for(let n=0;n<5;n++)oval(g,j%3?0xeaad53:0xf1d4a7,x+.046*sin(n*1.257),top,z+.046*cos(n*1.257),.045,.024,.04,6)
   oval(g,0x8d4a25,x,top+.022,z,.031,.025,.031,6)
  }
  if(j%2)continue
  const shrub=mesh(g,pebGeo(j,1),[0x505f44,0x746959,0x55594d,0x7c874e][(j/2)%4],f+k*(2.35+r()*.71),-.115,z)
  shrub.scale.set(.579+r()*.644,.58+r()*.498,.477+r()*.458)
 }
 for(const k of [-1,1])for(let i=0;i<12;i++){
  const z=14.41+r()*7.58,x=trailX(z)+k*(3.62+r()*2.19)
  const h=4.6+r()*5.17
  stick(g,beam,[x,0,z],[x,h*.885,z],.214,.078,8)
  for(let l=0;l<5;l++)cyl(g,[0x26473a,0x325844,0x3f6349,0x537552,0x688254][l],x,h*(.454+l*.114),z,.047,h*(.164-l*.018),h*.317,10)
 }
 for(let [x,z] of [[21,15],[22,20],[24,21],[28.9,14.5],[31.3,15.6],[33.5,14.2],[34.9,19],[35.1,22]]){
  const h=7+r()*3
  stick(g,beam,[x,0,z],[x,h*.72,z],.296,.138,8)
  for(let i=0;i<4;i++)cyl(g,[0x234338,0x355743,0x436745,0x57794c][i],x,h*(.363+i*.161),z,.096,h*(.199-i*.032),h*.394,10)
 }
 for(let [z,k] of [[13.77,-1],[16,1],[18.77,-1],[21.42,1]]){
  const x=trailX(z)+k*1.63
  box(g,beam,x,.575,z,.14,1.15,.14)
  lantern(g,x,1.302,z,.842)
  if(z===13.77)sign(g,x,.887,z-.086,1.373,.364,'솔숲길')
 }
 batches(g)
}

export function port(s,r){
 const ground=group(s),root=group(s,0,Y,0),rotors=[]
 const path=mesh(ground,new T.PlaneGeometry(88,4.77),flagstone(),0,Y+.003,10.802);path.rotation.x=-pi/2
 box(ground,0x8c765b,0,Y-.159,21.52,94,.314,28)
 for(let i=0;i<112;i++){
  const x=(i-55.5)*.714
  box(ground,i%3?0x9d866e:0xb39c7c,x,Y,8.333,.709,.112,.335)
 }
 for(let x of lamps){
  box(ground,beam,x,Y+1.463,8.378,.131,2.926,.131)
  stick(ground,beam,[x,Y+2.841,8.378],[x,Y+2.841,9.23],.066)
  stick(ground,beam,[x,Y+2.25,8.378],[x,Y+2.84,8.972],.053)
  lantern(ground,x,Y+2.356,9.07)
  for(let t of [.13,.28,2.746])cyl(ground,brass2,x,Y+t,8.378,.117,.123,.087,8)
 }
 sign(ground,-3,Y+1.771,8.234,2.062,.427,'← 솔숲길')
 sign(ground,-3,Y+1.291,8.233,2.062,.427,'상점 →','#783a29')
 for(let x of [-30,-23,-16,16.5]){
  const g=group(ground,x,Y,13.65+r()*1.55)
  const b=3.454+r()*2
  box(g,x%2?0xe1b17d:cream,0,b*.5,2.437,5.702,b,4.932)
  roof(g,3.265,b,2.434,6.3,x%2?red:0x44575c,2.117)
  for(let k of [-1,1]){
   windowFrame(g,k*1.87,1.833,-.093,.766)
   box(g,beam,k*2.748,b/2,-.08,.174,b,.144)
  }
  box(g,oak,0,1.148,-.095,1.225,2.296,.18)
  for(let u of [.21,1.95])box(g,iron,0,u,-.195,1.249,.074,.052)
 }
 // Split static meshes by material to keep the high-detail facades cheap.
 batches(ground);greenery(s,r);laboratory(group(root,0,0,SHIFT),rotors);market(root);addons(root)
 traders(root);pineTrail(root)
 const smoke=[]
 const geo=new T.SphereGeometry(1,8,6)
 for(let i=0;i<9;i++){
  const mat=new T.MeshBasicMaterial({color:0xffedcd,transparent:true,depthWrite:false,opacity:.19})
  const p=mesh(root,geo,mat);p.castShadow=false;smoke.push(p)
 }
 return t=>{
  for(let [rotor,speed] of rotors)rotor.rotation.z=t*speed
  smoke.forEach((p,i)=>{
   let u=(t*.304+i/9)%1
   p.position.set(LAB-2.75+u*u*2+.07*sin(i+t*2),8.306+u*2.76,15.19+SHIFT-.75*u);p.scale.setScalar(.11+.499*u)
   p.material.opacity=(1-u)*.24
  })
 }
}
