// Run from the Marginalia directory after dotnet build. Playwright is test-only.
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,writeFileSync,cpSync,mkdirSync,readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const servers=[]
async function start(placeholder=false){
 const cwd=mkdtempSync(join(tmpdir(),'summer05-'))
 if(placeholder){
  mkdirSync(join(cwd,'wwwroot'))
  writeFileSync(join(cwd,'wwwroot/index.html'),'<h1>ok</h1>')
 }else cpSync('wwwroot',join(cwd,'wwwroot'),{recursive:true})
 const child=spawn('dotnet',[resolve('bin/Debug/net10.0/Marginalia.dll'),'--urls','http://127.0.0.1:0'],{
  cwd,env:{...process.env,ConnectionStrings__Marginalia:'Data Source='+join(cwd,'marginalia.db')},stdio:['ignore','pipe','inherit']
 })
 servers.push(child)
 const base=await new Promise((ok,fail)=>{
  child.stdout.on('data',d=>{const url=d.toString().match(/Now listening on: (http:\/\/127\.0\.0\.1:\d+)/);if(url)ok(url[1])})
  child.on('exit',()=>fail(Error('Test host exited')))
 })
 return {base,cwd}
}
let b
try{
 const {base}=await start()
 b=await chromium.launch()
 const p=await b.newPage({locale:'en-US',timezoneId:'Asia/Kolkata',viewport:{width:1320,height:1000}})
 p.setDefaultTimeout(3500)
 const errors=[]
 p.on('pageerror',e=>{if(!e.stack.includes('pickers.js?v=5')||e.message!=='n is not defined')errors.push(e.message)})
 await p.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'))
 await p.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}})})
 let db
 await p.route('**/api/state',r=>{
  if(r.request().method()==='PUT'){db=r.request().postDataJSON();return r.fulfill({status:204})}
  return db?r.fulfill({json:db}):r.fulfill({status:204})
 })
 await p.goto(base);await p.waitForTimeout(450)
 const noon=Date.parse('2026-12-16T12:00:00+05:30'),hour=3600000
 const line=(id,text,h,props={})=>({id,text,due:h==null?null:noon+h*hour,pri:1,tags:[],done:false,...props})
 db.tasks=[line('a','File expenses',-2),line('b','Call Justas',3,{pri:3,est:90,tags:['work']}),line('c','Ask for feedback',-1,{who:'Eva',blockedBy:['a']}),line('d','Water plants',-3,{done:true,doneAt:noon-100}),line('e','Submit invoice',2,{blockedBy:['a']}),line('f','Book train',24),line('g','Not this week',168),line('h','Someday',null)]
 await p.reload();await p.waitForSelector('[data-id="b"]')
 const txt=s=>p.locator(s).textContent()
 assert.equal(await txt('.db-greet'),'Good afternoon.')
 assert.equal(await txt('.db-tally'),'1/3struck')
 assert.equal(await txt('.db-sum'),'1 line carried over from before. No judgment. Okay, a little.')
 assert.equal(await p.locator('.dl-t').count(),5)
 assert.equal(await p.locator('.dl-t.done').count(),1)
 assert.equal(await p.locator('.dl-h').count(),9)
 assert.deepEqual(await p.locator('.task.line').evaluateAll(a=>a.map(e=>e.dataset.id)),['a','b','d','c','e','f'])
 assert.match(await txt('.colophon'),/Anonymous engineer/)
 await p.waitForTimeout(400)
 for(const width of [1320,761,760,720,375,320]){
  await p.setViewportSize({width,height:1000})
  assert(await p.locator('#quickInput').evaluate(el=>el.clientWidth>140), 'Task input width at '+width)
  assert(await p.locator('.dl-now i').evaluate(el=>el.offsetHeight<18))
  assert.equal(await p.locator('.db-num').isVisible(),width>760)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width))
  if(process.env.DAY_PREVIEW&&[1320,375].includes(width))await p.screenshot({path:process.env.DAY_PREVIEW+'/'+width+'.jpg',fullPage:true})
 }
 await p.setViewportSize({width:1320,height:1000})
 await p.click('[data-nudge]')
 assert.equal(await p.evaluate(()=>window.copied),'Hi Eva, quick nudge on: Ask for feedback. Thanks!')
 await p.waitForTimeout(300);assert(db.tasks[2].nudged)
 await p.click('[data-id=a] .check');await p.waitForFunction(()=>!document.querySelector('.leaving'))
 assert.equal(await txt('.db-tally'),'2/4struck')
 assert.equal(await txt('.db-sum'),'2 lines on today’s page, about 1.5h of work. Very doable.')
 await p.click('[data-id=e] .check');await p.waitForFunction(()=>!document.querySelector('.leaving'))
 await p.click('[data-id=b] .check');await p.waitForFunction(()=>!document.querySelector('.leaving'))
 assert.equal(await txt('.db-sum'),'A blank page today. Suspicious, but we’ll allow it.')
 await p.click('[data-id=b] .check');await p.waitForFunction(()=>!document.querySelector('.leaving'))
 await p.click('[data-id=b] .t-text');await p.fill('.t-edit','Revised');await p.press('.t-edit','Enter')
 await p.click('[data-id=b] [data-act=open]');await p.fill('.t-drawer [name=text]','Revised again');await p.locator('.t-drawer [name=text]').blur();await p.click('.t-drawer [data-act=close]')
 assert.match(await txt('[data-id=b]'),/Revised again/)
 await p.fill('#quickInput','Undated item');await p.press('#quickInput','Enter')
 await p.waitForTimeout(300);assert.equal(db.tasks.at(-1).due,null);assert(!(await txt('#todayTasks')).includes('Undated item'))
 await p.fill('#quickInput','Meeting @maya ~30m')
 await p.locator('#qDate').fill('2026-12-16',{force:true})
 await p.locator('#qTime').fill('16:30',{force:true})
 await p.press('#quickInput','Enter')
 await p.waitForTimeout(300);assert.equal(db.tasks.at(-1).due,noon+4.5*hour)
 assert.equal(await p.locator('[data-nudge=Maya]').count(),1)
 await p.locator('.dl-t').first().click();await p.waitForURL('**/#/tasks/today')
 db.tasks=[line('x','Late yesterday',-24)]
 await p.goto(base+'/#/today');await p.reload();await p.waitForSelector('.blank')
 assert.equal(await p.locator('.chap.late').count(),1)
 db.tasks=[]
 await p.reload()
 await p.waitForSelector('.day-plan')
 for(const width of [1320,375]){
  await p.setViewportSize({width,height:920})
  assert.equal(await p.locator('#quickInput').getAttribute('placeholder'),null)
  const fonts=await p.locator('#quickInput, .write .pk-btn .dd-v').evaluateAll(fields=>
   fields.map(el=>[getComputedStyle(el).fontFamily,getComputedStyle(el).fontSize]))
  assert.deepEqual(fonts.map(f=>f[1]),['14px','12px','12px'])
  assert.equal(new Set(fonts.map(f=>f[0])).size,1)
  await p.waitForTimeout(350)
  if(process.env.DAY_PREVIEW)await p.locator('.daybook').screenshot({path:process.env.DAY_PREVIEW+'/empty'+width+'.png'})
 }
 assert.equal(await txt('.write .ln-time'),'new')
 assert.equal(await p.locator('.day-add').count(),0)
 assert.equal(await p.locator('.blank .summer-hills').count(),1)
 assert.deepEqual(await p.locator('.write .pk-btn').allTextContents(),['Pick a date','Pick a time'])
 await p.click('.day-plan')
 assert(await p.locator('#quickInput').evaluate(el=>el===document.activeElement))
 await p.fill('#quickInput','Fresh air')
 await p.press('#quickInput','Enter')
 await p.waitForSelector('.task.line')
 await p.waitForTimeout(300)
 assert.equal(db.tasks.at(-1).due,noon+hour)
 await p.click('.task .check')
 await p.waitForSelector('.day-plan')
 assert.match(await txt('.blank'),/That’s a wrap/)
 assert.deepEqual(errors,[])
 console.log('Daybook chapters, timeline, summary variants, quote, tally, clipboard, task edits, date/time entry and six viewport widths passed.')
}finally{
 for(const c of servers)if(c.exitCode===null)c.kill('SIGTERM')
 if(b)await b.close()
}
