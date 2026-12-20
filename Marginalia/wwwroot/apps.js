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
const C = (code, off, note) => ({ code, off, note });
const A = (id, name, hue, url, tag, best, coupons = []) => ({ id, name, hue, url, tag, best, coupons });

const SEED = {
bus: [
  {g:"Aggregators", d:"Compare every operator in one search", apps:[
    A("redbus", "redBus", 2, "https://www.redbus.in/offers", "Largest network", "Widest routes, live tracking, Primo buses", [C("FIRST", "Up to 25%", "First booking on the app"),C("BUS300", "Up to ₹300", "Select routes, min. fare")]),
    A("abhibus", "AbhiBus", 22, "https://www.abhibus.com/offers", "", "", [C("ABHI100", "Flat ₹100", "Min. booking value"),C("FIRSTBUS", "Up to 20%", "New users")]),
    A("mmt-bus", "MakeMyTrip", 210, "https://www.makemytrip.com/offers/", "", "", [C("MMTBUS", "Up to 15%", "Select operators")]),
    A("goibibo-bus", "Goibibo", 25, "https://www.goibibo.com/offers/", "", "", [C("GOBUS", "Up to ₹250", "First booking")]),
    A("ixigo-bus", "ixigo", 18, "https://www.ixigo.com/offers", "", "", [C("IXIBUS", "Up to 10%", "Select routes")]),
    A("paytm-bus", "Paytm", 200, "https://paytm.com/offer/bus-tickets", "", "", [C("BUSNEW", "Up to ₹250", "New Paytm bus users")]),
    A("emt-bus", "EaseMyTrip", 205, "https://www.easemytrip.com/offers.html", "", "", [C("EMTBUS", "Up to 10%", "Bus bookings")]),
    A("yatra-bus", "Yatra", 0, "https://www.yatra.com/offer", "", "", []),
    A("confirmtkt-bus", "ConfirmTkt", 140, "https://www.confirmtkt.com/", "", "", []),
    A("amazon-bus", "Amazon", 32, "https://www.amazon.in/", "", "", []),
    A("travelyaari", "Travelyaari", 330, "https://www.travelyaari.com/", "", "", [])
  ]},
  {g:"Own-fleet operators", d:"They run the buses themselves — consistent quality", apps:[
    A("intrcity", "IntrCity SmartBus", 265, "https://www.intrcity.com/", "", "", [C("NEWUSER", "Up to 15%", "First booking")]),
    A("zingbus", "zingbus", 48, "https://www.zingbus.com/", "", "", [C("ZING100", "Flat ₹100", "First ride")]),
    A("nuego", "NueGo", 160, "https://www.nuego.in/", "", "", []),
    A("freshbus", "FreshBus", 120, "https://www.freshbus.com/", "", "", []),
    A("flixbus", "FlixBus India", 95, "https://www.flixbus.in/", "", "", [])
  ]},
  {g:"State transport", d:"Official RTC portals — cheapest seats, often first to sell out", apps:[
    A("ksrtc-ka", "KSRTC (Karnataka)", 0, "https://ksrtc.in/", "", "", []),
    A("ksrtc-kl", "KSRTC (Kerala)", 145, "https://onlineksrtcswift.com/", "", "", []),
    A("apsrtc", "APSRTC", 215, "https://www.apsrtconline.in/", "", "", []),
    A("tgsrtc", "TGSRTC", 350, "https://www.tgsrtcbus.in/", "", "", []),
    A("tnstc", "TNSTC / SETC", 230, "https://www.tnstc.in/", "", "", []),
    A("msrtc", "MSRTC", 10, "https://npublic.msrtcors.com/", "", "", []),
    A("gsrtc", "GSRTC", 40, "https://gsrtc.in/", "", "", []),
    A("rsrtc", "RSRTC", 28, "https://rsrtconline.rajasthan.gov.in/", "", "", []),
    A("upsrtc", "UPSRTC", 190, "https://www.upsrtc.com/", "", "", []),
    A("hrtc", "HRTC", 180, "https://online.hrtchp.com/", "", "", [])
  ]},
],
hotel: [
  {g:"Aggregators", d:"Search everything, compare, then book", apps:[
    A("mmt", "MakeMyTrip", 210, "https://www.makemytrip.com/offers/", "", "", [C("MMTHOTEL", "Up to 25%", "Select domestic hotels"),C("WELCOMEMMT", "Up to ₹2000", "First hotel booking")]),
    A("goibibo", "Goibibo", 25, "https://www.goibibo.com/offers/", "", "", [C("GOSTAYS", "Up to 30%", "goStays properties")]),
    A("booking", "Booking.com", 220, "https://www.booking.com/deals.html", "", "", []),
    A("agoda", "Agoda", 340, "https://www.agoda.com/deals", "", "", [C("AGODAINDIA", "Up to 10%", "Select India properties")]),
    A("cleartrip", "Cleartrip", 15, "https://www.cleartrip.com/offers", "", "", [C("CTHOTEL", "Up to 20%", "Domestic hotels")]),
    A("easemytrip", "EaseMyTrip", 205, "https://www.easemytrip.com/offers.html", "", "", [C("EMTHOTEL", "Up to 25%", "Domestic hotels")]),
    A("yatra", "Yatra", 0, "https://www.yatra.com/offer", "", "", [C("YTHOTEL", "Up to 30%", "Domestic hotels")]),
    A("ixigo-h", "ixigo", 18, "https://www.ixigo.com/hotels", "", "", []),
    A("tripcom", "Trip.com", 205, "https://in.trip.com/sale/deals/", "", "", []),
    A("expedia", "Expedia", 50, "https://www.expedia.co.in/deals", "", "", []),
    A("tataneu", "Tata Neu", 275, "https://www.tataneu.com/", "", "", [])
  ]},
  {g:"Budget chains", d:"Branded, predictable, cheap", apps:[
    A("oyo", "OYO", 2, "https://www.oyorooms.com/offers/", "", "", [C("OYOFIRST", "Up to 60%", "First booking on the app")]),
    A("treebo", "Treebo", 150, "https://www.treebo.com/", "", "", []),
    A("fabhotels", "FabHotels", 285, "https://www.fabhotels.com/", "", "", []),
    A("zostel-h", "Zo Stays", 30, "https://www.zostel.com/", "", "", []),
    A("lemontree", "Lemon Tree", 75, "https://www.lemontreehotels.com/", "", "", [])
  ]},
  {g:"Hotel brands", d:"Book direct — member rates beat OTAs more often than not", apps:[
    A("ihcl", "IHCL / Taj", 40, "https://www.tajhotels.com/", "", "", []),
    A("marriott", "Marriott Bonvoy", 15, "https://www.marriott.com/", "", "", []),
    A("itc", "ITC Hotels", 35, "https://www.itchotels.com/", "", "", []),
    A("hyatt", "World of Hyatt", 215, "https://www.hyatt.com/", "", "", []),
    A("accor", "ALL – Accor", 240, "https://all.accor.com/", "", "", []),
    A("oberoi", "Oberoi", 30, "https://www.oberoihotels.com/", "", "", [])
  ]},
  {g:"Homes & hostels", d:"Villas, homestays and bunk beds", apps:[
    A("airbnb", "Airbnb", 355, "https://www.airbnb.co.in/", "", "", []),
    A("stayvista", "StayVista", 160, "https://www.stayvista.com/", "", "", []),
    A("zostel", "Zostel", 30, "https://www.zostel.com/", "", "", []),
    A("thehosteller", "The Hosteller", 0, "https://www.thehosteller.com/", "", "", []),
    A("hostelworld", "Hostelworld", 25, "https://www.hostelworld.com/", "", "", [])
  ]},
],
};
// STUB 03. Remaining tag and best copy awaits apps.md.
function groupsFor(db,tab,save){
 if(!db.apps||Array.isArray(db.apps)){
  const old=db.apps||[];db.apps={};
  for(const key of ['bus','hotel']){
   const saved=old.filter(x=>(x.tab||'bus')===key);
   db.apps[key]=structuredClone(SEED[key]);
   if(saved.length)db.apps[key].push({g:'Saved',apps:saved});
  }
  save();
 }
 if(!db.apps[tab]?.length){db.apps[tab]=structuredClone(SEED[tab]);save()}
 return db.apps[tab];
}
window.viewApps=(main,db,save,arg)=>{
 const tab=arg==='hotel'?'hotel':'bus',groups=groupsFor(db,tab,save);
 const renderCard=x=>{
  const url=/^https?:\/\//i.test(x.url)?esc(x.url):'';
  const open=(label,cls='')=>url?`<a class="${cls}" href="${url}" target="_blank" rel="noopener" title="Open offers page">${label}</a>`:label;
  const coupons=x.coupons||(x.code?[C(x.code,'','')]:[]);
  return `<article data-brand="${esc(x.name)}"><div class="row"><strong>${esc(x.name)}</strong>${open('↗','ap-go')}</div>${coupons.length?coupons.map(c=>`<button type="button" class="btn outline" data-copy="${esc(c.code)}">${esc(c.code)}</button> ${esc([c.off,c.note].filter(Boolean).join(' · '))} `).join('') : `No codes on file. Peek at the ${open('offers page')} and jot one down.`}
  <details><summary>Edit</summary><form data-edit>${field('name','Brand','text',x.name)+field('url','Website','url',x.url)+field('code','Add coupon')}<button class="btn primary">Save</button></form></details></article>`;
 };
 main.innerHTML='<div class="fade">'+title('Travel','Apps')+'<div class="tabs">'+link('apps/bus','Bus')+link('apps/hotel','Hotel')+'</div>'+
 '<input type="search" id="apSearch" aria-label="Search apps" placeholder="Search apps">'+
 form('apps',field('name','Brand')+field('url','Website','url')+field('code','Coupon'))+
 groups.map(g=>`<section><h2>${esc(g.g)}</h2><p>${esc(g.d)}</p>${g.apps.map(renderCard).join('')}</section>`).join('')+'</div>';
 const apps=groups.flatMap(g=>g.apps);
 main.querySelectorAll('[data-edit]').forEach((f,i)=>f.onsubmit=e=>{
  e.preventDefault();e.stopPropagation();
  const x=apps[i],{name,url,code}=Object.fromEntries(new FormData(f));
  if(url&&!/^https?:\/\//i.test(url))return;
  x.name=name;x.url=url;
  if(code)(x.coupons??=x.code?[C(x.code,'','')]:[]).push(C(code,'',''));
  save();window.viewApps(main,db,save,arg);
 });
 main.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{
  try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Copied.'}catch{b.textContent='Copy failed.'}
  setTimeout(()=>b.textContent=b.dataset.copy,1200);
 });
};
})();
