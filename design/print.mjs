import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({headless:true})
const page=await browser.newPage({viewport:{width:1200,height:800}})
await page.goto(pathToFileURL('design/book.html').href)
await page.emulateMedia({media:'print'})
await page.evaluate(()=>document.fonts.ready)
let check=await page.evaluate(()=>[...document.querySelectorAll('section')].map((s,i)=>{
 const box=s.getBoundingClientRect(),control=s.querySelector('footer')
 const els=[...s.querySelectorAll('p,h1,h2,h3,img,table,.fig,.num,.panel,.strip,.checkrow,aside,li,.rows,blockquote,small')].filter(o=>!o.closest('footer,header'))
 const low=Math.max(...els.map(x=>Math.ceil(x.getBoundingClientRect().bottom-box.top)))
 return {page:i+1,low,space:control?Math.round(control.getBoundingClientRect().top-box.top-low):800-low,clip:Math.ceil(s.scrollHeight-box.height),wide:Math.ceil(s.scrollWidth-box.width)}
}))
console.table(check)
console.log('broken images',await page.evaluate(()=>[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src)))
await page.pdf({path:'dist/Design.pdf',printBackground:true,preferCSSPageSize:true,outline:true,tagged:true})
await browser.close()
