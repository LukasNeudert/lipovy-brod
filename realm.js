/* Between the settlements: sending goods by cart, moving soldiers, calling for support against an announced attack and the
   "Přivézt" shortcut (fetch what a cost is missing from the nearest settlements). Four small sheets in the shared modal;
   the rules live in engine.js (haul, shift, support, fetchPlan). Nothing here shows while the realm is a single village. */
(() => {
  'use strict';
  const V = window.VillageGame, D = window.VillageData;
  if (!V) return;
  const { G, t, num, icon, clock, dur, toast } = V, $ = id => document.getElementById(id);
  const hhmm = at => new Date(at).toLocaleTimeString(V.lang === 'cs' ? 'cs-CZ' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  const BOT = new Map(D.BOTS.map(b => [b.id, b]));
  const uim = u => '<img class="uimg sm" src="art/units/' + u + '.jpg' + V.ARTV + '" alt="' + t('u_' + u) + '" title="' + t('u_' + u) + '">';   // a plain portrait: a tap must not open the unit's card over the sheet
  let mode = null, st = {};   // which sheet is open and what the player has dialled in
  const put = html => { const sh = $('sheet'), top = sh.scrollTop; sh.innerHTML = html; $('modal').hidden = false; sh.scrollTop = top; };
  const head = title => '<button class="x" data-shut aria-label="close">✕</button><h2>' + title + '</h2>';
  const sel = (key, list, cur, label) => '<select class="fsel wide" data-rl="' + key + '">' + list.map(p => '<option value="' + p.id + '"' + (p.id === cur ? ' selected' : '') + '>' + label(p) + '</option>').join('') + '</select>';
  const resLine = g => D.RES.filter(k => g[k] > 0).map(k => '<span class="rc">' + icon(k) + num(g[k]) + '</span>').join(' ');
  const way = (a, b, secs, now) => '<p class="time">' + t('dist', { n: num(Math.round(G.distance(a, b))) }) + ' · ' + t('travel') + ' <b>' + dur(secs) + '</b> · ' + t('arrives', { t: hhmm(now + secs * 1000) }) + '</p>';

  /* ---------- goods ---------- */
  function drawSend() {
    const all = G.settlements(), a = all.find(p => p.id === st.from), b = all.find(p => p.id === st.to), now = Date.now();
    if (!a || !b) { $('modal').hidden = true; mode = null; return; }
    const load = G.cartLoad, secs = G.travel(a.id, b.id, 'cart');
    let sum = 0; for (const k of D.RES) { st.res[k] = Math.max(0, Math.min(Math.floor(a.res[k]), Math.floor(st.res[k] || 0))); sum += st.res[k]; }
    const c = sum ? G.haulCheck(a.id, b.id, st.res) : null, carts = Math.ceil(sum / load);
    let html = head(t('sendRes')) + '<div class="rlsel"><label>' + t('fromL') + sel('from', all, a.id, p => V.pname(p.id)) + '</label><label>' + t('toL') + sel('to', all.filter(p => p.id !== a.id), b.id, p => V.pname(p.id) + ' · ' + t('dist', { n: num(Math.round(G.distance(a.id, p.id))) })) + '</label></div>';
    for (const k of D.RES) {
      const free = Math.max(0, Math.floor(b.cap - b.res[k] - b.coming[k]));
      html += '<div class="unit hres">' + icon(k) + '<div><b>' + num(a.res[k]) + '</b><span>' + t('roomLeft') + ' <i class="' + (st.res[k] > free ? 'bad' : '') + '">' + num(free) + '</i>' + (b.coming[k] ? ' · ' + t('onWay') + ' ' + num(b.coming[k]) : '') + '</span></div>' +
        '<button class="step" data-rl="step:' + k + ':-1">−</button><input class="cnt big" type="number" inputmode="numeric" min="0" value="' + st.res[k] + '" data-rlin="' + k + '"><button class="step" data-rl="step:' + k + ':1">+</button></div>' +
        '<div class="hq"><button class="chipb" data-rl="part:' + k + ':0">0</button><button class="chipb" data-rl="part:' + k + ':1">⅓</button><button class="chipb" data-rl="part:' + k + ':2">⅔</button><button class="chipb" data-rl="part:' + k + ':3">' + t('maxBtn') + '</button></div>';
    }
    html += way(a.id, b.id, secs, now) + '<p class="time' + (carts > a.carts.free ? ' bad' : '') + '">' + icon('carry') + ' ' + t('cartsUse', { n: carts, m: a.carts.free, a: a.carts.all, c: num(load) }) + '</p>' +
      (c && c.ok && c.lost ? '<p class="why">' + t('overWarn', { n: num(c.lost) }) + '</p>' : '') +
      (back => back.n ? '<button class="mini wide" data-chome="' + a.id + '">' + icon('carry') + ' ' + t('cartsHomeSub', { n: back.n }) + ' · ' + t('cartsHome') + ' ' + V.coin(back.price) + '</button>' : '')(G.cartsBack(a.id)) +
      '<button class="go" data-rl="haul"' + (c && c.ok ? '' : ' disabled') + '>' + t('sendRes') + '</button>' + (c && !c.ok && sum ? '<p class="why">' + t(c.why, c) + '</p>' : '');
    put(html);
  }
  /* the most of one resource that still makes sense: what the sender has, what the free carts take, what fits at the target */
  function mostOf(k) {
    const all = G.settlements(), a = all.find(p => p.id === st.from), b = all.find(p => p.id === st.to);
    const others = D.RES.reduce((x, r) => x + (r === k ? 0 : st.res[r] || 0), 0), free = Math.max(0, Math.floor(b.cap - b.res[k] - b.coming[k]));
    return Math.max(0, Math.min(Math.floor(a.res[k]), a.carts.free * G.cartLoad - others, free));
  }

  /* ---------- soldiers ---------- */
  const movable = army => Object.keys(D.UNITS).filter(u => army[u] > 0 && !D.UNITS[u].ship);
  function drawMove() {
    const all = G.settlements(), a = all.find(p => p.id === st.from), b = all.find(p => p.id === st.to), now = Date.now();
    if (!a || !b) { $('modal').hidden = true; mode = null; return; }
    /* ships can be moved too, but only to the harbour or to a village on the coast (the engine's rule, asked with one ship) */
    const ships = Object.keys(D.UNITS).filter(u => D.UNITS[u].ship && a.army[u] > 0), sea = ships.length > 0 && G.shiftCheck(a.id, b.id, { [ships[0]]: 1 }).ok;
    const h = G.heroInfo(), heroOk = h.at === a.id && h.fit && !h.away, units = movable(a.army).concat(sea ? ships : []);
    if (!sea) for (const u of ships) delete st.units[u];
    if (!heroOk) st.hero = false;
    let n = 0; for (const u of Object.keys(st.units)) { st.units[u] = Math.max(0, Math.min(a.army[u] || 0, Math.floor(st.units[u] || 0))); n += st.units[u]; }
    const c = n || st.hero ? G.shiftCheck(a.id, b.id, st.units, st.hero) : null;
    let html = head(t('moveArmy')) + '<div class="rlsel"><label>' + t('fromL') + sel('from', all, a.id, p => V.pname(p.id) + ' · ' + num(p.men)) + '</label><label>' + t('toL') + sel('to', all.filter(p => p.id !== a.id), b.id, p => V.pname(p.id) + ' · ' + t('dist', { n: num(Math.round(G.distance(a.id, p.id))) })) + '</label></div>';
    if (units.length) html += '<div class="acts2"><button class="mini" data-rl="all:1">' + t('pickAll') + '</button><button class="mini" data-rl="all:0">' + t('pickNone') + '</button></div>';
    for (const u of units) html += '<div class="unit">' + uim(u) + '<div><b>' + t('u_' + u) + '</b><span>' + (D.UNITS[u].ship ? t('kindShip') : t('def') + ' ' + D.UNITS[u].dInf + '/' + D.UNITS[u].dCav) + '</span></div>' +
      '<button class="step" data-rl="ustep:' + u + ':-5">−</button><input class="cnt" type="number" inputmode="numeric" min="0" max="' + a.army[u] + '" value="' + (st.units[u] || 0) + '" data-rlu="' + u + '"><button class="step" data-rl="ustep:' + u + ':5">+</button><small>/ ' + num(a.army[u]) + '</small></div>';
    if (!units.length) html += '<p class="why">' + t('noArmyHere') + '</p>';
    if (heroOk) html += '<button class="mini wide herob' + (st.hero ? ' on' : '') + '" data-rl="hero"><img src="art/hero/' + h.cls + '.jpg' + V.ARTV + '" alt="">' + t(st.hero ? 'heroGoOn' : 'heroGoOff') + '</button>';
    if (ships.length && !sea) html += '<p class="desc">' + t('shipsNote') + '</p>';
    html += (c && c.ok ? way(a.id, b.id, c.secs, now) : '') + '<button class="go" data-rl="shift"' + (c && c.ok ? '' : ' disabled') + '>' + t('moveArmy') + '</button>' + (c && !c.ok ? '<p class="why">' + t(c.why, c) + '</p>' : '');
    put(html);
  }

  /* ---------- support against an announced attack ---------- */
  function drawHelp() {
    const now = Date.now(), x = st.inc, bot = BOT.get(x.bot), rows = G.support(x.target, x.at);
    if (!G.has(x.target) || x.at <= now) { $('modal').hidden = true; mode = null; return; }
    let html = head(t('helpT', { b: V.pname(x.target) })) + '<p class="desc">' + (bot ? bot.who + ' (' + bot.town + ') · ' : '') + t('helpSub') + ' <b data-until="' + x.at + '">' + clock(x.at - now) + '</b> · ' + t('defNow') + ' <b>' + num(G.defenceAt(x.target)) + '</b></p>', any = 0;
    if (!rows.length) html += '<p class="why">' + t('helpNone') + '</p>';
    for (const r of rows) {
      if (!st.pick[r.from]) st.pick[r.from] = r.before && !r.hit ? Object.assign({}, r.units) : {};   // those who make it in time are ticked; the late ones are offered, not chosen
      const p = st.pick[r.from]; let n = 0;
      for (const u of Object.keys(p)) { p[u] = Math.max(0, Math.min(r.units[u] || 0, Math.floor(p[u] || 0))); n += p[u]; }
      const secs = n ? G.travel(r.from, x.target, p) : r.secs, at = now + secs * 1000, ok = at <= x.at;
      any += n;
      html += '<div class="help' + (ok ? '' : ' late') + '"><div class="hh"><b>' + V.pname(r.from) + '</b><span>' + t('dist', { n: num(r.dist) }) + ' · ' + dur(secs) + ' · ' + t('arrives', { t: hhmm(at) }) + (r.hit ? ' · <b class="bad">' + t('helpHit') + '</b>' : '') + '</span><em>' + t(ok ? 'helpBefore' : 'helpLate') + '</em></div><div class="hu">' +
        Object.keys(r.units).map(u => '<label>' + uim(u) + '<input class="cnt" type="number" inputmode="numeric" min="0" max="' + r.units[u] + '" value="' + (p[u] || 0) + '" data-rlh="' + r.from + ':' + u + '"><small>/ ' + num(r.units[u]) + '</small></label>').join('') +
        '</div><div class="hq"><button class="chipb" data-rl="hall:' + r.from + ':1">' + t('pickAll') + '</button><button class="chipb" data-rl="hall:' + r.from + ':0">' + t('pickNone') + '</button></div></div>';
    }
    put(html + '<button class="go" data-rl="help"' + (any ? '' : ' disabled') + '>' + t('helpSend') + '</button>');
  }

  /* ---------- fetch what is missing ---------- */
  function drawBring() {
    const now = Date.now(), plan = G.fetchPlan(st.to, st.need);
    let html = head(t('bringT')) + '<p class="desc">' + V.pname(st.to) + ' · ' + t('missing') + ' ' + resLine(st.need) + '</p>';
    for (const r of plan.list) html += '<div class="unit"><img class="uimg sm" src="art/ui/m-caravan.webp' + V.ARTV + '" alt=""><div><b>' + V.pname(r.from) + '</b><span>' + resLine(r.res) + '</span></div><div class="mwhen"><b>' + hhmm(now + r.secs * 1000) + '</b><span>' + dur(r.secs) + '</span></div></div>';
    if (!plan.list.length) html += '<p class="why">' + t('bringNone') + '</p>';
    else if (!plan.covered) html += '<p class="why">' + t('bringPart') + ' ' + resLine(plan.left) + '</p>';
    st.plan = plan.list;
    put(html + (plan.list.length ? '<button class="go" data-rl="bring">' + t('bringAll') + '</button><button class="mini wide" data-rl="edit">' + t('bringEdit') + '</button>' : '<button class="go" data-shut>' + t('ok') + '</button>'));
  }
  const draw = () => { if (mode === 'send') drawSend(); else if (mode === 'move') drawMove(); else if (mode === 'help') drawHelp(); else if (mode === 'bring') drawBring(); };
  /* the other end of a new transport: the nearest other settlement */
  const nearest = (p, pick = () => true) => G.places().filter(q => q !== p && pick(q)).sort((a, b) => G.distance(a, p) - G.distance(b, p))[0] || null;
  const done = () => { $('modal').hidden = true; mode = null; V.render(); if (window.VillageRegion) window.VillageRegion.refresh(); if (window.VillageHam) window.VillageHam.refresh(); if (window.VillagePan) window.VillagePan.refresh(); };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-bring]');
    if (b) { let need = {}; try { need = JSON.parse(decodeURIComponent(b.dataset.need || '%7B%7D')); } catch { need = {}; } api.bring(b.dataset.bring, need); return; }
    const g = e.target.closest('[data-rsend],[data-rmove]');
    if (g) { if (g.dataset.rsend !== undefined) api.send(g.dataset.rsend || null, g.dataset.rto || null); else api.move(g.dataset.rmove || null, g.dataset.rto || null); return; }
    const el = e.target.closest('#sheet [data-rl]'); if (!el || !mode) return;
    const [act, a, v] = el.dataset.rl.split(':');
    if (act === 'step') st.res[a] = Math.max(0, (st.res[a] || 0) + Number(v) * G.cartLoad);
    else if (act === 'part') st.res[a] = v === '0' ? 0 : Math.floor((st.res[a] = 0, mostOf(a)) * Number(v) / 3);
    else if (act === 'ustep') st.units[a] = Math.max(0, (st.units[a] || 0) + Number(v));
    else if (act === 'all') { const A = G.state.armies[st.from] || {}; st.units = {}; if (a === '1') for (const u of movable(A)) st.units[u] = A[u]; }
    else if (act === 'hero') st.hero = !st.hero;
    else if (act === 'hall') { const r = G.support(st.inc.target, st.inc.at).find(x => x.from === a); st.pick[a] = r && v === '1' ? Object.assign({}, r.units) : {}; }
    else if (act === 'haul') { const r = G.haul(st.from, st.to, st.res); if (!r.ok) { toast(t(r.why, r)); draw(); return; } toast(t('haulSent', { t: dur(r.secs) })); V.snd('build'); done(); return; }
    else if (act === 'shift') { const r = G.shift(st.from, st.to, st.units, st.hero); if (!r.ok) { toast(t(r.why, r)); draw(); return; } toast(t('shiftSent', { t: dur(r.secs) })); V.snd('drum'); done(); return; }
    else if (act === 'help') { let n = 0; for (const from of Object.keys(st.pick)) if (Object.values(st.pick[from]).some(k => k > 0) && G.shift(from, st.inc.target, st.pick[from], false).ok) n++; toast(n ? t('helpSent', { n }) : t('pickSome')); if (n) V.snd('drum'); done(); return; }
    else if (act === 'bring') { let n = 0, last = 0; for (const r of st.plan || []) { const x = G.haul(r.from, st.to, r.res); if (x.ok) { n++; last = Math.max(last, x.secs); } } toast(n ? t('haulSent', { t: dur(last) }) : t('bringNone')); if (n) V.snd('build'); done(); return; }
    else if (act === 'edit') { const r = (st.plan || [])[0]; if (r) { mode = 'send'; st = { from: r.from, to: st.to, res: Object.assign({}, r.res) }; } }
    draw();
  });
  document.addEventListener('change', e => {
    const d = e.target.dataset; if (!mode || !d || !e.target.closest('#sheet')) return;
    if (d.rlin) st.res[d.rlin] = Math.max(0, Math.floor(Number(e.target.value) || 0));
    else if (d.rlu) st.units[d.rlu] = Math.max(0, Math.floor(Number(e.target.value) || 0));
    else if (d.rlh) { const [from, u] = d.rlh.split(':'); (st.pick[from] || (st.pick[from] = {}))[u] = Math.max(0, Math.floor(Number(e.target.value) || 0)); }
    else if (d.rl === 'from') { st.from = e.target.value; if (st.to === st.from) st.to = nearest(st.from); st.units = {}; if (mode === 'send') st.res = {}; }
    else if (d.rl === 'to') st.to = e.target.value;
    else return;
    draw();
  });
  /* the sheet is closed with its own ✕ (ui.js): forget what was open, so a later tap elsewhere is not taken for ours */
  document.addEventListener('click', e => { if (mode && (e.target.closest('[data-shut]') || e.target === $('modal'))) mode = null; }, true);

  const api = window.VillageRealm = {
    get many() { return G.places().length > 1; },
    refresh() { if (mode && !$('modal').hidden && $('sheet').querySelector('[data-rl]')) draw(); },   // something changed under an open sheet (carts called home)
    /* send goods: from / to may be left out (from = the settlement being looked at, to = the nearest other one) */
    send(from, to, res) { if (!api.many) return; from = from || (to ? nearest(to) : G.cur); to = to || nearest(from); mode = 'send'; st = { from, to, res: Object.assign({}, res || {}) }; $('sheet').scrollTop = 0; draw(); },
    move(from, to) { if (!api.many) return; const menOf = q => (G.settlements().find(p => p.id === q) || {}).men || 0; if (from && !to && !menOf(from) && G.places().some(q => q !== from && menOf(q) > 0)) { to = from; from = null; }   /* asked from a settlement with no soldiers: what is meant is bringing some there */ from = from || (to ? nearest(to, q => G.settlements().find(p => p.id === q).men > 0) || nearest(to) : G.cur); to = to || nearest(from); mode = 'move'; st = { from, to, units: {}, hero: false }; $('sheet').scrollTop = 0; draw(); },
    /* an announced attack ({ bot, at, target }): who can come to help, and will they make it */
    support(inc) { if (!inc || !G.has(inc.target)) return; G.mark('help'); mode = 'help'; st = { inc, pick: {} }; $('sheet').scrollTop = 0; draw(); },
    bring(to, need) { if (!api.many || !G.has(to)) return; mode = 'bring'; st = { to, need: need || {} }; $('sheet').scrollTop = 0; draw(); },
    /* the button under a cost that cannot be paid (nothing while there is nowhere to fetch from) */
    bringBtn(c) { return c && c.why === 'lacking' && c.need && c.at && api.many ? '<button class="mini wide bringb" data-bring="' + c.at + '" data-need="' + encodeURIComponent(JSON.stringify(c.need)) + '">' + icon('carry') + ' ' + t('bring') + ' · ' + resLine(c.need) + '</button>' : ''; }
  };
})();
