// Run from the repo root after node build-public.mjs.
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const files=new Set(readdirSync('dist'))
const server=createServer((req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
  if(!files.has(file))return res.writeHead(404).end()
  const types={js:'text/javascript',css:'text/css',png:'image/png',webmanifest:'application/manifest+json'}
  res.setHeader('Content-Type',types[file.split('.').pop()]||'text/html; charset=utf-8')
  res.end(readFileSync('dist/'+file))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base='http://127.0.0.1:'+server.address().port+'/'
const profile=mkdtempSync(join(tmpdir(),'summer-phone-'))
let context,page
const errors=[]
async function launch(day,offline=false){
  context=await chromium.launchPersistentContext(profile,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'Asia/Kolkata',offline})
  page=context.pages()[0]
  page.setDefaultTimeout(6500)
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.setFixedTime(new Date('2026-12-'+day+'T09:30:00+05:30'))
  await page.goto(base+'#/today')
  await page.waitForSelector('.daybook')
}
const snap=async name=>{
  if(process.env.PHONE_PREVIEW){
    await page.waitForTimeout(500)
    await page.screenshot({path:join(process.env.PHONE_PREVIEW,name+'.png'),fullPage:true})
  }
}
const tap=s=>page.locator(s).first().tap()
try{
  await launch(16)
  await page.waitForFunction(()=>navigator.serviceWorker.controller)
  assert.equal(await page.evaluate(async()=> (await (await fetch('app.webmanifest')).json()).display),'standalone')
  await snap('today')
  await tap('#homeInstall')
  await tap('#installHelp button')
  await tap('#mobileDock button')
  await snap('menu')
  await tap('#mobileMenu a[data-view=money]')
  await page.waitForSelector('#txnForm')
  const enter=async(name,amount)=>{
    await page.fill('#txnForm [name=name]',name)
    await page.fill('#txnForm [name=amount]',amount)
    await page.fill('#txnForm [name=category]','Travel')
    await tap('#txnForm .btn')
  }
  await enter('Bus ticket','275.50')
  await page.waitForSelector('.txn-list .row')
  await snap('money')
  await context.close()
  await launch(17,true)
  await tap('#mobileDock a[href="#/money"]')
  assert.match(await page.innerText('.txn-list'),/Bus ticket/)
  assert.match(await page.innerText('.txn-list'),/275.50/)
  assert.equal(await page.inputValue('#txnForm [name=due]'),'2026-12-17')
  await enter('Train','100')
  await page.reload()
  await page.waitForSelector('.txn-list')
  assert.equal(await page.locator('.txn-list .row').count(),2)
  console.log('Offline launch after full browser restart on the next simulated day, plus offline write and reload passed.')
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('Simulated quota')}})
  await enter('Storage full','321')
  await page.getByText('Save failed',{exact:true}).waitFor()
  assert.equal(await page.inputValue('#txnForm [name=name]'),'Storage full')
  await page.reload()
  await page.waitForSelector('.txn-list')
  assert.equal(await page.locator('.txn-list .row').count(),2)
  await tap('#mobileDock a[href="#/notes"]')
  await tap('#newNote')
  await page.fill('#noteTitle','Offline idea')
  await page.fill('#noteBody','Check the train times')
  await snap('editing')
  await tap('.notes-back')
  await page.getByText('Offline idea',{exact:true}).first().waitFor()
  const routes=await page.locator('.toc ol a').evaluateAll(links=>links.map(a=>a.hash))
  const wide=[]
  for(const width of [390,320,768]){
    await page.setViewportSize({width,height:844})
    for(const hash of routes){
      await page.evaluate(hash=>location.hash=hash,hash)
      await page.waitForFunction(hash=>document.querySelector('.toc a.active[href="'+hash+'"]'),hash)
      await page.waitForTimeout(60)
      if(width===390)await snap(hash.split('/')[1])
      const bad=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      if(bad>1)wide.push([hash,width,bad])
      assert.equal(await page.locator('main > pre').count(),0,hash)
    }
  }
  console.log('Checked',routes.length,'routes at three widths',wide,errors)
  assert.deepEqual(wide,[])
  assert.deepEqual(errors,[])
}finally{
  await context?.close()
  server.close()
  rmSync(profile,{force:true,recursive:true})
}
