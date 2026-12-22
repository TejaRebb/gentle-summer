const VERSION='845317688b54a763', FILES=["index.html","app.webmanifest","icon-180.png","icon-192.png","icon-512.png","styles.css?v=da71ae73c49d","finance.css?v=fe04eab33e91","pickers.css?v=307cbf83cef5","kept.css?v=49933dd493d9","plate.css?v=0cc0e883d177","life.css?v=1cb1608e1583","daybook.css?v=5a468f8a1236","notes.css?v=a77915a96049","calendar.css?v=1200318679c7","watch.css?v=6fcaa1e1fded","watch-shelf.css?v=a9bfb78a0702","cinemas.css?v=0cc37197dd49","cin-pz.css?v=0cc37197dd49","cin-detail.css?v=02d7535e1b4d","cin-book.css?v=b5ac01cb322b","cin-book2.css?v=5823d6674b92","cin-film.css?v=75108399f149","restaurants.css?v=1b8bdcb80d64","vouchers.css?v=130ebecfbff7","grocery.css?v=d6092b724968","vault.css?v=1d42497d6b53","travel.css?v=ef9900255067","travel-home.css?v=9f480a937544","travel-trip.css?v=fa726f450bf5","apps.css?v=7fcf92f4a592","mobile.css?v=2e680196692f","cinemas.js?v=c1fd53219ccc","restaurants.js?v=1a6494308a99","vouchers.js?v=8353bb96cd63","grocery.js?v=fbf8540089e5","vault.js?v=611149cb6c1c","apps.js?v=a515b2d31d05","savings.js?v=dc64a71243a7","trips.js?v=bce7ecf08a7c","app.js?v=1552e86ccfb4","pickers.js?v=a31dbffb5790","mobile.js?v=89108a8a8a9d"];
// The build prepends VERSION and FILES. Cache the public shell only.
const prefix='gentle-summer-shell-';
const name=prefix+VERSION;
const url=path=>new URL(path,self.registration.scope).href;
const assets=new Set(FILES.map(url));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(name).then(cache=>cache.addAll(
    FILES.map(file=>new Request(url(file),{cache:'reload'}))
  )));
});
// Wait for the old app to close before dropping its offline files.
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const target=new URL(req.url);
  const shell=req.mode==='navigate'&&[url('./'),url('index.html')].includes(target.origin+target.pathname);
  if(!shell&&!assets.has(req.url))return;
  event.respondWith((async()=>{
    const cache=await caches.open(name);
    return await cache.match(shell?url('index.html'):req.url)||fetch(req);
  })());
});
