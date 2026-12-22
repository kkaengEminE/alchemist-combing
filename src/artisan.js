import {designs,description,label,worth,money,maxDisplay,things} from './model.js'
import {icon as I} from './icons.js'
const topics={
 gild:['황금 입히기','왼쪽 돌을 집어 금속에 대고 문지르세요.','금속'],
 polish:['물 연마','왼쪽 돌을 오른쪽 회전판에 대고 천천히 움직이세요.','회전판'],
 hammer:['결 따라 쪼개기','돌을 드래그해 돌려 보고, 표면을 세 번 두드리세요.',''],
 design:['장신구 세공','연마석에 더할 재료와 완성 가격을 확인하세요.'],
 exhibit:['여울 진열장','진열품을 골라 드래그하면 돌려 볼 수 있어요.']
}
export function atelier(btn,job){
 const {action:k,index,items,stone,metal}=job
 const [title,how,to]=topics[k]
 const pin=(id,content)=>'<div class="pin" id="pin-'+id+'">'+content+'</div>'
 let center='',bottom=''
 if(items){
  const design=k==='design',o=items[index]
  for(let n=0;n<(design?items.length:maxDisplay);n++){
   const item=items[n]
   const caption=item?(design?designs[item.style][0]:label(item)):'빈 자리'
   center+=pin(n,btn('focus:'+n,caption,'nameplate'+(n===index&&item?' current':''),!item))
  }
  const title=o?label(o)+'　·　'+money(worth(o)):'진열할 표본을 가져오세요'
  const detail=o?(design?o.plan.cost+(o.plan.needs?' · '+o.plan.needs:''):description(o)):'연마한 돌, 보석, 화석, 장신구를 고물 주머니에서 골라 진열할 수 있어요.'
  bottom='<div class="caption"><h3>'+title+'</h3><p>'+detail+'</p></div>'
  if(o)bottom+=btn(design?'assemble':'withdraw',I(design?'gem':'bag')+(design?(o.plan.ok?'이 디자인으로 제작':'준비 필요'):'주머니에 담기'),'gold main',design&&!o.plan.ok)
 }else{
  center=pin('rock',k==='hammer'?'눌러서 두드리기':'집어서 옮기기')
  if(k!=='hammer')center+=pin('target',to)
  const sub=k==='gild'?label(metal)+'  ·  연금력 '+things[metal.kind].cost:k==='hammer'?'타격 횟수':'연마 진행도'
  bottom='<div class="jobstatus"><div>'+sub+'<b id="quantity">'+(k==='hammer'?'0 / 3':'0%')+'</b></div><div class="track"><i id="progress"></i></div></div>'+btn('easy','간편 완료','minor main')
 }
 return '<div class="hands"><div class="workhead"><div class="emboss">'+I(k==='hammer'?'hammer':k==='exhibit'?'book':k==='gild'?'spark':'gem',24)+'</div><div><h2>'+title+'</h2><p>'+how+'</p></div></div>'+center+
 '<div class="workfoot flex">'+btn('leaveJob','<kbd>Esc</kbd> '+(k==='exhibit'?'닫기':'취소'),'ghost main')+bottom+'</div></div>'
}
