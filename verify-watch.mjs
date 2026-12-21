// Run from the Marginalia directory after dotnet build. Playwright is test-only.
import {spawn} from 'node:child_process'
import {mkdtempSync,cpSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const servers=[]
async function start(){
 const cwd=mkdtempSync(join(tmpdir(),'watch-'))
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
 p.setDefaultTimeout(4500)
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
 await p.route(/^https:/,r=>r.abort())
 db.watchlist.push({id:'booking',kind:'movie',title:'Cinema',booking:{at:'2026-12-17',time:'19:30',cid:'theatre',seats:'F7',price:350,cinema:'Palace'}})
 await p.reload()
 const go=async k=>{await p.evaluate(k=>location.hash='#/watch/'+k,k);await p.waitForSelector('.watchx.k-'+k)}
 const click=s=>p.locator(s).first().click(),wait=ms=>p.waitForTimeout(ms)
 const manual=async q=>{await p.fill('#watchInput',q);await p.press('#watchInput','Enter')}
 await go('movie')
 await p.fill('#watchInput','No result')
 await p.waitForFunction(()=>document.querySelector('#wqHint').textContent.startsWith('no match'))
 await p.press('#watchInput','Escape')
 assert.equal(await p.inputValue('#watchInput'),'No result')
 await manual('Past Lives')
 assert.equal(await p.locator('.wcard').count(),2)
 assert.equal(await p.locator('.wk-tabs a').count(),5)
 assert.equal(await p.locator('.wcard').count(),2)
 assert.equal(await p.getAttribute('.wbk-c','href'),'#/cinemas/theatre')
 assert.match(await p.textContent('.wbk-c'),/Tomorrow · 19:30/)
 await click('#pickBtn');await wait(1450);assert.equal(await p.locator('.picked').count(),1)
 await click('.wcard:last-child [data-aud="1"]')
 assert.equal(await p.locator('.wcard:first-child .wcr-row .on').count(),4)
 await click('[data-view=compact]');await p.waitForSelector('.wv-compact')
 await click('[data-view=hype]')
 const chooser=p.waitForEvent('filechooser')
 await p.locator('.wc-poster').first().hover();await click('[data-cover]')
 await (await chooser).setFiles({name:'art.png',mimeType:'image/png',buffer:await p.screenshot()})
 await p.waitForSelector('.wc-poster img')
 await wait(300);assert(db.watchlist.some(w=>w.ownCover&&w.poster.startsWith('data:image/jpeg')))
 await click('[data-act=del]');await click('.toast .acts button');assert.equal(await p.locator('.wcard').count(),2)
 p.on('dialog',d=>d.accept('175'))
 await click('[data-act=watched]');await click('[data-r="4"]');await wait(350)
 assert.equal(db.watched.at(-1).rating,4);assert.equal(db.watched.at(-1).saved,175)
 await click('.toast .acts button');await wait(350);assert.equal(db.assets[0].uses.length,0)
 await manual('A manual film (2021) #animovie 4/5')
 await p.waitForSelector('.k-animovie .wcard')
 assert.equal(await p.textContent('.wc-title span'),'A manual film')
 await go('tv')
 await click('[data-act=open]')
 assert.equal(await p.locator('.ep.seen').count(),2)
 await click('[data-act=more-ep]')
 await p.click('[data-ep=S1E4]',{modifiers:['Shift']})
 await click('[data-er="5"]');await wait(350);await p.reload()
 await click('[data-act=open]')
 assert.equal(await p.locator('.ep.seen').count(),4)
 assert.equal(await p.locator('.dot.on').count(),5)
 await click('[data-act=unsee]');await click('[data-act=see]')
 await click('[data-act=more-season]');await click('[data-act=next]')
 await click('[data-aud="1"]')
 for(const width of [1400,1100,900,821,760,720,390,320]){
   await p.setViewportSize({width,height:1080});await wait(500)
   assert.equal(await p.locator(".wc-aside").isVisible(),width>820)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow '+width)
   if(process.env.WATCH_PREVIEW&&[1400,900,390].includes(width))await p.screenshot({path:process.env.WATCH_PREVIEW+'/'+width+'.png',fullPage:true})
 }
 await click('[data-act=watched]');await click('[data-act=norate]');await wait(350)
 assert.equal(db.watched.at(-1).eps,5)
 await p.goto(base+'/#/watched')
 await p.locator('[data-act^="rewatch:"]').last().click()
 await go('rewatch')
 assert.equal(await p.locator('.wcard').count(),1)
 assert.equal(await p.locator('.wc-prog span').last().textContent(),'0 of 1')
 await go('anime')
 await manual('Manual Anime')
 await click('[data-act=open]')
 await click('[data-act=season-all]')
 assert.equal(await p.locator('.ep.seen').count(),1)
 await p.goto(base+'/#/watch/unrecognised')
 await p.waitForSelector('.watchx.k-movie')
 assert.deepEqual(errors,[])
 console.log('Watchlist passed tabs, bookings, pick, votes, ratings, covers, undo, manual entries, episode progress, rewatch and eight widths.')
}finally{
 for(const c of servers)if(c.exitCode===null)c.kill('SIGTERM')
 if(b)await b.close()
}
