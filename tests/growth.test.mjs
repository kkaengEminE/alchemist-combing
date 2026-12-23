import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../src/model.js'
import {rank,ranks,place,requirement} from '../src/guild.js'
import {samples} from './fixture.mjs'
const resume=s=>M.upgrade(JSON.parse(JSON.stringify(s)))
const totalCost=Object.values(M.shop).reduce((n,k)=>n+k[2],0)
test('A beachcomber can bootstrap a workshop with bottles, without finding a single hot stone',()=>{
 const s=M.reset(99),debris=M.shore(s).filter(o=>o.kind==='pet')
 for(const bottle of debris.slice(0,4)){
  assert.equal(M.take(s,bottle),'')
  assert.equal(M.sell(s,bottle.id),12)
 }
 assert.equal(s.money,48)
 assert.ok(M.buy(s,'press'));assert.equal(s.money,0)
 for(const bottle of debris.slice(4,8)){
  assert.equal(M.take(s,bottle),'')
  assert.equal(M.worth(M.work(s,null,bottle,'press')),38)
  assert.equal(M.sell(s,bottle.id),38)
 }
 assert.ok(M.buy(s,'polish'))
 assert.equal(s.money,17)
 assert.equal(s.revenue,200)
 assert.equal(s.sold,0)
 const rock=M.shore(s).find(o=>o.kind==='stone'&&!o.power&&!M.pattern(o,'cab'))
 assert.equal(M.take(s,rock),'');M.test(s,rock)
 const cab=M.work(s,rock,null,'polish')
 assert.equal(M.take(s,debris[8]),'');M.work(s,null,debris[8],'press')
 assert.equal(M.worth(M.work(s,null,cab,'pendant')),145)
 assert.equal(M.sell(s,cab.id),145)
 assert.equal(rank(s),1)
 assert.equal(s.money,s.daySales-s.daySpent)
 assert.equal(s.revenue,345)
})
test('Every threshold, price, dependency and capacity step survives spending and reloading',()=>{
 for(let i=1;i<ranks.length;i++){
  const s=M.reset(),at=ranks[i][1]
  s.revenue=s.money=at-1;assert.equal(rank(s),i-1)
  const k=Object.keys(M.shop).find(k=>M.shop[k][4]===i)
  assert.equal(M.buy(s,k),false)
  s.revenue=s.money=at;assert.equal(rank(s),i)
 }
 const s=M.reset()
 s.revenue=s.money=totalCost
 assert.equal(totalCost,7378)
 assert.equal(M.buy(s,'rocks3'),false)
 assert.equal(M.buy(s,'draw'),false)
 assert.match(requirement(s,'draw'),/금세공 도구/)
 assert.equal(M.buy(s,'lathe'),false)
 const stoneCaps=[M.stoneLimit(s)],junkCaps=[M.junkLimit(s)]
 for(const k of Object.keys(M.shop)){
  assert.ok(M.buy(s,k),k);assert.ok(!M.buy(s,k))
  if(k.startsWith('rocks'))stoneCaps.push(M.stoneLimit(s))
  if(k.startsWith('scrap'))junkCaps.push(M.junkLimit(s))
 }
 assert.deepEqual(stoneCaps,[5,8,11,15]);assert.deepEqual(junkCaps,[5,9,12,16])
 assert.equal(s.money,0);assert.equal(s.daySpent,totalCost)
 const next=resume(s);M.beach(next)
 assert.equal(rank(next),3);assert.equal(next.daySpent,0)
 assert.equal(next.revenue,totalCost);assert.equal(next.daySales,0)
 assert.deepEqual(next.owned,s.owned)
})
test('A single plate can fund some specialisation without buying out the market',()=>{
 const s=M.reset(10),a=samples(s)
 s.owned.scrap=true;s.revenue=110
 for(const i of [14,15])assert.equal(M.take(s,a[i]),'')
 M.test(s,a[14]);assert.ok(M.gild(s,a[14],a[15]))
 assert.equal(M.sell(s,a[15].id),1200)
 assert.equal(rank(s),2)
 assert.ok(!M.buy(s,'lathe'))
 assert.ok(M.buy(s,'forge'));assert.ok(M.buy(s,'draw'))
 assert.equal(s.money,200)
 assert.ok(M.worth({kind:'plate',gold:true,engraved:true})<totalCost/4)
 assert.equal(M.sell(s,a[15].id),0);assert.equal(s.daySales,1200)
})
test('The specialist pays one daily premium and never buys duplicates, jewellery or an unmarked cabochon',()=>{
 let s=M.reset(34)
 s.junk=[{kind:'cab',mark:'tide',id:0},{kind:'cab',mark:'star',id:1},{kind:'cab',id:2},{kind:'gem',id:3},{kind:'pendant',mark:'star',id:4}]
 assert.equal(M.sell(s,2,true),0);assert.equal(M.sell(s,4,true),0)
 assert.equal(M.sell(s,0,true),173);assert.equal(s.orderDay,1)
 assert.equal(M.sell(s,0,true),0)
 s=resume(s);assert.equal(M.sell(s,1,true),125)
 assert.equal(M.offer(s,s.junk.find(o=>o.id===3)),450)
 assert.equal(s.money,298)
 M.beach(s)
 assert.equal(M.sell(s,3,true),540);assert.equal(s.revenue,838)
 assert.equal(s.orderDay,2);assert.equal(s.daySales,540)
})
test('Workshop expansion stores stones and metal by volume. Display and storage never fund a sale.',()=>{
 const s=M.reset(4),o=samples(s)
 s.money=s.revenue=1200
 assert.ok(!M.transfer(s,0,true));assert.equal(M.buy(s,'lab'),true);M.buy(s,'scrap')
 assert.equal(M.storageLimit(s),8)
 for(const i of [0,15,6])assert.equal(M.take(s,o[i]),'')
 assert.ok(M.transfer(s,o[0].id,true));assert.ok(M.transfer(s,o[15].id,true))
 assert.equal(M.stored(s),7);assert.equal(M.transfer(s,o[6].id,true),false)
 assert.equal(M.sell(s,o[15].id),0)
 assert.equal(place(s,1,'lathe'),false)
 assert.equal(place(s,6,'lab'),false)
 assert.ok(place(s,1,'lab'));assert.deepEqual(s.layout,['','lab','','','herbs',''])
 assert.ok(place(s,1,''));assert.equal(M.stored(s),7)
 const next=resume(s);M.beach(next)
 assert.deepEqual(next.layout,['','','','','herbs',''])
 for(const i of [1,3])assert.equal(M.take(next,o[i]),'')
 assert.equal(M.transfer(next,o[15].id,false),false)
 assert.equal(M.stored(next),7);assert.equal(M.sell(next,o[1].id),8)
 assert.ok(M.transfer(next,o[15].id,false));assert.equal(M.used(next),9)
 assert.ok(M.transfer(next,o[0].id,false));assert.equal(M.stored(next),0)
 assert.equal(M.transfer(next,o[0].id,false),false)
})
test('An old save regains credit at historical prices exactly once, including a live story objective',()=>{
 const s=M.reset(51)
 const legacy={...s,version:2,owned:{scrap:true,link:true,forge:true},money:95,cleaned:6,sold:1,junk:[{kind:'plate',gold:true,id:134}]}
 const now=M.upgrade(legacy)
 assert.equal(now.revenue,835);assert.equal(now.money,95);assert.equal(rank(now),1)
 assert.deepEqual(resume(now),now);assert.ok(M.deliver(now))
 assert.ok(M.buy(now,'sensor'));assert.equal(now.money,0)
 assert.equal(resume(now).revenue,835)
})
test('Premium settings consume raw parts only on success. Quality and rare premiums persist exactly once.',()=>{
 const s=M.practiceBench()
 const cab=M.work(s,s.rocks.at(-1),null,'polish')
 assert.equal(M.worth(cab),135)
 const gear=s.junk.find(o=>o.kind==='gear')
 gear.gold=true
 const before=JSON.stringify(s)
 assert.equal(M.work(s,null,cab,'pendant','watch'),false)
 assert.equal(JSON.stringify(s),before)
 gear.gold=false;s.owned.lathe=false
 assert.equal(M.work(s,null,cab,'pendant','watch'),false)
 s.owned.lathe=true
 const watch=M.work(s,null,cab,'pendant','watch')
 assert.equal(M.worth(watch),880)
 assert.ok(!s.junk.some(o=>['wire','gear'].includes(o.kind)))
 assert.equal(s.junk.filter(o=>o.kind==='resin').length,2)
 assert.equal(M.work(s,null,watch,'pendant','watch'),false)
 assert.equal(M.sell(s,watch.id),880);assert.equal(s.sold,1)
 const screw=s.junk.find(o=>o.kind==='screw')
 assert.ok(M.gild(s,s.rocks[0],screw))
 assert.equal(M.worth(M.work(s,null,screw,'forge')),180)
 assert.equal(M.worth(M.work(s,null,screw,'draw')),200)
 assert.ok(!M.work(s,null,screw,'draw'))
 for(const [design,base] of [['compass',490],['drop',235]]){
  const gem=M.work(s,s.rocks.at(-1),null,'polish')
  const premium=M.worth(gem)-35
  assert.equal(M.worth(M.work(s,null,gem,'pendant',design)),base+premium+20)
 }
 assert.ok(!s.junk.some(o=>['wire','ring','resin'].includes(o.kind)))
})
