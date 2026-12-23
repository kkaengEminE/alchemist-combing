import {samples} from './fixture.mjs'
import {height,open,advance,landing,door} from '../src/coast.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../src/model.js'
const beach=()=>{const s=M.reset(49);return [s,samples(s)]}
test('First sale, bag, reserve clean shore and final reflector',()=>{
 const [s,o]=beach()
 assert.match(M.take(s,o[15]),/6칸/)
 assert.ok(!M.ready(s))
 for(const i of [0,1,3,6,8])assert.equal(M.take(s,o[i]),'')
 assert.equal(M.used(s),5);assert.ok(M.take(s,o[12]))
 assert.equal(M.gild(s,o[0],o[1]),false);M.test(s,o[0]);assert.ok(M.gild(s,o[0],o[1]))
 assert.equal(o[0].power,1);assert.equal(M.sell(s,o[1].id),120)
 assert.equal(M.sell(s,o[1].id),0)
 assert.equal(M.buy(s,'scrap'),true);assert.equal(s.money,10)
 assert.equal(M.buy(s,'scrap'),false)
 for(const a of s.junk.slice())M.sell(s,a.id)
 M.beach(s);const items=samples(s)
 for(let i of [14,1,3,15])assert.equal(M.take(s,items[i]),'')
 M.test(s,items[14])
 assert.ok(!M.gild(s,o[0],items[15]));assert.equal(o[0].power,1)
 assert.ok(M.gild(s,items[14],items[15]))
 assert.equal(M.worth(items[15]),1200);assert.ok(M.ready(s))
 assert.ok(M.deliver(s));assert.ok(!M.deliver(s));M.beach(s)
 assert.ok(s.lit);assert.equal(s.day,3);assert.equal(s.junk.length,2)
})
test('Fool’s warmth, cracking or polishing, PET processing',()=>{
 const [s,o]=beach()
 s.money=s.revenue=1200
 for(let k of ['hammer','press','polish','scan'])M.buy(s,k)
 for(let i of [2,3,4,10])M.take(s,o[i])
 for(let i of [2,4,10])M.test(s,o[i])
 assert.ok(o[4].temp>=24);assert.equal(o[4].power,0);assert.equal(M.worth(o[4]),0)
 assert.equal(M.work(s,o[2],null,'hammer').kind,'gem')
 assert.equal(M.work(s,o[10],null,'hammer').kind,'fossil')
 const a=M.work(s,o[4],null,'polish');assert.equal(M.worth(a),35)
 const b=M.work(s,null,o[3],'press');assert.equal(M.worth(b),38)
 assert.equal(M.worth(M.work(s,null,a,'pendant')),145);assert.equal(s.junk.length,3)
})
test('Linked stones consume only what a job requires. Unexamined stones are excluded.',()=>{
 const [s,o]=beach();s.money=s.revenue=1100
 for(let i of [0,5,7,9])M.take(s,o[i])
 M.test(s,o[0]);M.test(s,o[5]);M.buy(s,'link')
 assert.equal(M.power(s,o[0]),3);assert.ok(!M.gild(s,o[0],o[9]))
 M.test(s,o[7]);assert.ok(M.gild(s,o[0],o[9]));assert.equal(o[0].power+o[5].power+o[7].power,4)
 assert.ok(!M.gild(s,o[7],o[9]))
 M.buy(s,'forge');assert.equal(M.worth(M.work(s,null,o[9],'forge')),625)
})
test('Five rock capacity, retained inventory, unique positions, deterministic saves and quest solvability',()=>{
 const [s,o]=beach()
 for(const i of [0,2,4,5,7])assert.equal(M.take(s,o[i]),'')
 assert.ok(M.take(s,o[10]));assert.equal(s.rocks.length,5)
 assert.deepEqual(M.shore(JSON.parse(JSON.stringify(s))),M.shore(s))
 for(let i=0;i<5;i++){
  M.beach(s);const items=M.shore(s)
  assert.ok(items.some(a=>a.kind==='plate'))
  assert.ok(items.some(a=>a.power===10))
  assert.ok(items.every(a=>!(a.power>0)||a.temp>=21))
  assert.equal(new Set(items.map(u=>u.id)).size,items.length)
 }
})
test('No reward for selling plain rocks, repeated pickups, or a full processing bag',()=>{
 const [s,o]=beach();s.money=80;M.buy(s,'hammer')
 for(const i of [2,1,3,6,8])M.take(s,o[i])
 M.test(s,o[2]);assert.equal(M.work(s,o[2],null,'hammer'),false)
 assert.equal(s.rocks.length,1);assert.equal(M.sell(s,o[2].id),0)
 assert.ok(M.take(s,o[2]));assert.ok(M.work(s,o[2],null,'discard'));assert.equal(s.money,0)
})
test('Digging, throwing and recovering a loose rock retain only the changed depth',()=>{
 const s=M.reset(404),o=M.shore(s)[0];let r=o
 for(let i=0;i<155;i++){
  M.thrown(s,r)
  assert.equal(s.depth[o.id],i+1)
  assert.equal(M.take(s,r),'이미 주운 물건이에요.')
  if(i===1){
   const loose={...r,loose:true,x:1,z:3}
   s.landed[r.id]=loose
   assert.equal(M.take(s,loose),'')
   assert.ok(M.take(s,loose))
   assert.equal(s.depth[o.id],2)
  }
  r=M.layer(r)
 }
 const after=M.shore(JSON.parse(JSON.stringify(s))).find(u=>u.slot===o.slot)
 assert.deepEqual(after,r);assert.equal(Object.keys(s.depth).length,1)
 assert.equal(s.picked.length,0);assert.ok(JSON.stringify(s).length<1000)
})
test('Shot power changes distance, a yaw changes azimuth, gravel bounces and the sea absorbs',()=>{
 function shot(z,yaw,q,pitch=.17){
  const f=landing({x:0,y:height(z)+1.2,z},yaw,pitch,q)
  for(let i=0;i<500;i++){
   let end=advance(f,1/100,i/100)
   if(end==='sea'||end==='rest')return {end,...f}
  }
  throw Error('No landing')
 }
 const short=shot(5,0,0),long=shot(5,0,1),side=shot(5,-Math.PI/2,.5)
 assert.equal(long.end,'sea');assert.equal(short.end,'rest');assert.ok(short.hits>1)
 assert.ok(5-long.z>(5-short.z)*3);assert.ok(side.x>5);assert.ok(Math.abs(side.z-5)<1)
 assert.ok(!open(-9,13)&&!open(8,13.9)&&open(30,23.9)&&open(30,26.6)&&!open(30,28))
 assert.equal(door({x:30,z:26}),'desk');assert.equal(door({x:-9,z:11}),'shop')
})
test('Litter descriptions, press feedstock and existing saves',()=>{
 const [s,a]=beach();s.owned.press=true
 for(let i of [3,8,12,13,17]){
  const item=a[i]
  assert.ok(M.description(item).length>=20);assert.equal(M.take(s,item),'')
  assert.equal(!!M.work(s,null,item,'press'),[3,8,12].includes(i))
 }
 const old={...s,version:1,mode:'desk'}
 const n=M.upgrade(old)
 assert.equal(n.junk.length,5);assert.equal(n.mode,'desk');assert.equal(n.version,4)
})

test('Legacy hand can be put down and retrieved on a new strand',()=>{
 const old={...M.reset(1),version:1,pos:[0,3.65],held:{id:1000,kind:'stone',hue:0,power:2,seed:5,size:.15,x:0,z:1.43,yaw:0,temp:30}}
 const s=M.upgrade(old)
 assert.equal(s.held.id,1000)
 const dropped=M.shore(s).find(o=>o.id===1000)
 assert.equal(M.take(s,dropped),'');assert.equal(s.rocks.length,1);assert.equal(s.held,null)
 assert.equal(M.take(s,dropped),'이미 주운 물건이에요.')
})

test('Manual recipes have unique inputs, retain their inclusion, and can move between bag and cabinet',()=>{
 const s=M.practiceBench()
 for(const [idx,key] of ['clock','moon','sun'].entries()){
  const rock=s.rocks.at(-1)
  const cab=M.work(s,rock,null,'polish')
  assert.ok(cab.mark)
  assert.equal(M.work(s,rock,null,'polish'),false)
  assert.equal(M.work(s,null,cab,'pendant','unknown'),false)
  const mark=cab.mark
  const jewel=M.work(s,null,cab,'pendant',key)
  assert.equal(jewel.style,key);assert.equal(jewel.mark,mark)
  assert.equal(M.work(s,null,jewel,'pendant',key),false)
  assert.equal(s.junk.filter(o=>o.kind==='resin').length,2-idx)
  assert.equal(M.display(s,jewel.id,true),jewel)
  assert.equal(M.sell(s,jewel.id),0)
  assert.equal(M.display(s,jewel.id,true),false)
 }
 const saved=M.upgrade(JSON.parse(JSON.stringify(s)))
 M.beach(saved)
 assert.equal(saved.cabinet.length,3)
 const ring=saved.cabinet[2]
 const before=saved.money
 assert.equal(M.display(saved,ring.id,false),ring)
 assert.equal(M.sell(saved,ring.id),M.worth(ring))
 assert.equal(saved.money,before+M.worth(ring))
 assert.equal(M.sell(saved,ring.id),0)
})
test('Only new litter pickups restore the right stretch, restored upper shore stays clean next day',()=>{
 const s=M.reset(104),world=M.shore(s)
 const waste=world.filter(o=>M.litter(o)&&M.zone(o.x)===1).slice(0,4)
 const screw=world.find(o=>o.kind==='screw')
 M.take(s,screw);assert.deepEqual(s.tidy,[0,0,0])
 for(const item of waste){
  assert.equal(M.take(s,item),'');assert.ok(M.take(s,item))
 }
 assert.deepEqual(s.tidy,[0,4,0]);assert.deepEqual(s.restored,[0,1,0])
 const rest=M.shore(s).filter(o=>o.kind!=='stone')
 assert.deepEqual(rest,world.filter(o=>o.kind!=='stone'&&!s.picked.includes(o.id)))
 M.beach(s)
 const next=M.shore(s)
 const tide=next.filter(o=>M.litter(o)&&M.zone(o.x)===1)
 assert.ok(tide.length&&tide.every(o=>o.z<=1.8))
 assert.ok(next.some(o=>o.kind==='plate'))
 assert.deepEqual(M.upgrade(JSON.parse(JSON.stringify(s))).restored,[0,1,0])
})
test('Full inventory and old saves never lose displayed objects',()=>{
 const s=M.practiceBench()
 const item=M.work(s,s.rocks[1],null,'hammer')
 assert.equal(item.mark,'royal');assert.ok(M.display(s,item.id,true))
 while(M.used(s)<M.junkLimit(s))s.junk.push({kind:'pet',id:-M.used(s)})
 assert.equal(M.display(s,item.id,false),false)
 assert.equal(s.cabinet[0],item)
 const {cabinet,tidy,restored,...old}=M.reset(80)
 const migrated=M.upgrade(old)
 assert.deepEqual(migrated.cabinet,[]);assert.deepEqual(migrated.tidy,[0,0,0]);assert.deepEqual(migrated.restored,[0,0,0])
})
