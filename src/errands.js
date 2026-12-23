import {label,worth,things,money,eligible,plastic,crate,dosePrice} from './model.js'
import {icon as I} from './icons.js'
import {door} from './coast.js'
import {destinations,route} from './navigation.js'

export function trayActions(s,btn,m,stoneTray){
 if(stoneTray)return '<div class="trayFoot">'+btn('supplies',I('vial',17)+'감정 시약 <b>'+s.reagent+'회분</b>'+I('plus',14),'rowLink refill'+(!s.reagent?' depleted':''))+'</div>'
 const manual=btn('recycle',I('recycle',16)+(s.flakes===2?'수지 완성 · 2/3':'분리하기 · '+s.flakes+'/3'),'process',false,'병과 포장재를 세 개 분리하면 재생 수지가 돼요.')
 const recycle=s.owned.press?btn('press',I('recycle',16)+(s.owned.press2?'맑은 수지로 압착':'재생 수지로 압착'),'process')+(s.flakes?manual:''):'<small class="yield">3개 분리하면 재생 수지 1개</small>'+manual
 const controls=m?
  (plastic(m)?recycle:'')+
  btn('box',I('box',16)+'판매 상자에 담기','setAside')+
  '<div class="tidy">'+(s.owned.lab?btn('stow:'+m.id,'서랍에 보관'):'')+btn('trash',I('bin',14)+'버리기')+'</div>':''
 return '<div class="trayFoot">'+controls+
 btn('crate',I('box',16)+'판매 상자 <b>'+s.sale.length+'</b>'+I('arrow',15),'rowLink crateLink')+'</div>'
}
export function crateView(s,btn,pic,practice){
 const {total}=crate(s),special=crate(s,true)
 const list=s.sale.map(o=>btn('unbox:'+o.id,pic(o)+'<span>'+label(o)+'<small>'+things[o.kind].size+'칸 · '+money(worth(o))+(eligible(o)?' · 표본상 추천':'')+'</small></span><strong>되담기</strong>','tradeLine')).join('')
 const sale=(k,name,n)=>btn(practice?'market:'+k:'go:'+k,I('shop',16)+name+' · '+money(n)+I('arrow',16),'store')
 return '<p>따로 뺀 물건은 주머니 칸을 쓰지 않아요. 상점에 도착하면 판매할 수 있어요.</p>'+
 '<div class="tradeList boxed">'+(list||'<p>고물 주머니에서 팔 물건을 골라 옮겨 보세요.</p>')+'</div>'+
 (total?'<div class="destLinks">'+sale('shop','닻별 상점 · 전체',total)+(special.total?sale('collector','표본상 · 표본만',special.total):'')+'</div>':'')
}
export function supplies(s,btn){
 return '<div class="supplyBar">'+I('vial',22)+'<span>감정 시약　<b>'+s.reagent+'회분</b></span>'+
 [1,5].map(n=>btn('buyDose:'+n,n+'회분 · '+money(n*dosePrice),'store',s.money<n*dosePrice)).join('')+'</div>'
}
export function directions(s,btn,a){
 return '<p>목적지까지 길을 따라 걸어요. WASD 또는 Esc로 언제든 멈출 수 있어요.</p><div class="destinations">'+
 Object.entries(destinations).map(([key,[name,info,icon]])=>{
  const here=key==='desk'?s.mode==='desk':door(a)===key
  const distance=here?'현재 위치':Math.ceil(route(a,key).length)+' m'
  return btn('go:'+key,I(icon,24)+'<span>'+name+'<small>'+info+'</small></span><b>'+distance+'</b>'+(here?'':I('arrow',17)),'tradeLine',here)
 }).join('')+'</div>'
}
