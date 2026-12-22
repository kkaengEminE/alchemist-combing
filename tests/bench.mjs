import {samples} from './fixture.mjs'
// Reproduce advanced workshop recipes with a prepared local save.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import * as M from '../src/model.js'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
mkdirSync('shots',{recursive:true})
const b=await chromium.launch({channel:'chromium',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1366,height:768}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
const wait=t=>p.waitForTimeout(t)
const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('beachcombing.alchemist.v1')))
const act=async k=>{await p.locator('button[data-act="'+k+'"]').first().click({timeout:6500});await wait(70)}
const make=async k=>{await act(k);if(k==='pendant')await act('assemble');else if(['hammer','gild','polish'].includes(k))await act('easy');await p.waitForSelector('.desk:not(.busy)',{timeout:8000})}
const shot=async n=>{await wait(110);await p.screenshot({path:'shots/'+n+'.jpg',quality:92})}
try{
 let s=M.reset(430);s.mode='desk';s.money=s.revenue=2500
 for(const k of ['hammer','polish','press','scan','forge','link','rocks','scrap'])assert.ok(M.buy(s,k))
 const list=samples(s)
 for(let i of [2,10,4,0,5,3,1,6])M.take(s,list[i])
 await p.goto(pathToFileURL('dist/Beachcombing-Alchemist.html').href)
 await p.evaluate(x=>localStorage.setItem('beachcombing.alchemist.v1',JSON.stringify(x)),s)
 await p.reload();await act('start');await make('test');await shot('xray')
 assert.ok((await p.locator('.bench').innerText()).includes('사파이어'))
 await make('hammer');assert.ok((await save()).found.gem)
 await make('test');await make('hammer');assert.ok((await save()).found.fossil)
 await make('test');await make('polish');assert.ok((await save()).found.cab)
 await act('select:'+list[3].id);await make('press');await act('select:'+list[4].id);await make('pendant')
 let data=await save()
 assert.ok(data.found.pendant);assert.ok(data.found.resin);assert.ok(!data.junk.some(o=>o.kind==='resin'))
 await shot('pendant')
 await act('select:'+list[1].id);await make('test');await make('gild');await make('forge')
 await shot('fine');data=await save()
 assert.ok(data.junk.find(o=>o.id===list[1].id).fine);assert.equal(M.worth(data.junk.find(o=>o.id===list[1].id)),150)
 await act('select:'+list[5].id);await make('test');await act('select:'+list[6].id);await make('gild')
 assert.equal((await save()).rocks.reduce((a,r)=>a+r.power,0),0)
 await act('config');await act('quality');await act('mute');await act('close')
 await act('back');await wait(110);await shot('economy')
 assert.deepEqual(errors,[])
 console.log('PASS: x-ray, hammer, polish, recycling, pendant, gold detailing and link')
} catch(e){console.log(errors);await shot('work-error');throw e}finally{await b.close()}
