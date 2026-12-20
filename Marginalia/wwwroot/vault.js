(() => {
 'use strict';
 // STUB 03. Local screen helpers pending full screen sources.
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const title=(eyebrow,name,lede='')=>'<header class="page"><div class="eyebrow">'+esc(eyebrow)+'</div><h1>'+esc(name)+'.</h1><p class="lede">'+esc(lede)+'</p></header>';
const uid = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');

 // STUB 03 vault. PBKDF2-SHA256 600000, AES-256-GCM, idle lock and clipboard handling pending.
 // STUB 06. Decorative lock only.
 const I=d=>'<svg width="22" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none"><path d="'+d+'"/></svg>';
 const screen=(db)=>title('Private','The Vault','Locked. Card and login storage is not available in this build.')+
 '<svg class="vt-dial vt-env" id="vtDial" width="210" viewBox="0 -44 240 210" aria-hidden="true" fill="none" stroke="currentColor"><rect x="6" y="4" width="228" height="148" rx="6"/><path d="M6 8L120 90 234 8M6 150L95 72M234 150L145 72"/><circle cx="120" cy="84" r="23" fill="#993729"/><g transform="translate(109 73)" color="white">'+I('M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17')+'</g></svg>';
 window.viewVault = (main, db, save) => {
  main.innerHTML='<div class="fade">'+screen(db)+'</div>';
 };
})();
