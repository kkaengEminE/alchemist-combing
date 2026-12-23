import {supplies} from './errands.js'
import {rank,ranks,shop,requirement,money,furniture,furnitureOwned} from './guild.js'
import {crate,label,worth,things,offer,eligible,premium,specimenOrder,designs,stoneLimit,junkLimit,used,stored,storageLimit} from './model.js'
import {icon as I} from './icons.js'

function grade(s){
 const level=rank(s),[name,min]=ranks[level],next=ranks[level+1]
 const pct=next?(s.revenue-min)/(next[1]-min)*100:100
 return `<section class="guild">
  <div class="badge">${I(['stone','hammer','gem','spark'][level],24)}</div>
  <div class="standing"><div><strong>${name}</strong><span>누적 판매　${money(s.revenue)}</span>
  <span>${next?next[0]+'까지 <b>'+money(next[1]-s.revenue)+'</b>':'최고 등급'}</span></div>
  <div class="gauge"><i style="width:${pct}%"></i></div></div></section>`
}
const orderName=s=>({cab:'희귀 연마석',gem:'사파이어',fossil:'암모나이트'})[specimenOrder(s)]
function request(s){
 return `<div class="commission">${I('eye',21)}<b>${s.day}일차 주문　${orderName(s)}</b>
 <span>${s.orderDay===s.day?'납품 완료　·　내일 새 주문이 들어와요.':'오늘 한 점은 기본가의 150%를 드려요.'}</span></div>`
}
function purchases(s,tab,btn){
 const cards=Object.entries(shop).filter(([,o])=>(o[6]||'tools')===tab)
 const group=cards.map(([k,[title,desc,cost,icon,level]])=>{
  const lock=requirement(s,k),have=s.owned[k]
  const pricing=have?I('tick')+' 보유 중':money(cost)
  return btn('buy:'+k,I(icon,23)+'<div>'+title+'<small>'+desc+'</small></div><b>'+pricing+
   (!have&&lock?'<small>'+lock+'</small>':'')+'</b>','upgrade '+(have?'bought':level>rank(s)?'future':''),!!lock)
 })
 return '<div class="shops">'+group.join('')+'</div>'
}
export function market(s,tab,btn,pic){
 const choices={trade:'고물 매입',collector:'표본상',tools:'도구와 장비',lab:'작업장'}
 const options=Object.entries(choices).map(([key,title])=>btn('tab:'+key,title+(key==='collector'&&(s.junk.some(eligible)||s.sale.some(eligible))?' ◆':''),tab===key?'here':'')).join('')
 const specialist=tab==='collector'
 let body='',intro=''
 if(tab==='trade'||specialist){
  if(specialist)intro=request(s)+'<p>사파이어, 암모나이트, 희귀 무늬 연마석은 언제나 기본가의 125%에 매입합니다.</p>'
  else if((s.junk.some(eligible)||s.sale.some(eligible)))intro=btn('tab:collector',I('gem')+'표본상이 더 높은 값을 쳐 주는 물건이 있어요.'+I('arrow',15),'callout')
  const box=crate(s,specialist)
  const summary=box.items.length?'<div class="batch">'+I('box',21)+'<span>판매 상자 · '+(specialist?'표본만 ':'')+box.items.length+'개<small>'+box.items.map(label).join(' · ')+'</small></span>'+
   btn('batch','일괄 판매　'+money(box.total),'gold main')+'</div>':''
  const items=s.junk.filter(o=>!specialist||eligible(o))
  const list=items.map(o=>{
   const value=specialist?offer(s,o):worth(o)
   const hint=specialist?'기본 '+money(worth(o))+(premium(s,o)?' · 오늘의 주문':''):eligible(o)?'표본상 '+money(offer(s,o)):o.kind==='plate'&&o.gold&&!s.lit?'등대 반사판 후보':''
   return btn((specialist?'appraise:':'trade:')+o.id,pic(o)+'<span>'+label(o)+(hint?'<small>'+hint+'</small>':'')+'</span><strong>판매　'+money(value)+'</strong>','tradeLine'+(specialist&&premium(s,o)?' priority':''))
  }).join('')
  const empty=specialist?'망치로 발견한 보석이나 화석, 연마기에 돌을 갈아 얻은 희귀 표본을 가져오세요.':'가방이 비었어요. 해변에서 주운 물빛 병 네 개면 압착기 한 대 값이에요.'
  body=summary+'<div class="tradeList">'+(list||(!summary?'<p class="marketEmpty">'+empty+'</p>':''))+'</div>'
 }else{
  intro='<p class="guidance">'+(tab==='lab'?'작업장을 넓히면 작업대에서 재료를 맡기고 설비 세 자리를 더 쓸 수 있어요.':'장비는 한 번 사면 계속 사용할 수 있어요. 돈을 써도 등급은 유지돼요.')+'</p>'
  body=(tab==='tools'?supplies(s,btn):'')+purchases(s,tab,btn)
 }
 return grade(s)+'<div class="tabs flex">'+options+'</div>'+intro+'<div class="stockList">'+body+'</div>'
}
export function ledger(s,btn){
 const levels=ranks.map(([name,at,desc],i)=>`<div class="milestone ${i===rank(s)?'now':''}">${I(i<=rank(s)?'tick':'spark',16)}<b>${name}</b><span>${money(at)}</span>${desc}</div>`).join('')
 const plans=Object.entries(designs).map(([k,[title,,base,keys]])=>{
  return `<div><b>${title}</b><span>${money(base)}</span><small>${['연마석','수지',...keys.map(key=>things[key].n)].join(' + ')}${k==='watch'?' · 시계 선반':''}</small></div>`
 }).join('')
 return grade(s)+`<div class="totals"><span>오늘 판매 <b>+${money(s.daySales)}</b></span><span>오늘 지출 <b>−${money(s.daySpent)}</b></span><span>잔액 <b>${money(s.money)}</b></span></div>
 ${request(s)}<h3>길드 등급</h3>${levels}
 <h3>장신구 제작법　·　기본가</h3><div class="plans">${plans}</div>
 <p>재생 수지와 연마석을 고르세요. 쇠고리와 톱니바퀴는 금을 입히기 전에 씁니다. 금선 인발기에 황금 나사나 황금 구리를 넣으면 금실이 나와요. 수지와 연마석의 품질, 희귀 무늬 값은 장신구에도 더해집니다.</p>`+
 btn('book',I('return')+' 수첩으로','store')
}
export function workshop(s,btn,pic,slot,placing){
 const tabs='<div class="tabs flex">'+(s.owned.lab?btn('storage','재료 서랍',placing?'':'here'):'')+btn('layout','작업대 옆',placing&&slot<3?'here':'')+(s.owned.lab?btn('layout:3','맞은편',placing&&slot>=3?'here':''):'')+'</div>'
 if(placing){
  const bank=slot>=3?3:0
  const spots=s.layout.slice(bank,bank+3).map((k,i)=>btn('slot:'+(bank+i),['왼쪽','가운데','오른쪽'][i]+'　'+(furniture[k]||'빈 자리'),slot===bank+i?'chosen':'')).join('')
  const inventory=Object.entries(furniture).filter(([k])=>furnitureOwned(s,k)).map(([k,n])=>btn('place:'+k,n,s.layout[slot]===k?'chosen':'')).join('')
  return tabs+'<p>자리를 고른 뒤 놓을 설비를 선택하세요. 같은 설비를 다시 고르면 자리를 맞바꿔요.</p><canvas id="furnishing" width="1344" height="432"></canvas><div class="spots">'+spots+'</div><div class="furnish">'+(inventory||'공구점에서 압착기, 지질 망치, 연마기를 구입하면 여기에 놓을 수 있어요.')+btn('place:','비우기','',!s.layout[slot])+'</div><small>설비를 치워도 도구는 사용할 수 있어요.'+(s.owned.lab?'':' 증축하면 맞은편 세 자리와 재료 서랍이 열려요.')+'</small>'
 }
 const column=(head,items,put,info)=>{
  const list=items.map(o=>btn((put?'deposit:':'retrieve:')+o.id,pic(o)+'<span>'+label(o)+'<small>'+(o.kind==='stone'?o.tested?'연금력 '+o.power:'미감정':things[o.kind].size+'칸 · '+money(worth(o)))+'</small></span>'+I('arrow',17),'lockerLine')).join('')
  return `<section><h3>${head}</h3><small>${info}</small><div>${list||'<p>비어 있어요.</p>'}</div></section>`
 }
 return tabs+'<p>물건을 눌러 옮겨 보세요. 감정과 가공에는 가방 속 재료만 쓰입니다.</p><div class="lockers">'+
 column('산책 가방',[...s.rocks,...s.junk],true,'몽돌 '+s.rocks.length+'/'+stoneLimit(s)+'　·　고물 '+used(s)+'/'+junkLimit(s))+
 column('호두나무 서랍',s.storage,false,stored(s)+' / '+storageLimit(s)+'칸')+'</div>'
}
