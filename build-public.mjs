// Build only the browser client. No database, exports, appsettings or server files.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=fileURLToPath(new URL('.',import.meta.url))
const src=join(root,'Marginalia','wwwroot'), out=join(root,'dist')
// Number releases from the Pages parent. Retrying a build before a push is idempotent.
function nextRelease(){
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
  const base=git('rev-parse','--verify','refs/remotes/origin/gh-pages')
  if(base==='f7548f4276fb944ef91a69f1a9672569337a3ce0')return 'v1.0.0' // Last unnumbered release
  const previous=git('show',base+':index.html').match(/<meta name="app-version" content="v(\d+\.\d+)\.(\d+)">/)
  assert(previous,'Missing production version. Check origin/gh-pages before releasing.')
  return 'v'+previous[1]+'.'+(Number(previous[2])+1)
}
const args=process.argv.slice(2)
assert(!args.length || (args.length===1 && args[0]==='--release'),'Usage: node build-public.mjs [--release]')
const release=args.length ? nextRelease() : null
let html=readFileSync(join(src,'index.html'),'utf8')
const files=[...html.matchAll(/(?:href|src)="([\w.-]+\.(?:css|js))(\?[^"]*)?"/g)]
assert.equal(files.length,39,'Review the web asset list before publishing')
const extras=['app.webmanifest','icon-180.png','icon-192.png','icon-512.png']
const allowed=new Set([...extras,'sw.js','index.html','.nojekyll',...files.map(m=>m[1])])
if(existsSync(out))for(const file of readdirSync(out))assert(allowed.has(file),'Unexpected file in dist: '+file)
mkdirSync(out,{recursive:true})
for(const [,name,suffix=''] of files){
  let data=readFileSync(join(src,name),'utf8')
  if(name==='app.js'){
    // Fail closed if the local boot sequence or demo changes.
    function replaceBlock(start,end,code){
      const a=data.indexOf(start), b=data.indexOf(end,a+1)
      assert(a>=0&&b>a,'Review public build boundary '+start)
      data=data.slice(0,a)+code+'\n  '+data.slice(b)
    }
    replaceBlock('const seed = () =>','let db;',`const seed = () => ({
      notebooks:[], notes:[], tasks:[], watchlist:[], watched:[], subs:[], txns:[],
      budgets:{}, assets:[], settings:{currency:'INR',ticket:150}
    });`)
    replaceBlock('// Keep a slow first insert','const WEEKDAYS =',`// Public site has no shared API. Persist before tab close.
    let askedForPersistence = false;
    const save = () => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }
      catch {
        toast('Save failed','Storage is full or blocked. Free space and retry. Export a backup before closing.',[],10000);
        return false;
      }
      if (!askedForPersistence && navigator.storage?.persist && navigator.userActivation?.hasBeenActive) {
        askedForPersistence = true;
        navigator.storage.persist().catch(()=>{});
      }
      return true;
    };`)
    assert(!data.includes('/api/state')&&!data.includes('Ticket Bureau'))
  }
  // The reconstructed local picker retains a stray expression for parity.
  if(name==='pickers.js')data=data.replace(/^  n\.type === 'time'.*syncSelect\r?$/m,'')
  const hash=createHash('sha256').update(data).digest('hex').slice(0,12)
  html=html.replace('"'+name+suffix+'"','"'+name+'?v='+hash+'"')
  writeFileSync(join(out,name),data)
}
assert(html.includes('<div class="nav-foot"'))
html=html.replace('<div class="nav-foot"',`<div class="nav-foot" style="padding-block:10px">Saved in this browser only. Use Housekeeping → Export JSON for backups.</div>
    <div class="nav-foot"`).replace('<title>Marginalia','<title>gentle summer')
html=html.replace('</head>',`<link rel="manifest" href="app.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="theme-color" content="#fbfaf7">
<meta name="apple-mobile-web-app-title" content="Gentle Summer">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
</head>`)
const label=release || 'Preview '+createHash('sha256').update(html).digest('hex').slice(0,7)
const slot='<small class="app-version">Dev</small>'
assert.equal(html.split(slot).length,3,'Expected desktop and mobile version labels')
html=html.replaceAll(slot,`<small class="app-version">${label}</small>`)
         .replace('</head>',`<meta name="app-version" content="${label}">\n</head>`)
writeFileSync(join(out,'index.html'),html)
for(const asset of extras)writeFileSync(join(out,asset),readFileSync(join(root,'pwa',asset)))
const worker=readFileSync(join(root,'pwa','worker.js'),'utf8')
const precache=['index.html',...extras,...html.matchAll(/(?:href|src)="([\w.-]+\.(?:css|js)\?v=\w+)"/g)].map(x=>typeof x==='string'?x:x[1])
assert.equal(precache.length,1+extras.length+files.length)
const digest=createHash('sha256').update(worker).update(html)
for(const asset of extras)digest.update(readFileSync(join(out,asset)))
const version=digest.digest('hex').slice(0,16)
writeFileSync(join(out,'sw.js'),`const VERSION='${version}', FILES=${JSON.stringify(precache)};\n`+worker)
writeFileSync(join(out,'.nojekyll'),'')
console.log('Public client '+label+' built in dist, '+allowed.size+' files')
