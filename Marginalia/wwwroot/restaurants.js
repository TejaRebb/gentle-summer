(() => {
 'use strict';
 // STUB 03. Local screen helpers pending full screen sources.
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const link=(url,label)=>'<a class="action btn outline" href="#/'+esc(url)+'">'+esc(label)+'</a>';
const button=(action,label)=>'<button class="lbl" type="button" data-act="'+esc(action)+'">'+esc(label)+'</button>';
const row=(name,rest='')=>'<div class="row"><span>'+esc(name)+'</span>'+rest+'</div>';
const field=(k,label,type='text',value='')=>'<label>'+esc(label)+(Array.isArray(type)?'<select name="'+k+'">'+type.map(t=>'<option '+(value===t?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'<input name="'+k+'" type="'+type+'" '+(type==='number'?'min="0" step="0.01" ':'')+(k==='name'||k==='amount'?'required ':'')+'value="'+esc(value)+'">')+'</label>';
const form=(collection,fields,submit='Add')=>'<form data-add="'+collection+'">'+fields+'<button class="btn primary">'+submit+'</button></form>';
const title=(eyebrow,name,lede='')=>'<header class="page"><div class="eyebrow">'+esc(eyebrow)+'</div><h1>'+esc(name)+'.</h1><p class="lede">'+esc(lede)+'</p></header>';
const list=(arr,fn)=>arr.map(fn).join('')||'<div class="empty"><div class="big">Nothing here.</div></div>';
const today = () => new Date().toISOString().slice(0, 10);
const rupee = n => '\u20b9' + Math.round(n || 0).toLocaleString('en-IN');
const money = rupee;
const fmt = (d, o) => d ? new Date(d + 'T00:00').toLocaleDateString(undefined, o || { day: 'numeric', month: 'short', year: 'numeric' }) : '';

// STUB 03. Grade calculation pending restaurant screen rules.
const score=r=>r.score??r.rating,grade=s=>s??'·';
let leafletP = null;
const leaflet = () => leafletP ??= new Promise((res, rej) => {
  if (window.L) return res(window.L);
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
  const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = () => res(window.L); s.onerror = () => { leafletP = null; rej(); }; document.head.appendChild(s);
});
window.loadLeaflet = leaflet;
const pin = (L, r) => L.divIcon({ className: '', html: `<div class="rs-pin ${r.status === 'wish' ? 'wish' : r.again || ''}"><b>${esc(grade(score(r)))}</b></div>`, iconSize: [30, 38], iconAnchor: [15, 36] });
async function drawMap(el, list, onPick, single) {
  let L; try { L = await leaflet(); } catch { el.innerHTML = '<div class="rs-map-off">Map tiles need a connection. Your pins are safe.</div>'; return; }
  if (!el.isConnected) return;
  const m = L.map(el, { scrollWheelZoom: false, attributionControl: true });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(m);
  const pts = list.filter(r => r.lat != null && r.lng != null);
  pts.forEach(r => { const mk = L.marker([r.lat, r.lng], { icon: pin(L, r), draggable: !!single }).addTo(m); if (!single) mk.bindTooltip(`<b>${esc(r.name)}</b><br>${esc(r.cuisine || '')}${r.area ? ' \u00b7 ' + esc(r.area) : ''}`, { direction: 'top', offset: [0, -30] }).on('click', () => location.hash = '#/restaurants/' + r.id); else mk.on('dragend', e => onPick(e.target.getLatLng())); });
  if (pts.length > 1) m.fitBounds(pts.map(r => [r.lat, r.lng]), { padding: [40, 40], maxZoom: 15 });
  else if (pts.length) m.setView([pts[0].lat, pts[0].lng], 15);
  else m.setView([12.9716, 77.5946], 11);
  if (single && onPick) m.on('click', e => onPick(e.latlng));
  setTimeout(() => m.invalidateSize(), 60);
}
const geocode = async q => { const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q)); const j = await r.json(); return j[0] ? { lat: +j[0].lat, lng: +j[0].lon, addr: j[0].display_name } : null; };
function wireMap(main,db,save,arg){
 const map=main.querySelector('#rsMap');
 if(map)return drawMap(map,db.restaurants);
 // Q2. These controls are absent in the supplied detail template.
 const r=db.restaurants.find(x=>x.id===arg);if(!r)return;
 const pick=({lat,lng})=>{r.lat=+lat.toFixed(6);r.lng=+lng.toFixed(6);save();window.viewRestaurants(main,db,save,arg)};
 const geo=main.querySelector('[data-act="geo"]'),here=main.querySelector('[data-act="here"]'),single=main.querySelector('#rsSingle');
 if(single)drawMap(single,[r],pick,true);
 if(here)here.onclick=()=>navigator.geolocation.getCurrentPosition(({coords})=>pick({lat:coords.latitude,lng:coords.longitude}));
 if(geo)geo.onclick=async()=>{
  geo.textContent='Looking…';
  try{
   const hit=await geocode([r.addr||r.name,r.area].filter(Boolean).join(', '));
   if(!hit){geo.textContent='Not found';return}
   r.addr||=hit.addr;pick(hit);
  }catch{geo.textContent='Offline'}
 };
}
 const screen=(db, arg)=>{
 const r=db.restaurants.find(x=>x.id===arg);
 // STUB 06. Use actual visits only.
 const FORK='<svg class="rs-fork" viewBox="0 0 24 120"><path d="M4 6V32Q12 48 20 32V6M12 6V115"/></svg>';
 const KNIFE='<svg class="rs-knife" viewBox="0 0 24 120"><path d="M16 115V6Q4 10 5 64H16"/></svg>';
 const visits=(db.plate||[]).filter(x=>x.name===r?.name).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
 const max=Math.max(1,...visits.map(x=>Number(x.amount)||0));
 const points=visits.map((x,i)=>100*i/(visits.length-1)+','+(22-20*(Number(x.amount)||0)/max)).join(' ');
 const spark=visits.length<2?'':'<svg class="rs-spark" width="120" viewBox="0 0 100 24" preserveAspectRatio="none"><polyline fill="none" stroke="currentColor" points="'+points+'"/></svg>';
 if(r)return title('Restaurants',r.name,r.cuisine)+link('restaurants','All restaurants')+'<h2>Visits.</h2>'+'<div class="gs-service" aria-hidden="true">'+FORK+spark+KNIFE+'</div>'+list(visits,x=>row(x.due+' · '+x.dish,money(x.amount)));
 return title('Life','Restaurants')+'<svg class="rs-cloche" width="64" aria-hidden="true" viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 35H62M6 31A26 24 0 0 1 58 31ZM32 7V3M28 3H36"/></svg>'+form('restaurants',field('name','Restaurant')+field('cuisine','Cuisine'))+button('importPlate','Import from Plate')+
 '<div id="rsMap"></div>'+list(db.restaurants,x=>row(x.name+' · '+x.cuisine,link('restaurants/'+x.id,'Open')));
 };
 window.viewRestaurants = (main, db, save, arg) => {
  main.innerHTML='<div class="fade">'+screen(db, arg)+'</div>';
  wireMap(main,db,save,arg);
 };
})();
