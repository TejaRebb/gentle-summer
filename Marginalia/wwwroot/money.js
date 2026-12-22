// Monthly ledger. Calculate in minor units, post in the account model's original units.
window.mountMoney = function(ctx, route) {
  'use strict';
  const {main,db,uid,esc,cash,today,fromIso,monthName,shortDate,ledgerRows,addTxn,
    applyTxn,removeTxn,save,render,accOpts,accName,accById,cur,toast}=ctx;
  const cents=n=>Math.round(Number(n)*100);
  const fmt=n=>esc(cash(n/100));
  const valid=n=>Number.isSafeInteger(cents(n)) && cents(n)>0;
  const key=s=>String(s||'').trim().toLowerCase();
  const current=today().slice(0,7);
  const month=/^[1-9]\d{3}-(0[1-9]|1[012])$/.test(route)?route:current;
  const date=month===current?today():month+'-01';
  const shift=n=>{
    const d=new Date(month+'-01T00:00Z');
    d.setUTCMonth(d.getUTCMonth()+n);
    return '#/money/'+d.toISOString().slice(0,7);
  };
  const paths={
    minus:'M5 12h14',
    transfer:'M3 7h17l-4-4m5 14H4l4 4',plus:'M12 5v14M5 12h14',
    close:'M6 6l12 12M6 18 18 6',next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',
    search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
    wallet:'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v13a2 2 0 0 0 2 2h15V8m1 5h-5v4h5z',
    savings:'M8 6h6l4-3 1 5 3 3v5h-3l-1 4h-3l-1-2H9l-1 2H5l-1-5C1 11 4 7 8 6Zm0 3h5m4 2v.3M3 12l-2-2',
    shop:'M5 8h14l2 13H3L5 8Zm4 2V6a3 3 0 1 1 6 0v4',
    food:'M4 3v6q3 4 6 0V3M7 3v18M19 3q-5 2-5 11h5M19 3v18',
    travel:'M3 16V7q0-4 4-4h10q4 0 4 4v9q0 3-3 3H6q-3 0-3-3Zm0-5h18M6 19v2m12-2v2M7 15h1m8 0h1',
    home:'m2 11 10-9 10 9m-18-1v11h6v-7h4v7h6V10',
    bill:'M5 3h14v18l-4-2-3 2-3-2-4 2V3Zm4 5h6m-6 4h4',
    coffee:'M3 8h14v6q0 5-5 5H8q-5 0-5-5Zm14 1q8-1 3 5h-3M7 3v2m5-2v2',
    tag:'M3 4h9l9 9-8 8-10-10zM8 8h.2'
  };
  const icon=name=>`<svg class="m-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const categories=[
    ['Food','food',/restaurant|lunch|dinner|breakfast|pizza|swiggy|zomato|dining|food|meal|snack|coffee|tea\b|cafe/],
    ['Groceries','shop',/supermarket|grocer|bigbasket|blinkit|zepto/],
    ['Transport','travel',/uber|ola\b|metro|bus\b|train|fuel|petrol|taxi|cab\b|transport/],
    ['Shopping','shop',/amazon|flipkart|shopping|clothes|shoes/],
    ['Housing','home',/rent|housing|mortgage/],
    ['Bills','bill',/bill|electric|internet|wifi|recharge|utility|utilities/],
    ['Entertainment','tag',/movie|netflix|cinema|spotify|entertainment/],
    ['Travel','travel',/flight|hotel|travel/],['Health','bill',/pharmacy|hospital|doctor|health/]
  ];
  const pattern=name=>categories.find(([, ,re])=>re.test(key(name)));
  const picture=t=>t.kind==='Income'?'plus':t.kind==='Transfer'?'transfer':
    /coffee|cafe|tea\b/.test(key(t.name))?'coffee':pattern(t.category)?.[1]||pattern(t.name)?.[1]||'bill';
  // Older comparisons are private. Only deliberately public comparisons can show paid amounts.
  const tx=ledgerRows().filter(t=>t.due.slice(0,7)===month).reverse().sort((a,b)=>b.due.localeCompare(a.due)).map(t=>{
    const compared=t.kind==='Expense' && cents(t.deal?.usual)>cents(t.amount);
    const masked=compared && t.deal.scope!=='ledger';
    return {...t,category:t.category?.trim()||'Uncategorized',masked,
      value:cents(masked?t.deal.usual:t.amount),discount:compared&&!masked?cents(t.deal.usual)-cents(t.amount):0};
  });
  const total=kind=>tx.reduce((n,t)=>n+(t.kind===kind?t.value:0),0);
  const income=total('Income'),spent=total('Expense'),net=income-spent;
  const saved=tx.reduce((n,t)=>n+t.discount,0);
  const wideTotals=[income,spent,saved].some(amount=>cash(amount/100).length>10);
  const groups=new Map();
  for(const t of tx)if(t.kind==='Expense'){
    const k=key(t.category), item=groups.get(k)||{name:t.category,value:0};
    item.value+=t.value;
    groups.set(k,item);
  }
  const sorted=[...groups.values()].sort((a,b)=>b.value-a.value);
  const recurring=Object.entries(db.budgets||{}).filter(([,v])=>typeof v==='number');
  const monthly=(db.budgets?.envelopes||[]).filter(b=>b.month===month);
  const limits=new Map(recurring.map(([name,amount])=>[key(name),{name,amount,recurring:true}]));
  for(const b of monthly)limits.set(key(b.name),b);
  const budget=limits.get('')?.amount;
  const limit=budget?cents(budget):[...limits.values()].reduce((n,b)=>n+cents(b.amount),0);
  const used=budget?spent:[...limits.keys()].reduce((n,k)=>n+(groups.get(k)?.value||0),0);
  const reserve=(db.realSavings||[]).reduce((n,r)=>n+r.cents,0);
  const daily=[0];
  const days=new Date(+month.slice(0,4),+month.slice(5),0).getDate();
  const last=month===current?tx.reduce((n,t)=>Math.max(n,+t.due.slice(-2)),+today().slice(-2)):days;
  const dayLabel=i=>shortDate(fromIso(month+'-'+String(i).padStart(2,'0')));
  for(let i=1;i<=last;i++)daily.push(0);
  for(const t of tx)daily[+t.due.slice(-2)]+=t.kind==='Income'?t.value:t.kind==='Expense'?-t.value:0;
  for(let i=1;i<=last;i++)daily[i]+=daily[i-1];
  const high=Math.max(...daily),low=Math.min(...daily);
  const y=i=>high===low?54:90-77*(daily[i]-low)/(high-low);
  const x=i=>100*i/last;

  function chart(){
    let line='M0 '+y(0);
    for(let i=1;i<=last;i++){
      const mid=4*(x(i)+x(i-1))/2;
      line+=` C${mid} ${y(i-1)} ${mid} ${y(i)} ${4*x(i)} ${y(i)}`;
    }
    const intervals=Math.min(5,last);
    const ticks=Array.from({length:intervals+1},(_,i)=>Math.round(last*i/intervals));
    return `<div class="m-chart">
      <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
       <path d="M0 13H400 M0 51.5H400 M0 90H400" stroke="var(--rule)" stroke-dasharray="2 5" fill="none"/>
       <path d="M0 ${y(0)}H400" stroke="var(--muted)" opacity=".35" stroke-dasharray="2 4"/>
       <path d="${line}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>
      <i class="m-guide"></i><i class="m-point"></i><output hidden></output>
      <input type="range" min="0" max="${last}" value="${last}" aria-label="Daily balance">
      <div class="m-axis">${ticks.map(i=>`<span>${i?dayLabel(i):'Start'}</span>`).join('')}</div>
    </div>`;
  }
  function categoryRow({name,value},index){
    return `<span class="spending-item"${index==null?'':` data-rank="${index+1}"`}><span>${esc(name)}</span><b>${fmt(value)}</b></span>`;
  }
  function spendingSummary(){
    if(!spent)return '<span class="m-empty-insight">No expenses yet</span>';
    const top=sorted.slice(0,3);
    // Keep the unlisted share visible on the track, without inventing an extra category.
    return `<span class="spending-bar" aria-hidden="true">
      ${top.map(t=>`<i style="width:${100*t.value/spent}%"></i>`).join('')}
    </span>${top.map(categoryRow).join('')}`;
  }
  function budgetSummary(){
    if(!limit)return `<span class="m-empty-insight m-set-limit">${icon('plus')}Set a budget</span>`;
    const percent=100*used/limit;
    const over=used>limit;
    const text=percent>999?'999%+':Math.round(percent)+'%';
    return `<span class="m-budget-bar${over?' m-out':''}" aria-hidden="true"><i style="width:${Math.min(100,percent)}%"></i></span>
      <span class="m-budget-row">Limit <b>${fmt(limit)}</b></span>
      <span class="m-budget-row m-budget-used">Used <b>${text}</b></span>
      <span class="m-budget-row${over?' m-out':''}">${over?'Over':'Left'} <b>${fmt(Math.abs(limit-used))}</b></span>`;
  }
  const jump=(href,graphic,label,sub,cls='')=>`<a class="${cls}" href="#/${href}">${icon(graphic)}<span>${label}<small>${sub}</small></span>${icon('next')}</a>`;
  main.innerHTML=`<div class="money-page fade">
    <header class="page">
      <div class="money-toolbar"><h1>Money</h1>
        <nav class="month-switch" aria-label="Ledger month">
          <a aria-label="Previous month" href="${shift(-1)}">${icon('prev')}</a>
          ${month===current?`<b>${monthName(fromIso(date))}</b>`:`<a href="#/money" class="reset-month" aria-label="Back to this month" title="Back to this month">${monthName(fromIso(date))} ↺</a>`}
          <a aria-label="Next month" href="${shift(1)}">${icon('next')}</a>
        </nav>
      </div>
      <section class="money-card flow">
        <div class="flow-top"><div><span>Monthly balance</span>
          <div class="m-net"><strong>${fmt(net)}</strong>${income&&net>0?`<small>${Math.round(net*100/income)}% kept</small>`:''}</div></div>
          <div class="m-quick" role="group" aria-label="Add transaction">
            <button data-new="Expense" aria-label="Add expense" aria-haspopup="dialog">${icon('minus')}Expense</button>
            <button data-new="Income" aria-label="Add income" aria-haspopup="dialog">${icon('plus')}Income</button>
          </div>
        </div>
        ${chart()}
        <div class="flow-rows${wideTotals?' m-wide':''}"><div>Income<b class="m-in">${fmt(income)}</b></div><div>Spent<b class="m-out">${fmt(spent)}</b></div><div>Discounts<b>${fmt(saved)}</b></div></div>
      </section>
    </header>
    <aside class="m-insights">
      <button class="money-card breakdown" data-panel="categories" aria-haspopup="dialog">
        <span class="m-heading">Spending ${icon('next')}</span>${spendingSummary()}
      </button>
      <button class="money-card m-budget" data-panel="budget" aria-haspopup="dialog">
        <span class="m-heading">${budget||!limit?'Budget':'Budgets'} ${icon('next')}</span>${budgetSummary()}
      </button>
    </aside>
    <section class="money-card txn-list">
      <div class="m-list-head"><h2>Transactions</h2>
       <button class="m-search" aria-label="Search transactions" aria-expanded="false">${icon('search')}</button>
       <button data-new="Transfer" aria-label="Add transfer" title="Transfer">${icon('transfer')}</button>
       <button data-new="Expense" class="m-add" aria-label="Add transaction">${icon('plus')} Add</button>
      </div>
      <div class="m-filters" hidden><input type="search" placeholder="Name, category or account" aria-label="Search this month">
       <select class="pk-native" aria-label="Filter by type"><option value="">All types</option><option>Expense</option><option>Income</option><option>Transfer</option></select></div>
      <div class="m-columns" aria-hidden="true"><span>Transaction</span><span>Category</span><span>Account</span><span>Date</span><span>Amount</span></div>
      <div class="m-results"></div>
    </section>
    <nav class="money-card money-links" aria-label="Finance">
      ${jump('accounts','wallet','Net worth',db.accounts.length?db.accounts.length+(db.accounts.length===1?' account':' accounts'):'Add account')}
      ${jump('money/reserve','savings','Real savings',fmt(reserve),'reserve-link')}
    </nav>
    <dialog class="money-sheet" aria-labelledby="m-title"></dialog>
  </div>`;
  const root=main.querySelector('.money-page');
  const $=s=>root.querySelector(s);
  const sheet=$('.money-sheet');
  const show=(title,html)=>{
    sheet.innerHTML=`<div class="m-title"><h2 id="m-title">${title}</h2><button aria-label="Close">${icon('close')}</button></div>`+html;
    $('.m-title button').onclick=()=>sheet.close();
    if(!sheet.open)sheet.showModal();
    const head=$('.m-title');
    let drag;
    head.onpointerdown=e=>{
      if(!e.isPrimary||e.target.closest('button'))return;
      drag=e.clientY;
      head.setPointerCapture(e.pointerId);
    };
    head.onpointerup=e=>{
      if(drag!=null&&e.clientY-drag>55)sheet.close();
      drag=null;
    };
    head.onpointercancel=()=>{drag=null};
    sheet.scrollTop=0;
  };
  sheet.onclick=e=>{
    if(e.target!==sheet)return;
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
  };
  sheet.onclose=()=>{if(!sheet.open)sheet.replaceChildren()};
  const slider=$('.m-chart input');
  function cursor(active){
    const i=active?+slider.value:last;
    const label=(i?dayLabel(i):'Opening')+' · '+cash(daily[i]/100);
    slider.setAttribute('aria-valuetext',label);
    $('.m-chart').style.setProperty('--day',x(i)+'%');
    $('.m-chart').style.setProperty('--value',y(i)+'%');
    const hint=$('.m-chart output');
    hint.textContent=label;
    hint.hidden=!active;
    hint.style.top=y(i)<50?'60%':'0';
  }
  slider.oninput=slider.onfocus=()=>cursor(true);
  slider.onblur=()=>{slider.value=last;cursor(false)};
  cursor(false);

  const filters=$('.m-filters'), query=$('.m-filters input'), type=$('.m-filters select');
  const account=t=>t.kind==='Transfer'?accName(t.from)+' → '+accName(t.to):accById(t.accountId)?.name;
  let expanded=false,group='';
  function rows(){
    const result=tx.filter(t=>(!group||key(t.category)===group) && (!type.value||type.value===t.kind) &&
      key([t.name,t.category,account(t),t.kind,t.value/100].join(' ')).includes(key(query.value)));
    const visible=expanded?result:result.slice(0,4);
    $('.m-columns').hidden=!visible.length;
    $('.m-results').innerHTML=visible.map((t,i)=>{
      const meta=[shortDate(fromIso(t.due)),t.kind==='Transfer'?null:t.category,account(t)].filter(Boolean).join(' · ');
      const sign=t.kind==='Income'?'+':t.kind==='Expense'?'−':'';
      return `<button class="row" data-row="${i}">
        <i class="m-glyph">${icon(picture(t))}</i>
        <span><b>${esc(t.name||t.category)}</b><small>${esc(meta)}</small></span>
        <span class="m-cell">${esc(t.category)}</span><span class="m-cell">${esc(account(t)||'—')}</span>
        <span class="m-cell">${shortDate(fromIso(t.due))}</span>
        <span class="txn-value ${t.kind==='Income'?'m-in':''}"><b><span>${sign}</span><span>${fmt(t.value)}</span></b>
        ${t.discount?`<small class="m-in">Saved ${fmt(t.discount)}</small>`:''}</span>
      </button>`;
    }).join('')+(result.length>4?`<button class="m-more">${expanded?'Show fewer':'View all '+result.length+' transactions'}</button>`:'')+
    (result.length?'':tx.length?'<p>No matching transactions.</p>':'<button class="m-first" data-new="Expense">'+icon('plus')+' Log your first expense</button>');
    for(const b of root.querySelectorAll('[data-row]'))b.onclick=()=>editor(visible[b.dataset.row]);
    if($('.m-more'))$('.m-more').onclick=()=>{expanded=!expanded;rows()};
  }
  function search(open,category=''){
    group=key(category);
    filters.hidden=!open;
    $('.m-search').setAttribute('aria-expanded',String(open));
    query.value=category;type.value=category?'Expense':'';
    expanded=open;
    rows();
    if(open&&!category)query.focus({preventScroll:true});
  }
  query.oninput=type.onchange=()=>{group='';rows()};
  $('.m-search').onclick=()=>search(filters.hidden);
  rows();
  root.addEventListener('click',e=>{
    const trigger=e.target.closest('[data-new]');
    if(trigger)editor(null,trigger.dataset.new);
  });
  $('[data-panel=categories]').onclick=()=>{
    show('Spending by category',sorted.length?sorted.map((item,i)=>
      `<button class="m-category" data-group="${i}"><span class="m-detail">${categoryRow(item)}<span class="spending-bar" aria-hidden="true"><i style="width:${100*item.value/(spent||1)}%"></i></span></span>${icon('next')}</button>`).join(''):
      '<p>Add an expense to start tracking spending by category.</p><button class="m-save" data-new="Expense">Add expense</button>');
    for(const b of sheet.querySelectorAll('[data-group]'))b.onclick=()=>{
      sheet.close();search(true,sorted[b.dataset.group].name);filters.scrollIntoView({block:'nearest'});
    };
  };
  const known=[...new Set([...tx.map(t=>t.category),...[...limits.values()].map(b=>b.name),...categories.map(c=>c[0])].filter(Boolean))];
  function suggestions(values){
    return '<datalist id="m-cats">'+values.map(c=>`<option value="${esc(c)}"></option>`).join('')+'</datalist>';
  }
  function amount(name,caption,value=''){
    return `<label>${caption} (${esc(cur())})<input type="number" name="${name}" inputmode="decimal" min="0.01" step="0.01" required placeholder="0.00" value="${esc(value)}"></label>`;
  }
  function error(text){
    const el=$('.money-sheet [role=alert]');
    el.hidden=false;el.textContent=text;
    el.scrollIntoView({block:'nearest'});
  }
  const alert='<p hidden role="alert"></p>';
  function saveLimits(next){
    const prior=db.budgets;
    db.budgets={...prior,envelopes:next};
    if(save()===false){db.budgets=prior;error('Save failed. Check device storage and try again.');return}
    sheet.close();render();
  }
  function budgetPanel(item){
    const except=name=>(db.budgets?.envelopes||[]).filter(b=>b.month!==month||key(b.name)!==key(name));
    show('Budget · '+monthName(fromIso(date)),`
      <form class="m-limit" autocomplete="off">
        <div class="m-pair"><label>Category<input name="category" list="m-cats" placeholder="All spending" value="${esc(item?.name)}" ${item?'readonly':''}></label>
        ${amount('amount','Limit',item?.amount)}</div>
        ${suggestions(known)}
        <p>Leave category blank to set a limit for the whole month.</p>${alert}
        <div class="m-actions">${item&&!item.recurring?'<button type="button" class="m-remove">Remove</button>':''}
        <button class="m-save">Save budget</button></div>
      </form>
      ${item?'<button class="m-another">'+icon('plus')+' Add another budget</button>':''}
      ${[...limits.values()].map((b,i)=>{
        const n=b.name?groups.get(key(b.name))?.value||0:spent;
        return `<button class="m-limit-row" data-limit="${i}"><span>${esc(b.name||'All spending')}${b.recurring?' · Recurring':''}</span>
         <b class="${n>cents(b.amount)?'m-out':''}">${fmt(n)} / ${fmt(cents(b.amount))}</b>${icon('next')}</button>`;
      }).join('')}`);
    $('.m-limit').onsubmit=e=>{
      e.preventDefault();
      const f=e.target.elements,name=f.category.value.trim();
      if(!valid(f.amount.value))return error('Enter a positive limit.');
      saveLimits(except(name).concat({month,name,amount:cents(f.amount.value)/100}));
    };
    if($('.m-remove'))$('.m-remove').onclick=()=>saveLimits(except(item.name));
    if($('.m-another'))$('.m-another').onclick=()=>budgetPanel();
    for(const b of sheet.querySelectorAll('[data-limit]'))b.onclick=()=>budgetPanel([...limits.values()][b.dataset.limit]);
  }
  $('[data-panel=budget]').onclick=()=>budgetPanel(limits.get(''));

  // Post once, with reversals for edits. A rejected browser write restores every affected collection.
  function persist(change){
    const previous={txns:db.txns,accounts:db.accounts,visits:db.visits,settings:db.settings};
    db.txns=[...db.txns];
    db.accounts=db.accounts.map(a=>({...a}));
    db.visits=db.visits?.map(v=>({...v}));
    db.settings={...db.settings};
    try{
      change();
      if(save()!==false)return true;
    }catch(err){Object.assign(db,previous);throw err}
    Object.assign(db,previous);
    if(sheet.open)error('Save failed. Check device storage and try again.');
    return false;
  }
  function erase(t){
    const visit=db.visits?.find(v=>v.id===t.visitId&&t.visitId);
    if(!persist(()=>{
      removeTxn(t);
      if(visit)db.visits=db.visits.filter(v=>v.id!==visit.id);
    }))return;
    sheet.close();render();
    toast('Transaction removed',t.note||t.name,[{label:'Undo',fn:()=>{
      if(!ctx.isCurrent()||db.txns.some(x=>x.id===t.id))return;
      if(persist(()=>{addTxn(t);if(visit)(db.visits??=[]).push(visit)}))render();
    }}],6000);
  }
  function editor(row,kind=row?.kind||'Expense'){
    const old=row&&db.txns.find(t=>t.id===row.id);
    if(row&&!old)return;
    const remove=old?'<button class="m-remove" type="button">Delete</button>':'';
    if(row?.masked){
      show('Transaction',`<p>${esc(row.name)} · ${fmt(row.value)} · ${shortDate(fromIso(row.due))}</p>
       <p>This entry is managed in its original book.</p>${alert}${remove}`);
      $('.m-remove').onclick=()=>erase(old);
      return;
    }
    const kinds=['Expense','Income','Transfer'];
    const opts=(name,label,id,none)=>`<label>${label}<select class="pk-native" name="${name}">${accOpts(id||'',()=>true,none)}</select></label>`;
    const preferred=db.settings.lastAcc;
    const source=old?old.accountId:preferred===''||accById(preferred)?preferred:db.accounts.find(a=>['bank','cash','savings'].includes(a.type))?.id;
    show(old?'Edit transaction':'Add transaction',`
      <form id="txnForm" autocomplete="off">
        <div class="m-types">${kinds.map(k=>`<label><input type="radio" name="kind" value="${k}" ${kind===k?'checked':''}>${k}</label>`).join('')}</div>
        <div class="m-pair">
          ${amount('amount','Amount',old?.amount)}
          <label>Name<input name="name" maxlength="160" value="${esc(row?.name)}" placeholder="What was it for?"></label>
        </div>
        <div class="m-pair">
          <label>Category<input name="category" list="m-cats" placeholder="Choose or type" maxlength="80" value="${esc(old?.cat??old?.category)}"></label>
          <label>Date<input type="date" class="pk-native" name="due" required value="${esc(row?.due||date)}"></label>
        </div>
        ${suggestions(known)}
        <div class="m-pair m-pay">
          ${opts('accountId','Account',source,'No account')}
          <button class="m-compare" type="button" aria-expanded="${!!row?.discount}"></button>
        </div>
        <div class="m-pair m-transfer">${opts('from','From',old?old.from:source,'Outside')}${opts('to','To',old?.to,'Outside')}</div>
        ${!db.accounts.length?'<p class="m-no-account"><a href="#/accounts">Add an account in Net worth →</a></p>':''}
        ${db.cinemas.length?`<label id="cinemaChoice">Cinema<select name="cinema" class="pk-native"><option value="">None</option>${db.cinemas.map(c=>`<option value="${esc(c.id)}" ${old?.cinemaId===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`:''}
        <div class="m-comparison">
          <div class="m-pair">${amount('usual','Usual price',old?.deal?.usual)}
            <label>How you saved<input name="method" placeholder="Coupon, sale…" maxlength="100" value="${esc(old?.deal?.method)}"></label></div>
          <output aria-live="polite"></output>
        </div>
        ${alert}<div class="m-actions">${remove}<button type="submit" class="m-save btn primary"></button></div>
      </form>`);
    const form=$('#txnForm'), f=form.elements, toggle=$('.m-compare');
    let compare=!!row?.discount,manual=!!old;
    const setVisible=(sel,visible)=>{
      const region=$(sel);
      if(!region)return;
      region.hidden=!visible;
      for(const field of region.querySelectorAll('input,select'))field.disabled=!visible;
    };
    function update(){
      kind=f.kind.value;
      const expense=kind==='Expense', transfer=kind==='Transfer';
      setVisible('.m-transfer',transfer);setVisible('.m-pay',!transfer);
      setVisible('.m-no-account',transfer);
      toggle.hidden=!expense;
      toggle.setAttribute('aria-expanded',String(compare));
      toggle.innerHTML=icon(compare?'close':'tag')+(compare?'Remove discount':'Paid less?');
      setVisible('.m-comparison',expense&&compare);
      setVisible('#cinemaChoice',expense&&key(f.category.value)==='entertainment');
      f.name.placeholder=transfer?'Transfer note':expense?'e.g. Coffee':'e.g. Salary';
      f.amount.previousSibling.textContent=(expense?'Paid':transfer?'Amount':'Received')+' ('+cur()+')';
      const gap=cents(f.usual.value)-cents(f.amount.value);
      $('.m-comparison output').textContent=gap>0&&valid(f.amount.value)?
        'Saved '+cash(gap/100)+' · '+Math.round(gap/cents(f.usual.value)*100)+'% off':'Enter the usual price above what you paid.';
      $('.m-actions .m-save').textContent=old?'Save changes':'Add '+kind.toLowerCase();
    }
    function suggest(){
      if(manual)return;
      const prior=f.name.value.trim()&&tx.find(t=>t.kind===f.kind.value&&key(t.name)===key(f.name.value));
      f.category.value=prior?.category||(f.kind.value==='Expense'?pattern(f.name.value)?.[0]:null)||'';
    }
    form.oninput=e=>{
      $('[role=alert]').hidden=true;
      if(e.target===f.category)manual=true;
      if(e.target===f.name||e.target.name==='kind')suggest();
      update();
    };
    toggle.onclick=()=>{$('[role=alert]').hidden=true;compare=!compare;update();if(compare)f.usual.focus()};
    if(old)$('.m-remove').onclick=()=>erase(old);
    update();
    f.amount.focus();f.amount.select();
    form.onsubmit=e=>{
      e.preventDefault();
      const transfer=kind==='Transfer',expense=kind==='Expense';
      const name=f.name.value.trim()||f.category.value.trim()||(transfer?'Transfer':'');
      if(!name)return error('Enter a name or category.');
      if(!valid(f.amount.value))return error('Enter a valid positive amount.');
      if(!/^[1-9]\d{3}-\d\d-\d\d$/.test(f.due.value))return error('Choose a date.');
      if(transfer&&f.from.value===f.to.value)return error('Choose two different accounts. Add an account in Net worth if needed.');
      if(expense&&compare&&(!valid(f.usual.value)||cents(f.usual.value)<=cents(f.amount.value)))return error('Usual price must be higher than the amount paid.');
      const next={...old,id:old?.id||uid(),note:name,cat:f.category.value.trim(),
        at:row?.due===f.due.value&&old.at?old.at:fromIso(f.due.value),
        type:expense?'out':transfer?'xfer':'in',amount:cents(f.amount.value)/100};
      for(const k of ['accountId','from','to','deal','visitId','cinemaId'])delete next[k];
      if(transfer){next.from=f.from.value||null;next.to=f.to.value||null}
      else next.accountId=f.accountId.value;
      if(expense&&compare)next.deal={usual:cents(f.usual.value)/100,method:f.method.value.trim(),scope:'ledger'};
      if(f.cinema&&!f.cinema.disabled&&f.cinema.value){next.cinemaId=f.cinema.value;next.visitId=old?.visitId||uid()}
      if(!persist(()=>{
        if(old){applyTxn(old,-1);applyTxn(next);db.txns[db.txns.indexOf(old)]=next}
        else addTxn(next);
        if(old?.visitId&&!next.visitId)db.visits=(db.visits||[]).filter(v=>v.id!==old.visitId);
        if(next.visitId){
          window.cinemaSyncVisit(db,next);
          db.visits.find(v=>v.id===next.visitId).due=f.due.value;
        }
        if(!transfer&&!old&&db.accounts.length)db.settings.lastAcc=next.accountId;
      }))return;
      sheet.close();
      const target=f.due.value.slice(0,7);
      if(target!==month)location.hash='#/money/'+target;
      else render();
      toast(old?'Transaction updated':'Transaction added',name+' · '+cash(next.amount),[],1800);
    };
  }
};
