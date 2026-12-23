// Rank follows lifetime sales. A purchase can never undo a promotion.
export const ranks=[
 ['견습생',0,'기본 도구와 첫 주머니'],
 ['세공사',300,'연금 연결대 · 작업장 증축 · 금세공'],
 ['장인',1200,'금선 인발기 · 정밀 연마 · 대형 주머니'],
 ['명장',3600,'시계 선반 · 금조각 끌 · 대형 서랍장']
]
export const rank=s=>ranks.reduce((n,[,limit],i)=>s.revenue>=limit?i:n,0)
export const money=v=>v.toLocaleString('ko-KR')+' C'
// Name, effect, cost, icon, minimum rank, prerequisite, counter
export const shop={
 scrap:['고물 주머니 Ⅰ','5 → 9칸. 6칸짜리 철판을 담을 수 있어요.',110,'bag',0],
 rocks:['돌 주머니 Ⅰ','5 → 8칸. 햇빛에 데워진 돌도 더 챙길 수 있어요.',150,'stone',0],
 sensor:['호박석 반지','손등에 온기의 문양이 더 빨리 떠오릅니다.',95,'temp',0],
 press:['재활용 압착기','물빛 병과 포장재를 수지로 만들어 38 C에 팔거나 장신구에 써요.',48,'recycle',0],
 hammer:['지질 망치','식은 돌을 깨서 구리, 사파이어, 화석을 찾습니다.',80,'hammer',0],
 polish:['연마기','돌을 갈아 35 C에 팔거나 수지를 더해 장신구를 만듭니다.',135,'gem',0],
 scrap2:['고물 주머니 Ⅱ','9 → 12칸. 철판 두 장을 담을 수 있어요.',310,'bag',1,'scrap'],
 rocks2:['돌 주머니 Ⅱ','8 → 11칸. 연결할 돌을 더 모아 오세요.',260,'stone',1,'rocks'],
 link:['연금 연결대','감정한 돌들의 힘을 합쳐 모자란 만큼만 보탭니다.',280,'spark',1],
 forge:['금세공 도구','황금에 물결을 새겨 금속 매입가를 25% 올립니다.',380,'tool',1],
 press2:['이중 압착기','더 맑은 수지를 얻어요. 수지와 그 장신구에 20 C를 더 받습니다.',220,'recycle',1,'press'],
 scan:['황동 투시경','엑스레이처럼 돌 안을 비춰 감정한 돌을 깨기 전에 속을 확인해요.',460,'eye',1,'hammer'],
 scrap3:['고물 주머니 Ⅲ','12 → 16칸. 철판 둘에 톱니바퀴와 나사까지.',590,'bag',2,'scrap2'],
 rocks3:['돌 주머니 Ⅲ','11 → 15칸. 다양한 무늬의 돌을 한 번에 담아요.',490,'stone',2,'rocks2'],
 polish2:['정밀 연마기','새 연마석과 그 장신구에 35 C를 더 받습니다.',420,'gem',2,'polish'],
 forge2:['금조각 끌','금세공 보너스가 25%에서 50%로 오릅니다. 새로 세공할 때 적용돼요.',910,'tool',3,'forge'],
 lab:['작업장 증축','맞은편에 설비 세 자리와 재료 보관용 8칸 서랍을 더합니다.',260,'home',1,null,'lab'],
 draw:['금선 인발기','황금 나사나 황금 구리를 금실로 뽑아 나침반에 씁니다.',620,'spark',2,'forge','lab'],
 drawers:['대형 서랍장','재료 보관 공간을 8 → 20칸으로 늘립니다.',580,'bag',3,'lab','lab'],
 lathe:['시계 선반','금실과 톱니바퀴를 끼워 조수 회중시계를 만듭니다.',980,'gear',3,'draw','lab']
}
export function requirement(s,k){
 const offer=shop[k]
 if(!offer)return '판매하지 않는 품목'
 const [,,price,,level,first]=offer
 if(s.owned[k])return '보유 중'
 if(rank(s)<level)return ranks[level][0]+'부터'
 if(first&&!s.owned[first])return shop[first][0]+' 필요'
 return price>s.money?money(price-s.money)+' 부족':''
}
export const furniture={
 lab:'호두나무 서랍장',herbs:'해초 표본병',press:'압착기',hammer:'파쇄대',polish:'연마기',scan:'황동 투시경',draw:'인발기',lathe:'시계 선반'
}
export const furnitureOwned=(s,k)=>Object.hasOwn(furniture,k)&&(k==='herbs'?s.owned.lab:s.owned[k])
export function place(s,slot,k){
 if(!Number.isInteger(slot)||slot<0||slot>=s.layout.length||(k&&!furnitureOwned(s,k)))return false
 const before=s.layout.indexOf(k)
 if(k&&before!==-1)s.layout[before]=s.layout[slot]
 s.layout[slot]=k||''
 return true
}
export function buy(s,k){
 if(!Object.hasOwn(shop,k)||requirement(s,k))return false
 s.money-=shop[k][2];s.daySpent+=shop[k][2];s.owned[k]=true
 if(k==='lab')s.layout.push('lab','herbs','')
 else if(furnitureOwned(s,k)&&s.layout.includes(''))place(s,s.layout.indexOf(''),k)
 return true
}
export function guildState(){
 return {revenue:0,daySales:0,daySpent:0,orderDay:0,storage:[],layout:['','','']}
}
// Up to 0.4 every purchase was permanent, and the only income was sales.
// Add back the actual historical prices, never today's price list.
export function legacyRevenue(s){
 const paid={scrap:110,rocks:150,sensor:95,press:48,hammer:80,polish:135,link:240,forge:390,scan:460}
 return s.money+Object.entries(paid).reduce((sum,[k,cost])=>sum+(s.owned[k]?cost:0),0)
}
