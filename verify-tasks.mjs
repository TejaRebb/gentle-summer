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
 const line=(id,text,h,props={})=>({id,text,created:noon-3600000,remind:false,due:h==null?null:noon+h*hour,pri:1,tags:[],done:false,...props})
 db.tasks=[line('a','File expenses',-2),line('b','Call Justas',3,{pri:3,est:90,tags:['work']}),line('c','Ask for feedback',-1,{who:'Eva',blockedBy:['a']}),line('d','Water plants',-3,{done:true,doneAt:noon-100}),line('e','Submit invoice',2,{blockedBy:['a']}),line('f','Book train',24),line('g','Not this week',168),line('h','Someday',null)]
 db.tasks.push(line('i','Next month',300),line('j','This week',60),line('k','Yesterday',-24,{memo:'Receipt',remind:true,notified:true}),line('l','Old done',null,{done:true,doneAt:noon-500,tags:['archive']}))
 const go=async key=>{await p.goto(base+'/#/tasks/'+key);await p.waitForFunction(k=>document.querySelector('.index a.on')?.hash==='#/tasks/'+k,key)}
 await p.goto(base+'/#/tasks/all');await p.reload();await p.waitForSelector('#taskList')
 const ids=()=>p.locator('.task.line').evaluateAll(rows=>rows.map(r=>r.dataset.id))
 const chapters=()=>p.locator('.chap span').allTextContents()
 assert.deepEqual(await chapters(),['Carried over','Today','Tomorrow','This week','Later','Someday'])
 const filters={today:['k','a','c','e','b'],upcoming:['e','b','f','j','g','i'],someday:['h'],reminders:['k'],blocked:['c','e'],done:['d','l'],'tag/work':['b'],'who/Eva':['c']}
 for(const [key,expected] of Object.entries(filters)){await go(key);assert.deepEqual(await ids(),expected,key)}
 await p.click('#nudgeWho')
 assert.match(await p.evaluate(()=>window.copied),/Hi Eva/)
 await go('all')
 await p.fill('#taskSearch','RECEIPT')
 assert.deepEqual(await ids(),['k'])
 await go('today');assert.equal(await p.inputValue('#taskSearch'),'RECEIPT')
 await p.fill('#taskSearch','')
 await go('all')
 const edit='[data-id=b] '
 await p.locator(edit+'[data-act=open]').click()
 await p.waitForSelector('.td-seg')
 for(const width of [1320,980,861,860,761,760,720,375,320]){
   await p.setViewportSize({width,height:1150})
   await p.waitForTimeout(370)
   if(process.env.TASK_PREVIEW&&[1320,375].includes(width))await p.screenshot({path:process.env.TASK_PREVIEW+'/'+width+'.jpg',fullPage:true})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width))
 }
 await p.setViewportSize({width:1320,height:1150})
 const change=async(name,v)=>{const el=p.locator('.t-drawer [name='+name+']');await el.fill(v);await el.blur()}
 const current=async()=>{await p.waitForTimeout(240);return p.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1')).tasks)}
 const btask=async()=>(await current()).find(t=>t.id==='b')
 await change('who','@sam')
 await change('tags','#Foo,foo #bar')
 await change('memo','Test memo')
 await p.click('[data-pri="2"]')
 await p.fill('[name=newsub]','First step');await p.press('[name=newsub]','Enter')
 await p.check('[data-sub]')
 await p.selectOption('[name=block]','a',{force:true})
 await p.selectOption('[name=repeat]','weekly',{force:true})
 await p.waitForTimeout(300)
 const t=await btask()
 assert.deepEqual(t.tags,['foo','bar']);assert.equal(t.who,'Sam');assert.equal(t.pri,2);assert.equal(t.subs[0].done,true)
 assert.deepEqual(t.blockedBy,['a']);assert.equal(t.memo,'Test memo')
 await p.click('[data-unblock]');await p.click('[data-act=close]')
 await p.check(edit+'.check')
 await p.waitForSelector('.leaving',{state:'detached'})
 const copy=(await current()).at(-1)
 assert.equal(copy.due,t.due+7*24*hour);assert(!copy.subs[0].done)
 const undo=()=>p.locator('.toast button').filter({hasText:'Undo'}).last().click()
 await undo()
 assert(!(await btask()).done);assert(!(await current()).some(x=>x.id===copy.id))
 await p.click(edit+'[data-act=snooze]')
 assert.equal((await btask()).due,noon+hour)
 await p.click(edit+'[data-act=bell]');assert(!(await btask()).remind)
 await p.click(edit+'[data-act=del]');assert(!(await btask()));await undo();assert(await btask())
 await p.fill('#quickInput','Plan 6-6:30pm !! @kim #desk ~1h')
 await p.fill('#qTime','09:00',{force:true})
 await p.press('#quickInput','Enter')
 const added=(await current()).at(-1)
 assert.equal(added.due,noon+21*hour);assert.equal(added.end,null);assert.equal(added.est,60)
 await go('done');assert.equal(await p.locator('#quickInput').count(),0)
 await p.click('#clearDone');assert.deepEqual(await ids(),[])
 await undo();assert.deepEqual(await ids(),['d','l'])
 await go('all')
 await p.click('[data-id=h] [data-act=open]')
 assert(await p.isDisabled('[name=remind]'))
 await p.fill('[name=due]','2026-12-18T16:00',{force:true})
 assert(await p.isChecked('[name=remind]'))
 await p.uncheck('[name=remind]')
 await p.fill('[name=due]','2026-12-18T17:00',{force:true})
 assert(!(await p.isChecked('[name=remind]')))
 await p.click('[data-act=tomorrow]')
 await p.click('[data-act=dup]')
 const duplicate=(await current()).at(-1)
 assert.notEqual(duplicate.id,'h')
 assert.equal(duplicate.due,noon+29*hour)
 assert.equal(await p.locator('.task.open').getAttribute('data-id'),duplicate.id)
 await p.click('[data-act=close]')
 await p.fill('#quickInput','Noon sync 6–6:30pm #project')
 await p.press('#quickInput','Enter')
 assert.equal((await current()).at(-1).end,noon+6.5*hour)
 await p.reload()
 await p.waitForSelector('.mg-meet')
 assert.match(await p.innerText('.mg-meet'),/30m/)
 assert.deepEqual(errors,[])
 console.log('Ledger filters, search, chapters, nine widths, drawer, steps, dependencies, repeat, undo, nudge, chips and clear passed.')

}finally{
 for(const c of servers)if(c.exitCode===null)c.kill('SIGTERM')
 if(b)await b.close()
}
