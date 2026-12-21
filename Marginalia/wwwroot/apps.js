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
 main.innerHTML='<div class="fade">'+title('Travel','Apps')+'<div class="tabs">'+link('apps/bus','Bus')+link('apps/hotel','Hotel')+link('referrals','App savings →')+'</div>'+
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

// App savings amounts are integer paise. Purchases are the only source of realised savings.
(() => {
  'use strict';
  const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
  const cash = p => rupees.format(p/100);
  const key = s => s.trim().replace(/\s+/g,' ').toLowerCase();
  const count = (n,s) => n+' '+s+(n===1?'':'s');
  const saved = p => p.wallet + p.discount + (p.passOff||0);
  function totals(accounts) {
    let fees=0, price=0, credit=0, used=0, savings=0, purchases=0;
    for (const a of accounts) {
      credit+=(a.credit||0)+(a.credits||[]).reduce((sum,c)=>sum+c.amount,0);
      fees+=(a.passes||[]).reduce((sum,p)=>sum+p.fee,0);
      for (const p of a.purchases) {
        purchases++; price+=p.price; used+=p.wallet; savings+=saved(p);
      }
    }
    return {price,credit,fees,used,savings,purchases,paid:price-savings+fees,left:credit-used};
  }

  window.viewReferrals = function(root, apps, id, {esc,uid,save,toast,today}) {
    const app = apps.find(x=>x.id===id);
    const accounts = app ? app.accounts : apps.flatMap(x=>x.accounts);
    const sum = totals(accounts);
    const action = (label,op,cls='lbl') => `<button type="button" class="${cls}" data-ref="${op}">${label}</button>`;
    const dayLabel = iso => new Date(iso+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
    function couponsFor(x) {
      const linked = new Map(x.accounts.flatMap(a=>a.purchases.filter(p=>p.couponId).map(p=>[p.couponId,p])));
      return (x.coupons||[]).map(c=>{
        const purchase=linked.get(c.id);
        const days=(Date.parse(c.expiry)-Date.parse(today()))/86400000;
        const status=purchase||c.used?'Used':days<0?'Expired':days===0?'Ends today':days<=7?'Ends soon':'Available';
        return {c,purchase,status,active:!purchase&&!c.used&&days>=0};
      }).sort((a,b)=>Number(b.active)-Number(a.active)||a.c.expiry.localeCompare(b.c.expiry));
    }
    const coupons=app?couponsFor(app):[];
    function couponRow({c,status,purchase,active}) {
      const tone=active?(status==='Available'?'p-done':'p-today'):'p-tag';
      return `<div class="rf-line rf-coupon" data-coupon="${esc(c.id)}">
        <section><code>${esc(c.name)}</code> <span class="pill ${tone}">${status}</span>
        ${c.offer?`<div>${esc(c.offer)}</div>`:''}
        <small>${status==='Expired'?'Expired':'Valid through'} ${dayLabel(c.expiry)}${purchase?' · Used on '+esc(purchase.name):''}</small></section>
        <div>${active?action('Copy','copy-code','btn outline'):''}${purchase?'':action(c.used?'Restore':'Mark used','use-code')+action('Edit','coupon')}</div>
      </div>`;
    }
    function couponShelf(){
      const live=coupons.filter(x=>x.active), past=coupons.filter(x=>!x.active);
      return `<section class="card rf-shelf"><div class="rf-line"><h3>Coupons</h3>${action('Add coupon','coupon','btn outline')}</div>
        ${live.map(couponRow).join('')||'<small>No coupons available right now.</small>'}
        ${past.length?`<details><summary>Used or expired (${past.length})</summary>${past.map(couponRow).join('')}</details>`:''}
      </section>`;
    }
    function couponPicker(date,selected,current) {
      const options=coupons.filter(({c,purchase})=>(!purchase||purchase===current)&&!c.used&&c.expiry>=date);
      return `<label>Coupon (optional)<select name="couponId"><option value="">No coupon</option>
        ${options.map(({c})=>`<option value="${esc(c.id)}" ${c.id===selected?'selected':''}>${esc(c.name)} · ${esc(c.offer||dayLabel(c.expiry))}</option>`).join('')}
        </select></label>`;
    }
    function card(x) {
      const active=couponsFor(x).filter(x=>x.active);
      const first=active[0];
      const t=totals(x.accounts);
      return `<a class="card rf-app" href="#/referrals/${esc(x.id)}">
        <div class="rf-line"><h3>${esc(x.name)}</h3><span aria-hidden="true">→</span></div>
        <div class="muted">${count(x.accounts.length,'account')} · ${count(t.purchases,'purchase')}</div>
        ${first?`<div class="rf-next">${count(active.length,'coupon')} · ${first.status==='Ends today'?'Ends today':'Next expiry '+dayLabel(first.c.expiry)}</div>`:''}
        <div class="rf-line rf-bottom"><strong>${cash(t.savings)} saved</strong><span>${cash(t.left)} left</span></div></a>`;
    }
    const rides=(a,pass,current)=>a.purchases.filter(p=>p.passId===pass.id&&p!==current);
    const eligible=(a,pass,date,current)=>pass.start<=date&&date<=pass.expiry&&
      (!pass.limit||rides(a,pass,current).length<pass.limit);
    const deal=pass=>pass.percent?pass.rate/100+'%':cash(pass.rate);
    function passPicker(a,date,selected,current) {
      const options=(a.passes||[]).filter(p=>eligible(a,p,date,current));
      if(!options.length)return '<small>No passes available on this date.</small>';
      return `<fieldset class="rf-choices"><legend>Pass</legend>
        <label><input type="radio" name="passId" value="" ${selected?'':'checked'}>No pass</label>
        ${options.map(p=>`<label><input type="radio" name="passId" value="${esc(p.id)}" ${p.id===selected?'checked':''}>${esc(p.name)} · ${deal(p)} off</label>`).join('')}
      </fieldset>`;
    }
    function benefits(a,t) {
      const credits=(a.credits||[]).slice().sort((x,y)=>y.date.localeCompare(x.date));
      const passes=(a.passes||[]).slice().sort((x,y)=>Number(eligible(a,y,today()))-Number(eligible(a,x,today()))||x.expiry.localeCompare(y.expiry));
      return `<div class="rf-benefits">
        <section>
          <div class="rf-line"><h4>Credits</h4>${action('+ Add credit','credit')}</div>
          <strong class="rf-available">${cash(t.left)} available</strong>
          <small>${cash(t.credit)} received · ${cash(t.used)} used</small>
          <details><summary>Credit history</summary>
            ${a.credit?`<small>Opening credit · ${cash(a.credit)} · Edit in account</small>`:''}
            ${credits.map(c=>`<div class="rf-line rf-record" data-benefit="${esc(c.id)}"><section><b>${esc(c.name)}</b>
              <small>${dayLabel(c.date)} · +${cash(c.amount)}</small></section>${action('Edit','credit')}</div>`).join('')}
            ${t.credit?'':'<small>No credits yet.</small>'}
          </details>
        </section>
        <section>
          <div class="rf-line"><h4>Subscriptions</h4>${action('+ Add pass','pass')}</div>
          ${passes.map(p=>{
            const linked=rides(a,p), left=p.limit-linked.length;
            const status=today()>p.expiry?'Expired':p.limit&&left<=0?'Used up':today()<p.start?'Upcoming':today()===p.expiry?'Ends today':'Active';
            const benefit=linked.reduce((s,r)=>s+r.passOff,0);
            return `<div class="rf-pass" data-benefit="${esc(p.id)}">
              <b>${esc(p.name)}</b> <span class="pill ${status==='Active'?'p-done':status==='Ends today'?'p-today':'p-tag'}">${status}</span>
              <div>${deal(p)} off per ride · ${p.limit?left+' of '+count(p.limit,'ride')+' left':'Unlimited rides'}</div>
              <small>${dayLabel(p.start)} – ${dayLabel(p.expiry)}</small>
              ${p.terms?`<small>${esc(p.terms)}</small>`:''}
              <div class="rf-line"><small>${cash(p.fee)} paid · ${cash(benefit)} saved</small>${action('Edit','pass')}</div>
            </div>`;
          }).join('')||'<small>No passes on this account.</small>'}
        </section>
      </div>`;
    }
    function editBenefit(a,btn,isPass) {
      const field=isPass?'passes':'credits', list=a[field]||[];
      const record=list.find(x=>x.id===btn.closest('[data-benefit]')?.dataset.benefit);
      const linked=isPass&&record?rides(a,record):[];
      const kind=isPass?'pass':'credit';
      const date=(name,label,value)=>`<label>${label}<input type="date" name="${name}" required value="${esc(value)}"></label>`;
      const number=(name,label,min=0)=>`<label>${label}<input type="number" name="${name}" min="${min}" max="999999999" step="0.01" inputmode="decimal" required value="${record?record[name]/100:''}" placeholder="0"></label>`;
      panel.innerHTML=`<form class="card rf-form">
        <h3>${record?'Edit':'Add'} ${kind} · ${esc(a.name)}</h3>
        <label>${isPass?'Subscription or pass name':'Credit source'}<input name="name" type="text" required maxlength="100" placeholder="${isPass?'SmartBus Pass':'Referral, bonus or cashback'}" value="${esc(record?.name)}"></label>
        ${isPass?`<div class="rf-pair">${number('fee','Price paid (₹)')}
          <label>Ride limit (blank for unlimited)<input type="number" name="limit" min="1" step="1" max="999999" placeholder="Unlimited" value="${record?.limit||''}"></label></div>
          <div class="rf-pair"><fieldset class="rf-choices"><legend>Discount type</legend>
          <label><input name="unit" type="radio" value="fixed" ${record?.percent?'':'checked'}>₹ Fixed</label>
          <label><input name="unit" type="radio" value="percent" ${record?.percent?'checked':''}>% Percentage</label></fieldset>
          ${number('rate','Discount per ride',0.01)}</div>
          <div class="rf-pair">${date('start','Start date',record?.start||today())}${date('expiry','Expiry date',record?.expiry)}</div>
          <label>Terms (optional)<input type="text" name="terms" maxlength="240" placeholder="e.g. Up to ₹150 on weekday rides" value="${esc(record?.terms)}"></label>
          <small>Each linked purchase uses one ride. Editing the rate keeps past discounts unchanged.</small>`:
          `<div class="rf-pair">${number('amount','Amount received (₹)',0.01)}${date('date','Received on',record?.date||today())}</div>
          <small>Add only new credit. The opening amount is already included.</small>`}
        <div role="alert"></div>
        <div class="rf-line">${record?action('Delete','delete','lbl danger'):'<span></span>'}
        <div>${action('Cancel','cancel')}<button class="btn" type="submit">${record?'Save changes':'Add '+kind}</button></div></div>
      </form>`;
      const form=panel.firstElementChild, alert=form.querySelector('[role=alert]');
      const close=()=>{panel.replaceChildren();btn.focus({preventScroll:true});btn.scrollIntoView({block:"nearest",behavior:"instant"});};
      form.querySelector('[data-ref=cancel]').onclick=close;
      form.onkeydown=e=>{if(e.key==='Escape'&&!form.querySelector('[aria-expanded=true]')){e.stopPropagation();close();}};
      const canReduce=amount=>totals([a]).left+amount-(record?.amount||0)>=0;
      if(record) form.querySelector('[data-ref=delete]').onclick=()=>{
        if(linked.length)return alert.textContent='Remove this pass from its purchases before deleting it.';
        if(!isPass&&!canReduce(0))return alert.textContent='That credit has already been spent.';
        if(!confirm(`Delete “${record.name}” from ${a.name}?`))return;
        list.splice(list.indexOf(record),1);
        refresh('Deleted',a);
      };
      form.onsubmit=e=>{
        e.preventDefault();e.stopPropagation();
        const values=Object.fromEntries(new FormData(form));
        const data={name:values.name.trim()};
        if(!data.name)return alert.textContent='Enter a name or credit source.';
        const amount=k=>Math.round(Number(values[k])*100);
        if(isPass){
          Object.assign(data,{fee:amount('fee'),limit:Number(values.limit),percent:values.unit==='percent',rate:amount('rate'),
            start:values.start,expiry:values.expiry,terms:values.terms.trim()});
          if(data.expiry<data.start)return alert.textContent='Expiry cannot be before the start date.';
          if(data.percent&&data.rate>10000)return alert.textContent='A discount cannot exceed 100%.';
          if(data.limit&&data.limit<linked.length)return alert.textContent='The ride limit must cover all recorded rides.';
          if(linked.some(p=>p.date<data.start||p.date>data.expiry))return alert.textContent='The dates must include all recorded rides.';
        }else{
          Object.assign(data,{amount:amount('amount'),date:values.date});
          if(data.date>today())return alert.textContent='Choose today or an earlier date.';
          if(!canReduce(data.amount))return alert.textContent='Credit cannot be less than the amount already used.';
        }
        if(record)Object.assign(record,data);
        else (a[field]??=[]).push({id:uid(),...data});
        refresh(isPass?'Pass saved':'Credit saved',a);
      };
      form.elements.namedItem('name').focus({preventScroll:true});
      panel.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    function account(a,i) {
      const t=totals([a]);
      return `<article class="card rf-account" data-account="${i}">
        <div class="rf-line"><h3>${esc(a.name)}</h3><div>${action('Edit account','account')} ${action('Log purchase','purchase','btn outline')}</div></div>
        <div class="rf-balance"><strong>${cash(t.savings)} saved</strong> · ${cash(t.paid)} paid${t.fees?' · '+cash(t.savings-t.fees)+' net savings after fees':''}</div>
        ${benefits(a,t)}
        ${a.purchases.map((p,j)=>({p,j})).sort((a,b)=>b.p.date.localeCompare(a.p.date)||b.j-a.j).map(({p,j})=>`
          <div class="rf-entry" data-entry="${j}">
            <div><b>${esc(p.name)}</b>${p.couponId?` <code>${esc(coupons.find(x=>x.c.id===p.couponId)?.c.name)}</code>`:''}<small>${new Date(p.date+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})} · ${cash(p.price)} original</small></div>
            <div><strong>${cash(saved(p))} saved</strong><small>${cash(p.wallet)} wallet${p.discount?' + '+cash(p.discount)+' off':''}${p.passId?`<br>${esc(a.passes?.find(x=>x.id===p.passId)?.name)} · ${cash(p.passOff)} off`:''}</small></div>
            <div>${cash(p.price-saved(p))} paid</div>${action('Edit','purchase')}
          </div>`).join('') || '<p class="muted-i">No purchases yet.</p>'}
      </article>`;
    }
    root.innerHTML=`<div class="fade rf">
      <header class="page">
        <div class="eyebrow">${app?'<a href="#/referrals">← App savings</a>':'Finance'}</div>
        <h1>${app?esc(app.name):'App savings'}.</h1>
        <div class="rf-line"><p class="lede">${app?count(accounts.length,'account')+' · '+count(sum.purchases,'purchase'):count(apps.length,'app')+' · '+count(accounts.length,'account')+' · '+count(sum.purchases,'purchase')}</p>
        <div>${app?action('Edit app','app')+action('Add account','add','btn'):action('Add app','app','btn')}</div></div>
      </header>
      <div class="rf-summary">
        <div><span>Saved so far</span><b id="rfSaved">${cash(sum.savings)}</b></div>
        <div><span>Wallet left</span><b id="rfLeft">${cash(sum.left)}</b></div>
        <div><span>Paid</span><b id="rfPaid">${cash(sum.paid)}</b></div>
      </div>
      <p class="muted-i">${sum.fees?`Paid includes ${cash(sum.fees)} in pass fees. Net savings after fees · ${cash(sum.savings-sum.fees)}.`:'Savings count when you use credit or a discount on a purchase.'}</p>
      <div id="rfForm"></div>
      ${app?`${couponShelf()}<div class="grid">${accounts.map(account).join('')}</div>`:
        `${apps.length?'<input type="search" id="rfSearch" placeholder="Find an app, account or coupon" aria-label="Find an app, account or coupon">':''}
        <div class="grid rf-grid">${apps.map(card).join('')}</div><p id="rfNone" hidden>No matching apps, accounts or coupons.</p>`}
      ${(app?!accounts.length:!apps.length)?`<div class="rf-empty"><h2>${app?'Which account did you use?':'Start with an app.'}</h2>
        <p>${app?'Give each SIM a nickname and enter the bonus you received.':'Save coupons, track wallet credit and log purchases for each of your numbers.'}</p></div>`:''}
    </div>`;
    const panel=root.querySelector('#rfForm');
    const search=root.querySelector('#rfSearch');
    if(search) search.oninput=()=>{
      const q=key(search.value);
      let shown=0;
      root.querySelectorAll('.rf-app').forEach((el,i)=>{
        const x=apps[i];
        el.hidden=![x,...x.accounts,...(x.coupons||[])].some(item=>key(item.name+" "+(item.offer||"")).includes(q));
        if(!el.hidden) shown++;
      });
      root.querySelector('#rfNone').hidden=!!shown;
    };
    function refresh(message,account) {
      save();
      window.viewReferrals(root,apps,id,{esc,uid,save,toast,today});
      if(account&&app?.accounts.includes(account)){
        const el=root.querySelector(`[data-account="${app.accounts.indexOf(account)}"]`);
        el?.scrollIntoView({block:'nearest',behavior:'instant'});
      }
      toast(message,'');
    }
    root.querySelectorAll('[data-ref]').forEach(btn=>btn.onclick=()=>{
      const op=btn.dataset.ref;
      const a=app?.accounts[btn.closest('[data-account]')?.dataset.account];
      if(op==='pass'||op==='credit')return editBenefit(a,btn,op==='pass');
      const coupon=op==='coupon', purchase=op==='purchase', brand=op==='app';
      const code=app?.coupons?.find(c=>c.id===btn.closest('[data-coupon]')?.dataset.coupon);
      if(op==='copy-code'){
        if(code.expiry<today())return refresh('Coupon expired');
        navigator.clipboard.writeText(code.name).then(()=>toast('Coupon copied',code.name),()=>toast('Copy unavailable','Select the code to copy it.'));
        return;
      }
      if(op==='use-code'){
        code.used=!code.used;
        return refresh(code.used?'Marked as used':'Coupon restored');
      }
      const list=brand?apps:coupon?(app.coupons??=[]):purchase?a.purchases:app.accounts;
      const item=brand?app:coupon?code:purchase?list[btn.closest('[data-entry]')?.dataset.entry]:a;
      const kind=brand?'app':coupon?'coupon':purchase?'purchase':'account';
      const available=purchase?totals([a]).left+(item?.wallet||0):0;
      const amount=(name,label,initial='')=>`<label>${label} (₹)<input name="${name}" type="number" min="0" max="999999999" step="0.01" inputmode="decimal" placeholder="0" value="${item?.[name]!=null?item[name]/100:initial}" ${name==='price'?'required':''}></label>`;
      panel.innerHTML=`<form class="card rf-form">
        <h3>${item?'Edit':purchase?'Log':'Add'} ${kind}${purchase?' · '+esc(a.name):''}</h3>
        <label>${brand?'App name':coupon?'Coupon code':purchase?'Ticket or purchase':'Phone number or SIM label'}
          <input name="name" type="text" autocomplete="off" maxlength="100" required placeholder="${brand?'IntrCity SmartBus':coupon?'RIDE200':purchase?'Bus ticket':'SIM 2 · 4821'}" value="${esc(item?.name)}"></label>
        ${brand?'':coupon?`<div class="rf-pair">
          <label>Offer or terms (optional)<input type="text" name="offer" maxlength="200" value="${esc(item?.offer)}" placeholder="₹200 off tickets over ₹750"></label>
          <label>Expiry date<input type="date" name="expiry" required value="${esc(item?.expiry)}"></label></div>`:purchase?`<div class="rf-pair"><label>Date<input type="date" name="date" required value="${esc(item?.date||today())}"></label>
          ${amount('price','Original price')}</div>
          ${coupons.length?`<div class="rf-picker">${couponPicker(item?.date||today(),item?.couponId,item)}</div>`:''}
          ${a.passes?.length?`<div class="rf-pair"><div class="rf-pass-picker">${passPicker(a,item?.date||today(),item?.passId,item)}</div>
          <div class="rf-pass-value" ${item?.passId?'':'hidden'}>${amount('passOff','Actual pass discount')}</div></div>
          <small>One ride per purchase. Adjust the suggested pass discount for any caps or terms.</small>`:''}
          <div class="rf-pair">${amount('wallet','Wallet used')}${amount('discount','Discount incl. coupon')}</div>
          <small>${cash(available)} available in this wallet. Exclude wallet credit and pass savings from the coupon or other discount.</small>
          <output aria-live="polite"></output>`:
          `<small>Use the last four digits or a nickname for privacy. This information is included in backups.</small>
          ${amount('credit','Opening credit')}
          <small>Include any credit already used. Record later bonuses separately with Add credit.</small>`}
        <div role="alert"></div>
        <div class="rf-line">${item?action('Delete','delete','lbl danger'):'<span></span>'}
          <div>${action('Cancel','cancel')} <button class="btn" type="submit">${item?'Save changes':purchase?'Save purchase':'Add '+kind}</button></div></div>
      </form>`;
      const form=panel.firstElementChild, fields=form.elements, error=form.querySelector('[role=alert]');
      const cents=k=>Math.round(Number(fields.namedItem(k).value)*100);
      const close=()=>{panel.replaceChildren();btn.focus({preventScroll:true});btn.scrollIntoView({block:"nearest",behavior:"instant"});};
      form.querySelector('[data-ref=cancel]').onclick=close;
      form.onkeydown=e=>{if(e.key==='Escape'&&!form.querySelector('[aria-expanded=true]')){e.stopPropagation();close();}};
      if(item) form.querySelector('[data-ref=delete]').onclick=()=>{
        const extra=brand?` and all ${count(app.accounts.length,'account')} with their purchases, passes and credits, plus ${count(app.coupons?.length||0,'coupon')}`:purchase||coupon?'':` and all ${count(a.purchases.length,'purchase')}, passes and credits`;
        if(!confirm(`Delete “${item.name}”${extra}?`))return;
        list.splice(list.indexOf(item),1);
        if(brand){save();location.hash='#/referrals';}
        else refresh('Deleted');
      };
      const passField=()=>fields.namedItem('passId');
      const selectedPass=()=>a?.passes?.find(p=>p.id===passField()?.value);
      function suggest(){
        const pass=selectedPass(), field=fields.namedItem('passOff');
        if(!field)return;
        field.closest('.rf-pass-value').hidden=!pass;
        field.required=!!pass;
        const price=cents('price');
        // Fixed rates are in paise, percentage rates in hundredths of a percent.
        const suggestion=pass?.percent?Math.round(price*pass.rate/10000):pass?.rate;
        field.value=pass?Math.min(price,suggestion)/100:'';
      }
      function preview(){
        error.textContent='';
        if(!purchase)return;
        const price=cents('price'), wallet=cents('wallet'), savings=wallet+cents('discount')+(selectedPass()?cents('passOff'):0);
        const problem=wallet>available?'Wallet use exceeds the available credit.':savings>price?'Savings cannot exceed the original price.':'';
        error.textContent=problem;
        form.querySelector('output').textContent=problem?'':`${cash(price-savings)} to pay · ${cash(savings)} saved · ${cash(available-wallet)} left`;
      }
      if(purchase)fields.namedItem('date').onchange=e=>{
        if(form.querySelector('.rf-pass-picker')){
          const pass=selectedPass();
          const keepPass=pass&&eligible(a,pass,e.target.value,item);
          form.querySelector('.rf-pass-picker').innerHTML=passPicker(a,e.target.value,keepPass?pass.id:null,item);
          if(!keepPass)suggest();
          preview();
        }
        if(!coupons.length)return;
        const selected=fields.namedItem('couponId').value;
        const keep=coupons.some(({c})=>c.id===selected&&c.expiry>=e.target.value);
        form.querySelector('.rf-picker').innerHTML=couponPicker(e.target.value,keep?selected:null,item);
        if(!keep&&selected)error.textContent='Check the coupon and discount for this date.';
      };
      form.oninput=e=>{
        if(purchase&&(e.target.name==='price'||e.target.name==='passId'))suggest();
        preview();
      };
      preview();
      form.onsubmit=e=>{
        e.preventDefault();e.stopPropagation();
        preview();
        if(error.textContent)return;
        const name=fields.namedItem('name').value.trim();
        if(!name)return error.textContent='Enter a name.';
        if(!purchase && list.some(x=>x!==item&&key(x.name)===key(name)))return error.textContent=`That ${kind} already exists.`;
        const data={name};
        if(coupon){
          data.expiry=fields.namedItem('expiry').value;
          data.offer=fields.namedItem('offer').value.trim();
        } else if(purchase) {
          const pass=selectedPass();
          if(pass&&!eligible(a,pass,fields.namedItem('date').value,item))
            return error.textContent='Choose a pass valid for this ride.';
          data.passId=pass?.id||null;
          data.passOff=pass?cents('passOff'):0;
          const selected=fields.namedItem('couponId')?.value;
          data.couponId=selected||null;
          if(selected){
            const chosen=coupons.find(({c})=>c.id===selected);
            if(!chosen||chosen.c.used||(chosen.purchase&&chosen.purchase!==item)||chosen.c.expiry<fields.namedItem('date').value)
              return error.textContent='Choose a coupon valid on the purchase date.';
          }
          if(!cents('price'))return error.textContent='Enter a price greater than zero.';
          Object.assign(data,{date:fields.namedItem('date').value,price:cents('price'),wallet:cents('wallet'),discount:cents('discount')});
        } else if(!brand){
          data.credit=cents('credit');
          if(a&&totals([a]).left+data.credit-(a.credit||0)<0)return error.textContent='Credit cannot be less than the amount already used.';
        }
        if(item)Object.assign(item,data);
        else {
          const record={id:uid(),...data};
          if(brand){record.accounts=[];record.coupons=[];}
          else if(!purchase&&!coupon)record.purchases=[];
          list.push(record);
          if(brand){save();location.hash='#/referrals/'+record.id;return;}
        }
        refresh(coupon?'Coupon saved':purchase?'Purchase saved':brand?'App updated':'Account saved',a);
      };
      fields.namedItem('name').focus({preventScroll:true});
      panel.scrollIntoView({block:'nearest',behavior:'instant'});
    });
  };
})();
