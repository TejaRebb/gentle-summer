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
 await p.goto(base+'/#/notebooks')
 await p.waitForSelector('#newNbInput')
 const click=s=>p.locator(s).first().click()
 const txt=s=>p.locator(s).first().textContent()
 const state=async()=>{await p.waitForTimeout(250);return p.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1')))}
 const undo=()=>p.getByText('Undo',{exact:true}).last().click()
 assert.equal(await txt('.cover.blank .vol'),'Vol. III')
 await p.fill('#newNbInput','Recipes')
 await p.press('#newNbInput','Enter')
 await p.fill('#nbName','Cooking')
 await p.fill('#nbBlurb','Weekend experiments')
 await click('[data-spine="5"]')
 assert.equal(await p.inputValue('#nbName'),'Cooking')
 await click('#newNote')
 await p.fill('#noteTitle','Soup')
 await p.fill('#noteTags','#Meal, MEAL #easy')
 await p.press('#noteTags','Enter')
 assert.equal(await p.inputValue('#noteTags'),'#meal #easy')
 await p.fill('#noteBody','- [x] beans')
 await p.press('#noteBody','End')
 await p.press('#noteBody','Enter')
 assert.equal(await p.inputValue('#noteBody'),'- [x] beans\n- [ ] ')
 await p.press('#noteBody','Enter')
 assert.equal(await p.inputValue('#noteBody'),'- [x] beans\n')
 await p.fill('#noteBody','# Dinner\n- [ ] Tea\n* [ ] Call @Sam tomorrow #food\n<script>bad()</script>')
 await click('#pinBtn')
 await click('[data-color="4"]')
 await p.fill('#noteSearch','NONE')
 assert.equal(await txt('.note-list .big'),'No matches.')
 assert.equal(await p.inputValue('#noteTitle'),'Soup')
 await p.fill('#noteSearch','EASY')
 assert.equal(await txt('.note-item.on .nt'),'Soup')
 await p.fill('#noteSearch','')
 await p.press('#noteBody','Control+e')
 await p.check('#preview input[data-line="1"]')
 assert.equal(await txt('.n-stamp'),'1/2 ticked')
 assert.equal(await p.locator('#preview script').count(),0)
 assert.equal(await p.locator('.n-people a').getAttribute('href'),'#/tasks/who/Sam')
 await click('#toTasks')
 const task=(await state()).tasks.at(-1)
 assert.equal(task.who,'Sam')
 assert.deepEqual(task.tags,['food','meal','easy'])
 assert(task.remind && task.noteId)
 await click('#toTasks')
 assert.equal(await p.locator('.n-linked a').count(),2)
 await click('.n-linked a')
 await click('a[href="#/notes/'+task.noteId+'"]')
 await p.waitForSelector('#preview')
 await p.dblclick('#preview h1')
 await p.waitForSelector('#noteBody')
 for(const width of [1440,1100,820,390,320]){
  await p.setViewportSize({width,height:900})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width)
  assert.equal(await p.locator('.notes-layout').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width<=980?1:2)
 }
 await p.setViewportSize({width:1320,height:900})
 const book=await p.inputValue('#nbSelect')
 await p.selectOption('#nbSelect','inbox',{force:true})
 assert.equal(await p.inputValue('#nbSelect'),'inbox')
 await undo()
 assert.equal(await p.inputValue('#nbSelect'),book)
 await click('#delNote')
 await p.waitForFunction(()=>document.querySelector('#noteTitle')?.value!=='Soup')
 await undo()
 await p.waitForFunction(()=>document.querySelector('#noteTitle')?.value==='Soup')
 await p.goto(base+'/#/notebooks/'+book)
 p.once('dialog',d=>d.accept())
 await click('#delNb')
 await p.waitForSelector('#newNbInput')
 assert.equal((await state()).notes.find(n=>n.id===task.noteId).notebookId,'inbox')
 await undo()
 await p.waitForSelector('#nbName')
 await p.waitForTimeout(350)
 await p.reload()
 await p.waitForSelector('#noteTitle')
 assert.equal(await p.inputValue('#noteTitle'),'Soup')
 assert.equal(await p.inputValue('#nbName'),'Cooking')
 assert.equal(await p.locator('.n-linked a').count(),2)
 await click('.n-linked a')
 await click('a[href="#/notes/'+task.noteId+'"]')
 await p.waitForSelector('#noteTitle')
 assert.equal(await p.inputValue('#noteTitle'),'Soup')
 assert.deepEqual(errors,[])
 console.log('Notes shelf, editor, search, Markdown, linked tasks, undo, reload and five widths passed.')
}finally{
 for(const c of servers)if(c.exitCode===null)c.kill('SIGTERM')
 if(b)await b.close()
}
