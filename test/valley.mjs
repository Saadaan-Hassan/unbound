import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1056,height:640}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,160))})
await page.goto('http://127.0.0.1:5178/')
await page.waitForFunction(()=>window.court?.tick>12,null,{timeout:8000})
const state=()=>page.evaluate(()=>window.court)
const shot=async name=>{console.log(name,(await state()).feet);await page.screenshot({path:'docs/evidence/valley-'+name+'.png'})}
await shot('ridge')
const key=page.keyboard
const wait=async n=>page.waitForFunction(t=>window.court.tick>=t,(await state()).tick+n)
async function go(axis,goal){
 const d=goal-(await state()).feet[axis],sign=Math.sign(d)
 if(Math.abs(d)<.35)return
 const k=axis==='x'?(d>0?'d':'a'):(d>0?'s':'w')
 const sprint=Math.abs(d)>6
 if(sprint)await key.down('Shift')
 await key.down(k)
 try{await page.waitForFunction(([a,b,s])=>s*(window.court.feet[a]-b)>=0,[axis,goal-sign*(sprint?.77:.24),sign],{timeout:24000})}
 catch(e){console.log('stuck',axis,goal,await state());throw e}
 await key.up(k);await key.up('Shift');await wait(15)
 const off=Math.abs(goal-(await state()).feet[axis])
 if(off>.65)await go(axis,goal)
}
const x=n=>go('x',n),z=n=>go('z',n)
const use=async()=>{console.log(await page.locator('#hint').textContent());await key.press('e');await wait(50)}
await z(11)
await shot('river')
await x(18);await z(27.65);await x(32)
await z(26)
await shot('village')
await z(24)
await use()
assert.ok((await state()).valley.doors[1]>.95)
await z(19)
await shot('workshop')
await z(27.65)
await x(43)
await z(2)
await shot('ford')
await z(-12)
await x(-26)
await shot('mill')
await x(-28)
await use()
assert.ok((await state()).valley.flow>.5)
await shot('wheel')
await x(22)
await z(-23)
await shot('cliff')
await z(-38)
await x(0)
await shot('observatory')
await use()
await z(-42)
await shot('inside')
assert.equal((await state()).valley.checkpoint,'Observatory')
assert.deepEqual(errors,[])
}finally{await browser.close()}
