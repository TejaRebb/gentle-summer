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
  function sync(){
    const route=location.hash.split('/')[1]||'today';
    const index=tabs.findIndex(([path])=>path.split('/')[0]===route);
    Array.from(dock.children).forEach((el,i)=>{
      if(i===(index<0?4:index))el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    });
    if(more.open)more.close();
  }
  addEventListener('hashchange',sync);sync();
  more.addEventListener('close',()=>shell.prepend(toc));
  more.onclick=e=>{
    if(e.target.closest('a,#navNewTask,#navNewNote,#helpBtn,#closeMenu'))more.close();
    else if(e.target===more && e.clientY<more.getBoundingClientRect().top)more.close();
  };
  mobile.addEventListener('change',()=>more.close());
  $('#hkBtn').addEventListener('click',()=>{
    if(more.open)requestAnimationFrame(()=>$('#hk').scrollIntoView({block:'nearest'}));
  });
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
