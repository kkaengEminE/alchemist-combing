// Reproduce a returning player's workbench and travel using only shipped controls.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import * as M from '../src/model.js'
import {samples} from './fixture.mjs'

mkdirSync('shots',{recursive:true})
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:755,height:824}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
const s=M.reset(430),a=samples(s),key='beachcombing.alchemist.v1'
Object.assign(s,{version:3,mode:'desk',pos:[8,16.2,Math.PI,.2]})
for(const i of [0,2,4,1,3])M.take(s,a[i])
for(const o of s.rocks)M.test(s,o)
M.gild(s,a[0],a[1])
delete s.reagent;delete s.flakes;delete s.sale
await p.addInitScript(([s,k])=>{
 if(!localStorage.getItem(k)){
  localStorage.setItem(k,JSON.stringify(s))
  localStorage.setItem(k+'.settings',JSON.stringify({mute:true,look:false,simple:true}))
 }
 let draw,now=performance.now()
 window.requestAnimationFrame=fn=>{draw=fn}
 window.step=(t=.038)=>{
  while(t>.000001){const delta=Math.min(.094,t);draw(now+=delta*1000);t-=delta}
 }
},[s,key])
const tick=t=>p.evaluate(t=>window.step(t),t)
const state=()=>p.evaluate(k=>{window.dispatchEvent(new Event('blur'));return JSON.parse(localStorage.getItem(k))},key)
const act=async id=>{
 await p.evaluate(id=>{
  const q=document.querySelector('#extra.veil')||document.querySelector('main')
  const b=q.querySelector('[data-act="'+id+'"]')
  if(!b||b.disabled)throw Error('No active button '+id)
  const r=b.getBoundingClientRect()
  if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('Hidden '+id)
  b.click()
 },id)
 await tick()
}
async function shot(id){
 await tick();await p.waitForTimeout(220)
 await p.screenshot({path:'shots/errands-'+id+'.jpg',quality:95,timeout:18000})
}
const finish=async ()=>{
 for(let i=0;i<25&&await p.locator('#walkBar').count();i++)await tick(1)
 assert.equal(await p.locator('#walkBar').count(),0)
}
const restart=async()=>{
 await p.waitForSelector('[data-act=start]',{timeout:20000})
 await act('start');await tick(.25)
}
try{
 await p.goto(process.env.TEST_URL||pathToFileURL('dist/Beachcombing-Alchemist.html').href);await restart()
 assert.equal((await state()).pos[0],30)
 await act('select:'+a[3].id);await shot('bottle')
 await act('trash');await act('close');assert.equal((await state()).junk.length,2)
 await act('select:'+a[1].id);await shot('gold')
 await act('box');assert.equal((await state()).money,0)
 await act('crate');await act('unbox:'+a[1].id)
 await act('box');await act('recycle');await tick(1.15)
 assert.equal((await state()).flakes,1);assert.equal((await state()).junk.length,0)
 await p.reload();await restart()
 assert.equal((await state()).reagent,5);assert.equal((await state()).sale.length,1)
 await act('crate');await shot('crate');await act('go:shop')
 await tick(1.6)
 const halfway=(await state()).pos
 assert.ok(halfway[1]>13&&halfway[1]<26)
 await p.keyboard.press('w');await tick(.3)
 assert.equal(await p.locator('#walkBar').count(),0)
 await p.keyboard.press('m');await act('go:shop');await finish()
 await shot('trade')
 await act('batch');const sold=await state()
 assert.equal(sold.money,120);assert.equal(sold.sold,1);assert.equal(sold.sale.length,0)
 await p.setViewportSize({width:1280,height:800})
 await act('travel');await shot('map')
 await act('go:collector');await finish()
 assert.ok(await p.locator('.shop .commission').count())
 await act('travel');await act('go:tools');await finish()
 await act('buyDose:5');await act('buy:press')
 assert.equal((await state()).money,62);assert.equal((await state()).reagent,10)
 await act('travel');await act('go:desk')
 let caught=0
 for(let i=0;i<36&&await p.locator('#walkBar').count();i++){
  await tick(.42)
  const [x,z]= (await state()).pos
  if(caught===0&&x>15){await shot('street');caught++}
  if(caught===1&&z>12.6){await shot('turn');caught++}
  if(caught===2&&z>16.8){await shot('trail');caught++}
  if(caught===3&&z>19.3){await shot('home');caught++}
  if(caught===4&&z>23.7){await shot('inside');caught++}
 }
 assert.equal((await state()).mode,'desk');assert.equal(caught,5)
 await act('layout');await shot('rack')
 await act('slot:2');await act('place:press')
 assert.deepEqual((await state()).layout,['','','press'])
 await act('close')
 const more=await state();more.reagent=1;more.junk=[a[3],a[13]]
 more.rocks=[a[5],a[7]]
 await act('config');await act('title')
 await p.evaluate(([k,more])=>localStorage.setItem(k,JSON.stringify(more)),[key,more])
 await p.reload();await restart()
 await act('test');await tick(1.07);assert.equal((await state()).reagent,0)
 await act('select:'+a[7].id)
 assert.equal(await p.locator('[data-act=test]').count(),0)
 await act('supplies');await shot('supply');await act('buyDose:1')
 await act('test');await tick(1.07)
 assert.equal((await state()).reagent,0);assert.equal((await state()).money,60)
 await act('press');await tick(1.15);assert.equal((await state()).junk[0].kind,'resin')
 await act('select:'+a[13].id);await act('trash');await act('dispose:'+a[13].id)
 assert.equal((await state()).junk.length,1);assert.equal((await state()).money,60)
 // The opposite-wall tab also works straight from the materials drawer.
 const expanded=M.practiceBench()
 expanded.sale=[{id:71,kind:'plate',gold:true},{id:72,kind:'screw',gold:true}]
 await act('config');await act('title')
 await p.evaluate(([k,expanded])=>localStorage.setItem(k,JSON.stringify(expanded)),[key,expanded])
 await p.reload();await restart()
 await act('storage');await act('layout:3');await shot('expanded')
 await act('slot:4');await act('place:polish');await act('close')
 assert.equal((await state()).layout[4],'polish')
 await act('travel');await act('go:shop');await finish();await act('batch')
 assert.equal(await p.locator('.batchPlate').count(),1)
 await act('close');assert.equal((await state()).money,expanded.money)
 await act('batch');await act('batchYes')
 assert.equal((await state()).money,expanded.money+1320)
 assert.equal((await state()).sale.length,0)
 assert.deepEqual(errors,[])
 console.log('PASS: old desk, crate, recycle, restore, cancel, three shops, sale, supplies, forest, rack, appraisal, press and discard')
} catch(e){
 console.log(errors,await p.locator('main').innerText().catch(()=>''))
 await shot('failure');throw e
} finally{await browser.close()}
