// Run from the Marginalia directory after dotnet build. Playwright is test-only.
import {spawn} from 'node:child_process'
import {mkdtempSync,cpSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const servers=[]
async function start(){
 const cwd=mkdtempSync(join(tmpdir(),'calendar-'))
 cpSync('wwwroot',join(cwd,'wwwroot'),{recursive:true})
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
 let db
 await p.route('**/api/state',r=>{
  if(r.request().method()==='PUT'){db=r.request().postDataJSON();return r.fulfill({status:204})}
  return db?r.fulfill({json:db}):r.fulfill({status:204})
 })
 await p.goto(base);await p.waitForTimeout(450)
 const noon=Date.parse('2026-12-16T12:00:00+05:30'),hour=3600000
 const line=(id,text,h,props={})=>({id,text,due:h==null?null:noon+h*hour,pri:1,tags:[],done:false,...props})
 const meet=(id,text,h,length,props={})=>line(id,text,h,{end:noon+(h+length)*hour,...props})
 db.tasks=[
   meet('a','Design review',-.5,1.5,{tags:['work'],who:'Lina'}),
   meet('b','Standup',.5,.5),meet('c','Lunch',2,1),
   line('d','Collect prints',3,{pri:2}),line('e','Book train',21),
   meet('f','Workshop',26,2,{who:'Sam',tags:['home']}),
   meet('g','Read',-26,1,{done:true}),line('h','Later',190),line('i','Unscheduled',null)
 ]
 const go=async route=>p.goto(base+'/#/'+route)
 await go('calendar');await p.reload();await p.waitForSelector('.cal-now')
 const txt=s=>p.locator(s).textContent()
 const count=s=>p.locator(s).count()
 assert.equal(await txt('.cal .eyebrow'),'Calendar · week 50')
 assert.equal(await txt('.cal h1'),'14 – 20 December2026')
 assert.equal(await txt('.cal-sum'),'5 meetings, 6h booked · 2 reminders.')
 assert.equal(await txt('.cal-days .today b'),'16')
 assert.equal(await count('.cal-col'),7)
 assert.equal(await count('.cal-hours span'),16)
 assert.equal(await count('.cal-col.wkend'),2)
 assert.equal(await count('.cal-next li'),5)
 assert.equal(await txt('.cal-next i'),'now')
 assert.equal(await txt('.cal-live'),'live')
 assert.equal(await count('.cal-ev.done'),1)
 assert.equal(await count('.cal-ev.pin.hot'),1)
 assert.equal(await count('.meet.slim'),1)
 const lanes=await p.locator('.today .meet').evaluateAll(rows=>rows.map(r=>[r.offsetLeft,r.offsetWidth,r.offsetHeight]))
 assert(lanes[0][0]<lanes[1][0] && lanes[0][0]===lanes[2][0])
 assert.deepEqual(lanes.map(l=>l[2]),[69,24,45])
 await p.waitForFunction(()=>document.querySelector('.cal-body').scrollTop===120)
 for(const width of [1320,1024,761,760,390,320]){
  await p.setViewportSize({width,height:1000})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width)
  assert(await p.locator('.cal-days').evaluate(el=>el.scrollWidth<=el.parentElement.clientWidth+1&&el.lastElementChild.getBoundingClientRect().right<=innerWidth))
  if(process.env.CAL_PREVIEW && [1320,390].includes(width)){
   await p.locator('.cal').screenshot({path:process.env.CAL_PREVIEW+'/'+width+'.png'})
  }
 }
 await p.setViewportSize({width:1320,height:1000})
 await p.click('.cal-next li.m')
 await p.waitForSelector('.task[data-id=a] .t-drawer')
 await go('calendar')
 await p.click('[data-w="1"]')
 assert.equal(await count('.cal-now'),0)
 assert.equal(await txt('.cal-next b >> nth=0'),'Design review')
 await go('today');await go('calendar')
 assert.match(await txt('.cal h1'),/21 – 27/)
 await p.click('[data-w="1"]')
 assert.match(await txt('.cal h1'),/Dec.*Jan.*2026/)
 await p.click('[data-w="-1"]')
 await p.click('[data-w="0"]')
 await p.waitForFunction(()=>document.querySelector('.cal-body').scrollTop===120)
 const book=async value=>{
  const dialog=p.waitForEvent('dialog').then(async d=>{
   const message=d.message()
   if(value===null)await d.dismiss()
   else await d.accept(value)
   return message
  })
  await p.locator('.cal-col').nth(4).click({position:{x:28,y:329}})
  assert.equal(await dialog,'Book 2:00 PM – 2:30 PM')
 }
 await book(null);await book('  ')
 assert.equal(await count('.cal-ev'),7)
 await book('Sketch <map> tomorrow 6pm #art @maya !!')
 await p.waitForSelector('.cal-col:nth-child(6) .meet')
 await p.waitForTimeout(300)
 const t=db.tasks.at(-1)
 assert.equal(t.due,noon+50*hour)
 assert.equal(t.end-t.due,1800000)
 assert.equal(t.est,30);assert(t.remind && t.pri>1)
 assert.equal(t.who,'Maya');assert.deepEqual(t.tags,['art'])
 assert.equal(t.text,'Sketch <map>')
 await p.reload()
 await p.click('.cal-col:nth-child(6) .meet')
 await p.waitForSelector('.t-drawer')
 assert.equal(await p.inputValue('.t-drawer [name=text]'),t.text)
 db.tasks=[]
 await go('calendar');await p.reload();await p.waitForSelector('.cal')
 assert.equal(await count('.cal-next'),0)
 assert.equal(await txt('.cal-sum'),'No meetings. Suspiciously peaceful..')
 db.tasks=[meet('early','Early',-6,2),meet('late','Late',10,2),line('night','Night',11.5)]
 await p.reload()
 await p.waitForSelector('.cal .meet')
 const geometry=await p.locator('.cal-col.today .cal-ev').evaluateAll(items=>items.map(el=>[el.offsetTop,el.offsetHeight]))
 assert.deepEqual(geometry,[[0,93],[720,45],[768,0]])
 await p.locator('.cal-next li').first().press('Enter')
 await p.waitForSelector('.task[data-id=late] .t-drawer')
 await p.fill('#quickInput','Tea today 6-6:30pm')
 await p.press('#quickInput','Enter')
 await go('calendar')
 await p.waitForSelector('.cal-ev.meet.slim')
 assert.equal(await txt('.cal-ev.meet.slim b'),'Tea')
 assert.deepEqual(errors,[])
 console.log('Calendar passed navigation, lanes, cards, six widths, task links, slot booking, persistence and empty week.')
}finally{
 for(const c of servers)if(c.exitCode===null)c.kill('SIGTERM')
 if(b)await b.close()
}
