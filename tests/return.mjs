import {chromium} from 'playwright'
import {reset,beach,shore,litter,take,sell,zone} from '../src/model.js'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
mkdirSync('shots',{recursive:true})
const b=await chromium.launch({channel:'chromium',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1280,height:800}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,540))})
p.setDefaultTimeout(8500)
const key='beachcombing.alchemist.v1',s=reset(404)
const beachURL=process.env.TEST_URL||pathToFileURL('dist/Beachcombing-Alchemist.html').href
for(const o of shore(s).filter(o=>litter(o)&&zone(o.x)===1).slice(0,4)){
 assert.equal(take(s,o),'');sell(s,o.id)
}
beach(s);s.pos=[-2.3,4.9,-.18,.6]
const act=k=>p.locator('[data-act="'+k+'"]').first().click()
const snap=async name=>{await p.waitForTimeout(360);await p.screenshot({path:'shots/'+name+'.jpg',quality:93})}
const save=()=>p.evaluate(k=>localStorage.getItem(k),key)
try{
 await p.addInitScript(([key,s])=>{
  if(localStorage.getItem(key))return
  localStorage.setItem(key,JSON.stringify(s))
  localStorage.setItem(key+'.settings',JSON.stringify({look:false,quality:1,mute:true}))
 },[key,s])
 await p.goto(beachURL+'?workshop=1')
 await snap('practice');await act('gild');await act('easy')
 await p.waitForSelector('.desk:not(.busy):not(.engaged) .bench')
 assert.equal(await save(),JSON.stringify(s))
 await act('sleep');await act('back')
 await act('start');await p.keyboard.press('h');await snap('restored')
 const before=JSON.parse(await save())
 assert.equal(before.money,s.money)
 assert.deepEqual(before.tidy,[0,4,0])
 await p.keyboard.down('ArrowDown');await p.waitForTimeout(585);await p.keyboard.up('ArrowDown')
 await p.keyboard.down('s');await p.waitForTimeout(1200);await p.keyboard.up('s');await snap('flowers')
 await p.keyboard.press('b');await snap('life-book')
 assert.ok((await p.locator('.zones').innerText()).includes('게와 도요새'))
 assert.deepEqual(errors,[])
 console.log('PASS: isolated practice, previous save, restoration, wildlife and journal')
}finally{if(errors.length)console.log(errors[0]);await b.close()}
