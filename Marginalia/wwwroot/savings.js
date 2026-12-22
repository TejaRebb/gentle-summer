// Two separate projections. Account movements always use actual transaction amounts.
window.bindMoneyBooks = function(ctx,reserve){
 'use strict';
 const {main,db,uid,esc,cash,today,fromIso,ledgerRows,addTxn,applyTxn,save,render,accOpts}=ctx;
 const cents=n=>Math.round(Number(n)*100);
 const fmt=n=>cash(n/100);
 const positive=n=>Number.isSafeInteger(cents(n))&&cents(n)>0;
 const wishes=()=>db.wishes||[];
 const funds=()=>db.realSavings||[];
 const balance=()=>funds().reduce((n,r)=>n+r.cents,0);
 const rows=()=>ledgerRows().filter(x=>x.kind==='Expense'&&x.amount>0).reverse().sort((a,b)=>b.due.localeCompare(a.due));
 const gap=t=>cents(t.deal?.usual)-cents(t.amount);
 const receiptTotal=()=>rows().reduce((n,t)=>gap(t)>0?n+gap(t):n,0);
 const dateLabel=day=>new Date(fromIso(day)).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
 const button=(op,label,id='',style='')=>`<button type="button" data-book="${op}" data-id="${esc(id)}" class="${style}">${label}</button>`;
 const amount=(key,label,value='')=>`<label>${label}<input type="number" name="${key}" inputmode="decimal" min="0.01" step="0.01" required value="${esc(value)}"></label>`;
 const text=(key,label,value='',required=false)=>`<label>${label}<input type="text" maxlength="100" name="${key}" value="${esc(value)}" ${required?'required':''}></label>`;
 const date=()=>`<label>Date<input name="day" type="date" class="pk-native" required value="${today()}" max="${today()}"></label>`;
 const select=(key,label,options)=>`<label>${label}<select class="pk-native" name="${key}">${options}</select></label>`;
 let modal,unlocked=false,disposed=false,idle,press,taps=0,lastTap=0,tab='wishes';
 const listeners=new AbortController();
 const on=(el,evt,fn)=>el.addEventListener(evt,fn,{signal:listeners.signal});
 function dismiss(){
   if(modal){modal.close();modal.remove();modal=null}
 }
 window.closeMoneyBooks=()=>{
   disposed=true;unlocked=false;clearTimeout(idle);clearTimeout(press);dismiss();
   listeners.abort();window.closeMoneyBooks=null;
 };
 function lock(){
   if(disposed)return;
   if(unlocked){render();scrollTo(0,0)}
   else if(!reserve)dismiss();
 }
 function resetTimer(){
   clearTimeout(idle);
   if(unlocked)idle=setTimeout(lock,120000);
 }
 on(document,'visibilitychange',()=>{if(document.hidden)lock()});
 on(window,'pagehide',lock);
 on(document,'click',e=>{
   if(unlocked&&e.target.closest('a')?.hash===location.hash)lock();
 });
 on(document,'pointerdown',resetTimer);
 on(document,'keydown',e=>{
   resetTimer();
   if(e.key==='Escape'&&!modal&&unlocked)lock();
 });
 function sheet(title,fields,submit,action){
   dismiss();
   const d=modal=document.createElement('dialog');
   d.className='book-modal';d.setAttribute('aria-labelledby','bookTitle');
   d.innerHTML=`<form autocomplete="off">
     <div class="bk-line"><h2 id="bookTitle">${title}</h2><button type="button" aria-label="Close">×</button></div>
     ${fields}
     <p role="alert" hidden></p>
     <button type="submit" class="btn">${submit}</button>
   </form>`;
   document.body.append(d);
   const form=d.querySelector('form'), error=form.querySelector('[role=alert]');
   form.querySelector('[aria-label=Close]').onclick=dismiss;
   d.oncancel=e=>{e.preventDefault();dismiss()};
   form.addEventListener('input',()=>{error.hidden=true});
   form.onsubmit=async e=>{
     e.preventDefault();
     const b=form.querySelector('[type=submit]');
     if(b.disabled)return;
     b.disabled=true;
     try{
       const data=Object.fromEntries(new FormData(form));
       const msg=await action(data,form);
       if(msg){error.hidden=false;error.textContent=msg;error.scrollIntoView({block:'nearest'})}
     }catch(err){error.hidden=false;error.textContent='Could not complete that. Please try again.'}
     finally{b.disabled=false}
   };
   d.showModal();
   return form;
 }
 // Write through the existing store. A rejected write must not change balances or progress.
 function commit(patch,success){
   const previous={};
   for(const key of Object.keys(patch)){previous[key]=db[key];db[key]=patch[key]}
   if(save()===false){
     Object.assign(db,previous);
     return 'Could not save. Check your device storage and try again.';
   }
   dismiss();success();return '';
 }
 function confirmChange(title,description,submit,patch,success){
   sheet(title,`<p>${esc(description)}</p>`,submit,()=>commit(patch,success));
 }
 // A screen lock only. The same local data and JSON backup remain readable.
 async function pinDigest(pin,salt){
   const enc=new TextEncoder();
   const key=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
   const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode(salt)},key,256);
   return btoa(String.fromCharCode(...new Uint8Array(bytes)));
 }
 function requestPin(change=false){
   if(modal||disposed||reserve)return;
   const old=db.bookLock;
   const pin=(key,label)=>`<label>${label}<input name="${key}" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" maxlength="6" required></label>`;
   const form=sheet(change?'Change PIN':old?'Enter PIN':'Set a PIN',
     (old?pin('current','Six-digit PIN'):'')+
     (!old||change?pin('next','New six-digit PIN')+pin('repeat','Repeat PIN')+
       '<p>Choose a separate PIN you’ll remember. There’s no reset. This hides the page in the app. Device storage and JSON backups still contain the figures.</p>':''),
     old&&!change?'Unlock':'Save PIN',async(data,owner)=>{
       if(old&&await pinDigest(data.current,old.salt)!==old.hash)return 'Incorrect PIN.';
       if(!owner.isConnected)return;
       const open=()=>{unlocked=true;resetTimer();draw();scrollTo(0,0)};
       if(old&&!change){dismiss();open();return}
       if(data.next!==data.repeat)return 'The PINs don’t match.';
       const salt=crypto.randomUUID(), hash=await pinDigest(data.next,salt);
       if(owner.isConnected)return commit({bookLock:{salt,hash}},open);
     });
   form.querySelector('input').focus();
 }
 function bindEntrance(){
   const heading=main.querySelector('header.page h1');
   heading.tabIndex=0;heading.classList.add('book-title');
   on(heading,'contextmenu',e=>e.preventDefault());
   on(heading,'pointerdown',e=>{
     if(!e.isPrimary||e.button!==0)return;
     clearTimeout(press);press=setTimeout(()=>requestPin(),750);
   });
   for(const event of ['pointerup','pointercancel','pointerleave'])on(heading,event,()=>clearTimeout(press));
   on(heading,'click',()=>{
     const now=performance.now();
     taps=now-lastTap<550?taps+1:1;lastTap=now;
     if(taps===3){taps=0;requestPin()}
   });
   on(heading,'keydown',e=>{if(e.key==='Enter'&&e.shiftKey){e.preventDefault();requestPin()}});
 }
 function reservePage(){
   main.innerHTML=`<section class="bk reserve-book fade">
     <a href="#/money">← The ledger</a>
     <h1>Real savings.</h1>
     <section class="bk-hero"><div class="eyebrow">Money set aside</div>
       <strong class="bk-num">${fmt(balance())}</strong>
       <p>Record money you’ve already moved. These entries don’t transfer funds or change account balances.</p>
       <div class="bk-line">${button('deposit','+ Deposit','','btn')}${balance()>0?button('withdraw','Withdraw','','btn outline'):''}</div>
     </section>
     <h2>History.</h2>
     ${[...funds()].reverse().sort((a,b)=>b.day.localeCompare(a.day)).map(r=>`<article>
       <div class="bk-line"><h3>${esc(r.note||(r.cents>0?'Deposit':'Withdrawal'))}</h3><b>${r.cents>0?'+':'−'}${fmt(Math.abs(r.cents))}</b></div>
       <div class="bk-line"><small>${dateLabel(r.day)}</small>${button('removeFund','Remove',r.id)}</div></article>`).join('')||'<p>Your first deposit will appear here.</p>'}
   </section>`;
 }
 function fundEntry(withdraw){
   sheet(withdraw?'Record withdrawal':'Record deposit',amount('value','Amount (₹)')+date()+text('note','Note · optional'),'Record',data=>{
     if(!positive(data.value))return 'Enter a positive amount.';
     const value=cents(data.value)*(withdraw?-1:1);
     if(value+balance()<0)return 'This exceeds the amount set aside.';
     return commit({realSavings:[...funds(),{id:uid(),note:data.note.trim(),day:data.day,cents:value}]},reservePage);
   });
 }
 // Spent rewards stay consumed. The rest flows through open wishes in priority order.
 function projection(total){
   const claimed=wishes().filter(w=>w.claimed);
   let pool=total-claimed.reduce((n,w)=>n+w.target,0);
   const pending=wishes().filter(w=>!w.claimed).map(w=>{
     const got=Math.min(w.target,Math.max(0,pool));
     pool-=got;
     return {...w,got,left:w.target-got};
   });
   return {claimed,pending,pool};
 }
 function goalEditor(w){
   const form=sheet(w?'Edit wish':'Make a wish',text('name','What are you wishing for?',w?.name,true)+
     amount('target','Target price (₹)',w?w.target/100:'')+
     '<output></output><p>Discounts count toward wishes in order. You can change the order later.</p>',
     w?'Save changes':'Add to wishlist',data=>{
       if(!data.name.trim()||!positive(data.target))return 'Enter a name and target price.';
       const next={name:data.name.trim(),target:cents(data.target),id:w?.id||uid()};
       return commit({wishes:w?wishes().map(x=>x===w?next:x):[...wishes(),next]},()=>draw('wishes'));
     });
   if(w){
     form.insertAdjacentHTML('beforeend','<button type="button" class="bk-delete">Remove wish</button>');
     form.querySelector('.bk-delete').onclick=()=>confirmChange('Remove wish?',w.name+' will leave the list. Its progress becomes available for other wishes.','Remove wish',
       {wishes:wishes().filter(x=>x!==w)},()=>draw());
   }
   const available=Math.max(0,projection(receiptTotal()).pool);
   if(!w&&available)form.querySelector('output').textContent=fmt(available)+' already available for this wish.';
 }
 function purchaseEditor(existing){
   const available=rows().filter(r=>!r.deal&&r.id);
   const form=sheet(existing?'Edit comparison':'Add purchase',
     (existing?`<p>${esc(existing.name)} · ${dateLabel(existing.due)}</p>`:
     (available.length?select('source','Purchase','<option value="">New expense</option>'+available.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} · ${fmt(cents(x.amount))} · ${dateLabel(x.due)}</option>`).join('')):'')+
     '<fieldset>'+text('name','Purchase name','',true)+text('category','Category · optional')+'<div class="bk-pair">'+date()+select('account','Paid from',accOpts(''))+'</div></fieldset>')+
     '<div class="bk-pair">'+amount('usual','Usual price (₹)',existing?.deal.usual)+amount('paid','Actually paid (₹)',existing?.amount)+'</div>'+
     text('method','How you saved · optional',existing?.deal.method)+
     '<output aria-live="polite"></output><p>'+(existing?.deal.scope==='ledger'?'Saving here moves this comparison into the private book. ':'')+'The ledger shows the usual price. Only the paid amount comes out of the selected account.</p>',
     existing?'Save changes':'Save purchase',data=>{
       const paid=cents(data.paid),usual=cents(data.usual);
       if(!positive(data.paid)||!positive(data.usual)||usual<=paid)return 'Usual price must be higher than what you paid.';
       const id=existing?.id||data.source;
       if(!id&&!data.name.trim())return 'Enter the purchase name.';
       const deal={usual:usual/100,method:data.method.trim(),aside:!!existing?.deal.aside};
       const previous={txns:db.txns,accounts:db.accounts};
       db.accounts=db.accounts.map(a=>({...a}));
       db.txns=[...db.txns];
       if(id){
         const i=db.txns.findIndex(t=>t.id===id);
         const old=db.txns[i];
         const next={...old,amount:paid/100,deal};
         applyTxn(old,-1);applyTxn(next);db.txns[i]=next;
       }else{
         addTxn({note:data.name.trim(),amount:paid/100,at:fromIso(data.day),cat:data.category.trim(),accountId:data.account,type:'out',deal});
       }
       if(save()===false){Object.assign(db,previous);return 'Could not save. Check device storage.'}
       dismiss();draw('wishes');scrollTo(0,0);
     });
   const f=form.elements;
   // A linked cinema visit has its own payment record. Keep its posted amount intact.
   if(existing?.visitId)f.paid.readOnly=true;
   function preview(){
     const diff=cents(f.usual.value)-cents(f.paid.value);
     const base=receiptTotal()-(existing?gap(existing):0);
     const first=projection(base).pending.find(w=>w.left);
     const remaining=first&&projection(base+diff).pending.find(w=>w.id===first.id).left;
     form.querySelector('output').textContent=diff>0&&positive(f.paid.value)?
       fmt(diff)+' in virtual savings'+(first&&first.left>remaining?' · '+first.name+(remaining?' has '+fmt(remaining)+' to go':' is ready!'):''):'';
   }
   if(f.source)f.source.onchange=()=>{
     const row=available.find(t=>t.id===f.source.value);
     const group=form.querySelector('fieldset');
     group.hidden=group.disabled=!!row;
     f.paid.value=row?.amount??'';f.paid.readOnly=!!row?.visitId;f.usual.value='';
     preview();
   };
   form.addEventListener('input',preview);preview();
 }
 const hills=`<svg class="bk-hills" viewBox="0 0 360 104" fill="none" aria-hidden="true">
   <circle cx="250" cy="48" r="38" fill="#ef9254"/>
   <path d="M0 76Q48 50 105 64T195 62Q246 41 304 55T360 55V104H0" fill="var(--paper)"/>
   <g stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 76Q48 50 105 64T195 62Q246 41 304 55T360 55M0 90Q90 58 173 78T360 76M64 100Q146 73 225 68T360 88"/>
    <path d="M99 104C120 84 234 91 193 76S225 62 270 53C191 71 171 61 204 77S166 91 151 104" fill="var(--surface)"/>
    <path d="M272 52V19l23 7-23 7" fill="var(--accent)"/>
    <path d="M135 24q7-2 11 5 4-8 12-9m7 15q6-1 9 4 2-6 9-7M116 38q5 0 7 4 1-5 8-6"/>
    <g fill="currentColor">${[[39,75,28],[48,73,43],[58,71,23],[302,69,25],[310,72,39],[323,75,21]].map(([x,y,h])=>`<path d="M${x} ${y}v-7q-7 0 0 -${h}q7 ${h} 0 ${h}"/>`).join('')}</g>
    ${Array.from({length:17},(_,i)=>`<path opacity=".45" d="M${i*5} ${96-i*.9}l9 -6M${243+i*7} ${79+i*.8}l14 7"/>`).join('')}
   </g>
 </svg>`;
 function wishCard(w,i){
   const percent=Math.round(w.got/w.target*1000)/10;
   return `<article class="bk-wish ${!i?'bk-hero':''}">
     <div class="bk-line"><div class="eyebrow">${!w.left?'Ready to celebrate':!i?'First wish':'Wish '+(i+1)}</div>${button('editWish','Edit',w.id)}</div>
     <h2>${esc(w.name)}</h2>
     <div class="bk-line"><span>${fmt(w.got)} of ${fmt(w.target)}</span><b>${percent}%</b></div>
     <progress value="${w.got}" max="${w.target}" aria-label="Wishlist progress"></progress>
     <div class="bk-line"><b>${w.left?fmt(w.left)+' to go':'You made it.'}</b>
      ${!w.left?button('claim','I bought it',w.id,'btn'):i?button('first','Move to front',w.id):''}</div>
     ${i===0?hills:''}
   </article>`;
 }
 function history(wins,receipt){
   const groups=new Map();
   for(const row of wins){
     const month=row.due.slice(0,7);
     if(!groups.has(month))groups.set(month,[]);
     groups.get(month).push(row);
   }
   return [...groups].map(([month,items])=>{
     const label=new Date(month+'-01T12:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
     const paid=items.reduce((n,t)=>n+cents(t.amount),0);
     const saved=items.reduce((n,t)=>n+gap(t),0);
     return `<section class="bk-month"><div class="bk-line"><h3>${label}</h3><b>${fmt(saved)} saved</b></div>
       <small>${fmt(paid+saved)} in books · ${fmt(paid)} paid</small>${items.map(receipt).join('')}</section>`;
   }).join('');
 }
 function draw(next=tab){
   if(!unlocked||disposed)return;
   tab=next;
   const total=receiptTotal(),{pending,claimed,pool}=projection(total);
   const wins=rows().filter(t=>gap(t)>0);
   const receipt=t=>`<article class="bk-ticket">
     <div class="bk-line"><small>${dateLabel(t.due)} · ${esc(t.cat||t.category||'Expense')}</small><b>+${fmt(gap(t))}</b></div>
     <h3>${esc(t.name)}</h3>
     <p>${cash(t.deal.usual)} in books · ${cash(t.amount)} paid · ${Math.round(gap(t)/cents(t.deal.usual)*1000)/10}% off</p>
     ${t.deal.method?`<p>${esc(t.deal.method)}</p>`:''}
     ${t.deal.aside?'<small>Previously marked set aside · Excluded from real savings</small>':''}
     <div class="bk-line">${button('unlink','Remove comparison',t.id)}${button('editReceipt','Edit',t.id)}</div>
   </article>`;
   main.innerHTML=`<section class="bk private-book fade">
     <div class="bk-line"><div class="eyebrow">Private · Virtual only</div>${button('lock','Lock ↗','','btn outline')}</div>
     <h1>Quiet savings.</h1>
     <div class="bk-line bk-stat"><div><strong class="bk-num">${fmt(total)}</strong><small>${wins.length} discount${wins.length===1?'':'s'} · All time</small></div>${button('purchase','+ Purchase','','btn')}</div>
     <div class="bk-tabs">${button('wishes','Wishlist','',tab==='wishes'?'current':'')}${button('receipts','Purchases','',tab==='receipts'?'current':'')}</div>
     ${pool<0?`<p>Past rewards exceed current savings by ${fmt(-pool)}. New discounts cover that first.</p>`:''}
     ${tab==='wishes'?`
       ${pending.length?pending.map(wishCard).join(''):`<div class="bk-hero bk-empty"><h2>What’s on your mind?</h2><p>Give your next great deal a destination.</p>${hills}</div>`}
       ${pool>0?`<p class="bk-free">${fmt(pool)} available for another wish</p>`:''}
       ${button('wish','+ Add wish','','btn outline bk-wide')}
       <p>Discounts fill your wishlist from the top down. Progress is virtual. Check your actual balance before buying.</p>
       ${claimed.length?'<h2>Celebrated.</h2>'+claimed.map(w=>`<article><h3>${esc(w.name)}</h3><div class="bk-line">${fmt(w.target)} used ${button('restore','Reopen',w.id)}</div></article>`).join(''):''}
       `:history(wins,receipt)||'<p>Use + Purchase to record a new discount or compare an existing ledger entry.</p>'}
     ${button('pin','Change PIN')}
   </section>`;
 }
 function handle(e){
   const el=e.target.closest('[data-book]');
   if(!el)return;
   const {book:op,id}=el.dataset;
   if(reserve){
     if(op==='deposit'||op==='withdraw')fundEntry(op==='withdraw');
     if(op==='removeFund'){
       const r=funds().find(x=>x.id===id);
       if(balance()-r.cents<0)return sheet('Deposit in use','<p>Remove the associated withdrawals first.</p>','Got it',dismiss);
       confirmChange('Remove entry?',fmt(Math.abs(r.cents))+' · '+dateLabel(r.day),'Remove',{realSavings:funds().filter(x=>x!==r)},reservePage);
     }
     return;
   }
   if(!unlocked)return;
   const goal=wishes().find(w=>w.id===id);
   const receipt=rows().find(x=>x.id===id);
   const reorder=next=>commit({wishes:next},()=>{draw();scrollTo(0,0)});
   switch(op){
     case 'lock':lock();break;
     case 'pin':requestPin(true);break;
     case 'wishes':case 'receipts':draw(op);break;
     case 'wish':goalEditor();break;
     case 'editWish':goalEditor(goal);break;
     case 'purchase':purchaseEditor();break;
     case 'editReceipt':purchaseEditor(receipt);break;
     case 'first':reorder([goal,...wishes().filter(w=>w!==goal)]);break;
     case 'claim':
       if(projection(receiptTotal()).pending.find(w=>w.id===id)?.left!==0)return;
       confirmChange('Celebrate this wish?',fmt(goal.target)+' of virtual progress will be used. Record the actual purchase separately in Money.','Celebrate',
         {wishes:wishes().map(w=>w===goal?{...w,claimed:true}:w)},()=>draw());
       break;
     case 'restore':reorder(wishes().map(w=>w===goal?{...w,claimed:false}:w));break;
     case 'unlink':
       confirmChange('Remove comparison?','The ledger will show '+cash(receipt.amount)+' and wishlist progress will decrease by '+fmt(gap(receipt))+'.','Remove comparison',
         {txns:db.txns.map(t=>{if(t.id!==id)return t;const {deal,...rest}=t;return rest})},()=>draw());
       break;
   }
 }
 on(main,'click',handle);
 if(reserve)reservePage();else bindEntrance();
};
