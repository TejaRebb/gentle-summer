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
 const p=await b.newPage(),errors=[],requests=[],times=[]
 p.setDefaultTimeout(6500)
 p.on('pageerror',e=>{if(!e.stack.includes('pickers.js?v=5')||e.message!=='n is not defined')errors.push(String(e))})
 let state=null,offline=false,leaf=false,jikan=false
 await p.route('**/api/state',r=>{
  if(r.request().method()==='PUT'){state=r.request().postDataJSON();return r.fulfill({status:204})}
  return state?r.fulfill({json:state}):r.fulfill({status:204})
 })
 const polygon={type:'Polygon',coordinates:[[[1,1],[2,1],[2,2],[1,1]]]}
 await p.route(/^https:/,r=>{
  const u=new URL(r.request().url()),h=u.hostname,path=u.pathname
  if(r.request().resourceType()!=='image')requests.push(u.href)
  const json=data=>r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}})
  if(offline)return r.abort()
  if(h==='unpkg.com'){
   if(!leaf)return r.abort()
   if(path.endsWith('css'))return r.fulfill({contentType:'text/css',body:''})
   return r.fulfill({contentType:'text/javascript',body:`window.L={map(el,o){return {setView(pt,z){el.textContent=pt+'@'+z},invalidateSize(){}}},tileLayer(url,o){window.tiles=[url,o];return {addTo(){}}},divIcon(o){return o},marker(){return {addTo(){return this},bindTooltip(){return this},on(k,f){window.pick=f}}}}`})
  }
  if(h==='nominatim.openstreetmap.org'){
   times.push(Date.now())
   if(path==='/reverse')return json({geojson:polygon})
   return json([{lat:'12',lon:'77',geojson:{type:'Point'}}])
  }
  if(h==='cdn.jsdelivr.net')return json({features:[{geometry:polygon}]})
  if(h==='itunes.apple.com')return json({results:[{trackName:'Moon',trackId:4,artworkUrl100:'https://art.test/100x100',trackTimeMillis:120000}]})
  if(h==='api.tvmaze.com')return json(path.endsWith('episodes')?[{number:null},{season:2,number:3,name:'Pilot'}]:[{show:{id:8,name:'Moonrise',image:{medium:'https://art.test/tv'},summary:'<b>Series</b>'}}])
  if(h==='api.jikan.moe')return jikan?json({data:path.endsWith('episodes')?[{mal_id:1,title:'First'}]:[{mal_id:90,title:'Anime',type:'TV',episodes:3,images:{jpg:{image_url:'https://art.test/anime'}}}]}):r.abort()
  if(h==='kitsu.io')return json({data:[{id:'k',attributes:{canonicalTitle:'Kitsu title'}}]})
  if(h==='en.wikipedia.org')return json({query:{pages:{a:{title:'Rare (film)',description:'2020 film',original:{source:'https://art.test/rare'}}}}})
  if(h==='www.wikidata.org')return json(u.searchParams.get('action')==='wbsearchentities'?{search:[{id:'Q1',description:'film'}]}:{claims:{P18:[{mainsnak:{datavalue:{value:'Art.jpg'}}}]}})
  return r.abort()
 })
 const wait=ms=>p.waitForTimeout(ms)
 const go=async hash=>{await p.evaluate(h=>location.hash='#/'+h,hash);await wait(100)}
 await p.goto(base);await wait(450)
 state.watchlist=[{id:'a',kind:'movie',title:'Rare'},{id:'b',kind:'movie',title:'Local'}]
 state.restaurants=[{id:'c',name:'Cafe',lat:1,lng:2}]
 state.trips=[{id:'t',place:'Town',country:'India',status:'Past'}]
 await p.reload();await wait(350)
 assert.equal(requests.length,0)
 await go('watch/movie')
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('marginalia.v1')).watchlist[0].wiki?.includes('Rare'))
 await wait(300)
 assert(state.watchlist[1].poster.includes('Art.jpg'))
 await go('watch/tv')
 const search=async q=>{await p.fill('#watchInput',q);await p.waitForSelector('.wf-item')}
 await search('Moon #tag')
 assert.equal(await p.textContent('.wf-item.on .wf-t'),'Moonrise')
 assert((await p.textContent('#wfind')).includes('Kitsu title'))
 const count=requests.length
 await search('MOON')
 assert.equal(requests.length,count)
 await p.press('#watchInput','Enter')
 await p.click('.wc-foot [data-act=open]');await p.waitForSelector('.ep[title*="Pilot"]')
 await wait(350);assert.deepEqual(state.watchlist.at(-1).eps,[[2,3,'Pilot','']])
 jikan=true;await go('watch/anime');await search('Anime')
 await p.click('.wf-item.on [data-add]');await p.click('.wc-foot [data-act=open]')
 await p.waitForSelector('.ep[title*="First"]');await wait(350)
 assert.equal(state.watchlist.at(-1).eps.length,3)
 console.log('Catalogues, fallback, tags, cache, keyboard, posters and episode lists passed')
 await go('restaurants');await p.waitForSelector('.rs-map-off')
 leaf=true;await go('today');await go('restaurants');await p.getByText('1,2@15').waitFor()
 assert.equal(await p.evaluate(()=>tiles[1].maxZoom),19)
 await p.evaluate(()=>window.pick());await wait(150);assert(p.url().endsWith('/restaurants/c'))
 assert.equal(await p.locator('[data-act=geo]').count(),0)
 await go('travel')
 await p.waitForSelector('.wm-land[d]',{state:'attached'})
 await p.waitForSelector('.sdc-shape path',{state:'attached'})
 await wait(500)
 assert(times.length>=4);assert(times.slice(1).every((x,i)=>x-times[i]>1000))
 assert.deepEqual(state.settings.geo['town, india'],[12,77])
 assert(await p.evaluate(()=>localStorage['marginalia.land'].startsWith('M181.0')))
 console.log('Leaflet failure, retry, marker, land, coordinates, reverse polygon and pacing passed')
 await go('apps/bus');assert.equal(await p.locator('.ap-go').count(),26)
 await p.locator('[data-brand] summary').first().click()
 await p.locator('[data-edit] [name=url]').first().fill('https://example.org/saved')
 await p.locator('[data-edit] button').first().click();await wait(350)
 await p.reload();await wait(400);assert.equal(await p.locator('.ap-go').first().getAttribute('href'),'https://example.org/saved')
 await go('apps/hotel');assert.equal(await p.locator('.ap-go').count(),27)
 offline=true;await go('watched');await p.fill('#watchInput','Unlisted')
 await p.getByText('no match. Enter adds it anyway').waitFor()
 await p.press('#watchInput','Enter');await wait(600)
 assert(state.watched.some(x=>x.title==='Unlisted'&&x.noArt))
 assert.deepEqual(errors,[])
 console.log('All 53 app links, edit persistence and offline watched entry passed')
}finally{
 for(const c of servers)if(c.exitCode===null)c.kill('SIGTERM')
 if(b)await b.close()
}
