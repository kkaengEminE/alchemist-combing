import {trayActions,supplies,crateView,directions} from './errands.js'
import {destinations} from './navigation.js'
import {SHIFT} from './coast.js'
import {packSale,dispose,crate,restock} from './model.js'
import {market,ledger,workshop} from './exchange.js'
import {ranks,rank,place} from './guild.js'
import {transfer,drawable,recipe,eligible,offer} from './model.js'
import {atelier} from './artisan.js'
import {practiceBench,maxDisplay,display,collectable,patterns,designs,coastNames,zone,litter} from './model.js'
import {makeView} from './view.js'
import {audio,sound} from './audio.js'
import {icon as I,emblem} from './icons.js'
import {reset,beach,plastic,description,thrown,upgrade,goal,ready,things,shop,label,money,worth,used,stoneLimit,junkLimit,take,gild,power,sell,buy,test,work,deliver,rockNames} from './model.js'
const $=s=>document.querySelector(s),app=$('#app'),extra=$('#extra'),note=$('#notice'),canvas=$('#world')
const saveKey='beachcombing.alchemist.v1'
function restore(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const demo=new URLSearchParams(location.search).get('workshop')
const guildDemo=demo==='guild',practice=demo==='1'||guildDemo
let s=practice?practiceBench(guildDemo):upgrade(restore(saveKey)),resume=!!s
if(!resume)s=reset()
let job=null,slot=0
let opt={sway:true,simple:false,mute:false,quality:1,markers:true,look:true,...restore(saveKey+'.settings')}
if(practice)opt.simple=false
let peek,marketTab='trade',fallback=!canvas.requestPointerLock,report=false,frames=0,then=0,fps=0
let v,stoneId,junkId,dialog='',mouse=null,toastTimeout,oldTime=performance.now(),time=0,activeHint='',step=0,failedStorage=false
const rock=()=>s.rocks.find(o=>o.id===stoneId),junk=()=>s.junk.find(o=>o.id===junkId)
function toast(txt,good=false,d=2400){
 note.className=good?'show win':'show'
 note.textContent=txt;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>note.className='',d)
}
function save(){
 if(practice)return
 try{
  localStorage.setItem(saveKey+'.settings',JSON.stringify(opt))
  if(v.mode!=='title'){
   if(v.mode==='beach')s.pos=[v.a.x,v.a.z,v.a.yaw,v.a.pitch]
   localStorage.setItem(saveKey,JSON.stringify(s));resume=true
  }
 }catch{
  if(!failedStorage)toast('이 브라우저에서 자동 저장을 사용할 수 없어요.',false,5200)
  failedStorage=true
 }
}
const btn=(act,text,cls='',disabled=false,info='')=>'<button data-act="'+act+'" class="'+cls+'" '+(disabled?'disabled ':'')+(info?'title="'+info+'" aria-label="'+info+'"':'')+'>'+text+'</button>'
const K=x=>'<kbd>'+x+'</kbd>'
const ico=(act,i,txt)=>btn(act,I(i,20),'ico',false,txt)
const pill=(i,txt)=>'<span class="flex counter">'+I(i,18)+txt+'</span>'
const cash=()=>pill('coin',money(s.money))
const purse=()=>btn('ledger',I('coin',18)+money(s.money),'counter purse',false,'길드 장부와 제작법')
function title(end=false){
 const line=end?'등대에 다시 불이 켜졌다.':resume?'지난 산책을 이어갈까요?':'파도에 씻긴 돌 하나가 아직 따뜻하다.'
 return `<div id="intro" class="${end?'outro':''}">
 <div class="title-content">${emblem}
 <div class="kicker">${end?'THE LIGHT RETURNS':'ALCHEMIST COMBING'}</div>
 <h1>${end?'여울곶의 불빛':'몽돌 연금술사'}</h1>
 <p>${end?'첫 배를 타고 온 노인이 등대를 올려다봤다.<br>“난 그 돌이 세상에 딱 하나뿐인 줄 알았지.”<br>파도가 발밑에 새 몽돌을 내려놓았다.':line}</p>
 <div class="flex buttons">${btn(end?'continue':'start',(end?'계속 산책하기':resume?'이어하기':'해변으로')+I('arrow',21),'gold primary')}
 ${end?'':btn('help',I('book')+' 산책 안내','ghost primary')}</div>
 ${end?`<small>주운 고물 ${s.cleaned}개　 ·　던진 돌 ${s.tossed}개　 ·　판매한 황금 ${s.sold}개</small>`:resume?btn('restart','처음부터 시작','text-link'):''}
 </div>
 <div class="titlefoot">${I('sun')} 흑해 &nbsp; / &nbsp; 여울곶</div>
 <div class="flex titleBtns">${ico('mute',opt.mute?'mute':'sound','파도 소리')}${ico('config','gear','환경 설정')}</div>
 </div>`
}
const travel=()=>practice?'':btn('travel',I('walk',18)+'이동'+K('M'),'store travel')
function top(desk=false){
 const room=(s.owned.lab?btn('storage',I('home',17)+' 설비와 서랍','store'):btn('layout',I('home',17)+' 설비','store'))+(practice?btn('market',I('shop',17)+' 상점','store'):'')
 const header=guildDemo?'성장 체험':practice?'공방 체험':desk?'연금술 작업장':'여울곶 몽돌해변'
 return `<header><div class="flex location"><span class="seal">${I(desk?'home':'sun',25)}</span><div><small>흑해 &nbsp; / &nbsp; ${s.day}일차</small><h2 id="place">${header}</h2></div></div>
 <div class="flex right">${travel()}${desk?room+btn('exhibit',I('gem')+' 진열장 '+s.cabinet.length+'/'+maxDisplay,'store')+btn('sleep',I('sun')+(practice?' 재료 초기화':' 하루 쉬기'),'store'):btn('pack',I('stone',17)+s.rocks.length+' / '+stoneLimit(s)+'<i></i>'+I('bag',18)+used(s)+' / '+junkLimit(s)+K('I'),'packButton',false,'가방 열기')}
 ${purse()}${ico('book','book','수첩과 의뢰')}${ico('config','gear','설정 및 조작법')}</div></header>`
}
function mission(){
 if(guildDemo){
  const hint=rank(s)===0?'상점에서 황금 쇠고리를 팔아 세공사가 되어 보세요.':!s.owned.lab?'작업장을 넓히거나 망치를 사서 식은 돌을 깨 보세요.':'설비와 서랍에서 도구를 배치해 보세요.'
  return '<div class="mission tutorial"><span class="flex">'+I('coin')+' '+ranks[rank(s)][0]+' · 체험용</span><small>'+hint+'</small></div>'
 }
 if(practice)return '<div class="mission tutorial"><span class="flex">'+I('spark')+' 연습용 재료</span><small>본편에 저장되지 않아요. 양쪽 주머니에서 재료를 골라 보세요.</small></div>'
 const [title,line]=goal(s)
 return btn('book',`<span class="flex">${I('tower',18)} ${title} </span><small>${line}</small>`,'mission')
}
function coast(){
 if(v.path)return top()+'<div id="walkBar">'+I('walk',21)+'<span>'+destinations[v.path.key][0]+'까지 걷는 중 <b id="metres"></b></span>'+btn('stop','멈추기 '+K('Esc'),'store')+'<i></i></div><output id="prof" hidden></output>'
 const h=s.held
 return top()+`<div id="aim"></div><output id="prof" hidden></output>
 <div id="wander">
 ${h?`<div class="handKeys flex">${btn('toss',K('E')+'던지기 · 길게 누르면 멀리','gesture')}${btn('bag',K('F')+'챙기기','gesture')}${btn('down',K('Q')+'제자리','gesture')}</div>`:btn('hold',K('E')+'<span id="target">발밑 살펴보기</span>','gesture prompt')}
 <div class="guide" id="guide"></div>
 </div>`
}
function pic(o){
 if(o.kind==='stone')return '<b class="chip r'+o.hue+'"></b>'
 const map={rope:'return',wood:'hammer',film:'bag',wrapper:'recycle',screw:'tool',pet:'recycle',resin:'recycle',plate:'gem',ring:'coin',gear:'gear',cab:'stone',pendant:'gem',gem:'gem',fossil:'eye',copper:'spark',wire:'spark'}
 return '<span class="smallIcon '+(o.gold?'yellow':'')+'">'+I(map[o.kind],21)+'</span>'
}
function shelf(o,isStone){
 let sub=''
 if(isStone)sub=o.tested?(o.power?'연금력 '+o.power:'식은 돌 · 0 C'):'미감정'
 else sub=money(worth(o))+'  ·  '+things[o.kind].size+'칸'
 return btn('select:'+o.id,pic(o)+'<span class="itemName">'+label(o)+'<small>'+sub+'</small></span>', 'item'+(o.id===(isStone?stoneId:junkId)?' selected':''))
}
function trays(st){
 const list=st?s.rocks:s.junk,n=st?s.rocks.length:used(s),width=st?stoneLimit(s):junkLimit(s)
 return `<aside class="tray ${st?'left':'right'}"><div class="flex trayHead">${I(st?'stone':'bag')} ${st?'돌':'고물'} 주머니 <span>${n} / ${width}</span></div><div class="traylist">
 ${list.map(o=>shelf(o,st)).join('')||'<div class="empty">주머니가 비었어요.</div>'}</div>${trayActions(s,btn,junk(),st)}</aside>`
}
function bench(){
 const a=rock(),m=junk(),p=power(s,a),t=m?things[m.kind]:{},cost=t.cost
 const cmds=[],support=[]
 let line='',title=''
 if(a&&!a.tested){
  title=label(a)+'  ·  미감정'
  line=s.reagent?'감정할 때마다 시약 한 방울을 씁니다.':'감정 시약을 다 썼어요. 한 번에 2 C예요.'
  cmds.push(s.reagent?btn('test',I('vial')+'돌 감정하기 · −1','gold'):btn('supplies','시약 구입하기','gold'))
 }else if(a?.power){
  title='연금력 '+a.power+(p>a.power?'  ·  연결하면 '+p:'')
  line=!m?'해변에서 금속을 가져오세요.':m.gold?'황금이 된 물건은 팔거나 세공할 수 있어요.':!cost?'금속을 선택하면 연금할 수 있어요.':label(m)+'에는 연금력 '+cost+'이 필요해요.'+(p<cost?'  '+(s.owned.link?'다른 돌도 감정해 보세요.':'더 강한 돌이나 연결대가 필요해요.'):'')
  if(cost&&!m.gold)cmds.push(btn('gild',I('spark')+'황금으로 변환  −'+cost,'gold',p<cost))
 }else if(a){
  title='식은 돌  ·  0 C'
  line=s.owned.scan?'투시 결과　'+(a.inside?things[a.inside].n:'속이 비어 있어요.'):'망치로 깨거나 연마기로 다듬을 수 있어요.'
  if(s.owned.hammer)cmds.push(btn('hammer',I('hammer')+'깨기','cream'))
  if(s.owned.polish)cmds.push(btn('polish',I('gem')+'연마','cream'))
  if(!s.owned.hammer&&!s.owned.polish)line='닻별 상점에서 망치나 연마기를 구해 보세요.'
  support.push(btn('discard','돌 내려놓기','minor'))
 }else{
  title=m?label(m):'아직은 빈 작업대'
  line=m?(m.gold?'황금으로 변환했습니다.':t.cost?'돌의 연금력이 '+cost+' 필요해요.':'고물을 팔거나 도구로 가공해 보세요.'):'해변에 나가 몽돌과 금속을 주워 오세요.'
 }
 if(m){
  if(collectable(m))cmds.push(btn('display',I('gem')+' 진열하기','cream'))
  if(plastic(m)&&(!a||a.power))line=s.owned.press?'압착한 수지는 팔거나 장신구에 쓸 수 있어요.':'병과 포장재를 세 개 분리하면 재생 수지가 돼요.'
  if(m.kind==='cab'&&s.owned.polish){
   if(s.junk.some(u=>u.kind==='resin'))cmds.push(btn('pendant','장신구 만들기','cream'))
   else support.push('<span>장신구 제작에는 재생 수지 한 개가 필요해요.</span>')
  }
  if(m.gold&&!m.fine&&s.owned.forge)cmds.push(btn('forge','금세공 +'+money(worth(m)*(s.owned.forge2?.5:.25)),'cream'))
  if(drawable(m)&&s.owned.draw)cmds.push(btn('draw','금실 뽑기 · 200 C','cream'))
  if(m.kind==='wire'&&(!a||a.power))line='수지와 연마석을 골라 나침반이나 시계를 만들어 보세요.'
  if(eligible(m))support.push('<span>표본상 매입가　'+money(offer(s,m))+'</span>')
  else if(m.gold&&(!a||a.power)&&!s.owned.forge)line='판매 상자에 담은 뒤 닻별 상점에 가져가세요.'
 }
 if(!m&&s.sale.length&&(!a||a.tested)){
  const specialist=s.sale.every(eligible),{total}=crate(s,specialist)
  if(!a||a.power){
   title='판매 상자 · '+s.sale.length+'개'
   line='예상 판매가 '+money(total)+'　·　도착 후 판매를 확정하세요.'
  }
  const key=specialist?'collector':'shop'
  cmds.push(btn((practice?'market:':'go:')+key,I('walk',17)+destinations[key][0]+'으로','cream'))
 }
 if(ready(s)&&!s.lit)cmds.unshift(btn('gift',I('tower')+'반사판 기증','gold'))
 return `<section class="bench"><h3>${title}</h3><span>${line}</span><div class="craft flex">${cmds.join('')}</div>${support.length?'<div class="support flex">'+support.join('')+'</div>':''}</section>`
}
function render(){
 activeHint='';mouse=null;
 const m=v.mode
 if(m==='title'||m==='end')app.innerHTML=title(m==='end')
 if(m==='beach')app.innerHTML=coast()
 if(m==='desk'){
  const scroll=[...app.querySelectorAll('.traylist')].map(el=>el.scrollTop)
  if(!rock())stoneId=s.rocks[0]?.id
  if(!junk())junkId=s.junk[0]?.id
  v.furnish(s);v.bindTable(rock(),junk())
  app.innerHTML=top(true)+trays(true)+trays(false)+bench()+mission()+btn('back',K('R')+(practice?'본편으로':'일어서기'),'dark main back')
  app.querySelectorAll('.traylist').forEach((el,i)=>{
   el.scrollTop=scroll[i]||0
   const selected=el.querySelector('.selected')
   if(selected)selected.scrollIntoView({block:'nearest'})
  })
 }
 app.className=m+(m==='beach'&&quiet?' quiet':'')
}
function modal(name){
 app.inert=!!name
 dialog=name;v.keys.clear();drag=null;cancelCharge();if(name)unlock()
 
 if(!name){extra.innerHTML='';extra.className='';return}
 note.className=''
 let title='',inside=''
 if(name==='shop'){
  title=practice?'닻별 상점':destinations[v.place]?.[0]||'닻별 상점'
  if(guildDemo)title+=' · 성장 체험'
  inside=market(s,marketTab,btn,pic)
  if(guildDemo&&marketTab==='trade'&&rank(s)===0){
   inside='<p>첫 황금 나사를 팔아 120 C를 벌었어요. 쇠고리까지 팔면 세공사가 됩니다. 체험은 본편에 저장되지 않아요.</p>'+inside
  }
 }else if(name==='travel'){
  title='어디로 걸어갈까요?'
  inside=directions(s,btn,v.a)
 }else if(name==='crate'){
  title='판매 상자　'+s.sale.length+'개'
  inside=crateView(s,btn,pic,practice)
 }else if(name==='trash'){
  title=label(junk())+' 버리기'
  inside='<p>판매하면 '+money(worth(junk()))+'를 받을 수 있어요. 버린 물건은 되찾을 수 없어요.</p><div class="destLinks">'+btn('close','취소','store')+btn('dispose:'+junk().id,'그냥 버리기','store danger')+'</div>'
 }else if(name==='supplies'){
  title='감정 시약'
  inside='<p>돌 한 개에 한 방울을 씁니다. 처음 받은 다섯 방울을 다 쓰면 공구점에서 사거나 여기서 주문하세요.</p>'+supplies(s,btn)
  if(s.money<2)inside+='<p>병이나 표류목을 팔면 시약을 살 수 있어요.</p>'+btn(practice?'market':'go:shop',I('shop')+'닻별 상점으로','store')
 }else if(name==='ledger'){
  title='길드 장부'
  inside=ledger(s,btn)
 }else if(name==='storage'||name==='layout'){
  title='연금술 작업장'
  inside=workshop(s,btn,pic,slot,name==='layout')
  if(name==='layout')inside+=btn(practice?'market:tools':'go:tools',I('hammer',17)+'황동 공구점으로','store toolLink')
 }else if(name==='pack'){
  title='산책 가방'
  const all=[...s.junk,...s.rocks]
  const item=all.find(o=>o.id===peek)??all[0]
  const list=(bag,header,n)=>'<h3>'+header+' <small>'+n+'</small></h3>'+ (bag.map(o=>btn('peek:'+o.id,pic(o)+label(o),'thing '+(o===item?'chosen':''))).join('')||'<p>비어 있음</p>')
  const a=list(s.rocks,'몽돌',s.rocks.length+' / '+stoneLimit(s)),b=list(s.junk,'표류물',used(s)+' / '+junkLimit(s))
  const desc=item?'<canvas id="detail" width="400" height="245"></canvas><h3>'+label(item)+'</h3><p>'+description(item)+'</p><small>'+(item.kind==='stone'?(item.tested?'연금력 '+item.power:'미감정'):things[item.kind].size+'칸　·　'+money(worth(item)))+'</small>':'<div class="bagEmpty">'+emblem+'<p>파도가 무얼 두고 갔을까.</p></div>'
  inside='<div class="packLayout"><div class="bagList">'+a+b+'</div><div class="lore">'+desc+'</div></div>'
 }else if(name==='help'){
  title='산책 안내'
  inside=`<p>등대가 꺼진 뒤, 여울곶에는 다른 세상의 물건이 떠밀려 온다. 옛 연금술사가 남긴 메모에는 한 줄이 적혀 있다.</p>
  <blockquote>“그토록 찾아 헤맨 돌을, 나는 습관처럼 던져 버렸다.”</blockquote>
  <ol><li>WASD로 걷고 마우스나 방향키로 발밑을 봐요. 몽돌에 시선을 두고 클릭이나 ${K('E')}로 들어 보세요. 손등에 문양이 어리더라도 햇살 때문일지 몰라요.</li>
  <li>바다를 향해 마우스 왼쪽이나 ${K('E')}를 눌렀다 떼세요. 길게 누를수록 멀리 날아갑니다. ${K('F')} 또는 우클릭은 가방에 넣기, ${K('Q')}는 제자리, 휠로 돌을 돌려 봅니다.</li>
  <li>물건을 집으면 바로 담겨요. ${K('I')}로 살펴보세요. ${K('M')} 이동에서 목적지를 고르면 알아서 걸어가요. 작업장은 동쪽 솔숲길 끝에 있어요. 작업장 안쪽 작업대나 상점 앞에서 ${K('E')}를 누르세요.</li>
  <li>작업장에서 돌을 감정해 금속을 황금으로 바꾸고 상점에서 팔아 보세요. 돌을 금속이나 회전판 위로 끌어다 놓고 누른 채 문지르세요. 망치로 쪼갤 땐 돌 표면을 세 번 두드리세요. 환경 설정에서 간편 가공을 켤 수 있어요.</li>
  <li>돌 하나에 감정 시약 한 방울이 들어요. 돌 주머니 아래에서 추가로 주문하세요. 팔 물건을 판매 상자에 빼 두면 가방이 비어요. 닻별 상점에서 한 번에 팔거나 표본상에 희귀 표본만 팔 수 있어요.</li>
  <li>병과 포장재는 세 개를 손으로 분리하면 재생 수지 하나가 나와요. 압착기를 사면 한 개로 충분합니다.</li>
  <li>동전 표시를 눌러 길드 등급, 오늘의 표본 주문과 제작법을 확인하세요. 누적 판매 300 C부터 작업장을 넓히고 재료를 보관할 수 있어요.</li>
  <li>연마석과 재생 수지로 장신구를 만들 수 있어요. 보석이나 화석을 골라 진열장에 옮길 수도 있습니다.</li>
  <li>한 구역에서 병, 포장지, 밧줄, 나무 같은 쓰레기를 두 개 치우면 꽃이 피고 네 개를 치우면 게와 도요새가 돌아옵니다. 하루 쉬면 새로운 표류물이 밀려옵니다.</li></ol>
  <p class="keyguide">Shift 달리기　·　C 바다 보기　·　B 수첩　·　H 화면 표시　·　F3 성능　·　Esc 마우스 풀기 / 닫기<br>마우스가 풀리면 클릭으로 다시 둘러볼 수 있어요. 설정에서 드래그 조작도 고를 수 있어요.</p>`
 }else if(name==='book'){
  title='여울곶 수첩'
  const goals=[[s.sold>0,'황금으로 만든 물건 1개 팔기'],[s.cleaned>=6,'해변 고물 6개 수거  ('+s.cleaned+'/6)'],[s.owned.scrap,'고물 주머니 확장'],[s.lit||ready(s),'황금 철판 만들기  (연금력 10)'],[s.lit,'등대에 반사판 기증']]
  const coll=[...rockNames.map((n,i)=>['r'+i,n]),['warm','연금석'],['gold','첫 황금'],['resin','재생 수지'],['copper','구리'],['gem','사파이어'],['fossil','암모나이트'],['cab','연마석'],['pendant','장신구'],['wire','금실'],['fine','금세공품'],...Object.entries(designs).map(([k,[name]])=>[k,name]),...Object.entries(patterns).map(([k,[name]])=>[k,name])]
  inside=btn('ledger',I('book',16)+ranks[rank(s)][0]+'　·　길드 장부와 제작법'+I('arrow',15),'callout')+`<div class="route">솔숲길 끝 연금술 작업장　·　황동 공구점　·　표본상　·　닻별 상점</div><div class="log"><div><h3>등대지기의 의뢰</h3><p>“평생 돌을 찾다 떠난 분이 여기 계셨어요. 불빛이 돌아오면 그분도 돌아올지 모르죠. 황금 반사판 한 장과 깨끗한 해변을 부탁해요.”</p>
  ${goals.map(([ok,txt])=>'<p class="flex '+(ok?'done':'')+'">'+I(ok?'tick':'spark',16)+txt+'</p>').join('')}
  <p>바다를 보고 오른쪽 물가에서 철판을 찾아보세요. 작업장에서 힘이 센 돌이나 연결대로 금을 입힐 수 있어요.</p></div>
  <div><h3>발견 기록　${coll.filter(([k])=>s.found[k]).length} / ${coll.length}</h3>
  <div class="catalog">${coll.map(([k,n])=>'<span class="'+(s.found[k]?'found':'')+'">'+n+'</span>').join('')}</div>
  <p>던진 돌 ${s.tossed}개　·　황금 판매 ${s.sold}건</p></div></div>
  <div class="restoration"><h3>해변에 돌아온 생명</h3><p>구역마다 쓰레기를 두 개 치우면 꽃이 피고 네 개를 치우면 게와 도요새가 돌아와요. 금속은 제외됩니다.</p>
  <div class="zones">${coastNames.map((n,i)=>'<div><b>'+n+'</b>　'+s.tidy[i]+' / 4<small>'+(s.tidy[i]===4?'게와 도요새가 돌아옴':s.tidy[i]>=2?'바닷가에 꽃이 핌':'청소 중')+'</small></div>').join('')}</div></div>`
 }else if(name==='config'){
  title='환경 설정'
  inside=`<div class="settings">${btn('mute',I(opt.mute?'mute':'sound')+'소리　'+(opt.mute?'꺼짐':'켜짐'),'option')}${btn('quality',I('eye')+'화질　'+(opt.quality?'높음':'절약'),'option')}${btn('markers',I('aim')+'선택 테두리　'+(opt.markers?'켜짐':'꺼짐'),'option')}${btn('look',I('aim')+'시선　'+(opt.look&&!fallback?'마우스':'드래그'),'option')}${btn('simple',I('hammer')+'가공　'+(opt.simple?'간편':'직접 조작'),'option')}${btn('sway',I('return')+'걷기 흔들림　'+(opt.sway?'켜짐':'꺼짐'),'option')}${btn('help',I('book')+'산책 안내','option')}
  ${practice?btn('back',I('home')+'본편으로','option'):v.mode==='title'?btn('practice',I('gem')+'공방 체험','option')+btn('trial',I('coin')+'성장 체험','option'):btn('title',I('home')+'저장하고 타이틀로','option')}${btn('credit',I('sun')+'제작 정보','option')}</div>
  <p class="keyguide">${practice?'체험용 재료와 설정은 본편과 분리되며 저장되지 않습니다.':'이 브라우저에 자동 저장됩니다. 다른 브라우저를 사용하거나 파일 위치를 바꾸면 저장한 기록이 보이지 않을 수 있어요.'}</p>`
 }else if(name==='credit'){
  title='제작 정보'
  inside='<p>몽돌 연금술사 · 3D 시험판 0.5.2<br>우화 「버려진 마법의 돌」에서 출발한 여울곶 이야기</p><p>Ganges River Pebbles · Amal Kumar<br>Wood Table Large · Dimitrios Savva<br>Poly Haven / CC0</p><p>Waves Lapping a Pebbled Beach · apintofmild<br>Freesound #819474 / CC0</p><p>Hand Models for Godot XR Tools · Miodrag Sejic<br>손 모델과 피부 텍스처 / CC0</p><p>Three.js / MIT　·　Sculta</p>'
 }else if(name==='gift'){
  title='마지막 배가 올 시간'
  inside='<p>황금 철판을 등대의 반사판으로 보낼까요? 철판 한 장이 작업대에서 사라지고, 등대에 불이 들어옵니다. 그 뒤에도 산책을 계속할 수 있어요.</p>'+btn('deliver','반사판 보내기','gold main')
 }else if(name==='restart'){
  title='다시 첫날로 돌아갈까요?'
  inside='<p>지금까지 모은 돌과 수입, 작업장 장비를 지우고 다시 시작합니다.</p>'+btn('new','기록을 지우고 새로 시작','gold main')
 }else if(name==='batchPlate'){
  title='판매 상자에 황금 철판이 있어요'
  inside='<p>지금 팔면 등대에 보낼 반사판을 새로 만들어야 해요. 다른 물건과 함께 팔까요?</p>'+btn('batchYes','전체 '+money(crate(s).total)+'에 판매','gold main')
 }else if(name==='sellPlate'){
  title='반사판으로 쓸 수 있는 철판이에요'
  inside='<p>지금 팔면 등대에 보낼 황금 철판을 새로 만들어야 해요.</p>'+btn('sellYes',money(worth(junk()))+'에 판매','gold main')
 }
 extra.className='veil'
 extra.innerHTML=`<article class="dialog ${name}" role="dialog" aria-modal="true"><div class="dialogTitle flex"><h2>${title}</h2>${name==='shop'?travel()+cash():name==='supplies'?cash():''}${ico('close','close','닫기')}</div>${inside}</article>`
 if(name==='layout')v.inspect($('#furnishing'),{kind:'furniture',s,slot})
 if(name==='pack'&&$('#detail')){const all=[...s.junk,...s.rocks];v.inspect($('#detail'),all.find(o=>o.id===peek)??all[0])}
}
function changed(){render();save()}
function setScene(x,walking=false){
 if(v.mode==='beach')v.settle(s)
 modal('');note.className='';v.mode=x;
 if(x!=='beach')unlock()
 audio(!opt.mute,x==='desk')
 if(x==='beach'){v.season(s);if(s.held)v.pick(s.held,1.6);if(!walking)lock()}
 render();save()
}
function travelTo(key){
 if(!Object.hasOwn(destinations,key)||practice)return
 if(s.held)return toast('손에 든 돌을 먼저 챙기거나 내려놓으세요.')
 if(v.mode==='desk'){
  if(key==='desk')return
  s.mode='beach';setScene('beach',true)
 }else modal('')
 unlock();quiet=false;v.navigate(key);changed()
}
function arrive(key){
 if(key==='desk'){
  s.pos=[v.a.x,v.a.z,v.a.yaw,v.a.pitch];s.mode='desk';setScene('desk');return
 }
 changed()
 if(key==='blocked')return toast('길이 막혀 멈췄어요.')
 if(key==='shore'){toast('몽돌해변에 도착했어요.',true);return}
 marketTab=key==='shop'?'trade':key
 modal('shop')
}
function grab(o){
 if(!o||s.held||dialog||v.path||v.mode!=='beach')return
 if(o.kind==='stone'){
  s.held=o;v.pick(o);sound('pickup')
 }else{
  const section=zone(o.x),before=s.tidy[section]
  const msg=take(s,o)
  if(msg){toast(msg+(o.kind==='plate'&&!s.owned.scrap?' 상점에서 주머니를 키워 보세요.':''));return}
  peek=o.id;v.remove(o);sound(things[o.kind].cost?'metal':'pickup');toast(label(o)+'  +1　·　I 가방',true,1200)
  if(litter(o)&&before!==s.tidy[section]){
   const count=s.tidy[section]
   const effect=count===4?'게와 도요새가 돌아왔어요!':count===2?'바닷길에 꽃이 피었어요.':label(o)+'  +1'
   if(count%2===0){sound('return');v.refreshShadow()}
   toast(coastNames[section]+'   '+count+' / 4　·　'+effect,true,2450)
  }
 }
 changed()
}
function finishCraft(act,a,m,style){
  if(act==='test'){
   if(!test(s,a)){render();return}
   sound(a.power?'warm':'cold')
   toast(a.power?'온기가 남았어요.  연금력 '+a.power:'차갑게 식었어요.  연금력 0',!!a.power)
  }else if(act==='gild'){
   if(gild(s,a,m))toast(label(m)+' 완성  ·  '+money(worth(m)),true)
  }else{
   let result=work(s,a,m,act,style)
   if(result===true)toast(act==='recycle'?'수지 조각 +1　·　'+s.flakes+' / 3':'돌가루만 남았어요.')
   else if(result){junkId=result.id;toast((result.mark&&eligible(result)?'희귀 표본　':'')+label(result)+'  ·  '+money(worth(result)),true)}
  }
 changed()
}
function showJob(next){
 note.className=''
 job=next;drag=null
 app.className='desk engaged'
 app.innerHTML=atelier(btn,job)
 v.tools.begin({...job,done:()=>{
  job=null;finishCraft(next.action,next.stone,next.metal)
 }})
}
function endJob(){
 v.tools.clear();job=null;render()
}
function showcase(index=0){
 showJob({action:'exhibit',index,items:s.cabinet})
}
function craftMenu(k,val){
 if(v.tools.finishing)return
 if(k==='leaveJob'){endJob();return}
 if(k==='focus'&&job.items?.[+val]){sound('ui');showJob({...job,index:+val});return}
 const {action:act,index,items,stone:a,metal:m}=job
 if(k==='withdraw'&&act==='exhibit'){
  const selected=items[index]
  if(!selected)return
  if(!display(s,selected.id,false))return toast('고물 주머니에 한 칸을 비워 주세요.')
  junkId=selected.id;save();endJob();sound('pickup');return
 }
 if(k==='assemble'&&act==='design'){
  const style=items[index].style
  if(!recipe(s,style).ok)return
  endJob();doCraft('pendant',a,m,style,true)
 }else if(k==='easy'&&!items){
  endJob();doCraft(act,a,m,null,true)
 }
}
function doCraft(act,a,m,style='clock',automatic=false){
 if(act==='test'&&(!s.reagent||a?.tested))return
 if(!a&&['test','gild','hammer','polish'].includes(act))return
 if(['hammer','polish'].includes(act)){
  if(!s.owned[act]||!a.tested||a.power)return
  if(used(s)>=junkLimit(s))return toast('고물 주머니에 한 칸을 비워 주세요.')
 }
 if(act==='gild'&&(!m||m.gold||!things[m.kind].cost||power(s,a)<things[m.kind].cost))return
 if(!automatic){
  if(act==='pendant'){
   const items=Object.keys(designs).map(style=>{
    const plan=recipe(s,style)
    return {...m,kind:'pendant',style,pure:plan.pure,plan}
   })
   showJob({action:'design',index:0,items,stone:a,metal:m});return
  }
  if(!opt.simple&&['gild','polish','hammer'].includes(act)){
   showJob({action:act,stone:a,metal:m});return
  }
 }
 app.classList.add('busy')
 const info={recycle:'쓸 만한 조각을 골라내는 중',draw:'금실을 뽑아 감는 중',test:'온기를 확인하고 있어요',gild:'금속에 돌을 대는 중',hammer:'결을 따라 쪼개는 중',polish:'표면을 다듬는 중',press:'수지로 압착하는 중',forge:'물결무늬를 새기는 중',pendant:'장신구에 돌을 끼우는 중'}
 $('.bench').innerHTML='<h3>'+info[act]+'</h3><div class="bar"></div>'
 const duration=act==='test'?.78:act==='hammer'?.89:1.04
 setTimeout(()=>sound(act==='gild'||act==='forge'?'gold':act==='hammer'||act==='press'?act:'metal'),duration*430)
 v.animate(act,duration,()=>finishCraft(act,a,m,style))
}
function action(str,strength=0){
 if(!v||v.busy||!str)return
 const [k,val]=str.split(':'),a=rock(),m=junk()
 if(job){craftMenu(k,val);return}
 if(k==='stop'&&v.path){v.navigate(null);changed();return}
 if(k==='travel'&&!practice){
  if(s.held)return toast('손에 든 돌을 먼저 챙기거나 내려놓으세요.')
  if(v.path){v.navigate(null);changed()}
  modal('travel');return
 }
 if(k==='go'){travelTo(val);return}
 if(k==='trial'||k==='practice'||(practice&&k==='back')){
  const url=new URL(location.href)
  if(practice)url.searchParams.delete('workshop')
  else url.searchParams.set('workshop',k==='trial'?'guild':'1')
  location.assign(url.href);return
 }
 if(practice&&k==='sleep'){
  s=practiceBench(guildDemo);slot=0;stoneId=junkId=undefined;render();toast('체험용 재료를 다시 준비했어요.',true);return
 }
 if(k==='close'){if(['batchPlate','sellPlate'].includes(dialog)){modal('shop');return}modal('');lock();return}
 if(k==='market'&&practice){marketTab=val==='tools'||val==='collector'?val:'trade';modal('shop');return}
 if(v.mode==='desk'){
  if(k==='layout'){slot=s.owned.lab&&val==='3'?3:0;modal(k);return}
  if(k==='storage'&&s.owned.lab){modal(k);return}
  if(dialog==='layout'){
   if(k==='slot')slot=+val
   else if(k==='place'&&place(s,slot,val)){sound('pickup');v.furnish(s);v.refreshShadow();save()}
   else return
   modal('layout');return
  }
  if(dialog==='storage'&&(k==='deposit'||k==='retrieve')){
   const scroll=[...document.querySelectorAll('.lockers section>div')].map(el=>el.scrollTop)
   const item=transfer(s,+val,k==='deposit')
   if(!item)return toast(k==='deposit'?'서랍에 자리가 모자라요.':'주머니에 자리가 모자라요.')
   if(k==='retrieve'){
    if(item.kind==='stone')stoneId=item.id
    else junkId=item.id
   }
   sound('pickup');changed();modal('storage')
   document.querySelectorAll('.lockers section>div').forEach((el,i)=>el.scrollTop=scroll[i])
   return
  }
 }
 if(v.mode==='desk'&&!dialog){
  if(k==='supplies'||k==='crate'||(k==='trash'&&m)){modal(k);return}
  if(k==='box'&&m&&packSale(s,m.id,true)){
   sound('pickup');changed();toast(label(m)+' → 판매 상자　·　'+things[m.kind].size+'칸 비웠어요.',true,1500);return
  }
  if(k==='stow'&&s.owned.lab){
   if(!transfer(s,+val,true))return toast('서랍에 자리가 모자라요.')
   changed();sound('pickup');toast('서랍에 보관했어요.');return
  }
 }
 if(k==='unbox'&&dialog==='crate'){
  if(!packSale(s,+val,false))return toast('고물 주머니에 자리를 더 비워 주세요.')
  junkId=+val;changed();modal(s.sale.length?'crate':'');sound('pickup');return
 }
 if(k==='dispose'&&dialog==='trash'&&m?.id===+val){
  dispose(s,+val);modal('');sound('ui');changed();toast(label(m)+' 버림');return
 }
 if(k==='buyDose'&&['shop','supplies'].includes(dialog)){
  if(restock(s,+val)){
   changed();modal(dialog==='shop'?'shop':'');sound('coin');toast('감정 시약 +'+val+'회분',true)
  }
  return
 }
 if((k==='batch'&&dialog==='shop')||(k==='batchYes'&&dialog==='batchPlate')){
  const specialist=marketTab==='collector'
  if(!s.lit&&k==='batch'&&!specialist&&s.sale.some(o=>o.gold&&o.kind==='plate')){modal('batchPlate');return}
  const prev=rank(s),{total,items}=crate(s,specialist,true)
  if(!total)return
  sound(prev===rank(s)?'coin':'warm');changed();modal('shop')
  toast(items.length+'개 판매　+'+money(total)+(prev===rank(s)?'':'　·　'+ranks[rank(s)][0]+' 승급!'),true)
  return
 }
 if(['ledger','pack','book','help','credit','config','gift','restart'].includes(k)){
  sound('ui');modal(k);return
 }
 if(['mute','quality','markers','look','simple','sway'].includes(k)){
  if(k==='look'&&fallback)opt.look=false
  opt[k]=+!opt[k];if(k==='sway')v.sway(opt.sway);if(k==='look')fallback=!canvas.requestPointerLock;if(k==='quality')v.quality(opt.quality);audio(!opt.mute,v.mode==='desk');changed();if(dialog)modal(dialog);return
 }
 if(k==='new'||k==='start'){
  if(k==='new'){s=reset();slot=0;quiet=false;peek=undefined;stoneId=junkId=undefined}
  setScene(s.mode);return
 }
 if(k==='title'){v.settle(s);save();setScene('title');return}
 if(k==='continue'){beach(s);setScene('beach');return}
 if(k==='deliver'&&deliver(s)){
  s.mode='desk';setScene('end');sound('end');return
 }
 if(k==='peek'){peek=+val;const y=$('.bagList').scrollTop;modal('pack');$('.bagList').scrollTop=y;return}
 if(k==='tab'&&dialog==='shop'){marketTab=val;modal('shop');sound('ui');return}
 if(k==='sleep'&&v.mode==='desk'){beach(s);setScene('beach');return}
 if(k==='buy'&&dialog==='shop'){
  if(buy(s,val)){
   sound('coin');v.furnish(s);v.refreshShadow();const y=$('.stockList').scrollTop;changed();modal('shop');$('.stockList').scrollTop=y
   toast(shop[val][0]+' 구입',true)
  }
  return
 }
 if((['trade','appraise'].includes(k)&&dialog==='shop')||(k==='sellYes'&&dialog==='sellPlate')){
  if(k!=='sellYes')junkId=+val
  const m=junk()
  if(!m)return
  if(k==='trade'&&m.kind==='plate'&&m.gold&&!s.lit){modal('sellPlate');return}
  const prev=rank(s),n=sell(s,m.id,k==='appraise')
  if(!n)return
  const promotion=prev!==rank(s)
  sound(promotion?'warm':'coin');changed();modal('shop')
  toast(label(m)+' 판매  +'+money(n)+(promotion?'　·　'+ranks[rank(s)][0]+' 승급! 새 장비가 들어왔어요.':''),true,promotion?3500:1750)
  return
 }
 if(dialog)return
 if(v.mode==='beach'){
  if(v.path)return
  if(k==='hold'&&!s.held){
   if(v.selected)return grab(v.selected)
   if(v.place)arrive(v.place)
   return
  }
  if(!s.held)return
  if(k==='bag'){
   const held=s.held,msg=take(s,held)
   if(msg)return toast(msg)
   cancelCharge();v.release();peek=held.id;toast(label(held)+'  ·  돌 주머니에 보관',true,1100);sound('pickup')
  }else if(k==='toss'||k==='down'){
   if(k==='toss')thrown(s,s.held)
   v.release(k==='down',k==='toss',strength);s.held=null;cancelCharge()
  }else return
  changed()
 }else if(v.mode==='desk'){
  if(k==='exhibit'){showcase();return}
  if(k==='display'&&collectable(m)){
   if(!display(s,m.id,true))return toast('진열장이 가득 찼어요. 먼저 표본을 하나 꺼내 주세요.')
   save();sound('warm');showcase(s.cabinet.length-1);return
  }
  if(k==='back'){s.mode='beach';setScene('beach');return}
  if(k==='select'){
   if(s.rocks.some(o=>o.id===+val))stoneId=+val
   else junkId=+val
   sound('pickup')
  }else if(k==='discard')work(s,a,m,'discard')
  else if(['test','gild','hammer','polish','recycle','press','pendant','forge','draw'].includes(k)){doCraft(k,a,m);return}
  changed()
 }
}
const locked=()=>document.pointerLockElement===canvas
let charge=null,drag=null,quiet=false
function cancelCharge(){charge=null;v?.wind(0)}
function startCharge(which){
 if(charge||!s.held||dialog||v.mode!=='beach')return
 charge={which,at:performance.now(),clock:time}
}
function amount(){
 if(!charge)return 0
 return Math.min(1,Math.max(0,(Math.max((performance.now()-charge.at)/1000,time-charge.clock)-.1)/1.04))
}
function releaseCharge(which){
 if(charge?.which!==which)return
 const strength=amount()
 if(!dialog&&s.held&&v.mode==='beach')action('toss',strength)
 cancelCharge()
}
function lock(){
 if(locked()||!opt.look||fallback||dialog||v.mode!=='beach'||!canvas.requestPointerLock)return
 try{canvas.requestPointerLock()?.catch(()=>{fallback=!locked()})}catch{fallback=true}
}
function unlock(){if(locked())document.exitPointerLock()}
function inputs(){
 document.addEventListener('pointerlockerror',()=>{fallback=true})
 document.addEventListener('pointerlockchange',()=>{
  mouse=drag=null
  if(!locked()){v.keys.clear();cancelCharge()}
  else if(dialog||v.mode!=='beach')unlock()
 })
 document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(b){
   if(dialog&&!extra.contains(b))return
   b.blur()
   if(b.dataset.act!=='toss'||e.detail===0)action(b.dataset.act)
  }else if(e.target===extra)action('close')
 })
 document.addEventListener('pointerdown',e=>{
  if(dialog||v.busy)return
  const act=e.target.closest('[data-act]')?.dataset.act
  if(e.button===0&&act==='toss'){startCharge('mouse');return}
  if(e.target!==canvas||v.path)return
  if(job){if(e.button===0){canvas.setPointerCapture(e.pointerId);v.tools.down(e.clientX,e.clientY)}return}
  if(e.button===2&&s.held&&v.mode==='beach'){action('bag');return}
  if(e.button!==0)return
  if(v.mode==='beach'&&locked()){
   if(s.held)startCharge('mouse')
   else action('hold')
   return
  }
  if(v.mode==='beach'&&opt.look&&!fallback&&canvas.requestPointerLock&&e.pointerType==='mouse'){
   lock()
   // A click after leaving pointer lock only recaptures the view.
   return
  }
  drag={x:e.clientX,y:e.clientY,l:0}
  if(v.mode==='beach'&&s.held)startCharge('drag')
  canvas.setPointerCapture(e.pointerId)
 })
 document.addEventListener('mousemove',e=>{
  if(dialog||!locked()||v.mode!=='beach')return
  if(Math.abs(e.movementX)>innerWidth*.8||Math.abs(e.movementY)>innerHeight*.8)return
  v.rotate(e.movementX,e.movementY)
 })
 document.addEventListener('pointermove',e=>{
  if(dialog||locked())return
  if(job){v.tools.move(e.clientX,e.clientY);return}
  if(drag){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   drag.l+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY
   if(drag.l>4){if(charge?.which==='drag')cancelCharge();v.rotate(dx,dy)}
   mouse=null
  }else mouse=(!opt.look||fallback)&&e.target===canvas?[e.clientX,e.clientY]:null
 })
 document.addEventListener('pointerup',e=>{
  if(job){if(e.button===0)v.tools.release();return}
  if(e.button===0)releaseCharge('mouse')
  if(!drag)return
  if(!dialog&&drag.l<6&&v.mode==='beach'&&s.held)releaseCharge('drag')
  else if(!dialog&&drag.l<6&&v.mode==='beach'&&!s.held){
   const o=v.hit(e.clientX,e.clientY)
   if(o)grab(o)
   else if(v.place)action('hold')
  }
  drag=null
 })
 document.addEventListener('pointercancel',()=>{v.tools.stop();drag=null;v.keys.clear();cancelCharge()})
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('wheel',e=>{if(s.held&&!dialog){e.preventDefault();v.spin(e.deltaY*.006)}},{passive:false})
 addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||v.busy)return
  const c=e.code
  if(job){
   if(c==='Escape')action('leaveJob')
   if(job?.items&&['ArrowLeft','ArrowRight'].includes(c)&&job.items.length)action('focus:'+((job.index+job.items.length+(c==='ArrowRight'?1:-1))%job.items.length))
   return
  }
  if(!e.repeat&&c==='KeyM'&&!practice&&['desk','beach'].includes(v.mode)){
   e.preventDefault()
   if(!dialog||dialog==='shop')action('travel')
   else if(dialog==='travel')action('close')
   return
  }
  if(v.path&&!dialog&&['Escape','KeyA','KeyW','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(c)){
   action('stop')
   if(c==='Escape')return
  }
  if(c==='Escape'&&!e.repeat){if(locked())unlock();else action(dialog?'close':'config');return}
  if(c==='Tab'&&v.mode==='beach')e.preventDefault()
  if(e.repeat)return
  if(dialog){
   if((dialog==='pack'&&(c==='KeyI'||c==='Tab'))||(dialog==='book'&&c==='KeyB'))action('close')
   return
  }
  if(['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowRight','ArrowLeft','ArrowDown','ShiftLeft','ShiftRight'].includes(c)){
   e.preventDefault();v.keys.add(c);mouse=null;return
  }
  if(c==='KeyB'&&['desk','beach'].includes(v.mode))action('book')
  if(v.mode==='beach'){
   if(c==='KeyE'){e.preventDefault();if(s.held)startCharge('e');else action('hold');return}
   if(c==='KeyC')v.resetLook()
   if(c==='F3'){e.preventDefault();report=!report;then=performance.now()/1000;frames=fps=0}
   if(c==='KeyH'){quiet=!quiet;app.classList.toggle('quiet',quiet)}
   const cmd={KeyQ:'down',KeyF:'bag',KeyI:'pack',Tab:'pack',KeyR:'hold'}
   if(cmd[c]&&(c!=='KeyR'||v.place)){e.preventDefault();action(cmd[c])}
  }else if(v.mode==='desk'&&c==='KeyR')action('back')
  else if(c==='Enter'&&v.mode==='title'&&document.activeElement.tagName!=='BUTTON')action('start')
 })
 addEventListener('keyup',e=>{v.keys.delete(e.code);if(e.code==='KeyE')releaseCharge('e')})
 addEventListener('blur',()=>{v.tools.stop();drag=null;v.keys.clear();cancelCharge();save()})
 addEventListener('pagehide',()=>{v.settle(s);save()})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){audio(false);save()}
  else if(!opt.mute&&v.mode!=='title')audio(true,s.mode==='desk')
 })
}
function hud({selected:q,place,walking,casting}){
 const {x,z}=v.a
 const prof=$('#prof')
 prof.hidden=!report
 if(report){
  const n=v.stats
  frames++
  const moment=performance.now()/1000
  if(moment-then>.55){fps=Math.round(frames/(moment-then));frames=0;then=moment}
  prof.dataset.stats=JSON.stringify(n)
  prof.textContent='표층 '+n.surface.toLocaleString('ko-KR')+'개　 ·　 원경 이미지 '+n.imageDraws+'/'+n.images+'구역\n3D 몽돌 '+n.active+'개　 ·　 '+n.draws+'회 묶음 렌더링\n3D 돌 삼각형 '+n.triangles.toLocaleString('ko-KR')+'개　 ·　 '+(fps||'…')+' FPS'
 }
 const loc=z<.55?'물가':z<8.19?'여울곶 몽돌해변':z>13.2+SHIFT?'연금술 작업장':z>13.2?'솔숲길':destinations[place]?.[0]||'바닷길'
 if($('#place').textContent!==loc)$('#place').textContent=loc
 if(walking&&time-step>((v.keys.has('ShiftLeft')||v.path?.speed>3.7)?.29:.394)){sound('walk');step=time}
 if(v.path){
  const {remaining,length}=v.path
  const text=Math.ceil(remaining)+' m'
  if($('#metres').textContent!==text)$('#metres').textContent=text
  $('#walkBar i').style.transform='scaleX('+(length?1-remaining/length:1)+')'
  return
 }
 const aiming=locked()||(opt.look&&!fallback)||!mouse
 $('#wander').hidden=casting
 $('#aim').hidden=casting||!!s.held||!aiming||!opt.markers
 let hint=charge?'손을 놓으면 던집니다':s.held?'마우스 휠로 돌려 보기':place==='desk'?'감정과 연금술':place?destinations[place][1]:
 z>13.2+SHIFT?'안쪽 작업대에 다가가세요':z>13.2?'돌길을 따라 작업장 안으로 들어가세요':z>=8.19?'동쪽 솔숲길 끝에 연금술 작업장이 있어요　·　M 이동':
 !locked()&&opt.look&&!fallback?'클릭으로 둘러보기　·　방향키 시선　·　I 가방':
 s.tossed+s.cleaned+s.rocks.length<3?'WASD 걷기　·　'+(locked()?'마우스':'드래그')+'로 둘러보기　·　B 수첩':''
 if(hint!==$('#guide').textContent)$('#guide').textContent=hint
 if(!s.held){
  const info=q?label(q)+(q.kind==='stone'?' 집기':' 줍기'):place==='desk'?'작업대 사용':place?'상점 둘러보기':z<8.19?'발밑 살펴보기':''
  if(activeHint!==info||!info){
   activeHint=info;$('#target').textContent=info
   const button=$('#target').parentElement
   button.disabled=!q&&!place
   button.hidden=!info||(!place&&!q&&s.tossed+s.cleaned+s.rocks.length>2)
  }
 }
}
function loop(now){
 let delta=Math.max(0,(now-oldTime)/1000),dt=Math.min(.11,delta);oldTime=now
 if(!document.hidden){
  time+=Math.min(.37,delta)
  if(charge)v.wind(amount())
  let data=v.render(s,time,dt,mouse,!!dialog,sound,opt.markers&&!quiet)
  if(data.arrived)arrive(data.arrived)
  else if(v.mode==='beach'&&!dialog)hud(data)
 }
 requestAnimationFrame(loop)
}
app.innerHTML='<div class="loading">'+emblem+'<p>여울곶으로 가는 중</p></div>'
makeView(canvas).then(view=>{
 v=view;v.sway(opt.sway);v.season(s);v.saveOnLand(save);v.quality(opt.quality)
 if(practice){
  v.mode='desk'
  document.addEventListener('pointerdown',()=>audio(!opt.mute,true),{once:true})
 }
 render();inputs();if(guildDemo)modal('shop');requestAnimationFrame(loop)
}).catch(error=>{
 console.error(error)
 app.innerHTML='<div class="loading">3D 화면을 열지 못했습니다. 하드웨어 가속을 켠 최신 Chrome 또는 Safari에서 열어 주세요.</div>'
})
