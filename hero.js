/* The hero's screen: who he is, where he stands and what he is doing, and four tabs (skills, gear, missions, the event).
   Also the sheets that belong to him: a new level, a mission's report, an event's result.
   Only screens here; every rule lives in engine.js and every number in D.HERO / D.GEAR (data.js). */
(() => {
  'use strict';
  const V = window.VillageGame, D = window.VillageData;
  if (!V) return;
  const { G, t, num, icon, clock, dur, toast } = V, $ = id => document.getElementById(id), HR = D.HERO, SLOTS = Object.keys(D.GEAR);
  const snd = n => { if (window.VillageSound) window.VillageSound.play(n); };
  const pic = f => '<img src="art/' + f + V.ARTV + '" alt="">';
  const pc = v => { const x = Math.round(v * 1000) / 10; return V.lang === 'cs' ? String(x).replace('.', ',') : String(x); };   // a share as per cent, one decimal when it has one
  const put = (html, keep) => { const sh = $('sheet'), top = sh.scrollTop; sh.innerHTML = html; $('modal').hidden = false; sh.scrollTop = keep ? top : 0; };
  const all = () => { V.render(); if (window.VillagePan && window.VillagePan.isOpen) window.VillagePan.refresh(); if (window.VillageRegion) window.VillageRegion.refresh(); };
  const stars = n => '<i class="gst">' + '★'.repeat(n) + '</i>';
  const gearPic = (slot, tier, cls = 'uimg sm') => '<img class="' + cls + '" src="art/gear/' + slot + '-' + tier + '.jpg' + V.ARTV + '" alt="">';
  const gearBonus = (slot, tier) => (D.GEAR[slot].stat === 'save' ? '−' : '+') + pc(D.GEAR[slot].v[tier - 1]) + ' % ' + t('gd_' + slot);
  const gearName = (slot, tier) => t('g_' + slot) + ' ' + stars(tier);
  const span = secs => secs % 3600 === 0 ? secs / 3600 + ' h' : dur(secs);   // "2 h", not "2 h 0 min"
  const xpChip = n => '<span class="xpc">' + t('xpPlus', { n: num(n) }) + '</span>';
  /* what a reward holds, as chips: a definition ({ duc, item, gear: quality, silver… }) or what was really handed out */
  function rewardChips(r) {
    const res = r.res || r, g = r.gear;
    return V.rewardHtml(res, r.duc, r.item ? [r.item] : []) + (g ? '<span class="ri">' + (g.slot ? gearPic(g.slot, g.tier, 'ic') + gearName(g.slot, g.tier) + (g.sold ? ' <small>(' + t('gearSold', { n: num(g.sold) }) + ')</small>' : '') : '<img class="ic" src="art/gear/charm-' + g + '.jpg' + V.ARTV + '" alt="">' + t('gearPiece') + ' ' + stars(g)) + '</span>' : '');
  }
  let tab = 'skills', looks = false, moving = false, sort = 'q', pickSlot = null, sig = '', last = null;
  const isOpen = () => !$('modal').hidden && !!$('hroot');

  /* ---------- the card on top: who, how strong, where, doing what ---------- */
  function stateBox(h, now) {
    const many = V.many(), where = V.pname(h.at), bot = id => { const b = D.BOTS.find(x => x.id === id); return b ? b.town : t(id); };
    let cls = 'away', title, sub = t('hs_awayD'), till = '';
    if (h.what === 'idle') { cls = 'idle'; title = many ? t('hs_idle', { b: where }) : t('hs_idle1'); sub = t('hs_idleD'); }
    else if (h.what === 'rest') { cls = 'rest'; title = t('hs_rest') + (many ? ' · ' + where : ''); till = t('hs_fit'); }
    else if (h.what === 'raid') { title = t('hs_raid', { b: bot(h.to) }); till = t('hs_back'); }
    else if (h.what === 'mission') { title = t('hs_mission', { b: t('mi_' + h.mission.type) }); till = t('hs_back'); }
    else if (h.what === 'travel') { title = t('hs_travel', { b: V.pname(h.to) }); till = t('hs_arr'); }
    else { title = t('hs_event', { b: t('ev_' + G.eventHero().id) }); till = t('hs_back'); }
    return '<div class="hstate ' + cls + '"><div><b>' + title + '</b><span>' + sub + '</span></div>' + (h.until > now ? '<em><small>' + till + '</small><i data-until="' + h.until + '">' + clock(h.until - now) + '</i></em>' : '') +
      (many && h.what === 'idle' ? '<button class="mini" data-hx="move">' + t('heroMove') + '</button>' : '') + '</div>';
  }
  function moveBox(h) {
    const list = G.settlements().filter(p => p.id !== h.at).map(p => ({ p, c: G.heroGoCheck(p.id), d: Math.round(G.distance(h.at, p.id)) })).sort((a, b) => a.d - b.d);
    return '<div class="hmove"><h3><span>' + t('heroMoveT') + '</span></h3><p class="desc">' + t('heroMoveSub') + '</p>' + list.map(x => '<div class="unit"><div><b>' + V.pname(x.p.id) + '</b><span>' + t('dist', { n: num(x.d) }) + ' · ' + (x.c.ok ? dur(x.c.secs) : '–') + ' · 🛡 ' + num(x.p.defence) + '</span></div><button class="mini" data-hxgo="' + x.p.id + '"' + (x.c.ok ? '' : ' disabled') + '>' + t('heroMoveGo') + '</button></div>').join('') + '</div>';
  }
  function card(h, now) {
    const full = h.lv >= h.max;
    return '<div class="hcard"><button class="hport" data-hx="looks" aria-label="' + t('heroLook') + '">' + pic('hero/' + h.cls + '.jpg') + '<em>' + h.lv + '</em></button><div class="hmain"><b class="hname">' + (G.state.name ? V.esc(G.state.name) : t('hc_' + h.cls)) + ' <small>' + t('level') + ' ' + h.lv + (full ? '' : ' / ' + h.max) + '</small></b>' +
      '<div class="hxp"><i style="width:' + (full ? 100 : Math.min(100, h.xp / h.need * 100)) + '%"></i><span>' + (full ? t('lvUpMax') : t('xp') + ' ' + num(h.xp) + ' / ' + num(h.need)) + '</span></div>' +
      '<span class="hpow">' + t('heroPower') + ' <b>' + num(h.power) + '</b></span></div></div>' +
      (looks ? '<div class="looks">' + D.HEROES.map(c => '<button class="' + (c === h.cls ? 'on' : '') + '" data-hxcls="' + c + '">' + pic('hero/' + c + '.jpg') + '</button>').join('') + '</div>' : '') +
      stateBox(h, now) + (moving && h.what === 'idle' && V.many() ? moveBox(h) : '');
  }

  /* ---------- skills ---------- */
  function skillsTab(h) {
    const st = (label, v, sign = '+') => '<div class="hst' + (v ? '' : ' zero') + '"><span>' + label + '</span><b>' + sign + v + ' %</b></div>';
    let html = '<div class="hstats">' + st(t('heroAttB'), h.att) + st(t('heroDefB'), h.def) + st(t('heroEconB'), h.econ) + st(t('heroLootB'), h.loot) + st(t('heroSpeedB'), h.speed) + st(t('heroSaveB'), h.save, '−') + st(t('heroLuckB'), h.luck) + st(t('heroXpB'), h.xpB) + '</div>' +
      '<button class="mini wide hlead' + (h.lead ? ' on' : '') + '" data-hx="lead">' + t(h.lead ? 'leadOn' : 'leadOff') + '</button>';
    if (h.moved && h.pts) html += '<p class="hnote"><b>' + t('heroMovedT') + '</b> ' + t('heroMoved') + '</p>';
    html += '<h3><span>' + t('skills') + (h.pts ? ' · ' + t('ptsFree', { n: h.pts }) : '') + '</span></h3>';
    for (const s of h.skillList) {
      const full = s.n >= s.max;
      html += '<div class="skrow"><div><b>' + t('sk_' + s.k) + ' <em>' + s.n + ' / ' + s.max + '</em></b><span>' + t('skd_' + s.k) + '</span><u class="skbar"><i style="width:' + s.val / s.cap * 100 + '%"></i></u>' +
        '<span class="skv">' + ('<i>' + t('skNow', { a: pc(s.val) }) + '</i> · ' + (full ? t('skFull') : t('skNext', { b: pc(s.next - s.val) })) + ' · ' + t('skCap', { c: pc(s.cap) })).replace(/ %/g, '\u00a0%') + '</span></div><button class="mini' + (h.pts && !full ? ' can' : '') + '" data-hxskill="' + s.k + '"' + (h.pts && !full ? '' : ' disabled') + ' aria-label="+">＋</button></div>';
    }
    html += '<p class="desc more">' + t('skHalf', { n: HR.skillFull, m: HR.skillMax - HR.skillFull }) + '</p>' + (h.spent ? '<button class="mini wide" data-hx="respec">' + t('respec') + ' ' + V.coin(h.respec) + '</button>' : '') +
      '<p class="desc more">' + t('heroHow') + (V.many() ? ' ' + t('heroHow2') : '') + '</p>';
    return html;
  }

  /* ---------- gear: eight slots and the chest ---------- */
  function gearTab(h) {
    let html = '<div class="gslots">' + SLOTS.map(sl => { const q = h.gear[sl]; return '<button class="gslot' + (q ? ' q' + q : ' none') + (pickSlot === sl ? ' on' : '') + '" data-hxslot="' + sl + '">' + (q ? gearPic(sl, q, '') : '<span class="slot"></span>') + '<b>' + t('g_' + sl) + '</b><small>' + (q ? stars(q) + ' ' + (D.GEAR[sl].stat === 'save' ? '−' : '+') + pc(D.GEAR[sl].v[q - 1]) + ' %' : t('gearEmpty')) + '</small></button>'; }).join('') + '</div>';
    if (pickSlot) { const q = h.gear[pickSlot]; html += '<div class="gpick"><div><b>' + t('g_' + pickSlot) + (q ? ' ' + stars(q) : '') + '</b><span>' + (q ? t('gq_' + q) + ' · ' + gearBonus(pickSlot, q) : t('gd_' + pickSlot) + ' · ' + D.GEAR[pickSlot].v.map(v => pc(v) + ' %').join(' / ')) + '</span></div>' + (q ? '<button class="mini" data-hxoff="' + pickSlot + '">' + t('unequip') + '</button>' : '') + '<button class="mini qx" data-hxslot="' + pickSlot + '" aria-label="close">✕</button></div>'; }
    /* equal pieces lie in one row; the row acts on the first of them */
    const groups = [];
    h.bag.forEach((it, i) => { if (pickSlot && it.slot !== pickSlot) return; let g = groups.find(x => x.slot === it.slot && x.tier === it.tier); if (!g) groups.push(g = { slot: it.slot, tier: it.tier, n: 0, i, fresh: false }); g.n++; if (it.n) g.fresh = true; });
    groups.sort((a, b) => sort === 'q' ? b.tier - a.tier || SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) : SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || b.tier - a.tier);
    html += '<h3><span>' + t('bag') + ' ' + h.bag.length + ' / ' + h.bagMax + '</span></h3>';
    if (h.bag.length) html += '<div class="gbar"><button class="mini" data-hx="best">' + t('equipBest') + '</button><button class="mini" data-hx="mergeAll">' + t('mergeAll') + '</button><button class="mini" data-hx="sort">' + t(sort === 'q' ? 'sortQ' : 'sortS') + '</button></div>';
    html += groups.length ? groups.map(g => {
      const on = h.gear[g.slot] || 0, cmp = g.tier > on ? '<i class="up">▲ ' + t('gearBetter') + '</i>' : g.tier === on ? '<i>= ' + t('gearSame') + '</i>' : '<i class="down">▼ ' + t('gearWorse') + '</i>';
      return '<div class="grow q' + g.tier + (g.fresh ? ' fresh' : '') + '">' + gearPic(g.slot, g.tier) + '<div class="ginfo"><b>' + gearName(g.slot, g.tier) + (g.n > 1 ? ' <em>×' + g.n + '</em>' : '') + '</b><span>' + t('gq_' + g.tier) + ' · ' + gearBonus(g.slot, g.tier) + '</span><span>' + cmp + '</span></div>' +
        '<div class="gacts"><button class="mini' + (g.tier > on ? ' can' : '') + '" data-hxequip="' + g.i + '">' + t('equip') + '</button>' + (g.tier < 3 && g.n >= HR.merge ? '<button class="mini" data-hxmerge="' + g.slot + ':' + g.tier + '">' + t('merge') + '</button>' : '') + '<button class="mini" data-hxsell="' + g.i + '">' + icon('silver') + num(HR.sell[g.tier - 1]) + '</button></div></div>';
    }).join('') : '<p class="desc">' + (h.bag.length ? t('gearEmpty') : t('bagEmpty')) + '</p>';
    return html + '<p class="desc more">' + t('gearHow') + '</p>';
  }

  /* ---------- missions ---------- */
  const diffLabel = m => t(m.rare || D.HERO.mission.types[m.type].rare ? 'md_r' : 'md_' + m.diff);
  function oddsBox(o) {
    const p = Math.round(o.p * 100), a = o.parts, part = (label, v) => v > 0 ? ' · ' + label + ' +' + pc(v) + ' %' : '';
    return '<div class="mch"><span>' + t('misChance') + '</span><b class="' + (p >= 80 ? 'good' : p >= 55 ? 'mid' : 'low') + '">' + p + ' %</b><u><i style="width:' + p + '%"></i></u><small>' + t('misBase') + ' ' + pc(a.base) + ' %' + part(t('misLevel'), a.level) + part(t('misGear'), a.gear) + part(t('sk_' + o.skill), a.skill) +
      ' · ' + t('misCap', { n: Math.round(o.max * 100) }) + (a.skill <= 0 ? ' · <i>' + t('misPer', { s: t('sk_' + o.skill), n: pc(HR.mission.per.skill) }) + '</i>' : '') + '</small></div>';
  }
  function gainBox(g) {
    const maybe = [[g.gear, 'misGearP'], [g.duc, 'misDucP'], [g.pack, 'misPackP']].filter(x => x[0] > 0).map(x => t(x[1]) + '\u00a0' + (x[0] >= 1 ? t('misSure') : Math.round(x[0] * 100) + '\u00a0%')).join(' · ');
    return '<div class="mrew"><span>' + t('misGain') + '</span><div class="rew">' + xpChip(g.xpShown) + V.rewardHtml(g.res) + '</div>' + (maybe ? '<small>' + t('misMaybe') + ': ' + maybe + '</small>' : '') + '</div>';
  }
  function missionsTab(h, now) {
    const mi = G.missionInfo(), run = mi.running;
    let html = '';
    if (run) {
      html += '<div class="mcard run"><div class="mtop">' + pic('hero/mi-' + run.type + '.jpg') + '<div><b>' + t('mi_' + run.type) + '</b><span class="mdiff">' + diffLabel(run) + ' · ' + t('misChance').toLowerCase() + ' ' + Math.round(run.p * 100) + ' %</span><span>' + t('misRunning') + '</span></div></div>' +
        '<div class="prog"><i data-from="' + run.startAt + '" data-to="' + run.endAt + '"></i><b>' + t('misBack') + '&nbsp;<span data-until="' + run.endAt + '">' + clock(run.endAt - now) + '</span></b></div>' +
        '<div class="mrew"><span>' + t('misGain') + '</span><div class="rew">' + xpChip(Math.round(run.gain.xp * (1 + h.xpB / 100))) + V.rewardHtml(run.gain.res) + '</div></div>' + (Object.keys(run.escort || {}).length ? '<p class="mesc">' + V.unitChips(run.escort) + '</p>' : '') + '</div>';
    }
    html += '<h3><span>' + t('misBoard') + '</span></h3>';
    for (const m of mi.list) {
      const g = m.gain, why = m.ok || m.taken ? '' : m.why === 'needEscort' ? t('needEscort', { n: g.escort }) : run && m.why === 'heroBusy' ? '' : t(m.why);
      html += '<div class="mcard' + (m.rare ? ' rare' : '') + (m.taken ? ' taken' : '') + '"><div class="mtop">' + pic('hero/mi-' + m.type + '.jpg') + '<div><b>' + t('mi_' + m.type) + '</b><span class="mdiff d' + (m.rare ? 'r' : m.diff) + '">' + diffLabel(m) + ' · ' + span(g.secs) + '</span><span>' + t('mid_' + m.type) + '</span></div></div>';
      if (m.taken) html += '<p class="mdone">✓ ' + t('misTaken') + '</p>';
      else html += oddsBox(m.odds) + gainBox(g) + (g.escort ? '<p class="mesc' + (m.why === 'needEscort' ? ' bad' : '') + '">' + t('misEscort', { n: g.escort, b: V.pname(m.from) }) + '</p>' : '') +
        '<button class="go two" data-hxmis="' + m.i + '"' + (m.ok ? '' : ' disabled') + '>' + t('misSend') + '</button>' + (why ? '<p class="why">' + why + '</p>' : '');
      html += '</div>';
    }
    return html + '<div class="mfoot"><span>' + t('misNew') + ' <b data-until="' + mi.until + '">' + clock(mi.until - now) + '</b></span><button class="mini fin' + (G.duc >= mi.price ? '' : ' off') + '" data-hx="refresh">' + t('misRefresh') + ' ' + V.coin(mi.price) + '</button></div>' +
      '<p class="desc more">' + t('misTo', { b: V.pname(h.at) }) + ' ' + t('misFailNote') + '</p><p class="desc more">' + t('misHow', { a: pc(HR.mission.per.level), b: pc(HR.mission.per.gear), c: pc(HR.mission.per.skill) }) + '</p>';
  }

  /* ---------- the event ---------- */
  const botWho = id => { const b = D.BOTS.find(x => x.id === id); return b ? b.who : '?'; };
  const placeKey = n => n <= 1 ? 'evPl1' : n <= 3 ? 'evPl3' : n <= 10 ? 'evPl10' : 'evPl99';
  function eventTab(h, now) {
    const e = G.eventHero(), st = e.stamina, c = e.check;
    let html = '<div class="evhead">' + pic('hero/mi-' + e.id + '.jpg') + '<div><b>' + t('ev_' + e.id) + '</b><span>' + t('evd_' + e.id) + '</span><em>' + t('evEnds') + ' <i data-until="' + e.end + '">' + clock(e.end - now) + '</i></em></div></div>' +
      '<div class="evme"><div><span>' + t('evScore') + '</span><b>' + num(e.score) + '</b></div><div><span>' + t('evPlace') + '</span><b>' + (e.score ? e.place + '.' : '–') + ' <small>' + t('evOf', { n: e.of }) + '</small></b></div>' +
      '<div><span>' + t('evStamina') + '</span><b class="pips">' + '<i class="on"></i>'.repeat(st.n) + '<i></i>'.repeat(st.max - st.n) + '</b>' + (st.nextAt ? '<small>' + t('evStaminaNext') + ' <i data-until="' + st.nextAt + '">' + clock(st.nextAt - now) + '</i></small>' : '') + '</div></div>' +
      '<button class="go two" data-hx="try"' + (c.ok ? '' : ' disabled') + '>' + t('evTry') + '<small>' + t('evTrySub', { t: span(e.secs), n: num(e.per), x: num(e.xp) }) + '</small></button>' +
      (c.ok ? '' : '<p class="why">' + (c.why === 'heroBusy' && h.until > now ? t('heroBusy') + ' <span data-until="' + h.until + '">' + clock(h.until - now) + '</span>' : t(c.why)) + '</p>') +
      '<p class="desc">' + t('evPer', { a: num(e.power), s: t('sk_' + e.skill), b: pc(e.bonus) }) + '</p>';
    html += '<h3><span>' + t('evMarks') + '</span></h3>' + e.marks.map(m => '<div class="evmark' + (m.got ? ' got' : '') + '"><div><b>' + t('evMarkAt', { n: num(m.need) }) + '</b><u class="skbar"><i style="width:' + Math.min(100, e.score / m.need * 100) + '%"></i></u></div><div class="rew">' + rewardChips(m.reward) + '</div><small>' + (m.got ? '✓' : '') + '</small></div>').join('');
    const rows = e.rows.map((r, i) => Object.assign({ n: i + 1 }, r)), top = rows.slice(0, 10), me = rows.find(r => r.me);
    if (me.n > 10) top.push(me);
    html += '<h3><span>' + t('evRankT') + '</span></h3>' + top.map(r => '<div class="unit evr' + (r.me ? ' me' : '') + '">' + (r.me && r.n > 10 ? '<span class="evgap">…</span>' : '') + '<div><b>' + r.n + '. ' + (r.me ? (G.state.name ? V.esc(G.state.name) : t('evYou')) : botWho(r.id)) + '</b><span>' + t('level') + ' ' + r.lv + '</span></div><b>' + num(r.score) + '</b></div>').join('');
    html += '<h3><span>' + t('evPlaces') + '</span></h3>' + e.places.map(p => '<div class="evmark"><div><b>' + t(placeKey(p[0])) + '</b></div><div class="rew">' + rewardChips(p[1]) + '</div></div>').join('');
    return html + '<p class="desc more">' + t('evHow', { t: dur(e.secs) }) + ' ' + t('evNext', { b: t('ev_' + e.next) }) + '</p>';
  }

  /* ---------- the screen ---------- */
  function draw(keep) {
    const h = G.heroInfo(), now = Date.now(), mi = G.missionInfo(), ev = G.eventHero();
    const fresh = h.bag.filter(it => it.n).length, free = mi.list.filter(m => !m.taken).length;
    const tb = (k, label, badge, alarm) => '<button class="' + (tab === k ? 'on' : '') + '" data-hxtab="' + k + '">' + t(label) + (badge ? ' <em' + (alarm ? ' class="alarm"' : '') + '>' + badge + '</em>' : '') + '</button>';
    put('<button class="x" data-shut aria-label="close">✕</button><button class="back" data-menu aria-label="menu">‹ ' + t('menu') + '</button><h2>' + t('hero') + '</h2><div id="hroot">' + card(h, now) +
      '<div class="otabs stabs five">' + tb('skills', 'heroTabSkills', h.pts, true) + tb('gear', 'heroTabGear', fresh) + tb('mis', 'heroTabMis', h.what === 'idle' && !mi.running ? free : 0) + tb('ev', 'heroTabEv', ev.check.ok ? ev.stamina.n : 0) + '</div>' +
      (tab === 'skills' ? skillsTab(h) : tab === 'gear' ? gearTab(h) : tab === 'mis' ? missionsTab(h, now) : eventTab(h, now)) + '</div>', keep);
    sig = sign();
    if (tab === 'gear' && fresh) G.heroSeen();   // the new pieces have been looked at
  }
  /* what must change on the screen by itself: he came back, a mission ended, stamina returned, the board was dealt anew */
  const sign = () => { const h = G.heroInfo(), now = Date.now(); return [G.rev, h.what, h.lv, h.xp, h.pts, h.bag.length, G.duc, tab === 'ev' ? G.eventHero().stamina.n + ':' + G.eventHero().k : '', tab === 'mis' ? G.missionInfo().until : '', h.until > now].join('|'); };
  setInterval(() => { if (isOpen() && queue.length) report(queue.shift()); else if (isOpen() && sign() !== sig) draw(true); else if (!$('modal') || $('modal').hidden) next(); }, 700);   // whoever is watching the hero's own screen gets his news at once, not after closing it
  function open(which) { if (which) tab = which; looks = false; moving = false; draw(); }

  /* ---------- sheets: a new level, a mission's report, an event's result (shown one after another) ---------- */
  const queue = [];
  function next() { if (!queue.length || !$('modal').hidden) return; const n = queue.shift(); report(n); }
  function news(n) { queue.push(n); queue.sort((a, b) => (a.kind === 'heroUp') - (b.kind === 'heroUp')); }   // shown by the timer below, the report first and the new level after it
  function report(n) {
    last = n;
    if (n.kind === 'heroUp') {
      const h = G.heroInfo(), M = HR.mission;
      put('<button class="x" data-shut aria-label="close">✕</button><div class="lvup">' + pic('hero/' + h.cls + '.jpg') + '<em>' + n.to + '</em></div><h2>' + t('lvUpT') + '</h2><p class="verdict win sm">' + t('lvUpD', { n: n.to }) + '</p>' +
        '<div class="stats now"><div class="stat"><span>' + t('lvUpPts') + '</span><b>+' + n.pts + '</b></div><div class="stat"><span>' + t('lvUpPow') + '</span><b>' + num(h.power - HR.power.level * (n.to - n.from)) + ' → ' + num(h.power) + '</b></div><div class="stat"><span>' + t('lvUpOdds') + '</span><b>+' + pc(M.per.level * (n.to - n.from)) + ' %</b></div></div>' +
        '<p class="desc">' + (n.to >= h.max ? t('lvUpMax') : t('lvUpXp')) + (n.from < M.dragon.level && n.to >= M.dragon.level ? ' ' + t('lvUpDragon') : '') + '</p>' +
        '<button class="go" data-hx="spend">' + t('lvUpGo') + '</button><button class="mini wide" data-shut>' + t('ok') + '</button>');
      snd('done'); all(); return;
    }
    if (n.kind === 'mission') {
      const lost = Object.keys(n.lost || {}).length;
      put('<button class="x" data-shut aria-label="close">✕</button><h2>' + t('misRep') + '</h2><img class="mrep" src="art/hero/mi-' + n.type + '.jpg' + V.ARTV + '" alt=""><p class="desc">' + t('mi_' + n.type) + ' · ' + diffLabel(n) + (n.at ? ' · ' + V.ago(n.at) : '') + '</p>' +
        '<p class="verdict ' + (n.win ? 'win' : 'lose') + '">' + t(n.win ? 'misWin' : 'misLose') + '</p><div class="cost gains">' + xpChip(n.xp) + V.rewardHtml(n.res, n.duc, n.pack ? [n.pack] : []) + '</div>' +
        (n.gear ? '<p class="verdict win sm">' + t('found') + ': ' + gearPic(n.gear.slot, n.gear.tier, 'gic') + ' ' + gearName(n.gear.slot, n.gear.tier) + (n.gear.sold ? ' <small>(' + t('gearSold', { n: num(n.gear.sold) }) + ')</small>' : '') + '</p>' : '') +
        '<p class="desc">' + t('misToDone', { b: V.pname(n.place) }) + '</p>' + (lost ? '<h3><span>' + t('misLost') + '</span></h3><p class="desc">' + V.unitChips(n.lost) + '</p>' : '') +
        (!n.win && n.restUntil > Date.now() ? '<p class="why">' + t('misRest') + ': <span data-until="' + n.restUntil + '">' + clock(n.restUntil - Date.now()) + '</span></p>' : '') +
        '<button class="go" data-hx="toMis">' + t('heroTabMis') + '</button><button class="mini wide" data-shut>' + t('ok') + '</button>');
      snd(n.win ? 'coin' : 'horn'); all(); return;
    }
    if (n.kind === 'heroEvent') {
      const who = id => id === 'me' ? (G.state.name ? V.esc(G.state.name) : t('evYou')) : botWho(id);
      put('<button class="x" data-shut aria-label="close">✕</button><h2>' + t('evOverT') + '</h2><img class="mrep" src="art/hero/mi-' + n.ev + '.jpg' + V.ARTV + '" alt=""><p class="verdict ' + (n.place <= 10 ? 'win' : '') + ' sm">' + t('evOverD', { b: t('ev_' + n.ev), n: n.place, m: n.of, p: num(n.score) }) + '</p>' +
        '<div class="cost gains">' + rewardChips(n.got || {}) + '</div><h3><span>' + t('evWon') + '</span></h3>' + (n.top || []).map((r, i) => '<div class="unit' + (r.id === 'me' ? ' me' : '') + '"><div><b>' + (i + 1) + '. ' + who(r.id) + '</b></div><b>' + num(r.score) + '</b></div>').join('') +
        '<button class="go" data-hx="toEv">' + t('heroTabEv') + '</button><button class="mini wide" data-shut>' + t('ok') + '</button>');
      snd('coin'); all();
    }
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-hx],[data-hxtab],[data-hxcls],[data-hxskill],[data-hxslot],[data-hxoff],[data-hxequip],[data-hxsell],[data-hxmerge],[data-hxmis],[data-hxgo]');
    if (!el) return;
    const d = el.dataset, say = r => { if (!r.ok && r.why) toast(t(r.why, r)); return r.ok; };
    if (d.hxtab) { tab = d.hxtab; moving = false; draw(); return; }
    if (d.hxcls) { G.heroClass(d.hxcls); looks = false; draw(true); all(); return; }
    if (d.hxskill) { if (G.heroSkill(d.hxskill).ok) snd('study'); all(); draw(true); return; }
    if (d.hxslot) { pickSlot = pickSlot === d.hxslot ? null : d.hxslot; draw(true); return; }
    if (d.hxoff) { say(G.heroUnequip(d.hxoff)); snd('tick'); all(); draw(true); return; }
    if (d.hxequip !== undefined) { G.heroEquip(Number(d.hxequip)); snd('tick'); all(); draw(true); return; }
    if (d.hxsell !== undefined) { const r = G.heroSell(Number(d.hxsell)); if (r.ok) { toast('+' + num(r.silver) + ' ' + t('silver').toLowerCase()); snd('coin'); } all(); draw(true); return; }
    if (d.hxmerge) { const [slot, tier] = d.hxmerge.split(':'), r = G.heroMerge(slot, Number(tier)); if (say(r)) { toast(t('mergeDone', { b: t('g_' + r.slot) + ' ' + '★'.repeat(r.tier) })); snd('done'); } draw(true); return; }
    if (d.hxmis !== undefined) { const m = G.missionInfo().list[Number(d.hxmis)], r = G.missionSend(Number(d.hxmis)); if (say(r)) { toast(t('misSent', { b: t('mi_' + m.type) })); snd('drum'); } all(); draw(); return; }
    if (d.hxgo) { const r = G.heroGo(d.hxgo); if (say(r)) { toast(t('heroMoveSent', { t: dur(r.secs) })); snd('drum'); moving = false; } all(); draw(); return; }
    const a = d.hx;
    if (a === 'looks') { looks = !looks; draw(true); }
    else if (a === 'move') { moving = !moving; draw(true); }
    else if (a === 'lead') { G.heroLead(!G.heroInfo().lead); draw(true); all(); }
    else if (a === 'respec') { const h = G.heroInfo(); V.ask(t('respecAsk', { n: h.spent }), () => { if (say(G.heroRespec())) { toast(t('respecDone')); snd('coin'); } all(); draw(true); }, { title: t('hero') }); }
    else if (a === 'best') { const r = G.heroBest(); toast(r.ok ? t('bestDone', { n: r.n }) : t('bestNone')); if (r.ok) snd('tick'); all(); draw(true); }
    else if (a === 'mergeAll') {
      let n = 0;
      for (let guard = 0; guard < 40; guard++) { const bag = G.heroInfo().bag, c = {}; let hit = null; for (const it of bag) { const k = it.slot + ':' + it.tier; c[k] = (c[k] || 0) + 1; if (it.tier < 3 && c[k] >= HR.merge) { hit = it; break; } } if (!hit || !G.heroMerge(hit.slot, hit.tier).ok) break; n++; }
      toast(n ? t('mergeDone', { b: n + '×' }) : t('mergeNone')); if (n) snd('done'); draw(true);
    }
    else if (a === 'sort') { sort = sort === 'q' ? 's' : 'q'; draw(true); }
    else if (a === 'refresh') { if (say(G.missionRefresh())) snd('coin'); all(); draw(true); }
    else if (a === 'try') {
      const r = G.eventTry();
      if (say(r)) { toast(t('evPts', { n: num(r.pts) }) + ' · ' + t('xpPlus', { n: num(r.xp) }) + (r.won.length ? ' · ' + t('evMarkGot') : '')); snd(r.won.length ? 'done' : 'drum'); }
      all(); draw(true);
    }
    else if (a === 'spend') open('skills');
    else if (a === 'toMis') open('mis');
    else if (a === 'toEv') open('ev');
  });

  window.VillageHero = { open, news, report, get isOpen() { return isOpen(); } };
})();
