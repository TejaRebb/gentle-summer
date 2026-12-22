/* Marginalia — notes, tasks & gentle nagging. */
(() => {
  'use strict';
  const STORE_KEY = 'marginalia.v1';
  const THEME_KEY = 'marginalia.theme';
  const INBOX = 'inbox';
  const SPINES = 8;
  const DAY = 86400000;

  // ---------------------------------------------------------------- utils
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const startOfDay = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  function fmtWhen(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const diffDays = Math.round((startOfDay(d) - startOfDay()) / DAY);
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (diffDays === 0) return `Today ${time}`;
    if (diffDays === 1) return `Tomorrow ${time}`;
    if (diffDays === -1) return `Yesterday ${time}`;
    if (diffDays > 1 && diffDays < 7) return `${d.toLocaleDateString([], { weekday: 'short' })} ${time}`;
    return `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${time}`;
  }
  function fmtAgo(ts) {
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 45) return 'just now';
    if (s < 3600) return `${Math.round(s / 60)}m ago`;
    if (s < 86400) return `${Math.round(s / 3600)}h ago`;
    return `${Math.round(s / 86400)}d ago`;
  }

  const seed = () => {
    const now = Date.now();
    const at = (days, h, m = 0) => { const d = startOfDay(new Date(now + days * DAY)); d.setHours(h, m); return d.getTime(); };
    return {
      notebooks: [
        { id: INBOX, name: 'Loose pages', blurb: 'Where thoughts land before they find a home.', spine: 7, created: now },
        { id: 'work', name: 'Work', blurb: 'Tickets, decisions, and the occasional existential question.', spine: 1, created: now }
      ],
      notes: [
        {
          id: uid(), notebookId: INBOX, title: 'Welcome to Marginalia', pinned: true,
          body: '# Hello, future you.\n\nThis is a note. It saves itself while you type, because you have better things to do than press **Ctrl+S**.\n\n## Things notes can do\n\n- **Bold**, *italic*, \`code\`, and [links](https://example.com)\n- Checklists you can tick in preview:\n- [x] Open Marginalia\n- [ ] Write something brilliant\n- [ ] Turn it into a task\n\n> Notes are for thinking. Tasks are for doing. Reminders are for remembering you were meant to be doing.\n\nPress **Ctrl+E** to flip between writing and reading.'
        },
        {
          id: uid(), notebookId: 'work', title: 'Ticket Bureau — open questions', pinned: false,
          body: '## Cosmos\n- [ ] New container in \`buying\` or separate DB?\n- [ ] Partition key for \`preticket\`\n\n## Connectivity\n- [ ] How does on-prem Publish PO reach Azure?\n- [x] Function app → Justas\n\n---\nName everything **PreTicket**.'
        }
      ],
      tasks: [
        { id: uid(), text: 'Meet Justas about the PreTicket Function app', due: at(0, 15), remind: true, pri: 3, tags: ['work'], done: false, created: now, notified: false },
        { id: uid(), text: 'Read the Global Ticket Bureau KDD decision log', due: at(1, 10), remind: true, pri: 2, tags: ['work'], done: false, created: now, notified: false },
        { id: uid(), text: 'Water the plant that is technically still alive', due: at(-1, 9), remind: true, pri: 1, tags: ['home'], done: false, created: now, notified: true },
        { id: uid(), text: 'Someday: learn what EDI850 actually stands for', due: null, remind: false, pri: 1, tags: [], done: false, created: now, notified: false },
        { id: uid(), text: 'Open Marginalia for the first time', due: null, remind: false, pri: 1, tags: [], done: true, doneAt: now, created: now, notified: false }
      ],
      watchlist: [
        { id: uid(), title: 'Past Lives', year: 2023, kind: 'movie', season: 1, episode: 0, added: now },
        { id: uid(), title: 'Perfect Days', year: 2023, kind: 'movie', season: 1, episode: 0, added: now },
        { id: uid(), title: 'Slow Horses', year: 2022, kind: 'tv', season: 1, episode: 2, added: now }
      ],
      watched: [
        { id: uid(), title: 'Heat', year: 1995, kind: 'movie', rating: 5, review: 'Still the best dinner scene ever filmed.', watchedAt: now - 9 * DAY },
        { id: uid(), title: 'Arrival', year: 2016, kind: 'movie', rating: 4, review: '', watchedAt: now - 3 * DAY },
        { id: uid(), title: 'The Bear', year: 2022, kind: 'tv', rating: 4, review: 'Yes, chef.', watchedAt: now - DAY }
      ],
      subs: [
        { id: uid(), name: 'Netflix', amount: 649, cycle: 'monthly', start: at(-58, 0), trialEnd: null, next: at(2, 0), category: 'streaming', spine: 0, paused: false, created: now, warned: 0 },
        { id: uid(), name: 'Spotify', amount: 119, cycle: 'monthly', start: at(-81, 0), trialEnd: null, next: at(9, 0), category: 'music', spine: 2, paused: false, created: now, warned: 0 },
        { id: uid(), name: 'JioHotstar', amount: 299, cycle: 'monthly', start: at(-2, 0), trialEnd: at(5, 0), next: at(5, 0), category: 'streaming', spine: 5, paused: false, created: now, warned: 0 },
        { id: uid(), name: 'Gym', amount: 1500, cycle: 'monthly', start: at(-36, 0), trialEnd: null, next: at(24, 0), category: 'fitness', spine: 3, paused: false, created: now, warned: 0 }
      ],
      txns: [
        { id: uid(), type: 'in', amount: 85000, cat: 'Salary', note: 'Salary', at: at(-new Date().getDate() + 1, 10), created: now },
        { id: uid(), type: 'out', amount: 18000, cat: 'Rent', note: 'Rent', at: at(-new Date().getDate() + 1, 11), created: now },
        { id: uid(), type: 'out', amount: 2340, cat: 'Groceries', note: 'Big basket', at: at(-1, 18), created: now },
        { id: uid(), type: 'out', amount: 420, cat: 'Food', note: 'Biryani', at: at(0, 13), created: now }
      ],
      budgets: { Food: 6000, Groceries: 8000, Transport: 3000, Shopping: 5000, Entertainment: 2000 },
      assets: [
        { id: 'tv', name: 'Living room TV', cost: 45000, bought: at(-90, 0), unit: 150, instead: 'a cinema ticket', screen: true, spine: 1, uses: [], created: now }
      ],
      settings: { currency: 'INR', ticket: 150 }
    };
  };

  let db;
  try { db = JSON.parse(localStorage.getItem(STORE_KEY)) || seed(); }
  catch (err) { console.error('Marginalia: stored data unreadable, starting fresh.', err); db = seed(); }
  // Fill in anything older data is missing; orphaned notes land on the loose pages.
  function normalize(d) {
    d.referrals ??= [];
    d.watchlist ??= []; d.watched ??= []; d.cinemas ??= []; d.restaurants ??= []; d.vouchers ??= []; d.grocery ??= { items: [], orders: [] }; d.trips ??= []; d.subs ??= [];
    d.settings.currency = 'INR'; d.settings.inr = true;
    d.settings.ticket ??= 150;
    d.subs.forEach(s => { s.start ??= s.created || s.next; s.trialEnd ??= null; });
    d.txns ??= [];
    d.accounts ??= [];
    d.accounts.forEach(a => {
      a.history ??= [];
      a.spine = Number.isInteger(a.spine) ? a.spine % SPINES : 0;
      a.type ??= a.kind?.toLowerCase();
      a.balance = Number(a.balance ?? a.amount) || 0;
      a.principal ??= a.balance;
      a.emi = Number(a.emi) || 0;
      // The earlier account form saved a calendar date and no monthly schedule.
      if (typeof a.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.due)) {
        const due = new Date(a.due + 'T00:00');
        a.due = due.getTime();
        a.day ??= due.getDate();
      }
      a.day = Math.max(0, Math.min(31, Math.trunc(a.day) || 0));
      a.due = Number(a.due) || null;
    });
    d.assets.forEach(a => { a.uses ??= []; a.spine ??= 0; });
    d.watchlist.forEach(w=>{
      w.title ||= w.name || 'Untitled';
      delete w.epsLoading;
      if(!Array.isArray(w.eps)||!w.eps.length)delete w.eps;
      else w.eps=w.eps.filter(e=>Array.isArray(e)&&Number.isInteger(e[0])&&Number.isInteger(e[1]));
      if(typeof w.booking==='string'&&w.booking)w.booking={at:w.booking};
    });
    d.watched.forEach(x => { x.where ??= null; x.assetId ??= null; x.saved ??= 0; });
    if (!d.notebooks.some(b => b.id === INBOX)) d.notebooks.unshift({ id: INBOX, name: 'Loose pages', blurb: 'Where thoughts land before they find a home.', spine: 7, created: Date.now() });
    d.notebooks.forEach((b, i) => { delete b.emoji; b.spine ??= i % SPINES; b.blurb ??= ''; });
    const ids = new Set(d.notebooks.map(b => b.id));
    d.notes.forEach(n => { if (!ids.has(n.notebookId)) n.notebookId = INBOX; n.tags ??= []; });
    d.tasks.forEach(t => { t.tags ??= []; t.blockedBy ??= []; t.subs ??= []; });
    return d;
  }
  normalize(db);

  // Keep a slow first insert from racing reminder and integration saves in this tab.
  let pendingWrite = Promise.resolve();
  function fetch(url, options) {
    if (url !== '/api/state' || options?.method !== 'PUT') return window.fetch(url, options);
    const write = pendingWrite.then(() => window.fetch(url, options));
    pendingWrite = write.catch(() => {});
    return write;
  }

  let saveTimer, serverReady = false;
  const pushServer = () => {
    const body = JSON.stringify(db);
    // keepalive requests are capped at 64KB by browsers; larger bodies fail with a NetworkError.
    return fetch('/api/state', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000 })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); })
      .catch(err => console.warn('Marginalia: server save failed, kept locally.', err));
  };
  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }
      catch (err) { console.error('Marginalia: save failed', err); toast('Save failed', 'Browser storage is full or blocked.'); }
      if (serverReady) pushServer();
    }, 150);
  };

  // The SQLite database is the source of truth; localStorage is a fast cache.
  fetch('/api/state').then(r => r.status === 200 ? r.json() : null).then(remote => {
    serverReady = true;
    if (remote) {
      db = normalize(remote);
      localStorage.setItem(STORE_KEY, JSON.stringify(db));
      if (typeof render === 'function') render();
    } else pushServer();
  }).catch(err => console.warn('Marginalia: server unavailable, using local data.', err));

  const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  function parseQuick(raw) {
    let text = ' ' + raw + ' ';
    let date = null, hasTime = false, pri = 1;
    const tags = [];
    const take = re => { const m = text.match(re); if (m) text = text.replace(m[0], ' '); return m; };

    let m;
    if ((m = take(/\s!(!!|high|h)\b|\s!!!(?=\s)/i))) pri = 3;
    else if ((m = take(/\s!(!|med|m)\b|\s!!(?=\s)/i))) pri = 2;
    else if ((m = take(/\s!(low|l)?(?=\s)/i))) pri = 1;

    while ((m = take(/\s#([\w-]+)/))) tags.push(m[1].toLowerCase());

    let who = null, est = null, repeat = null;
    if ((m = take(/\s@([\p{L}][\p{L}\w.-]*)/u))) who = m[1].replace(/^\w/, c => c.toUpperCase());
    if ((m = take(/\s~(\d+)\s*(m|min|h|hr)?\b/i))) est = +m[1] * ((m[2] || 'm')[0].toLowerCase() === 'h' ? 60 : 1);
    if ((m = take(/\s(?:every|each)\s+(day|weekday|week|month)\b|\s(daily|weekly|monthly)\b/i))) {
      const k = (m[1] || m[2]).toLowerCase();
      repeat = { day: 'daily', weekday: 'weekdays', week: 'weekly', month: 'monthly' }[k] || k;
    }

    if ((m = take(/\sin\s+(\d+)\s*(m|min|mins|minutes?|h|hr|hrs|hours?|d|days?)\b/i))) {
      const n = +m[1], u = m[2][0].toLowerCase();
      date = new Date(Date.now() + n * (u === 'm' ? 60e3 : u === 'h' ? 3600e3 : DAY));
      hasTime = u !== 'd';
    }

    if (!date) {
      if ((m = take(/\s(today|tonight)\b/i))) { date = startOfDay(); if (m[1].toLowerCase() === 'tonight') { date.setHours(20); hasTime = true; } }
      else if ((m = take(/\s(tomorrow|tmrw|tmr)\b/i))) date = startOfDay(new Date(Date.now() + DAY));
      else if ((m = take(/\s(?:on\s+|next\s+)?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|nesday|urday|sday)?\b/i))) {
        const target = WEEKDAYS.indexOf(m[1].slice(0, 3).toLowerCase());
        const d = startOfDay(); let add = (target - d.getDay() + 7) % 7; if (add === 0) add = 7;
        date = new Date(d.getTime() + add * DAY);
      }
    }

    let end = null;
    const rng = text.match(/\s(?:from\s+|at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*(?:-|\u2013|to|till|until)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?(?=\s)/i);
    if (rng && (rng[2] || rng[3] || rng[5] || rng[6])) {
      m = rng; text = text.replace(m[0], ' ');
      {
        const to24 = (h, ap) => ap === 'pm' && h < 12 ? h + 12 : ap === 'am' && h === 12 ? 0 : h;
        const ap2 = (m[6] || '').toLowerCase(), ap1 = (m[3] || '').toLowerCase() || ap2;
        let h2 = to24(+m[4], ap2), h1 = to24(+m[1], ap1);
        if (!ap2 && !ap1 && h2 < 8) { h1 += h1 < 8 ? 12 : 0; h2 += 12; }
        if (h1 > h2 && !m[3]) h1 -= 12;
        date ??= startOfDay();
        date = new Date(date); date.setHours(h1, +(m[2] || 0), 0, 0);
        const e = new Date(date); e.setHours(h2, +(m[5] || 0), 0, 0);
        if (date < new Date() && !/today/i.test(raw) && startOfDay(date).getTime() === startOfDay().getTime() && e < new Date()) { date = new Date(date.getTime() + DAY); e.setTime(e.getTime() + DAY); }
        end = e.getTime(); hasTime = true;
      }
    }
    if (!end && ((m = take(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i)) || (m = take(/\s(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/)))) {
      let h = +m[1]; const min = +(m[2] || 0); const ap = (m[3] || '').toLowerCase();
      if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
      date ??= startOfDay();
      date = new Date(date); date.setHours(h, min, 0, 0);
      if (date < new Date() && !/today/i.test(raw)) date = new Date(date.getTime() + DAY);
      hasTime = true;
    }
    if (repeat && !date) { date = startOfDay(); date.setHours(9, 0, 0, 0); if (date < new Date()) date = new Date(date.getTime() + DAY); hasTime = true; }
    if (date && !hasTime) date.setHours(9, 0, 0, 0);

    return { text: text.replace(/\s+/g, ' ').trim(), due: date ? date.getTime() : null, end, pri, tags, who, est, repeat };
  }

  // ---------------------------------------------------------------- markdown (small, safe: escapes first)
  function md(src) {
    const inline = s => esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    const out = []; let list = false;
    src.split('\n').forEach((line, i) => {
      const li = line.match(/^\s*[-*]\s+(\[([ x])\]\s+)?(.*)$/i);
      if (li) {
        if (!list) { out.push('<ul>'); list = true; }
        if (li[1]) {
          const ok = li[2].toLowerCase() === 'x';
          out.push(`<li class="todo ${ok ? 'ok' : ''}"><label><input type="checkbox" data-line="${i}" ${ok ? 'checked' : ''}>${inline(li[3])}</label></li>`);
        } else out.push(`<li>${inline(li[3])}</li>`);
        return;
      }
      if (list) { out.push('</ul>'); list = false; }
      let h;
      if ((h = line.match(/^(#{1,3})\s+(.+)$/))) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
      else if (/^---+$/.test(line.trim())) out.push('<hr>');
      else if (line.startsWith('> ')) out.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
      else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
    });
    if (list) out.push('</ul>');
    return out.join('');
  }

  function toast(title, body, actions = [], ms = 4500) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<div class="tt">${esc(title)}</div><div>${esc(body)}</div>` + (actions.length ? `<div class="acts">${actions.map((a, i) => `<button data-i="${i}">${esc(a.label)}</button>`).join('')}</div>` : '');
    const kill = () => t.remove();
    $$('button', t).forEach(b => b.onclick = () => { actions[b.dataset.i].fn(); kill(); });
    $('#toasts').appendChild(t);
    if (ms) setTimeout(kill, ms);
    return t;
  }

  const QUOTES = [
    ['The palest ink is better than the best memory.', 'Chinese proverb'],
    ['Write it down. Future you is unreliable.', 'Present you'],
    ['A reminder is just a note with a deadline and an attitude.', 'Marginalia'],
    ['Done is better than perfect. Perfect is better than "I meant to".', 'Every PM, eventually'],
    ['If it’s not written down, it was a vibe, not a plan.', 'Anonymous engineer'],
    ['You can do anything, but not everything.', 'David Allen']
  ];
  const DONE_QUIPS = ['Crushed it.', 'One fewer thing.', 'Look at you go.', 'Satisfying, isn’t it?', 'Struck through with prejudice.', 'Off the list, out of the mind.'];
  const greeting = () => { const h = new Date().getHours(); return h < 5 ? 'Burning the midnight oil.' : h < 12 ? 'Good morning.' : h < 17 ? 'Good afternoon.' : h < 22 ? 'Good evening.' : 'Late one, huh.'; };

  const CYCLES = {
    weekly:    { label: 'Weekly',    per: 'wk',  months: 12 / 52 },
    monthly:   { label: 'Monthly',   per: 'mo',  months: 1 },
    quarterly: { label: 'Quarterly', per: 'qtr', months: 3 },
    yearly:    { label: 'Yearly',    per: 'yr',  months: 12 }
  };
  const LOCALES = { INR: 'en-IN', USD: 'en-US', EUR: 'en-IE', GBP: 'en-GB' };
  const money = (n, dp = db.settings.currency === 'INR' ? 0 : 2) => {
    const c = db.settings.currency;
    try { return new Intl.NumberFormat(LOCALES[c] || undefined, { style: 'currency', currency: c, minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n); }
    catch { return n.toFixed(dp); }
  };
  const isoDay = ts => new Date(ts - new Date(ts).getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const fromIso = v => startOfDay(new Date(v + 'T00:00')).getTime();
  const shortDate = ts => new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const shiftCycle = (ts, cycle, dir = 1) => {
    const d = new Date(ts);
    if (cycle === 'weekly') d.setDate(d.getDate() + 7 * dir);
    else if (cycle === 'quarterly') d.setMonth(d.getMonth() + 3 * dir);
    else if (cycle === 'yearly') d.setFullYear(d.getFullYear() + dir);
    else d.setMonth(d.getMonth() + dir);
    return d.getTime();
  };
  const perMonth = s => s.amount / CYCLES[s.cycle].months;
  const daysTo = ts => Math.round((startOfDay(ts) - startOfDay()) / DAY);
  const activeSubs = () => db.subs.filter(s => !s.paused);
  const liveSubs = activeSubs;

  const ASSET_T = { bank: 'Bank account', cash: 'Cash', savings: 'Savings / FD', lent: 'Lent to someone' };
  const LIAB_T = { card: 'Credit card', loan: 'Loan', borrowed: 'Borrowed from someone' };
  const ACC_T = { ...ASSET_T, ...LIAB_T };
  const isLiab = a => a.type in LIAB_T;
  const accById = id => db.accounts.find(a => a.id === id);
  const accName = id => accById(id)?.name || 'outside';
  const cur = () => db.settings.currency === 'INR' ? '₹' : db.settings.currency;
  const r2 = n => Math.round(n * 100) / 100;
  const monthDay = (y, m, day) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate())).getTime();
  const monthName = ts => new Date(ts).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  const firstDue = day => { const t = new Date(); let d = monthDay(t.getFullYear(), t.getMonth(), day); if (d <= startOfDay().getTime()) d = monthDay(t.getFullYear(), t.getMonth() + 1, day); return d; };

  // dir +1 = money flows into the account. For debts that means owing less.
  function bump(id, dir, amt) { const a = accById(id); if (a) a.balance = r2(a.balance + (isLiab(a) ? -dir : dir) * amt); }
  function applyTxn(t, s = 1) {
    if (t.type === 'xfer') { bump(t.from, -s, t.amount); bump(t.to, s, t.amount); }
    else bump(t.accountId, (t.type === 'in' ? 1 : -1) * s, t.amount);
  }
  function addTxn(t) { t.id ??= uid(); t.created ??= Date.now(); t.at ??= Date.now(); db.txns.push(t); applyTxn(t); return t; }
  function removeTxn(t) { applyTxn(t, -1); db.txns = db.txns.filter(x => x !== t); }
  window.mgAddTxn = addTxn;
  window.mgRemoveTxn = id => { const t = db.txns.find(x => x.id === id); if (t) removeTxn(t); };
  window.mgAccOpts = (sel, none) => accOpts(sel ?? (db.settings.lastAcc || db.accounts.find(a => !isLiab(a))?.id || ''), () => true, none);

  function accOpts(sel = '', filter = () => true, none = 'No account') {
    const xs = db.accounts.filter(filter);
    const g = (label, list) => list.length ? `<optgroup label="${label}">${list.map(a => `<option value="${esc(a.id)}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</optgroup>` : '';
    return `<option value="">${none}</option>${g('You have', xs.filter(a => !isLiab(a)))}${g('You owe', xs.filter(isLiab))}`;
  }

  $('#exportBtn').onclick = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `marginalia-${new Date().toISOString().slice(0, 10)}.json` });
    a.click(); URL.revokeObjectURL(a.href);
    toast('Exported', 'Your brain, in JSON form.');
  };
  $('#importInput').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.notes) || !Array.isArray(data.tasks)) throw new Error('Missing notes or tasks arrays.');
      const prev = db; db = normalize(data); save(); render();
      toast('Imported', `${plural(data.notes.length, 'note')}, ${plural(data.tasks.length, 'task')}.`, [{ label: 'Undo', fn: () => { db = prev; save(); render(); } }], 8000);
    } catch (err) {
      console.error('Marginalia: import failed', err);
      toast('Import failed', 'That file doesn’t look like a Marginalia export.');
    }
    e.target.value = '';
  };

const addDays=(s,n)=>new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10);
const finance={accounts:'Net worth',money:'This month',subs:'Subscriptions',assets:'Kept',coupons:'Coupons',vouchers:'Vouchers',plate:'Plate'};
const link=(url,label)=>'<a class="action btn outline" href="#/'+esc(url)+'">'+esc(label)+'</a>';
const button=(action,label)=>'<button class="lbl" type="button" data-act="'+esc(action)+'">'+esc(label)+'</button>';
const row=(name,rest='')=>'<div class="row"><span>'+esc(name)+'</span>'+rest+'</div>';
const field=(k,label,type='text',value='')=>'<label>'+esc(label)+(Array.isArray(type)?'<select name="'+k+'">'+type.map(t=>'<option '+(value===t?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'<input name="'+k+'" type="'+type+'" '+(type==='number'?'min="0" step="0.01" ':'')+(k==='name'||k==='amount'?'required ':'')+'value="'+esc(value)+'">')+'</label>';
const form=(collection,fields,submit='Add')=>'<form data-add="'+collection+'">'+fields+'<button class="btn primary">'+submit+'</button></form>';
const title=(eyebrow,name,lede='')=>'<header class="page"><div class="eyebrow">'+esc(eyebrow)+'</div><h1>'+esc(name)+'.</h1><p class="lede">'+esc(lede)+'</p></header>';
const list=(arr,fn)=>arr.map(fn).join('')||'<div class="empty"><div class="big">Nothing here.</div></div>';
// STUB 03. Temporary screen adapters for the photographed architecture.
const main = $('#main');
let previewMode = false;
const page=main,today=()=>isoDay(Date.now());
const isOver=t=>!t.done&&t.due&&t.due<Date.now();
function rollSubs(){
 for(const s of activeSubs()){
  if(!s.next&&s.due){s.next=fromIso(s.due);s.cycle=s.cycle.toLowerCase();if(s.cycle==='trial'){s.cycle='monthly';s.trialEnd=s.next}}
  while(s.next>0 && s.next<startOfDay())s.next=shiftCycle(s.next,s.cycle);
 }
}
function day(d){return typeof d==='number'?isoDay(d):d||''}
// Today and Tasks share capture, rows and editing.
const hm = ts => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
function dayLine(items) {
  const sod = startOfDay().getTime(), pct = ts => Math.min(100, Math.max(0, (ts - sod) / DAY * 100));
  return `<div class="dayline" style="--now:${pct(Date.now())}%">
    <span class="dl-past"></span>
    ${[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => `<span class="dl-h" style="left:${h / 24 * 100}%">${h === 0 || h === 24 ? '' : h === 12 ? 'noon' : h > 12 ? h - 12 + 'p' : h + 'a'}</span>`).join('')}
    ${items.map(t => `<a class="dl-t ${t.done ? 'done' : ''} p${t.pri}" style="left:${pct(t.due)}%" data-tip="${esc(hm(t.due) + ' · ' + t.text)}" href="#/tasks/today"></a>`).join('')}
    <span class="dl-now"><i>now</i></span>
  </div>`;
}
let openTask = null;
const chap = (mark, label, count, cls = '') => `<div class="chap ${cls}"><b>${mark}</b><span>${label}</span><em>${count}</em></div>`;
const syntaxHint = '<p class="syntax"><code>!!</code> urgent <code>@name</code> person <code>~30m</code> estimate <code>every week</code> repeat <code>#tag</code> <code>fri 3pm</code> when <code>6–6:30pm</code> meeting</p>';
const taskById=id=>db.tasks.find(t=>t.id===id);
const blockersOf=t=>(t.blockedBy||[]).map(taskById).filter(b=>b&&!b.done);
const isBlocked=t=>!t.done&&blockersOf(t).length>0;
const isToday=t=>t.due&&daysTo(t.due)===0;
const sortTasks=(a,b)=>a.done-b.done||(a.due??Infinity)-(b.due??Infinity)||b.pri-a.pri||a.created-b.created;
const REPEATS={daily:'Daily',weekdays:'Weekdays',weekly:'Weekly',monthly:'Monthly'};
const DUR=m=>m>=60?Math.round(m/6)/10+'h':m+'m';
function durTxt(ms){
  const m=Math.round(ms/60000);
  return m<60?m+'m':Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':'');
}
const initials=s=>String(s).trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const whoHue=s=>[...String(s).toLowerCase()].reduce((h,c)=>(h*31+c.charCodeAt(0))%360,17);
const avatar=name=>`<i class="ava" style="--h:${whoHue(name)}">${esc(initials(name))}</i>`;
const people=(tasks=db.tasks)=>[...new Set(tasks.map(t=>t.who).filter(Boolean))].sort();
function toLocalInput(ts){
  const d=new Date(ts);
  d.setMinutes(d.getMinutes()-d.getTimezoneOffset());
  return d.toISOString().slice(0,16);
}

function viewTasks(filter='all',arg=''){
  const search=$('#taskSearch')?.value||'';
  const open=db.tasks.filter(t=>!t.done);
  const lists={
    all:open,today:open.filter(t=>isToday(t)||isOver(t)),
    upcoming:open.filter(t=>t.due&&!isOver(t)),someday:open.filter(t=>!t.due),
    reminders:open.filter(t=>t.remind&&t.due),blocked:open.filter(isBlocked),
    done:db.tasks.filter(t=>t.done).sort((a,b)=>b.doneAt-a.doneAt),
    tag:open.filter(t=>t.tags.includes(arg)),who:open.filter(t=>t.who===arg)
  };
  const folks=people(open),tags=[...new Set(db.tasks.flatMap(t=>t.tags))].sort();
  const items=Object.hasOwn(lists,filter)?lists[filter]:open;
  if(filter!=='done')items.sort(sortTasks);
  const list=items.filter(t=>[t.text,t.tags.join(' '),t.who,t.memo].join(' ').toLowerCase().includes(search.toLowerCase()));
  let groups=[['',list]];
  if(!['done','someday','tag','who','blocked'].includes(filter)){
    const g={'Carried over':[],Today:[],Tomorrow:[],'This week':[],Later:[],Someday:[]};
    list.forEach(t=>{
      if(!t.due)return g.Someday.push(t);
      if(isOver(t))return g['Carried over'].push(t);
      const d=daysTo(t.due);
      (d===0?g.Today:d===1?g.Tomorrow:d<7?g['This week']:g.Later).push(t);
    });
    groups=Object.entries(g).filter(([,rows])=>rows.length);
  }
  const titles={
    all:['Tasks','All tasks, in order of urgency.'],
    today:['Today.','What actually needs to happen before bed.'],
    upcoming:['Upcoming.','Future you’s problems, neatly arranged.'],
    someday:['Someday.','No date, no pressure, no excuses later.'],
    reminders:['Reminders.','Things that will tap you on the shoulder.'],
    done:['Struck through.','A monument to your productivity.'],
    tag:[`#${arg}`,'Filtered by tag.'],
    who:[`Waiting on ${arg}.`,'Everything in their court.'],
    blocked:['Blocked.','Stuck behind other lines. Clear those first.']
  };
  const [title,lede]=Object.hasOwn(titles,filter)?titles[filter]:titles.all;
  const idx=(k,label)=>`<a href="#/tasks/${k}" class="${filter===k?'on':''}">${label}<sup class="${lists[k].length?'':'zero'}">${lists[k].length}</sup></a>`;
  main.innerHTML=`<div class="fade daybook">
    <header class="db-head ledger-head">
      <div class="db-meta">
        <div class="eyebrow">Tasks &amp; reminders</div>
        <h1 class="db-greet">${esc(title)}</h1>
        <p class="db-sum">${esc(lede)}${filter==='who'&&list.length?` <button class="lbl" id="nudgeWho">nudge ${esc(arg)}</button>`:''}</p>
      </div>
      <input type="search" id="taskSearch" class="db-search" aria-label="Search tasks" placeholder="Search tasks" value="${esc(search)}">
    </header>
    <nav class="index">
      ${idx('all','All')}${idx('today','Today')}${idx('upcoming','Upcoming')}${idx('someday','Someday')}${idx('reminders','Reminders')}${lists.blocked.length?idx('blocked','Blocked'):''}${idx('done','Done')}
    </nav>
    ${folks.length||tags.length?`<nav class="index sub">
      ${folks.map(p=>`<a href="#/tasks/who/${encodeURIComponent(p)}" class="${filter==='who'&&arg===p?'on':''}">${avatar(p)}${esc(p)}</a>`).join('')}
      ${tags.map(g=>`<a href="#/tasks/tag/${encodeURIComponent(g)}" class="${filter==='tag'&&arg===g?'on':''}">#${esc(g)}</a>`).join('')}
    </nav>`:''}
    <div id="taskList" class="page-lines">
      ${filter!=='done'?writeLine(matchMedia('(max-width:980px)').matches?'Add a task…':'Write a line… e.g. “Review PR fri 2pm !! @Justas ~30m #work”')+syntaxHint:''}
      ${list.length?groups.map(([name,rows])=>(name?chap('\u00a7',name,plural(rows.length,'line'),name==='Carried over'?'late':''):'')+rows.map(taskRow).join('')).join('')
        : `<p class="blank"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="7" width="30" height="36" rx="5"/><rect x="17" y="4" width="14" height="7" rx="3" fill="var(--surface)"/><path d="m16 26 5 5 11-12" stroke="var(--accent)"/></svg>${search?'No tasks match your search.':filter==='done'?'Nothing struck through yet. The first tick is the hardest.':'All clear. Enjoy it; it won’t last.'}</p>`}
    </div>
    ${filter==='done'&&list.length?'<p><button class="btn danger" id="clearDone">Clear completed</button></p>':''}
  </div>`;
  $('#taskSearch').oninput=e=>{
    const caret=e.target.selectionStart;
    viewTasks(filter,arg);
    $('#taskSearch').focus();
    $('#taskSearch').setSelectionRange(caret,caret);
  };
  $('#nudgeWho')?.addEventListener('click',()=>nudge(arg));
  $('#clearDone')?.addEventListener('click',()=>{
    db.tasks=open;
    save();render();
    toast('Cleared',plural(lists.done.length,'task')+' swept away.',undo(()=>db.tasks.push(...lists.done)));
  });
  if(filter!=='done')bindQuickAdd();
  bindTaskList($('#taskList'));
}

const writeLine = ph => `<div class="write"><span class="ln-time"><label for="quickInput">new</label></span><span class="w-dot"></span><input type="text"
  id="quickInput" enterkeyhint="done" aria-label="New task"${ph ? ` placeholder="${esc(ph)}"` : ''} autocomplete="off">
    <span class="w-when">
      <label class="w-f"><input type="date" id="qDate"></label>
      <label class="w-f"><input type="time" id="qTime"></label>
      <button type="button" class="w-clr" id="qClr" title="Clear" hidden>×</button></span><button type="button" class="phone-add" id="submitTask" aria-label="Add task">+</button></div>
    <div class="parse" id="parsePreview"></div>`;
function bindQuickAdd(){
  const input=$('#quickInput'), prev=$('#parsePreview'), qd=$('#qDate'), qt=$('#qTime'), clear=$('#qClr');
  const withFields=p=>{
    if(!qd.value&&!qt.value)return p;
    let d=qd.value?new Date(qd.value+'T00:00'):startOfDay(p.due||new Date());
    if(qt.value){const [h,m]=qt.value.split(':'); d.setHours(+h,+m,0,0)}
    else if(p.due){const o=new Date(p.due); d.setHours(o.getHours(),o.getMinutes(),0,0)}
    else d.setHours(9,0,0,0);
    if(!qd.value&&d<new Date())d=new Date(d.getTime()+DAY);
    return {...p,due:d.getTime(),end:null};
  };
  input.oninput=()=>{
    if(!input.value.trim()){prev.innerHTML='';return}
    const p=withFields(parseQuick(input.value));
    prev.innerHTML=`<span class="muted">→</span> <strong>${esc(p.text||'…')}</strong>`+
      (p.due?`<span class="pill p-due remind">${esc(fmtWhen(p.due))}</span>`:`<span class="pill p-tag">${$('#todayTasks') && !p.who ? 'No date · saves to Tasks' : 'no date'}</span>`)+
      (p.pri>1?`<span class="pill p-pri${p.pri}">${p.pri===3?'High':'Medium'}</span>`:'')+
      (p.who?`<span class="pill p-who">${avatar(p.who)}waiting on ${esc(p.who)}</span>`:'')+
      (p.repeat?`<span class="pill p-tag">↻ ${REPEATS[p.repeat]}</span>`:'')+
      (p.est?`<span class="pill p-tag">◷ ${DUR(p.est)}</span>`:'')+
      p.tags.map(g=>`<span class="pill p-tag">#${esc(g)}</span>`).join('');
  };
  const sync=()=>{clear.hidden=!qd.value&&!qt.value;input.oninput()};
  qd.onchange=qt.onchange=sync;
  clear.onclick=()=>{
    for(const el of [qd,qt]){el.value='';el.dispatchEvent(new Event('change',{bubbles:true}))}
    sync();input.focus();
  };
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submitTask()};
  $('#submitTask').onclick=submitTask;
  function submitTask(){
    if(!input.value.trim())return input.focus();
    const p=withFields(parseQuick(input.value));
    if(!p.text)return toast('Hmm','A task needs words, not just vibes.');
    db.tasks.push(makeTask(p));
    save();render();if(!matchMedia('(pointer:coarse)').matches)$('#quickInput')?.focus();
    toast('Added',p.due?`${p.text} · ${fmtWhen(p.due)}`:p.text).classList.add('task-added');
  };
}

function lineTime(t){
  if(t.done)return t.doneAt?hm(t.doneAt):'✓';
  if(isBlocked(t))return '⛓';
  if(!t.due)return '—';
  const d=daysTo(t.due);
  if(isOver(t))return d<0?`${-d}d late`:'late';
  if(d===0)return hm(t.due);
  if(d===1)return 'tmrw';
  return new Date(t.due).toLocaleDateString([],d<7?{weekday:'short'}:{day:'numeric',month:'short'});
}
function marginNotes(t){
  const m=[],bits=[];
  if(t.end&&t.due)m.push(`<span class="mg mg-meet" style="--m:${Math.min(100,(t.end-t.due)/36e3)}%"><i></i>${hm(t.due).replace(' ','')}<b>→</b>${hm(t.end).replace(' ','')}<em>${durTxt(t.end-t.due)}</em></span>`);
  if(t.who)m.push(`<span class="mg mg-who">${avatar(t.who)}<span><b>${esc(t.who)}</b>${t.nudged?' · nudged '+fmtAgo(t.nudged):''}</span></span>`);
  blockersOf(t).forEach(b=>m.push(`<span class="mg mg-block">after <b>“${esc(b.text.length>40?b.text.slice(0,38)+'…':b.text)}”</b></span>`));
  if(t.repeat)bits.push('↻ '+esc((REPEATS[t.repeat]||t.repeat).toLowerCase()));
  if(t.est)bits.push('◷ '+DUR(t.est));
  if(t.subs?.length)bits.push(`${t.subs.filter(s=>s.done).length}/${t.subs.length} steps`);
  if(t.memo)bits.push('¶ '+esc(t.memo.length>30?t.memo.slice(0,28)+'…':t.memo));
  if(bits.length)m.push(`<span class="mg">${bits.join(' · ')}</span>`);
  return m.join('');
}
function taskRow(t, mode){
  const onDay = mode === "day";
  const open=openTask===t.id;
  const tags=t.tags.map(g=>`<a href="#/tasks/tag/${encodeURIComponent(g)}">#${esc(g)}</a>`);
  if(t.noteId&&db.notes.some(n=>n.id===t.noteId))tags.push(`<a href="#/notes/${encodeURIComponent(t.noteId)}">↗ from a note</a>`);
  return `<div class="task line pri${Number(t.pri)} ${t.done?'done':''} ${isBlocked(t)?'blocked':''} ${isOver(t)?'late':''} ${t.who&&!t.done?'waiting':''} ${open?'open':''}" data-id="${esc(t.id)}">
    <span class="ln-time ${t.remind&&t.due&&!t.done?'remind':''}" title="${t.due?esc(fmtWhen(t.due)):'No date'}">${lineTime(t)}</span>
    <input type="checkbox" class="check" ${t.done?'checked':''} aria-label="Complete">
    <div class="ln-body">
      <div class="t-text" title="Click to rewrite">${t.pri>1?`<em class="pri-mark">${'!'.repeat(t.pri-1)}</em>`:''}${esc(t.text)}</div>
      ${tags.length?`<div class="ln-tags">${tags.join('')}</div>`:''}
    </div>
    <aside class="ln-margin">${marginNotes(t)}</aside>
    <div class="t-actions">
      ${t.due?`<button class="lbl ${t.remind?'on':''}" data-act="bell" title="Toggle reminder" aria-pressed="${!!t.remind}">${onDay?dayIcon('bell'):t.remind?'bell on':'bell'}</button>`:''}
      ${t.due&&!t.done?'<button class="lbl" data-act="snooze" title="Snooze 1 hour">+1h</button>':''}
      <button class="lbl ${open?'on':''}" data-act="open" title="${open?'Close details':'Edit details'}">${onDay?dayIcon(open?'close':'pen'):open?'close':'edit'}</button>
      <button class="lbl danger" data-act="del" title="Delete">${onDay?dayIcon('del'):'×'}</button>
    </div>${open?taskDrawer(t):''}</div>`;
}

function taskDrawer(t){
  const deps=(t.blockedBy||[]).map(taskById).filter(Boolean);
  const pickable=db.tasks.filter(x=>x!==t&&!x.done&&!deps.includes(x)&&!x.blockedBy?.includes(t.id));
  return `<div class="t-drawer">
    <datalist id="peopleList">${people().map(p=>`<option value="${esc(p)}">`).join('')}</datalist>
    <label class="td-f td-wide"><span>Task</span><input name="text" value="${esc(t.text)}"></label>
    <label class="td-f"><span>Due</span><input type="datetime-local" name="due" value="${t.due?toLocalInput(t.due):''}"></label>
    <div class="td-f"><span>Priority</span><div class="td-seg">${[1,2,3].map(p=>`<button type="button" data-pri="${p}" class="${t.pri===p?'on':''} pr${p}">${['Low','Medium','High'][p-1]}</button>`).join('')}</div></div>
    <label class="td-f"><span>Repeat</span><select name="repeat"><option value="">Never</option>${Object.entries(REPEATS).map(([k,v])=>`<option value="${k}" ${t.repeat===k?'selected':''}>${v}</option>`).join('')}</select></label>
    <label class="td-f"><span>Estimate (min)</span><input type="number" min="0" step="5" name="est" value="${esc(t.est||'')}" placeholder="30"></label>
    <label class="td-f"><span>Waiting on</span><input name="who" list="peopleList" placeholder="Someone, e.g. Justas" value="${esc(t.who)}" autocomplete="off"></label>
    <label class="td-f"><span>Tags</span><input name="tags" value="${esc(t.tags.map(g=>'#'+g).join(' '))}" placeholder="#work"></label>
    <label class="td-f td-check"><input type="checkbox" name="remind" ${t.remind?'checked':''} ${t.due?'':'disabled'}><em>Remind me at the due time</em></label>
    <div class="td-f td-wide"><span>Depends on</span>
      <div class="td-chips">${deps.map(b=>`<span class="pill p-block ${b.done?'cleared':''}">${b.done?'✓':'⛓'} ${esc(b.text)}<button type="button" data-unblock="${esc(b.id)}" title="Remove dependency">×</button></span>`).join('')}
      ${pickable.length?`<select name="block"><option value="">+ this can’t start until…</option>${pickable.map(x=>`<option value="${esc(x.id)}">${esc(x.text)}</option>`).join('')}</select>`:''}</div></div>
    <div class="td-f td-wide"><span>Steps</span>
      <div class="td-subs">${(t.subs||[]).map(s=>`<div class="td-sub ${s.done?'done':''}"><input type="checkbox" data-sub="${esc(s.id)}" ${s.done?'checked':''}><em>${esc(s.text)}</em><button type="button" data-delsub="${esc(s.id)}" title="Remove">×</button></div>`).join('')}
      <input name="newsub" placeholder="Add a step and press Enter" autocomplete="off"></div></div>
    <label class="td-f td-wide"><span>Notes</span><textarea name="memo" rows="2" placeholder="Context, links, the thing you’ll forget by Thursday…">${esc(t.memo)}</textarea></label>
    <div class="td-foot"><span class="muted-i">${t.created?'Created '+fmtAgo(t.created):''}${t.nudged?' · nudged '+fmtAgo(t.nudged):''}</span>
      <span><button type="button" class="lbl" data-act="dup">Duplicate</button><button type="button" class="lbl" data-act="tomorrow">Push to tomorrow</button><button type="button" class="btn" data-act="close">Done editing</button></span></div>
  </div>`;
}
function drawerChange(el,t){
  const v=el.value;
  if(el.dataset.sub)t.subs.find(s=>s.id===el.dataset.sub).done=el.checked;
  else switch(el.name){
    case 'text': if(v.trim())t.text=v.trim();break;
    case 'due':
      t.due=v?new Date(v).getTime():null;
      t.notified=false;
      if(!t.due)t.remind=false;
      else if(t.remind===false&&!t.dueSet)t.remind=true;
      t.dueSet=true;break;
    case 'repeat':t.repeat=v||null;break;
    case 'est':t.est=Math.max(0,parseInt(v)||0)||null;break;
    case 'who':t.who=v.trim().replace(/^@/,'').replace(/^\w/,c=>c.toUpperCase())||null;break;
    case 'tags':t.tags=[...new Set(v.split(/[\s,]+/).map(g=>g.replace(/^#/,'').toLowerCase()).filter(Boolean))];break;
    case 'remind':t.remind=el.checked;t.notified=false;break;
    case 'memo':t.memo=v.trim()||null;break;
    case 'block':if(v)t.blockedBy=[...new Set([...(t.blockedBy||[]),v])];break;
    default:return;
  }
  save();render();
}
function copyTask(t){
  return {...structuredClone(t),id:uid(),created:Date.now(),done:false,doneAt:null,notified:false};
}
function drawerClick(e,t){
  const data=e.target.dataset;
  if(data.pri)t.pri=+data.pri;
  else if(data.unblock)t.blockedBy=t.blockedBy.filter(id=>id!==data.unblock);
  else if(data.delsub)t.subs=t.subs.filter(s=>s.id!==data.delsub);
  else if(data.act==='close')openTask=null;
  else if(data.act==='tomorrow'){
    const d=startOfDay(),when=t.due?new Date(t.due):null;
    d.setDate(d.getDate()+1);
    d.setHours(when?.getHours()??9,when?.getMinutes()??0);
    t.due=d.getTime();t.notified=false;
    toast('Pushed',t.text+' · '+fmtWhen(t.due));
  }else if(data.act==='dup'){
    const c=copyTask(t);
    db.tasks.push(c);openTask=c.id;toast('Duplicated',c.text);
  }else return;
  save();render();
}
function nextDue(ts,rep){
  const d=new Date(ts);
  do{
    if(rep==='monthly')d.setMonth(d.getMonth()+1);
    else if(rep==='weekly')d.setDate(d.getDate()+7);
    else{
      d.setDate(d.getDate()+1);
      if(rep==='weekdays')while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()+1);
    }
  }while(d.getTime()<Date.now()-DAY);
  return d.getTime();
}
function undo(fn){
  const store=db;
  return [{label:'Undo',fn:()=>{if(store===db){fn();save();render()}}}];
}
function completeTask(t,row){
  t.done=!t.done;
  t.doneAt=t.done?Date.now():null;
  if(openTask===t.id)openTask=null;
  if(!t.done){save();render();return}
  let spawned;
  if(t.repeat){
    spawned=copyTask(t);
    spawned.nudged=null;
    spawned.due=nextDue(t.due??Date.now(),t.repeat);
    spawned.subs?.forEach(s=>s.done=false);
    db.tasks.push(spawned);
  }
  save();
  row.classList.add('leaving');
  const freed=db.tasks.filter(x=>!x.done&&x.blockedBy?.includes(t.id)&&!isBlocked(x));
  const body=t.text+(spawned?' · next '+fmtWhen(spawned.due):'')+(freed.length?' · unblocked: '+freed.map(x=>x.text).join(', '):'');
  toast(freed.length?'Dominoes falling.':DONE_QUIPS[Math.floor(Math.random()*DONE_QUIPS.length)],body,undo(()=>{
    t.done=false;t.doneAt=null;
    if(spawned)db.tasks=db.tasks.filter(x=>x!==spawned);
  }));
  setTimeout(()=>{if(row.isConnected)render()},280);
}
function editTask(t,label){
  const input=document.createElement('input');
  input.type='text';input.className='t-edit';
  input.value=[t.text,...t.tags.map(g=>'#'+g)].join(' ');
  label.replaceWith(input);input.focus();input.select();
  input.onkeydown=e=>{
    if(e.key==='Escape'){input.onblur=null;render()}
    if(e.key==='Enter')input.blur();
  };
  input.onblur=()=>{
    const v=input.value.trim();
    if(v){
      const p=parseQuick(v);
      t.text=p.text||t.text;t.tags=p.tags;
      if(p.due)Object.assign(t,{due:p.due,end:p.end,remind:true,notified:false});
      if(v.includes('!'))t.pri=p.pri;
      for(const k of ['who','est','repeat'])if(p[k])t[k]=p[k];
      save();
    }
    render();
  };
}
function nudge(name){
  const tasks=db.tasks.filter(t=>!t.done&&t.who===name);
  const msg=`Hi ${name}, quick nudge on: ${tasks.map(t=>t.text).join('; ')}. Thanks!`;
  tasks.forEach(t=>t.nudged=Date.now());
  save();render();
  navigator.clipboard?.writeText(msg).then(()=>toast('Nudge copied',`Paste it to ${name}. Polite, but persistent.`),()=>toast('Nudged',msg));
}
function bindTaskList(root){
  root.onchange=e=>{
    const row=e.target.closest('.task');
    if(row&&e.target.closest('.t-drawer'))drawerChange(e.target,taskById(row.dataset.id));
  };
  root.onkeydown=e=>{
    if(e.key!=='Enter'||e.target.name!=='newsub'||!e.target.value.trim())return;
    e.preventDefault();
    const t=taskById(e.target.closest('.task').dataset.id);
    (t.subs??=[]).push({id:uid(),text:e.target.value.trim(),done:false});
    save();render();setTimeout(()=>$('[name=newsub]')?.focus(),20);
  };
  root.onclick=e=>{
    const el=e.target,row=el.closest('.task');
    if(el.dataset.nudge)return nudge(el.dataset.nudge);
    if(!row)return;
    const t=taskById(row.dataset.id);
    if(el.closest('.t-drawer'))return drawerClick(e,t);
    if(el.matches('.check'))return completeTask(t,row);
    if(!t.done&&el.closest('.t-text'))return editTask(t,el.closest('.t-text'));
    switch(el.dataset.act){
      case 'open':
        openTask=openTask===t.id?null:t.id;
        render();
        if(openTask)setTimeout(()=>$('.t-drawer [name=text]')?.focus(),20);
        return;
      case 'del':
        db.tasks=db.tasks.filter(x=>x!==t);
        toast('Deleted',t.text,undo(()=>db.tasks.push(t)));break;
      case 'bell':t.remind=!t.remind;t.notified=false;break;
      case 'snooze':
        t.due=Date.now()+3600e3;t.remind=true;t.notified=false;
        toast('Snoozed','See you in an hour.');break;
      default:return;
    }
    save();render();
  };
}
// Small pen drawings for the daybook. Colour follows the current paper and ink.
function dayIcon(name) {
  const paths = {
    pen:'M4 20l4.5-1L21 6.5 17.5 3 5 15.5 4 20Zm1-4.5L8.5 19M15 5.5 18.5 9M12 21h9',
    sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.3 2.3m11.4 11.4L20 20M4 20l2.3-2.3M17.7 6.3 20 4',
    late:'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l3 2',
    blk:'M8 6v12M16 6v12',
    soon:'M3 18h18M2 14h20M6 14a6 6 0 0 1 12 0M12 2v3M4 5l2 2m12 0 2-2',
    add:'M5 12h14M12 5l7 7-7 7',
    bell:'M5 16c2-3 1-5 2-8a5 5 0 0 1 10 0c1 3 0 5 2 8H5m5 3q2 3 4 0',
    del:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    close:'M6 6l12 12M18 6 6 18'
  };
  return `<svg class="day-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}

function summerHills() {
  // Etched fields, cypresses and a little path back up to the house.
  const tree = (x,y,s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0v-18" stroke="currentColor" stroke-width="1.6"/>
    <path fill="currentColor" d="M0-7Q-9-6-6-27L-5-26Q-6-40 0-61Q5-53 5-34L6-36Q10-8 0-7"/>
    <path d="M-3-16l2-6-3 2 3-8-2 2 2-11" stroke="var(--bg)" opacity=".55"/></g>`;
  return `<svg viewBox="0 0 390 178" class="summer-hills" aria-hidden="true" fill="none" stroke-linecap="round">
    <defs>
      <pattern id="field-hatch" width="5" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(26)">
        <path stroke="currentColor" opacity=".46" stroke-width=".8" d="M1 0v9"/></pattern>
      <linearGradient id="hill-fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".16" stop-color="white"/><stop offset=".9" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
      <mask id="hill-mask"><rect width="390" height="178" fill="url(#hill-fade)"/></mask>
    </defs>
    <g mask="url(#hill-mask)">
      <circle cx="252" cy="62" r="34" fill="#eb9458"/>
      <path d="M201 61h41m-18 4h28m14-17h48m-12-4h-29" stroke="var(--bg)" stroke-width="1.4"/>
      <g stroke="currentColor">
        <path d="M112 44q7 0 10 5 2-7 9-10m12-13q5 0 8 4 2-5 7-6m-5 29q4 0 6 3 2-5 7-6" stroke-width="1.5"/>
        <path d="M0 114Q48 79 115 96T235 84Q305 59 390 103V130H0" fill="var(--bg)" stroke-opacity=".54"/>
        <path d="M42 111q40-20 92-10m63-2q62-25 98-20m-42 8q45-11 85 1m-64 5q39-7 75 1" opacity=".38"/>
        <path d="M14 126Q112 93 226 114Q290 90 395 92L390 142H0" fill="var(--bg)"/>
      </g>
      ${tree(75,113,.32)}${tree(84,112,.48)}${tree(94,110,.25)}${tree(287,110,.84)}${tree(305,107,1.2)}${tree(320,105,.65)}
      <g stroke="currentColor" stroke-linejoin="round">
        <path d="M162 108V86l15-14 16 14v22z" fill="var(--bg)"/>
        <path d="M193 86h35v22h-35z" fill="url(#field-hatch)"/>
        <path d="M207 74V65h5v14m-54 9 19-17h37l17 15h-38l-16-13z" fill="#cf693d"/>
        <path fill="currentColor" d="M174 107V96q4-5 7 0v11m-6-19v-5h4v5m22 10v-7h4v7m9 0v-7h4v7"/>
      </g>
      ${tree(132,110,.75)}${tree(147,109,1.08)}${tree(238,109,.5)}
      <g stroke="currentColor">
        <path d="M0 136Q115 87 221 111T395 107V180H0" fill="var(--bg)"/>
        <path d="M8 135Q94 99 175 107Q111 115 77 147Z" fill="url(#field-hatch)" stroke="none"/>
        <path d="M197 109Q304 128 392 105M208 115Q299 137 373 115M242 127q72 16 137-8" opacity=".54"/>
        <path d="M173 107C235 119 117 125 146 163M181 107C270 120 142 136 181 165" stroke-width="1.25"/>
        <path d="M0 119Q81 125 136 159Q77 136 0 135M198 163Q280 124 393 126L386 137Q310 130 198 163" fill="url(#field-hatch)"/>
        <path d="M56 142q34 1 63 15m119 1q52-17 91-15M92 125l-3-8m4 7 4-6m194 29-3-9m6 8 4-6m-24 12 2-5" opacity=".75"/>
      </g>
    </g></svg>`;
}

function dayChapter(label, rows, kind, aside, extra = '') {
  const person = kind === 'who';
  const mark = person ? avatar(label) : dayIcon(kind);
  return `<section class="day-chapter">
    <div class="chap ${kind}"><b>${mark}</b><h2>${person?'Waiting on ':''}${esc(label)}</h2><em>${aside}</em></div>
    ${rows.map(t => taskRow(t, "day")).join('')}${extra}
  </section>`;
}

function viewToday() {
  const sod = startOfDay().getTime();
  const open = db.tasks.filter(t => !t.done);
  const over = open.filter(t => isOver(t) && !t.who && !isBlocked(t)).sort(sortTasks);
  const today = open.filter(t => isToday(t) && !isOver(t) && !t.who && !isBlocked(t)).sort(sortTasks);
  const doneList = db.tasks.filter(t => t.done && t.doneAt >= sod).sort((a, b) => a.doneAt - b.doneAt);
  const waiting = open.filter(t => t.who).sort(sortTasks);
  const blocked = open.filter(t => isBlocked(t) && !t.who).sort(sortTasks);
  const soon = open.filter(t => t.due && t.due >= sod + DAY && t.due < sod + 7 * DAY && !t.who && !isBlocked(t)).sort(sortTasks);
  const onLine = db.tasks.filter(t => t.due && isToday(t));
  const [q, who] = QUOTES[new Date().getDate() % QUOTES.length];
  const now = new Date();
  const load = [...over, ...today].reduce((m, t) => m + (t.est || 0), 0);
  const total = over.length + today.length + doneList.length;
  const byWho=Object.create(null);
  for(const t of waiting)(byWho[t.who]??=[]).push(t);
  const summary = over.length ? `${plural(over.length,'line')} carried over from before. No judgment. Okay, a little.`
    : today.length ? `${plural(today.length,'line')} on today’s page${load>0?', about '+DUR(load)+' of work':''}. Very doable.`
    : 'A blank page today. Suspicious, but we’ll allow it.';
  main.innerHTML = `<div class="fade daybook">
    <header class="db-head">
      <div class="db-num">${String(now.getDate()).padStart(2, '0')}</div>
      <div class="db-meta">
        <div class="eyebrow">${now.toLocaleDateString([], { weekday: 'long' })}<span class="day-in-month"> ${now.getDate()}</span> · ${now.toLocaleDateString([], { month: 'long', year: 'numeric' })}</div>
        <h1 class="db-greet">${greeting()}</h1>
        <p class="db-sum">${summary}</p>
      </div>
      <div class="db-tally" style="--done:${total?100*doneList.length/total:0}%" title="Done today out of today’s lines"><b>${doneList.length}</b><span>/${total}</span><em>struck</em></div>
    </header>
    ${dayLine(onLine)}
    <div id="todayTasks" class="page-lines">
      ${writeLine()}
      ${syntaxHint}
      ${over.length ? dayChapter('Carried over',over,'late',plural(over.length,'line')) : ''}
      ${dayChapter('Today',[...today,...doneList],'sun',
        today.length ? plural(today.length,'line') : doneList.length ? plural(doneList.length,'line')+' done' : '',
        !today.length && (!doneList.length || !over.length) ? `<div class="blank">
          <div><h3>${doneList.length ? 'That’s a wrap.' : 'Room to breathe.'}</h3>
          <p>${doneList.length ? 'All of today’s lines are crossed off.' : over.length || onLine.length ? 'Nothing else on the schedule.' : 'Nothing scheduled for today.'}</p>
          <button type="button" class="day-plan">Plan a task ${dayIcon('add')}</button></div>
          ${summerHills()}</div>` : '')}
      ${Object.entries(byWho).map(([p,ts]) => dayChapter(p,ts,'who',`<button class="lbl" data-nudge="${esc(p)}">Nudge ${esc(p)}</button>`)).join('')}
      ${blocked.length ? dayChapter('Blocked',blocked,'blk',plural(blocked.length,'line')) : ''}
      ${soon.length ? dayChapter('Later this week',soon,'soon',plural(soon.length,'line')) : ''}
    </div>
    <footer class="colophon day-quote"><blockquote>“${esc(q)}”</blockquote><span>${esc(who)}</span></footer>
  </div>`;
  const plan = $('.day-plan');
  if(plan) plan.onclick=()=>{
    const input=$('#quickInput');
    if(!input.value.trim() && !$('#qDate').value && !$('#qTime').value){
      const d=new Date();
      if(d.getHours()===23) d.setMinutes(59,0,0);
      else d.setHours(d.getHours()+1,0,0,0);
      const [date,time]=toLocalInput(d).split('T');
      for(const [id,value] of [['#qDate',date],['#qTime',time]]){
        $(id).value=value;
        $(id).dispatchEvent(new Event('change',{bubbles:true}));
      }
    }
    input.focus();
  };
  bindQuickAdd();
  bindTaskList($('#todayTasks'));
  for(const dot of $$('.dl-t'))dot.setAttribute('aria-label',dot.dataset.tip);
}

const NOTE_COLORS = 6;
const nbById = id => db.notebooks.find(b => b.id === id);
const notesIn = id => db.notes.filter(n => n.notebookId === id);
const lastTouched = list => list.reduce((m,n) => Math.max(m,n.updated),0);
const pad2 = n => String(n).padStart(2,'0');
function roman(n) {
  let s = '';
  for (const [value,mark] of [[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])
    while (n >= value) { s += mark; n -= value; }
  return s;
}
const volOf = b => 'Vol. ' + roman(db.notebooks.indexOf(b)+1);
function checkStats(body) {
  const m = body.match(/^\s*[-*]\s+\[([ x])\]/gim) || [];
  return {total:m.length, done:m.filter(x => /x/i.test(x)).length};
}
function mentions(body) {
  return [...new Set([...body.matchAll(/(?:^|\s)@([\p{L}][\p{L}\w.-]*)/gu)].map(m => m[1].replace(/^\w/,c => c.toUpperCase())))];
}
function viewNotebooks() {
  const books = db.notebooks;
  page.innerHTML = `<div class="fade"><header class="page"><div class="eyebrow">Notebooks</div><h1>The shelf.</h1>
    <p class="lede">${plural(books.length,'volume')}, ${plural(db.notes.length,'page')}. Every thought filed somewhere, eventually.</p></header>
    <div class="shelf-grid cat">${books.map(b => {
      const ns = notesIn(b.id).sort((a,b) => (b.updated||0)-(a.updated||0)), last = lastTouched(ns);
      return `<a class="cover spine-${b.spine}" href="#/notebooks/${esc(b.id)}">
        <div class="plate"><div class="vol">${volOf(b)}</div><div class="cn">${esc(b.name)}</div>
        ${b.blurb ? `<div class="cb">${esc(b.blurb)}</div>` : ''}
        <ul class="nb-peek">${ns.slice(0,3).map(n => `<li>${esc(n.title || 'Untitled')}</li>`).join('') || '<li class="empty">No pages yet — open it and start one.</li>'}</ul></div>
        <div class="cm"><b>${pad2(ns.length)}</b> ${ns.length===1?'page':'pages'}${last?' · '+fmtAgo(last):''}</div></a>`;
    }).join('')}
    <div class="cover blank"><div class="vol">Vol. ${roman(books.length+1)}</div>
    <input type="text" id="newNbInput" placeholder="Name a new notebook" autocomplete="off"><div class="cm">Enter to bind it.</div></div></div></div>`;
  $('#newNbInput').onkeydown = e => {
    if (e.key !== 'Enter') return;
    const name = e.target.value.trim();
    if (!name) return toast('Hmm','A notebook needs a name. Even “Misc” counts.');
    const b = {id:uid(), name, blurb:'', spine:books.length%SPINES, created:Date.now()};
    books.push(b); save();
    toast('Bound',`${volOf(b)}: ${name}. Fresh pages, no pressure.`);
    location.hash = '#/notebooks/'+b.id;
  };
}
function deleteNotebook(b) {
  if (b.id === INBOX) return;
  const moved = notesIn(b.id), index = db.notebooks.indexOf(b);
  if (!confirm(`Delete “${b.name}”? ${moved.length ? plural(moved.length,'note')+' will move to “'+nbById(INBOX).name+'”.' : 'It’s empty anyway.'}`)) return;
  moved.forEach(n => n.notebookId = INBOX);
  db.notebooks.splice(index,1); save();
  location.hash = '#/notebooks';
  toast('Notebook unbound', moved.length ? plural(moved.length,'note')+' rehomed in Loose pages.' : 'Gone without a trace.', undo(() => {
    db.notebooks.splice(index,0,b);
    moved.forEach(n => n.notebookId = b.id);
    location.hash = '#/notebooks/'+b.id;
  }),6000);
}
function newNote(nbId) {
  const [, view, a] = location.hash.split('/');
  if (typeof nbId !== 'string') nbId = view === 'notebooks' && nbById(a) ? a : INBOX;
  const n = { id: uid(), notebookId: nbId, title: '', body: '', tags: [], pinned: false, created: Date.now(), updated: Date.now() };
  db.notes.push(n); save(); previewMode = false;
  location.hash = view === 'notes' ? `#/notes/${n.id}` : `#/notebooks/${nbId}/${n.id}`;
  setTimeout(() => $('#noteTitle')?.focus(), 30);
}

function noteItem(n,i,base,selected,book) {
  const ck = checkStats(n.body);
  return `<a class="note-item ${selected?'on':''} ${n.pinned?'pinned':''}" href="${esc(base+n.id)}" style="--nc:var(--nc${n.color??0})">
    <span class="ni">${pad2(i+1)}</span><div class="nt">${esc(n.title||'Untitled')}</div>
    <div class="ns">${esc(n.body.replace(/[#*>\`\-\[\]]/g,'').slice(0,140))||'<em>Empty, full of potential.</em>'}</div>
    ${ck.total?`<div class="n-prog"><span style="width:${100*ck.done/ck.total}%"></span></div>`:''}
    <div class="nm">${book?'':`<span class="vol-tag">${esc(nbById(n.notebookId)?.name)}</span> · `}${fmtAgo(n.updated)}${n.tags.length?' · '+esc(n.tags.map(t=>'#'+t).join(' ')):''}${ck.total?` · ${ck.done}/${ck.total} ✓`:''}${mentions(n.body).map(avatar).join('')}</div></a>`;
}
function viewNotes(id,nbId) {
  const book = nbById(nbId);
  if (nbId && !book) { location.hash = '#/notebooks'; return; }
  const pool = book ? notesIn(book.id) : db.notes;
  const raw = $('#noteSearch')?.value || '', q = raw.toLowerCase();
  const notes = pool.filter(n => (n.title+' '+n.body+' '+n.tags.join(' ')).toLowerCase().includes(q))
    .sort((a,b) => (b.pinned-a.pinned)||(b.updated-a.updated));
  const note = pool.find(n => n.id === id) || (!id && notes[0]) || null;
  const base = book ? `#/notebooks/${book.id}/` : '#/notes/';
  if (!id && note && !matchMedia('(max-width:980px)').matches) history.replaceState(null,'',base+note.id);
  const rerender = () => viewNotes(id,book?.id);
  page.innerHTML = `<div class="fade life notes-v2 ${id && note?'note-open':''}">
    <a class="notes-back" href="${esc(base.slice(0,-1))}">← ${book?esc(book.name):'All notes'}</a>
    <header class="page ${book?'book spine-'+book.spine:''}">${book ? `
      <div class="eyebrow"><a href="#/notebooks" class="crumb">Notebooks</a> / ${volOf(book)}</div>
      <input type="text" class="h1-input" id="nbName" value="${esc(book.name)}" aria-label="Notebook name">
      <input type="text" class="lede-input" id="nbBlurb" value="${esc(book.blurb)}" placeholder="Add a one-line description. Or don’t; mystery is fine.">
      <div class="page-actions"><span class="swatches">${Array.from({length:SPINES},(_,i)=>`<button class="swatch spine-${i} ${book.spine===i?'on':''}" data-spine="${i}" title="Cover colour"></button>`).join('')}</span>
      ${book.id===INBOX?'':'<button class="lbl danger" id="delNb">Delete notebook</button>'}</div>` :
      `<div class="eyebrow">Notes</div><h1>All notes.</h1><p class="lede">Every page from every notebook, spread out on one desk.</p>`}</header>
    <div class="notes-layout"><div><div style="display:flex;gap:8px;margin-bottom:12px">
    <input type="search" id="noteSearch" aria-label="Search notes" placeholder="Search ${book?'this notebook':'notes'}${matchMedia('(max-width:980px)').matches?'':'  ( / )'}" value="${esc(raw)}">
    <button class="btn" id="newNote" title="New note (N)">New</button></div>
    <div class="note-list">${notes.map((n,i)=>noteItem(n,i,base,n===note,book)).join('') ||
      `<div class="empty"><div class="big">${q?'No matches.':book?'Blank pages.':'No notes.'}</div>${q?'Try fewer, braver words.':'Choose New to write the first one.'}</div>`}</div></div>
    ${note?editorHtml(note):'<div class="editor"><div class="empty" style="margin:auto"><div class="big">A blank page.</div>The most intimidating thing in the world. Press <kbd>N</kbd>.</div></div>'}</div></div>`;
  if (book) {
    $('#nbName').oninput = e => { if(e.target.value.trim()){ book.name=e.target.value.trim(); save(); } };
    $('#nbName').onblur = e => e.target.value=book.name;
    $('#nbBlurb').oninput = e => { book.blurb=e.target.value.trim(); save(); };
    for (const btn of $$('.swatch',page)) btn.onclick = () => { book.spine=+btn.dataset.spine; save(); rerender(); };
    if ($('#delNb')) $('#delNb').onclick = () => deleteNotebook(book);
  }
  $('#noteSearch').oninput = e => {
    const pos=e.target.selectionStart;
    rerender(); $('#noteSearch').focus(); $('#noteSearch').setSelectionRange(pos,pos);
  };
  $('#newNote').onclick = () => newNote(book?.id || INBOX);
  if (note) bindEditor(note,book,rerender);
}

function editorHtml(n) {
  const words = (n.body.match(/\S+/g) || []).length;
  const ck = checkStats(n.body), who = mentions(n.body);
  const linked = db.tasks.filter(t => t.noteId === n.id);
  return `<div class="editor ${previewMode ? 'reading' : 'writing'}" style="--nc:var(--nc${n.color ?? 0})">
    <div class="bar">
      <span class="status" id="saveStatus">${previewMode ? 'Reading' : 'Editing'} · saved ${fmtAgo(n.updated)}</span>
      <span class="bar-actions">
        <span class="n-colors">${Array.from({ length: NOTE_COLORS }, (_, i) => `<button class="n-color ${(n.color ?? 0) === i ? 'on' : ''}" data-color="${i}" style="--nc:var(--nc${i})" title="Paper colour"></button>`).join('')}</span>
        <select class="nb-select" id="nbSelect" title="Filed in">
          ${db.notebooks.map(b => `<option value="${esc(b.id)}" ${b.id === n.notebookId ? 'selected' : ''}>${esc(volOf(b))} · ${esc(b.name)}</option>`).join('')}
        </select>
        <button class="lbl ${n.pinned ? 'on' : ''}" id="pinBtn" title="Keep at the top">${n.pinned ? 'Pinned' : 'Pin'}</button>
        <button class="lbl edit-toggle ${previewMode ? '' : 'on'}" id="previewBtn" title="Ctrl+E">${previewMode ? '✎ Edit' : 'Read'}</button>
        <button class="lbl" id="toTasks" title="Turn unchecked items into tasks">To tasks</button>
        <button class="lbl danger" id="delNote">Delete</button>
      </span>
    </div>
    ${ck.total ? `<div class="n-stamp" title="${ck.done} of ${ck.total} ticked"><b>${ck.done}</b>/${ck.total} ticked</div>` : ''}
    <input type="text" class="title" id="noteTitle" placeholder="Untitled masterpiece" value="${esc(n.title)}">
    <input type="text" class="tags" id="noteTags" placeholder="#add #tags" value="${esc(n.tags.map(t => '#' + t).join(' '))}">
    ${who.length ? `<div class="n-people">Mentions ${who.map(p => `<a class="pill p-who" href="#/tasks/who/${encodeURIComponent(p)}">${avatar(p)}${esc(p)}</a>`).join('')}</div>` : ''}
    ${previewMode ? `<div class="preview" id="preview" title="Double-click to edit">${md(n.body) || '<p class="muted-i">Nothing here yet. Double-click to start writing.</p>'}</div>`
                 : `<textarea class="body" id="noteBody" placeholder="Start typing. Markdown works: # heading, **bold**, - [ ] checklist, @Justas to mention someone…">${esc(n.body)}</textarea>`}
    ${linked.length ? `<div class="n-linked"><h4>Tasks born here</h4>${linked.map(t => `<a href="#/tasks/all" class="${t.done ? 'done' : ''}"><i>${t.done ? '✓' : '○'}</i>${esc(t.text)}${t.who ? avatar(t.who) : ''}</a>`).join('')}</div>` : ''}
    <div class="foot"><span id="wc">${plural(words, 'word')} · ~${Math.max(1, Math.round(words / 220))} min read</span><span>Created ${new Date(n.created).toLocaleDateString()}</span></div>
  </div>`;
}

function bindEditor(n,book,rerender) {
  function touch() {
    n.updated = Date.now(); save();
    $('#saveStatus').textContent = 'Saved · just now';
    const title = $('.note-item.on .nt');
    if (title) title.textContent = n.title || 'Untitled';
  }
  $('#noteTitle').oninput = e => { n.title=e.target.value; touch(); };
  $('#noteTags').onkeydown = e => { if(e.key==='Enter') e.target.blur(); };
  $('#noteTags').onchange = e => {
    n.tags = [...new Set(e.target.value.split(/[\s,]+/).map(t => t.replace(/^#/,'').toLowerCase()).filter(Boolean))];
    touch(); rerender();
  };
  const body = $('#noteBody');
  if (body) {
    body.oninput = () => {
      n.body = body.value; touch();
      const w = (n.body.match(/\S+/g)||[]).length;
      $('#wc').textContent = `${plural(w,'word')} · ~${Math.max(1,Math.round(w/220))} min read`;
    };
    body.onkeydown = e => {
      if (e.key !== 'Enter') return;
      const before = body.value.slice(0, body.selectionStart);
      const line = before.split('\n').pop();
      const m = line.match(/^(\s*[-*]\s+(\[[ x]\]\s+)?)(.*)$/i);
      if (!m) return;
      e.preventDefault();
      if (!m[3].trim()) body.setRangeText('', body.selectionStart - line.length, body.selectionStart, 'end');
      else body.setRangeText('\n' + m[1].replace(/\[x\]/i, '[ ]'), body.selectionStart, body.selectionEnd, 'end');
      body.dispatchEvent(new Event('input'));
    };
  } else {
    $('#preview').onchange = e => {
      if (!e.target.matches('input[data-line]')) return;
      const lines = n.body.split('\n'), i = +e.target.dataset.line;
      lines[i] = lines[i].replace(/\[[ x]\]/i,e.target.checked?'[x]':'[ ]');
      n.body = lines.join('\n'); touch(); rerender();
    };
    $('#preview').ondblclick = e => { if(!e.target.closest('a,input')) $('#previewBtn').click(); };
  }
  $('#previewBtn').onclick = () => {
    previewMode = !previewMode; rerender();
    if(!previewMode) setTimeout(()=>$('#noteBody')?.focus(),20);
  };
  for(const btn of $$('.n-color',page)) btn.onclick = () => { n.color=+btn.dataset.color; touch(); rerender(); };
  $('#pinBtn').onclick = () => { n.pinned=!n.pinned; touch(); rerender(); };
  $('#nbSelect').onchange = e => {
    const from=n.notebookId, to=nbById(e.target.value);
    n.notebookId=to.id; touch();
    if(book) location.hash=`#/notebooks/${to.id}/${n.id}`;
    else rerender();
    toast('Refiled',`Now in ${volOf(to)}, ${to.name}.`,undo(()=>{
      n.notebookId=from;
      if(book) location.hash=`#/notebooks/${from}/${n.id}`;
    }));
  };
  $('#delNote').onclick = () => {
    const back=book?'#/notebooks/'+book.id:'#/notes';
    db.notes.splice(db.notes.indexOf(n),1); save(); location.hash=back;
    toast('Note deleted',n.title||'Untitled',undo(()=>{
      db.notes.push(n); location.hash=back+'/'+n.id;
    }),6000);
  };
  $('#toTasks').onclick = () => {
    const items=[...n.body.matchAll(/^\s*[-*]\s+\[ \]\s+(.+)$/gm)].map(m=>m[1]);
    if(!items.length) return toast('Nothing to convert','Add some “- [ ] item” lines first.');
    for(const item of items) {
      const p=parseQuick(item);
      db.tasks.push({id:uid(),text:p.text,due:p.due,remind:!!p.due,pri:p.pri,tags:[...new Set([...p.tags,...n.tags])],
        who:p.who,est:p.est,repeat:p.repeat,noteId:n.id,done:false,created:Date.now(),notified:false});
    }
    save(); rerender();
    toast('Promoted',`${plural(items.length,'checklist item')} became real tasks. They grow up so fast.`,[{label:'View',fn:()=>location.hash='#/tasks/all'}]);
  };
}

function mount(fn){
 main.innerHTML='<div class="fade">'+fn()+'</div>';
 const txn=$('form[data-add=transactions]');if(txn)txn.id='txnForm';
}
const viewTravel=()=>travelScreen();
const viewMoney=()=>mount(financeView),viewAssets=viewMoney,viewSubs=viewMoney,viewCoupons=viewMoney,viewPlate=viewMoney;
function makeTask(parsed){
 return {...parsed,id:uid(),created:Date.now(),remind:!!parsed.due,done:false,notified:false,blockedBy:[],subs:[]};
}
function ledgerRows(){
 return (db.txns||[]).map(t=>({...t,due:day(t.at||t.due),name:t.note??t.name,category:t.cat??t.category,kind:({in:'Income',out:'Expense',xfer:'Transfer'})[t.type]||t.kind}));
}
function envelopes(month){
 const b=db.budgets||{};
 return [...Object.entries(b).filter(([,v])=>typeof v==='number').map(([name,amount])=>({name,amount})),...(b.envelopes||[]).filter(x=>x.month===month)];
}
function financeItems(route){
 const items=db[route]||[];
 if(route==='assets')return items.map(a=>({...a,amount:a.cost??a.amount}));
 if(route==='subs')return activeSubs().map(s=>({...s,due:day(s.next||s.due)}));
 return items;
}
function bindRoute(){
 return location.hash.slice(2).split('/');
}
function addEntry(k,x,id){
 const [route,arg,sub]=bindRoute();
 if('amount' in x)x.amount=Number(x.amount);
 switch(k){
 case 'watch':
  if(x.cover&&!coverURL(x))return toast('Use an HTTP or HTTPS cover URL.');
  {
   const {hit,...fields}=x;
   const item={...fields,title:x.name,kind:'movie',episode:+x.episodes,added:Date.now(),season:1,ownCover:!!x.cover,...hit};
   if(x.cover)item.poster=x.cover;
   db.watched.push({...item,watchedAt:Date.now(),count:1});
  }break;
 case 'trips':db.trips.push({...x,place:x.name});break;
 case 'grocery':db.grocery.items.push(x);break;
 case 'subs':{
  if(!x.due)return toast('Choose a renewal date.');
  const next=fromIso(x.due),trial=x.cycle==='Trial';
  db.subs.push({id:x.id,name:x.name,amount:x.amount,cycle:trial?'monthly':x.cycle.toLowerCase(),next,trialEnd:trial?next:null,start:Date.now(),created:Date.now(),paused:false,warned:0,spine:db.subs.length%SPINES});break;
 }
 case 'assets':db.assets.push({...x,cost:x.amount,uses:[],created:Date.now(),spine:db.assets.length%SPINES});break;
 case 'budgets':db.budgets??={};if(x.name==='envelopes'||x.name==='__proto__')return toast('Choose another category.');db.budgets[x.name]=x.amount;break;
 case 'transactions':{
  if(!x.due)return toast('Choose a date.');
  if(!Number.isFinite(x.amount)||x.amount<=0)return toast('Enter an amount greater than zero.');
  db.txns??=[];
  const t=addTxn({id:x.id,note:x.name,amount:x.amount,at:fromIso(x.due),cat:x.category,type:x.kind==='Expense'?'out':'in',accountId:x.accountId});
  if(x.cinema&&t.type==='out'&&x.category.trim().toLowerCase()==='entertainment'){
   t.cinemaId=x.cinema;t.visitId=uid();window.cinemaSyncVisit(db,t);
  }break;
 }
 case 'visits':
  (db.visits??=[]).push({...x,parent:arg});db.txns??=[];
  addTxn({note:x.name,type:'out',cat:'Entertainment',amount:x.amount,cinemaId:arg,visitId:x.id});
  {
    let film=db.watchlist.find(w=>!w.rewatch&&w.title?.toLowerCase()===x.name.toLowerCase());
    if(!film){film={id:uid(),kind:'movie',title:x.name,added:Date.now()};db.watchlist.push(film)}
    film.booking={vid:x.id,cid:arg,cinema:db.cinemas.find(c=>c.id===arg)?.name,at:x.due,seats:x.seat,price:x.amount};
  }break;
 case 'redeem':{
  const v=db.vouchers.find(v=>v.id===id);
  if(x.amount>+v.amount||x.amount<=0)return toast('Check the voucher balance.');
  v.amount=r2(v.amount-x.amount);
  (v.used??=[]).push({at:Date.now(),saved:x.amount,on:x.on||today(),where:x.name});break;
 }
 case 'apps':
  x.tab=arg||'bus';
  if(Array.isArray(db.apps))db.apps.push(x);
  else {db.apps??={bus:[],hotel:[]};const groups=db.apps[x.tab==='hotel'?'hotel':'bus']??=[];let g=groups.find(g=>g.g==='Saved');if(!g)groups.push(g={g:'Saved',apps:[]});g.apps.push(x)}break;
 case 'plans':(db.plans??=[]).push({...x,parent:arg,tab:tripTab(sub)});break;
 default:(db[k]??=[]).push(x);
 }
 const stored=save();
 if(k==='transactions'){
   if(stored===false){
     removeTxn(db.txns.find(t=>t.id===x.id));
     if(db.visits)db.visits=db.visits.filter(v=>v.tx!==x.id);
     return;
   }
   if(x.due.slice(0,7)!==(arg||today().slice(0,7)))location.hash='#/money/'+x.due.slice(0,7);
   else render();
   toast('Transaction added',x.name+' · '+cash(x.amount));
   return;
 }
 render();if(stored!==false)toast('Added.');
}

// Calendar is a projection of the task ledger. Only week navigation is local.
let calAnchor = null;
function calHue(t) {
  const key = t.tags?.[0] || t.who || t.text || '';
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 360;
  return h;
}
function untilTxt(ts, now = Date.now()) {
  const m = Math.round((ts - now) / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `in ${m}m`;
  if (m < 1440) return `in ${Math.floor(m / 60)}h ${m % 60}m`;
  return `in ${Math.round(m / 1440)}d`;
}

function viewCalendar() {
  const H0 = 7, H1 = 23, PX = 48, now = Date.now();
  const first = startOfDay(calAnchor ?? now);
  first.setDate(first.getDate() - (first.getDay() + 6) % 7);
  const ws = first.getTime();
  const dateAt = offset => {
    const d = new Date(ws);
    d.setDate(d.getDate() + offset);
    return d.getTime();
  };
  const days = Array.from({length: 7}, (_, i) => dateAt(i));
  const we = dateAt(7), last = new Date(days[6]), sod = startOfDay(now).getTime();
  const week = Math.ceil(((ws - new Date(first.getFullYear(), 0, 1)) / DAY + 1) / 7);
  const shortDate = d => d.toLocaleDateString([], {day:'numeric', month:'short'});
  const range = first.getMonth() === last.getMonth()
    ? `${first.getDate()} – ${last.getDate()} ${first.toLocaleDateString([], {month:'long'})}`
    : `${shortDate(first)} – ${shortDate(last)}`;
  const evs = db.tasks.filter(t => t.due && t.due >= ws && t.due < we);
  const meets = evs.filter(t => t.end), pins = evs.filter(t => !t.end);
  const booked = meets.reduce((s, t) => s + (t.end - t.due), 0);
  const upcoming = db.tasks.filter(t => !t.done && t.due && (t.end || t.due) >= now)
    .sort((a,b) => a.due - b.due).slice(0,5);
  const y = ts => {
    const d = new Date(ts);
    return Math.min(H1 - H0, Math.max(0, d.getHours() + d.getMinutes() / 60 - H0)) * PX;
  };
  const nowY = y(now);
  const weekday = d => new Date(d).toLocaleDateString([], {weekday:'short'});
  function column(day, index) {
    const list = evs.filter(t => t.due >= day && t.due < (days[index+1] ?? we)).sort((a,b) => a.due - b.due);
    // Reuse the first available lane. The busiest overlap sets the whole day's scale.
    const lanes = [];
    const placed = list.filter(t => t.end).map(t => {
      let i = lanes.findIndex(end => end <= t.due);
      if (i < 0) i = lanes.length;
      lanes[i] = t.end;
      return {t, i};
    });
    const n = Math.max(1, lanes.length);
    const cutoff = new Date(day).setHours(H1);
    const blocks = placed.map(({t, i}) => {
      const h = Math.max(24, (Math.min(t.end, cutoff) - t.due) / 36e5 * PX - 3);
      const live = now >= t.due && now < t.end;
      return `<a class="cal-ev meet ${n > 1 ? 'narrow' : ''} ${t.done ? 'done' : ''} ${live ? 'live' : ''} ${h < 40 ? 'slim' : ''}" href="#/tasks/all" data-id="${esc(t.id)}"
        style="top:${y(t.due)}px;height:${h}px;left:calc(${i / n * 100}% + 3px);width:calc(${100 / n}% - 6px);--h:${calHue(t)}"
        title="${esc(t.text)} · ${hm(t.due)}–${hm(t.end)}">
        <b>${esc(t.text)}</b><span>${hm(t.due)} – ${hm(t.end)}</span>${t.who ? `<em>${avatar(t.who)}${esc(t.who)}</em>` : ''}${live ? '<i class="cal-live">live</i>' : ''}</a>`;
    }).join('');
    const flags = list.filter(t => !t.end).map(t =>
      `<a class="cal-ev pin ${y(t.due) < 16 ? 'early' : ''} ${t.done ? 'done' : ''} ${t.pri > 1 ? 'hot' : ''}" href="#/tasks/all" data-id="${esc(t.id)}" style="top:${y(t.due)}px" title="${esc(hm(t.due) + ' · ' + t.text)}"><i></i><span>${hm(t.due).replace(/:00/, '')}</span><b>${esc(t.text)}</b></a>`).join('');
    const isT = day === sod;
    return `<div class="cal-col ${isT ? 'today' : ''} ${index >= 5 ? 'wkend' : ''} ${day < sod ? 'past' : ''}" data-day="${day}">
      ${isT ? `<div class="cal-now" style="top:${nowY}px"><i>${hm(now)}</i></div>` : ''}${blocks}${flags}</div>`;
  }
  const cards = upcoming.map((t,i) => `<li class="${t.end ? 'm' : 'r'}" role="link" tabindex="0" data-id="${esc(t.id)}" style="--h:${calHue(t)}">
    <em>${i === 0 ? 'Next' : untilTxt(t.due,now)}</em><b>${esc(t.text)}</b>
    <span>${weekday(t.due)} ${hm(t.due)}${t.end ? ' · ' + durTxt(t.end - t.due) : ''}</span>${i === 0 ? `<i>${untilTxt(t.due,now)}</i>` : ''}</li>`).join('');
  main.innerHTML = `<div class="cal fade">
    <header class="cal-head">
      <div>
        <div class="eyebrow">Calendar · week ${week}</div>
        <h1>${esc(range)}<span>${first.getFullYear()}</span></h1>
        <p class="cal-sum">${meets.length ? `${plural(meets.length, 'meeting')}, ${durTxt(booked)} booked` : 'No meetings. Suspiciously peaceful.'}${pins.length ? ' · ' + plural(pins.length, 'reminder') : ''}.</p>
      </div>
      <nav class="cal-nav"><button data-w="-1" aria-label="Previous week">←</button><button data-w="0">This week</button><button data-w="1" aria-label="Next week">→</button></nav>
    </header>
    ${cards ? `<ol class="cal-next">${cards}</ol>` : ''}
    <div class="cal-grid" style="--px:${PX}px;--rows:${H1 - H0}">
      <div class="cal-days"><span></span>${days.map(d => `<span class="${d === sod ? 'today' : ''}"><small>${weekday(d)}</small><b>${new Date(d).getDate()}</b></span>`).join('')}</div>
      <div class="cal-body">
        <div class="cal-hours">${hourLabels()}</div>
        ${days.map(column).join('')}
      </div>
    </div>
    <p class="cal-tip">Click an empty slot to book 30 minutes. Or type <code>6-6:30pm</code> in any task line.</p>
  </div>`;
  function hourLabels() {
    return Array.from({length:H1-H0}, (_,i) => {
      const h = H0 + i;
      return `<span>${h === 12 ? 'noon' : (h % 12 || 12) + (h < 12 ? 'a' : 'p')}</span>`;
    }).join('');
  }
  $$('.cal-nav button').forEach(b => b.onclick = () => {
    const w = +b.dataset.w;
    calAnchor = w === 0 ? null : dateAt(w * 7);
    render();
  });
  $$('.cal [data-id]').forEach(el => {
    el.onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      openTask = el.dataset.id;
      location.hash = '#/tasks/all';
    };
    if (el.matches('li')) el.onkeydown = e => { if (e.key === 'Enter') el.click(); };
  });
  $$('.cal-col').forEach(col => col.onclick = e => {
    if (e.target !== col) return;
    const mins = Math.round((e.offsetY / PX) * 2) * 30 + H0 * 60;
    const start = new Date(+col.dataset.day).setHours(0, mins, 0, 0);
    const end = start + 30 * 60000;
    const text = prompt(`Book ${hm(start)} – ${hm(end)}`, '');
    if (!text?.trim()) return;
    const p = parseQuick(text);
    db.tasks.push({id:uid(), text:p.text || text.trim(), due:start, end, remind:true, pri:p.pri,
      tags:p.tags, who:p.who, est:30, repeat:null, done:false, created:Date.now(), notified:false});
    save();
    render();
    toast('Booked', `${text.trim()} · ${hm(start)}`);
  });
  if (sod >= ws && sod < we) $('.cal-body').scrollTop = Math.max(0, nowY - 120);
}

function coverURL(x){
 const raw=x.cover||x.poster||x.artworkUrl100?.replace('100x100','300x450')||x.image?.medium||
  x.images?.jpg?.image_url||x.posterImage?.medium||x.original?.source||x.thumbnail?.source||
  (x.commonsFile&&'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(x.commonsFile)+'?width=500');
 if(/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(raw))return raw;
 try{const u=new URL(raw);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}
}
function poster(x){
 const url=coverURL(x),name=String(x.title||x.name||'—');
 const hue=Array.from(name).reduce((a,c)=>(a*31+c.codePointAt(0))%360,0);
 return '<div aria-hidden="true" class="gs-cover noart" style="--h:'+hue+'">'+esc(name)+(url?'<img loading="lazy" referrerpolicy="no-referrer" alt="" src="'+esc(url)+'">':'')+'</div>';
}
document.addEventListener('error',e=>{if(e.target.matches?.('.gs-cover img'))e.target.remove()},true);
function ring(value,total){
 const pct=Math.min(100,Math.max(0,100*value/total||0));
 return `<svg class="ring${pct===100?' paid':''}" width="36" viewBox="0 0 36 36" role="img" aria-label="${Math.round(pct)}%" fill="none" stroke="currentColor" stroke-width="3"><circle cx="18" cy="18" r="15" opacity=".15" pathLength="100"/><circle cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 18 18)"/></svg>`;
}
function dish(){
 const id='dish-'+uid();
 return `<div aria-hidden="true" class="gs-place"><svg class="cutl fork" viewBox="0 0 24 150"><path d="M4 12V43Q12 60 20 43V12M12 12V138"/></svg><svg class="dish" viewBox="0 0 100 100"><defs><radialGradient id="${id}"><stop stop-color="var(--surface)"/><stop offset=".75" stop-color="var(--faint)"/><stop offset=".9" stop-color="var(--surface)"/></radialGradient></defs><circle cx="50" cy="50" r="48" fill="url(#${id})" stroke="var(--line)"/></svg><svg class="cutl spoon" viewBox="0 0 24 150"><ellipse cx="12" cy="33" rx="10" ry="22"/><path d="M12 55V138"/></svg></div>`;
}
function boarding(x){
 return Number.isFinite(x.readiness)?'<span class="bp-ring">'+ring(x.readiness,100)+'</span>':'';
}
function thread(trips){
 if(trips.length<2)return '';
 const w=300,H=36;
 return `<svg width="100%" height="36" aria-hidden="true" viewBox="0 0 ${w} ${H}"><path class="th-p" stroke="#b45143" fill="none" d="M6 18 C100 -25 200 61 294 18"/>${trips.map((_,i)=>{const t=i/(trips.length-1);return `<circle cx="${6+282*t+18*t*t-12*t*t*t}" cy="${18+129*t*(1-t)*(2*t-1)}" r="3" fill="#b45143"/>`}).join('')}</svg>`;
}

// ---- lookup: iTunes (films), TVMaze (series), Jikan / MyAnimeList (anime). All keyless + CORS-friendly.
const lookCache = new Map();
const getJson = async url => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.json(); };
async function lookTitles(q) {
  const key = q.toLowerCase().trim();
  if (lookCache.has(key)) return lookCache.get(key);
  const enc = encodeURIComponent(q.trim());
  const strip = s => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const [mv, tv, an] = await Promise.allSettled([
    getJson(`https://itunes.apple.com/search?media=movie&entity=movie&limit=4&term=${enc}`).then(j => j.results.map(r => ({
      src: 'itunes', ext: r.trackId, kind: 'movie', title: r.trackName, year: r.releaseDate ? +r.releaseDate.slice(0, 4) : null,
      poster: (r.artworkUrl100 || '').replace('100x100', '300x450'), genres: [r.primaryGenreName].filter(Boolean),
      blurb: strip(r.shortDescription || r.longDescription), runtime: r.trackTimeMillis ? Math.round(r.trackTimeMillis / 60000) : null }))),
    getJson(`https://api.tvmaze.com/search/shows?q=${enc}`).then(j => j.slice(0, 4).map(({ show: s }) => ({
      src: 'tvmaze', ext: s.id, kind: 'tv', title: s.name, year: s.premiered ? +s.premiered.slice(0, 4) : null,
      poster: s.image?.medium || '', genres: s.genres || [], score: s.rating?.average || null, blurb: strip(s.summary), status: s.status }))),
    getJson(`https://api.jikan.moe/v4/anime?limit=6&sfw=true&q=${enc}`).then(j => j.data.filter(a => a.type !== 'Music').slice(0, 5).map(a => ({
      src: 'jikan', ext: a.mal_id, kind: a.type === 'Movie' ? 'animovie' : 'anime', title: a.title_english || a.title, alt: a.title_japanese || '',
      year: a.year || a.aired?.prop?.from?.year || null, poster: a.images?.jpg?.image_url || '', genres: (a.genres || []).map(g => g.name),
      score: a.score, epCount: a.episodes, blurb: strip(a.synopsis), status: a.status })))
      .catch(() => getJson(`https://kitsu.io/api/edge/anime?page[limit]=5&filter[text]=${enc}`).then(j => j.data.map(({ id, attributes: a }) => ({
        src: 'kitsu', ext: id, kind: a.subtype === 'movie' ? 'animovie' : 'anime', title: a.titles?.en || a.canonicalTitle, alt: a.titles?.ja_jp || '',
        year: a.startDate ? +a.startDate.slice(0, 4) : null, poster: a.posterImage?.medium || a.posterImage?.small || '', genres: [],
        score: a.averageRating ? Math.round(+a.averageRating) / 10 : null, epCount: a.episodeCount, blurb: strip(a.synopsis), status: a.status }))))
  ]);
  const out = [mv, tv, an].flatMap(r => r.status === 'fulfilled' ? r.value : []);
  if (out.length) lookCache.set(key, out);
  return out;
}

// Last resort for titles the catalogues don't carry (regional cinema, older TV): Wikipedia, then Wikidata.
async function wikiLook(w) {
  const norm = t => String(t || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
  const want = norm(w.title);
  const film = w.kind === 'movie' || w.kind === 'animovie';
  const kindRx = film ? /film|movie|cinema/i : /series|television|tv|show|anime|drama|serial|sitcom/i;
  const hints = film ? ['film', 'movie', ''] : ['TV series', 'web series', 'television', ''];
  const api = q => `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=8&gsrsearch=${encodeURIComponent(q)}&prop=pageimages|description|extracts&piprop=original|thumbnail&pithumbsize=500&exintro=1&explaintext=1&exsentences=3&redirects=1`;
  const score = p => {
    const t = norm(p.title), d = `${p.description || ''} ${p.title}`;
    let s = 0;
    if (t === want) s += 6; else if (t.startsWith(want) || want.startsWith(t)) s += 3; else return -1;
    if (kindRx.test(d)) s += 4;
    if (w.year && d.includes(String(w.year))) s += 2;
    if (p.original || p.thumbnail) s += 1;
    return s;
  };
  let best = null;
  for (const h of hints) {
    const j = await getJson(api(`${w.title} ${w.year || ''} ${h}`.replace(/\s+/g, ' ').trim())).catch(() => null);
    const pages = Object.values(j?.query?.pages || {});
    for (const p of pages) { const s = score(p); if (s > 0 && (!best || s > best.s)) best = { p, s }; }
    if (best && best.s >= 10 && (best.p.original || best.p.thumbnail)) break;
  }
  const p = best?.p;
  let poster = p?.original?.source || p?.thumbnail?.source || '';
  if (!poster) poster = await wikidataImage(w.title, kindRx).catch(() => '');
  if (!poster) return null;
  const d = p?.description || '';
  const yr = d.match(/\b(19|20)\d{2}\b/);
  return {
    poster, blurb: p?.extract || '', year: yr ? +yr[0] : null,
    genres: d ? [d.replace(/\b(19|20)\d{2}\b/, '').trim().replace(/^./, c => c.toUpperCase())].filter(Boolean) : [],
    wiki: p ? `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` : ''
  };
}

// Wikidata often has a poster (P3383) or image (P18) even when the Wikipedia article doesn't show one.
async function wikidataImage(title, kindRx) {
  const s = await getJson(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&language=en&limit=8&search=${encodeURIComponent(title)}`);
  const ent = (s.search || []).find(e => kindRx.test(e.description || ''));
  if (!ent) return '';
  const c = await getJson(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&origin=*&entity=${ent.id}`);
  const file = ['P3383', 'P18', 'P154'].map(k => c.claims?.[k]?.[0]?.mainsnak?.datavalue?.value).find(Boolean);
  return file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=500` : '';
}

// Fill in poster + metadata for titles added by hand (or before lookup existed).
const enriching = new Set();
async function enrichTitle(w) {
  if (w.poster || (typeof w.noArt === 'number' && Date.now() - w.noArt < DAY) || enriching.has(w.id)) return false;
  enriching.add(w.id);
  try {
    const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const found = await lookTitles(w.title).catch(() => []);
    const same = found.filter(r => r.kind === w.kind);
    const pool = same.length ? same : found;
    // Only accept a real title match: a random poster is worse than none.
    let hit = pool.find(r => r.poster && norm(r.title) === norm(w.title) && (!w.year || !r.year || r.year === w.year))
      || pool.find(r => r.poster && norm(r.title) === norm(w.title));
    if (!hit) hit = await wikiLook(w).catch(() => null);
    if (!hit || !hit.poster) { w.noArt = Date.now(); save(); return false; }
    if(w.ownCover||w.poster)return false;
    w.poster = hit.poster;
    ['year', 'genres', 'score', 'blurb', 'status', 'alt', 'runtime', 'epCount', 'wiki'].forEach(k => {
      const cur = w[k];
      if ((cur == null || cur === '' || (Array.isArray(cur) && !cur.length)) && hit[k] != null) w[k] = hit[k];
    });
    if (!w.ext && hit.ext && hit.kind === w.kind) { w.src = hit.src; w.ext = hit.ext; }
    save(); return true;
  } catch { return false; }
  finally { enriching.delete(w.id); }
}
function enrichAll(items, redraw) {
  if ((db.settings.wikiArt || 0) < 2) { [...db.watchlist, ...db.watched].forEach(w => { delete w.noArt; }); db.settings.wikiArt = 2; save(); }
  const todo = items.filter(w => !w.poster && !enriching.has(w.id) && !(typeof w.noArt === 'number' && Date.now() - w.noArt < DAY)).slice(0, 6);
  const flag = (w, on) => { const c = document.querySelector(`[data-id="${w.id}"]`); if (c) c.classList.toggle('fetching', on); };
  todo.forEach(w => flag(w, true));
  if (todo.length) Promise.all(todo.map(w => enrichTitle(w).finally(() => flag(w, false))))
    .then(r => { if (r.some(Boolean)) redraw(); });
}

async function loadEps(w) {
  if (w.eps || !w.ext || w.epsLoading) return;
  w.epsLoading = true;
  try {
    if (w.src === 'tvmaze') {
      const j = await getJson(`https://api.tvmaze.com/shows/${w.ext}/episodes`);
      w.eps = j.filter(e => e.number).map(e => [e.season, e.number, e.name || '', e.airdate || '']);
    } else if (w.src === 'jikan') {
      const j = await getJson(`https://api.jikan.moe/v4/anime/${w.ext}/episodes`);
      const named = new Map(j.data.map(e => [e.mal_id, [e.title || '', (e.aired || '').slice(0, 10)]]));
      const n = Math.max(w.epCount || 0, j.data.length);
      if (n) w.eps = [...Array(n)].map((_, i) => [1, i + 1, ...(named.get(i + 1) || ['', ''])]);
    }
  } catch (err) { console.warn('Episodes unavailable', err); }
  delete w.epsLoading;
  if (!w.eps?.length) { delete w.eps; w.ext = null; }
  save();
}
// Watchlist and the handoff to the Watched log.
const KINDS = {
  movie:['Movies','film','films'], tv:['Series','show','shows'],
  anime:['Anime','anime','anime'], animovie:['Anime films','anime film','anime films'],
  rewatch:['Rewatch','rewatch','rewatches']
};
const KTAG = {movie:['Film',''],tv:['Series',''],anime:['Anime','アニメ'],animovie:['Anime film','劇場版']};
const isSeries = k => k==='tv'||k==='anime';
const ek = ([s,n]) => `S${s}E${n}`;
let openWatch = null;

function parseWatch(raw,kind) {
  let text=' '+raw+' ', rating=0, year=null;
  for(const [pattern,k] of [[/\s#(animefilm|animemovie|animovie)\b/i,'animovie'],[/\s#anime\b/i,'anime'],[/\s#(tv|show|series)\b/i,'tv'],[/\s#(movie|film)\b/i,'movie']]){
    if(pattern.test(text)){kind=k;text=text.replace(pattern,' ')}
  }
  text=text.replace(/\s([1-5])\s*\/\s*5(?=\s)/,(_,v)=>{rating=+v;return ' '})
    .replace(/\s\(?((?:18|19|20)\d{2})\)?\s*$/,(_,v)=>{year=+v;return ''});
  return {title:text.replace(/\s+/g,' ').trim(),year,rating,kind};
}

function prio(w) {
  const why=[], d=w.added?Math.max(0,Math.floor((Date.now()-w.added)/DAY)):0, sc=+w.score||0;
  let n=2;
  if(w.aud===1){n+=2;why.push('crowd loved it')}
  if(w.aud===-1){n-=2;why.push('crowd shrugged')}
  if(sc>=6.5){n+=sc>=7.5?2:1;why.push('rated '+sc.toFixed(1))}
  else if(sc&&sc<5.5){n--;why.push('rated '+sc.toFixed(1))}
  if(+w.year>=new Date().getFullYear()-1){n++;why.push('still fresh')}
  if(d>=30){n++;why.push('waiting '+d+' days')}
  return {n:Math.max(1,Math.min(7,n)),why,d};
}
function crowdStrip2(w) {
  const [cls,word]=w.aud===1?['hot','Must watch']:w.aud===-1?['cold','Skip?']:['meh','Maybe'];
  const {n,why,d}=prio(w), days=plural(d,'day');
  return `<div class="wc-aside wc-hype wcr ${cls}"><span class="wh-stamp">${word}</span>
    <div class="wcr-hall" title="Priority ${n} of 7${why.length?' — '+why.join(', '):''}">
      <div class="wcr-screen"></div><div class="wcr-row">${Array.from({length:7},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</div>
      <span class="wcr-l">Priority</span></div>
    ${w.added?`<div class="wcr-q" title="In your queue for ${days}"><b>${d}</b><small>${d===1?'day':'days'}</small></div>`:''}</div>`;
}

function migrateSeen(w) {
  if(w.seen||!isSeries(w.kind))return;
  w.seen={};
  for(let e=1;e<=Math.min(5000,+w.episode||0);e++)w.seen[ek([w.season||1,e])]={at:w.added||Date.now(),r:0};
}
function epList(w) {
  if(Array.isArray(w.eps)&&w.eps.length)return w.eps;
  const last=+w.season||1,out=[],highest=new Map();
  for(const k of Object.keys(w.seen||{})){
    const [s,n]=k.slice(1).split('E').map(Number);
    highest.set(s,Math.max(highest.get(s)||0,n));
  }
  for(let s=1;s<=last&&s<=5000;s++){
    const hi=highest.get(s)||0, count=s===last?Math.max(w.mN||1,hi+1):hi;
    for(let e=1;e<=count&&out.length<5000;e++)out.push([s,e,'','']);
  }
  return out;
}
function syncProgress(w) {
  const last=Object.keys(w.seen).map(k=>k.slice(1).split('E').map(Number)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).at(-1);
  if(last)w.season=Math.max(w.season||1,last[0]);
  w.episode=last?.[1]||0;
}
function dots(r=0,attr='r') {
  return `<span class="dots" title="${attr==='er'?'Optional':r?r+' / 5':'Unrated'}">${[1,2,3,4,5].map(i=>`<button class="dot ${i<=r?'on':''}" data-${attr}="${i}" aria-label="${i} of 5"></button>`).join('')}</span>`;
}
function epDetail(w,e) {
  const v=w.seen[ek(e)],pad=n=>String(n).padStart(2,'0');
  return `<div class="wd-detail"><span class="wd-code">S${pad(e[0])}<i>·</i>E${pad(e[1])}</span>
    <div class="wd-name"><b>${esc(e[2]||'Episode '+e[1])}</b>${e[3]?`<em>aired ${new Date(e[3]+'T00:00').toLocaleDateString([],{day:'numeric',month:'short',year:'numeric'})}</em>`:''}</div>
    ${v?`${dots(v.r,'er')}<span class="wd-when">seen ${fmtAgo(v.at)}</span><button class="lbl" data-act="unsee">Unwatch</button>`:
    '<button class="wc-go" data-act="see">Mark watched</button>'}</div>`;
}
function episodeDeck(w,list) {
  const seasons=[...new Set(list.map(e=>e[0]))],sel=list.find(e=>ek(e)===w.sel);
  return `<div class="wc-deck">${w.epsLoading?'<p class="wd-tip">Fetching the episode guide…</p>':''}
    ${seasons.map(s=>{
      const eps=list.filter(e=>e[0]===s),n=eps.filter(e=>w.seen[ek(e)]).length;
      return `<div class="wd-season"><div class="wd-h"><span>${seasons.length===1&&w.kind==='anime'?'Episodes':'Season '+s}</span><em>${n} / ${eps.length}</em>
        <span class="wd-bar"><i style="width:${100*n/eps.length}%"></i></span>
        ${n<eps.length?`<button class="lbl" data-act="season-all" data-s="${s}">Mark season</button>`:'<span class="wd-done">done</span>'}</div>
        <div class="wd-strip">${eps.map(e=>{
          const key=ek(e),v=w.seen[key];
          return `<button class="ep ${v?'seen':''} ${v?.r?'r'+v.r:''} ${key===w.sel?'sel':''}" data-ep="${key}" title="E${e[1]}${e[2]?' · '+esc(e[2]):''}">${e[1]}</button>`;
        }).join('')}</div></div>`;
    }).join('')}
    ${!w.eps?'<div class="wd-manual"><button class="lbl" data-act="more-ep">+ Episode</button><button class="lbl" data-act="more-season">+ Season</button></div>':''}
    ${sel?epDetail(w,sel):'<p class="wd-tip">Tap an episode to tick it off and open it. Ratings are optional. <kbd>Shift</kbd>-click marks everything up to that episode.</p>'}</div>`;
}

function posterOf(w,editable=false) {
  const url=coverURL(w);
  return `<span class="w-ph"><b>${esc(w.title)}</b>${w.year?`<i>${esc(w.year)}</i>`:''}</span>
    ${url?`<img src="${esc(url)}" loading="lazy" referrerpolicy="no-referrer" alt="">`:''}
    ${editable?`<button class="wc-cover" data-cover title="${url?'Replace cover':'Add your own cover'}">${url?'↻':'+'}</button>`:''}`;
}
async function pickCover(w) {
  const file=document.createElement('input');
  file.type='file';file.accept='image/*';
  file.onchange=async()=>{
    if(!file.files.length)return;
    const url=URL.createObjectURL(file.files[0]);
    try {
      const img=new Image();img.src=url;await img.decode();
      const canvas=document.createElement('canvas'),scale=Math.min(1,360/Math.max(img.width,img.height));
      canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      w.poster=canvas.toDataURL('image/jpeg',.82);delete w.cover;w.ownCover=true;
      save();render();toast('Cover set',w.title+' looks the part now.');
    } catch { toast('Hmm','That image would not load.'); }
    finally { URL.revokeObjectURL(url); }
  };
  file.click();
}

function watchCard(w) {
  const ser=isSeries(w.kind),list=ser?epList(w):[],open=ser&&openWatch===w.id;
  const done=list.filter(e=>w.seen[ek(e)]).length,nx=list.find(e=>!w.seen[ek(e)]);
  const rated=Object.values(w.seen||{}).filter(v=>v.r);
  const avg=rated.length?(rated.reduce((a,v)=>a+v.r,0)/rated.length).toFixed(1):'';
  const facts=[KTAG[w.kind][0],w.year,...(w.genres||[]).slice(0,2),w.runtime&&w.runtime+' min',!ser&&w.epCount&&w.epCount+' eps',w.score&&'★ '+(+w.score).toFixed(1)].filter(Boolean).join(' · ');
  const live=w.status&&!['Ended','Finished Airing'].includes(w.status);
  const toggle=ser?'data-act="open"':'';
  return `<article class="wcard k-${w.kind} ${open?'open':''}" data-id="${esc(w.id)}" style="--h:${whoHue(w.title)}">
    <div class="wc-poster gs-cover" ${toggle}>${posterOf(w,true)}</div>
    <div class="wc-body">
      <h3 class="wc-title" ${toggle}><span>${esc(w.title)}</span>${live?'<i class="wc-live" title="Still airing"></i>':''}</h3>
      <div class="wc-meta">${esc(facts)} ${w.alt?`<span class="wc-alt">${esc(w.alt)}</span>`:''}</div>
      <div class="w-aud"><span>Audience rated</span>${[1,-1].map(v=>`<button class="w-aud-b ${w.aud===v?'on '+(v===1?'up':'down'):''}" aria-pressed="${w.aud===v}" data-aud="${v}" title="Audience ${v===1?'liked it':'didn’t'}">${v===1?'👍':'👎'}</button>`).join('')}</div>
      ${ser?`<div class="wc-prog"><span class="wc-track"><i style="width:${100*done/list.length||0}%"></i></span><span>${list.length?done+' of '+list.length:'Not started'}${avg?' · ★'+avg:''}</span></div>`:''}
    </div>
    ${crowdStrip2(w)}
    <div class="wc-foot">
      ${ser?(nx?`<button class="wc-go" data-act="next" title="Mark next episode watched"><small>Next</small>S${nx[0]}·E${nx[1]}</button>`:'<span class="wc-fin">Caught up</span>'):'<button class="wc-go" data-act="watched">Watched</button>'}
      <span class="wc-more">${ser?`<button class="wc-link" data-act="open" aria-expanded="${open}">${open?'Close':'Episodes'}</button><button class="wc-link" data-act="watched">Finished</button>`:''}<button class="wc-x" data-act="del" title="Remove">×</button></span>
    </div>
    <div class="w-rate" hidden><span class="w-ask">How was it?</span>${dots()}<button class="wc-link" data-act="norate">Skip</button></div>
    ${open?episodeDeck(w,list):''}</article>`;
}
function findCard(r,i,active) {
  const same=w=>w.title?.toLowerCase()===r.title.toLowerCase();
  const queued=db.watchlist.some(same),seen=db.watched.find(same);
  const [label,jp]=KTAG[r.kind];
  return `<div class="wf-item ${i===active?'on':''}" data-i="${i}" style="--h:${whoHue(r.title)}">
    <div class="wf-poster">${posterOf(r)}</div>
    <div class="wf-main"><div class="wf-t">${esc(r.title)}${r.year?`<span class="w-year">${esc(r.year)}</span>`:''}</div>
      <div class="wf-m"><span class="k-chip k-${r.kind}">${jp?`<i>${jp}</i> `:''}${label}</span>
        ${[r.epCount&&r.epCount+' eps',r.runtime&&r.runtime+' min',r.score&&'★ '+(+r.score).toFixed(1),...(r.genres||[]).slice(0,2)].filter(Boolean).map(v=>`<span>${esc(v)}</span>`).join('')}</div>
      ${r.blurb?`<p>${esc(r.blurb.slice(0,140))}${r.blurb.length>140?'…':''}</p>`:''}</div>
    <div class="wf-act">${queued?'<span class="wf-have">On your list</span>':seen?`<span class="wf-have">Seen${+seen.rating?' · '+'★'.repeat(Math.min(5,Math.max(0,+seen.rating))):''}</span>`:
      `<button class="btn" data-add="${i}">Queue</button><button class="lbl" data-seen="${i}">Seen it</button>`}</div></div>`;
}

function watchMeta(r) {
  const {title,year,kind,src,ext,genres,score,epCount,alt,runtime,status}=r;
  return {title,year,kind,src,ext,genres:genres||[],score:score||null,epCount:epCount||null,
    alt:alt||'',runtime:runtime||null,status:status||'',poster:coverURL(r),blurb:(r.blurb||'').slice(0,320)};
}
function queueWatch(r,rewatch) {
  db.watchlist.push({...watchMeta(r),id:uid(),season:1,episode:0,seen:isSeries(r.kind)?{}:undefined,added:Date.now(),...(rewatch?{rewatch:true}:{})});
  save();toast(rewatch?'Worth another look':'Queued',`${r.title}${r.year?' ('+r.year+')':''} · ${KTAG[r.kind][0]}`);
}
function logWatched(w,rating) {
  const source=db,at=db.watchlist.indexOf(w);
  if(at>=0)db.watchlist.splice(at,1);
  const {title,kind,genres,alt,src,ext,blurb,epCount,score,poster}=watchMeta(w);
  const entry={id:uid(),title,year:w.year??null,kind,poster,genres,alt,src,ext,blurb,epCount,score,
    eps:Object.keys(w.seen||{}).length,rating,aud:w.aud||0,review:'',watchedAt:Date.now(),where:null,assetId:null,saved:0};
  db.watched.push(entry);
  const screens=db.assets.filter(a=>a.screen);
  const screen=!isSeries(kind)&&(screens.find(a=>a.uses.reduce((n,u)=>n+(+u.saved||+u.amount||0),0)<a.cost)||screens[0]);
  if(screen){
    const value=prompt(`How much did watching on ${screen.name} save?`,String(db.settings.ticket??150));
    if(value!==null&&Number.isFinite(+value)&&+value>=0){
      Object.assign(entry,{where:screen.name,assetId:screen.id,saved:+value});
      screen.uses.push({id:uid(),watchId:entry.id,at:entry.watchedAt,saved:+value,note:title});
    }
  }
  save();render();
  const n=db.watched.filter(x=>x.kind===kind&&new Date(x.watchedAt).getFullYear()===new Date().getFullYear()).length;
  toast('Logged',`${title}. That’s ${plural(n,KINDS[kind][1])} this year.`,[{label:'Undo',fn:()=>{
    if(source!==db)return;
    if(screen)screen.uses=screen.uses.filter(u=>u.watchId!==entry.id);
    db.watched=db.watched.filter(x=>x!==entry);
    db.watchlist.splice(Math.max(0,at),0,w.id?w:{...w,id:uid(),added:Date.now()});save();render();
  }}]);
}

function watchBookings(booked) {
  if(!booked.length)return '';
  return `<section class="wbk"><div class="wbk-h"><span>About to watch in cinemas</span><i>${booked.length} booked</i></div>
    <div class="wbk-l">${booked.map(w=>{
      const b=w.booking,date=new Date(b.at+'T00:00'),d=Math.round((date-new Date(today()+'T00:00'))/DAY);
      const when=d===0?'Today':d===1?'Tomorrow':date.toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'});
      return `<a class="wbk-c" href="#/cinemas/${encodeURIComponent(b.cid||'')}"><div class="wbk-p" style="--h:${whoHue(w.title)}">${posterOf(w)}</div>
        <div class="wbk-b"><span class="wbk-d">${when}${b.time?' · '+esc(b.time):''}</span><h3>${esc(w.title)}</h3>
        <div class="wbk-m">${esc(b.cinema)}</div><div class="wbk-t">${esc([b.screen&&'Screen '+b.screen,b.seats&&'Seat '+b.seats].filter(Boolean).join(' · '))}</div></div>
        <div class="wbk-s"><span>Ticket</span><b>${b.price?'₹'+esc(b.price):'–'}</b></div></a>`;
    }).join('')}</div></section>`;
}

function viewWatch(kind='movie') {
  if(!Object.hasOwn(KINDS,kind))kind='movie';
  const rw=kind==='rewatch',[label,one,many]=KINDS[kind];
  const inTab=(w,k)=>k==='rewatch'?!!w.rewatch:w.kind===k&&!w.rewatch;
  const all=db.watchlist.filter(w=>inTab(w,kind));
  all.forEach(migrateSeen);
  const isBooked=w=>w.booking?.at>=today();
  const slot=w=>w.booking.at+(w.booking.time||'');
  const booked=all.filter(isBooked).sort((a,b)=>slot(a).localeCompare(slot(b)));
  const list=all.filter(w=>!isBooked(w)).sort((a,b)=>prio(b).n-prio(a).n||(b.aud||0)-(a.aud||0));
  const mid=list.filter(w=>Object.keys(w.seen||{}).length).length;
  const lede=!list.length?`No ${many} queued. Suspiciously productive of you.`:
    isSeries(kind)&&mid?`${plural(list.length,one)} on the shelf, ${mid} mid-binge.`:
    list.length>15?`${list.length} ${many}. At two a week you’ll be done around ${new Date(Date.now()+list.length/2*7*DAY).getFullYear()}.`:
    `${plural(list.length,one)} waiting patiently. More patiently than you, probably.`;
  const compact=db.settings.watchView==='compact';
  main.innerHTML=`<div class="fade watchx k-${kind}">${title('Watchlist',label,lede)}
    <nav class="wk-tabs">${Object.keys(KINDS).map(k=>`<a href="#/watch/${k}" class="wk k-${k} ${kind===k?'on':''}" ${kind===k?'aria-current="page"':''}>
      <span class="wk-n">${db.watchlist.filter(w=>inTab(w,k)).length}</span><span class="wk-l">${KINDS[k][0]}</span>${KTAG[k]?.[1]?`<i>${KTAG[k][1]}</i>`:''}</a>`).join('')}</nav>
    <div class="wfind-wrap"><div class="wq"><label for="watchInput" class="wq-icon">Find</label>
      <input type="text" id="watchInput" placeholder="A film, a show, an anime…" autocomplete="off">
      <span class="wq-hint" role="status" id="wqHint">type to search</span></div><div class="wfind" id="wfind" hidden></div></div>
    <div class="wk-bar"><div class="wv-tog" role="group" aria-label="View">${['Hype','Compact'].map(v=>`<button data-view="${v.toLowerCase()}" class="${compact===(v==='Compact')?'on':''}">${v}</button>`).join('')}</div>
      ${list.length>1?'<button class="wc-link" id="pickBtn">Pick one for me</button>':''}</div>
    ${watchBookings(booked)}
    <div id="watchList" class="wgrid ${compact?'wv-compact':''}">${list.length?list.map(watchCard).join(''):'<div class="empty"><div class="big">Nothing queued.</div>Search above. Everyone keeps telling you to watch something.</div>'}</div></div>`;
  const root=$('.watchx'),grid=$('#watchList'),input=$('#watchInput');
  const refresh=()=>{if(root.isConnected)viewWatch(kind)};
  bindWatchSearch(kind,rw,refresh);
  for(const b of $$('.wv-tog button'))b.onclick=()=>{db.settings.watchView=b.dataset.view;save();refresh()};
  const pick=$('#pickBtn');
  if(pick)pick.onclick=()=>{
    const cards=$$('.wcard',grid);
    let spins=0;
    pick.disabled=true;
    const timer=setInterval(()=>{
      if(!root.isConnected)return clearInterval(timer);
      cards.forEach(c=>c.classList.remove('picked'));
      const i=Math.floor(Math.random()*cards.length);
      cards[i].classList.add('picked');
      if(++spins===13){
        clearInterval(timer);pick.disabled=false;
        cards[i].scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        toast('Fate has spoken',list[i].title+'. No take-backs.');
      }
    },90);
  };
  grid.onclick=e=>{
    const card=e.target.closest('.wcard');
    if(!card)return;
    e.stopPropagation();
    const w=list.find(x=>x.id===card.dataset.id);
    if(e.target.closest('[data-cover]'))return pickCover(w);
    const act=e.target.closest('[data-act]')?.dataset.act;
    const {aud,r,ep,er,s}=e.target.dataset;
    const eps=isSeries(w.kind)?epList(w):[],selected=eps.find(x=>ek(x)===w.sel);
    const persist=()=>{save();refresh()};
    function showRating(){
      const c=$$('.watchx .wcard').find(x=>x.dataset.id===w.id);
      if(c){$('.wc-foot',c).hidden=true;$('.w-rate',c).hidden=false}
    }
    function mark(items){
      for(const item of items)w.seen[ek(item)]??={at:Date.now(),r:0};
      syncProgress(w);persist();
      if(w.eps?.length&&eps.every(x=>w.seen[ek(x)]))toast('Caught up','You’ve seen every episode of '+w.title+'.',[{label:'Log it as finished',fn:showRating}]);
    }
    if(aud){w.aud=w.aud===+aud?0:+aud;return persist()}
    if(ep){
      const i=eps.findIndex(x=>ek(x)===ep);
      w.sel=ep;return mark(e.shiftKey?eps.slice(0,i+1):[eps[i]]);
    }
    if(er&&selected){const v=w.seen[w.sel];v.r=v.r===+er?0:+er;return persist()}
    if(r)return logWatched(w,+r);
    switch(act){
      case 'open':
        openWatch=openWatch===w.id?null:w.id;
        if(openWatch&&w.ext&&!w.eps&&!w.epsLoading)loadEps(w).then(()=>{
          if($('.watchx')&&openWatch===w.id&&bindRoute()[0]==='watch')render();
        });
        return refresh();
      case 'next':{
        const nx=eps.find(x=>!w.seen[ek(x)]);
        w.sel=ek(nx);toast('Ticked',`${w.title} · S${nx[0]}·E${nx[1]}${nx[2]?' '+nx[2]:''}`);
        return mark([nx]);
      }
      case 'see':return mark([selected]);
      case 'unsee':delete w.seen[w.sel];syncProgress(w);return persist();
      case 'season-all':return mark(eps.filter(x=>x[0]===+s));
      case 'more-ep':w.mN=eps.filter(x=>x[0]===(w.season||1)).length+1;return persist();
      case 'more-season':w.season=(w.season||1)+1;w.mN=1;return persist();
      case 'del':{
        const at=db.watchlist.indexOf(w),source=db;
        db.watchlist.splice(at,1);persist();
        return toast('Removed',w.title,[{label:'Undo',fn:()=>{if(source===db){db.watchlist.splice(at,0,w);save();render()}}}]);
      }
      case 'watched':return showRating();
      case 'norate':return logWatched(w,0);
    }
  };
  enrichAll(all.filter(w=>!coverURL(w)),()=>{
    if(!root.isConnected)return;
    // Keep the active search, episode deck and rating prompt intact.
    if(document.activeElement!==input&&!input.value&&!$('.w-rate:not([hidden])',grid)&&!$('.open',grid)&&!$('.picked',grid)&&!pick?.disabled)return refresh();
    for(const c of $$('.wcard',grid)){
      const w=list.find(x=>x.id===c.dataset.id);
      if(w?.poster)$('.wc-poster',c).innerHTML=posterOf(w,true);
    }
  });
}

function bindWatchSearch(kind,rw,refresh) {
  const input=$('#watchInput'),hint=$('#wqHint'),box=$('#wfind');
  let timer,seq=0,results=[],active=-1;
  function paint(){
    box.hidden=!results.length;
    box.innerHTML=results.length?results.map((r,i)=>findCard(r,i,active)).join('')+
      '<div class="wf-foot">↑↓ to choose · Enter to queue · Esc to close · <span>powered by iTunes, TVMaze &amp; MyAnimeList</span></div>':'';
  }
  function clear(){
    clearTimeout(timer);seq++;results=[];active=-1;paint();hint.textContent='type to search';
  }
  function add(r,seen=false){
    if(!r.title)return toast('Hmm','Even a mystery needs a title.');
    if(seen)return logWatched(watchMeta(r),0);
    if(db.watchlist.some(w=>!!w.rewatch===rw&&w.title.toLowerCase()===r.title.toLowerCase()))
      return toast('Already queued',r.title+' is on the list. It isn’t going anywhere.');
    queueWatch(r,rw);
    if(!rw&&r.kind!==kind)location.hash='#/watch/'+r.kind;
    else refresh();
  }
  input.oninput=()=>{
    clear();
    const q=input.value.trim(),id=seq;
    if(q.length<2)return;
    hint.textContent='searching…';
    timer=setTimeout(async()=>{
      if(!input.isConnected)return;
      const hits=await lookTitles(q.replace(/\s#\w+/g,''));
      if(id!==seq||!input.isConnected)return;
      results=(rw?hits:[...hits].sort((a,b)=>Number(b.kind===kind)-Number(a.kind===kind))).slice(0,8);
      active=results.length?0:-1;hint.textContent=results.length?results.length+' found':'no match. Enter adds it anyway';paint();
    },380);
  };
  input.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Escape')return clear();
    if(e.key==='Enter'&&input.value.trim()){
      e.preventDefault();return add(results[active]||parseWatch(input.value,rw?'movie':kind));
    }
    if(results.length&&['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;
      paint();$('.wf-item.on',box).scrollIntoView({block:'nearest'});
    }
  };
  box.onclick=e=>{
    const {add:index,seen}=e.target.dataset;
    if(index!=null)return add(results[index]);
    if(seen!=null)return add(results[seen],true);
    const row=e.target.closest('.wf-item');
    if(row){active=+row.dataset.i;paint();input.focus()}
  };
}

// Temporary log until watched-shelf.md.
function viewWatched(){
 const items=db.watched;
 mount(()=>title('Watchlist','The log')+'<div class="tabs">'+Object.entries(KINDS).map(([k,v])=>link('watch/'+k,v[0])).join('')+'</div>'+
 '<input id="watchedInput" type="search" placeholder="Search watched" aria-label="Search watched">'+
 form('watch',field('name','Title').replace('<input','<input autocomplete="off" id="watchInput"')+field('episodes','Episodes','number')+field('booking','Booked show','date')+field('cover','Cover URL','url'))+
 '<small id="lookHint" role="status">type to search</small><div id="lookResults"></div><div id="catalogCards"></div>');
 const input=$('#watchInput'),hint=$('#lookHint'),box=$('#lookResults'),cards=$('#catalogCards');
 function draw(){
  if(!cards.isConnected)return;
  cards.innerHTML=list(items,w=>{
    const text=[w.title||w.name,KTAG[w.kind]?.[0]||'Film',w.eps?w.eps+' episodes':''].filter(Boolean).join(' · ');
    const actions=esc((w.count||1)+' viewings · '+(w.rating||'Unrated'))+button('rate:'+w.id,'Rate')+button('rewatch:'+w.id,'Rewatch');
    const wiki=/^https:\/\/en\.wikipedia\.org\/wiki\//.test(w.wiki)?`<a href="${esc(w.wiki)}" target="_blank" rel="noopener">Wikipedia ↗</a>`:'';
    return `<article data-id="${esc(w.id)}">${poster(w)}${row(text,actions)}<details><summary>Details</summary><p>${esc(w.blurb)} ${wiki}</p></details></article>`;
  });
  $('#watchedInput').dispatchEvent(new Event('input',{bubbles:true}));
 }
 draw();
 enrichAll(items.filter(w=>w.title&&!coverURL(w)),draw);
 let seq=0,timer,results=[],active=-1;
 function paint(){
  box.innerHTML=results.map((r,i)=>`<button type="button" class="btn ${i===active?'primary':'outline'}" data-hit="${i}">${esc([r.title,r.year,r.kind].filter(Boolean).join(' · '))}</button>`).join('');
 }
 function choose(i){
  const r=results[i];if(!r)return;
  input.value=r.title;input.form.hit=r;input.form.requestSubmit();
 }
 box.onclick=e=>choose(e.target.dataset.hit);
 input.oninput=()=>{
  clearTimeout(timer);const id=++seq,q=input.value.replace(/\s#\w+/g,'').trim();
  input.form.hit=null;results=[];active=-1;paint();
  hint.textContent=q.length<2?'type to search':'searching…';
  if(q.length<2)return;
  timer=setTimeout(async()=>{
   if(!input.isConnected)return;
   const hits=await lookTitles(q);
   if(id!==seq||!input.isConnected)return;
   results=hits.slice(0,8);
   hint.textContent=results.length?results.length+' found':'no match. Enter adds it anyway';
   active=results.length?0:-1;paint();
  },380);
 };
 input.onkeydown=e=>{
  if(e.key==='Escape'){seq++;clearTimeout(timer);results=[];active=-1;paint();hint.textContent='type to search';return}
  if(!results.length)return;
  if(e.key==='Enter'){e.preventDefault();choose(active)}
  if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;paint()}
 };
}
const LAND_URL = 'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_land.geojson';
const prj = ([lon, lat]) => `${(lon + 180).toFixed(1)} ${(90 - lat).toFixed(1)}`;
async function landPath() {
  let d = localStorage.getItem('marginalia.land');
  if (d) return d;
  const gj = await (await fetch(LAND_URL)).json();
  const ring = r => 'M' + r.map(prj).join('L') + 'Z';
  d = gj.features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
    .map(poly => poly.map(ring).join('')).join('');
  try { localStorage.setItem('marginalia.land', d); } catch { }
  return d;
}

// Pace both Nominatim consumers together, including country retries.
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let queue=Promise.resolve(),nextGeo=0;
function requestPlace(url){
 const run=queue.then(async()=>{
  await sleep(Math.max(0,nextGeo-Date.now()));
  if(location.hash!=='#/travel')throw Error('Left travel');
  nextGeo=Date.now()+1100;
  return window.fetch(url);
 });
 queue=run.catch(()=>{});
 return run;
}
const travelScreen=((fetch)=>{
const geoCache = () => (db.settings.geo ||= {});
async function geocode(q) {
  const k = q.trim().toLowerCase(), c = geoCache();
  if (!k) return null;
  if (k in c && c[k]) return c[k];
  try {
    const look = async s => (await (await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(s)}`)).json())[0];
    let r = await look(q);
    if (!r && q.includes(',')) r = await look(q.split(',').pop());
    c[k] = r ? [+r.lat, +r.lon] : null;
  } catch { return null; }
  save();
  return c[k];
}
const tripQ = t => [t.place, t.country].filter(Boolean).join(', ');
const tripGeo = t => geoCache()[tripQ(t).trim().toLowerCase()] || null;
const homeQ = () => db.settings.home || 'Hyderabad, India';
const homeGeo = () => geoCache()[homeQ().trim().toLowerCase()] || null;

// ---- area silhouettes: boundary of the place (Nominatim polygon), fitted into a 100x100 box, cached
const SHAPE_KEY = 'marginalia.shapes2';
const shapes = () => { try { return JSON.parse(localStorage.getItem(SHAPE_KEY)) || {}; } catch { return {}; } };
function fitShape(geom) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : null;
  if (!polys) return null;
  const rings = polys.map(p => p[0]).filter(r => r.length > 3);
  const pts = rings.flat(), lat0 = pts.reduce((s, p) => s + p[1], 0) / pts.length, cx = Math.cos(lat0 * Math.PI / 180);
  const xs = pts.map(p => p[0] * cx), ys = pts.map(p => -p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), s = 92 / Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0, 1e-6);
  const ox = (100 - (Math.max(...xs) - x0) * s) / 2, oy = (100 - (Math.max(...ys) - y0) * s) / 2;
  return rings.map(r => {
    const step = Math.max(1, Math.floor(r.length / 160));
    return 'M' + r.filter((_, i) => i % step === 0).map(([lo, la]) => `${(ox + (lo * cx - x0) * s).toFixed(1)} ${(oy + (-la - y0) * s).toFixed(1)}`).join('L') + 'Z';
  }).join('');
}
async function shapeOf(q) {
  const k = q.trim().toLowerCase(), c = shapes();
  if (k in c) return c[k];
  const look = async s => (await (await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&polygon_geojson=1&polygon_threshold=0.005&q=${encodeURIComponent(s)}`)).json())[0];
  let d = null;
  try {
    let r = await look(q);
    d = r && fitShape(r.geojson);
    if (!d && r) { await new Promise(r => setTimeout(r, 1100)); const s = await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=5&polygon_geojson=1&polygon_threshold=0.005&lat=${r.lat}&lon=${r.lon}`)).json(); d = s && s.geojson && fitShape(s.geojson); }
  } catch { return null; }
  c[k] = d || '';
  try { localStorage.setItem(SHAPE_KEY, JSON.stringify(c)); } catch { }
  return c[k];
}
async function hydrateShapes() {
  for (const el of $$('.sdc-shape[data-q]')) {
    if (el.querySelector('path') || !document.contains(el)) continue;
    const known = el.dataset.q.trim().toLowerCase() in shapes();
    const d = await shapeOf(el.dataset.q);
    if (d) el.innerHTML = `<path d="${d}"/>`; else el.classList.add('none');
    if (!known) await new Promise(r => setTimeout(r, 1100));
  }
}

// STUB 03. Compact world and destination views pending travel-home.md.
async function hydrateWorld(all,frame){
 let changed=false;
 for(const q of new Set([homeQ(),...all.map(tripQ)])){
  if(!frame.isConnected||location.hash!=='#/travel')return;
  const known=geoCache()[q.trim().toLowerCase()];
  if(await geocode(q)&&!known)changed=true;
  await sleep(1100);
 }
 if(changed&&frame.isConnected&&location.hash==='#/travel')viewTravel();
}
return function(){
 mount(travel);
 const frame=$('.wm-frame');if(!frame)return;
 const all=db.trips.map(t=>({...t,place:t.place||t.name})).filter(t=>!/^planned$/i.test(t.status));
 const home=homeGeo(),point=([lat,lon])=>prj([+lon,+lat]);
 const pin=(p,label)=>p?`<circle cx="${point(p).split(' ')[0]}" cy="${point(p).split(' ')[1]}" r="2" fill="#b45143"><title>${esc(label)}</title></circle>`:'';
 frame.innerHTML=`<svg viewBox="0 0 360 180" width="100%" role="img" aria-label="Trip map"><path class="wm-land" fill="currentColor" fill-opacity=".17"/>${pin(home,homeQ())}${all.map(t=>{
  const p=tripGeo(t);
  return (p&&home?`<path d="M${point(home)}L${point(p)}" stroke="#b45143" stroke-width=".6" fill="none"/>`:'')+pin(p,t.place);
 }).join('')}</svg>`;
 landPath().then(d=>$$('.wm-land').forEach(el=>el.setAttribute('d',d))).catch(()=>{});
 for(const el of $$('.sdc-shape')){
  const coords=geoCache()[el.dataset.q.trim().toLowerCase()];
  el.nextElementSibling.textContent=coords?coords.map(x=>Number(x).toFixed(2)).join(', '):'Locating…';
 }
 hydrateWorld(all,frame);hydrateShapes();
};
})(requestPlace);
function tripTab(tab){return tab==='itinerary'?'days':tab==='packing'?'pack':tab||'story'}
function travel(){const [,arg,sub]=bindRoute();

 const trip=db.trips.find(x=>x.id===arg);
 if(!trip)return title('Wanderlog','Elsewhere')+form('trips',field('name','Destination')+field('country','Country')+field('due','Departure','date')+field('status','Status',['Planned','Ongoing','Past'])+field('budget','Budget ₹','number'))+
 '<div class="wm-frame"></div>'+thread(db.trips)+list(db.trips,x=>boarding(x)+`<svg class="sdc-shape" width="52" viewBox="0 0 100 100" data-q="${esc([x.place||x.name,x.country].filter(Boolean).join(', '))}"></svg><small></small>`+row((x.place||x.name)+' · '+x.status,link('travel/'+x.id,'Open')));
 const tab=tripTab(sub);
 return title('Wanderlog',trip.name,trip.status+' · '+money(trip.budget||0))+
 link('travel','All trips')+['story','days','spend','pack'].map(k=>link('travel/'+arg+'/'+k,k)).join('')+
 form('plans',field('name','Item')+(tab==='spend'?field('amount','Cost ₹','number'):''))+
 list((db.plans||[]).filter(x=>x.parent===arg&&tripTab(x.tab)===tab),x=>row(x.name,x.amount?money(x.amount):''));
}
const amount=field('amount','Amount ₹','number'),nameField=field('name','Name');
const sum=items=>items.reduce((total,x)=>total+Number(x.amount),0);
const cash=n=>money(n,Number.isInteger(n)?0:2);
// Plot cumulative ledger amounts only. Transfers move money between accounts.
function ledgerTrend(tx,month){
 const end=new Date(fromIso(month+'-01'));
 end.setMonth(end.getMonth()+1,0);
 const daily=Array(end.getDate()+1).fill(0);
 let lastDay=0;
 for(const t of tx){
   const i=Number(t.due.slice(-2));
   lastDay=Math.max(lastDay,i);
   daily[i]+=t.kind==='Income'?+t.amount:t.kind==='Expense'?-t.amount:0;
 }
 if(month===today().slice(0,7))daily.length=Math.max(new Date().getDate(),lastDay)+1;
 for(let i=1;i<daily.length;i++)daily[i]+=daily[i-1];
 const hi=Math.max(...daily),lo=Math.min(...daily);
 const y=v=>hi===lo?29:52-46*(v-lo)/(hi-lo);
 const points=daily.map((v,i)=>240*i/(daily.length-1)+','+y(v)).join(' ');
 return `<svg class="ledger-trend" viewBox="0 0 240 58" preserveAspectRatio="none" role="img" aria-label="Running monthly total by day, from zero to ${cash(r2(daily.at(-1)))}">
   <defs><linearGradient id="ledger-shade" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
   <path d="M0 ${y(0)}H240" stroke="var(--line)" stroke-dasharray="4 4"/>
   ${hi!==lo?`<polygon points="0,58 ${points} 240,58" fill="url(#ledger-shade)"/>`:''}
   <polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
 </svg>`;
}

function spendingBreakdown(tx,spent){
 const totals=new Map();
 for(const t of tx)if(t.kind==='Expense'){
   const key=String(t.category||'').trim()||'Uncategorized';
   totals.set(key,(totals.get(key)||0)+Number(t.amount));
 }
 const groups=[...totals].sort((a,b)=>b[1]-a[1]);
 if(groups.length>5)groups.push(['Remaining categories',groups.splice(4).reduce((s,g)=>s+g[1],0)]);
 const colors=['var(--accent)','#549994','#aa86cb','#dcac45','#78879b'];
 let pct=0;
 const stops=groups.map(([,n],i)=>colors[i]+' '+pct+'% '+(pct+=100*n/spent)+'%');
 return `<section class="money-card breakdown"><h2>Spending by category</h2>
   <div class="spending-split"><div class="spending-ring" aria-hidden="true" style="background:conic-gradient(${stops.join(',')})"></div>
   <div>${groups.map(([name,n],i)=>`<div class="spending-item"><i style="background:${colors[i]}"></i><span>${esc(name)}</span><b>${cash(r2(n))}</b></div>`).join('')}</div></div></section>`;
}

function ledger(){
 const [,arg]=bindRoute();
 const month=/^\d{4}-(0[1-9]|1[012])$/.test(arg)?arg:today().slice(0,7);
 const shift=n=>{const d=new Date(month+'-01');d.setUTCMonth(d.getUTCMonth()+n);return 'money/'+d.toISOString().slice(0,7)};
 // Project the book price without changing the cash posted to the account.
 const tx=ledgerRows().filter(x=>x.due?.slice(0,7)===month).map(x=>
   x.kind==='Expense'&&x.deal?.usual>x.amount?{...x,amount:+x.deal.usual}:x
 ).reverse().sort((a,b)=>b.due.localeCompare(a.due));
 const income=r2(sum(tx.filter(x=>x.kind==='Income'))),spent=r2(sum(tx.filter(x=>x.kind==='Expense')));
 const current=month===today().slice(0,7);
 const date=current?today():month+'-01';
 const budgets=envelopes(month);
 const trend=ledgerTrend(tx,month);
 const arrow='<i aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M8 13V3m-4 4 4-4 4 4"/></svg></i>';
 const summary=`<header class="page">
   <div class="money-toolbar"><h1>Money</h1>
     <nav class="month-switch" aria-label="Ledger month">
       <a aria-label="Previous month" href="#/${shift(-1)}">‹</a>
       <b>${monthName(fromIso(month+'-01'))}</b>
       <a aria-label="Next month" href="#/${shift(1)}">›</a>
     </nav>
   </div>
   <div class="money-card flow">
     <div class="flow-top"><div><span>Ledger balance</span><strong>${cash(r2(income-spent))}</strong></div>${trend}</div>
     <div class="flow-rows">
       <div>${arrow}Income <b>${cash(income)}</b></div>
       <div class="expense">${arrow}Spent <b>${cash(spent)}</b></div>
     </div>
     ${income>0?`<div class="kept">Income kept <b>${Math.round(100*(income-spent)/income)}%</b></div>`:''}
     ${current?'':'<a class="reset-month" href="#/money">Back to this month →</a>'}
   </div>
 </header>`;
 const entry=`<details class="txn-entry"><summary>Add transaction</summary>`+
 form('transactions',nameField+amount.replace('<input','<input inputmode="decimal"')+field('kind','Type',['Expense','Income'])+field('category','Category')+'<label>Account<select name="accountId">'+window.mgAccOpts()+'</select></label>'+field('due','Date','date',date)+(db.cinemas.length?'<label hidden id="cinemaChoice">Cinema<select name="cinema"><option value="">None</option>'+db.cinemas.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select></label>':''),'Add transaction')+'</details>';
 const rows=tx.map(x=>`<div class="row">
   <span><b>${esc(x.name||x.category||x.kind)}</b><small>${esc([new Date(fromIso(x.due)).toLocaleDateString('en-IN',{day:'numeric',month:'short'}),x.category].filter(Boolean).join(' · '))}</small></span>
   <span class="txn-value ${x.kind==='Income'?'income':x.kind==='Expense'?'expense':''}"><b>${cash(+x.amount)}</b><small>${esc(x.kind)}</small></span>
   <button class="lbl" data-act="remove:${esc(x.id)}" aria-label="Remove ${esc(x.name||x.kind)}" title="Remove transaction">
     <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>
   </button></div>`);
 const transactions=`<section class="money-card txn-list"><h2>Transactions</h2>
   ${rows.slice(0,3).join('')||'<p class="muted">No transactions this month.</p>'}
   ${rows.length>3?`<details class="more-transactions"><summary><span>${plural(rows.length-3,'more transaction')}</span><span>Show fewer transactions</span></summary>${rows.slice(3).join('')}</details>`:''}</section>`;
 const links=`<nav class="money-card money-links" aria-label="Finance">
   <a href="#/accounts">Net worth <span>Accounts ›</span></a>
   <a class="reserve-link" href="#/money/reserve">Real savings <span>View balance ›</span></a>
 </nav>`;
 const budget=`<details class="money-card envelope-panel"><summary>Budget envelopes <span>${budgets.length||'None set'}</span></summary>`+
   form('budgets',field('name','Category')+amount+field('month','Month','month',month))+
   list(budgets,x=>{const used=sum(tx.filter(t=>t.category===x.name&&t.kind==='Expense'));return row(x.name,ring(used,x.amount)+money(used)+' / '+money(x.amount))})+'</details>';
 return `<div class="money-page">${summary}<div class="money-grid">
   <div>${entry}${transactions}</div>
   <div>${spent>0?spendingBreakdown(tx,spent):''}${budget}${links}</div>
 </div></div>`;

}
// Finance · Net worth
function loanPlan(a) {
  if (!isLiab(a) || !(a.emi > 0) || a.balance <= 0) return null;
  const r = (a.rate || 0) / 1200, B = a.balance, E = a.emi;
  if (r * B >= E) return { never: true };
  const n = Math.ceil(r ? -Math.log1p(-r * B / E) / Math.log1p(r) : B / E);
  const d = new Date(a.due || firstDue(a.day || 1));
  const end = monthDay(d.getFullYear(), d.getMonth() + n - 1, a.day || d.getDate());
  // The screen estimates a full final EMI. Posting below caps the actual instalment.
  return { n, interest: Math.max(0, r2(n * E - B)), end };
}

function processDues() {
  const tomorrow = startOfDay();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const scheduled = db.accounts.filter(a => isLiab(a) && a.day && a.due && a.due < tomorrow);
  if (!scheduled.length) return;
  const before = db.accounts.map(a => [a, a.balance, a.due]);
  const count = db.txns.length;
  let paid = 0;
  for (const a of scheduled) {
    for (let i = 0; i < 240 && a.due < tomorrow; i++) {
      if (a.rate > 0 && a.balance > 0) {
        addTxn({type:'out', accountId:a.id, amount:r2(a.balance * a.rate / 1200),
          cat:'Interest', note:`${a.name} interest`, at:a.due});
      }
      if (a.autopay && a.emi > 0 && a.balance > 0) {
        addTxn({type:'xfer', from:a.payFrom || null, to:a.id, amount:Math.min(a.emi, a.balance),
          cat:'EMI', note:`${a.name} EMI`, at:a.due});
        paid++;
      }
      const d = new Date(a.due);
      a.due = monthDay(d.getFullYear(), d.getMonth() + 1, a.day);
    }
  }
  if (save() === false) {
    db.txns.length = count;
    for (const [a, balance, due] of before) Object.assign(a, {balance, due});
    return;
  }
  if (paid) toast('EMIs debited', `${plural(paid, 'instalment')} went out on schedule.`);
}

function accCard(a) {
  const liab = isLiab(a), plan = loanPlan(a);
  const meta = [ACC_T[a.type], a.institution, a.rate && `${a.rate}% p.a.`, a.emi && `EMI ${money(a.emi)}`].filter(Boolean).map(esc).join(' · ');
  let progress = '';
  if (liab && a.balance <= 0) progress = '<div class="acc-sub pos">Cleared. Nothing owed.</div>';
  else if (a.type === 'card' && a.limit) {
    const u = Math.min(100, a.balance / a.limit * 100);
    progress = `<div class="acc-bar ${u > 30 ? 'warn' : ''}"><span style="width:${u}%"></span></div>
      <div class="acc-sub">${Math.round(u)}% of ${money(a.limit)} used${u > 30 ? ' · under 30% keeps your credit score happy' : ''}</div>`;
  } else if (liab && a.principal > 0) {
    const pct = Math.max(0, Math.min(100, (a.principal - a.balance) / a.principal * 100));
    progress = `<div class="acc-bar good"><span style="width:${pct}%"></span></div>
      <div class="acc-sub">${Math.round(pct)}% repaid of ${money(a.principal)}</div>`;
  } else if (a.type === 'lent') progress = '<div class="acc-sub">They owe you this.</div>';
  const payable = liab && a.balance > 0;
  return `<div class="acc spine-${a.spine}${liab ? ' owe' : ''}" data-id="${esc(a.id)}">
    <div class="acc-top"><div><div class="acc-name">${esc(a.name)}</div><div class="acc-meta">${meta}</div></div>
      <label class="acc-bal" title="Click to correct the balance"><i>${cur()}</i><input aria-label="Balance for ${esc(a.name)}" type="number" step="any" inputmode="decimal" value="${a.balance}"></label></div>
    ${progress}
    ${plan ? `<div class="acc-plan">${plan.never ? 'The EMI doesn’t cover the interest, so this debt only grows.' :
      `${plural(plan.n,'EMI')} left · ${money(plan.interest)} interest still to pay · free by <b>${monthName(plan.end)}</b>`}</div>` : ''}
    <div class="acc-foot"><span>${payable && a.due ? `Next ${a.type === 'card' ? 'due' : 'instalment'} ${shortDate(a.due)}${a.autopay ? ' · auto-debit' : ''}` : ''}</span>
      <span class="t-actions">${payable ? '<button class="lbl" data-act="pay" aria-expanded="false">Pay</button>' : ''}
        <button class="lbl danger" data-act="del" title="Delete" aria-label="Delete ${esc(a.name)}">×</button></span></div>
    ${payable ? `<form class="acc-pay" hidden>
      <span class="f-money"><i>${cur()}</i><input name="amount" aria-label="Payment amount" type="number" inputmode="decimal" min="0.01" step="any" required value="${Math.min(a.emi || a.balance, a.balance)}"></span>
      <select name="from" title="Paid from">${accOpts(a.payFrom, x => !isLiab(x), 'From outside')}</select><button class="btn">Pay</button></form>` : ''}
  </div>`;
}

function accountForm() {
  const options = types => Object.entries(types).map(([k,v]) => `<option value="${k}">${v}</option>`).join('');
  return `<h3>Add an account</h3>
    <form class="sheet" id="accForm" autocomplete="off">
      <label>Type<select name="type"><optgroup label="You have">${options(ASSET_T)}</optgroup><optgroup label="You owe">${options(LIAB_T)}</optgroup></select></label>
      <label class="f-wide">Name<input name="name" type="text" required placeholder="HDFC salary account"></label>
      <label><span id="balL">Current balance</span><span class="f-money"><i>${cur()}</i><input name="balance" type="number" step="any" inputmode="decimal" required placeholder="0"></span></label>
      <label>Bank or person<input name="institution" type="text" placeholder="HDFC, SBI, Rahul…"></label>
      <label data-for="card">Credit limit<span class="f-money"><i>${cur()}</i><input name="limit" type="number" inputmode="decimal" min="0" step="any"></span></label>
      <label data-for="card loan borrowed">Interest % a year<input name="rate" type="number" inputmode="decimal" min="0" step="any" placeholder="8.5"></label>
      <label data-for="loan borrowed">EMI<span class="f-money"><i>${cur()}</i><input name="emi" type="number" inputmode="decimal" min="0" step="any"></span></label>
      <label data-for="card loan borrowed">Due day of month<input name="day" type="number" inputmode="numeric" min="1" max="31" placeholder="5"></label>
      <label data-for="loan borrowed">Paid from<select name="payFrom">${accOpts('', a => !isLiab(a), '—')}</select></label>
      <label class="f-check" data-for="loan borrowed"><input type="checkbox" name="autopay"><span>Auto-debit the EMI</span></label>
      <div class="f-foot"><span class="muted-i" id="accHint" aria-live="polite"></span><button class="btn">Add account</button></div>
    </form>`;
}

function bindAccountForm() {
  const form = $('#accForm'), fields = form.elements;
  const number = key => fields[key].disabled ? 0 : fields[key].valueAsNumber || 0;
  function values() {
    return {type:fields.type.value, balance:r2(number('balance')), rate:number('rate'),
      day:number('day'), emi:r2(number('emi')), limit:r2(number('limit'))};
  }
  function sync() {
    const type = fields.type.value;
    for (const label of $$('[data-for]', form)) {
      label.hidden = !label.dataset.for.split(' ').includes(type);
      const input = $('input,select', label);
      input.disabled = label.hidden;
      if (input._pk) input._pk.disabled = label.hidden;
    }
    const a = values(), plan = loanPlan(a);
    const automatic = !fields.autopay.disabled && fields.autopay.checked;
    fields.day.required = fields.emi.required = automatic;
    fields.emi.min = automatic ? '0.01' : '0';
    $('#balL').textContent = isLiab(a) ? 'Outstanding' : type === 'lent' ? 'They owe you' : 'Current balance';
    $('#accHint').textContent = plan?.never ? 'That EMI won’t even cover the interest.' :
      plan ? `Cleared in ${plural(plan.n,'month')} · ${money(plan.interest)} total interest.` :
      isLiab(a) ? 'Interest is added on the due day. Payments reduce the balance.' : '';
  }
  form.oninput = sync;
  form.onchange = sync;
  sync();
  form.onsubmit = e => {
    e.preventDefault();
    const name = fields.name.value.trim();
    if (!name) return fields.name.focus();
    const a = values(), now = Date.now();
    Object.assign(a, {id:uid(), name, institution:fields.institution.value.trim(), principal:a.balance,
      due:isLiab(a) && a.day ? firstDue(a.day) : null, payFrom:fields.payFrom.disabled ? '' : fields.payFrom.value,
      autopay:!fields.autopay.disabled && fields.autopay.checked, spine:db.accounts.length % SPINES,
      created:now, history:[{at:now, balance:a.balance}]});
    db.accounts.push(a);
    if (save() === false) { db.accounts.pop(); return; }
    render();
    toast('Account added', `${name} · ${money(a.balance)}`);
  };
}

function bindAccountList() {
  const list = $('#accList');
  const account = target => accById(target.closest('.acc').dataset.id);
  list.onchange = e => {
    if (!e.target.matches('.acc-bal input')) return;
    const a = account(e.target), previous = a.balance, value = e.target.valueAsNumber;
    if (!Number.isFinite(value)) { e.target.value = previous; return; }
    a.balance = r2(value);
    a.history.push({at:Date.now(), balance:a.balance});
    if (save() === false) { a.history.pop(); a.balance = previous; e.target.value = previous; return; }
    render();
  };
  list.onclick = e => {
    const button = e.target.closest('button[data-act]');
    if (!button) return;
    const a = account(button);
    if (button.dataset.act === 'pay') {
      const form = $('.acc-pay', button.closest('.acc'));
      form.hidden = !form.hidden;
      button.setAttribute('aria-expanded', String(!form.hidden));
      if (!form.hidden) form.elements.amount.focus();
    } else if (button.dataset.act === 'del') {
      const index = db.accounts.indexOf(a);
      db.accounts.splice(index,1);
      if (save() === false) { db.accounts.splice(index,0,a); return; }
      render();
      toast('Removed', a.name, undo(() => db.accounts.push(a)));
    }
  };
  list.onsubmit = e => {
    e.preventDefault();
    const a = account(e.target), fields = e.target.elements;
    const amount = r2(fields.amount.valueAsNumber);
    if (!(amount > 0)) return;
    const t = addTxn({type:'xfer', from:fields.from.value || null, to:a.id, amount,
      cat:a.emi ? 'EMI' : 'Repayment', note:`${a.name} payment`});
    if (save() === false) { removeTxn(t); return; }
    render();
    if (a.balance <= 0) toast(`${a.name} is cleared`, 'Fully paid off. One less thing to carry.', [], 9000);
    else toast('Paid', `${money(amount)} towards ${a.name}. ${money(a.balance)} left.`);
  };
}

function dueTicket(a) {
  const d = daysTo(a.due);
  return `<div class="ticket spine-${a.spine}">
    <div class="tk-count"><b>${d === 0 ? 'Today' : d}</b>${d === 0 ? '' : `<span>${d === 1 ? 'day' : 'days'}</span>`}</div>
    <div class="tk-body"><div class="tk-name">${esc(a.name)}</div>
      <div class="tk-date">${a.autopay ? 'Auto-debit' : 'Pay manually'} · <time datetime="${isoDay(a.due)}">${shortDate(a.due)}</time></div></div>
    <div class="tk-amt">${money(a.emi ? Math.min(a.emi, a.balance) : a.balance)}</div></div>`;
}

function assetStats(a) {
  const saved = a.uses.reduce((total, use) => total + (+use.saved || 0), 0);
  return {saved, paid:saved >= (a.cost ?? a.amount)};
}

function viewAccounts() {
  processDues();
  const have = db.accounts.filter(a => !isLiab(a)), owe = db.accounts.filter(isLiab);
  const assets = r2(have.reduce((s,a) => s + a.balance, 0));
  const debt = r2(owe.reduce((s,a) => s + Math.max(0,a.balance), 0));
  const net = r2(assets - debt);
  const emis = owe.reduce((s,a) => s + (a.balance > 0 ? a.emi || 0 : 0), 0);
  const free = owe.map(loanPlan).filter(p => p?.end).sort((a,b) => b.end - a.end)[0];
  const dues = owe.filter(a => a.due && a.balance > 0 && daysTo(a.due) <= 30).sort((a,b) => a.due - b.due);
  const stats = db.assets.map(assetStats), fund = stats.reduce((s,x) => s + x.saved, 0);
  let lede = 'Add an account to see what you own and what you owe.';
  if (db.accounts.length) {
    if (net < 0) lede = `You owe ${money(-net)} more than you have. ` +
      (free ? `It clears by ${monthName(free.end)} if the EMIs keep going.` : 'Let’s chip at it.');
    else lede = `You own ${money(assets)} and owe ${money(debt)}.` +
      (free ? ` At this pace you’re debt-free by ${monthName(free.end)}.` : debt ? '' : ' Not a rupee owed. Lovely.');
  }
  const group = (heading, items) => items.length ? `<h3>${heading}</h3><div class="accs">${items.map(accCard).join('')}</div>` : '';
  main.innerHTML = `<div class="fade fin">
    <header class="page"><div class="eyebrow">Finance</div><h1>Net worth.</h1><p class="lede">${esc(lede)}</p></header>
    ${db.accounts.length ? `<section class="nw card" aria-label="Net worth">
      <div class="nw-n${net < 0 ? ' neg' : ''}">${money(net)}</div>
      <div class="nw-split"><span class="have" style="flex:${Math.max(assets,0) || 0.0001}"></span><span class="owe" style="flex:${debt || 0.0001}"></span></div>
      <div class="asset-figs">
        <div><span class="odo-l">You have</span><b class="pos">${money(assets)}</b></div>
        <div><span class="odo-l">You owe</span><b>${money(debt)}</b></div>
        <div><span class="odo-l">EMIs a month</span><b>${money(emis)}</b></div>
        <div><span class="odo-l">Payback fund</span><b class="pos">${money(fund)}</b></div>
        <div><span class="odo-l">Debt-free</span><b>${free ? monthName(free.end) : debt ? '—' : 'Already'}</b></div>
      </div></section>` : ''}
    ${dues.length ? `<h3>Due in the next 30 days</h3><div class="tickets">${dues.map(dueTicket).join('')}</div>` : ''}
    <div id="accList">${group('What you have',have)}${group('What you owe',owe)}</div>
    ${stats.length ? `<a class="fund fund-row" href="#/assets">
      <div class="fund-n"><span class="odo-l">Payback fund</span><b>${money(fund)}</b></div>
      <div class="fund-link"><p>Money you didn’t spend because you already owned the thing. ${stats.filter(x => x.paid).length} of ${plural(stats.length,'purchase')} paid off.</p></div>
      <span class="fund-go">↗</span></a>` : ''}
    ${accountForm()}
  </div>`;
  bindAccountList();
  bindAccountForm();
}

// STUB D3. The 30 positions and inclusive day-30 total follow Q14.
// Full cycle calculation and final dial markup await finance-subscriptions.md.
function renewalMeter(items,total){
 const point=(day,r)=>{
  const angle=2*Math.PI*day/30;
  return [140+r*Math.sin(angle),140-r*Math.cos(angle)];
 };
 const ticks=Array.from({length:30},(_,day)=>{
  const [x,y]=point(day,118),[x2,y2]=point(day,day%7?124:128);
  return '<line class="tk '+(day%7?'':'wk')+'" x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'"/>';
 }).join('');
 const orbs=items.map((x,i)=>{
  const day=(Date.parse(x.due)-Date.parse(today()))/86400000;
  if(!(day>=0&&day<30))return '';
  const [cx,cy]=point(day,106);
  return '<g class="orb spine-'+i%8+'"><title>'+esc(x.name+' · '+x.due)+'</title><circle class="halo" cx="'+cx+'" cy="'+cy+'" r="11"/><circle class="core" cx="'+cx+'" cy="'+cy+'" r="6"/></g>';
 }).join('');
 return '<div class="meter"><div class="meter-dial"><svg class="dial" viewBox="0 0 280 280" aria-label="Renewals over the next 30 days" role="img"><circle class="track" cx="140" cy="140" r="106"/>'+ticks+orbs+'<text class="today-l" x="140" y="10">TODAY</text><text class="c-name" x="140" y="146">30 days</text></svg></div><div><span class="odo-l">Upcoming renewals</span><span class="odo-n">'+money(total)+'</span></div></div>';
}
function financeView(){const [route]=bindRoute();
 if(route==='money')return ledger();
 const config={
 assets:['Kept',amount+field('due','Warranty ends','date')+field('document','Document reference')],
 subs:['The meter',amount+field('cycle','Cycle',['Monthly','Yearly','Weekly','Quarterly','Trial'])+field('due','Renews','date')],
 coupons:['Coupons',field('code','Code')+field('due','Expires','date')],
 plate:['Plate',amount+field('due','Date','date',today())+field('dish','Dish')+field('feedback','Feedback',['Love','Meh'])]
 };
 const [heading,fields]=config[route],items=financeItems(route);
 const total=route==='assets'?money(sum(items)):'';
 if(route==='subs'){
  const upcoming=items.filter(x=>x.due>=today()&&x.due<=addDays(today(),30));
  return title('Subscriptions',heading)+renewalMeter(items,sum(upcoming))+form(route,nameField+fields)+
   list(items,x=>row([x.name,x.cycle,x.due].join(' · '),money(x.amount)));
 }
 if(route==='coupons')return title('Coupons',heading)+form(route,nameField+fields)+list(items,x=>{
  const state=!x.due?'No expiry':x.due<today()?'Expired':x.due===today()?'Expires today':'Valid';
  return row([x.name,x.code,x.due].filter(Boolean).join(' · '),'<span class="pill '+(state==='Expired'?'p-over':state==='Expires today'?'p-today':'p-done')+'">'+state+'</span>');
 });
 return title(finance[route],heading,total)+form(route,nameField+fields)+list(items,x=>(route==='plate'?dish():route==='assets'&&x.emiTotal?ring(x.emiPaid,x.emiTotal):'')+row([x.name,x.kind,x.cycle,x.code,x.due,x.document,x.dish,x.feedback].filter(Boolean).join(' · '),(x.amount?money(x.amount):'')+(route==='plate'?button('star:'+x.id,x.star?'★ Favourite':'☆ Favourite'):'')));
}
page.oninput=e=>{
 if(e.target.id==='watchedInput'){
  for(const el of $$('#catalogCards article',page))el.hidden=!el.textContent.toLowerCase().includes(e.target.value.toLowerCase());
  return;
 }
 if($('#cinemaChoice')){
  const form=e.target.form;
  if(form?.dataset.add==='transactions')$('#cinemaChoice').hidden=form.elements.category.value.trim().toLowerCase()!=='entertainment'||form.elements.kind.value!=='Expense';
 }
 if(e.target.id==='apSearch'){
  page.querySelectorAll('[data-brand]').forEach(el=>el.hidden=!el.dataset.brand.toLowerCase().includes(e.target.value.trim().toLowerCase()));
  return;
 }
};

page.onsubmit=e=>{
 if(!e.target.dataset.add)return;
 e.preventDefault();
 const [k,id]=e.target.dataset.add.split(':');
 const x={...Object.fromEntries(new FormData(e.target)),id:uid()};
 if(!x.name.trim())return toast('Enter a name.');
 if(k==='watch')x.hit=e.target.hit;
 addEntry(k,x,id);
};
page.onclick=e=>{
 const action=e.target.closest('[data-act]');
 if(e.target.closest('.task.line')||!action)return;
 const [act,id]=action.dataset.act.split(':');
 const find=k=>db[k].find(x=>x.id===id);
 const w=db.watched.find(x=>x.id===id)||db.watchlist.find(x=>x.id===id);
 switch(act){
 case 'copy':{
  const apps=Array.isArray(db.apps)?db.apps:Object.values(db.apps).flat().flatMap(g=>g.apps);
  navigator.clipboard.writeText(apps.find(a=>a.id===id).code).then(()=>toast('Copied.'),()=>toast('Copy failed.'));return;
 }
 case 'basket':{const item=db.grocery.items.find(x=>x.id===id);item.basket=!item.basket;break}
 case 'checkout':db.grocery.orders.unshift({id:uid(),name:db.grocery.items.filter(x=>x.basket).map(x=>x.name).join(', '),due:today()});db.grocery.items=db.grocery.items.filter(x=>!x.basket);break;
 case 'star':{
  const bill=find('plate');bill.star=!bill.star;
  if(bill.star){
   toast('Saved to favourites',bill.name);
   requestAnimationFrame(()=>page.querySelector('[data-act="star:'+id+'"]')?.closest('.row')?.animate(
    [{transform:'translateY(6px)',opacity:.4},{transform:'translateY(0)',opacity:1}],{duration:350}));
  }
  break;
 }

 case 'rewatch':
  if(db.watchlist.some(x=>x.rewatch&&x.title.toLowerCase()===w.title.toLowerCase()))return toast('Already queued',w.title);
  return queueWatch(w,true);
 case 'rate':{const rating=prompt('Rating out of 10');if(!rating||!(+rating>=0&&+rating<=10))return;w.rating=rating+'/10';break}
 case 'remove':{
  const txn=find('txns'),source=db;removeTxn(txn);
  toast('Removed',txn.note||txn.name,[{label:'Undo',fn:()=>{if(source===db){addTxn(txn);save();render()}}}]);break;
 }
 case 'importPlate':for(const x of db.plate||[])if(!db.restaurants.some(r=>r.name===x.name))db.restaurants.push({id:uid(),name:x.name,cuisine:''});break;
 default:return;
 }
 save();render();
};
  // Owner's display name. Keep the original shell and storage identifiers intact.
  $('.brand').textContent='gentle summer.';
  $('.brand').prepend($('.phone-top a svg').cloneNode(true));
  const displayName=()=>{if(document.title.endsWith('Marginalia'))document.title=document.title.replace(/Marginalia$/,'gentle summer')};
  new MutationObserver(displayName).observe($('title'),{childList:true});
  $('#finNav [data-view="vouchers"]').parentElement.insertAdjacentHTML('afterend','<li><a href="#/referrals" data-view="referrals"><span>App savings</span></a></li>');
  const FIN_VIEWS = ['referrals', 'accounts', 'money', 'subs', 'assets', 'coupons', 'vouchers', 'plate'];
  function setMode(mode) {
    document.body.dataset.mode = mode;
    $$('.mode a').forEach(a => a.classList.toggle('on', a.dataset.mode === mode));
    $$('#finNav a').forEach(x => x.classList.toggle('active', location.hash.startsWith('#/' + x.dataset.view)));
    $('#curSeg').innerHTML = Object.keys(LOCALES).map(c => `<button class="${c === db.settings.currency ? 'on' : ''}" data-cur="${c}">${c}</button>`).join('');
  }
  $('#curSeg').onclick = e => { e.stopPropagation(); const c = e.target.dataset.cur; if (c) { db.settings.currency = c; save(); render(); } };

  function render() {
    try { render0(); } catch (err) { console.error(err); main.innerHTML = `<pre style="white-space:pre-wrap;color:#b3261e;padding:24px">${esc(err.stack || err)}</pre>`; }
  }
  function render0() {
    window.closeMoneyBooks?.();
    const [, view = 'today', a, b] = location.hash.split('/');
    $$('#nav a').forEach(x => x.classList.toggle('active', x.dataset.view === view));
    setMode(FIN_VIEWS.includes(view) ? 'finance' : 'life');
    if (FIN_VIEWS.includes(view) && view !== 'accounts') processDues();
    if (view === 'notebooks') { if (a) viewNotes(b, a); else viewNotebooks(); }
    else if (view === 'accounts') viewAccounts();
    else if (view === 'notes') viewNotes(a);
    else if (view === 'watch') viewWatch(a);
    else if (view === 'watched') viewWatched(a);
    else if (view === 'cinemas') window.viewCinemas(main, db, save, a);
    else if (view === 'restaurants') window.viewRestaurants(main, db, save, a);
    else if (view === 'grocery') window.viewGrocery(main, db, save);
    else if (view === 'vault') window.viewVault(main, db, save);
    else if (view === 'referrals') window.viewReferrals(main, db.referrals, a, {esc,uid,save,toast,today});
    else if (view === 'apps') window.viewApps(main, db, save, a);
    else if (view === 'travel') { try { viewTravel(a, b); } catch (err) { console.error(err); main.innerHTML = `<pre style="white-space:pre-wrap;color:#b3261e;padding:24px">${esc(err.stack || err)}</pre>`; } }
    else if (view === 'subs') viewSubs();
    else if (view === 'money') {
      if(a!=='reserve')viewMoney(a);
      window.bindMoneyBooks({main,db,uid,esc,cash,today,fromIso,ledgerRows,addTxn,applyTxn,save,render,accOpts},a==='reserve');
    }
    else if (view === 'assets') viewAssets();
    else if (view === 'coupons') viewCoupons();
    else if (view === 'vouchers') window.viewVouchers(main, db, save);
    else if (view === 'plate') viewPlate();
    else if (view === 'calendar') viewCalendar();
    else if (view === 'tasks') viewTasks(a || 'all', b ? decodeURIComponent(b) : '');
    else viewToday();
    updateFoot();
  }
  let lastHash = location.hash;
  addEventListener('hashchange', () => {

    const p = lastHash.split('/'), n = location.hash.split('/'); lastHash = location.hash;
    const sameTrip = p[1] === 'travel' && n[1] === 'travel' && p[2] && p[2] === n[2];
    const y = scrollY; render(); scrollTo({ top: sameTrip ? y : 0 });
  });

  const canNotify = () => 'Notification' in window && Notification.permission === 'granted';

  function checkReminders() {
    const now = Date.now();
    db.tasks.filter(t => !t.done && t.remind && t.due && t.due <= now && !t.notified).forEach(t => {
      t.notified = true;
      if (canNotify()) {
        try { new Notification('Marginalia reminder', { body: t.text, tag: t.id }); }
        catch (err) { console.warn('Marginalia: system notification failed, falling back to toast.', err); }
      }
      toast('Reminder', t.text, [
        { label: 'Done', fn: () => { t.done = true; t.doneAt = Date.now(); save(); render(); } },
        { label: '+10m', fn: () => { t.due = Date.now() + 600e3; t.notified = false; save(); render(); } },
        { label: '+1h', fn: () => { t.due = Date.now() + 3600e3; t.notified = false; save(); render(); } }
      ], 0);
    });
    rollSubs();
    const isTrial = s => !!s.trialEnd && s.trialEnd >= startOfDay().getTime();
    liveSubs().forEach(s => {
      const d = daysTo(s.next), trial = isTrial(s);
      if (d > (trial ? 2 : 1) || s.warned === s.next) return;
      s.warned = s.next;
      const when = d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`;
      const title = trial ? `${s.name} trial ends ${when}` : `${s.name} renews ${when}`;
      const msg = trial ? `Then ${money(s.amount)} ${CYCLES[s.cycle].label.toLowerCase()}. Cancel now if it’s not worth it.` : `${money(s.amount)} ${when}.`;
      if (canNotify()) { try { new Notification(title, { body: msg, tag: 'sub-' + s.id }); } catch (err) { console.warn('Marginalia: renewal notification failed.', err); } }
      toast(title, msg, [{ label: 'View', fn: () => { location.hash = '#/subs'; } }], 0);
    });
    save();
    const over = db.tasks.filter(isOver).length;
    document.title = (over ? `(${over}) ` : '') + 'Marginalia';
    updateFoot();
  }

  function updateFoot() {
    const open = db.tasks.filter(t => !t.done).length;
    $('#navFoot').textContent = open ? `${plural(open, 'open task')}. You’ve got this.` : 'Inbox zero. Frame this moment.';
  }

  $('#notifyBtn').onclick = async () => {
    if (!('Notification' in window)) return toast('Not supported', 'This browser can’t do system notifications. In-app reminders still work.');
    const p = await Notification.requestPermission();
    toast(p === 'granted' ? 'Notifications on' : 'Notifications off', p === 'granted' ? 'We’ll nag you politely.' : 'In-app reminders will still appear while this tab is open.');
    syncNotifyBtn();
  };
  function syncNotifyBtn() {
    const on = canNotify();
    $('#notifyBtn').innerHTML = `Notifications<span class="hk-state ${on ? 'on' : ''}">${on ? 'On' : 'Off'}</span>`;
  }

  // ---------------------------------------------------------------- chrome
  const applyTheme = t => {
    document.documentElement.dataset.theme = t;
    $('#phoneTheme').setAttribute('aria-pressed',String(t==='dark'));
    localStorage.setItem(THEME_KEY, t);
  };
  applyTheme(localStorage.getItem(THEME_KEY) ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : ''));
  $('#phoneTheme').onclick = $('#themeBtn').onclick = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? '' : 'dark');

  addEventListener('scroll', () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    $('#progress').style.width = (max > 0 ? h.scrollTop / max * 100 : 0) + '%';
  });

  $('#navNewNote').onclick = newNote;
  const hk = $('#hk');
  const toggleHk = force => {
    const open = force ?? !hk.classList.contains('open');
    hk.classList.toggle('open', open);
    $('#hkBtn').setAttribute('aria-expanded', open);
  };
  $('#hkBtn').onclick = e => { e.stopPropagation(); toggleHk(); };
  addEventListener('click', e => { if (!hk.contains(e.target)) toggleHk(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') toggleHk(false); });
  const focusQuick = () => {
    if (!$('#quickInput')) { location.hash = '#/tasks/all'; setTimeout(() => $('#quickInput')?.focus(), 30); }
    else $('#quickInput').focus();
  };
  $('#navNewTask').onclick = focusQuick;
  $('#helpBtn').onclick = () => $('#helpDlg').showModal();

  let keysOn = localStorage.getItem('marginalia.keys') === '1';
  const keyStyle = document.head.appendChild(document.createElement('style'));
  const keyTgl = document.createElement('label');
  keyTgl.className = 'keys-tgl';
  keyTgl.style.cssText = 'display:flex;align-items:center;gap:10px;margin:8px 0 18px;cursor:pointer;font:600 11px var(--mono,monospace);letter-spacing:.1em;text-transform:uppercase';
  keyTgl.innerHTML = '<input type="checkbox"><span>Enable keyboard shortcuts</span>';
  $('#helpDlg h2').after(keyTgl);
  const keyBox = keyTgl.querySelector('input');
  const applyKeys = () => {
    keyBox.checked = keysOn;
    keyStyle.textContent = keysOn ? '' : '.toc kbd{display:none}';
  };
  keyBox.onchange = () => { keysOn = keyBox.checked; localStorage.setItem('marginalia.keys', keysOn ? '1' : '0'); applyKeys(); };
  applyKeys();

  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e' && /^#\/(notes|notebooks\/)/.test(location.hash)) {
      e.preventDefault(); previewMode = !previewMode; render(); return;
    }
    if($('.book-modal[open]')||$('.private-book'))return;
    const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
    if (e.key === 'Escape' && typing) { document.activeElement.blur(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey || $('#helpDlg').open || !keysOn) return;
    const k = e.key.toLowerCase();
    if (k === '1') location.hash = '#/today';
    else if (k === '2') location.hash = '#/notebooks';
    else if (k === '3') location.hash = '#/notes';
    else if (k === '4') location.hash = '#/tasks/all';
    else if (k === '5') location.hash = '#/watch/movie';
    else if (k === '6') location.hash = '#/watched';
    else if (k === 'l' || k === 'L') location.hash = '#/travel';
    else if (k === 'c') location.hash = '#/calendar';
    else if (k === '7') location.hash = '#/money';
    else if (k === 'h') toggleHk();
    else if (k === 'n') { e.preventDefault(); newNote(); }
    else if (k === 'b') { e.preventDefault(); location.hash = '#/notebooks'; setTimeout(() => $('#newNbInput')?.focus(), 30); }
    else if (k === 'w') { e.preventDefault(); if (!$('#watchInput')) location.hash = '#/watch/movie'; setTimeout(() => $('#watchInput')?.focus(), 30); }
    else if (k === 't') { e.preventDefault(); focusQuick(); }
    else if (k === '/') {
      e.preventDefault();
      const entry=$('.txn-entry');
      if(entry)entry.open=true;
      ($('#rfSearch') || $('#watchedInput') || $('#txnForm [name=amount]') || $('#quickInput'))?.focus();
    }
    else if (e.key === '?') $('#helpDlg').showModal();
  });

  // A home-screen app can resume after midnight without a page load.
  let displayDay=today();
  const resumeDay=()=>{
    const next=today();
    if(next===displayDay)return;
    const form=$('#txnForm');
    if(form && (form.elements.name.value||form.elements.amount.value||form.elements.category.value))return;
    if($('#quickInput')?.value||$('#qDate')?.value||$('#qTime')?.value)return;
    if($('#accForm') && ($('#accForm').matches(':focus-within') || $('#accForm').elements.name.value ||
      $('#accForm').elements.balance.value || $('.acc-pay:not([hidden])')))return;
    displayDay=next;
    if(['#/today','#/money','#/money/savings','#/accounts'].includes(location.hash))render();
  };
  addEventListener('pageshow',resumeDay);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeDay()});
  // Keep other tabs in sync.
  addEventListener('storage', e => {
    if (e.key !== STORE_KEY || !e.newValue) return;
    try { db = normalize(JSON.parse(e.newValue)); render(); }
    catch (err) { console.error('Marginalia: could not sync from another tab', err); }
  });

  // ---------------------------------------------------------------- boot
  if (!location.hash) history.replaceState(null, '', '#/today');
  syncNotifyBtn();
  render();
  checkReminders();
  setInterval(checkReminders, 15000);
  setInterval(() => { if (location.hash.startsWith('#/today')) { /* refresh relative times without stealing focus */ if (!/INPUT|TEXTAREA/.test(document.activeElement?.tagName) && !$('#quickInput')?.value && !$('#qDate')?.value && !$('#qTime')?.value) render(); } }, 60000);
})();
