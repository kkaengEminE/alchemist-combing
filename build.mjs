import fs from 'node:fs'
import { build } from 'esbuild'
const read = name => fs.readFileSync(name,'utf8')
const js=await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2020',legalComments:'inline',loader:{'.gltf':'text','.png':'dataurl','.jpg':'dataurl','.mp3':'dataurl','.glb':'dataurl'}})
const credits=read('NOTICE.txt')+'\n'+read('THREE-LICENSE.txt')
const html=read('src/index.html').replace('/*STYLE*/',()=>read('src/ui.css')).replace('<!--LICENSE-->',()=>'<details hidden><pre>'+credits.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre></details>').replace('/*GAME*/',()=>js.outputFiles[0].text.replaceAll('</script','<\\/script'))
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/Beachcombing-Alchemist.html',html)
