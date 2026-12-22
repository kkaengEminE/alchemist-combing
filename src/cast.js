import {clamp,ease} from './coast.js'

// All times are seconds relative to button-up. The arm leads the wrist.
// Take an extra beat to finish lifting the hand on an immediate double tap.
export function castTiming(strength,wind,age){
 const power=clamp(strength,0,1),lead=.118*(1-ease(age/.41))
 const release=lead+.11+.047*power
 return {power,wind,lead,release,duration:release+.333+.124*power}
}

// Offsets in metres in the hand camera, and angles in radians. The start of
// the stroke is exactly the last visible wind-up, even between input frames.
export function armMotion(wind,cast=null,elapsed=0){
 const load=ease(cast?cast.wind:wind)
 const q=cast?.power||0
 const t=cast?elapsed-cast.release:-1
 const drive=cast?ease((elapsed-cast.lead-.013)/(.14+.069*q)):0
 const lift=cast?ease((elapsed-cast.lead-.027)/(.088+.09*q)):0
 const cock=cast?ease(elapsed/(cast.lead+.041+.012*q))*(1-ease((t+.079)/.093)):0
 const flick=ease((t+.043)/(.107+.035*q))
 const cross=ease((t+.013)/(.15+.05*q))
 const lower=ease((t-.018*q)/(.135+.118*q))
 const recover=ease((t-.122)/(.211+.124*q))
 const start=load*(1-drive)
 const reach=drive*(1-recover)
 const follow=cross*(1-recover)
 const drop=.441*recover+(.117+.022*q)*lower
 return {
  x:.071*start+.009*cock-(.056+.071*q)*reach+(.02-.067*q)*follow+.03*recover,
  y:-.024*load*(1-lift)-.018*Math.sin(load*Math.PI)*(1-lift)-.021*cock+(.022+.046*q)*lift-drop,
  z:.093*start+.014*cock-(.148+.193*q)*reach+.052*recover,
  pitch:.113*start+.068*cock-(.214+.105*q)*reach-.094*follow+.165*recover,
  yaw:.138*start-(.102+.125*q)*reach+.063*follow,
  roll:-.23*start+.052*cock+(.086+.105*q)*reach+(.036+.104*q)*follow,
  flex:.146*start+.173*cock-(.275+.097*q)*flick*(1-recover),
  twist:-.069*start+(.082+.074*q)*flick*(1-recover),
  raise:cast?ease(elapsed/cast.release):0
 }
}

// Finger lift starts on the outside of the grip. Index and middle finish
// guiding the stone, then the hand relaxes back into a loose curl.
export const releasePose={
 Thumb: [-.05,[ 2,-3, 2, 3],[11,-5, 8,10]],
 Index: [-.029,[-6, 2, 2, 3],[ 9, 3,14, 9]],
 Middle:[-.023,[-5, 0, 4, 4],[13, 0,19,12]],
 Ring:  [-.04,[ 2, 2, 9, 6],[21, 3,29,16]],
 Little:[-.051,[ 8, 4,14, 8],[30, 6,37,20]]
}
export function loosen(out,contact,seconds){
 for(const name in releasePose){
  const [onset,open,rest]=releasePose[name]
  const ready=contact[name]
  for(let j=0;j<4;j++){
   const lag=Math.max(0,j-1)*.006
   const spread=ease((seconds-onset-lag)/.077)
   const settle=ease((seconds-.097-onset*.37-lag)/.207)
   const angle=ready[j]+(open[j]-ready[j])*spread
   out[name][j]=angle+(rest[j]-angle)*settle
  }
 }
 return out
}
