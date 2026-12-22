// Run from repository root after node build-public.mjs
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const files=new Set(readdirSync('dist'))
const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname
  const file=path==='/gentle-summer/'?'index.html':path.slice('/gentle-summer/'.length)
  if(!path.startsWith('/gentle-summer/')||!files.has(file))return res.writeHead(404).end()
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8')
  res.end(readFileSync('dist/'+file))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
  browser=await chromium.launch()
  const base=`http://127.0.0.1:${server.address().port}/gentle-summer/`
  const errors=[]
  async function visit(){
    const page=await browser.newPage()
    page.setDefaultTimeout(5000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(r.url().includes('/api/')||r.method()!=='GET')errors.push(r.url())})
    await page.goto(base+'#/referrals')
    await page.waitForSelector('.rf-empty')
    assert.match(await page.innerText('nav'),/Saved in this browser only/)
    const version=await page.getAttribute('meta[name=app-version]','content')
    assert.match(version,/^(v\d+\.\d+\.\d+|Preview [a-f0-9]{7})$/)
    assert.equal(await page.innerText('nav.toc .app-version'),version)
    assert.ok(await page.isVisible('nav.toc .app-version'))
    return page
  }
  const page=await visit()
  await page.click('[data-ref=app]')
  await page.fill('form [name=name]','Public test only')
  await page.click('form [type=submit]')
  await page.waitForSelector('[data-ref=add]')
  await page.reload()
  await page.waitForSelector('[data-ref=add]')
  assert.match(await page.innerText('h1'),/Public test only/)
  const other=await visit()
  assert.equal(await other.locator('.rf-app').count(),0)
  for(const route of ['today','tasks/all','calendar','notes','notebooks','accounts','apps/bus','referrals']){
    await other.goto(base+'#/'+route)
    await other.waitForFunction(route=>document.querySelector('ol .active')?.dataset.view===route.split('/')[0],route)
    assert.equal(await other.locator('main > pre').count(),0,route)
  }
  await other.goto(base+'#/calendar')
  await other.waitForSelector('.cal-col')
  assert.equal(await other.locator('.cal-col').count(),7)
  other.once('dialog', d=>d.accept('Calendar persistence check #sample'))
  await other.locator('.cal-col.today').click({position:{x:12,y:350}})
  await other.waitForSelector('.cal-ev.meet')
  await other.reload()
  assert.equal(await other.locator('.cal-ev.meet b').innerText(),'Calendar persistence check')
  await page.goto(base+'#/calendar')
  await page.waitForSelector('.cal-col')
  assert.equal(await page.locator('.cal-ev').count(),0)
  assert.deepEqual(errors,[])
  console.log('Public client passed storage isolation, reload, route and network checks.')
} finally { await browser?.close(); server.close() }
