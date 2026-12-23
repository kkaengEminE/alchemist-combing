import {shop,guildState,legacyRevenue} from './guild.js'
export {money,shop,buy} from './guild.js'
import {HALF,EDGE,LAB,SHIFT} from './coast.js'
export const things={
 screw:{n:'나사',size:1,cost:1,price:8,gold:120},
 ring:{n:'쇠고리',size:2,cost:2,price:16,gold:240},
 gear:{n:'톱니바퀴',size:3,cost:4,price:30,gold:500},
 plate:{n:'철판 30 cm',size:6,cost:10,price:70,gold:1200},
 pet:{n:'물빛 병',size:1,price:12,desc:'유리처럼 맑은데 떨어뜨려도 깨지지 않는다. 목에 달린 붉은 마개를 돌리면 먼 바다 냄새가 난다.'},
 wrapper:{n:'은박 주머니',size:1,price:9,desc:'어딘가 다른 세상에서 흘러온 과자 봉지 같다. 안쪽은 거울처럼 반짝이고 바닥에는 짭짤한 가루가 남아 있다.'},
 film:{n:'바람 가죽',size:1,price:10,desc:'바느질 자국 하나 없는 특이한 가죽이다. 손잡이를 벌리자 바람을 가득 삼키고 해파리처럼 부풀었다.'},
 rope:{n:'떠밀려 온 밧줄',size:1,price:16,desc:'풀린 끝을 들여다보니 삼도 아마도 아니다. 어느 먼 세상에서 이토록 고운 푸른 실을 꼬았을까.'},
 wood:{n:'표류목',size:1,price:6,desc:'모서리가 파도에 둥글게 닳았다. 희미하게 남은 낯선 글자는 우리 항구의 장부 어디에도 없다.'},
 resin:{n:'재생 수지',size:1,price:38},
 copper:{n:'구리 조각',size:1,cost:1,price:28,gold:120},
 gem:{n:'사파이어',size:1,price:360},
 fossil:{n:'암모나이트',size:1,price:260},
 cab:{n:'연마한 몽돌',size:1,price:35},
 wire:{n:'금실',size:1,price:200,desc:'한 뼘의 금속을 가느다랗게 뽑아 감았다. 별길 나침반과 조수 회중시계 안에 쓰는 실이다.'},
 pendant:{n:'태엽 펜던트',size:1,price:145}
}
export const rockNames=['비취 몽돌','적갈 몽돌','물결 몽돌','먹빛 몽돌','밀빛 몽돌','자줏빛 몽돌']
export const patterns={
 star:['별모래',65,'별빛을 닮은 가느다란 금색 침이 돌 안에서 갈라진다.'],
 tide:['달물결',80,'연한 옥색 줄 두 개가 밀물과 썰물처럼 서로를 따라간다.'],
 eye:['여울눈',110,'둥근 결이 층층이 겹쳐 푸른 눈동자를 이룬다.'],
 royal:['밤바다',165,'남빛 결정의 중심을 빛이 한 줄기 가로지른다.'],
 shell:['금나선',130,'수천 번의 물결이 겹친 자리에 금색 줄이 남았다.']
}
// All settings consume a polished stone and one resin. Extra parts must be raw.
export const designs={
 clock:['태엽 펜던트','황동 톱니와 시곗바늘',145,[]],
 moon:['초승달 브로치','은빛 초승달과 다섯 별',145,[]],
 sun:['해오름 반지','이중 금테와 햇살 장식',145,[]],
 drop:['물방울 귀걸이','쇠고리를 나누어 엮은 두 줄의 물방울',235,['ring']],
 compass:['별길 나침반','여덟 방위를 비추는 금빛 바늘',490,['wire']],
 watch:['조수 회중시계','밀물과 썰물을 가리키는 태엽',760,['wire','gear']]
}
export function parts(s,style){
 if(!Object.hasOwn(designs,style))return []
 return ['resin',...designs[style][3]].map(k=>s.junk.find(o=>o.kind===k&&!o.gold))
}
export function recipe(s,style){
 const list=parts(s,style),keys=['resin',...designs[style][3]]
 const cost=keys.map((k,i)=>(list[i]?'':'부족한 ')+things[k].n).join(' + ')
 return {cost,ok:!!s.owned.polish&&list.every(Boolean)&&(style!=='watch'||s.owned.lathe),
  needs:style==='watch'&&!s.owned.lathe?'시계 선반 필요':'',pure:!!list[0]?.pure}
}
export const coastNames=['서쪽 포구','등대 앞','동쪽 여울']
export const zone=x=>x<-10?0:x>10?2:1
export const litter=o=>['pet','wrapper','film','rope','wood'].includes(o.kind)
export const maxDisplay=6
export const collectable=o=>!!o&&['gem','fossil','pendant','cab'].includes(o.kind)
export function pattern(o,kind){
 if(kind==='gem'&&o.seed%4===0)return 'royal'
 if(kind==='fossil'&&o.seed%4===0)return 'shell'
 if(kind==='cab'&&o.seed%4===0)return ['star','tide','eye'][Math.floor(o.seed/4)%3]
 return ''
}
export function label(o){
 if(o.kind==='stone')return rockNames[o.hue]
 const name=o.kind==='pendant'?designs[o.style||'clock'][0]:things[o.kind].n
 return (o.pure&&o.kind==='resin'?'맑은 ':'')+(o.mark?patterns[o.mark][0]+' ':'')+(o.engraved?'조각 ':o.fine?'세공 ':'')+(o.gold?'황금 ':'')+name
}
export function worth(o){
 if(o.kind==='stone')return 0
 const base=o.gold?things[o.kind].gold*(o.engraved?1.5:o.fine?1.25:1)
  :o.kind==='pendant'?designs[o.style||'clock'][2]:things[o.kind].price
 return base+(patterns[o.mark]?.[1]||0)+(o.pure?20:0)+(o.faceted?35:0)
}
export const stoneLimit=s=>s.owned.rocks3?15:s.owned.rocks2?11:s.owned.rocks?8:5
export const junkLimit=s=>s.owned.scrap3?16:s.owned.scrap2?12:s.owned.scrap?9:5
export const storageLimit=s=>s.owned.drawers?20:s.owned.lab?8:0
const volume=o=>o.kind==='stone'?1:things[o.kind].size
export const stored=s=>s.storage.reduce((a,o)=>a+volume(o),0)
export function transfer(s,id,put){
 if(!s.owned.lab)return false
 const src=put?(s.rocks.some(o=>o.id===id)?s.rocks:s.junk):s.storage
 const index=src.findIndex(o=>o.id===id)
 if(index===-1)return false
 const o=src[index],stone=o.kind==='stone',dest=put?s.storage:stone?s.rocks:s.junk
 const space=put?storageLimit(s)-stored(s):stone?stoneLimit(s)-s.rocks.length:junkLimit(s)-used(s)
 if(space<volume(o)||dest.some(u=>u.id===id))return false
 dest.push(src.splice(index,1)[0])
 return o
}
export const used=s=>s.junk.reduce((n,o)=>n+things[o.kind].size,0)
export const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const hasGold=o=>o.gold||o.kind==='wire'||(o.kind==='pendant'&&designs[o.style||'clock'][3].includes('wire'))
export const ready=s=>s.sold>0&&s.cleaned>=6&&s.junk.some(o=>o.kind==='plate'&&o.gold)
export function goal(s){
 if(s.lit){
  if(!s.owned.lab)return ['연금술 작업장 넓히기','누적 판매 300 C부터 상점에서 증축할 수 있어요.']
  if(!s.owned.draw)return ['금실 한 타래','장인이 되면 금선 인발기로 황금 나사를 뽑아 보세요.']
  if(!s.found.watch)return ['조수 회중시계','수첩의 길드 장부에서 명장의 제작법을 확인하세요.']
  return ['불이 돌아온 여울곶','파도가 두고 간 물건을 모아 보세요.']
 }
 if(!s.sold&&(s.junk.some(hasGold)||s.sale.some(hasGold)))return ['첫 번째 금 한 조각','이동에서 닻별 상점을 골라 황금을 파세요.']
 if(!s.sold)return ['첫 번째 금 한 조각',s.mode==='beach'?'몽돌과 금속을 주워 동쪽 솔숲길 끝 작업장으로 가세요.':'돌을 감정하고 금속을 황금으로 바꾸세요.']
 if(!s.owned.scrap)return ['등대의 의뢰','상점에서 고물 주머니를 사세요.  110 C']
 if(s.cleaned<6)return ['해변 청소  '+s.cleaned+' / 6','물가에 떠내려온 물건을 주워 주세요.']
 if(!s.junk.some(o=>o.kind==='plate')&&s.sale.some(o=>o.kind==='plate'))return ['등대의 반사판','판매 상자에서 철판을 되담아 주세요.']
 if(!s.junk.some(o=>o.kind==='plate')&&s.storage.some(o=>o.kind==='plate'))return ['등대의 반사판','작업장 서랍에서 철판을 꺼내세요.']
 if(!s.junk.some(o=>o.kind==='plate'))return ['등대의 반사판','해안에서 철판을 찾아 담으세요.  6칸 필요']
 if(!ready(s))return ['등대의 반사판','연금력 10으로 철판을 황금으로 바꾸세요.']
 return ['여울곶의 첫 불빛','작업장에서 황금 철판을 등대에 보내세요.']
}

export const plastic=o=>['pet','wrapper','film'].includes(o?.kind)
export function description(o){
 if(o.kind==='stone'){
  const notes=['푸른 유약 속에 파도 한 줄이 잠들었다.','붉은 지붕을 닮은 빛깔이다.','잔물결처럼 흰 줄이 흐른다.','밤하늘을 닮은 검은 몽돌이다.','잘 구운 빵 껍질 같은 빛이다.','해 질 무렵의 구름빛을 품었다.']
  return notes[o.hue]+' '+(!o.tested?'장갑을 벗고 감싸 보아도 속내를 모르겠다. 작업장에서 시약을 한 방울 떨어뜨려 보자.':o.power?'감정을 마쳤다. 아직 돌에 연금력이 남아 있다.':'차갑게 식었다. 잘 다듬으면 시곗줄 장식으로 쓸 만하겠다.')
 }
 if(collectable(o)){
  const base=o.kind==='pendant'?designs[o.style||'clock'][1]+'이 돋보이는 여울곶의 수제품이다.':({gem:'바닷빛을 머금은 푸른 결정이다.',fossil:'나선 모양의 조개가 언젠가 이곳도 바다였다고 말해 준다.',cab:'물을 묻혀 곱게 갈아 낸 돌이다. 재생 수지 한 개로 장신구를 만들 수 있다.'})[o.kind]
  return o.mark?patterns[o.mark][2]+' '+base:base
 }
 if(o.gold)return o.fine?'금빛 결마다 바다의 물결을 새겼다.':'조금 전까지 철 냄새가 나던 자리다. 손톱으로 긁어도 속까지 금이다.'
 return things[o.kind].desc||({screw:'흠 하나 없이 일정하게 감긴 나사산. 이방의 대장장이가 어떻게 깎았는지 궁금하다.',ring:'소금기에 녹슨 고리다. 황금으로 바꾸면 어느 뱃사람이든 탐낼 것이다.',plate:'한 뼘 반 남짓한 쇳조각이다. 불을 비출 반사판을 찾던 등대지기가 떠오른다.',gear:'부서진 물시계에서 빠졌을까. 톱니 사이에 하얀 소금이 맺혀 있다.',pendant:'태엽을 한 번 감으면 황동 이 사이로 바다 색의 돌이 돈다.',resin:'이방의 물건을 녹여 눌렀다. 몽돌을 황동 테에 고정하기에 알맞다.',cab:'겹겹이 쌓인 결이 빛난다. 수지와 황동 테를 덧대면 펜던트가 된다.',copper:'금속 냄새가 손에 밴다. 연금술에 쓸 수 있다.',gem:'몽돌에서 이만한 푸른빛이 나올 줄 누가 알았을까.',fossil:'나선 안에 아주 오래된 밀물이 갇혀 있다.'})[o.kind]
}
export function reset(seed=Math.floor(Math.random()*42424242)){
 return {version:4,sale:[],reagent:5,flakes:0,...guildState(),cabinet:[],tidy:[0,0,0],restored:[0,0,0],seed,day:1,mode:'beach',money:0,rocks:[],junk:[],owned:{},cleaned:0,tossed:0,sold:0,found:{},lit:false,picked:[],depth:{},landed:{},pos:[0,2.53,-.36,.766],held:null}
}
export function upgrade(s){
 if(![1,2,3,4].includes(s?.version))return null
 const state={...guildState(),cabinet:[],tidy:[0,0,0],restored:[0,0,0],depth:{},sale:[],reagent:5,flakes:0,...s,version:4}
 if(s.version<3)state.revenue=legacyRevenue(s)
 if(s.version===1){
  // Old ids were day*1000+index. Keep held and bag items, roll a fresh bed.
  const held=s.held?{...s.held,loose:true}:null
  Object.assign(state,{held,depth:{},landed:held?{[held.id]:held}:{},picked:[],pos:s.mode==='desk'?[LAB,16.4,Math.PI,.18]:[...s.pos,0,s.held?.16:.78]})
 }
 if(s.version<4){
  if(state.mode==='desk'||state.pos?.[1]>13.28)state.pos=[LAB,16.2+SHIFT,Math.PI,.18]
  else if(state.pos?.[1]>12.55)state.pos=[state.pos[0],12.5,...state.pos.slice(2)]
  state.layout=state.layout.slice(0,3)
  if(state.owned.lab)state.layout.push('','','')
  for(const key of ['press','hammer','polish','scan','draw','lathe']){
   const i=state.layout.indexOf('')
   if(state.owned[key]&&i>=0&&!state.layout.includes(key))state.layout[i]=key
  }
 }
 return state
}
export const shape=seed=>(seed%4)*6
export function rockData(seed,id,x,z,size){
 const r=rng(seed^0xac773),t=r(),power=t<.834?0:t<.92?1:t<.966?2:t<.992?5:10
 const hue=Math.floor(r()*6),yaw=r()*6.283
 // The distributions overlap. Sun-heated stones can shine as much as real ones.
 const sun=r()<.235, warm=power>0||sun
 let temp=warm?21+r()*9.4+(power===10?3.6:power>=5?1.8:0):14+r()*7.7
 const f=r()
 return {id,slot:id,depth:0,kind:'stone',x,z,seed,yaw,size,hue,power,temp,inside:f<.54?'':f<.84?'copper':f<.93?'gem':'fossil',tested:false}
}
// Procedural vertical columns. A save only records the depth reached at
// disturbed sites, never a copy of the untouched beach or a stack of meshes.
export function layer(o,n=o.depth+1){
 const base=o.slot,seed=o.source??o.seed,size=o.width??o.size
 const code=(Math.imul(seed,22695477)^Math.imul(123497,n))>>>0
 return {...rockData(code,-(1e10*n+base),o.x,o.z,size*(.853+.144*((code%71)/70))),
  slot:base,width:size,depth:n,source:seed,infill:!!o.infill}
}
export function intensity(o){
 return Math.max(0,Math.min(1,(o.temp-17.8)/14.6))
}
export function shore(s){
 const r=rng((s.seed+s.day*7321)^0xcaf9),out=[],removed=new Set(s.picked)
 const buckets=new Map(),code=(i,j)=>i+j*1024,cell=.27
 let next=1000000000+s.day*1000000
 // Random sequential packing with successively smaller infill.
 function free(x,z,rad){
  const ix=Math.floor(x/cell),iz=Math.floor(z/cell)
  for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
   let list=buckets.get(code(i,j))
   if(list)for(const q of list)if((q.x-x)**2+(q.z-z)**2<(.742*(q.size+rad))**2)return false
  }
  return true
 }
 for(let [tries,lo,hi] of [[38000,.073,.137],[49000,.046,.088],[50000,.031,.058]]){
  for(let a=0;a<tries;a++){
   let x=(r()*2-1)*(HALF+.07),z=r()*(EDGE+.5)-.48,w=lo+(hi-lo)*r()
   if(!free(x,z,w))continue
   let key=code(Math.floor(x/cell),Math.floor(z/cell))
   let o=rockData((r()*1e8)|0,next++,x,z,w)
   if(!buckets.has(key))buckets.set(key,[])
   buckets.get(key).push(o)
   if(!removed.has(o.id))out.push(s.depth[o.slot]?layer(o,s.depth[o.slot]):o)
  }
 }
 // Stones visible between the crowns of the largest pebbles.
 const rr=rng(s.seed+s.day*41),start=next
 for(let a=0;a<54000;a++){
  let x=(rr()*2-1)*HALF,z=rr()*(EDGE+.47)-.48,w=.034+rr()*.042
  if(!free(x,z,w*.47))continue
  let key=code(Math.floor(x/cell),Math.floor(z/cell))
  let o=rockData((rr()*1e8)|0,start+200000+a,x,z,w)
  o.infill=true
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(o)
  out.push(s.depth[o.slot]?layer(o,s.depth[o.slot]):o)
 }
 const debris=[]
 const kinds=['rope','pet','wood','screw','film','ring','wrapper','gear','screw','plate','pet','wood','ring','screw','wrapper','film','screw']
 for(let i=0;i<86;i++){
  let x,z,k=kinds[i%kinds.length]
  // Jittered tide line and scattered wrack at the top of the strand.
  for(let j=0;j<60;j++){
   x=r()*70-35;z=i%5===0?.03+r()*.37:i%3===0?2.6+r()*5.2:.67+r()*2.64
   if(i===3){x=-.86+r()*.27;z=1.1+r()*.42}
   if(i===9){x=6+r()*5;z=.92+r()*.85}
   if(i!==3&&Math.abs(x)<1.5&&z>.55&&z<2.9)continue
   if(!debris.some(o=>(o.x-x)**2+(o.z-z)**2<.72))break
  }
  let o={id:next++,x,z,kind:k,seed:Math.floor(r()*1e6),yaw:r()*6.28,drift:z<.5}
  debris.push(o)
  // A restored strand stays clear above the tide line on following days.
  // Apply this AFTER placement to preserve every other ID and position.
  const cleared=s.restored?.[zone(x)]
  if(litter(o)&&cleared&&s.day>cleared&&z>1.8)continue
  if(!removed.has(o.id))out.push(o)
 }
 return out.concat(Object.values(s.landed))
}
function extract(s,o){
 if(o.slot&&!o.loose)s.depth[o.slot]=o.depth+1
 else if(!o.loose&&!s.picked.includes(o.id))s.picked.push(o.id)
 delete s.landed[o.id]
}
export function thrown(s,o){s.tossed++;extract(s,o)}
export function take(s,o){
 if(o.loose?!s.landed[o.id]:o.slot?(s.depth[o.slot]||0)!==o.depth:s.picked.includes(o.id))return '이미 주운 물건이에요.'
 if(o.kind==='stone'){
  if(s.rocks.length>=stoneLimit(s))return '돌 주머니가 가득 찼어요. 내려놓거나 던지세요.'
  s.rocks.push(o)
 }else{
  if(used(s)+things[o.kind].size>junkLimit(s))return '고물 주머니에 '+things[o.kind].size+'칸이 필요해요.'
  s.cleaned++; s.junk.push(o)
  if(litter(o)){
   const i=zone(o.x)
   s.tidy[i]=Math.min(4,s.tidy[i]+1)
   if(s.tidy[i]===4&&!s.restored[i])s.restored[i]=s.day
  }
 }
 extract(s,o);s.held=null;s.found[o.kind==='stone'?'r'+o.hue:o.kind]=true
 return ''
}
export const dosePrice=2
export function restock(s,count){
 if(![1,5].includes(count)||s.money<count*dosePrice)return false
 s.money-=count*dosePrice;s.daySpent+=count*dosePrice;s.reagent+=count
 return true
}
export function test(s,o){
 if(!o||o.tested||!s.rocks.includes(o)||!s.reagent)return false
 s.reagent--
 o.tested=true
 if(o.power)s.found.warm=true
 return true
}
export function power(s,o){
 if(!o?.tested||!o.power)return 0
 return s.owned.link?s.rocks.reduce((a,b)=>a+(b.tested?b.power:0),0):o.power
}
export function gild(s,o,m){
 if(!m||m.gold||!things[m.kind].cost||!o?.tested||!s.rocks.includes(o)||!s.junk.includes(m))return false
 let need=things[m.kind].cost
 if(power(s,o)<need)return false
 for(const z of [o,...s.rocks.filter(j=>j.id!==o.id&&j.tested)]){
  const v=Math.min(z.power,need);z.power-=v;need-=v;if(!need)break
 }
 m.gold=true;s.found.gold=true;return true
}
// The collector buys specimens directly from the bag. Only one premium
// commission per game day, independent of real time or reopening the shop.
export const specimenOrder=s=>['cab','gem','fossil'][(s.day-1)%3]
export const eligible=o=>o.kind==='gem'||o.kind==='fossil'||(o.kind==='cab'&&!!o.mark)
export const premium=(s,o)=>eligible(o)&&s.orderDay!==s.day&&o.kind===specimenOrder(s)
export const offer=(s,o)=>eligible(o)?Math.round(worth(o)*(premium(s,o)?1.5:1.25)):0
// The sales crate is separate from the bag and is never used for crafting.
export function packSale(s,id,put){
 const [from,to]=put?[s.junk,s.sale]:[s.sale,s.junk]
 const i=from.findIndex(o=>o.id===id)
 if(i<0||to.some(o=>o.id===id)||(!put&&used(s)+volume(from[i])>junkLimit(s)))return false
 const [item]=from.splice(i,1)
 to.push(item)
 return item
}
export function dispose(s,id){
 const i=s.junk.findIndex(o=>o.id===id)
 return i<0?false:s.junk.splice(i,1)[0]
}
function receive(s,o,collector){
 const n=collector?offer(s,o):worth(o)
 if(!n)return 0
 if(collector&&premium(s,o))s.orderDay=s.day
 s.money+=n;s.revenue+=n;s.daySales+=n
 if(hasGold(o))s.sold++
 return n
}
export function sell(s,id,collector=false){
 const i=s.junk.findIndex(o=>o.id===id)
 if(i<0)return 0
 const n=receive(s,s.junk[i],collector)
 if(n)s.junk.splice(i,1)
 return n
}
// Quote and execute the same order. Reserve the single daily premium for
// the most valuable matching piece, even if it was packed last.
export function crate(s,collector=false,commit=false){
 const items=collector?s.sale.filter(eligible).sort((a,b)=>worth(b)-worth(a)):s.sale
 const state=commit?s:{...s}
 const total=items.reduce((sum,o)=>sum+receive(state,o,collector),0)
 if(commit)s.sale=collector?s.sale.filter(o=>!eligible(o)):[]
 return {items,total}
}
export const drawable=o=>!!o?.gold&&['screw','copper'].includes(o.kind)
export function display(s,id,put){
 const src=put?s.junk:s.cabinet,dst=put?s.cabinet:s.junk
 const i=src.findIndex(o=>o.id===id),item=src[i]
 if(i<0||!collectable(item)||dst.some(o=>o.id===id))return false
 if(put?dst.length>=maxDisplay:used(s)+things[item.kind].size>junkLimit(s))return false
 src.splice(i,1);dst.push(item);return item
}
export function work(s,o,m,action,style='clock'){
 if(action==='recycle'&&plastic(m)&&s.junk.includes(m)){
  if(++s.flakes<3){dispose(s,m.id);return true}
  s.flakes=0;m.kind='resin';s.found.resin=true;return m
 }
 if(['press','forge','pendant','draw'].includes(action)&&!s.junk.includes(m))return false
 if(action==='press'&&s.owned.press&&plastic(m)){m.kind='resin';if(s.owned.press2)m.pure=true;s.found.resin=true;return m}
 if(action==='forge'&&s.owned.forge&&m?.gold&&!m.fine){m.fine=true;if(s.owned.forge2)m.engraved=true;s.found.fine=true;return m}
 if(action==='draw'&&s.owned.draw&&drawable(m)){
  m.kind='wire';delete m.gold;delete m.engraved;delete m.fine;s.found.wire=true;return m
 }
 if(action==='pendant'&&Object.hasOwn(designs,style)&&m?.kind==='cab'){
  const plan=recipe(s,style)
  if(!plan.ok)return false
  for(const item of parts(s,style))s.junk.splice(s.junk.indexOf(item),1)
  if(plan.pure)m.pure=true
  m.kind='pendant';m.style=style;s.found.pendant=true;s.found[style]=true;return m
 }
 if(!o?.tested||o.power||!s.rocks.includes(o))return false
 if(action==='discard'){s.rocks.splice(s.rocks.indexOf(o),1);return true}
 if(!['hammer','polish'].includes(action)||!s.owned[action])return false
 if(used(s)>=junkLimit(s))return false
 s.rocks.splice(s.rocks.indexOf(o),1)
 const kind=action==='hammer'?o.inside:'cab'
 if(!kind)return true
 const j={kind,id:o.id,seed:o.seed,hue:o.hue,mark:pattern(o,kind)}
 if(kind==='cab'&&s.owned.polish2)j.faceted=true
 if(j.mark)s.found[j.mark]=true
 s.junk.push(j);s.found[kind]=true;return j
}
export function deliver(s){
 if(!ready(s)||s.lit)return false
 s.junk.splice(s.junk.findIndex(o=>o.gold&&o.kind==='plate'),1);s.lit=true;return true
}
export function beach(s){s.mode='beach';s.day++;s.daySales=0;s.daySpent=0;s.picked=[];s.landed={};s.depth={};s.pos=[LAB,12.18+SHIFT,0,.16];s.held=null}


// A repeatable training bench uses real generated specimens. The UI keeps
// this state in memory, completely separate from the player's save.
export function practiceBench(guild=false){
 const s=reset(430)
 s.reagent=11;s.mode='desk';s.pos=[LAB,16.2+SHIFT,Math.PI,.18]
 const beach=shore(s)
 const choose=predicate=>{
  const o=beach.find(x=>x.kind==='stone'&&predicate(x)&&!s.rocks.includes(x))
  take(s,o);test(s,o)
 }
 choose(o=>o.power===5)
 choose(o=>!o.power&&o.inside==='gem'&&pattern(o,'gem'))
 choose(o=>!o.power&&o.inside==='fossil'&&pattern(o,'fossil'))
 if(guild){
  // Recreate the first sale. Everything here uses normal bag and shop rules.
  choose(o=>!o.power&&!o.inside&&pattern(o,'cab')==='tide')
  const hot=s.rocks[0],first=beach.find(v=>v.kind==='screw')
  take(s,first);gild(s,hot,first);sell(s,first.id)
  for(const k of ['ring','pet','screw','wrapper']){
   const part=beach.find(v=>v.kind===k&&v!==first)
   take(s,part)
   if(k==='ring')gild(s,hot,part)
  }
  return s
 }
 s.revenue=3600;s.money=650;s.layout=['lab','draw','lathe','press','hammer','scan']
 for(const k of Object.keys(shop))s.owned[k]=true
 for(const k of ['eye','tide','star'])choose(o=>!o.power&&!o.inside&&pattern(o,'cab')===k)
 for(const k of ['screw','gear','wrapper','pet','film','ring','wire']){
  if(k==='wire'){
   const extra=beach.find(v=>v.kind==='screw'&&!s.picked.includes(v.id))
   take(s,extra);gild(s,s.rocks[0],extra);work(s,null,extra,'draw')
   continue
  }
  const o=beach.find(v=>v.kind===k)
  take(s,o)
  if(plastic(o))work(s,null,o,'press')
 }
 return s
}
