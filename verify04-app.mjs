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
  child.stdout.on('data',d=>{if(d.toString().includes('fail:'))console.log(d.toString().slice(0,1250));const url=d.toString().match(/Now listening on: (http:\/\/127\.0\.0\.1:\d+)/);if(url)ok(url[1])})
  child.on('exit',()=>fail(Error('Test host exited')))
 })
 return {base,cwd}
}
let b
try{
 const a=await start(true)
 const request=(path,body)=>fetch(a.base+'/'+path,body?{method:'PUT',body}:undefined)
 assert.deepEqual(await (await request('api/health')).json(),{status:'ok'})
 assert.equal((await request('api/state')).status,204)
 assert.equal((await request('api/state','{"a":1}')).status,204)
 assert.equal(await (await request('api/state')).text(),'{"a":1}')
 assert.equal((await request('api/state','{bad')).status,400)
 assert.equal(await (await request('anything')).text(),'<h1>ok</h1>')
 const sql=execFileSync('sqlite3',[join(a.cwd,'marginalia.db'),'.schema'],{encoding:'utf8'})
 assert.equal(sql.match(/CREATE TABLE/g).length,4)
 for(const name of ['AppState','Notebooks','Notes','Tasks','IX_Notes_NotebookId','IX_Notes_Updated','IX_Tasks_Done_Due'])assert(sql.includes('"'+name+'"'))
 console.log('A3 passed')
 const {base}=await start()
 b=await chromium.launch()
 const ctx=await b.newContext({viewport:{width:1440,height:960},colorScheme:'light'})
 await ctx.route(/^https:/,r=>r.abort())
 ctx.setDefaultTimeout(4000)
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>errors.push([e.name,e.message,e.stack.includes('pickers.js?v=5')]));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 p.on('response',r=>{if(!r.ok()){console.log('BAD',r.request().method(),r.status(),r.url());errors.push(r.url())}})
 const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1')))
 const server=async()=>await (await fetch(base+'/api/state')).json()
 const ready=async page=>page.waitForSelector('main h1')
 const save=async fn=>{
  const put=p.waitForResponse(r=>r.url().endsWith('/api/state')&&r.request().method()==='PUT')
  await fn();assert.equal((await put).status(),204)
 }
 const goto=async hash=>{
  await p.goto(base+'/#/'+hash)
  await p.waitForFunction(hash=>document.querySelector('ol .active')?.dataset.view===hash.split('/')[0],hash)
  await ready(p)
 }
 await p.goto(base);await ready(p);await p.waitForTimeout(500)
 assert.deepEqual(await stored(),await server())
 assert.equal((await stored()).notes[0].title,'Welcome to Marginalia')
 assert.equal((await stored()).notebooks[0].name,'Loose pages')
 assert.equal(await p.locator('link[rel=stylesheet][href*="?v="]').count(),27)
 assert.equal(await p.locator('script[src*="?v="]').count(),12)
 assert.equal(await p.locator('nav.toc').evaluate(e=>e.offsetWidth),250)
 assert.equal(await p.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(251, 250, 247)')
 await p.click('#hkBtn');await p.click('#helpBtn')
 assert(!await p.isChecked('.keys-tgl input'))
 await p.check('.keys-tgl input');await p.click('#helpDlg .btn')
 assert.equal(await p.evaluate(()=>localStorage.getItem('marginalia.keys')),'1')
 await p.keyboard.press('h');await p.waitForSelector('.hk.open');await p.keyboard.press('Escape')
 await p.keyboard.press('?');await p.waitForSelector('dialog[open]');await p.keyboard.press('Escape')
 console.log('B1–B3 available checks passed')
 await p.fill('#quickInput','call mum tomorrow 6pm !!')
 assert.match(await p.innerText('.parse'),/Tomorrow.*Medium/s)
 await save(()=>p.press('#quickInput','Enter'))
 assert.equal((await server()).tasks.at(-1).text,'call mum')
 await goto('tasks/upcoming');await p.waitForSelector('.task')
 await goto('notes');await p.click('.note-item')
 await save(()=>p.fill('#noteBody','- [ ] tea\n- [ ] coffee'))
 await p.press('#noteBody','Control+e')
 await save(()=>p.check('#preview input[data-line="0"]'))
 assert((await server()).notes[0].body.startsWith('- [x]'))
 await save(()=>p.click('#toTasks'))
 assert.equal((await server()).tasks.length,7)
 await goto('calendar');assert.match(await p.innerText('.eyebrow'),/calendar · week/i)
 await goto('money')
 async function add(name,amount,kind){
  await p.click('.flow-top [data-new='+kind+']')
  const f=p.locator('#txnForm')
  await f.locator('[name=name]').fill(name)
  await f.locator('[name=amount]').fill(String(amount))
  await save(()=>f.locator('button.primary').click())
 }
 await add('Tea',33,'Expense');assert.equal((await server()).txns.at(-1).amount,33)
 await add('Salary',100,'Income');assert.equal((await server()).txns.at(-1).type,'in')
 console.log('Quick capture, checklist, note to tasks, calendar and ledger passed')
 async function submit(kind,fields){
  if(kind==='transactions')await p.click('.flow-top [data-new=Expense]')
  const f=p.locator(kind==='transactions'?'#txnForm':'form[data-add^="'+kind+'"]')
  for(const [k,v] of Object.entries(fields)){
   const el=f.locator('[name='+k+']')
   if(await el.evaluate(e=>e.tagName)==='SELECT')await el.selectOption(v,{force:true})
   else await el.fill(v,{force:true})
  }
  await save(()=>f.locator('button.primary').click())
 }
 await goto('grocery')
 await submit('grocery',{name:'Coffee'})
 await save(()=>p.click('[data-act^="basket:"]'))
 await save(()=>p.click('[data-act=checkout]'))
 assert.equal((await server()).grocery.orders.length,1)
 await goto('cinemas');await submit('cinemas',{name:'Theatre'})
 await goto('money')
 await submit('transactions',{name:'Movie',amount:'50',category:'Entertainment',cinema:(await server()).cinemas[0].id})
 assert.equal((await server()).visits.length,1)
 await goto('subs')
 const day=n=>p.evaluate(offset=>{const d=new Date(); d.setDate(d.getDate()+offset); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')},n)
 for(const n of [29,30])await submit('subs',{name:'Day '+n,amount:String(n),due:await day(n)})
 assert.equal(await p.locator('.orb').count(),5)
 assert.equal(await p.innerText('.odo-n'),'₹2,626')
 await goto('coupons')
 await submit('coupons',{name:'Tea',code:'TEA',due:await day(-1)})
 assert.equal(await p.innerText('.p-over'),'Expired')
 await goto('vouchers')
 await submit('vouchers',{name:'Books',amount:'200'})
 await submit('redeem',{name:'Bookshop',amount:'80'})
 const v=(await server()).vouchers[0]
 assert.equal(+v.amount,120)
 assert.equal(v.used[0].where,'Bookshop')
 await goto('plate')
 await submit('plate',{name:'Cafe',amount:'70',dish:'Soup'})
 await save(()=>p.click('[data-act^="star:"]'))
 await p.getByText('Saved to favourites').waitFor()
 await goto('apps/bus');await p.waitForTimeout(350)
 await submit('apps',{name:'Bus',url:'https://example.org',code:'RIDE'})
 await p.fill('#apSearch','train')
 assert.equal(await p.locator('[data-brand]:visible').count(),0)
 await goto('travel');await p.waitForTimeout(400)
 for(const [k,v] of [['due','2030-01-10'],['end','2030-01-12']])await p.locator('form[data-add=trips] [name='+k+']').evaluate((el,v)=>{el.value=v},v)
 await submit('trips',{name:'Bengaluru'});await p.waitForTimeout(400)
 for(const tab of ['story','days','spend','pack']){
  await goto('travel/'+(await server()).trips[0].id+'/'+tab)
  await p.waitForSelector('form[data-add=plans]')
 }
 console.log('Larder, cinema link, day 29/30, expiry, redemption, favourites, app search and travel tabs passed')
 const paths=await p.locator('ol a').evaluateAll(as=>as.map(a=>a.hash.slice(2)))
 assert.equal(paths.length,21)
 for(const theme of ['light','dark']){
  await p.setViewportSize({width:1440,height:900})
  if(theme==='dark'){
   await p.click('#hkBtn');await p.click('#themeBtn');await p.keyboard.press('Escape')
   assert.equal(await p.evaluate(()=>localStorage.getItem('marginalia.theme')),'dark')
  }
  for(const width of [1440,980,760,375]){
   await p.setViewportSize({width,height:900})
   assert.equal(await p.locator('nav.toc').isVisible(),width>980)
   assert.equal(await p.locator('#mobileDock').isVisible(),width<=980)
   for(const path of paths){
    await goto(path)
    if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))errors.push([width,path])
   }
  }
 }
 assert.deepEqual(errors,Array(1).fill(['ReferenceError','n is not defined',true]))
 console.log('168 route / width / theme smoke checks passed')
 const q=await ctx.newPage()
 await q.goto(base);await ready(q)
 await goto('tasks/all');await q.goto(base+'/#/tasks/all')
 await p.fill('#quickInput','New task tomorrow')
 await save(()=>p.press('#quickInput','Enter'))
 await q.waitForFunction(()=>document.querySelector('main').innerText.includes('New task'))
 assert.match(await q.innerText('main'),/New task/)
 const expected=await server()
 await p.click('#mobileDock button')
 const download=p.waitForEvent('download')
 await p.click('#hkBtn');await p.click('#exportBtn')
 const file=await (await download).path()
 assert.deepEqual(JSON.parse(readFileSync(file)),expected)
 const fresh=await start()
 await p.goto(fresh.base);await ready(p);await p.waitForTimeout(400)
 p.once('dialog',d=>d.accept())
 await save(()=>p.setInputFiles('#importInput',file))
 assert.deepEqual(await (await fetch(fresh.base+'/api/state')).json(),expected)
 let warned=false
 p.on('console',m=>{if(m.text().includes('server unavailable, using local data.'))warned=true})
 await p.route('**/api/state',r=>r.abort())
 await p.reload();await ready(p)
 await p.waitForTimeout(400);assert(warned);assert.deepEqual(await stored(),expected)
 assert.deepEqual(errors,Array(3).fill(['ReferenceError','n is not defined',true]))
 console.log('Live tab synchronization, fresh import and failed API boot passed')
}finally{
 for(const c of servers)if(c.exitCode===null)c.kill('SIGTERM')
 if(b)await b.close()
}
