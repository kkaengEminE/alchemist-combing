import * as M from '../src/model.js'
// Find real, generated objects by traits, never by position in the array.
export function samples(s){
 const all=M.shore(s),used=new Set()
 const find=fn=>{let o=all.find(o=>fn(o)&&!used.has(o.id));used.add(o.id);return o}
 const kind=k=>find(o=>o.kind===k),pow=p=>find(o=>o.power===p)
 const cool=inside=>find(o=>!o.power&&o.inside===inside)
 return [pow(2),kind('screw'),cool('gem'),kind('pet'),find(o=>o.power===0&&o.temp>25),pow(1),kind('ring'),pow(5),kind('film'),kind('gear'),cool('fossil'),pow(0),kind('wrapper'),kind('wood'),pow(10),kind('plate'),pow(10),kind('rope')]
}
