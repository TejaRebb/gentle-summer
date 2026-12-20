/* Marginalia — custom select + date pickers.
   Progressively enhances native <select> and <input type="date">. The native element stays in the DOM
   (visually hidden) as the source of truth, so existing form/change handling keeps working.
   Reconstructed from 03-screens/pickers.md. Q1 retains the source ending. */
(() => {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const parse = v => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    return m ? new Date(+m[1], m[2]-1, +m[3]) : null;
  };
  const fmt = d => d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  const fire = el => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  let pop, owner;

  function close() {
    pop?.remove();
    owner?.setAttribute('aria-expanded', 'false');
    pop = owner = null;
  }
  function place(btn, el) {
    document.body.appendChild(el);
    const r = btn.getBoundingClientRect(), h = el.offsetHeight, w = el.offsetWidth;
    const below = window.innerHeight - r.bottom;
    const top = below < h + 12 && r.top > h + 12 ? r.top - h - 6 : r.bottom + 6;
    const left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
    el.style.top = `${top}px`; el.style.left = `${left}px`;
  }
  function open(btn, el) {
    close();
    owner = btn;
    pop = el;
    btn.setAttribute('aria-expanded', 'true');
    place(btn, el);
  }
  document.addEventListener('mousedown', e => {
    if (pop && !pop.contains(e.target) && !owner.contains(e.target)) close();
  });
  window.addEventListener('resize', close);
  document.addEventListener('scroll', e => {
    if (pop && !pop.contains(e.target)) close();
  }, true);
  document.addEventListener('click', e => {
    if (e.target.closest('.pk-btn, input, select, textarea, button')) return;
    const btn = e.target.closest('label')?.querySelector('.pk-btn');
    if (btn) { e.preventDefault(); btn.click(); }
  });

  function attach(native, trigger) {
    native.classList.add('pk-native');
    native.tabIndex = -1;
    native._pk = trigger;
    native.after(trigger);
  }
  function trigger(native, kind, sync, show) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pk-btn ${kind}-btn`;
    if (kind === 'dd') {
      if (native.className) btn.className += ' ' + native.className;
      if (native.title) btn.title = native.title;
    }
    btn.setAttribute('aria-haspopup', kind === 'dp' ? 'dialog' : 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = `<span class="dd-v"></span><i class="${kind === 'dd' ? 'dd-c' : kind+'-i'}" aria-hidden="true"></i>`;
    attach(native, btn);
    const refresh = () => sync(native, btn);
    const launch = () => { refresh(); if (!btn.disabled) show(native, btn); };
    native.addEventListener('change', refresh);
    btn.onclick = () => owner === btn ? close() : launch();
    if (kind === 'dd') btn.onkeydown = e => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        launch();
      }
    };
    refresh();
  }
  function display(native, btn, text, placeholder) {
    btn.firstElementChild.textContent = text;
    btn.classList.toggle('is-ph', placeholder);
    btn.disabled = native.disabled;
  }
  function pick(native, btn, value, sync) {
    native.value = value;
    sync(native, btn);
    close();
    btn.focus();
    fire(native);
  }
  function listbox(native, btn, sync) {
    const el = document.createElement('div');
    el.className = 'pk-pop dd-pop';
    el.setAttribute('role', 'listbox');
    el.onclick = e => {
      const option = e.target.closest('.dd-o');
      if (option && !option.disabled) pick(native, btn, option.dataset.v, sync);
    };
    el.onkeydown = e => {
      if (e.key === 'Escape') { close(); btn.focus(); }
      if (e.key === 'Tab') close();
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const options = [...el.querySelectorAll('.dd-o:not(:disabled)')];
      const i = options.indexOf(document.activeElement);
      const next = i < 0 ? 0 : i + (e.key === 'ArrowDown' ? 1 : -1);
      options[Math.max(0, Math.min(options.length-1, next))]?.focus();
    };
    return el;
  }

  function syncSelect(sel, btn) {
    const option = sel.options[sel.selectedIndex];
    display(sel, btn, option?.textContent || '', !option || option.value === '');
  }
  function openSelect(sel, btn) {
    const el = listbox(sel, btn, syncSelect);
    el.style.minWidth = btn.offsetWidth + 'px';
    const option = o => `<button type="button" class="dd-o${o.selected ? ' on' : ''}" role="option" data-v="${esc(o.value)}"${o.disabled ? ' disabled' : ''}>${esc(o.textContent)}</button>`;
    let html = '';
    for (const item of sel.children) {
      if (item.tagName === 'OPTGROUP') {
        html += `<div class="dd-g">${esc(item.label)}</div>`;
        for (const o of item.children) if (o.tagName === 'OPTION') html += option(o);
      } else if (item.tagName === 'OPTION') html += option(item);
    }
    el.innerHTML = html;
    open(btn, el);
    const selected = el.querySelector('.dd-o.on');
    (selected || el.querySelector('.dd-o:not(:disabled)'))?.focus({preventScroll:true});
    selected?.scrollIntoView({block:'nearest'});
  }
  function enhanceSelect(sel) {
    if (sel.multiple || sel.size > 1) return;
    trigger(sel, 'dd', syncSelect, openSelect);
  }

  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const DOW = ['Mo','Tu','We','Th','Fr','Sa','Su'];
  function syncDate(inp, btn) {
    const d = parse(inp.value);
    display(inp, btn, d ? fmt(d) : inp.placeholder || 'Pick a date', !d);
  }
  function openDate(inp, btn) {
    const el = document.createElement('div');
    el.className = 'pk-pop dp-pop';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selected = parse(inp.value);
    let view = selected || today;
    function draw() {
      const y = view.getFullYear(), m = view.getMonth();
      const lead = (new Date(y, m, 1).getDay() + 6) % 7;
      let cells = '';
      for (let i = 0; i < 42; i++) {
        const d = new Date(y, m, 1 - lead + i);
        const cls = 'dp-d' + (d.getMonth() !== m ? ' out' : '') +
          (+d === +today ? ' today' : '') + (selected && +d === +selected ? ' on' : '');
        cells += `<button type="button" class="${cls}" data-d="${iso(d)}">${d.getDate()}</button>`;
      }
      el.innerHTML = `
        <div class="dp-h">
          <button type="button" class="dp-nav" data-nav="-1" aria-label="Previous month">‹</button>
          <span class="dp-t">${MONTHS[m]} <em>${y}</em></span>
          <button type="button" class="dp-nav" data-nav="1" aria-label="Next month">›</button>
        </div>
        <div class="dp-w">${DOW.map(d => `<span>${d}</span>`).join('')}</div>
        <div class="dp-g">${cells}</div>
        <div class="dp-f">
          <button type="button" class="dp-a" data-act="today">Today</button>
          ${inp.required ? '' : '<button type="button" class="dp-a" data-act="clear">Clear</button>'}
        </div>`;
    }
    el.onclick = e => {
      const {nav, d, act} = e.target.dataset;
      if (nav) {
        view = new Date(view.getFullYear(), view.getMonth() + Number(nav), 1);
        draw();
      } else if (d || act) pick(inp, btn, d || (act === 'today' ? iso(today) : ''), syncDate);
    };
    el.onkeydown = e => { if (e.key === 'Escape') { close(); btn.focus(); } };
    draw();
    open(btn, el);
    (el.querySelector('.dp-d.on') || el.querySelector('.dp-d.today'))?.focus({preventScroll:true});
  }
  function enhanceDate(inp) {
    trigger(inp, 'dp', syncDate, openDate);
  }

  function fmtTime(value) {
    const [h, m] = value.split(':').map(Number);
    return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`;
  }
  function syncTime(inp, btn) {
    const ok = /^\d{2}:\d{2}/.test(inp.value);
    display(inp, btn, ok ? fmtTime(inp.value) : inp.placeholder || 'Pick a time', !ok);
  }
  function openTime(inp, btn) {
    const el = listbox(inp, btn, syncTime);
    el.classList.add('tp-pop');
    const now = new Date(), minutes = now.getHours()*60 + now.getMinutes();
    let html = inp.required ? '' : '<button type="button" class="dd-o tp-clr" data-v="">No time</button>';
    let near;
    for (let i = 0; i < 96; i++) {
      const value = `${pad(Math.floor(i/4))}:${pad((i%4)*15)}`;
      if (i*15 >= minutes && !near) near = value;
      html += `<button type="button" class="dd-o${inp.value === value ? ' on' : ''}" role="option" data-v="${value}">${fmtTime(value)}</button>`;
    }
    el.innerHTML = html;
    open(btn, el);
    const target = el.querySelector('.dd-o.on') || el.querySelector(`[data-v="${near || '23:45'}"]`);
    el.scrollTop = target.offsetTop - el.clientHeight/2 + target.offsetHeight/2;
    target.focus({preventScroll:true});
  }
  function enhanceTime(inp) {
    trigger(inp, 'tp', syncTime, openTime);
  }

  function syncDT(inp) {
    const {d, t} = inp._pkp;
    const [date, time = ''] = inp.value.split('T');
    d.value = date;
    t.value = time.slice(0, 5);
    d.disabled = t.disabled = inp.disabled;
    syncDate(d, d._pk);
    syncTime(t, t._pk);
  }
  function enhanceDateTime(inp) {
    const wrap = document.createElement('span');
    wrap.className = 'pk-dt';
    const pd = document.createElement('input'), pt = document.createElement('input');
    pd.type = 'date';
    pt.type = 'time';
    wrap.append(pd, pt);
    attach(inp, wrap);
    inp._pkp = { d: pd, t: pt };
    enhanceDate(pd);
    enhanceTime(pt);
    const push = () => {
      inp.value = pd.value ? `${pd.value}T${pt.value || '09:00'}` : '';
      syncDT(inp);
      fire(inp);
    };
    wrap.addEventListener('input', e => e.stopPropagation());
    wrap.addEventListener('change', e => { e.stopPropagation(); push(); });
    inp.addEventListener('change', () => syncDT(inp));
    syncDT(inp);
  }

  function scan(root) {
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    for (const [selector, enhance] of [
      ['select:not(.pk-native)', enhanceSelect],
      ['input[type="date"]:not(.pk-native)', enhanceDate],
      ['input[type="time"]:not(.pk-native)', enhanceTime],
      ['input[type="datetime-local"]:not(.pk-native)', enhanceDateTime]
    ]) {
      if (root.matches?.(selector)) enhance(root);
      root.querySelectorAll(selector).forEach(enhance);
    }
  }
  new MutationObserver(muts => {
    for (const mutation of muts) mutation.addedNodes.forEach(scan);
    if (owner && !owner.isConnected) close();
  }).observe(document.body, { childList: true, subtree: true });

  // Re-sync if app code sets .value programmatically then re-renders nothing.
  n.type === 'time' ? syncTime(n, n._pk) : n.type === 'datetime-local' ? syncDT(n) : syncSelect

  scan(document);
})();
