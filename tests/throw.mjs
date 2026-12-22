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
const s=M.reset(404),slot='beachcombing.alchemist.v1'
s.pos=[0,5.48,0,1.21]
await p.addInitScript(([s,slot])=>{
 if(!localStorage.getItem(slot)){
  localStorage.setItem(slot,JSON.stringify(s))
  localStorage.setItem(slot+'.settings',JSON.stringify({look:false,mute:true,quality:0}))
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
try{
 await p.goto(pathToFileURL('dist/Beachcombing-Alchemist.html').href)
 await p.waitForSelector('[data-act=start]',{timeout:15000})
 await act('start');await tick(.56)
 await p.mouse.click(512,320);await tick(1.83)
 const first=(await state()).held
 assert.ok(first?.slot)
 await press('e')
 // A second click during the forward swing must not replace the pending stone.
 await p.mouse.click(512,320);await tick(.01)
 assert.equal(await p.locator('#wander').isHidden(),true)
 assert.equal((await state()).held,null)
 await tick(2.4)
 assert.equal(await p.locator('#wander').isHidden(),false)
 let data=await state(),o=data.landed[first.id]
 assert.equal(o?.loose,true);assert.equal(data.depth[o.slot],1)
 console.log('Short throw landed',o.x,o.z)
 await walk(0,10.32);await walk(0,o.z+1.54)
 await p.reload();await p.waitForSelector('[data-act=start]');await act('start')
 await tick(.4)
 data=await state();assert.equal(data.landed[first.id].slot,o.slot)
 const [cx,cz]=data.pos
 const turn=Math.atan2(cx-o.x,cz-o.z),pitch=Math.atan2(1.44-.077-o.size*.66+.095*(cz-o.z),Math.hypot(cx-o.x,cz-o.z))
 await aim(turn,pitch);await press('e')
 assert.equal((await state()).held?.id,o.id)
 await press('q');await tick(.87);await press('e')
 assert.equal((await state()).held?.id,o.id)
 await press('f');await tick(.91)
 const saved=await state()
 assert.equal(saved.rocks[0].id,first.id);assert.deepEqual(saved.landed,{})
 assert.equal(saved.depth[o.slot],1);assert.deepEqual(errors,[])
 console.log('PASS: short throw, leave and return, reload, pick up, put down, bag once')
 // An immediate rethrow starts before the hand has risen. Even a save & exit
 // in this pose must settle the stone once, never duplicate it or lose it.
 await aim(0,1.32);await press('e')
 const quick=(await state()).held
 assert.ok(quick)
 await press('e')
 await p.reload();await p.waitForSelector('[data-act=start]');await act('start')
 const resumed=await state()
 assert.equal(resumed.held,null);assert.equal(resumed.tossed,2)
 assert.equal(resumed.landed[quick.id]?.id,quick.id)
 assert.equal(Object.keys(resumed.landed).length,1)
 assert.deepEqual(errors,[])
 console.log('PASS: immediate tap and page exit before finger release')
} catch(e){console.log(errors.slice(0,1));await shot('loose-error');throw e}finally{await browser.close()}
