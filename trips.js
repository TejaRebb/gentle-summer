/* Trip planner. app.js owns storage, routing, the world map and the paced place queue.
   A trip keeps its first day in `due` and its last day in `end`. Everything inside a trip lives in
   db.plans with a `parent` and a `tab`: days (places), book, spend, pack and story.
   `est` is planned money and `amount` is money spent. Neither is ever posted to Money. */
window.tripPlanner = (() => {
  'use strict';
  const MAX_DAYS = 366, KINDS = ['Flight', 'Train', 'Bus', 'Stay'];
  const TABS = [['days', 'Plan'], ['map', 'Map'], ['book', 'Bookings'], ['spend', 'Spend'], ['pack', 'Pack'], ['story', 'Story']];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // ---- dates. Calendar days are plain YYYY-MM-DD strings, so they never shift with the time zone.
  const dayOf = v => {
    if (typeof v === 'number' && Number.isFinite(v)) { const d = new Date(v); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
    return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : '';
  };
  const today = () => dayOf(Date.now());
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const plusDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  const label = (d, o) => new Date(d + 'T00:00').toLocaleDateString('en-IN', o || { day: 'numeric', month: 'short' });
  const clock = t => /^\d{2}:\d{2}/.test(t || '') ? new Date('2000-01-01T' + t.slice(0, 5)).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  function span(t) {
    const start = dayOf(t.due), end = dayOf(t.end);
    return start ? { start, end: end >= start ? end : start, known: !!end } : null;
  }
  function daysOf(t) {
    const s = span(t);
    return s ? Array.from({ length: Math.min(MAX_DAYS, gap(s.start, s.end) + 1) }, (_, i) => plusDays(s.start, i)) : [];
  }
  // Older trips may have a status and no dates, or a departure and no end.
  function phase(t) {
    const s = span(t), now = today(), old = String(t.status || '').toLowerCase();
    if (s && !s.known && old === 'past') return 'past';
    if (!s) return old === 'past' ? 'past' : old === 'ongoing' ? 'current' : 'upcoming';
    if (now < s.start) return 'upcoming';
    return now <= s.end || (!s.known && old === 'ongoing') ? 'current' : 'past';
  }
  function dates(t) {
    const s = span(t);
    if (!s) return 'No dates yet';
    const year = { day: 'numeric', month: 'short', year: 'numeric' };
    return s.start === s.end ? label(s.start, year) : `${label(s.start, s.start.slice(0, 4) === s.end.slice(0, 4) ? undefined : year)} – ${label(s.end, year)}`;
  }
  function countdown(t) {
    const s = span(t), p = phase(t);
    if (!s || p === 'past') return '';
    if (p === 'current') return s.known ? `Day ${gap(s.start, today()) + 1} of ${gap(s.start, s.end) + 1}` : 'Now';
    const n = gap(today(), s.start);
    return n === 1 ? 'Tomorrow' : `In ${n} days`;
  }

  // ---- money, always INR and always inside the trip
  const inr = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
  const num = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
  const total = (items, k) => Math.round(items.reduce((s, x) => s + num(x[k]), 0) * 100) / 100;
  const costs = x => [num(x.est) && inr(num(x.est)) + ' planned', num(x.amount) && inr(num(x.amount)) + ' spent'].filter(Boolean).join(' · ');

  let ctx, trip, tab, modal, map, addDay = {}, lastMove, undos = [];
  const mine = k => (ctx.db.plans || []).filter(x => x.parent === trip.id && tabOf(x.tab) === k);
  const item = id => (ctx.db.plans || []).find(x => x.id === id && x.parent === trip.id);
  const tabOf = t => t === 'itinerary' ? 'days' : t === 'packing' ? 'pack' : t || 'story';
  const nameOf = t => t.name || t.place || 'Trip';

  // ---- changes. Each one is saved, and can be put back exactly where it was.
  function commit(items, change, title, body = '', moving = false) {
    const db = ctx.db, home = x => x.parent ? (db.plans ??= []) : db.trips;
    const before = items.map(x => ({ x, was: { ...x }, at: home(x).indexOf(x), next: home(x)[home(x).indexOf(x) + 1] }))
      .sort((a, b) => b.at - a.at);
    const back = () => {
      for (const { x, was, at, next } of before) {
        const arr = home(was), now = arr.indexOf(x);
        if (now >= 0) arr.splice(now, 1);
        for (const k of Object.keys(x)) delete x[k];
        Object.assign(x, was);
        if (at < 0) continue;
        const spot = next ? arr.indexOf(next) : -1;
        if (spot < 0) arr.push(x); else arr.splice(spot, 0, x);
      }
    };
    change();
    if (ctx.save() === false) { back(); return false; }
    if (moving) lastMove?.remove();
    // An older Undo would also throw away this newer change, or strand it in a trip that no longer exists.
    undos = undos.filter(u => {
      const stale = items.some(x => u.items.includes(x) || u.added.some(t => t.id === x.parent));
      if (stale) u.note.remove();
      return !stale && u.note.isConnected;
    });
    const note = ctx.toast(title, body, ctx.undo(back), 7000);
    undos.push({ note, items, added: before.filter(b => b.at < 0).map(b => b.x) });
    if (moving) lastMove = note;
    return true;
  }
  const drop = x => { const arr = x.parent ? ctx.db.plans : ctx.db.trips; arr.splice(arr.indexOf(x), 1); };
  const add = (x, title, body) => commit([x], () => ctx.db.plans.push(x), title, body);
  const fresh = (k, x) => ({ id: ctx.uid(), parent: trip.id, tab: k, ...x });

  // ---- sheets, in the same dialog style as the money book
  function leave() {
    modal?.close(); modal?.remove(); modal = null;
    try { map?.remove(); } catch { }
    map = null;
  }
  function closeSheet() { modal?.close(); modal?.remove(); modal = null; }
  function sheet(title, fields, submit, action, remove) {
    closeSheet();
    const d = modal = document.createElement('dialog');
    d.className = 'book-modal tv-sheet'; d.setAttribute('aria-labelledby', 'tvSheet');
    d.innerHTML = `<form autocomplete="off" novalidate><div class="bk-line"><h2 id="tvSheet">${esc(title)}</h2><button type="button" aria-label="Close">×</button></div>
      ${fields}<p role="alert" hidden></p>${submit ? `<button type="submit" class="btn">${submit}</button>` : ''}
      ${remove ? `<button type="button" class="bk-delete">${remove[0]}</button>` : ''}</form>`;
    document.body.append(d);
    const form = d.querySelector('form'), error = d.querySelector('[role=alert]');
    d.querySelector('[aria-label=Close]').onclick = closeSheet;
    d.addEventListener('close', () => { if (modal === d) closeSheet(); });
    if (remove) d.querySelector('.bk-delete').onclick = () => { if (remove[1]() !== false) { closeSheet(); redraw(); } };
    form.oninput = () => { error.hidden = true; };
    form.onsubmit = e => {
      e.preventDefault();
      const problem = action(Object.fromEntries(new FormData(form)));
      if (typeof problem === 'string') { error.textContent = problem; error.hidden = false; error.scrollIntoView({ block: 'nearest' }); }
      else if (problem !== false) { closeSheet(); redraw(); }
    };
    d.showModal();
    return form;
  }
  const text = (k, l, v = '', extra = '') => `<label>${l}<input type="text" name="${k}" maxlength="200" value="${esc(v)}" ${extra}></label>`;
  const native = (type, k, l, v = '') => `<label>${l}<input type="${type}" class="pk-native" name="${k}" value="${esc(v)}"></label>`;
  const rupees = (k, l, v) => `<label>${l}<input type="number" name="${k}" inputmode="decimal" min="0" step="0.01" value="${num(v) || ''}"></label>`;
  const pair = (...x) => `<div class="bk-pair">${x.join('')}</div>`;
  const choose = (k, l, opts, v) => `<label>${l}<select class="pk-native" name="${k}">${options(opts, v)}</select></label>`;
  const options = (opts, v) => opts.map(([value, name]) => `<option value="${esc(value)}" ${value === v ? 'selected' : ''}>${esc(name)}</option>`).join('');
  const dayOptions = none => [['', none], ...daysOf(trip).map((d, i) => [d, `Day ${i + 1} · ${label(d, { weekday: 'short', day: 'numeric', month: 'short' })}`])];
  const dayName = d => { const i = daysOf(trip).indexOf(d); return i < 0 ? 'Ideas' : 'Day ' + (i + 1); };
  // Returns an error, or writes clean amounts onto the values.
  function readMoney(x, keys = ['est', 'amount']) {
    for (const k of keys) {
      const raw = String(x[k] ?? '').trim(), n = Number(raw);
      if (raw && !(Number.isFinite(n) && n >= 0 && n < 1e10)) return 'Enter an amount of zero or more.';
      x[k] = raw ? num(n) : undefined;
    }
  }
  function readTrip(x) {
    x.name = String(x.name || '').trim(); x.country = String(x.country || '').trim();
    if (!x.name) return 'Enter a destination.';
    if (!dayOf(x.due) || !dayOf(x.end)) return 'Choose a start and an end date.';
    if (x.end < x.due) return 'The end date is before the start date.';
    if (gap(x.due, x.end) >= MAX_DAYS) return `A trip can be up to ${MAX_DAYS} days.`;
    return readMoney(x, ['budget']);
  }

  // ---- list of trips
  function row(t) {
    const p = phase(t);
    return `<a class="tv-trip" href="#/travel/${esc(t.id)}">${ctx.ring?.(t) || ''}<svg class="sdc-shape" width="44" viewBox="0 0 100 100" aria-hidden="true" data-q="${esc([t.place || t.name, t.country].filter(Boolean).join(', '))}"></svg>
      <span><b>${esc(nameOf(t))}</b><small>${esc([t.country, dates(t)].filter(Boolean).join(' · '))}</small></span>
      ${countdown(t) ? `<span class="pill ${p === 'current' ? 'p-today' : 'p-due'}">${countdown(t)}</span>` : ''}</a>`;
  }
  function home(c) {
    ctx = c; leave();
    const trips = ctx.db.trips, first = t => span(t)?.start || '';
    const groups = [['upcoming', 'Upcoming'], ['current', 'Current'], ['past', 'Past']].map(([k, name]) => {
      const list = trips.filter(t => phase(t) === k)
        .sort((a, b) => k === 'past' ? first(b).localeCompare(first(a)) : (first(a) || '9').localeCompare(first(b) || '9'));
      return list.length ? `<section class="tv-group" data-phase="${k}"><h2>${name}</h2>${list.map(row).join('')}</section>` : '';
    }).join('');
    return `<details class="tv-new" ${trips.length ? '' : 'open'}><summary class="btn">New trip</summary>
      <form data-add="trips" novalidate><label>Destination<input name="name" type="text" maxlength="100" required></label><label>Country<input name="country" type="text" maxlength="60" placeholder="Optional"></label>
      <label>Starts<input name="due" type="date"></label><label>Ends<input name="end" type="date"></label><label>Budget ₹<input name="budget" type="number" min="0" step="0.01" placeholder="Optional"></label>
      <button class="btn primary">Create trip</button></form></details>
      ${groups || '<div class="empty"><div class="big">No trips yet.</div>Add a destination and two dates to start planning.</div>'}`;
  }
  function bindHome() {
    const form = ctx.main.querySelector('form[data-add=trips]');
    linkDates(form);
    form.onsubmit = e => {
      e.preventDefault(); e.stopPropagation();
      const x = Object.fromEntries(new FormData(form)), problem = readTrip(x);
      if (problem) return void ctx.toast('Check the trip', problem);
      const t = { id: ctx.uid(), ...x, place: x.name };
      if (commit([t], () => ctx.db.trips.push(t), 'Trip created', nameOf(t))) location.hash = '#/travel/' + t.id + '/days';
    };
  }
  // Picking a start fills an empty or earlier end, so one-day trips take one tap.
  function linkDates(form) {
    const { due, end } = form.elements;
    due.addEventListener('change', () => {
      if (due.value && (!end.value || end.value < due.value)) { end.value = due.value; end.dispatchEvent(new Event('change', { bubbles: true })); }
    });
  }
  function editTrip() {
    const s = span(trip), t = trip;
    const form = sheet('Edit trip', text('name', 'Destination', nameOf(t)) + text('country', 'Country', t.country) +
      pair(native('date', 'due', 'Starts', s?.start), native('date', 'end', 'Ends', s?.known ? s.end : '')) + rupees('budget', 'Budget ₹', t.budget), 'Save', x => {
      const problem = readTrip(x);
      if (problem) return problem;
      // The whole trip moved: carry the day plan along. Real bookings keep their real dates.
      const by = s?.known && gap(s.start, s.end) === gap(x.due, x.end) ? gap(s.start, x.due) : 0;
      const shift = by ? [...mine('days'), ...mine('story')].filter(p => dayOf(p.day)) : [];
      const kept = by && mine('book').length ? ' Bookings kept their own dates.' : '';
      return commit([t, ...shift], () => {
        Object.assign(t, x, { place: x.name === nameOf(t) && t.place || x.name });
        shift.forEach(p => { p.day = plusDays(p.day, by); });
      }, 'Trip saved', shift.length ? `The day plan moved with it.${kept}` : dates(t));
    }, ['Delete trip', () => {
      const parts = ctx.db.plans.filter(p => p.parent === t.id);
      if (!commit([t, ...parts], () => { parts.forEach(drop); drop(t); }, 'Trip deleted', nameOf(t))) return false;
      location.hash = '#/travel';
    }]);
    linkDates(form);
  }

  // ---- places
  function placeRow(x) {
    const about = [x.note, x.addr && x.addr.split(',').slice(1, 3).join(',').trim(), costs(x)].filter(Boolean).join(' · ');
    return `<li class="tv-item" data-id="${esc(x.id)}"><button type="button" class="tv-name" data-tv="place"><b>${esc(x.name)}</b>${about ? `<small>${esc(about)}</small>` : ''}</button>
      <button type="button" class="tv-grip" data-tv="move" aria-label="Move ${esc(x.name)}" title="Drag, or tap to choose a day"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></button></li>`;
  }
  const onDay = d => mine('days').filter(x => dayOf(x.day) === d);
  const ideas = () => { const all = new Set(daysOf(trip)); return mine('days').filter(x => !all.has(dayOf(x.day))); };
  function planView() {
    const days = daysOf(trip), now = today();
    let pick = addDay[trip.id] ?? (days.includes(now) ? now : '');
    if (pick && !days.includes(pick)) pick = '';
    const lost = mine('book').filter(b => !days.some(d => bookingOn(b, d)));
    return `<form data-add="plans" class="tv-add"><label>Place<input id="tvName" name="name" type="text" maxlength="200" placeholder="Type a place"></label>
      <label>Add to<select name="day">${options(dayOptions('Ideas'), pick)}</select></label>
      <button class="btn primary">Add</button><button type="button" class="btn outline" data-tv="search">Search</button></form>
      <div class="tv-hits" aria-live="polite"></div>
      ${days.length ? '' : '<p class="callout"><b>No dates yet</b>Add dates to plan day by day. <button type="button" class="lbl" data-tv="trip">Add dates</button></p>'}
      ${lost.length && days.length ? `<p class="muted">${plural(lost.length, 'booking')} outside these dates. <a href="#/travel/${esc(trip.id)}/book">See bookings</a></p>` : ''}
      ${days.map((d, i) => `<section class="tv-day" ${d === now ? 'aria-current="date"' : ''}><header><h2>Day ${i + 1}</h2><small>${label(d, { weekday: 'short', day: 'numeric', month: 'short' })}</small>${d === now ? '<span class="pill p-today">Today</span>' : ''}
        <button type="button" class="lbl" data-tv="addto" data-day="${d}" aria-label="Add a place to day ${i + 1}">Add</button></header>
        ${bookingLines(d)}<ol class="tv-list" data-day="${d}" aria-label="Day ${i + 1} places">${onDay(d).map(placeRow).join('')}</ol></section>`).join('')}
      <section class="tv-day tv-ideas"><header><h2>Ideas</h2><small>Places without a day</small></header>
        <ol class="tv-list" data-day="" aria-label="Ideas">${ideas().map(placeRow).join('')}</ol></section>`;
  }
  const clearForm = () => ctx.main.querySelector('.tv form').reset();
  function addPlace(x, day) {
    const p = fresh('days', { ...x, day });
    addDay[trip.id] = day;
    if (add(p, 'Added to ' + dayName(day), p.name)) { clearForm(); redraw(); ctx.main.querySelector('#tvName')?.focus({ preventScroll: true }); }
  }
  function editPlace(x) {
    const day = shownDay(x);
    sheet('Edit place', text('name', 'Place', x.name) + choose('day', 'Day', dayOptions('Ideas'), day) + text('note', 'Note', x.note) +
      pair(rupees('est', 'Planned ₹', x.est), rupees('amount', 'Spent ₹', x.amount)) + (x.addr ? `<p>${esc(x.addr)}</p>` : ''), 'Save', v => {
      if (!v.name.trim()) return 'Enter a place.';
      const problem = readMoney(v);
      if (problem) return problem;
      return commit([x], () => { Object.assign(x, v, { name: v.name.trim(), day: x.day }); if (v.day !== day) place(x, v.day); }, 'Place saved', x.name);
    }, removal(x, 'Remove place'));
  }
  const removal = (x, name) => [name, () => commit([x], () => drop(x), 'Removed', x.name)];
  // The order of places in a day is their order in db.plans.
  function place(x, day, before) {
    const arr = ctx.db.plans;
    arr.splice(arr.indexOf(x), 1);
    x.day = day;
    const spot = before ? arr.indexOf(before) : -1;
    if (spot < 0) arr.push(x); else arr.splice(spot, 0, x);
  }
  // The day a form shows. A day outside the trip shows as none and is kept unless another is chosen.
  const shownDay = x => daysOf(trip).includes(dayOf(x.day)) ? dayOf(x.day) : '';
  const listOf = x => { const d = shownDay(x); return { day: d, items: d ? onDay(d) : ideas() }; };
  function move(x, day, before) {
    const { day: from, items } = listOf(x), i = items.indexOf(x);
    if (before === x || (from === day && (items[i + 1] || null) === (before || null))) return;
    if (commit([x], () => place(x, from === day ? x.day : day, before), from === day ? 'Order changed' : 'Moved to ' + dayName(day), x.name, true)) redraw();
  }
  function nudge(x, by) {
    const { day, items } = listOf(x), i = items.indexOf(x), to = i + by;
    if (to < 0 || to >= items.length) return;
    move(x, day, by < 0 ? items[to] : items[to + 1]);
  }
  const focusGrip = id => ctx.main.querySelector(`.tv-item[data-id="${CSS.escape(id)}"] .tv-grip`)?.focus();
  function moveSheet(x) {
    const { day, items } = listOf(x), i = items.indexOf(x);
    const go = (id, name, off) => `<button type="button" class="btn outline" data-go="${esc(id)}" ${off ? 'disabled' : ''}>${esc(name)}</button>`;
    const form = sheet('Move ' + x.name, `<div class="bk-pair">${go('up', '↑ Earlier', i < 1)}${go('down', '↓ Later', i > items.length - 2)}</div><div class="tv-days">${dayOptions('Ideas').map(([d, n]) => go('d' + d, n, d === day)).join('')}</div>`);
    form.onclick = e => {
      const to = e.target.dataset.go;
      if (!to) return;
      closeSheet();
      if (to[0] === 'd' && to !== 'down') move(x, to.slice(1)); else nudge(x, to === 'up' ? -1 : 1);
      focusGrip(x.id);
    };
  }
  // One pointer path for mouse, pen and touch. The row follows the pointer; the list changes on release.
  function bindDrag(root) {
    let justDragged = false;
    root.addEventListener('click', e => { if (justDragged) { justDragged = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    root.addEventListener('pointerdown', e => {
      const grip = e.target.closest('.tv-grip');
      justDragged = false;
      if (!grip || !e.isPrimary || e.button !== 0) return;
      const li = grip.closest('.tv-item'), y0 = e.clientY, s0 = scrollY, line = document.createElement('li');
      line.className = 'tv-drop'; line.setAttribute('aria-hidden', 'true');
      let y = y0, live = false, frame;
      const track = () => {
        li.style.transform = `translateY(${y - y0 + scrollY - s0}px)`;
        const lists = [...root.querySelectorAll('.tv-list')];
        const list = lists.find(l => y < l.closest('.tv-day').getBoundingClientRect().bottom) || lists.at(-1);
        const next = [...list.querySelectorAll('.tv-item')].find(el => { if (el === li) return false; const r = el.getBoundingClientRect(); return y < r.top + r.height / 2; });
        if (line.parentElement !== list || line.nextElementSibling !== (next || null)) list.insertBefore(line, next || null);
      };
      const tick = () => {
        const top = 70, bottom = innerHeight - 110, by = y < top ? y - top : y > bottom ? y - bottom : 0;
        if (by) { scrollBy({ top: Math.max(-14, Math.min(14, by / 4)), behavior: 'instant' }); track(); }
        frame = requestAnimationFrame(tick);
      };
      const onMove = ev => {
        if (ev.pointerId !== e.pointerId) return;
        y = ev.clientY;
        if (!live && Math.abs(y - y0) < 6) return;
        if (!live) { live = true; li.classList.add('dragging'); frame = requestAnimationFrame(tick); }
        track();
      };
      const end = ev => {
        if (ev.type === 'keydown' ? ev.key !== 'Escape' : ev.pointerId !== e.pointerId) return;
        cancelAnimationFrame(frame);
        stop.abort();
        const list = line.parentElement, next = line.nextElementSibling;
        line.remove(); li.classList.remove('dragging'); li.style.transform = '';
        if (!live) return;
        justDragged = true; setTimeout(() => { justDragged = false; }, 350);
        const x = item(li.dataset.id);
        if (ev.type === 'pointerup' && list && li.isConnected && x) {
          const after = next === li ? li.nextElementSibling : next;
          move(x, list.dataset.day, after ? item(after.dataset.id) : undefined);
        }
      };
      const stop = new AbortController(), on = (t, f) => document.addEventListener(t, f, { signal: stop.signal });
      on('pointermove', onMove); on('pointerup', end); on('pointercancel', end); on('keydown', end);
    });
    root.addEventListener('keydown', e => {
      const grip = e.target.closest('.tv-grip');
      if (!grip || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const id = grip.closest('.tv-item').dataset.id;
      nudge(item(id), e.key === 'ArrowUp' ? -1 : 1); focusGrip(id);
    });
  }

  // ---- place search. One request per press, through the shared queue, as the map service asks.
  const found = new Map();
  async function lookUp(q, wanted) {
    const near = [trip.place || trip.name, trip.country].filter(Boolean).join(', ');
    const key = (q + '|' + near).toLowerCase();
    if (found.has(key)) return found.get(key);
    let hits = [];
    for (const s of new Set([near ? q + ', ' + near : q, q])) {
      const res = await ctx.requestPlace('https://nominatim.openstreetmap.org/search?format=json&limit=5&q=' + encodeURIComponent(s), wanted);
      if (!res.ok) throw Error('HTTP ' + res.status);
      hits = (await res.json()).map(r => ({ name: r.name || String(r.display_name || q).split(',')[0], addr: String(r.display_name || ''), lat: +r.lat, lng: +r.lon }))
        .filter(r => Number.isFinite(r.lat) && Number.isFinite(r.lng));
      if (hits.length) break;
    }
    found.set(key, hits);
    return hits;
  }
  async function search(q, box, onPick) {
    if (!q) return void (box.innerHTML = '<p class="muted">Type a place first.</p>');
    const run = box.run = {}, wanted = () => box.isConnected && box.run === run;
    box.innerHTML = '<p class="muted">Searching…</p>';
    try {
      const hits = await lookUp(q, wanted);
      if (!wanted()) return;
      box.innerHTML = hits.length ? hits.map((h, i) => `<button type="button" class="tv-hit" data-hit="${i}"><b>${esc(h.name)}</b><small>${esc(h.addr)}</small></button>`).join('') + '<small class="muted">Search © OpenStreetMap contributors</small>'
        : '<p class="muted">Nothing found. You can still add it as typed.</p>';
      box.onclick = e => { const b = e.target.closest('[data-hit]'); if (b) onPick(hits[b.dataset.hit]); };
    } catch {
      if (wanted()) box.innerHTML = '<p class="muted">Search needs a connection. You can still add it as typed.</p>';
    }
  }

  // ---- bookings
  const isStay = b => b.kind === 'Stay';
  const route = b => [b.from, b.to].filter(Boolean).join(' → ');
  // What a booking means on a given day, or null.
  function bookingOn(b, d) {
    const from = dayOf(b.day), to = dayOf(b.endDay);
    if (d === from) return { time: b.time, what: isStay(b) ? 'Check in' : b.kind + ' departs', until: d === to && clock(b.endTime) ? (isStay(b) ? 'check out ' : 'arrives ') + clock(b.endTime) : '' };
    if (d === to) return { time: b.endTime, what: isStay(b) ? 'Check out' : b.kind + ' arrives' };
    if (isStay(b) && from < d && d < to) return { time: '', what: 'Staying' };
    return null;
  }
  function bookingLines(d, read) {
    const list = mine('book').map(b => ({ b, on: bookingOn(b, d) })).filter(x => x.on)
      .sort((x, y) => (x.on.time || '99').localeCompare(y.on.time || '99'));
    const inner = ({ b, on }) => `<span>${esc([on.what, clock(on.time), on.until].filter(Boolean).join(' · '))}</span><b>${esc(b.name)}</b>${route(b) ? `<small>${esc(route(b))}</small>` : ''}`;
    return list.length ? `<ul class="tv-book">${list.map(x => read ? `<li>${inner(x)}</li>` : `<li data-id="${esc(x.b.id)}"><button type="button" data-tv="booking">${inner(x)}</button></li>`).join('')}</ul>` : '';
  }
  function bookView() {
    const days = daysOf(trip), list = mine('book').sort((a, b) => (dayOf(a.day) + (a.time || '99')).localeCompare(dayOf(b.day) + (b.time || '99')));
    const at = (d, t) => [dayOf(d) && label(d, { weekday: 'short', day: 'numeric', month: 'short' }), clock(t)].filter(Boolean).join(', ');
    return `<div class="tv-bar"><button type="button" class="btn" data-tv="newbooking">Add booking</button></div>
      ${list.map(b => `<div class="tv-item" data-id="${esc(b.id)}"><button type="button" class="tv-name" data-tv="booking"><b>${esc(b.name)}</b>
        <small>${esc([b.kind, route(b)].filter(Boolean).join(' · '))}</small><small>${esc([at(b.day, b.time), at(b.endDay === b.day ? '' : b.endDay, b.endTime)].filter(Boolean).join(' – '))}</small>
        ${b.ref || costs(b) ? `<small>${esc([b.ref && 'Ref ' + b.ref, costs(b)].filter(Boolean).join(' · '))}</small>` : ''}</button>
        ${days.length && !days.some(d => bookingOn(b, d)) ? '<span class="pill p-over">Outside trip dates</span>' : ''}</div>`).join('') ||
      '<div class="empty"><div class="big">No bookings yet.</div>Flights, trains, buses and stays appear on their day.</div>'}`;
  }
  function editBooking(b) {
    const s = span(trip), x = b || { kind: 'Flight', day: s?.start || '' };
    const form = sheet(b ? 'Edit booking' : 'Add booking', choose('kind', 'Type', KINDS.map(k => [k, k]), x.kind) + text('name', '<span data-l="name"></span>', x.name) +
      `<div class="bk-pair" data-move>${text('from', 'From', x.from)}${text('to', 'To', x.to)}</div>` +
      pair(native('date', 'day', '<span data-l="start"></span>', x.day), native('time', 'time', 'Time', x.time)) +
      pair(native('date', 'endDay', '<span data-l="end"></span>', x.endDay), native('time', 'endTime', 'Time', x.endTime)) +
      text('ref', 'Booking reference', x.ref) + pair(rupees('est', 'Planned ₹', x.est), rupees('amount', 'Spent ₹', x.amount)), 'Save booking', v => {
      v.name = v.name.trim();
      if (!v.name) return 'Enter a name for the booking.';
      if (!dayOf(v.day)) return isStay(v) ? 'Choose a check-in date.' : 'Choose a departure date.';
      if (isStay(v) && !dayOf(v.endDay)) return 'Choose a check-out date.';
      if (!v.endDay && v.endTime) v.endDay = v.day;
      if (v.endDay && v.endDay < v.day) return isStay(v) ? 'Check-out is before check-in.' : 'Arrival is before departure.';
      if (isStay(v)) v.from = v.to = '';
      const problem = readMoney(v);
      if (problem) return problem;
      return b ? commit([b], () => Object.assign(b, v), 'Booking saved', v.name) : add(fresh('book', v), 'Booking added', v.name);
    }, b && removal(b, 'Remove booking'));
    const words = () => {
      const k = form.elements.kind.value, stay = k === 'Stay';
      const l = { name: { Flight: 'Airline or flight', Train: 'Train', Bus: 'Bus operator', Stay: 'Place to stay' }[k], start: stay ? 'Check in' : 'Departs', end: stay ? 'Check out' : 'Arrives' };
      for (const el of form.querySelectorAll('[data-l]')) el.textContent = l[el.dataset.l];
      form.querySelector('[data-move]').hidden = stay;
    };
    form.elements.kind.onchange = words; words();
  }

  // ---- map. Everything below it is plain HTML and works without it.
  const located = x => Number.isFinite(x.lat) && Number.isFinite(x.lng);
  function mapView() {
    const days = daysOf(trip), all = mine('days'), off = all.filter(x => !located(x));
    const line = x => { const n = days.indexOf(dayOf(x.day)) + 1; return `<li data-id="${esc(x.id)}"><button type="button" class="tv-name" data-tv="show"><i class="tv-n">${n || '·'}</i><b>${esc(x.name)}</b><small>${n ? 'Day ' + n : 'Ideas'}</small></button></li>`; };
    const pinned = [...days.flatMap(onDay), ...ideas()].filter(located);
    return `<div id="tvMap" class="tv-map"><div class="rs-map-off">Loading map…</div></div><p class="muted tv-tiles" hidden>The map background needs a connection. Your pins still show.</p>
      ${pinned.length ? `<ul class="tv-pins">${pinned.map(line).join('')}</ul>` : '<p class="muted">No pins yet. Search for a place in Plan, or find one below.</p>'}
      ${off.length ? `<h2>Not on the map</h2><ul class="tv-pins">${off.map(x => `<li data-id="${esc(x.id)}"><span class="tv-off"><b>${esc(x.name)}</b><button type="button" class="lbl" data-tv="locate" aria-label="Find ${esc(x.name)}">Find</button></span><div class="tv-hits" aria-live="polite"></div></li>`).join('')}</ul>` : ''}`;
  }
  let marks = new Map();
  async function drawMap() {
    const el = ctx.main.querySelector('#tvMap'), days = daysOf(trip), pts = mine('days').filter(located);
    const centre = ctx.db.settings.geo?.[[trip.place || trip.name, trip.country].filter(Boolean).join(', ').trim().toLowerCase()];
    marks = new Map();
    try {
      const L = await window.loadLeaflet();
      if (!el.isConnected) return;
      el.textContent = '';
      const m = map = L.map(el, { scrollWheelZoom: false, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 })
        .on('tileerror', () => { const n = ctx.main.querySelector('.tv-tiles'); if (n) n.hidden = false; }).addTo(m);
      for (const x of pts) {
        const n = days.indexOf(dayOf(x.day)) + 1;
        marks.set(x.id, L.marker([x.lat, x.lng], { alt: `${x.name}, ${n ? 'day ' + n : 'idea'}`, icon: L.divIcon({ className: '', html: `<div class="rs-pin ${n ? '' : 'wish'}"><b>${n || '·'}</b></div>`, iconSize: [30, 38], iconAnchor: [15, 36] }) })
          .addTo(m).bindPopup(`<b>${esc(x.name)}</b><br>${n ? 'Day ' + n : 'Ideas'}`, { offset: [0, -28] }));
      }
      if (pts.length > 1) m.fitBounds(pts.map(x => [x.lat, x.lng]), { padding: [40, 40], maxZoom: 15 });
      else if (pts.length) m.setView([pts[0].lat, pts[0].lng], 14);
      else if (centre) m.setView(centre, 11);
      else m.setView([20, 78], 4);
      setTimeout(() => { if (map === m) m.invalidateSize(); }, 60);
    } catch (err) {
      console.warn('Trip map unavailable.', err);
      try { map?.remove(); } catch { }
      map = null; marks = new Map();
      if (el.isConnected) el.innerHTML = '<div class="rs-map-off">The map needs a connection. Your plan is safe.</div>';
    }
  }

  // ---- spend, pack and story
  function spendView() {
    const groups = [['book', 'Bookings'], ['days', 'Places'], ['spend', 'Other']].map(([k, n]) => [n, mine(k).filter(x => k === 'spend' || num(x.est) || num(x.amount))]);
    const all = groups.flatMap(g => g[1]), planned = total(all, 'est'), spent = total(all, 'amount'), budget = num(trip.budget), limit = budget || planned;
    const left = Math.round((limit - spent) * 100) / 100;
    return `<div class="tv-sum">${budget ? `<div><span>Budget</span><b>${inr(budget)}</b></div>` : ''}<div><span>Planned</span><b>${inr(planned)}</b></div><div><span>Spent</span><b>${inr(spent)}</b></div>
      ${limit ? `<div class="${left < 0 ? 'over' : ''}"><span>${left < 0 ? 'Over' : 'Left'}</span><b>${inr(Math.abs(left))}</b></div>` : ''}</div>
      <p class="muted">These amounts stay in this trip. They are not added to Money.</p>
      <form data-add="plans"><label>Item<input name="name" type="text" maxlength="200"></label><label>Planned ₹<input name="est" type="number" min="0" step="0.01" inputmode="decimal"></label><label>Spent ₹<input name="amount" type="number" min="0" step="0.01" inputmode="decimal"></label><button class="btn primary">Add</button></form>
      ${groups.map(([n, list]) => list.length ? `<h2>${n}</h2><div class="tv-costs">${list.map(x => `<div class="tv-item" data-id="${esc(x.id)}"><button type="button" class="tv-name" data-tv="cost"><b>${esc(x.name)}</b><small>${esc(costs(x) || 'No amount')}</small></button></div>`).join('')}</div>` : '').join('')}`;
  }
  function editCost(x) {
    if (tabOf(x.tab) === 'book') return editBooking(x);
    if (tabOf(x.tab) === 'days') return editPlace(x);
    sheet('Edit cost', text('name', 'Item', x.name) + pair(rupees('est', 'Planned ₹', x.est), rupees('amount', 'Spent ₹', x.amount)), 'Save', v => {
      if (!v.name.trim()) return 'Enter an item.';
      return readMoney(v) || commit([x], () => Object.assign(x, v, { name: v.name.trim() }), 'Cost saved', x.name);
    }, removal(x, 'Remove cost'));
  }
  function packView() {
    const list = mine('pack'), left = list.filter(x => !x.done).length;
    return `<form data-add="plans"><label>Item<input name="name" type="text" maxlength="200"></label><button class="btn primary">Add</button></form>
      ${list.length ? `<p class="muted">${left ? plural(left, 'thing') + ' left to pack.' : 'All packed.'}</p>` : ''}
      ${list.map(x => `<div class="tv-item tv-pack" data-id="${esc(x.id)}"><label><input type="checkbox" class="check" data-tv="packed" ${x.done ? 'checked' : ''}><span>${esc(x.name)}</span></label><button type="button" class="lbl danger" data-tv="remove" aria-label="Remove ${esc(x.name)}">Remove</button></div>`).join('') || '<div class="empty"><div class="big">Nothing to pack yet.</div></div>'}`;
  }
  function storyView() {
    return `<form data-add="plans" class="tv-story"><label>Note<textarea name="name" rows="3" maxlength="5000" placeholder="What happened?"></textarea></label><label>Day<select name="day">${options(dayOptions('Whole trip'), daysOf(trip).includes(today()) ? today() : '')}</select></label><button class="btn primary">Add</button></form>
      ${mine('story').map(x => `<div class="tv-item" data-id="${esc(x.id)}"><button type="button" class="tv-name" data-tv="note"><small>${dayOf(x.day) ? label(x.day) : 'Whole trip'}</small><span class="tv-text">${esc(x.name)}</span></button></div>`).join('') || '<div class="empty"><div class="big">No notes yet.</div>They become the story of the trip once it ends.</div>'}`;
  }
  function editNote(x) {
    const day = shownDay(x);
    sheet('Edit note', `<label>Note<textarea name="name" rows="6" maxlength="5000">${esc(x.name)}</textarea></label>` + choose('day', 'Day', dayOptions('Whole trip'), day), 'Save', v =>
      v.name.trim() ? commit([x], () => Object.assign(x, v, { name: v.name.trim(), day: v.day === day ? x.day : v.day }), 'Note saved') : 'Write something first.', removal(x, 'Remove note'));
  }

  // ---- a finished trip reads as one page
  function readView() {
    const days = daysOf(trip), notes = mine('story'), money = ctx.db.plans.filter(x => x.parent === trip.id), spent = total(money, 'amount'), planned = total(money, 'est');
    const para = x => `<p class="tv-text">${esc(x.name)}</p>`, seen = days.flatMap(onDay).length, left = ideas();
    const facts = [days.length && span(trip).known && plural(days.length, 'day'), seen && plural(seen, 'place'), spent && inr(spent) + ' spent' + (planned ? ' of ' + inr(planned) + ' planned' : '')].filter(Boolean);
    const others = mine('book').filter(b => !days.some(d => bookingOn(b, d)));
    const base = '#/travel/' + esc(trip.id);
    return `<article class="tv-read">${facts.length ? `<p class="tv-facts">${esc(facts.join(' · '))}</p>` : ''}${notes.filter(x => !days.includes(dayOf(x.day))).map(para).join('')}
      ${days.map((d, i) => {
        const body = bookingLines(d, true) + (onDay(d).length ? `<ul class="tv-seen">${onDay(d).map(x => `<li><b>${esc(x.name)}</b>${x.note ? `<small>${esc(x.note)}</small>` : ''}</li>`).join('')}</ul>` : '') + notes.filter(x => dayOf(x.day) === d).map(para).join('');
        return body ? `<section><h2>Day ${i + 1} <small>${label(d, { weekday: 'long', day: 'numeric', month: 'long' })}</small></h2>${body}</section>` : '';
      }).join('')}
      ${others.length ? `<section><h2>Bookings</h2><ul class="tv-seen">${others.map(b => `<li><b>${esc(b.name)}</b><small>${esc([b.kind, route(b), dayOf(b.day) && label(b.day)].filter(Boolean).join(' · '))}</small></li>`).join('')}</ul></section>` : ''}
      ${left.length ? `<section><h2>For next time</h2><ul class="tv-seen">${left.map(x => `<li><b>${esc(x.name)}</b></li>`).join('')}</ul></section>` : ''}
      ${money.some(x => tabOf(x.tab) !== 'pack') ? '' : '<div class="empty"><div class="big">Nothing written down.</div>Add a note while you still remember it.</div>'}</article>
      <div class="tabs"><a href="${base}/map">Map</a><a href="${base}/spend">Costs</a><a href="${base}/story">Add a note</a><a href="${base}/days">Edit trip</a></div>`;
  }

  // ---- screen
  const views = { days: planView, map: mapView, book: bookView, spend: spendView, pack: packView, story: storyView, read: readView };
  function redraw(still = true) {
    const past = phase(trip) === 'past', base = '#/travel/' + esc(trip.id);
    // Undo and edits redraw the same tab. Keep what is half-typed, and keep keyboard focus on its item.
    const key = trip.id + '/' + tab, old = ctx.main.querySelector('.tv'), same = old?.dataset.key === key;
    const typed = same ? [...old.querySelectorAll(tab === 'story' ? 'form :is(textarea, select)' : 'form input')].map(el => [el.name, el.value]) : [];
    const at = same && old.contains(document.activeElement) ? document.activeElement : null;
    const focus = [at?.closest('[data-id]')?.dataset.id, at?.closest('[data-tv]')?.dataset.tv];
    try { map?.remove(); } catch { }
    map = null;
    const tabs = tab === 'read' ? '' : `<nav class="tabs tv-tabs" aria-label="Trip">${past ? `<a href="${base}">Read</a>` : ''}${TABS.map(([k, n]) => `<a href="${base}/${k}" ${k === tab ? 'class="on" aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
    ctx.main.innerHTML = `<div class="tv ${still ? '' : 'fade'}" data-key="${esc(key)}"><header class="page"><div class="eyebrow"><a href="#/travel">← All trips</a></div><h1>${esc(nameOf(trip))}.</h1>
      <p class="lede">${esc([trip.country, dates(trip), past ? '' : countdown(trip)].filter(Boolean).join(' · '))} <button type="button" class="lbl" data-tv="trip">Edit</button></p></header>${tabs}${views[tab]()}</div>`;
    const root = ctx.main.firstElementChild, form = root.querySelector('form');
    root.addEventListener('click', act);
    if (form) {
      form.onsubmit = submit;
      for (const [name, value] of typed) {
        const el = form.elements[name];
        if (el?.options ? [...el.options].some(o => o.value === value) : el && value) el.value = value;
      }
    }
    if (focus[1]) root.querySelector(`${focus[0] ? `[data-id="${CSS.escape(focus[0])}"] ` : ''}[data-tv="${focus[1]}"]`)?.focus({ preventScroll: true });
    if (tab === 'days') {
      bindDrag(root);
      const pick = form.elements.day;
      pick.onchange = () => { addDay[trip.id] = pick.value; };
    }
    if (tab === 'map') drawMap();
  }
  function submit(e) {
    e.preventDefault(); e.stopPropagation();
    const form = e.target, v = Object.fromEntries(new FormData(form));
    v.name = v.name.trim();
    if (!v.name) return void ctx.toast('Type something first.');
    if (tab === 'days') return addPlace({ name: v.name }, v.day);
    const problem = tab === 'spend' && (readMoney(v) || (num(v.est) || num(v.amount) ? '' : 'Enter a planned or spent amount.'));
    if (problem) return void ctx.toast('Check the amount', problem);
    if (add(fresh(tab, v), 'Added', v.name.slice(0, 80))) { form.reset(); redraw(); ctx.main.querySelector('form [name=name]')?.focus({ preventScroll: true }); }
  }
  function act(e) {
    const el = e.target.closest('[data-tv]');
    if (!el) return;
    const x = item(el.closest('[data-id]')?.dataset.id), form = ctx.main.querySelector('.tv form');
    switch (el.dataset.tv) {
      case 'trip': return editTrip();
      case 'place': return editPlace(x);
      case 'move': return moveSheet(x);
      case 'booking': return editBooking(x);
      case 'newbooking': return editBooking();
      case 'cost': return editCost(x);
      case 'note': return editNote(x);
      case 'remove': if (commit([x], () => drop(x), 'Removed', x.name)) redraw(); return;
      case 'packed': commit([x], () => { x.done = el.checked; }, x.done ? 'Back on the list' : 'Packed', x.name, true); return redraw();
      case 'addto': {
        const pick = form.elements.day;
        pick.value = el.dataset.day; pick.dispatchEvent(new Event('change', { bubbles: true }));
        form.scrollIntoView({ block: 'center', behavior: 'instant' });
        return form.elements.name.focus({ preventScroll: true });
      }
      case 'search': {
        const input = form.elements.name;
        return search(input.value.trim(), ctx.main.querySelector('.tv-hits'), hit => addPlace(hit, form.elements.day.value));
      }
      case 'locate': return search(x.name, el.closest('li').querySelector('.tv-hits'), h => {
        if (commit([x], () => Object.assign(x, { lat: h.lat, lng: h.lng, addr: h.addr }), 'Pinned', x.name)) redraw();
      });
      case 'show': {
        const mark = marks.get(x.id);
        if (!map || !mark) return void ctx.toast('Map not available', 'Your plan still works.');
        map.setView([x.lat, x.lng], 15); mark.openPopup();
        ctx.main.querySelector('#tvMap').scrollIntoView({ block: 'nearest' });
      }
    }
  }
  function open(c, t, sub) {
    leave();
    ctx = c; trip = t;
    ctx.db.plans ??= [];
    const want = sub && tabOf(sub);
    tab = TABS.some(([k]) => k === want) ? want : phase(t) === 'past' ? 'read' : 'days';
    redraw(false);
  }
  return { home, bindHome, open, leave, phase };
})();
