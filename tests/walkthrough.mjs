// Deterministic input playback in a disposable Playwright profile. Uses the
// shipped HTML and public controls, with no test-only hooks in the build.
import {chromium} from 'playwright'
import * as M from '../src/model.js'
import {wrap} from '../src/coast.js'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
mkdirSync('shots',{recursive:true})
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1024,height:640}})
const errors=[]
p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const s=M.reset(404),all=M.shore(s),slot='beachcombing.alchemist.v1'
await p.addInitScript(([s,slot])=>{
 if(!localStorage.getItem(slot)){
  localStorage.setItem(slot,JSON.stringify(s))
  localStorage.setItem(slot+'.settings',JSON.stringify({look:false,mute:true,quality:0,simple:true}))
 }
 let draw,now=performance.now()
 window.requestAnimationFrame=fn=>{draw=fn}
 window.step=(t=0.05)=>{
  while(t>.000001){const dt=Math.min(.105,t);draw(now+=dt*1000);t-=dt}
 }
},[s,slot])
const tick=t=>p.evaluate(t=>window.step(t),t)
const state=()=>p.evaluate(k=>{window.dispatchEvent(new Event('blur'));return JSON.parse(localStorage.getItem(k))},slot)
const shot=async n=>{await tick(.038);await p.screenshot({path:'shots/'+n+'.jpg',quality:94,timeout:14000})}
const press=async k=>{await p.keyboard.press(k);await tick(.02)}
const act=async id=>{await p.evaluate(id=>{let e=document.querySelector('[data-act="'+id+'"]');if(!e||e.disabled)throw new Error('Not available '+id);e.click()},id);await tick(.02)}
const hold=async (key,sec)=>{if(sec<1e-5)return;await p.keyboard.down(key);await tick(sec);await p.keyboard.up(key)}
async function aim(yaw,pitch){
 const [,,a,b]=(await state()).pos
 const dx=wrap(yaw-a),dy=pitch-b
 await hold(dx<0?'ArrowRight':'ArrowLeft',Math.abs(dx)/(.0035*584))
 await hold(dy>0?'ArrowDown':'ArrowUp',Math.abs(dy)/(.00335*428))
 await tick(.026)
}
async function walk(x,z){
 await aim(0,.17)
 const [cx,cz]=(await state()).pos
 await p.keyboard.down('Shift')
 await hold(x>cx?'d':'a',Math.abs(x-cx)/5.5)
 await hold(z>cz?'s':'w',Math.abs(z-cz)/5.5)
 await p.keyboard.up('Shift');await tick(.33)
 let pos=(await state()).pos
 assert.ok(Math.hypot(x-pos[0],z-pos[1])<.02,'walk '+x+','+z+' reached '+pos.join(','))
}
const at=(x,z)=>all.find(o=>Math.hypot(o.x-x,o.z-z)<.011)
async function collect(x,z){
 const o=at(x,z)
 assert.ok(o,'missing '+x+','+z)
 const [cx,cz]=(await state()).pos
 let y=o.kind==='stone'?o.size*.39:.138
 const turn=Math.atan2(cx-o.x,cz-o.z),pitch=Math.atan2(1.44-y+.095*(cz-o.z),Math.hypot(cx-o.x,cz-o.z))
 await aim(turn,pitch);await press('e')
 let before=await state()
 console.log('collect',o.kind,o.id,before.held?.id)
 if(o.kind==='stone'){
  assert.equal(before.held?.id,o.id)
  await tick(1.71);await press('f');await tick(.68)
  assert.equal((await state()).rocks.at(-1).id,o.id)
 }else assert.equal(before.junk.at(-1)?.id,o.id)
}
const work=async actName=>{await act(actName);await tick(1.15)}
async function go(key){
 await press('m');await act('go:'+key)
 for(let i=0;i<26&&await p.locator('#walkBar').count();i++)await tick(1)
 assert.equal(await p.locator('#walkBar').count(),0)
}
async function lab(){
 await go('desk')
 assert.equal((await state()).mode,'desk')
}
try{
 await p.goto(pathToFileURL('dist/Beachcombing-Alchemist.html').href)
 await p.waitForSelector('[data-act=start]',{timeout:14000})
 await act('start');await tick(.4)
 await press('e');const first=(await state()).held
 assert.ok(first);await tick(1.8);assert.ok(!/°|온기|차가운/.test(await p.locator('#app').innerText()))
 await hold('e',1.22);await tick(2.99)
 let data=await state();assert.equal(data.tossed,1);assert.equal(data.depth[first.slot],1);assert.deepEqual(data.landed,{})
 await press('e');let next=(await state()).held
 assert.ok(next&&next.id!==first.id);assert.equal(next.slot,first.slot);assert.equal(next.depth,1)
 console.log('layer',next.slot,next.depth)
 await press('q');await tick(.78)
 await collect(1.212,1.462);await collect(-.82,1.25)
 await walk(-3.17,6.05);await collect(-3.17,4.8)
 await press('i');assert.ok((await p.locator('.lore').innerText()).includes('가죽'));await shot('bag')
 await press('i')
 await walk(-4.28,6.11);await collect(-4.28,4.88)
 await walk(-.8,8.16);await collect(-.8,6.82)
 await walk(2.81,7.31);await collect(2.81,6.03)
 await lab()
 await work('test');await work('gild');assert.equal((await state()).junk[0].gold,true);await shot('gold')
 await go('shop');await shot('market')
 for(const o of (await state()).junk)await act('trade:'+o.id)
 await act('tab:tools');await act('buy:scrap');await act('close')
 assert.ok((await state()).owned.scrap)
 await walk(8.58,3.11);await collect(8.5,1.7);await collect(8.727,1.709)
 await lab()
 await act('select:'+at(8.727,1.709).id)
 await work('test');await work('gild')
 assert.ok(M.ready(await state()))
 await act('gift');await act('deliver');await tick(1.9);await p.waitForTimeout(870);await shot('dusk')
 await act('continue');assert.ok((await state()).lit)
 await go('shore');await walk(0,3.4);await aim(0,1.36);await press('e')
 const before=(await state()).held
 assert.ok(before)
 await p.reload();await p.waitForSelector('[data-act=start]');await act('start')
 assert.equal((await state()).held.id,before.id)
 await press('q');await tick(.91);assert.deepEqual(errors,[])
 console.log('PASS: new bed, aim, charging, inventory, walking, shop, lab, lighthouse, postgame, restoration')
} catch(e){
 console.log('State:',(await state()).pos,String(errors[0]||'').slice(0,380))
 await shot('failure');throw e
} finally{await browser.close()}
