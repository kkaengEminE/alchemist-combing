import assert from 'node:assert/strict'
import test from 'node:test'
import * as M from '../src/model.js'
import {place} from '../src/guild.js'
import {open,door,LAB,SHIFT} from '../src/coast.js'
import {destinations,route,stride} from '../src/navigation.js'
import {samples} from './fixture.mjs'

test('Setting aside goods releases space immediately. The crate is outside crafting and pays once at sale.',()=>{
 const s=M.reset(4),a=samples(s)
 for(const i of [1,3,6,8])M.take(s,a[i])
 a[1].gold=true
 assert.equal(M.used(s),5)
 assert.ok(M.packSale(s,a[1].id,true))
 assert.equal(M.used(s),4)
 assert.equal(M.crate(s).total,120)
 assert.equal(s.sold+s.revenue+s.money,0)
 assert.ok(!M.work(s,null,a[1],'draw'))
 M.take(s,a[13])
 assert.equal(M.packSale(s,a[1].id,false),false)
 assert.equal(M.dispose(s,a[1].id),false)
 M.dispose(s,a[13].id)
 assert.ok(M.packSale(s,a[1].id,false))
 assert.ok(M.packSale(s,a[1].id,true))
 const re=M.upgrade(JSON.parse(JSON.stringify(s)))
 M.beach(re)
 assert.equal(M.crate(re,false,true).total,120)
 assert.equal(M.crate(re,false,true).total,0)
 assert.equal(re.revenue,120);assert.equal(re.daySales,120);assert.equal(re.sold,1)
 assert.equal(re.junk.length,3)
})
test('Specialist batch preview matches the payout, preserves ordinary items and spends just one commission',()=>{
 const s=M.reset()
 s.sale=[{kind:'cab',mark:'eye',id:1},{kind:'pet',id:3},{kind:'cab',mark:'star',id:4},{kind:'fossil',id:6}]
 const before=structuredClone(s),quote=M.crate(s,true)
 assert.equal(quote.total,218+125+325)
 assert.deepEqual(s,before)
 assert.deepEqual(M.crate(s,true,true),quote)
 assert.equal(s.orderDay,s.day);assert.equal(s.money,quote.total)
 assert.equal(s.sale.length,1);assert.equal(M.crate(s).total,12)
})
test('Each appraisal consumes one dose on success, never for a retry or an absent specimen',()=>{
 const s=M.reset(2),a=samples(s)
 s.reagent=1
 assert.ok(!M.test(s,a[2]));M.take(s,a[2]);M.take(s,a[5])
 assert.ok(M.test(s,a[2]));assert.ok(!M.test(s,a[5]));assert.ok(!a[5].tested)
 M.beach(s);assert.equal(s.reagent,0)
 assert.ok(!M.restock(s,1));s.money=10
 assert.ok(!M.restock(s,-1));assert.ok(M.restock(s,5))
 assert.equal(s.daySpent,10);assert.equal(s.money,0)
 assert.ok(!M.test(s,a[2]));assert.ok(M.test(s,a[5]));assert.equal(s.reagent,4)
})
test('Three types of plastic can be sorted by hand across days. A press needs a single piece.',()=>{
 const s=M.reset(3),a=samples(s)
 for(const i of [3,8,12,1])M.take(s,a[i])
 assert.ok(!M.work(s,null,a[1],'recycle'))
 assert.ok(M.work(s,null,a[3],'recycle'));assert.ok(!M.work(s,null,a[3],'recycle'))
 assert.ok(M.work(s,null,a[8],'recycle'));assert.equal(M.used(s),2)
 const next=M.upgrade(structuredClone(s));M.beach(next)
 const resin=M.work(next,null,next.junk[0],'recycle')
 assert.equal(resin.kind,'resin');assert.equal(next.flakes,0)
 assert.equal(M.sell(next,resin.id),38)
 next.money=48;assert.ok(M.buy(next,'press'))
 assert.equal(next.layout[0],'press')
 assert.ok(place(next,2,'press'));assert.ok(!place(next,3,'press'))
 M.take(next,a[3]);assert.equal(M.work(next,null,a[3],'press').kind,'resin')
})
test('A saved workbench moves safely with its machines, station positions and first supply',()=>{
 const state={...M.reset(),version:3,mode:'desk',pos:[8,16.1,Math.PI,.17],owned:{lab:true,press:true,hammer:true},layout:['lab','','press']}
 delete state.sale;delete state.reagent;delete state.flakes
 const s=M.upgrade(state)
 assert.deepEqual(s.sale,[]);assert.equal(s.reagent,5)
 assert.deepEqual(s.layout,['lab','hammer','press','','',''])
 assert.deepEqual(state.layout,['lab','','press'])
 assert.equal(door({x:s.pos[0],z:s.pos[1]}),'desk')
 s.reagent=0;assert.deepEqual(M.upgrade(s),s)
 M.beach(s);assert.ok(open(s.pos[0],s.pos[1]))
 assert.ok(s.pos[1]>20&&s.pos[0]===LAB)
})
test('All five destinations are reachable from the shore, road, bends and either aisle with bounded movement',()=>{
 const starts=[[-35.8,0],[35.8,-.2],[0,2.5],[-3,7],[3.5,8.36],[-9,11.3],[9,11.7],[2,12.23],[24.8,13.2],[25.11,16.25],[28.3,18.23],[30,22],[30,23.6],[30,26.4],[LAB+2.56,SHIFT+18.7],[LAB-2.56,SHIFT+18.7]]
 for(const [x,z] of starts)for(const key of Object.keys(destinations)){
  assert.ok(open(x,z))
  const a={x,z,yaw:0,pitch:1.04},path=route(a,key)
  let status
  for(let i=0;i<460&&status!=='arrived';i++){
   const prev={...a},dt=[.11,.016,.092][i%3]
   status=stride(a,path,dt)
   assert.ok(open(a.x,a.z));assert.notEqual(status,'blocked')
   assert.ok(Math.hypot(a.x-prev.x,a.z-prev.z)<=4.46*dt+.0001)
  }
  assert.equal(status,'arrived',key+' from '+[x,z])
  if(key!=='shore')assert.equal(door(a),key)
  else assert.ok(a.z<8)
 }
})
