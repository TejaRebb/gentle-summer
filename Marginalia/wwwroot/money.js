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
  const top=sorted.slice(0,3);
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

  // The sun, reflection and boat follow the chart cursor above the plot.
  function moneyCoast(){
    const pine=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">
      <path stroke="var(--pine)" stroke-width="1.6" d="M0 0v-12"/>
      <path fill="var(--pine)" d="M0-5Q-9-4-5-25l1 2Q-5-37 0-52 5-44 5-23l1-2Q9-4 0-5"/>
      <path stroke="var(--field)" fill="none" d="M-3-10l3-7-3 2 3-10-2 1 2-12"/></g>`;
    const rays=Array.from({length:42},(_,i)=>
      `<path transform="rotate(${i*360/42})" d="M0 37v${i%3?5:13}"/>`).join('');
    const ripples=Array.from({length:13},(_,i)=>{
      const x=5+Math.round(7*Math.sin(i*1.7))+Math.abs(i-6)*3;
      return `<path d="M${x} ${102+i*5}h${13+i%5*6}m5 0h7m12 0h${15+i%3*6}m5 0h6m9 0h${30-i}"/>`;
    }).join('');
    return `<svg class="m-coast" viewBox="0 0 280 164" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <defs>
        <pattern id="m-etch" width="4" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
          <path stroke="var(--pine)" stroke-width="1" opacity=".62" d="M1 0v5"/>
        </pattern>
      </defs>
      <g class="m-orbit">
        <g class="m-rays" stroke="var(--sun)" stroke-width=".8" opacity=".62">${rays}</g>
        <circle r="33" fill="var(--sun)"/>
        <path class="m-craters" fill="var(--sky)" opacity=".22" d="M-18-11a6 6 0 1 0 12 0 6 6 0 1 0-12 0M8 7a8 8 0 1 0 16 0 8 8 0 1 0-16 0"/>
        <path stroke="var(--sky)" stroke-width="1.6" d="M-38 9h24m-15 4h23m26-26h20m-24 3h14"/>
      </g>
      <path class="m-stars" fill="var(--sun)" d="M45 43l1 5 5 1-5 1-1 5-1-5-5-1 5-1Zm52-29 1 4 4 1-4 1-1 4-1-4-4-1 4-1Zm85 5 1 5 4 1-4 1-1 5-1-5-4-1 4-1Zm75 9 1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM112 60h2v2h-2zM66 26h2v2h-2z"/>
      <g stroke="var(--sea)" stroke-width=".8" opacity=".7">
        <path d="M150 36h40m-22-4h12M242 49h42m-23-5h28"/>
        <path d="M22 92q28-14 53-10l33 4q32-12 55-5l28 8v8H22" fill="var(--mist)" stroke="none"/>
        <path d="M76 87q26-9 60 0t77-7v17H49" fill="var(--sea)" stroke="none"/>
      </g>
      <path class="m-gulls" transform="translate(13 -4)" stroke="var(--pine)" stroke-width="1.9" d="M42 42q8-3 13 3 2-9 10-11m4 19q5-2 9 2 2-6 8-7M74 22q7 0 10 5 3-6 10-7"/>
      <path fill="var(--sky)" d="M18 94h262v70H9z"/>
      <path fill="var(--mist)" d="M25 95h255v69H21l23-6-18-3 49-8-39-3 35-5-38-3 30-10-40-4 24-7-27-6 32-4z"/>
      <path stroke="var(--sea)" stroke-width="1.3" d="M17 94h263M6 98h46m8 0h86"/>
      <g stroke="var(--sea)" opacity=".85">${ripples}</g>
      <path stroke="var(--sun)" stroke-width="2" class="m-glint" d="M-23 98h46m-36 4h23m-31 5h36m-20 4h17m-31 6H7m-14 5h10m-13 7h14"/>
      <g class="m-boat" stroke="var(--pine)" stroke-width="1.3">
        <path d="M67 114V79l-20 35Z" fill="var(--foam)"/>
        <path d="M71 87v26h13Z" fill="#e5834d"/>
        <path d="M43 117h45l-8 6H51Z" fill="var(--pine)"/>
        <path d="M67 79v-6l-10 3h10" fill="#dc5b30" stroke="none"/>
        <path d="M45 126h36m-27 4h16m-6 4h12"/>
      </g>
      <path fill="var(--field)" d="M110 109q19-17 53-19t72-17l45-3v55z"/>
      ${pine(178,94,.58)}${pine(189,93,.84)}${pine(198,91,.46)}
      <g stroke="var(--pine)" stroke-width="1.55">
        <path fill="var(--foam)" d="M208 91l6-53h17l6 53Z"/>
        <path fill="var(--tile)" stroke="none" d="M212 53h21l1 10h-23Zm-3 25h26l1 11h-28Z"/>
        <path fill="url(#m-etch)" stroke="none" d="M214 39h6l-3 48h-9Z"/>
        <path d="M216 44h13m-19-6h25l-4 4h-17z" fill="var(--pine)"/>
        <path d="M211 38v-6h23v6m-19 0V23h15v15m-11-15v15m7-15v15" fill="var(--lamp)"/>
        <path d="M212 23l10-8 11 8z" fill="var(--tile)"/>
        <path d="M222 14v-4m0 37v3m0 16v5" stroke-width="2.5"/>
        <path fill="var(--foam)" d="M227 88V74l11-10 10 10v12h-21m21 0V74h23v12Z"/>
        <path fill="var(--tile)" d="M225 75l13-12h24l11 11h-25l-10-9Z"/>
        <path d="M236 85v-7h4v7m15-7v4m7-4v4" stroke-width="2.3"/>
      </g>
      ${pine(274,85,.98)}${pine(260,91,.39)}
      <path fill="var(--rock)" d="M110 108l53-9 61-17 56 4v78H81l6-7 32-9 21-19 18-5-5-6-32-2Z"/>
      <path fill="url(#m-etch)" d="M110 108l53-9 61-17 56 4v78H81l6-7 32-9 21-19 18-5-5-6-32-2Z"/>
      <path fill="var(--pine)" d="M109 108l70-10-16 6 24 1-35 5 10 5-39-1Zm39 17 29-4-13 8-22 3-16 14-8 1Zm30-12 30-14 32-3-27 8Z"/>
      <path fill="var(--field)" d="M109 108q20-17 70-17c45 0 59-17 101-9v37l-63-18-56-4Z"/>
      <path fill="var(--pine)" d="M110 108q22-17 56-18c34-1 70-15 114-9v6q-36-7-73 4l-22 3-23-1Z"/>
      <path fill="var(--pine)" d="M83 164q49-23 83-26c30-27 69-34 114-39v65Z"/>
      <path fill="var(--field)" d="M103 164q45-24 99-26l-34 9q57-24 112-27v44Z"/>
      <path stroke="var(--sky)" fill="var(--sky)" d="M198 92c91-3 47 6 27 10s-38 11 3 15 14 15-78 47h30c83-33 103-44 53-49s-21-8-3-11c37-6 53-17-32-12Z"/>
      <path stroke="var(--pine)" d="M112 164q17-10 51-16m-37 16q19-11 65-20m-46 17 32-12m27 12 33-19m-18 22q24-19 59-26m-43 26q18-12 44-17m-27 17 28-10" stroke-width="1.8"/>
      ${pine(253,141,1.16)}${pine(269,138,.8)}${pine(242,146,.56)}
    </svg>`;
  }

  function chart(){
    let line='M0 '+y(0);
    for(let i=1;i<=last;i++){
      const mid=4*(x(i)+x(i-1))/2;
      line+=` C${mid} ${y(i-1)} ${mid} ${y(i)} ${4*x(i)} ${y(i)}`;
    }
    const intervals=Math.min(5,last);
    const ticks=Array.from({length:intervals+1},(_,i)=>Math.round(last*i/intervals));
    return `<div class="m-chart${high===low?' m-flat':''}">
      <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
       <defs><pattern id="m-tint" width="5" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
         <path d="M0 0V4" stroke="currentColor" stroke-width="1.6" opacity=".25"/>
       </pattern></defs>
       <path d="${line} V100H0Z" fill="url(#m-tint)"/>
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
  // Each design uses the same two inks as the headland and the setting sun.
  const prints={
    bank:`<path fill="var(--print)" d="M8 22 31 10l23 12Z"/>
      <path fill="var(--surface)" d="M10 22h42v4H10zM9 45h44v4H9zM12 41h38v4H12z"/>
      <path d="M15 26v15m4-15v15m6-15v15m4-15v15m5-15v15m4-15v15m6-15v15m4-15v15"/>
      <circle cx="31" cy="17" r="2" fill="currentColor" stroke="none"/>`,
    sprout:`<path fill="var(--print)" d="M30 26C29 17 16 15 11 16q3 14 19 10Zm0-4C30 12 39 8 48 9c-2 7-7 14-18 13Z"/>
      <path d="M30 32V22l10-9M30 26l-11-6"/>
      <path fill="var(--surface)" d="M13 33v13c0 5 27 5 27 0V33Z"/>
      <ellipse cx="26.5" cy="33" rx="13.5" ry="3.7" fill="var(--print)"/>
      <path d="M13 37q10 5 26 1m-26 4q10 5 26 1"/>
      <circle cx="45" cy="40" r="9" fill="var(--print)"/>
      <path d="M45 36v8m-3-4h6"/>`,
    bag:`<path fill="var(--surface)" d="M16 22h31l3 26H13Z"/>
      <path fill="var(--print)" d="M16 22h7l-1 26h-9Z"/>
      <path d="M28 26V16a7 7 0 0 1 14 0v10M20 22v-6q0-6 7-7h8"/>
      <path d="M28 39q7-5 14 0m-11-4a4 4 0 0 1 8 0" />`,
    envelope:`<path fill="var(--print)" d="M9 24 31 10l22 14v23H9Z"/>
      <path fill="var(--surface)" d="M15 29V17h32v12l-16 9Z"/>
      <path d="M21 22h17m-17 5h10"/>
      <path fill="var(--surface)" d="M9 24l22 14 22-14v23H9Z"/>
      <path d="M9 47l17-12m27 12L36 35"/>`
  };
  const stamp=name=>`<svg class="m-stamp m-${name}" aria-hidden="true" viewBox="0 0 64 56" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="42" cy="22" r="17" fill="var(--print)" opacity=".44" stroke="none"/>
    <path stroke="var(--print)" stroke-width="1.1" d="M2 39h7m-4 4h10m35-4h12m-15 4h11m-8 6h8M3 49h8"/>
    ${prints[name]}
  </svg>`;
  function spendingSummary(){
    if(!spent)return `${stamp('bag')}<span class="m-empty-insight">No expenses yet</span>`;
    // Keep the unlisted share visible on the track, without inventing an extra category.
    return `<span class="spending-bar" aria-hidden="true">
      ${top.map(t=>`<i style="width:${100*t.value/spent}%"></i>`).join('')}
    </span>${top.map(categoryRow).join('')}`;
  }
  function budgetSummary(){
    if(!limit)return `${stamp('envelope')}<span class="m-empty-insight m-set-limit">${icon('plus')}Set a budget</span>`;
    const percent=100*used/limit;
    const over=used>limit;
    const text=percent>999?'999%+':Math.round(percent)+'%';
    return `<span class="m-budget-bar${over?' m-out':''}" aria-hidden="true"><i style="width:${Math.min(100,percent)}%"></i></span>
      <span class="m-budget-row">Limit <b>${fmt(limit)}</b></span>
      <span class="m-budget-row m-budget-used">Used <b>${text}</b></span>
      <span class="m-budget-row${over?' m-out':''}">${over?'Over':'Left'} <b>${fmt(Math.abs(limit-used))}</b></span>`;
  }
  const netLength=cash(net/100).length;
  const jump=(href,graphic,label,sub,cls='')=>`<a class="${cls}" href="#/${href}">${stamp(graphic)}<span>${label}<small>${sub}</small></span>${icon('next')}</a>`;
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
        <div class="flow-top">
          ${moneyCoast()}
          <div class="m-face"><span>Monthly balance</span>
          <div class="m-net" style="--digits:${netLength}"><strong>${fmt(net)}</strong>${income&&net>0?`<small>${Math.round(net*100/income)}% kept</small>`:''}</div>
          <div class="m-quick" role="group" aria-label="Add transaction">
            <button data-new="Expense" aria-label="Add expense" aria-haspopup="dialog">${icon('minus')}Expense</button>
            <button data-new="Income" aria-label="Add income" aria-haspopup="dialog">${icon('plus')}Income</button>
          </div></div>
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
      ${jump('accounts','bank','Net worth',db.accounts.length?db.accounts.length+(db.accounts.length===1?' account':' accounts'):'Add account')}
      ${jump('money/reserve','sprout','Real savings',fmt(reserve),'reserve-link')}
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
    // Opening to the last recorded day, in the illustration's own coordinates.
    const fraction=i/last;
    const sunX=94+57*fraction;
    $('.m-orbit').setAttribute('transform',`translate(${sunX} ${57-17*Math.sin(Math.PI*fraction)})`);
    $('.m-glint').setAttribute('transform',`translate(${sunX} 0)`);
    $('.m-boat').setAttribute('transform',`translate(${-16+31*fraction} 0)`);
    $('.m-chart').style.setProperty('--day',x(i)+'%');
    $('.m-chart').style.setProperty('--value',y(i)+'%');
    const hint=$('.m-chart output');
    hint.textContent=label;
    hint.hidden=!active;
    hint.style.top=y(i)<50?'calc(100% - 24px)':'0';
  }
  slider.oninput=slider.onfocus=()=>cursor(true);
  const resetCursor=()=>{slider.value=last;cursor(false)};
  slider.onblur=slider.onpointercancel=resetCursor;
  slider.onpointerdown=e=>{
    // Touching a range doesn't focus it consistently across mobile browsers.
    if(e.pointerType==='touch')slider.focus({preventScroll:true});
    cursor(true);
  };
  slider.onpointermove=e=>{
    if(e.pointerType!=='mouse'||e.buttons||slider.matches(':focus-visible'))return;
    const box=$('.m-chart').getBoundingClientRect();
    const day=Math.max(0,Math.min(last,Math.round(last*(e.clientX-box.left)/box.width)));
    if(day===slider.valueAsNumber&&!$('.m-chart output').hidden)return;
    slider.value=day;
    cursor(true);
  };
  slider.onpointerleave=e=>{
    if(e.pointerType==='mouse'&&!slider.matches(':focus-visible'))resetCursor();
  };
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
      const rank=t.kind==='Expense'?top.indexOf(groups.get(key(t.category)))+1:0;
      return `<button class="row" data-row="${i}">
        <i class="m-glyph" data-rank="${rank}">${icon(picture(t))}</i>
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
