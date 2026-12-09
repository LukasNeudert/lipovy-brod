/* "Panství": the whole realm on one screen. At the top what needs the player now (at most three cards, sorted by how soon
   he must act), then one list of every settlement in three views (overview / stock / army) with filters and sorting, a
   timeline of everything that is going to happen, quick actions that open the sheets of realm.js, and three things done in
   many settlements at once. A full-screen layer; the rules live in engine.js (realm, recruitAll, surplusPlan, support ...).
   Nothing is rebuilt by the clock: every second the rows are worked out as text and only a row whose text changed is touched;
   countdowns tick in place (ui.js keeps every [data-until] going). */
(() => {
  'use strict';
  const V = window.VillageGame, D = window.VillageData;
  if (!V) return;
  const { G, t, num, icon, clock, dur, toast } = V, $ = id => document.getElementById(id);
  const BOT = new Map(D.BOTS.map(b => [b.id, b]));
  const hhmm = at => new Date(at).toLocaleTimeString(V.lang === 'cs' ? 'cs-CZ' : 'en-GB');
  const chips = (army, max = 99) => { const us = Object.keys(D.UNITS).filter(u => army[u] > 0); return us.slice(0, max).map(u => '<span class="uc"><img src="art/units/' + u + '.jpg' + V.ARTV + '" alt="' + t('u_' + u) + '" title="' + t('u_' + u) + '">' + num(army[u]) + '</span>').join('') + (us.length > max ? '<span class="uc">+' + (us.length - max) + '</span>' : ''); };
  const res3 = (g, all) => D.RES.filter(k => all || g[k] > 0).map(k => '<span class="rc">' + icon(k) + num(g[k] || 0) + '</span>').join('');
  const sumRes = g => D.RES.reduce((a, k) => a + (g[k] || 0), 0);
  const until = at => '<i data-until="' + at + '"></i>';
  const mins = h => dur(Math.max(60, Math.round(h * 60) * 60));
  const pic = p => 'art/ui/' + (p.kind === 'ham' ? 'm-ham' + (p.stage || 1) : 'm-home') + '.webp' + V.ARTV;
  /* write a block only when its text changed; freshly written clocks are filled at once */
  const fill = el => { const now = Date.now(); el.querySelectorAll('[data-until]').forEach(e => { e.textContent = clock(Number(e.dataset.until) - now); }); };
  const set = (el, html) => { if (el._h === html) return false; el._h = html; el.innerHTML = html; fill(el); return true; };

  const root = document.createElement('div');
  root.id = 'pan'; root.hidden = true;
  root.innerHTML = '<div class="pbox"><header class="phd"><img src="art/nav/estate.jpg' + V.ARTV + '" alt=""><div><h2 id="ptitle"></h2><p id="psum"></p></div><button class="x" data-pclose aria-label="close">✕</button></header>' +
    '<div id="palarm" hidden></div><div id="pscroll"><section id="pneed"></section><div class="otabs" id="ptabs"></div><div id="pbar"></div><div id="pbulk"></div>' +
    '<div id="pbody"><div id="plist"></div><aside id="pside"></aside></div><div id="ptime" hidden></div></div></div>';
  document.body.appendChild(root);

  const f = { hit: false, full: false, rec: false, fav: false, q: '', sort: 'urg' };   // filters combine; the search and the order
  let view = 'over', sel = null, rows = [], byId = new Map(), cards = [], barSig = '', timeSig = '', backHam = false;
  const live = new Map();   // settlement id -> its row in the page
  const narrow = () => root.clientWidth < 900;
  const many = () => rows.length > 1;
  const dirOf = p => { if (p.kind === 'home') return t('pHomeHint'); const a = Math.atan2(p.y - D.HOME.y, p.x - D.HOME.x), i = (Math.round(a / (Math.PI / 4)) + 12) % 8;   /* east is 0 rad and the map's y grows southwards: +4 turns it to W, NW, N ... */ return t('dir' + i) + ' ' + t('dist', { n: num(Math.round(Math.hypot(p.x - D.HOME.x, p.y - D.HOME.y))) }); };
  const typeOf = p => p.kind === 'home' ? t('pHome') + ' · ' + t('level') + ' ' + p.level : p.kind === 'town' ? t('pTown') + ' · ' + t('level') + ' ' + p.level : t('pHam') + ' ' + p.level + '/' + D.HAM.slots + ' · ' + dirOf(p);

  /* ---------- the state of one settlement: the most pressing thing about it and the one action that answers it ---------- */
  function stateOf(p) {
    const m = many(), inc = p.incoming[0];
    if (inc) { let intime = 0; for (const x of G.shifts()) if (x.to === p.id && x.arriveAt <= inc.at) for (const u of Object.keys(x.units)) intime += x.units[u];   // support counts only if it is there before the blow falls
      return { rank: 0, cls: 'bad', html: t(inc.noble ? 'psNoble' : 'psHit') + ' ' + until(inc.at) + (intime ? ' · ' + t('psHelp', { n: num(intime) }) : '') + (p.help.n > intime ? ' · ' + t('psLate', { n: num(p.help.n - intime) }) : ''), act: m ? 'help' : 'enter', label: t(m ? 'findHelp' : 'pEnter') }; }
    if (p.loy !== null && p.loy < 100 && (p.threat || p.loy < 60)) return { rank: 1, cls: 'bad', html: t('loyalty') + ' ' + p.loy, act: m ? 'guard' : 'enter', label: t(m ? 'pGuard' : 'pEnter') };
    if (p.fullIn === 0) return { rank: 2, cls: 'warn', html: t('psFull'), act: m ? 'surplus' : 'enter', label: t(m ? 'pSurplus' : 'pSpend') };
    if (p.fullIn < 1) return { rank: 3, cls: 'warn', html: t('psFullIn', { t: mins(p.fullIn) }), act: m ? 'surplus' : 'enter', label: t(m ? 'pSurplus' : 'pSpend') };
    if (p.build.idle && p.build.can) return { rank: 4, cls: 'todo', html: t('psIdle'), act: 'enter', label: t('pBuild') };
    if (p.build.idle && p.build.lack && m) return { rank: 5, cls: 'todo', html: t('psLack'), act: 'bring', label: t('bring') };
    if (p.train.can) return { rank: 6, cls: 'todo', html: t('psRec'), act: 'recruit', label: t('pRecruit') };
    if (p.loy !== null && p.loy < 100) return { rank: 7, cls: '', html: t('loyalty') + ' ' + p.loy, act: 'enter', label: t('pEnter') };
    return { rank: 9, cls: 'ok', html: t('psOk'), act: 'enter', label: t('pEnter') };
  }
  /* the settlement with the most room for what `p` has too much of, and how much to offer it */
  function surplusOf(p) {
    let best = null, room = -1;
    for (const q of rows) { if (q.id === p.id) continue; const r = D.RES.reduce((a, k) => a + Math.max(0, Math.min(q.cap - q.res[k] - q.coming[k], Math.max(0, p.res[k] - p.cap * .5))), 0); if (r > room) { room = r; best = q; } }
    if (!best) return null;
    const res = {}; let carts = p.carts.free * G.cartLoad;
    for (const k of D.RES.slice().sort((a, b) => p.res[b] / p.cap - p.res[a] / p.cap)) { const v = Math.max(0, Math.floor(Math.min(p.res[k] - p.cap * .5, best.cap - best.res[k] - best.coming[k], carts))); if (v > 0) { res[k] = v; carts -= v; } }
    return { to: best.id, res };
  }
  function enter(id) {
    const p = byId.get(id); if (!p) return;
    if (p.kind === 'ham') { root.hidden = true; window.VillageHam.open(id, true); return; }
    close(); if (id !== V.TOWN) { try { sessionStorage.setItem('lb.fromPan', '1'); } catch (e) { /* private mode */ } V.goTown(id); }   // the page reloads into that settlement: it will offer one tap back here
  }
  function act(kind, id) {
    const p = byId.get(id), R = window.VillageRealm; if (!p) return;
    if (kind === 'help') { const x = G.incomingAt(id)[0]; if (x) R.support(x); }
    else if (kind === 'guard') R.move(null, id);
    else if (kind === 'surplus') { const s = surplusOf(p); R.send(id, s ? s.to : null, s ? s.res : null); }
    else if (kind === 'bring') { if (p.build.lack) R.bring(id, p.build.lack.need); }
    else if (kind === 'recruit') bulk('rec');
    else if (kind === 'farm') { if (window.VillageRaids) window.VillageRaids.farm(id); }
    else enter(id);
  }

  /* ---------- what needs the player: every source makes cards with `by` = the moment he has to have acted ---------- */
  function needs() {
    const now = Date.now(), out = [], m = many(), H = 3600000;
    const one = {};   // chores come one card a kind: the most pressing settlement, and how many more there are
    const chore = (kind, by, c) => { const o = one[kind]; if (!o) one[kind] = Object.assign(c, { by, more: 0 }); else { o.more++; if (by < o.by) Object.assign(o, c, { by }); } };
    for (const x of G.incoming()) {
      const b = BOT.get(x.bot), who = b ? b.who + ' (' + b.town + ')' : '?';
      if (x.kind === 'siege') { out.push({ by: x.at, cls: 'bad', pic: 'm-fort', title: t(x.target), a: who + ' · ' + t('pnImpact') + ' ' + until(x.at), b: t('pnSiege'), label: t('moves'), run: () => window.VillageRaids && window.VillageRaids.moves('inc') }); continue; }
      const p = byId.get(x.target); if (!p) continue;
      const sup = m ? G.support(x.target, x.at).filter(r => r.before) : [], best = sup.sort((u, v) => v.men - u.men)[0];
      let coming = 0; for (const s of G.shifts()) if (s.to === x.target && s.arriveAt <= x.at) for (const u of Object.keys(s.units)) coming += s.units[u];
      const c = { by: x.at, cls: 'bad', pic: 'm-army', title: V.pname(x.target), a: who + ' · ' + t(x.noble ? 'pnImpactN' : 'pnImpact') + ' ' + until(x.at) + ' · ' + t('defNow') + ' ' + num(p.defence), label: t(m ? 'findHelp' : 'pEnter'), run: () => act(m ? 'help' : 'enter', x.target) };
      if (coming) c.b = t('pnComing', { n: num(coming) });   // help is on its way: the card stays, but nothing presses
      else if (best) { c.by = x.at - best.secs * 1000; c.b = t('pnLeave', { b: V.pname(best.from), n: num(best.men) }) + ' ' + until(c.by); }
      else c.b = t(m ? (x.noble ? 'pnNoHelpN' : 'pnNoHelp') : 'pnAlone');
      out.push(c);
    }
    for (const p of rows) {
      const name = V.pname(p.id);
      if (p.loy !== null && p.loy < 100 && !p.incoming.length && (p.threat || p.loy < 60)) chore('loy', p.threat && p.threat.at > now ? Math.max(now, p.threat.at - 30 * 60000) : now + 2 * H, { cls: 'bad', pic: 'm-ham' + p.stage, title: name, a: t('pnLoy', { n: p.loy }), b: t('pnLoyB'), label: t(m ? 'pGuard' : 'pEnter'), run: () => act(m ? 'guard' : 'enter', p.id) });
      if (p.fullIn < 1) { const lost = D.RES.reduce((a, k) => a + (p.res[k] >= p.cap ? p.rate[k] : 0), 0); chore('full', now + Math.max(5 / 60, p.fullIn) * H, { cls: 'warn', pic: 'm-caravan', title: name, a: p.fullIn === 0 ? t('pnFull', { n: num(lost) }) : t('pnFullIn') + ' ' + until(Math.round((now + p.fullIn * H) / 30000) * 30000), b: m ? t('pnFullB') : t('pnFullAlone'), label: t(m ? 'pSurplus' : 'pSpend'), run: () => act(m ? 'surplus' : 'enter', p.id) }); }
      if (p.build.idle && !p.build.can && p.build.lack && m) { const L = p.build.lack; if (G.fetchPlan(p.id, L.need).covered) chore('lack', now + 1.1 * H, { cls: 'todo', pic: 'm-caravan', title: name, a: t('pnLack', { b: t(L.what), n: L.to }), b: t('missing') + ' ' + res3(L.need), label: t('bring'), run: () => act('bring', p.id) }); }
      if (p.build.idle && p.build.can) chore('idle', now + H - p.level, { cls: 'todo', pic: p.kind === 'ham' ? 'm-ham' + p.stage : 'm-home', title: name, a: t('pnIdle'), b: t('pnIdleB', { b: t(p.build.can.what), n: p.build.can.to }), label: t('pBuild'), run: () => enter(p.id) });
      if (p.train.can) chore('rec', now + 1.2 * H, { cls: 'todo', pic: 'm-army', title: name, a: t('pnRec'), b: t('pnRecB'), label: t('pRecruit'), run: () => bulk('rec') });
    }
    const hi = G.hamInfo(), noble = rows.find(p => p.army.noble > 0);
    if (noble && hi.count < hi.max && G.state.lv.hall >= 3) out.push({ by: now + 1.3 * H, cls: 'todo', pic: 'm-trip', title: V.pname(noble.id), a: t('pnNoble'), b: t('hamCount', { n: hi.count, m: hi.max }), label: t('pnPick'), run: () => { close(); window.VillageRegion.open(); } });
    const h = G.heroInfo();
    if (h.pts > 0) out.push({ by: now + 1.5 * H, cls: 'todo', img: 'art/hero/' + h.cls + '.jpg', title: t('hero'), a: t('ptsFree', { n: h.pts }), b: t('pnHero'), label: t('pnSpendPts'), run: () => window.VillageMenu && window.VillageMenu.go('hero') });
    else if (h.what === 'idle' && G.missionInfo().list.some(m => m.ok)) out.push({ by: now + 1.6 * H, cls: 'todo', img: 'art/hero/' + h.cls + '.jpg', title: t('hero'), a: t('pnHeroIdle'), b: t('pnHeroIdleB'), label: t('heroTabMis'), run: () => window.VillageHero && window.VillageHero.open('mis') });   // an idle hero and missions on the board
    for (const k of Object.keys(one)) { const o = one[k]; if (o.more) o.b += ' · ' + t('pnMore', { n: o.more }); out.push(o); }
    return out.sort((x, y) => x.by - y.by);
  }
  function drawNeed() {
    const all = needs(); cards = all.slice(0, 3);
    let html = '<h3><span>' + t('pNeed') + (all.length > 3 ? ' · ' + t('pNeedOf', { n: 3, m: all.length }) : '') + '</span></h3>';
    if (!cards.length) html += '<p class="pcalm">' + t('pCalm') + '</p>';
    else html += '<div class="pcards">' + cards.map((c, i) => '<div class="pcard ' + c.cls + '"><img src="' + (c.img || 'art/ui/' + c.pic + '.webp') + V.ARTV + '" alt=""><div><b>' + c.title + '</b><span>' + c.a + '</span><span>' + c.b + '</span></div><button class="mini" data-pneed="' + i + '">' + c.label + '</button></div>').join('') + '</div>';
    set($('pneed'), html);
    const inc = G.incoming(), first = inc[0], el = $('palarm');   // the warning stays whatever is filtered or scrolled
    el.hidden = !first;
    if (first) { const b = BOT.get(first.bot); set(el, '<b>' + t('pAlarm', { n: inc.length }) + '</b> <span>' + (b ? b.who : '?') + ' → ' + (first.kind === 'raid' ? V.pname(first.target) : t(first.target)) + ' · ' + until(first.at) + '</span><button class="mini alarm" data-pshow="hit">' + t('pShow') + '</button>'); }
  }

  /* ---------- the list ---------- */
  const fillBar = p => { const n = Math.round(p.fill * 100); return '<span class="pfill' + (n >= 100 ? ' full' : n >= 90 ? ' near' : '') + '" title="' + t('pFillT') + '"><i style="width:' + n + '%"></i><b>' + n + ' %</b></span>'; };
  const resCell = (p, k) => '<span class="pres' + (p.res[k] >= p.cap ? ' full' : p.res[k] >= p.cap * .9 ? ' near' : '') + '">' + icon(k) + '<b>' + num(p.res[k]) + '</b><small>+' + num(p.rate[k]) + '</small></span>';
  const jobCell = p => p.job ? '<span class="pjob">' + icon('hammer') + t(p.job.id) + ' ' + p.job.to + ' · ' + until(p.job.endAt) + (p.queue.length ? ' <em class="pq" title="' + p.queue.map(q => t(q.id) + ' ' + q.to).join(', ') + '">' + t('queueMore', { n: p.queue.length }) + '</em>' : '') + '</span>' : '<span class="pjob none">' + t('psIdle') + '</span>';
  const recCell = p => p.train.n ? '<span class="prec">⚔ ' + t('inTraining') + ' ' + p.train.n + ' · ' + until(p.train.end) + '</span>' : p.train.free ? '<span class="prec free">' + t(p.train.can ? 'psRec' : 'psRecNo') + '</span>' : '<span class="prec none">–</span>';
  function cells(p, st) {
    const state = '<span class="pst ' + st.cls + '">' + st.html + '</span>';
    if (view === 'stock') return state + '<span class="pc3 opt">' + D.RES.map(k => resCell(p, k)).join('') + '</span><span class="pcap opt">/ ' + num(p.cap) + '</span>' +
      '<span class="pway opt">' + (sumRes(p.coming) ? '↓ ' + V.short(sumRes(p.coming)) : '') + (sumRes(p.going) ? ' ↑ ' + V.short(sumRes(p.going)) : '') + '</span><span class="pcart opt">' + icon('carry') + p.carts.free + '/' + p.carts.all + '</span>';
    if (view === 'army') return state + '<span class="parmy opt">' + (p.men ? chips(p.army, 5) : '<small>' + t('pNoMen') + '</small>') + '</span><span class="pdef opt" title="' + t('armyDef') + '">🛡 ' + V.short(p.defence) + '</span>' +
      '<span class="pway opt">' + (p.away.n ? t('pAway', { n: num(p.away.n) }) : '') + (p.help.n ? ' ' + t('pHelpIn', { n: num(p.help.n) }) : '') + '</span>' + '<span class="opt">' + recCell(p) + '</span>';
    return state + fillBar(p) + '<span class="opt">' + jobCell(p) + '</span><span class="opt">' + recCell(p) + '</span>' + (p.tb ? '<span class="opt ptbc">' + V.tbHtml(p.tb) + '</span>' : '');
  }
  function actions(p, st) {
    const main = '<button class="mini pgo ' + st.cls + '" data-pact="' + st.act + ':' + p.id + '">' + st.label + '</button>', go = st.act === 'enter' ? '' : '<button class="mini opt" data-pact="enter:' + p.id + '">' + t('pEnter') + '</button>';
    if (!many()) return main;
    if (view === 'stock') return '<button class="mini" data-rsend="' + p.id + '">' + t('pSend') + '</button><button class="mini opt" data-rsend data-rto="' + p.id + '">' + t('pFetch') + '</button>';
    if (view === 'army') return '<button class="mini" data-rmove="' + p.id + '">' + t('pMove') + '</button><button class="mini opt" data-pact="recruit:' + p.id + '">' + t('pRecruit') + '</button>';
    return main + go;
  }
  /* everything about one settlement: the side panel on a wide screen, the unfolded row on a phone */
  function detail(p) {
    const st = stateOf(p), m = many();
    let html = '<div class="pdh"><img src="' + pic(p) + '" alt=""><div><b>' + V.pname(p.id) + '</b><span>' + typeOf(p) + '</span></div></div>';
    if (p.tb) html += '<p class="ptb">' + V.tbHtml(p.tb, true) + '</p>';
    html += '<p class="pst ' + st.cls + '">' + st.html + '</p><div class="pdres">' + D.RES.map(k => '<div class="' + (p.res[k] >= p.cap ? 'full' : '') + '">' + icon(k) + '<b>' + num(p.res[k]) + '</b><small>/ ' + num(p.cap) + '</small><em>+' + num(p.rate[k]) + ' ' + t('perHour') + '</em>' +
      '<small>' + (p.coming[k] ? '↓ ' + num(p.coming[k]) : '') + (p.going[k] ? ' ↑ ' + num(p.going[k]) : '') + '</small></div>').join('') + '</div>' +
      '<p class="pdl">' + icon('carry') + t('pCarts', { n: p.carts.free, m: p.carts.all }) + ' · ' + t('fx_hide') + ' ' + num(p.hidden) + '</p>' +
      '<p class="pdl">⚔ ' + (p.men ? chips(p.army) : t('pNoMen')) + '</p><p class="pdl">🛡 ' + t('armyDef') + ' <b>' + num(p.defence) + '</b>' + (p.wall ? ' · ' + t('wall') + ' ' + p.wall : '') + (p.hero ? ' · ' + t('hero') : '') + (p.loy !== null ? ' · ' + t('loyalty') + ' ' + p.loy : '') + '</p>';
    if (p.away.n) html += '<p class="pdl">' + t('pAwayL', { n: p.away.parties }) + ' ' + chips(p.away.units, 6) + '</p>';
    if (p.help.n) html += '<p class="pdl">' + t('pHelpL') + ' ' + chips(p.help.units, 6) + ' · ' + until(p.help.first) + '</p>';
    html += '<p class="pdl">' + jobCell(p) + ' ' + recCell(p) + '</p>' + V.queueHtml(p.id);
    const ev = events().filter(e => e.places.includes(p.id)).slice(0, 6);
    if (ev.length) html += '<h3><span>' + t('pUnder') + '</span></h3>' + ev.map(evRow).join('');
    html += '<div class="pdacts"><button class="mini can" data-pact="enter:' + p.id + '">' + t('pEnter') + '</button>' + (st.act !== 'enter' ? '<button class="mini" data-pact="' + st.act + ':' + p.id + '">' + st.label + '</button>' : '') +
      (m ? '<button class="mini" data-rsend="' + p.id + '">' + t('pSend') + '</button><button class="mini" data-rsend data-rto="' + p.id + '">' + t('pFetch') + '</button><button class="mini" data-rmove="' + p.id + '">' + t('pMove') + '</button><button class="mini" data-rmove data-rto="' + p.id + '">' + t('pMoveIn') + '</button>' : '') +
      (p.men ? '<button class="mini" data-pact="farm:' + p.id + '">' + t('pFarm') + '</button>' : '') + '</div>';
    return html;
  }
  function rowHtml(p, open) {
    const st = stateOf(p);
    return '<div class="prw"><button class="pstar' + (p.fav ? ' on' : '') + '" data-pstar="' + p.id + '" aria-label="' + t('pFav') + '">★</button><img class="pico" src="' + pic(p) + '" alt="">' +
      '<div class="pname"><b>' + V.pname(p.id) + (p.hero ? ' <em>' + t('hero') + '</em>' : '') + '</b><span>' + typeOf(p) + '</span></div>' +
      '<div class="pcells">' + cells(p, st) + '</div><div class="pacts">' + actions(p, st) + '</div></div>' + (open ? '<div class="pdet">' + detail(p) + '</div>' : '');
  }
  const urg = p => stateOf(p).rank * 1e9 + (p.incoming[0] ? p.incoming[0].at / 1e6 : 0) - p.fill;
  function shown() {
    const q = f.q.trim().toLowerCase(), o = byId.get(sel) || byId.get(G.cur) || rows[0];
    const list = rows.filter(p => (!f.hit || p.incoming.length) && (!f.full || p.fill >= .9) && (!f.rec || p.train.can) && (!f.fav || p.fav) && (!q || V.pname(p.id).toLowerCase().includes(q)));
    const key = f.sort === 'name' ? (a, b) => V.pname(a.id).localeCompare(V.pname(b.id), V.lang) : f.sort === 'fill' ? (a, b) => b.fill - a.fill : f.sort === 'dist' ? (a, b) => G.distance(a.id, o.id) - G.distance(b.id, o.id) : (a, b) => urg(a) - urg(b);
    return list.sort(key);
  }
  function drawBar() {
    const sig = [view, f.hit, f.full, f.rec, f.fav, f.sort, V.lang, rows.length].join('|');
    if (sig !== barSig) {   // rewritten only when a filter changes, so the search box keeps its cursor
      barSig = sig;
      const chip = (k, label) => '<button class="chipb' + (f[k] ? ' on' : '') + '" data-pfilt="' + k + '">' + label + '</button>';
      $('pbar').classList.toggle('few', rows.length < 4);   // filters, search and sorting only start to help with a handful of settlements
      $('pbar').innerHTML = view === 'time' ? '<p class="desc">' + t('pTimeHow') + '</p>' : '<div class="pfl">' + chip('hit', t('pfHit')) + chip('full', t('pfFull')) + chip('rec', t('pfRec')) + chip('fav', '★ ' + t('pfFav')) + '</div>' +
        '<div class="pfl"><input class="psearch" type="search" placeholder="' + t('pSearch') + '" value="' + V.esc(f.q) + '" data-pq><select class="fsel" data-psort aria-label="' + t('pSort') + '">' + ['urg', 'name', 'fill', 'dist'].map(k => '<option value="' + k + '"' + (f.sort === k ? ' selected' : '') + '>' + t('pSort') + ': ' + t('ps_' + k) + '</option>').join('') + '</select><em id="pcount"></em></div>';
      const two = (long, short) => '<u>' + t(long) + '</u><s>' + t(short) + '</s>';   // a phone gets the short wording
      $('pbulk').innerHTML = '<span>' + t('pBulk') + '</span><button class="chipb" data-pbulk="rec">' + two('pbRec', 'pbRecS') + '</button>' + (many() ? '<button class="chipb" data-pbulk="sur">' + two('pbSur', 'pbSurS') + '</button>' : '') + '<button class="chipb" data-pbulk="raid">' + two(many() ? 'pbRaid' : 'pbRaid1', 'pbRaidS') + '</button>';
      $('ptabs').innerHTML = ['over', 'stock', 'army', 'time'].map(k => '<button class="' + (view === k ? 'on' : '') + '" data-ptab="' + k + '">' + t('pv_' + k) + '</button>').join('');
      $('pbody').hidden = $('pbulk').hidden = view === 'time'; $('ptime').hidden = view !== 'time';
      for (const r of live.values()) r.html = '';
    }
  }
  function drawList() {
    const list = shown(), nar = narrow(), box = $('plist'), ids = new Set(list.map(p => p.id));
    const c = $('pcount'); if (c) c.textContent = t('pCount', { n: list.length, m: rows.length });
    for (const [id, r] of live) if (!ids.has(id)) { r.el.remove(); live.delete(id); }
    let prev = null;
    for (const p of list) {
      let r = live.get(p.id); const open = nar && sel === p.id, html = rowHtml(p, open), cls = 'prow' + (sel === p.id ? ' on' : '') + (p.incoming.length ? ' hit' : '') + (p.id === G.cur ? ' cur' : '');
      if (!r) { r = { el: document.createElement('div'), html: '' }; r.el.dataset.pid = p.id; live.set(p.id, r); }
      if (r.html !== html) { r.html = html; r.el.innerHTML = html; fill(r.el); }
      if (r.el.className !== cls) r.el.className = cls;
      const want = prev ? prev.nextSibling : box.firstChild;   // put the row where the order says; nothing moves when the order holds
      if (want !== r.el) box.insertBefore(r.el, want);
      prev = r.el;
    }
    let empty = box.querySelector('.pempty');
    if (!list.length) { if (!empty) { empty = document.createElement('p'); empty.className = 'pempty desc'; box.appendChild(empty); } empty.textContent = t('pNone'); } else if (empty) empty.remove();
    const side = $('pside'), p = !nar && (byId.get(sel) || list[0]);
    side.hidden = !p; if (p) set(side, detail(p));
  }

  /* ---------- "Pohyby": everything that is going to happen, in the order it happens ---------- */
  let evRev = -1, evMin = 0, evList = [];
  function events() {
    const now = Date.now(), min = Math.floor(now / 30000);
    if (evRev === G.rev && evMin === min) return evList;
    evRev = G.rev; evMin = min;
    const s = G.state, ev = [], add = (at, cls, img, text, sub, places) => { if (at > now - 1000) ev.push({ at, cls, img, text, sub: sub || '', places: places || [] }); }, P = V.pname;
    for (const x of G.incoming()) { const b = BOT.get(x.bot); add(x.at, 'bad', 'ui/m-army.webp', t('pe_hit') + ': ' + (b ? b.who : '?') + ' → ' + (x.kind === 'raid' ? P(x.target) : t(x.target)), t(x.kind === 'siege' ? 'incSiege' : x.noble ? 'incNoble' : x.revenge ? 'incRevenge' : 'incRaid'), [x.target]); }
    for (const h of G.hauls()) { if (!h.done) add(h.arriveAt, 'cart', 'ui/m-caravan.webp', t('pe_haul') + ': ' + P(h.from) + ' → ' + P(h.to), res3(h.res), [h.from, h.to]); add(h.backAt, 'dim', 'ui/m-caravan.webp', t('pe_back') + ': ' + P(h.from), t('cartsN', { n: h.carts }), [h.from]); }
    for (const x of G.shifts()) add(x.arriveAt, 'troop', 'ui/m-army.webp', t('pe_shift') + ': ' + P(x.from) + ' → ' + P(x.to), chips(x.units, 6) + (x.hero ? ' ' + t('hero') : ''), [x.from, x.to]);
    const ms = s.region.marches, name = id => BOT.has(id) ? BOT.get(id).town : t(id);
    if (ms.length <= 12) for (const m of ms) { const o = m.from || 'home'; if (m.left) add(m.backAt, 'back', 'units/lcav.jpg', t('pe_home') + ': ' + name(m.node) + ' → ' + P(o), m.result && m.result.loot ? res3(m.result.loot) : '', [o]); else add(m.arriveAt, 'out', 'units/axe.jpg', t(m.kind === 'scout' ? 'pe_scout' : 'pe_raid') + ': ' + P(o) + ' → ' + name(m.node), chips(m.sent, 5), [o]); }
    else {   // many parties: one line per target and direction, as in the movement overview
      const g = new Map();
      for (const m of ms) { const back = !!m.left, key = (back ? '<' : '>') + m.node, at = back ? m.backAt : m.arriveAt, o = m.from || 'home'; let x = g.get(key); if (!x) g.set(key, x = { back, node: m.node, at, n: 0, loot: { wood: 0, stone: 0, silver: 0 }, men: 0, from: new Set() }); x.n++; x.from.add(o); if (at < x.at) x.at = at; if (back && m.result && m.result.loot) for (const k in m.result.loot) x.loot[k] += m.result.loot[k]; const u = m.left || m.sent; for (const k in u) x.men += u[k]; }
      for (const x of g.values()) add(x.at, x.back ? 'back' : 'out', x.back ? 'units/lcav.jpg' : 'units/axe.jpg', t(x.back ? 'pe_home' : 'pe_raid') + (x.n > 1 ? ' <em class="mx">' + x.n + '×</em>' : '') + ': ' + name(x.node), (x.back ? res3(x.loot) : '⚔ ' + num(x.men)) + (x.n > 1 ? ' · ' + t(x.back ? 'mvFirstBack' : 'mvFirstHit') : ''), [...x.from]);
    }
    for (const p of rows) {
      if (p.job) add(p.job.endAt, 'build', 'ui/hammer.webp', t('pe_built') + ': ' + t(p.job.id) + ' ' + p.job.to, P(p.id), [p.id]);
      if (p.train.n) add(p.train.end, 'build', 'units/spear.jpg', t('pe_train', { n: p.train.n }), P(p.id), [p.id]);
    }
    for (const tr of G.hamInfo().trips) add(tr.arriveAt, 'build', 'ui/m-trip.webp', t('pe_trip'), tr.from ? P(tr.from) : '', [tr.from || 'home']);
    if (s.study) add(s.study.endAt, 'build', 'tech/' + s.study.id + '.jpg', t('pe_study') + ': ' + t(s.study.id) + ' ' + s.study.to, P('home'), ['home']);
    return evList = ev.sort((a, b) => a.at - b.at);
  }
  const evRow = e => '<div class="pev ' + e.cls + '"><div class="mwhen"><b>' + hhmm(e.at) + '</b><span data-until="' + e.at + '"></span></div><img class="mico" src="art/' + e.img + V.ARTV + '" alt=""><div class="finfo"><b>' + e.text + '</b><span>' + e.sub + '</span></div></div>';
  function drawTime() {
    const all = events(), sig = evRev + '|' + evMin + '|' + V.lang;
    if (sig === timeSig) return; timeSig = sig;
    const list = all.slice(0, 300);
    $('ptime').innerHTML = list.length ? list.map(evRow).join('') + (all.length > list.length ? '<p class="desc">' + t('pTimeMore', { n: all.length - list.length }) + '</p>' : '') : '<p class="pcalm">' + t('pTimeNone') + '</p>';
    fill($('ptime'));
  }

  function refresh() {
    if (root.hidden) return;
    rows = G.realm(); byId = new Map(rows.map(p => [p.id, p]));
    if (sel && !byId.has(sel)) sel = null;
    const tot = { wood: 0, stone: 0, silver: 0 }; let men = 0; for (const p of rows) { for (const k of D.RES) tot[k] += p.res[k]; men += p.men + p.away.n; }
    $('ptitle').textContent = t('pan');
    set($('psum'), t('pSum', { n: rows.length }) + ' · ⚔ ' + num(men) + ' · ' + D.RES.map(k => '<span class="rc">' + icon(k) + V.short(tot[k]) + '</span>').join(''));
    drawNeed(); drawBar();
    if (view === 'time') drawTime(); else drawList();
  }
  function close() { root.hidden = true; V.render(); if (window.VillageRegion) window.VillageRegion.refresh(); }

  /* ---------- things done in many settlements at once (sheets in the shared modal) ---------- */
  let sheet = null, sur = { to: null, keep: .5 };
  const head = title => '<button class="x" data-shut aria-label="close">✕</button><h2>' + title + '</h2>';
  const put = html => { const sh = $('sheet'), top = sh.scrollTop; sh.innerHTML = html; $('modal').hidden = false; sh.scrollTop = top; };
  function bulk(kind) {
    sheet = kind;
    if (kind === 'rec') {
      const tp = G.recTpl(), plan = G.recruitAll(false), s = G.state, opts = k => Object.keys(D.UNITS).filter(u => { const U = D.UNITS[u]; return !U.ship && !U.noble && !U.ram && (U.kind === 'cav') === (k === 'stable'); });
      let html = head(t('pbRec')) + '<p class="desc">' + t('pbRecHow') + '</p>';
      for (const k of ['barr', 'stable']) html += '<div class="unit"><img class="uimg sm" src="art/units/' + tp[k].u + '.jpg' + V.ARTV + '" alt=""><div><b>' + t(k === 'barr' ? 'pbBarr' : 'pbStable') + '</b><select class="fsel" data-pbu="' + k + '">' + opts(k).map(u => '<option value="' + u + '"' + (tp[k].u === u ? ' selected' : '') + '>' + t('u_' + u) + '</option>').join('') + '</select></div>' +
        '<button class="step" data-pbn="' + k + ':-5">−</button><input class="cnt" type="number" inputmode="numeric" min="1" max="500" value="' + tp[k].n + '" data-pbin="' + k + '"><button class="step" data-pbn="' + k + ':5">+</button></div>';
      html += '<h3><span>' + t('pbPlan') + '</span></h3>' + (plan.rows.length ? plan.rows.map(r => '<div class="unit"><div><b>' + V.pname(r.place) + '</b><span>' + r.n + '× ' + t('u_' + r.u) + ' · ' + Object.keys(D.UNITS[r.u].cost).map(k => icon(k) + num(D.UNITS[r.u].cost[k] * r.n)).join(' ') + '</span></div></div>').join('') : '<p class="why">' + t(Math.floor(s.people) - 4 < 1 ? 'noPeople' : 'pbRecNone') + '</p>');
      put(html + '<button class="go" data-pbgo="rec"' + (plan.men ? '' : ' disabled') + '>' + t('pbRecGo', { n: plan.men, m: plan.places }) + '</button>');
    } else if (kind === 'sur') {
      if (!sur.to || !byId.has(sur.to)) sur.to = rows.slice().sort((a, b) => D.RES.reduce((x, k) => x + b.cap - b.res[k], 0) - D.RES.reduce((x, k) => x + a.cap - a.res[k], 0))[0].id;
      const plan = G.surplusPlan(sur.to, sur.keep), now = Date.now();
      let html = head(t('pbSur')) + '<p class="desc">' + t('pbSurHow') + '</p><div class="rlsel"><label>' + t('toL') + '<select class="fsel wide" data-pbto>' + rows.map(p => '<option value="' + p.id + '"' + (p.id === sur.to ? ' selected' : '') + '>' + V.pname(p.id) + ' · ' + t('roomLeft') + ' ' + V.short(D.RES.reduce((x, k) => x + Math.max(0, p.cap - p.res[k] - p.coming[k]), 0)) + '</option>').join('') + '</select></label>' +
        '<label>' + t('pbKeep') + '<select class="fsel wide" data-pbkeep>' + [.25, .5, .75, .9].map(v => '<option value="' + v + '"' + (v === sur.keep ? ' selected' : '') + '>' + t('pbKeepN', { n: Math.round(v * 100) }) + '</option>').join('') + '</select></label></div>';
      html += plan.list.length ? plan.list.map(r => '<div class="unit"><img class="uimg sm" src="art/ui/m-caravan.webp' + V.ARTV + '" alt=""><div><b>' + V.pname(r.from) + '</b><span>' + res3(r.res) + '</span></div><div class="mwhen"><b>' + new Date(now + r.secs * 1000).toLocaleTimeString(V.lang === 'cs' ? 'cs-CZ' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) + '</b><span>' + dur(r.secs) + '</span></div></div>').join('') : '<p class="why">' + t('pbSurNone') + '</p>';
      put(html + '<button class="go" data-pbgo="sur"' + (plan.total ? '' : ' disabled') + '>' + t('pbSurGo', { n: num(plan.total) }) + '</button>');
    } else {
      const from = rows.filter(p => p.men > 0), fi = G.farmInfo((from[0] || rows[0]).id), pi = G.partyInfo();
      const txt = k => Object.keys(fi[k].units).filter(u => !D.UNITS[u].ship).map(u => fi[k].units[u] + '× ' + t('u_' + u)).join(', ') || t('tplNone');
      put(head(t(many() ? 'pbRaid' : 'pbRaid1')) + '<p class="desc">' + t('pbRaidHow') + '</p><p class="desc">' + t('parties', { n: num(pi.n), m: num(pi.max) }) + ' · ' + t('pbRaidFrom', { n: from.length }) + '</p>' +
        ['A', 'B'].map(k => '<button class="mini wide go2" data-pbgo="raid' + k + '"' + (Object.keys(fi[k].units).length && from.length ? '' : ' disabled') + '>' + t('sendAll', { k }) + '<small>' + txt(k) + '</small></button>').join('') + '<button class="mini wide" data-pbfarm>' + t('farmOpen') + '</button>');
    }
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-shut]') || e.target === $('modal')) { sheet = null; return; }
    if (!sheet) return;
    const el = e.target.closest('#sheet [data-pbn],#sheet [data-pbgo],#sheet [data-pbfarm]'); if (!el) return;
    const d = el.dataset, done = () => { sheet = null; $('modal').hidden = true; evRev = -1; refresh(); V.render(); };
    if (d.pbn) { const [k, by] = d.pbn.split(':'), tp = G.recTpl(); G.setRecTpl(k, tp[k].u, tp[k].n + Number(by)); bulk('rec'); }
    else if ('pbfarm' in d) { done(); if (window.VillageRaids) window.VillageRaids.farm(); }
    else if (d.pbgo === 'rec') { const r = G.recruitAll(true); toast(r.ok ? t('pbRecDone', { n: r.men, m: r.places }) : t('pbRecNone')); if (r.ok) V.snd('drum'); done(); }
    else if (d.pbgo === 'sur') { let n = 0, sum = 0; for (const r of G.surplusPlan(sur.to, sur.keep).list) { const x = G.haul(r.from, sur.to, r.res); if (x.ok) { n++; sum += r.sum; } } toast(n ? t('pbSurDone', { n: num(sum), m: n }) : t('pbSurNone')); if (n) V.snd('build'); done(); }
    else if (d.pbgo) { const k = d.pbgo.slice(4); let sent = 0, places = 0, stop = null, full = 0; for (const p of rows) { if (!p.men) continue; const r = G.farmSendAll(k, null, false, p.id); if (r.sent) { sent += r.sent; places++; } else if (r.stop && !stop) stop = r.stop; full += r.strong + r.busy; } toast(sent ? t('pbRaidDone', { n: sent, m: places }) : full ? t('pbRaidFull', { k }) : stop ? t(stop.why, stop) : t('farmNone'));   /* nothing left to go for is said as such, not as one village's shortage */ if (sent) V.snd('drum'); done(); }
  });
  document.addEventListener('change', e => {
    const d = e.target.dataset; if (!sheet || !d || !e.target.closest('#sheet')) return;
    if (d.pbu) G.setRecTpl(d.pbu, e.target.value, G.recTpl()[d.pbu].n); else if (d.pbin) G.setRecTpl(d.pbin, G.recTpl()[d.pbin].u, e.target.value); else if (d.pbto !== undefined) sur.to = e.target.value; else if (d.pbkeep !== undefined) sur.keep = Number(e.target.value); else return;
    bulk(sheet);
  });

  root.addEventListener('input', e => { if ('pq' in e.target.dataset) { f.q = e.target.value; drawList(); } });
  root.addEventListener('change', e => { if ('psort' in e.target.dataset) { f.sort = e.target.value; barSig = ''; refresh(); } });
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-pclose],[data-pneed],[data-pshow],[data-ptab],[data-pfilt],[data-pbulk],[data-pstar],[data-pact],[data-rsend],[data-rmove],.prow');
    if (!el) { if (e.target === root) close(); return; }
    const d = el.dataset;
    if ('rsend' in d || 'rmove' in d) return;   // realm.js opens its own sheet over this screen and comes back to it
    if ('pclose' in d) close();
    else if (d.pneed) { const c = cards[Number(d.pneed)]; if (c) c.run(); }
    else if (d.pshow) { for (const k of ['hit', 'full', 'rec', 'fav']) f[k] = k === d.pshow; f.q = ''; if (view === 'time') view = 'over'; barSig = ''; refresh(); $('pscroll').scrollTop = Math.max(0, $('ptabs').offsetTop - 6); }
    else if (d.ptab) { view = d.ptab; barSig = ''; timeSig = ''; refresh(); }
    else if (d.pfilt) { f[d.pfilt] = !f[d.pfilt]; barSig = ''; refresh(); }
    else if (d.pbulk) bulk(d.pbulk);
    else if (d.pstar) { G.star(d.pstar); refresh(); }
    else if (d.pact) { const i = d.pact.indexOf(':'); act(d.pact.slice(0, i), d.pact.slice(i + 1)); }
    else if (!e.target.closest('.pdet')) { const id = el.dataset.pid; sel = sel === id && narrow() ? null : id; drawList(); }   // a tap on a row: its details (unfolded on a phone, in the side panel on a wide screen)
  });
  window.addEventListener('resize', () => { if (!root.hidden) { for (const r of live.values()) r.html = ''; refresh(); } });
  /* never rewrite a row under a finger: a button swapped between press and release would swallow the tap */
  let held = 0;
  root.addEventListener('pointerdown', () => { held = Date.now() + 2000; }, true);
  window.addEventListener('pointerup', () => { held = Date.now() + 200; }, true);
  setInterval(() => { if (!root.hidden && !document.hidden && Date.now() > held) refresh(); }, 1000);

  window.VillagePan = {
    open(tab) { if (tab) view = tab; barSig = ''; timeSig = ''; evRev = -1; root.hidden = false; refresh(); },
    refresh: () => { evRev = -1; refresh(); },
    /* how many things wait for the player (the red number on the button) */
    get isOpen() { return !root.hidden; }
  };
})();
