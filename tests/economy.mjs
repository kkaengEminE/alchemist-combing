// Exercise the same offline bundle and save migration the player uses.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import * as M from '../src/model.js'
import {samples} from './fixture.mjs'
mkdirSync('shots',{recursive:true})
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1280,height:800}})
const key='beachcombing.alchemist.v1'
const url=process.env.TEST_URL||pathToFileURL('dist/Beachcombing-Alchemist.html').href
page.setDefaultTimeout(13000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const button=name=>page.locator('[data-act="'+name+'"]').first()
const act=async name=>{await button(name).click();await page.waitForTimeout(75)}
const shot=async name=>{
 await page.waitForTimeout(300)
 await page.screenshot({path:'shots/v05-'+name+'.jpg',quality:94})
}
const idle=()=>page.waitForSelector('.desk:not(.busy):not(.engaged) .bench')
async function load(s){
 await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,s])
 await page.reload();await act('start')
}
try{
 const s=M.reset(49),o=samples(s)
 s.pos=[-9,11.73,Math.PI,.17];s.version=2;s.owned.hammer=true;s.money=80
 for(const i of [2,10,4,1])assert.equal(M.take(s,o[i]),'')
 for(const i of [2,10]){
  M.test(s,o[i]);M.work(s,o[i],null,'hammer')
 }
 await page.addInitScript(k=>localStorage.setItem(k+'.settings',JSON.stringify({simple:true,mute:true,look:false})),key)
 await page.goto(url)
 await load(s)
 assert.equal((await save()).revenue,160)
 await page.keyboard.press('e');await act('tab:tools')
 assert.ok(await button('buy:link').isDisabled());await shot('apprentice')
 await act('tab:collector');await shot('special')
 const got=M.offer(s,s.junk.find(v=>v.id===o[2].id))
 await act('appraise:'+o[2].id)
 assert.equal((await save()).revenue,160+got)
 await act('tab:lab');await act('buy:lab')
 assert.equal((await save()).money,80+got-260)
 await act('tab:tools');await act('buy:scrap')
 assert.ok(await button('buy:scrap').isDisabled())
 assert.equal((await save()).daySpent,370)
 await act('close');await act('ledger');await shot('ledger')
 await act('close');await page.reload();await act('start')
 const upgraded=await save()
 assert.equal(upgraded.version,4);assert.equal(upgraded.revenue,160+got)
 assert.equal(upgraded.owned.lab,true)
 const prepared=M.practiceBench()
 await act('config');await act('title')
 await load(prepared)
 await act('storage');await shot('storage')
 const screw=prepared.junk[0],hot=prepared.rocks[0]
 await act('deposit:'+screw.id);await act('deposit:'+hot.id)
 assert.equal((await save()).storage.length,2)
 await act('layout');await act('slot:0');await act('place:lathe')
 assert.deepEqual((await save()).layout,['lathe','draw','lab','press','hammer','scan'])
 await shot('layout')
 await act('place:herbs');await act('slot:1');await act('place:scan');await shot('herbs')
 await page.reload();await act('start');await shot('bench')
 assert.deepEqual((await save()).layout,['herbs','scan','lab','press','hammer','draw'])
 await act('storage');await act('retrieve:'+screw.id);await act('retrieve:'+hot.id);await act('close')
 assert.equal((await save()).storage.length,0)
 await act('gild');await idle();await act('draw');await idle()
 const wire=(await save()).junk.find(v=>v.id===screw.id)
 assert.equal(wire.kind,'wire');assert.equal(M.worth(wire),200)
 await shot('wire')
 await act('select:'+prepared.rocks.at(-1).id);await act('polish');await idle()
 await act('pendant');await act('focus:5')
 await shot('watch')
 await act('assemble');await idle()
 const product=(await save()).junk.find(o=>o.style==='watch')
 assert.ok(product?.mark);assert.equal(M.worth(product),880)
 assert.equal((await save()).junk.filter(o=>o.kind==='wire').length,1)
 assert.equal((await save()).junk.some(o=>o.kind==='gear'),false)
 await act('display');await act('withdraw');await act('back');await page.keyboard.press('h');await shot('interior')
 const original=await save()
 await page.goto(url+'?workshop=1');await idle();await act('market')
 await act('tab:lab');await shot('facilities')
 await act('close');await act('select:'+prepared.rocks[3].id);await act('polish');await act('easy');await idle()
 await act('market');await act('tab:collector')
 await page.setViewportSize({width:870,height:580})
 await shot('order');await act('appraise:'+prepared.rocks[3].id)
 assert.match(await page.locator('.commission').textContent(),/납품 완료/)
 await act('tab:tools');await shot('small');await act('close')
 assert.deepEqual(await save(),original)
 await page.setViewportSize({width:1280,height:800})
 await act('back')
 await act('config');await act('trial')
 await page.waitForSelector('.dialog.shop')
 await shot('trial')
 const ring=M.practiceBench(true).junk[0]
 await act('trade:'+ring.id)
 assert.match(await page.locator('.guild').textContent(),/세공사/)
 await act('tab:lab');await page.waitForTimeout(3610);await shot('upgrade')
 await act('buy:lab');await act('tab:tools');await act('buy:hammer');await act('close')
 await act('storage');await act('layout');await shot('first-room');await act('close')
 await act('sleep');assert.equal(await button('storage').count(),0)
 await act('market');assert.match(await page.locator('.guild').textContent(),/견습생/)
 await act('close');await act('back');await page.waitForSelector('[data-act=start]')
 assert.deepEqual(await save(),original)
 assert.deepEqual(errors,[])
 console.log('PASS: migrated shop, collector, rank, purchases, room, storage, layout, wire, watch, reset-safe practice')
} catch(error){
 console.log(errors);await shot('failure');throw error
} finally{await browser.close()}
