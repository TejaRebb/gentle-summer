// The small-screen menu uses the same navigation and settings as the sidebar.
(() => {
  const $ = s => document.querySelector(s);
  const toc = $('nav.toc'), shell = $('.shell'), mobile = matchMedia('(max-width:980px)');
  const more = $('#mobileMenu'), install = $('#installHelp'), dock = $('#mobileDock');
  const tabs = [
    ['today','Today','M3 16h18M5 20h14M6 16a6 6 0 0 1 12 0M12 4v2M4 8l1.5 1.5M20 8l-1.5 1.5'],
    ['tasks/all','Tasks','M3 6l2 2 4-5M12 6h9M3 15l2 2 4-5M12 15h9'],
    ['notes','Notes','M5 3h15v18H5zM3 8h4M3 16h4M10 8h6M10 12h5'],
    ['money','Money','M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12q0 2 2 2h15V8M21 12h-5a2 2 0 0 0 0 4h5z'],
    ['','More','M4 6h16M4 12h16M4 18h16']
  ];
  for(const [path,name,d] of tabs){
    const item=document.createElement(path?'a':'button');
    if(path)item.href='#/'+path;
    else {
      item.setAttribute('aria-haspopup','dialog');
      item.onclick=()=>{more.append(toc);more.showModal();more.scrollTop=0};
    }
    item.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${name}`;
    dock.append(item);
  }
  // The same icons appear on the dock and the section sheet.
  const paths = {
    ...Object.fromEntries(tabs.map(([path,,d])=>[path.split('/')[0],d])),
    accounts:'M3 9l9-6 9 6H3M5 12v6m5-6v6m4-6v6m5-6v6M3 21h18',
    subs:'M4 8a9 9 0 1 1 0 8M4 3v5h5M12 7v5l3 2',
    assets:'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9',
    coupons:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM14 5v2m0 4v2m0 4v2',
    vouchers:'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C0 8 7-4 12 8c12 0 5-12 0 0',
    referrals:'M19 7a8 8 0 1 0 1 9M13 8h8V2M6 15l5-5 3 3 7-6',
    plate:'M8 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0M3 3v7h2V3M4 10v11',
    notebooks:'M3 4h4v16H3zM9 4h4v16H9zM15 5l4-1 3 15-4 1z',
    calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5h2',
    watch:'M4 4h16v16H4zM10 9l5 3-5 3z',
    watched:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
    cinemas:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m-4 6h4M17 9h4m-4 6h4',
    restaurants:'M4 3v7q3 4 6 0V3M7 3v18M19 3q-5 2-5 11h5M19 3v18',
    grocery:'M2 5h3l2 11h12l2-8H6M9 20h.2M17 20h.2',
    travel:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
    apps:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    vault:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
  };
  for(const a of toc.querySelectorAll('a[data-view]')){
    const path=paths[a.dataset.view];
    if(path)a.insertAdjacentHTML('afterbegin',`<svg class="section-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`);
  }

  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const motion=()=>mobile.matches&&!reduced.matches;
  const ease='cubic-bezier(.2,0,0,1)';
  const main=$('#main');
  let previous;
  function sync(){
    const route=location.hash.split('/')[1]||'today';
    const match=tabs.findIndex(([path])=>path.split('/')[0]===route);
    const index=match<0?4:match;
    dock.style.setProperty('--tab',index);
    Array.from(dock.children).forEach((el,i)=>{
      if(i===index)el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    });
    if(more.open)more.close();
    if(previous!==undefined&&motion()&&main.firstElementChild){
      const shift=Math.sign(index-previous);
      main.firstElementChild.animate([
        {opacity:.45,transform:`translate(${shift*14}px,${shift?0:5}px)`},
        {opacity:1,transform:'none'}
      ],{duration:215,easing:ease});
    }
    previous=index;
  }
  addEventListener('hashchange',sync);sync();

  // Draw a clipped wave in the top layer so it never changes the control's contents.
  const controls='button,a[href],summary,[role=button],.check,.w-f,.cal-ev';
  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!motion())return;
    const target=e.target.closest(controls);
    if(!target||target.matches(':disabled,[aria-disabled=true]'))return;
    const r=target.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const clip=document.createElement('span');
    const wave=document.createElement('i');
    clip.className='touch-wave';
    clip.ariaHidden='true';
    const x=e.clientX-r.left,y=e.clientY-r.top;
    const size=2*Math.hypot(Math.max(x,r.width-x),Math.max(y,r.height-y));
    const style=getComputedStyle(target);
    Object.assign(clip.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',
      borderRadius:style.borderRadius==='0px'?'12px':style.borderRadius,color:style.color});
    Object.assign(wave.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
    clip.append(wave);
    (target.closest('dialog')||document.body).append(clip);
    const anim=wave.animate([{scale:0,opacity:.21},{opacity:.12,offset:.55},{scale:1,opacity:0}],{duration:365,easing:'ease-out'});
    const remove=()=>clip.remove();
    anim.onfinish=remove;
    anim.oncancel=remove;
    const stop=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      if(ev.type==='pointercancel')anim.cancel();
      document.removeEventListener('pointercancel',stop);
      document.removeEventListener('pointerup',stop);
    };
    document.addEventListener('pointercancel',stop);
    document.addEventListener('pointerup',stop);
  },{passive:true,capture:true});

  // Support pulling down the sheet header as well as Done and Android Back.
  const grip=more.querySelector('.menu-head');
  let drag=null;
  grip.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.target.closest('button'))return;
    drag=e.clientY;grip.setPointerCapture(e.pointerId);
  });
  grip.addEventListener('pointermove',e=>{
    if(drag!==null&&motion())more.style.translate='0 '+Math.max(0,e.clientY-drag)+'px';
  });
  function resetDrag(){drag=null;more.style.translate=''}
  grip.addEventListener('pointerup',e=>{
    const close=drag!==null&&e.clientY-drag>72;
    resetDrag();
    if(close)more.close();
  });
  grip.addEventListener('lostpointercapture',resetDrag);
  more.addEventListener('close',()=>{if(!more.open){shell.prepend(toc);resetDrag()}});
  more.onclick=e=>{
    if(e.target.closest('a,#navNewTask,#navNewNote,#helpBtn,#closeMenu'))more.close();
    else if(e.target===more&&e.clientY<more.getBoundingClientRect().top)more.close();
  };
  mobile.addEventListener('change',()=>more.close());
  $('#hkBtn').addEventListener('click',()=>{
    if(more.open)requestAnimationFrame(()=>$('#hk').scrollIntoView({block:'nearest'}));
  });
  function alignTabs(){
    if(!mobile.matches)return;
    for(const active of main.querySelectorAll('.index a.on,.tabs a.on,.wk-tabs .on')){
      const bar=active.parentElement;
      if(bar.scrollWidth>bar.clientWidth){
        const x=active.getBoundingClientRect().left-bar.getBoundingClientRect().left;
        bar.scrollLeft+=x-(bar.clientWidth-active.offsetWidth)/2;
      }
    }
  }
  new MutationObserver(alignTabs).observe(main,{childList:true});
  alignTabs();
  const theme=document.querySelector('meta[name=theme-color]');
  if(theme){
    const tint=()=>theme.content=getComputedStyle(document.body).getPropertyValue('--bg').trim();
    new MutationObserver(tint).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    tint();
  }
  const updateConnection=()=>$('#offlineFlag').hidden=navigator.onLine;
  addEventListener('online',updateConnection);addEventListener('offline',updateConnection);updateConnection();
  const installButton=$('#homeInstall');
  if(!document.querySelector('link[rel=manifest]'))return;
  const standalone=matchMedia('(display-mode: standalone)');
  function updateInstall(){installButton.hidden=standalone.matches||!!navigator.standalone}
  updateInstall();standalone.addEventListener('change',updateInstall);
  let promptInstall;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e});
  installButton.onclick=async()=>{
    if(!promptInstall)return install.showModal();
    const event=promptInstall;promptInstall=null;
    await event.prompt();
  };
  addEventListener('appinstalled',()=>{installButton.hidden=true;promptInstall=null});
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
      navigator.serviceWorker.ready.then(()=>$('#offlineStatus').textContent='Ready offline on this device.');
      document.addEventListener('visibilitychange',()=>{
        if(!document.hidden&&navigator.onLine)reg.update().catch(()=>{});
      });
    }).catch(()=>$('#offlineStatus').textContent='Offline setup unavailable. Reopen online to retry.');
  }
})();
