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
async function checkCorners(route){
  const issues=await page.evaluate(()=>{
    const issues=[]
    for(const [selector,radius] of [
      ['.phone-top,#mobileDock,.txn-list .row','0px'],
      ['.task.line .check','3px'],
      ['.phone-add,#taskSearch,#newNote,#accForm .btn','6px'],
      ['.daybook .write,#todayTasks .blank,#accForm','10px'],
      ['.money-page .money-card','12px'],
      ['.money-sheet[open]','15px 15px 0px 0px'],
      ['#txnForm .btn','7px'],
      ['#mobileMenu[open]','12px 12px 0px 0px']
    ]){
      for(const el of document.querySelectorAll(selector)){
        if(!el.getClientRects().length)continue
        const actual=getComputedStyle(el).borderRadius
        if(actual!==radius)issues.push({element:el.id||el.className||el.tagName,actual,expected:radius})
      }
    }
    return issues
  })
  assert.deepEqual(issues,[],route+' corner styles')
}
const tap=s=>page.locator(s).first().tap()
try{
  await launch(16)
  const version=await page.getAttribute('meta[name=app-version]','content')
  await page.waitForFunction(()=>navigator.serviceWorker.controller)
  assert.equal(await page.evaluate(async()=> (await (await fetch('app.webmanifest')).json()).display),'standalone')
  await snap('today')
  await checkCorners('Today')
  assert.equal(await page.locator('.db-sum').evaluate(el=>getComputedStyle(el).fontStyle),'italic')
  assert.equal(await page.locator('.db-greet').evaluate(el=>getComputedStyle(el).fontFamily),await page.locator('.phone-top a').evaluate(el=>getComputedStyle(el).fontFamily))
  await tap('#phoneTheme')
  assert.equal(await page.getAttribute('#phoneTheme','aria-pressed'),'true')
  await tap('#phoneTheme')
  await tap('#homeInstall')
  await tap('#installHelp button')
  assert.ok(await page.locator('.db-greet').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)<=28))
  const tasks=await page.locator('#mobileDock a[href="#/tasks/all"]').boundingBox()
  await page.mouse.move(tasks.x+tasks.width/2,tasks.y+tasks.height/2)
  await page.mouse.down()
  assert.ok(await page.evaluate(()=>!!document.querySelector('body > .touch-wave i')?.getAnimations().length))
  await page.mouse.up()
  await page.waitForSelector('#taskSearch')
  assert.equal(await page.locator('#mobileDock [aria-current]').innerText(),'Tasks')
  assert.equal(await page.locator('.daybook .index a').evaluateAll(links=>new Set(links.map(a=>a.offsetTop)).size),1)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForSelector('.touch-wave',{state:'detached'})
  await tap('#mobileDock a[href="#/today"]')
  assert.equal(await page.locator('.touch-wave').count(),0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await tap('#mobileDock button')
  await page.waitForTimeout(300)
  const grip=await page.locator('.menu-head').boundingBox()
  await page.mouse.move(155,grip.y+16)
  await page.mouse.down()
  await page.mouse.move(155,grip.y+115,{steps:5})
  await page.mouse.up()
  await page.waitForSelector('#mobileMenu',{state:'hidden'})
  console.log('Compact header, press feedback, active tab, task filter row, reduced motion and sheet dismissal passed.')
  await tap('#mobileDock button')
  await snap('menu')
  assert.equal(await page.innerText('.menu-head .app-version'),version)
  assert.ok(await page.isVisible('.menu-head .app-version'))
  await checkCorners('More')
  await tap('#mobileMenu a[data-view=money]')
  await page.waitForSelector('.flow-top [data-new=Expense]')
  const enter=async(name,amount)=>{
    await tap('.flow-top [data-new=Expense]')
    await checkCorners('Transaction entry')
    await page.fill('#txnForm [name=name]',name)
    await page.fill('#txnForm [name=amount]',amount)
    await page.fill('#txnForm [name=category]','Travel')
    await tap('#txnForm .btn')
  }
  await enter('Bus ticket','275.50')
  await page.waitForSelector('.txn-list .row')
  assert.equal(await page.innerText('.flow-top strong'),'-₹275.50')
  assert.equal(await page.innerText('.spending-item span'),'Travel')
  assert.equal(await page.isVisible('#txnForm'),false)
  await snap('money')
  await checkCorners('Money')
  assert.equal(await page.locator('.spending-bar i').count(),1)
  await tap('.txn-list .row')
  await tap('.m-remove')
  assert.equal(await page.locator('.txn-list .row').count(),0)
  await tap('#toasts button')
  await page.waitForSelector('.txn-list .row')
  await tap('[aria-label="Previous month"]')
  await page.waitForSelector(".reset-month")
  assert.equal(await page.innerText('.flow-top strong'),'₹0')
  await tap('.reset-month')
  await page.waitForSelector('.txn-list .row')
  await context.close()
  await launch(17,true)
  await tap('#mobileDock button')
  assert.equal(await page.innerText('.menu-head .app-version'),version)
  await tap('#closeMenu')
  await tap('#mobileDock a[href="#/money"]')
  assert.match(await page.innerText('.txn-list'),/Bus ticket/)
  assert.match(await page.innerText('.txn-list'),/275.50/)
  await tap('.flow-top [data-new=Expense]')
  assert.equal(await page.inputValue('#txnForm [name=due]'),'2026-12-17')
  await tap('.m-title button')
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
  for(const width of [320,390]){
    await page.setViewportSize({width,height:844})
    assert.equal(await page.locator('.editor .bar-actions .lbl').evaluateAll(buttons=>new Set(buttons.map(b=>b.offsetTop)).size),1)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  await tap('.notes-back')
  await page.getByText('Offline idea',{exact:true}).first().waitFor()
  const routes=await page.locator('.toc ol a').evaluateAll(links=>links.map(a=>a.hash))
  const wide=[]
  const widths=[390,320,360,412,761,768]
  for(const width of widths){
    await page.setViewportSize({width,height:844})
    for(const hash of routes){
      await page.evaluate(hash=>location.hash=hash,hash)
      await page.waitForFunction(hash=>document.querySelector('.toc a.active[href="'+hash+'"]'),hash)
      await page.waitForTimeout(60)
      if(width===390){await snap(hash.split('/')[1]);await checkCorners(hash)}
      const bad=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      if(bad>1)wide.push([hash,width,bad])
      assert.equal(await page.locator('main > pre').count(),0,hash)
    }
  }
  console.log('Checked',routes.length,'routes at widths',widths,wide,errors)
  assert.deepEqual(wide,[])
  await page.setViewportSize({width:390,height:844})
  await page.goto(base+'#/money/savings')
  await page.waitForSelector('.flow-top [data-new=Expense]')
  const db=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1')))
  const click=op=>tap('[data-book="'+op+'"]')
  const submit=async data=>{
    for(const [k,v] of Object.entries(data))await page.fill('.book-modal [name='+k+']',v)
    await tap('.book-modal [type=submit]')
  }
  const pin='295370'
  const open=async()=>{
    await page.waitForSelector('.book-title')
    for(let i=0;i<3;i++)await tap('.book-title')
    await page.waitForSelector('.book-modal')
  }
  const unlock=async()=>{
    await open()
    await submit({current:pin})
    await page.waitForSelector('.private-book')
  }
  const hidden=async()=>{
    await page.waitForSelector('.flow-top [data-new=Expense]')
    assert.doesNotMatch(await page.innerText('body'),/Quiet savings|Wishlist|Track savings|Handset|₹700|₹1,300|Voucher used/i)
  }
  await hidden()
  await page.evaluate(()=>{
    const d=JSON.parse(localStorage.getItem('marginalia.v1'))
    d.accounts=[{name:'Cash',id:'cash',type:'cash',balance:5000}]
    localStorage.setItem('marginalia.v1',JSON.stringify(d))
  })
  await page.reload()
  const title=await page.locator('.book-title').boundingBox()
  await page.mouse.move(title.x+6,title.y+6)
  await page.mouse.down()
  await page.waitForSelector('.book-modal')
  await page.mouse.up()
  await submit({next:pin,repeat:pin})
  await page.waitForSelector('.private-book')
  await click('wish')
  await submit({name:'Handset',target:'170000'})
  await click('purchase')
  await page.selectOption('.book-modal [name=account]','cash')
  await submit({name:'Weekend coach',category:'Travel',paid:'700',usual:'650'})
  await page.waitForSelector('.book-modal [role=alert]:visible')
  await page.fill('.book-modal [name=usual]','2000')
  assert.equal(await page.locator('.book-modal [role=alert]').isVisible(),false)
  await snap('book-form')
  await submit({usual:'2000',method:'Voucher used'})
  await page.getByText('₹1,68,700 to go',{exact:true}).waitFor()
  await snap('wishes')
  assert.equal((await db()).accounts[0].balance,4300)
  await click('lock')
  await hidden()
  await snap('posted')
  assert.match(await page.innerText('.txn-list'),/₹2,000/)
  assert.match(await page.innerText('header.page'),/₹2,375.50/)
  await tap('.reserve-link')
  assert.equal(await page.innerText('.bk-num'),'₹0')
  await click('deposit')
  await submit({value:'550.25',note:'Bank transfer'})
  await click('withdraw')
  await submit({value:'650'})
  await page.waitForSelector('.book-modal [role=alert]:visible')
  await submit({value:'50'})
  await page.getByText('₹500.25',{exact:true}).waitFor()
  await snap('real')
  await tap('.reserve-book a')
  await open()
  await submit({current:'000000'})
  await page.getByText('Incorrect PIN.').waitFor()
  await submit({current:pin})
  await page.waitForSelector('.private-book')
  assert.equal(await page.innerText('.bk-num'),'₹1,300')
  await click('wish')
  await submit({name:'Headphones',target:'500'})
  await click('first')
  await page.getByText('₹1,69,200 to go',{exact:true}).waitFor()
  await click('claim')
  await submit({})
  await page.getByText('Celebrated.').waitFor()
  await click('receipts')
  await snap('receipts')
  await click('editReceipt')
  await submit({usual:'2100.50'})
  await page.getByText('₹1,69,099.50 to go',{exact:true}).waitFor()
  await click('purchase')
  await page.selectOption('.book-modal [name=source]',{index:1})
  await submit({usual:'200'})
  await page.getByText('₹1,68,999.50 to go',{exact:true}).waitFor()
  assert.equal((await db()).txns.length,3)
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:844})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  }
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  await hidden()
  await page.reload()
  await hidden()
  await unlock()
  await click('receipts')
  await click('unlink')
  await submit({})
  await page.waitForSelector('.book-modal',{state:'detached'})
  await click('lock')
  await tap('.reserve-link')
  await page.getByText('₹500.25',{exact:true}).waitFor()
  assert.equal((await db()).accounts[0].balance,4300)
  await tap('.reserve-book a')
  await unlock()
  await click('editWish')
  await tap('.bk-delete')
  await submit({})
  await page.waitForSelector('.book-modal',{state:'detached'})
  assert.equal(await page.locator('.bk-wish').count(),0)
  await click('lock')
  await page.evaluate(()=>{
    const d=JSON.parse(localStorage.getItem('marginalia.v1'))
    d.txns.push({id:'old',amount:300,note:'Prior deal',type:'out',at:Date.now(),deal:{usual:999,aside:true}})
    localStorage.setItem('marginalia.v1',JSON.stringify(d))
  })
  await page.reload()
  if(await page.isVisible('.m-more'))await tap('.m-more')
  await page.locator('.txn-list').getByText('₹999',{exact:true}).waitFor()
  await unlock()
  await click('receipts')
  await page.getByText(/Previously marked set aside/).waitFor()
  await click('lock')
  await tap('.reserve-link')
  await page.getByText('₹500.25',{exact:true}).waitFor()
  console.log('Private wishlist, ledger, PIN, real deposits, withdrawals, overflow, claims, edits and offline reload passed.')

  await page.setViewportSize({width:360,height:800})
  await tap('#mobileDock a[href="#/tasks/all"]')
  for(const line of ['Pack bags today 4pm','Confirm the ticket today 5pm #travel']){
    await page.fill('#quickInput',line)
    await tap('.phone-add')
  }
  assert.equal(await page.locator('.task-added:visible').count(),1)
  await tap('#mobileDock a[href="#/today"]')
  await page.waitForTimeout(300)
  const box=await page.locator('#todayTasks .task .check').first().boundingBox()
  await page.touchscreen.tap(box.x-4,box.y+box.height/2)
  await page.waitForSelector('#todayTasks .task.done')
  await tap('#todayTasks .task:not(.done) [data-act=open]')
  for(const [width,height] of [[320,730],[844,390],[390,420]]){
    await page.setViewportSize({width,height})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  console.log('Rapid entry, expanded checkbox tap area and open task details in narrow, landscape and short views passed.')
  assert.deepEqual(errors,[])
}finally{
  await context?.close()
  server.close()
  rmSync(profile,{force:true,recursive:true})
}
