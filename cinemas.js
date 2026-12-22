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
function coverURL(x){
 const raw=x.cover||x.poster||x.artworkUrl100?.replace('100x100','300x450')||x.image?.medium||
  x.images?.jpg?.image_url||x.posterImage?.medium||x.original?.source||x.thumbnail?.source||
  (x.commonsFile&&'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(x.commonsFile)+'?width=500');
 try{const u=new URL(raw);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}
}
function poster(x){
 const url=coverURL(x),name=String(x.title||x.name||'—');
 const hue=Array.from(name).reduce((a,c)=>(a*31+c.codePointAt(0))%360,0);
 return '<div aria-hidden="true" class="gs-cover noart" style="--h:'+hue+'">'+esc(name)+(url?'<img loading="lazy" referrerpolicy="no-referrer" alt="" src="'+esc(url)+'">':'')+'</div>';
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
// STUB cinema-detail.md
window.cinemaSyncVisit = (db,t) => {
 const visits=db.visits??=[];
 const v=visits.find(x=>x.id===t.visitId)||{id:t.visitId,seat:''};
 Object.assign(v,{tx:t.id,parent:t.cinemaId,name:t.note,amount:t.amount,due:new Date(t.at).toISOString().slice(0,10)});
 if(!visits.includes(v))visits.push(v);
};

 // STUB 06. Miniature requires actual seat rows. Full layouts remain HTML grids.
 function miniPlan(rows){
  if(!Array.isArray(rows)||!rows.length||!rows.every(Array.isArray))return '';
  const w=Math.max(1,...rows.map(r=>r.length))*10+10,h=rows.length*10+20;
  return `<svg width="84" aria-hidden="true" class="pl" viewBox="0 0 ${w} ${h}" fill="currentColor"><path class="pl-scr" d="M5 9 Q${w/2} 1 ${w-5} 9" fill="none" stroke="currentColor"/>${rows.map((r,i)=>r.map((v,j)=>v?`<circle cx="${10+j*10}" cy="${20+i*10}" r="3"/>`:'').join('')).join('')}</svg>`;
 }
 // STUB 03 cinema-film, cinema-detail and cinema-booking. Seat maps pending.
 const screen=(db, arg)=>{
 const c=db.cinemas.find(x=>x.id===arg);
 if(!c)return title('Life','Cinemas')+form('cinemas',field('name','Theatre')+field('screens','Screens'))+list(db.cinemas,x=>miniPlan(x.seats)+row(x.name,link('cinemas/'+x.id,'Open')));
 return title('Cinemas',c.name,c.screens)+link('cinemas','All cinemas')+form('visits',field('name','Film')+field('seat','Screen & seat')+field('due','Show','date')+field('amount','Paid ₹','number'),'Book')+
 list((db.visits||[]).filter(x=>x.parent===arg),x=>poster(db.watchlist.find(w=>(w.title||w.name)===x.name)||x)+row([x.name,x.seat,x.due].join(' · '),money(x.amount)));
 };
 window.viewCinemas = (main, db, save, arg) => {
  main.innerHTML='<div class="fade">'+screen(db, arg)+'</div>';
 };
})();
