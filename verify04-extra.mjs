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
 const cwd=mkdtempSync(join(tmpdir(),'summer07-'))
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
 const p=await b.newPage()
 await p.route(/^https:/,r=>r.abort())
 p.setDefaultTimeout(5000)
 const errors=[]
 p.on('pageerror',e=>errors.push([e.name,e.message,e.stack.includes('pickers.js?v=5')]))
 await p.route('https://art.test/**',r=>r.request().url().endsWith('/bad')?r.abort():r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="30" height="45"/>'}))
 await p.goto(base)
 await p.waitForSelector('main h1')
 await p.waitForTimeout(450)
 const data=await (await fetch(base+'/api/state')).json()
 data.watchlist=[{artworkUrl100:'https://art.test/100x100.jpg'},{cover:'https://art.test/bad'},{cover:'javascript:alert(1)'},{image:{medium:'https://art.test/tv'}},{images:{jpg:{image_url:'https://art.test/anime'}}}].map((v,i)=>({...v,id:'m'+i,name:'Film '+i,kind:'movie'}))
 data.plate=[{id:'a',name:'A',amount:1},{id:'b',name:'B',amount:2}]
 assert.equal((await fetch(base+'/api/state',{method:'PUT',body:JSON.stringify(data)})).status,204)
 await p.goto(base+'/#/watch/movie')
 await p.reload()
 await p.waitForSelector('.gs-cover')
 await p.waitForFunction(()=>document.querySelectorAll('.gs-cover img').length===3)
 assert.equal(await p.locator('.gs-cover').count(),5)
 assert.equal(await p.locator('.gs-cover img').first().getAttribute('src'),'https://art.test/300x450.jpg')
 assert.equal(await p.locator('.gs-cover img').first().evaluate(x=>getComputedStyle(x).objectFit),'cover')
 const chooser=p.waitForEvent('filechooser')
 await p.locator('.wc-poster').first().hover()
 await p.locator('[data-cover]').first().click()
 const coverPicker=await chooser
 const saved=p.waitForResponse(r=>r.request().method()==='PUT'&&r.request().postData().includes('data:image/jpeg'))
 await coverPicker.setFiles({name:'cover.png',mimeType:'image/png',buffer:await p.screenshot()})
 await saved
 assert((await (await fetch(base+'/api/state')).json()).watchlist.some(x=>x.id==='m0'&&x.ownCover&&x.poster.startsWith('data:image/jpeg')))
 await p.goto(base+'/#/plate')
 await p.waitForSelector('svg.dish')
 assert.equal(await p.locator('.dish radialGradient').evaluateAll(a=>new Set(a.map(x=>x.id)).size),2)
 assert((await p.locator('select[name=feedback]').evaluate(x=>getComputedStyle(x).backgroundImage)).includes('svg'))
 await p.goto(base+'/#/subs')
 await p.waitForSelector('svg.dial[aria-label="Renewals over the next 30 days"]')
 assert.equal(await p.locator('svg.dial').getAttribute('viewBox'),'0 0 280 280')
 await p.goto(base+'/#/vault')
 await p.waitForSelector('#vtDial')
 assert.deepEqual(errors,Array(2).fill(['ReferenceError','n is not defined',true]))
 console.log('06 poster sources, fallback, custom upload, Plate gradients, caret, renewal dial and lock artwork passed')
 const a05=await b.newPage()
 a05.setDefaultTimeout(5000)
 await a05.clock.install({time:new Date('2026-01-10T12:00:00')})
 const calls=[]
 let snapshot
 await a05.route('**/api/state',async r=>{
  if(r.request().method()==='GET')return r.fulfill({status:204})
  snapshot=r.request().postDataJSON();calls.push(snapshot)
  return r.fulfill({status:204})
 })
 await a05.goto(base)
 await a05.waitForFunction(()=>localStorage.getItem('marginalia.v1'))
 assert.equal(await a05.locator('.brand').textContent(),'gentle summer.')
 assert.match(await a05.title(),/gentle summer/)
 assert.equal(snapshot.tasks.length,5)
 assert.equal(snapshot.subs.length,4)
 assert.equal(snapshot.watchlist.length,3)
 assert.equal(snapshot.watched.length,3)
 assert(await a05.evaluate(()=>['viewCinemas','viewRestaurants','viewGrocery','viewVouchers','viewVault','viewApps','cinemaSyncVisit','mgAddTxn','mgRemoveTxn','mgAccOpts'].every(k=>typeof window[k]==='function')))
 await a05.fill('#quickInput','Plan review tomorrow 3-4pm #Work @maya ~2h every weekday !!!')
 await a05.press('#quickInput','Enter')
 await a05.waitForFunction(()=>JSON.parse(localStorage.getItem('marginalia.v1')).tasks.length===6)
 const parsed=await a05.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1')).tasks.at(-1))
 assert.deepEqual([parsed.text,parsed.pri,parsed.who,parsed.est,parsed.tags[0],parsed.repeat,parsed.end-parsed.due],['Plan review',3,'Maya',120,'work','weekdays',3600000])
 const probe=structuredClone(snapshot)
 probe.accounts=[{id:'bank',name:'Bank',type:'bank',balance:150},{id:'loan',name:'Loan',type:'loan',balance:80}]
 probe.notes[0].notebookId='missing'
 probe.settings.currency='USD'
 probe.tasks.push({id:'now',text:'Timer check',remind:true,due:1,done:false,notified:false})
 const upload=async payload=>a05.setInputFiles('#importInput',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))})
 await upload(probe)
 await a05.getByText('Undo',{exact:true}).click()
 await a05.waitForFunction(()=>!document.querySelector('main').innerText.includes('Timer check'))
 await upload(probe)
 await a05.waitForFunction(()=>document.querySelector('main').innerText.includes('Timer check'))
 await a05.evaluate(()=>window.mgAddTxn({id:'transfer',type:'xfer',amount:25,from:'bank',to:'loan'}))
 const before=calls.length
 const put=a05.waitForRequest(r=>r.method()==='PUT')
 await a05.clock.fastForward(15500)
 await a05.clock.fastForward(250)
 await put
 await a05.waitForFunction(()=>JSON.parse(localStorage.getItem('marginalia.v1')).tasks.some(x=>x.id==='now'&&x.notified))
 const cache=()=>a05.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1')))
 assert.equal((await cache()).settings.currency,'INR')
 assert.equal((await cache()).notes[0].notebookId,'inbox')
 assert.deepEqual((await cache()).accounts.map(x=>x.balance),[125,55])
 await a05.evaluate(()=>window.mgRemoveTxn('transfer'))
 await a05.locator('.toast').filter({hasText:'Timer check'}).getByText('+10m').click()
 await a05.clock.fastForward(300)
 assert.deepEqual((await cache()).accounts.map(x=>x.balance),[150,80])
 assert(!(await cache()).tasks.find(t=>t.id==='now').notified)
 assert(calls.length>before)
 await a05.close()
 console.log('Seed, globals, rich parsing, import undo, normalization, account transfers, 15-second reminders and snooze passed')

}finally{
 for(const c of servers)if(c.exitCode===null)c.kill('SIGTERM')
 if(b)await b.close()
}
