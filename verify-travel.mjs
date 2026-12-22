// Run from the repo root after node build-public.mjs. Trips are made up and every outside service is simulated.
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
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
const NOW='2026-12-16T09:30:00+05:30'
const PLACES={fort:['Old Fort','12.1','77.1'],lake:['Blue Lake','12.2','77.2'],market:['Night Market','12.3','77.3']}
// Just enough of the map library to record what the app draws.
const LEAFLET=`window.pins=[];window.L={
 map(el){const m={fitBounds(){return m},setView(p,z){window.view=[p,z];return m},invalidateSize(){},remove(){window.pins=[]}};return m},
 tileLayer(){const t={on(){return t},addTo(){return t}};return t},divIcon:o=>o,
 marker(p,o){const k={addTo(){window.pins.push({p,html:o.icon.html,alt:o.alt});return k},bindPopup(){return k},openPopup(){window.opened=o.alt}};return k}}`
let browser
const errors=[]
async function start({map=true,search=true,...options}={}){
  const context=await browser.newContext({viewport:{width:1280,height:900},timezoneId:'Asia/Kolkata',locale:'en-IN',serviceWorkers:'block',...options})
  const net={map,search,times:[],queries:[]}
  await context.route(/^https:/,r=>{
    const u=new URL(r.request().url()),json=data=>r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}})
    if(u.hostname==='unpkg.com'&&net.map)return r.fulfill(u.pathname.endsWith('css')?{contentType:'text/css',body:''}:{contentType:'text/javascript',body:LEAFLET})
    if(u.hostname==='nominatim.openstreetmap.org'&&net.search){
      const q=u.searchParams.get('q');net.times.push(Date.now());net.queries.push(q)
      if(!u.searchParams.has('limit')||u.searchParams.get('limit')==='1')return json([{lat:'12',lon:'77',geojson:{type:'Polygon',coordinates:[[[1,1],[2,1],[2,2],[1,1]]]}}])
      const hit=Object.keys(PLACES).find(k=>q.toLowerCase().startsWith(k))
      return json(hit?[{name:PLACES[hit][0],display_name:PLACES[hit][0]+', Sample Road, Testville',lat:PLACES[hit][1],lon:PLACES[hit][2]}]:[])
    }
    return r.abort()
  })
  const page=await context.newPage()
  page.setDefaultTimeout(6000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.setFixedTime(new Date(NOW))
  await page.goto(base+'#/travel')
  await page.waitForSelector('.tv-new')
  const t={context,page,net,
    db:()=>page.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1'))),
    go:async hash=>{await page.evaluate(h=>location.hash=h,'#/'+hash);await page.waitForTimeout(40)},
    // Leave the app first, or a save still in flight could overwrite the made-up data.
    seed:async patch=>{
      const back=page.url()
      await page.goto(base+'icon-192.png')
      await page.evaluate(p=>{const d=JSON.parse(localStorage.getItem('marginalia.v1'))||{notebooks:[],notes:[],tasks:[],assets:[],budgets:{},settings:{}};localStorage.setItem('marginalia.v1',JSON.stringify({...d,...p}))},patch)
      await page.goto(back);await page.waitForSelector('main h1')
    },
    names:day=>page.locator(`.tv-list[data-day="${day}"] .tv-item b`).allInnerTexts(),
    toast:title=>page.locator('.toast',{hasText:title}).last(),
    undo:async title=>{const box=page.locator('.toast',{hasText:title}).last();await box.getByText('Undo').click();await box.waitFor({state:'detached'})},
    fits:async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Too wide: '+page.url()),
    sheet:async(values,submit=true)=>{
      for(const [k,v] of Object.entries(values)){
        const el=page.locator(`.tv-sheet [name=${k}]`)
        if(await el.evaluate(e=>e.tagName)==='SELECT')await el.selectOption(v);else await el.fill(v)
      }
      if(submit)await page.click('.tv-sheet [type=submit]')
    }}
  t.date=(name,value)=>page.locator(`form[data-add=trips] [name=${name}]`).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))},value)
  return t
}
const trip=(id,name,due,end,more={})=>({id,name,place:name,country:'',due,end,...more})
const place=(id,parent,day,name,more={})=>({id,parent,tab:'days',day,name,...more})

async function planning(){
  const {page,db,names,undo,sheet,go,net,date,toast,fits}=await start()
  const form='form[data-add=trips] '
  await page.fill(form+'[name=name]','Testville')
  await page.click(form+'.btn')
  await toast('Check the trip').waitFor()
  await date('due','2027-01-10');assert.equal(await page.inputValue(form+'[name=end]'),'2027-01-10')
  await date('end','2027-01-09');await page.click(form+'.btn')
  await page.getByText('The end date is before the start date.').waitFor()
  await date('end','2027-01-12');await page.fill(form+'[name=budget]','20000');await page.click(form+'.btn')
  await page.waitForSelector('.tv-day')
  assert.equal(await page.locator('.tv-day').count(),4)
  assert.match(await page.innerText('.lede'),/10 Jan – 12 Jan 2027 · In 25 days/)
  // Typed places
  await page.fill('#tvName','Tea house');await page.press('#tvName','Enter')
  await page.locator('.tv-item b',{hasText:'Tea house'}).waitFor()
  assert.deepEqual(await names(''),['Tea house'])
  await page.click('.tv-day:nth-of-type(1) [data-tv=addto]')
  await page.fill('#tvName','Museum');await page.press('#tvName','Enter')
  await page.locator('.tv-item b',{hasText:'Museum'}).waitFor()
  // Searched places. The day stays chosen, and a press makes one paced request.
  for(const [q,name] of [['fort','Old Fort'],['lake','Blue Lake']]){
    await page.fill('#tvName',q);await page.click('[data-tv=search]')
    await page.locator('.tv-hit',{hasText:name}).click()
    await page.locator('.tv-item b',{hasText:name}).waitFor()
  }
  const D1='2027-01-10',D2='2027-01-11'
  assert.deepEqual(await names(D1),['Museum','Old Fort','Blue Lake'])
  assert.ok(net.queries.includes('fort, Testville'))
  await page.fill('#tvName','nowhere');await page.click('[data-tv=search]')
  await page.getByText('Nothing found. You can still add it as typed.').waitFor()
  await page.fill('#tvName','')
  assert.ok(net.times.slice(1).every((x,i)=>x-net.times[i]>1000),'place requests are paced')
  // Keyboard, sheet and mouse drag, each with Undo
  await page.locator('.tv-item',{hasText:'Blue Lake'}).locator('.tv-grip').focus()
  await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowUp')
  assert.deepEqual(await names(D1),['Blue Lake','Museum','Old Fort'])
  await undo('Order changed');assert.deepEqual(await names(D1),['Museum','Blue Lake','Old Fort'])
  await page.locator('.tv-item',{hasText:'Museum'}).locator('.tv-grip').click()
  await page.locator('.tv-sheet').getByText('Day 2').click()
  assert.deepEqual(await names(D2),['Museum'])
  await undo('Moved to Day 2');assert.deepEqual(await names(D1),['Museum','Blue Lake','Old Fort'])
  const grip=page.locator('.tv-item',{hasText:'Old Fort'}).locator('.tv-grip')
  await grip.scrollIntoViewIfNeeded()
  const from=await grip.boundingBox(),to=await page.locator('.tv-item',{hasText:'Museum'}).boundingBox()
  await page.mouse.move(from.x+22,from.y+22);await page.mouse.down()
  await page.mouse.move(from.x+22,from.y-20,{steps:4});await page.mouse.move(from.x+22,to.y+6,{steps:6});await page.mouse.up()
  assert.deepEqual(await names(D1),['Old Fort','Museum','Blue Lake'])
  assert.equal(await page.locator('.tv-sheet').count(),0,'a drag must not open the sheet')
  // Edit, remove and restore in place
  await page.locator('.tv-item',{hasText:'Museum'}).locator('.tv-name').click()
  await sheet({note:'Opens at ten',est:'300',amount:'-4'});await page.locator('.tv-sheet [role=alert]:visible').waitFor()
  await sheet({amount:'250.50'});await page.locator('.tv-sheet').waitFor({state:'detached'})
  await page.locator('.tv-item',{hasText:'Museum'}).locator('.tv-name').click()
  await page.click('.tv-sheet .bk-delete');assert.deepEqual(await names(D1),['Old Fort','Blue Lake'])
  await undo('Removed');assert.deepEqual(await names(D1),['Old Fort','Museum','Blue Lake'])
  // Bookings land on the right days
  const base='travel/'+(await db()).trips[0].id
  await go(base+'/book');await page.click('[data-tv=newbooking]')
  await sheet({name:'Sample Air 101',from:'AAA',to:'BBB',day:D1,time:'22:30',endDay:'2027-01-09'})
  await page.getByText('Arrival is before departure.').waitFor()
  await sheet({endDay:D2,endTime:'01:15',est:'6000',amount:'5500'})
  await page.locator('.tv-sheet').waitFor({state:'detached'})
  await page.click('[data-tv=newbooking]')
  await sheet({kind:'Stay',name:'Sample Inn',day:D1,time:'14:00',endDay:''});await page.getByText('Choose a check-out date.').waitFor()
  assert.equal(await page.locator('.tv-sheet [name=from]').isVisible(),false)
  await sheet({endDay:'2027-01-12',endTime:'11:00',est:'9000'})
  await page.locator('.tv-sheet').waitFor({state:'detached'})
  for(const kind of ['Train','Bus']){await page.click('[data-tv=newbooking]');await sheet({kind,name:'Sample '+kind,day:'2027-01-12',time:kind==='Bus'?'08:00':'18:00'});await page.locator('.tv-sheet').waitFor({state:'detached'})}
  await go(base+'/days')
  const day=n=>page.locator('.tv-day').nth(n-1).locator('.tv-book').innerText()
  assert.match(await day(1),/Check in · 2:00 pm\s+Sample Inn[\s\S]*Flight departs · 10:30 pm\s+Sample Air 101\s+AAA → BBB/i)
  assert.match(await day(2),/Flight arrives · 1:15 am[\s\S]*Staying\s+Sample Inn/i)
  assert.match(await day(3),/Bus departs[\s\S]*Check out · 11:00 am[\s\S]*Train departs/i)
  // Map pins carry the day number
  await go(base+'/map');await page.waitForFunction(()=>window.pins?.length===2)
  assert.deepEqual(await page.evaluate(()=>window.pins.map(p=>p.html.match(/<b>(.*)<\/b>/)[1])),['1','1'])
  await page.locator('.tv-pins .tv-name',{hasText:'Blue Lake'}).click()
  assert.equal(await page.evaluate(()=>window.opened),'Blue Lake, day 1')
  // Spend stays inside the trip
  await go(base+'/spend')
  await page.fill('.tv form [name=name]','Local rides');await page.fill('.tv form [name=est]','1200');await page.fill('.tv form [name=amount]','800.25');await page.click('.tv form .btn')
  await page.locator('.tv-costs b',{hasText:'Local rides'}).waitFor()
  assert.match(await page.innerText('.tv-sum'),/₹20,000[\s\S]*₹16,500[\s\S]*₹6,550\.75[\s\S]*₹13,449\.25/)
  const saved=await db()
  assert.deepEqual(saved.txns,[]);assert.deepEqual(saved.accounts,[])
  // Moving the whole trip carries the plan and leaves bookings on their dates
  await page.click('.lede [data-tv=trip]');await sheet({due:'2027-02-01',end:'2027-02-03'})
  await go(base+'/days');assert.deepEqual(await names('2027-02-01'),['Old Fort','Museum','Blue Lake'])
  await page.getByText('4 bookings outside these dates.').waitFor()
  await undo('Trip saved');assert.deepEqual(await names(D1),['Old Fort','Museum','Blue Lake'])
  // Shortening a trip never loses a place
  await page.locator('.tv-item',{hasText:'Museum'}).locator('.tv-grip').click();await page.locator('.tv-sheet').getByText('Day 3').click()
  await page.click('.lede [data-tv=trip]');await sheet({end:D2});assert.deepEqual(await names(''),['Tea house','Museum'])
  await undo('Trip saved')
  await page.reload();await page.waitForSelector('.tv-day');assert.deepEqual(await names('2027-01-12'),['Museum'])
  // Delete and restore everything
  await page.click('.lede [data-tv=trip]');await page.click('.tv-sheet .bk-delete');await page.waitForSelector('.tv-new')
  assert.equal((await db()).plans.length,0)
  await undo('Trip deleted');const again=await db();assert.equal(again.trips.length,1);assert.equal(again.plans.length,9)
  await go('money');await page.waitForSelector('.flow-top [data-new=Expense]');assert.equal(await page.locator('.txn-list .row').count(),0);await fits()
  console.log('Dates, places, paced search, reorder, move, Undo, bookings, map pins and trip money passed.')
}

async function touch(){
  const {page,names,go,seed,fits,context,db}=await start({viewport:{width:320,height:720},isMobile:true,hasTouch:true,colorScheme:'dark'})
  await seed({trips:[trip('now','A very long destination name for a narrow phone','2026-12-15','2026-12-18',{country:'Sampleland'})],plans:[
    ...['One','Two','Three'].map((n,i)=>place('p'+i,'now','2026-12-15',n,i?{lat:12+i,lng:77}:{})),place('i','now','','Maybe later',{est:1250000,note:'Averyveryverylongunbrokennotethatmustwrapsomewhere'}),
    {id:'b',parent:'now',tab:'book',kind:'Train',name:'Sample Express 12345',from:'North Terminal',to:'South Terminal',day:'2026-12-16',time:'10:00',ref:'ABCDEFGH1234567890'},
    {id:'c',parent:'now',tab:'spend',name:'Tickets',amount:1234567.89},{id:'k',parent:'now',tab:'pack',name:'Raincoat'},{id:'s',parent:'now',tab:'story',name:'A good first day',day:'2026-12-15'}]})
  await go('travel/now');await page.waitForSelector('.tv-day')
  assert.match(await page.innerText('.lede'),/Day 2 of 4/)
  assert.equal(await page.locator('.tv-day[aria-current] h2').innerText(),'Day 2')
  assert.equal(await page.locator('.tv-add select').inputValue(),'2026-12-16')
  // A real touch sequence, from day 1 to day 2
  const cdp=await context.newCDPSession(page),send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  const grip=page.locator('.tv-item',{hasText:'One'}).locator('.tv-grip')
  await grip.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  const drag=async(target,offset)=>{
    const a=await grip.boundingBox(),b=await target.boundingBox(),x=a.x+22,y=a.y+22,y2=b.y+offset
    assert.ok(a.width>=44&&a.height>=44)
    await send('touchStart',x,y)
    for(let i=1;i<=8;i++){await send('touchMove',x,y+(y2-y)*i/8);await page.waitForTimeout(16)}
    await send('touchEnd');await page.waitForTimeout(60)
  }
  await drag(page.locator('.tv-item',{hasText:'Three'}),40)
  assert.deepEqual(await names('2026-12-15'),['Two','Three','One'])
  await drag(page.locator('.tv-list[data-day="2026-12-16"]'),20)
  assert.deepEqual(await names('2026-12-15'),['Two','Three']);assert.deepEqual(await names('2026-12-16'),['One'])
  // Tapping the same handle offers every day
  await page.waitForTimeout(400);await grip.tap();await page.locator('.tv-sheet').getByText('Ideas').tap()
  assert.deepEqual(await names(''),['Maybe later','One'])
  for(const theme of ['','dark']){
    await page.evaluate(t=>document.documentElement.dataset.theme=t,theme)
    for(const width of [320,390,768,1280]){
      await page.setViewportSize({width,height:800})
      for(const tab of ['days','map','book','spend','pack','story'])for(const hash of ['travel/now/'+tab]){await go(hash);await page.waitForSelector('.tv-tabs .on');await fits()}
      await go('travel');await page.waitForSelector('.tv-group');await fits()
    }
  }
  await page.setViewportSize({width:320,height:720})
  await go('travel/now/book');await page.locator('[data-tv=booking]').tap();await fits()
  assert.ok(await page.locator('.tv-sheet').evaluate(el=>el.scrollWidth<=el.clientWidth))
  await page.keyboard.press('Escape');await page.locator('.tv-sheet').waitFor({state:'detached'})
  await go('travel/now/pack');await page.locator('.tv-pack label').tap();await page.getByText('All packed.').waitFor()
  assert.equal((await db()).plans.find(x=>x.id==='k').done,true)
  // Text contrast on the coloured booking strips and today marker, in both themes
  await go('travel/now/days');await page.waitForSelector('.tv-book')
  for(const theme of ['','dark']){
    await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await page.waitForTimeout(350)
    const low=await page.evaluate(()=>{
      const rgb=s=>s.match(/[\d.]+/g).map(Number),lum=c=>{const [r,g,b]=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b}
      const back=el=>{for(;el;el=el.parentElement){const c=rgb(getComputedStyle(el).backgroundColor);if(c.length<4||c[3]===1)return c}return [255,255,255]}
      return [...document.querySelectorAll('.tv-book span,.tv-book small,.tv-item b,.tv-item small,.tv-day h2,.tv .lede')].map(el=>{const a=lum(rgb(getComputedStyle(el).color)),b=lum(back(el));return [el.textContent,(Math.max(a,b)+.05)/(Math.min(a,b)+.05)]}).filter(x=>x[1]<4.5)
    })
    assert.deepEqual(low,[])
  }
  console.log('Touch drag, tap to move, today marker, packing and every tab at 320 to 1280px in both themes passed.')
}

async function older(){
  const {page,go,seed,db,names,sheet,undo}=await start()
  // Shapes saved by earlier versions, plus one finished new-style trip
  const legacy=[{id:'a',name:'Planned old',status:'Planned',budget:'5000'},{id:'b',name:'Dated old',place:'Dated old',country:'Sampleland',due:'2027-03-01',status:'Planned'},
    {id:'c',place:'Nameless old',status:'Past'},{id:'d',name:'Ongoing old',due:'2026-12-10',status:'Ongoing'},{name:'No id <img src=x onerror=alert(1)>',status:'Past'}]
  const plans=[{id:'1',parent:'a',tab:'itinerary',name:'Old itinerary item'},{id:'2',parent:'a',tab:'packing',name:'Old socks'},{id:'3',parent:'a',tab:'spend',name:'Old cost',amount:450},{id:'4',parent:'a',tab:'story',name:'Old story'},{id:'5',parent:'a',name:'Untabbed'}]
  const backup={notebooks:[],notes:[],tasks:[],assets:[],settings:{},trips:legacy,plans}
  await page.locator('#importInput').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))})
  await page.locator('.toast',{hasText:'Imported'}).waitFor()
  const group=k=>page.locator(`.tv-group[data-phase=${k}] .tv-trip b`).allInnerTexts()
  assert.deepEqual(await group('upcoming'),['Dated old','Planned old']);assert.deepEqual(await group('current'),['Ongoing old'])
  assert.deepEqual((await group('past')).sort(),['Nameless old','No id <img src=x onerror=alert(1)>'])
  await go('travel/a/itinerary');assert.deepEqual(await names(''),['Old itinerary item']);await page.getByText('Add dates to plan day by day.').waitFor()
  await go('travel/a/packing');await page.getByText('Old socks').waitFor()
  await go('travel/a/spend');assert.match(await page.innerText('.tv-sum'),/₹5,000[\s\S]*₹450[\s\S]*₹4,550/)
  await go('travel/a/story');await page.getByText('Old story').waitFor();await page.getByText('Untabbed').waitFor()
  await page.click('.lede [data-tv=trip]');await sheet({due:'2027-04-01',end:'2027-04-02'});await go('travel/a/days');assert.equal(await page.locator('.tv-day').count(),3)
  // An old export without any trip fields still opens
  await page.locator('#importInput').setInputFiles({name:'older.json',mimeType:'application/json',buffer:Buffer.from('{"notebooks":[],"notes":[],"tasks":[],"assets":[],"settings":{}}')})
  await go('travel');await page.getByText('No trips yet.').waitFor()
  await seed({trips:[trip('p','Finished','2026-12-01','2026-12-03',{country:'Sampleland',status:'Planned'}),trip('t','Ends today','2026-12-14','2026-12-16'),trip('n','Starts today','2026-12-16','2026-12-16')],plans:[
    place('1','p','2026-12-01','Harbour',{note:'Best at sunset',est:200,amount:150}),place('2','p','','Missed museum'),{id:'3',parent:'p',tab:'story',day:'2026-12-02',name:'It rained.\nWe stayed in.'},
    {id:'4',parent:'p',tab:'book',kind:'Stay',name:'Sample Inn',day:'2026-12-01',endDay:'2026-12-03'}]})
  assert.deepEqual((await group('current')).sort(),['Ends today','Starts today']);assert.deepEqual(await group('past'),['Finished'])
  await go('travel/p');await page.waitForSelector('.tv-read')
  const story=await page.innerText('.tv-read')
  assert.match(story,/3 days · 1 place · ₹150 spent of ₹200 planned[\s\S]*Day 1[\s\S]*Check in[\s\S]*Harbour\s+Best at sunset[\s\S]*Day 2[\s\S]*It rained\.\s+We stayed in\.[\s\S]*Day 3[\s\S]*Check out[\s\S]*For next time[\s\S]*Missed museum/i)
  assert.equal(await page.locator('.tv form,.tv-grip').count(),0,'a past trip reads without edit controls')
  await page.getByText('Add a note').click();await page.fill('textarea[name=name]','Lovely trip');await page.click('.tv form .btn');await page.getByText('Read',{exact:true}).click()
  assert.match(await page.innerText('.tv-read'),/Lovely trip/);assert.equal((await db()).trips.length,3)
  console.log('Old trips, old exports, missing fields, dates that end today and the readable past trip passed.')
}

async function offline(){
  const {page,context,go,seed,names,db,net}=await start({serviceWorkers:'allow',map:false,viewport:{width:390,height:844}})
  await seed({trips:[trip('o','Offline trip','2026-12-20','2026-12-22')],plans:[place('1','o','2026-12-20','Pier',{lat:12,lng:77}),place('2','o','','Hill')]})
  // The map library fails to load: the list still works.
  await go('travel/o/map');await page.getByText('The map needs a connection. Your plan is safe.').waitFor()
  assert.equal(await page.locator('.tv-pins .tv-n').first().innerText(),'1')
  await page.locator('[data-tv=show]').click();await page.getByText('Map not available').waitFor()
  net.map=true;await go('travel/o/days');await go('travel/o/map');await page.waitForFunction(()=>window.pins?.length===1)
  await page.waitForFunction(()=>navigator.serviceWorker.controller||navigator.serviceWorker.ready.then(()=>true))
  await context.setOffline(true);net.map=net.search=false
  await page.reload();await page.waitForSelector('.tv');await page.getByText('Your plan is safe').waitFor()
  await go('travel/o/days');assert.deepEqual(await names('2026-12-20'),['Pier'])
  await page.fill('#tvName','lake');await page.click('[data-tv=search]');await page.getByText('Search needs a connection.').waitFor()
  await page.locator('.tv-add .btn.primary').click();assert.deepEqual(await names(''),['Hill','lake'])
  await page.reload();await page.waitForSelector('.tv-day');assert.deepEqual(await names(''),['Hill','lake'])
  // A full disk must not look like a saved change
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('Simulated quota')}})
  await page.locator('.tv-item',{hasText:'Pier'}).locator('.tv-name').click();await page.fill('.tv-sheet [name=name]','Lost edit');await page.click('.tv-sheet [type=submit]')
  await page.getByText('Save failed',{exact:true}).waitFor();assert.equal(await page.inputValue('.tv-sheet [name=name]'),'Lost edit')
  await page.keyboard.press('Escape');assert.deepEqual(await names('2026-12-20'),['Pier']);assert.equal((await db()).plans.length,3)
  console.log('Failed map, offline launch, offline edits, offline search and failed writes passed.')
}
async function edits(){
  const {page,go,seed,db,names,sheet,undo,toast}=await start()
  const D='2027-01-10',closed=()=>page.locator('.tv-sheet').waitFor({state:'detached'})
  const open=async(tab,plans=[],more={})=>{await seed({trips:[trip('e','Edits',D,'2027-01-12',more)],plans});await go('travel/e/'+tab);await page.waitForSelector('.tv')}
  const plan=async id=>(await db()).plans.find(x=>x.id===id)
  const row=name=>page.locator('.tv-item',{hasText:name})
  const note=(id,name,day='')=>({id,parent:'e',tab:'story',name,day}),sock=id=>({id,parent:'e',tab:'pack',name:'Socks '+id})
  const checks={
    'a half-typed note survives editing another note':async()=>{
      await open('story',[note('n','First')]);await page.fill('.tv form textarea','Half a thought')
      await page.locator('.tv form select').selectOption('2027-01-11')
      await page.click('[data-tv=note]');await sheet({name:'First, edited'});await closed()
      assert.equal(await page.inputValue('.tv form textarea'),'Half a thought')
      assert.equal(await page.locator('.tv form select').inputValue(),'2027-01-11')
    },
    'half-typed text survives Undo and is cleared after Add':async()=>{
      await open('pack',[sock('1')]);await page.click('[data-tv=remove]');await page.fill('.tv form [name=name]','Rain');await undo('Removed')
      assert.equal(await page.inputValue('.tv form [name=name]'),'Rain')
      await page.click('.tv form .btn');await row('Rain').waitFor();assert.equal(await page.inputValue('.tv form [name=name]'),'')
    },
    'editing a place or note outside the dates keeps its day':async()=>{
      await open('days',[place('p','e','2027-02-20','Far'),place('q','e','2027-02-21','Farther')])
      await row('Farther').locator('.tv-name').click();await sheet({note:'Call first'});await closed();assert.equal((await plan('q')).day,'2027-02-21')
      await row('Farther').locator('.tv-grip').focus();await page.keyboard.press('ArrowUp')
      assert.deepEqual(await names(''),['Farther','Far']);assert.equal((await plan('q')).day,'2027-02-21')
      await open('story',[note('n','Later','2027-02-20')]);await page.click('[data-tv=note]');await sheet({name:'Later on'});await closed()
      assert.equal((await plan('n')).day,'2027-02-20')
    },
    'editing a trip keeps a separate place':async()=>{
      await open('days',[],{name:'Summer break',place:'Testville'});await page.click('.lede [data-tv=trip]');await sheet({budget:'900'});await closed()
      const t=(await db()).trips[0];assert.equal(t.name,'Summer break');assert.equal(t.place,'Testville')
    },
    'an older Undo cannot wipe a newer edit':async()=>{
      await open('days',[place('p','e',D,'Pier')])
      await row('Pier').locator('.tv-name').click();await sheet({note:'One'});await closed()
      await row('Pier').locator('.tv-name').click();await sheet({est:'500'});await closed()
      await page.locator('.toast',{hasText:'Place saved'}).first().getByText('Undo').click()
      const p=await plan('p');assert.equal(p.note,'One');assert.equal(p.est,undefined)
    },
    'undoing a new trip cannot strand its places':async()=>{
      await seed({trips:[],plans:[]});await go('travel');await page.fill('form[data-add=trips] [name=name]','Brief')
      for(const k of ['due','end'])await page.locator(`form[data-add=trips] [name=${k}]`).evaluate((el,v)=>{el.value=v},D)
      await page.click('form[data-add=trips] .btn');await page.waitForSelector('#tvName')
      await page.fill('#tvName','Pier');await page.press('#tvName','Enter');await row('Pier').waitFor()
      assert.equal(await toast('Trip created').count(),0)
    },
    'keyboard focus stays on a ticked item':async()=>{
      await open('pack',[sock('1'),sock('2')]);await page.locator('[data-id="2"] .check').focus();await page.keyboard.press('Space')
      assert.equal(await page.evaluate(()=>document.activeElement.closest('[data-id]')?.dataset.id),'2');assert.equal((await plan('2')).done,true)
    },
    'a past trip with only a packing list is not blank':async()=>{
      await seed({trips:[trip('z','Done','2026-12-01','2026-12-02')],plans:[{...sock('1'),parent:'z'}]});await go('travel/z')
      await page.getByText('Nothing written down.').waitFor({timeout:1500})
    },
    'a same-day arrival shows its time':async()=>{
      await open('days',[{id:'b',parent:'e',tab:'book',kind:'Train',name:'Sample Express',day:D,time:'09:00',endDay:D,endTime:'12:15'}])
      assert.match(await page.innerText('.tv-book'),/departs · 9:00 am · arrives 12:15 pm/i)
    },
    'a failed write keeps the typed place':async()=>{
      await open('days');await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('Simulated quota')}})
      await page.fill('#tvName','Pier');await page.press('#tvName','Enter');await page.getByText('Save failed',{exact:true}).waitFor()
      assert.equal(await page.inputValue('#tvName'),'Pier')
    }
  }
  const failed=[]
  for(const [name,check] of Object.entries(checks))try{await check()}catch(e){failed.push(name+': '+e.message.split('\n')[0])}
  assert.deepEqual(failed,[])
  console.log('Half-typed text, kept dates, overlapping Undo, focus and failed adds passed.')
}
const run=async(name,fn)=>{try{await fn()}catch(e){e.message=name+': '+e.message;throw e}}
try{
  const spare='/opt/pw-browsers/chromium'
  browser=await chromium.launch(existsSync(chromium.executablePath())||!existsSync(spare)?{}:{executablePath:spare})
  const results=await Promise.allSettled([run('planning',planning),run('touch',touch),run('older',older),run('offline',offline),run('edits',edits)])
  const failed=results.filter(r=>r.status==='rejected')
  for(const f of failed)console.error(f.reason)
  assert.equal(failed.length,0,failed.length+' travel scenarios failed')
  assert.deepEqual(errors,[])
  console.log('All travel checks passed.')
}finally{await browser?.close();server.close()}
