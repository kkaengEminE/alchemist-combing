// Reproducible scenarios, not measurements of people or elapsed playtime.
// Every simulated trip packs one screw, one ring, one bottle and one film.
// One strategy takes the first five pebbles. The second waits for a visible
// hand signal. Neither strategy can see the hidden power before testing.
import * as M from '../src/model.js'
import {rank} from '../src/guild.js'
import assert from 'node:assert/strict'
const runs=5000
function sample(cutoff){
 const totals=[]
 let inspected=0,gotGold=0,promoted=0
 for(let seed=1;seed<=runs;seed++){
  const rnd=M.rng(Math.imul(seed,86747)),s=M.reset(seed)
  for(let i=1;s.rocks.length<5;i++){
   const o=M.rockData(Math.floor(rnd()*1e8),i,0,1,.1)
   inspected++
   if(M.intensity(o)>=cutoff)assert.equal(M.take(s,o),'')
  }
  for(const o of s.rocks)M.test(s,o)
  for(const [i,kind] of ['screw','ring','pet','film'].entries()){
   const m={id:100000+i,kind,x:0,z:1}
   assert.equal(M.take(s,m),'')
   const n=M.things[kind].cost
   if(n){
    const stone=s.rocks.filter(o=>o.power>=n).sort((a,b)=>a.power-b.power)[0]
    if(stone)assert.ok(M.gild(s,stone,m))
   }
  }
  assert.equal(M.used(s),5)
  for(const o of [...s.junk])M.sell(s,o.id)
  if(s.sold)gotGold++
  if(rank(s)>0)promoted++
  totals.push(s.money)
 }
 totals.sort((a,b)=>a-b)
 const avg=n=>Math.round(n/runs*10)/10
 return {inspected:avg(inspected),mean:avg(totals.reduce((a,b)=>a+b,0)),median:totals[runs/2],goldPct:avg(gotGold*100),secondRankPct:avg(promoted*100)}
}
const unsorted=sample(0),attentive=sample(.35)
console.table({unsorted,attentive})
assert.ok(unsorted.goldPct>50&&attentive.goldPct>unsorted.goldPct)
assert.ok(attentive.mean>unsorted.mean)
assert.ok(unsorted.median>=M.shop.scrap[2])
assert.ok(attentive.secondRankPct<100)
