import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import * as M from '../src/model.js'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
mkdirSync('shots',{recursive:true})
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1280,height:800}})
const err=[]
p.on('pageerror',e=>err.push(e.stack))
p.on('console',m=>{if(m.type()==='error')err.push(m.text())})
const key='beachcombing.alchemist.v1'
const capture=async n=>{
 await p.keyboard.press('F3')
 await p.waitForSelector('#prof:not([hidden])',{timeout:6000})
 await p.waitForTimeout(1000)
 const m=await p.locator('#prof').evaluate(el=>JSON.parse(el.dataset.stats))
 console.log(n,JSON.stringify(m))
 assert.ok(m.draws<=8&&m.active<5500&&m.surface>35000&&m.images===6&&m.imageDraws<=6)
 if(n==='desk')assert.equal(m.active,0)
 if(n==='low')assert.equal(m.radius,4.41)
 if(n==='feet')assert.ok(m.imageDraws===0&&m.active>0&&m.active<m.surface/10)
 await p.screenshot({path:'shots/profile-'+n+'.jpg',quality:94})
}
try{
 await p.goto(pathToFileURL('dist/Beachcombing-Alchemist.html').href)
 for(const [n,pos] of Object.entries({feet:[0,3.4,0,1.54],walk:[-14,2,-1.47,.07],sea:[0,2.53,-.36,.766],inland:[0,1.22,2.99,-.17],desk:[30,26,Math.PI,.01],low:[-14,2,-1.47,.07]})){
  const s=M.reset(404);s.pos=pos
  await p.evaluate(([k,s,q])=>{localStorage.setItem(k,JSON.stringify(s));localStorage.setItem(k+'.settings',JSON.stringify({look:false,quality:q}))},[key,s,+('low'!==n)])
  await p.reload()
  await p.waitForSelector('[data-act=start]',{timeout:15000})
  await p.evaluate(()=>document.querySelector('[data-act=start]').click())
  if(n==='low'){
   await p.keyboard.press('Escape')
   await p.locator('[data-act=quality]').click()
   await p.locator('[data-act=close]').click()
  }
  await capture(n)
  await p.keyboard.press('Escape');await p.locator('[data-act=title]').click({timeout:5000})
 }
 assert.deepEqual(err,[])
}finally{if(err.length)console.error(String(err[0]).slice(0,600));await browser.close()}
