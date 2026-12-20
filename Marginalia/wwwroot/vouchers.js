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
const fmt = d => d ? new Date(d + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

 const screen=(db)=>
 title('Finance','Vouchers')+form('vouchers',field('name','Gift voucher')+field('amount','Balance ₹','number'))+
 list(db.vouchers,(v,i)=>'<div class="sub-row spine-'+i%8+'"><span class="sub-chip">'+esc(v.name.slice(0,1))+'</span><span class="sub-name">'+esc(v.name)+'</span><span class="sub-amt">'+money(v.amount)+'</span></div>'+
 list(v.used||[],x=>row(x.where??x.name,money(x.saved??x.amount)))+
 (v.amount>0?form('redeem:'+v.id,field('name','Used at')+field('on','Used on','date')+field('amount','Redeemed ₹','number'),'Redeem'):''));
 window.viewVouchers = (main, db, save) => {
  db.vouchers ??= [];
  main.innerHTML='<div class="fade">'+screen(db)+'</div>';
 };
})();
