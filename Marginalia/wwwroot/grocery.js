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
const rupee = n => '\u20b9' + Math.round(+n || 0).toLocaleString('en-IN');
const money = rupee;
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const fmt = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

 const screen=(db)=>
 title('Groceries','Larder','Jot things down as you run out.')+
 form('grocery',field('name','Item'),'Jot')+
 list(db.grocery.items,x=>(x.basket?'<span class="gr-tick"><svg width="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" stroke="currentColor" fill="none" stroke-width="2"/></svg></span>':'')+row(x.name,button('basket:'+x.id,x.basket?'Remove from basket':'Add to basket')))+
 (db.grocery.items.some(x=>x.basket)?button('checkout','Check out'):'')+
 '<h2>Past orders.</h2>All time · '+db.grocery.orders.length+list(db.grocery.orders,x=>row(x.due+' · '+x.name));
 window.viewGrocery = (main, db, save) => {
  main.innerHTML='<div class="fade">'+screen(db)+'</div>';
 };
})();
