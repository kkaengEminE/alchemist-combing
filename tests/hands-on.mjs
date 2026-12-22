// Exercise the real 3D bench with browser pointer input, also at a narrow
// resolution. No editor/debug flags are needed in the shipped game.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import * as M from '../src/model.js'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
mkdirSync('shots',{recursive:true})
const b=await chromium.launch({channel:'chromium',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1280,height:800}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,420))})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,700))}})
p.setDefaultTimeout(6500)
const key='beachcombing.alchemist.v1',s=M.reset(430),world=M.shore(s)
s.mode='desk';s.money=640;s.owned={hammer:true,polish:true,press:true,scan:true}
const hot=world.find(o=>o.power===2),screw=world.find(o=>o.kind==='screw')
const crystal=world.find(o=>o.kind==='stone'&&!o.power&&o.inside==='gem'&&o.seed%4===0)
const vein=world.find(o=>o.kind==='stone'&&o!==crystal&&!o.power&&o.seed%4===0)
const plastic=world.find(o=>o.kind==='wrapper')
for(const o of [hot,crystal,vein,screw,plastic])assert.equal(M.take(s,o),'')
for(const o of s.rocks)M.test(s,o)
M.work(s,null,plastic,'press')
const click=k=>p.locator('[data-act="'+k+'"]').first().click()
const wait=n=>p.waitForTimeout(n)
const snap=async name=>{await wait(110);await p.screenshot({path:'shots/'+name+'.jpg',quality:94})}
const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const idle=()=>p.waitForSelector('.desk:not(.busy):not(.engaged) .bench')
const place=async id=>p.locator('#pin-'+id).evaluate(el=>[parseFloat(el.style.left),parseFloat(el.style.top)+parseFloat(el.style.getPropertyValue('--center'))])
async function holdRock(){
 await wait(170)
 const start=await place('rock'),end=await place('target')
 await p.mouse.move(...start);await p.mouse.down()
 await p.mouse.move(...end,{steps:16})
 await wait(420)
 return end
}
async function rub(){
 const [x,y]=await holdRock()
 for(let i=0;i<7;i++){
  await p.mouse.move(x+(i%2?36:-36),y+3,{steps:6});await wait(75)
 }
 await p.mouse.up()
}
try{
 await p.addInitScript(([key,s])=>{
  if(!localStorage.getItem(key)){
   localStorage.setItem(key,JSON.stringify(s))
   localStorage.setItem(key+'.settings',JSON.stringify({mute:true,look:false}))
  }
 },[key,s])
 await p.goto(process.env.TEST_URL||pathToFileURL('dist/Beachcombing-Alchemist.html').href)
 await click('start');await idle()
 await snap('workshop')
 await click('gild');await snap('alchemist')
 await holdRock();await p.mouse.up();await wait(140)
 const level=await p.locator('#quantity').textContent()
 assert.ok(parseInt(level)>0)
 await snap('first-contact')
 assert.equal(await p.locator('#quantity').textContent(),level)
 await p.keyboard.press('Escape');await idle()
 assert.equal((await state()).rocks[0].power,2)
 assert.ok(!(await state()).junk[0].gold)
 await click('gild');await rub()
 if(await p.locator('#quantity').count()&&parseInt(await p.locator('#quantity').textContent())<100){await holdRock();await wait(3450);await p.mouse.up()}
 await idle()
 let saved=await state()
 assert.equal(saved.rocks[0].power,1);assert.ok(saved.junk[0].gold)
 console.log('PASS: contact, release pause, cancellation and one charge')
 await click('select:'+crystal.id);await click('hammer');await wait(300)
 const [x,y]=await place('rock')
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+42,y,{steps:5});await p.mouse.up()
 await p.mouse.click(61,366);await wait(490);assert.equal(await p.locator('#quantity').textContent(),'0 / 3')
 for(let i=0;i<3;i++){
  await p.mouse.click(x,y);await wait(515)
  if(i===0)await snap('crack')
  if(i===1)assert.equal((await state()).rocks.length,3)
 }
 await snap('split')
 await idle();assert.equal((await state()).junk.at(-1).mark,'royal')
 await click('display');await snap('display');await click('leaveJob')
 await click('select:'+vein.id);await click('polish');await snap('wheel')
 await holdRock();await snap('contact-wheel');await wait(3050);await p.mouse.up();await idle()
 const cab=(await state()).junk.at(-1)
 assert.ok(cab.mark&&cab.kind==='cab')
 console.log('PASS: aim, turn, crack, split, rare crystal and wheel')
 await click('pendant');await snap('design')
 await click('focus:2');await snap('ring')
 await p.setViewportSize({width:870,height:580});await snap('design-small')
 await click('assemble');await idle();saved=await state()
 const ring=saved.junk.find(o=>o.id===cab.id)
 assert.equal(ring.mark,cab.mark);assert.equal(ring.style,'sun')
 assert.equal(saved.junk.some(o=>o.kind==='resin'),false)
 await click('display');await snap('pair-small')
 await p.setViewportSize({width:1280,height:800})
 await snap('pair');assert.equal((await state()).cabinet.length,2)
 await p.reload();await click('start');await click('exhibit');await click('focus:1');await click('withdraw')
 assert.equal((await state()).cabinet.length,1)
 assert.equal((await state()).junk.find(o=>o.id===cab.id).style,'sun')
 await click('config');await click('sway');await click('close')
 assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'.settings')).sway,key),0)
 await click('book');await snap('book')
 assert.deepEqual(errors,[])
 console.log('PASS: jewellery, gallery, reload, retrieve, settings')
}catch(e){await snap('manual-fail');throw e}finally{await b.close()}
