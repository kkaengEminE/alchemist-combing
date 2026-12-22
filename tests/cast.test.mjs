import assert from 'node:assert/strict'
import test from 'node:test'
import {armMotion,castTiming,loosen,releasePose} from '../src/cast.js'
const values=[0,.15,.4,.75,1]

test('Button-up starts in the exact visible pose even if the last frame had less charge',()=>{
 for(const age of [0,.035,.19,.42,2])for(const q of values){
  const wind=Math.max(0,q-.04),cast=castTiming(q,wind,age)
  assert.deepEqual(armMotion(0,cast,0),armMotion(wind))
  assert.ok(cast.release>=.1&&cast.release<.28)
  assert.ok(cast.duration<.75)
  assert.equal(armMotion(0,cast,cast.release).raise,1)
  for(const rate of [15,30,60,144]){
   let last=armMotion(wind)
   for(let i=1;i<=Math.ceil(rate*cast.duration);i++){
    const pose=armMotion(0,cast,i/rate)
    for(const n of Object.values(pose))assert.ok(Number.isFinite(n))
    const speed=Math.hypot(pose.x-last.x,pose.y-last.y,pose.z-last.z)*rate
    assert.ok(speed<5)
    last=pose
   }
   assert.ok(last.y<-.45)
  }
 }
})
test('Stronger throws reach further and all casts release while moving forward and up',()=>{
 let reach=0
 for(const power of values){
  const cast=castTiming(power,power,1),at=cast.release
  const pose=time=>armMotion(0,cast,time)
  const before=pose(at-.005),after=pose(at+.005)
  assert.ok(after.z<before.z&&after.y>before.y)
  assert.ok(after.flex<before.flex)
  const forward=-pose(at+.05).z
  assert.ok(forward>reach)
  reach=forward
 }
})
test('Grip stays closed on wind-up, outer fingers release first, then fingers relax',()=>{
 const fingers=Object.keys(releasePose)
 const grip=Object.fromEntries(fingers.map(k=>[k,[20,0,28,24]]))
 const out=Object.fromEntries(fingers.map(k=>[k,[]]))
 const angles=t=>loosen(out,grip,t)
 assert.deepEqual(angles(-.08),grip)
 assert.equal(angles(-.031).Middle[2],28)
 assert.ok(angles(-.031).Little[2]<28)
 assert.ok(angles(.08).Index[2]<4)
 for(const name of fingers)assert.deepEqual(angles(.4)[name],releasePose[name][2])
})
