import recording from '../assets/sea.mp3'
let ctx,buf,level
const sea=new Audio(recording);sea.loop=true;sea.volume=.53
export function audio(active,desk=false){
 if(!active){sea.pause();if(level)level.gain.value=0;return}
 if(!ctx){
  ctx=new AudioContext()
  level=ctx.createGain();level.connect(ctx.destination)
  buf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  let arr=buf.getChannelData(0)
  for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
 }
 ctx.resume().catch(()=>{});level.gain.value=.6;sea.volume=desk?.14:.53;sea.play().catch(()=>{})
}
export function sound(k,power=0){
 if(!ctx||!level.gain.value)return
 const now=ctx.currentTime
 function ping(f,vol=.12,len=.24,delay=0,end=f,type='sine'){
  const t=now+delay
  let osc=ctx.createOscillator(),gain=ctx.createGain()
  osc.frequency.setValueAtTime(f,t);osc.type=type;osc.frequency.exponentialRampToValueAtTime(end,t+len)
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.007);gain.gain.exponentialRampToValueAtTime(.0001,t+len)
  osc.connect(gain);gain.connect(level);osc.start(t);osc.stop(t+len+.012)
 }
 function hush(f,v=.43,len=.16,d=0){
  let t=now+d,b=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  b.buffer=buf;filter.type='bandpass';filter.frequency.value=f
  gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(v,t+.022);gain.gain.exponentialRampToValueAtTime(.0001,t+len)
  b.connect(filter);filter.connect(gain);gain.connect(level);b.start(t);b.stop(t+len)
 }
 if(k==='water'){hush(2200,.28,.52);ping(410,.18,.32,0,117);ping(290,.09,.19,.08,454)}
 if(k==='toss')hush(530+power*244,.139+.18*power,.172+.12*power)
 if(k==='pickup'){hush(1900,.096);ping(410,.072,.089,0,290,'triangle')}
 if(k==='rub'){hush(1380,.118,.15);ping(712,.023,.24,0,960)}
 if(k==='polish'){hush(3150,.16,.28);ping(216,.032,.18,0,182,'triangle')}
 if(k==='return'){ping(1300,.088,.17,0,2160);ping(1920,.074,.216,.21,1570)}
 if(k==='metal'){ping(1540,.11,.39);ping(2310,.04,.18,.047);ping(854,.08,.31)}
 if(k==='warm'){ping(580,.048,.53);ping(872,.039,.49,.14)}
 if(k==='cold')ping(285,.026,.18)
 if(k==='hammer'||k==='press'){hush(2083,.27,.37);ping(149,.24,.157,0,71,'triangle');hush(4200,.17,.25,.14)}
 if(k==='gold'||k==='end')([440,659.25,880,1108,1318,1760]).forEach((f,i)=>ping(f,.11,.93,i*(k==='end'?.254:.066)))
 if(k==='coin'){ping(986,.103,.251);ping(1318,.1,.39,.092)}
 if(k==='bounce'){hush(3421,.142,.139);ping(312,.073,.124,0,126,'triangle')}
 if(k==='walk')hush(2899,.049,.156)
 if(k==='ui')ping(635,.051,.12,0,428)
}
