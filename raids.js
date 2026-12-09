/* Raiding at scale: the raid helper (saved parties A and B, a list of every camp, one tap to send, repeat) and the
   movement overview (parties on the way out, coming home, attacks coming at you). Both are full-screen layers with a
   windowed list: only the rows in view are in the page, a row is touched only when its own content changed, and
   countdowns tick without anything being rebuilt. The rules live in engine.js. */
(() => {
  'use strict';
  const V = window.VillageGame, D = window.VillageData;
  if (!V) return;
  const { G, t, num, icon, clock, toast } = V;
  const $ = id => document.getElementById(id);
  const BOT = new Map(D.BOTS.map(b => [b.id, b]));
  const place = id => BOT.has(id) ? BOT.get(id).town : t(id);
  const hhmm = at => new Date(at).toLocaleTimeString(V.lang === 'cs' ? 'cs-CZ' : 'en-GB');
  const chips = army => Object.keys(army).filter(u => army[u] > 0).map(u => '<span class="uc"><img src="art/units/' + u + '.jpg' + V.ARTV + '" alt="' + t('u_' + u) + '" title="' + t('u_' + u) + '">' + num(army[u]) + '</span>').join('');
  const res3 = g => D.RES.map(k => '<span class="rc">' + icon(k) + num(g[k] || 0) + '</span>').join('');
  /* clocks and "x min ago" inside freshly written rows (afterwards the game's own tick keeps them going) */
  const fill = el => { const now = Date.now(); el.querySelectorAll('[data-until]').forEach(e => { e.textContent = clock(Number(e.dataset.until) - now); }); el.querySelectorAll('[data-ago]').forEach(e => { e.textContent = V.ago(Number(e.dataset.ago)); }); };

  /* ---------- a windowed list: fixed row height, rows keyed by position, rewritten only when their text differs ---------- */
  function vlist(box, rowH, draw) {
    const pad = document.createElement('div'); pad.className = 'vpad'; box.appendChild(pad);
    const live = new Map();   // index -> { el, html }
    let n = 0, due = false, moved = 0;
    function paint() {
      due = false;
      const a = Math.max(0, Math.floor(box.scrollTop / rowH / 6) * 6 - 6), b = Math.min(n, a + Math.ceil(box.clientHeight / rowH) + 18);
      for (const [i, r] of live) if (i < a || i >= b) { r.el.remove(); live.delete(i); }
      for (let i = a; i < b; i++) {
        const html = draw(i); let r = live.get(i);
        if (r && r.html === html) continue;
        if (!r) { r = { el: document.createElement('div') }; r.el.className = 'vrow'; r.el.style.top = i * rowH + 'px'; r.el.style.height = rowH + 'px'; pad.appendChild(r.el); live.set(i, r); }
        r.html = html; r.el.innerHTML = html; fill(r.el);
      }
    }
    box.addEventListener('scroll', () => { moved = Date.now(); if (!due) { due = true; requestAnimationFrame(paint); } }, { passive: true });
    return { set(count) { n = count; pad.style.height = n * rowH + 'px'; paint(); }, get scrolling() { return Date.now() - moved < 250; }, top() { box.scrollTop = 0; } };
  }
  const layer = (id, inner) => { const el = document.createElement('div'); el.id = id; el.className = 'over'; el.hidden = true; el.innerHTML = '<div class="obox">' + inner + '</div>'; document.body.appendChild(el); return el; };

  /* =====================================================  the raid helper  ===================================================== */
  const farm = layer('farm', '<header class="ohead"><button class="x" data-oclose aria-label="close">✕</button><h2 id="ftitle"></h2><p class="desc" id="fsum"></p></header><div id="ffrom" hidden></div><div id="fcards"></div><div id="fauto"></div><div id="fedit" hidden></div><div id="fbar"></div><div id="flist" class="vbox"></div>');
  const FROW = 78;
  let TPL = ['A', 'B'], autoSig = '';   // the saved parties on offer (Královská přízeň adds C)
  const filt = { dist: 0, free: false, full: false, fresh: false };
  let rows = [], byId = new Map(), editing = null, fRev = -1, fMin = 0, fFrom = 'home';   // fFrom: the settlement the helper's parties ride from
  const dots = m => '<i class="might m' + m + '" title="' + t('mightL') + ' ' + t('might' + m) + '">' + '●'.repeat(m) + '<s>' + '●'.repeat(5 - m) + '</s></i>';
  function frow(r) {
    const dot = !r.last ? 'n' : !r.last.win ? 'r' : r.last.dead ? 'y' : 'g';
    const busy = r.out ? t('farmOut') + ' <span data-until="' + r.hit + '"></span>' + (r.out > 1 ? ' (' + r.out + '×)' : '') : r.back ? t('farmBack') + ' <span data-until="' + r.home + '"></span>' : '';
    const last = !r.last ? t('farmNever') : '<span data-ago="' + r.last.at + '"></span>: ' + (r.last.win ? '+' + num(r.last.got) + (r.last.haul ? ' · ' + t('haulS_' + r.last.haul) : '') + (r.last.dead ? ' · ' + t('lost', { n: r.last.dead }) : '') : t('farmWall'));
    const btn = k => '<button class="mini fb' + (r['ok' + k] ? '' : ' off') + (r['f' + k] ? ' f' + r['f' + k] : '') + '" data-fsend="' + r.id + ':' + k + '">' + k + '</button>', else_ = r.rep && r.repFrom !== fFrom && !r.auto;   // repeated from another settlement
    return '<i class="fdot ' + dot + '"></i><div class="finfo" data-oshow="' + r.id + '"><b>' + place(r.id) + (dot === 'r' ? ' <em class="fwarn">⚠</em>' : '') + '</b>' +
      '<span>' + dots(r.might) + ' ' + t('dist', { n: num(r.d) }) + (r.sA ? ' · A ' + clock(r.sA * 1000) : '') + (r.sB ? ' · B ' + clock(r.sB * 1000) : '') + (r.sea ? ' · ' + t('bySea') : '') + '</span>' +
      '<span class="' + (dot === 'r' ? 'bad' : '') + '">' + (busy ? '<u>' + busy + '</u> · ' : '') + last + (r.repEnd && !r.rep ? ' · ' + t('repEnded') : '') + '</span></div>' +
      TPL.map(btn).join('') + '<button class="mini fb rep' + (r.rep ? ' on' : '') + (else_ ? ' else' : '') + (r.auto ? ' auto' : '') + '" data-frep="' + r.id + '" aria-label="' + t('repOff') + '"' + (else_ ? ' title="' + V.pname(r.repFrom) + '"' : '') + '>↻' + (r.rep || '') + '</button>';
  }
  const flist = vlist($('flist'), FROW, i => frow(rows[i]));
  function cards() {
    if (!G.has(fFrom)) fFrom = 'home';
    const fi = G.farmInfo(fFrom), s = G.farmSummary();
    TPL = fi.slots; $('fcards').classList.toggle('three', TPL.length > 2); farm.classList.toggle('editing', !!editing); autoCard();
    $('ftitle').textContent = t('farmH');
    $('ffrom').hidden = !V.many();   // with one village there is nothing to choose
    if (V.many()) $('ffrom').innerHTML = '<label>' + t('fromL') + ' <select class="fsel" data-ffrom>' + G.settlements().map(p => '<option value="' + p.id + '"' + (p.id === fFrom ? ' selected' : '') + '>' + V.pname(p.id) + ' · ' + num(p.men) + ' ⚔</option>').join('') + '</select></label><span>' + t('farmFromHint') + '</span>';
    $('fsum').innerHTML = '<b>' + t('parties', { n: num(fi.n), m: num(fi.max) }) + '</b> · ' + t('farmHour', { n: num(s.n) }) + (s.n ? ' ' + res3(s) + (s.d ? ' · <span class="bad">' + t('lost', { n: num(s.d) }) + '</span>' : ' · ' + t('noLoss')) : '') + (s.rep ? ' · ↻ ' + t('repCount', { n: s.rep }) : '');
    $('fcards').innerHTML = TPL.map(k => {
      const x = fi[k], any = Object.keys(x.units).length > 0;
      return '<div class="ftpl' + (editing === k ? ' on' : '') + '"><b class="fk">' + k + '</b><div><span class="fu">' + (any ? chips(x.units) : t('tplNone')) + '</span>' +
        '<small>' + (any ? t('carryAll') + ' <b>' + num(x.carry) + '</b> · ' + t('paceBy') + ' <b>' + t('u_' + x.pace) + '</b> (' + t('speedPer', { t: V.dur(x.speed) }) + ') · ' + t('tplTimes', { n: x.times }) : t('tplHint')) + '</small></div>' +
        '<button class="mini" data-fedit="' + k + '">' + t(editing === k ? 'tplDone' : 'tplEdit') + '</button></div>';
    }).join('');
    const on = k => filt[k] ? ' on' : '';
    $('fbar').innerHTML = '<div class="fline">' + TPL.map(k => '<button class="mini go2" data-fall="' + k + '">' + t(TPL.length > 2 ? 'sendAllS' : 'sendAll', { k }) + '</button>').join('') + '<em class="fcount">' + t('fShown', { n: rows.length }) + '</em></div><div class="fline scroll">' +
      '<select class="fsel" data-fdist aria-label="' + t('fDist') + '">' + [0, 500, 1000, 2000, 4000, 8000].map(d => '<option value="' + d + '"' + (filt.dist === d ? ' selected' : '') + '>' + (d ? t('fDistTo', { n: num(d) }) : t('fDistAll')) + '</option>').join('') + '</select>' +
      '<button class="chipb' + on('free') + '" data-ffilt="free">' + t('fFree') + '</button><button class="chipb' + on('full') + '" data-ffilt="full">' + t('fFull') + '</button><button class="chipb' + on('fresh') + '" data-ffilt="fresh">' + t('fFresh') + '</button>' +
      (s.rep ? '<button class="chipb stop" data-fstop>' + t('repStopAll') + '</button>' : '') + '<button class="chipb" data-moves>' + t('moves') + '</button></div><p class="flegend">' + [['fg', 'fl_g'], ['fy', 'fl_y'], ['fr', 'fl_r'], ['', 'fl_n']].map(x => '<span><i class="' + x[0] + '"></i>' + t(x[1]) + '</span>').join('') + '</p>';
  }
  /* automatic raiding (Královská přízeň): the master switch, which party rides, how far, how many stay at home here.
     Redrawn only when something on it changed, so a number being typed is never taken from under the finger. */
  function autoCard() {
    const a = G.autoInfo(), keep = a.keepOf(fFrom), sig = [V.lang, a.on, a.vip, a.tpl, a.range, keep, fFrom, a.n, a.reach, TPL.length].join('|');
    if (sig === autoSig) return; autoSig = sig;
    const sel = (attr, list, cur, label) => '<select class="fsel" ' + attr + '>' + list.map(x => '<option value="' + x + '"' + (x === cur ? ' selected' : '') + '>' + label(x) + '</option>').join('') + '</select>';
    $('fauto').className = a.on ? 'on' : '';
    $('fauto').innerHTML = '<div class="fahead">' + icon('vip') + '<div><b>' + t('autoT') + '</b><span>' + (a.vip ? t('autoSub', { k: a.tpl, n: a.range }) + (a.on ? ' ' + (a.n || a.reach ? t(a.n === 1 ? 'autoCount1' : a.n >= 2 && a.n <= 4 ? 'autoCount2' : 'autoCount', { n: a.n }) : '<u>' + t('autoNone') + '</u>') : '') : t('autoNeed')) + '</span></div>' +
      (a.vip ? '<button class="mini' + (a.on ? ' on' : '') + '" data-fauto="' + (a.on ? 0 : 1) + '">' + t(a.on ? 'autoOn' : 'autoOff') + '</button>' : '<button class="mini vipb" data-vip>' + t('vip') + '</button>') + '</div>' +
      (a.vip ? '<div class="fline scroll"><label>' + t('autoTplL') + ' ' + sel('data-fatpl', TPL, a.tpl, x => x) + '</label><label>' + t('autoRange') + ' ' + sel('data-farange', a.ranges, a.range, x => t('autoMin', { n: x })) + '</label>' +
        '<label>' + t('autoKeep') + ' <input class="cnt" type="number" inputmode="numeric" min="0" max="99999" value="' + keep + '" data-fakeep> <small>' + t('autoKeepOf', { b: V.pname(fFrom) }) + '</small></label></div><p class="desc farules">' + t('autoRules') + '</p>' : '');
  }
  function editor() {
    const el = $('fedit'), s = G.state, army = s.armies[fFrom] || s.army; el.hidden = !editing; if (!editing) return;
    const tp = G.farmInfo(fFrom).raw[editing] || {};
    el.innerHTML = '<h3><span>' + t('tplTitle', { k: editing }) + '</span></h3>' + Object.keys(D.UNITS).filter(u => { const U = D.UNITS[u]; return !U.ship && !U.noble && U.att > 0 && (s.lv[U.at] >= U.need || army[u] > 0 || tp[u] > 0); }).map(u =>
      '<div class="unit">' + V.uimg(u, 'sm') + '<div><b>' + t('u_' + u) + '</b><span>' + t('tplHome', { n: num(army[u]) }) + ' · ' + t('carry') + ' ' + D.UNITS[u].carry + '</span></div>' +
      '<button class="step" data-fstep="' + u + ':-5">−</button><input class="cnt" type="number" inputmode="numeric" min="0" max="9999" value="' + (tp[u] || 0) + '" data-fcnt="' + u + '"><button class="step" data-fstep="' + u + ':5">+</button></div>').join('') +
      '<p class="desc">' + t('tplNote') + '</p>';
  }
  function fresh(force) {
    if (farm.hidden) return;
    const min = Math.floor(Date.now() / 60000);
    if (!force && G.rev === fRev && min === fMin) return;
    if (!force && flist.scrolling) return;   // never under a moving finger; the next beat catches up
    fRev = G.rev; fMin = min;
    const all = G.farmRows(fFrom);
    rows = all.filter(r => (!filt.dist || r.d <= filt.dist) && (!filt.free || !(r.out + r.back)) && (!filt.full || (r.last && r.last.haul === 'some')) && (!filt.fresh || !r.last));
    byId = new Map(all.map(r => [r.id, r]));
    cards(); flist.set(rows.length);
  }
  farm.addEventListener('input', e => { const u = e.target.dataset.fcnt; if (u && editing) { G.setFarm(editing, u, e.target.value); cards(); } });
  farm.addEventListener('change', e => { const ds = e.target.dataset; if (ds.fatpl !== undefined) { G.setAuto({ tpl: e.target.value }); fresh(true); } else if (ds.farange !== undefined) { G.setAuto({ range: Number(e.target.value) }); fresh(true); } else if (ds.fakeep !== undefined) { G.setAuto({ keep: [fFrom, e.target.value] }); fresh(true); } else if (e.target.dataset.fdist !== undefined) { filt.dist = Number(e.target.value); flist.top(); fresh(true); } else if (e.target.dataset.ffrom !== undefined) { fFrom = e.target.value; flist.top(); editor(); fresh(true); } else if (e.target.dataset.fcnt) fresh(true); });
  farm.addEventListener('click', e => {
    const el = e.target.closest('[data-oclose],[data-fedit],[data-fstep],[data-fall],[data-ffilt],[data-fstop],[data-fsend],[data-frep],[data-oshow],[data-fauto]');
    if (!el) { if (e.target === farm) close(farm); return; }
    const d = el.dataset;
    if ('oclose' in d) close(farm);
    else if (d.fauto) { const r = G.setAuto({ on: d.fauto === '1' }); toast(r.ok ? t(d.fauto === '1' ? 'autoStarted' : 'autoStopped') : t(r.why, r)); if (r.ok && d.fauto === '1') V.snd('drum'); fresh(true); }
    else if (d.fedit) { editing = editing === d.fedit ? null : d.fedit; editor(); fresh(true); }
    else if (d.fstep) { const [u, by] = d.fstep.split(':'), inp = farm.querySelector('[data-fcnt="' + u + '"]'), v = Math.max(0, (Number(inp.value) || 0) + Number(by)); inp.value = v; G.setFarm(editing, u, v); fresh(true); }
    else if (d.ffilt) { filt[d.ffilt] = !filt[d.ffilt]; flist.top(); fresh(true); }
    else if ('fstop' in d) { G.farmStopAll(); toast(t('repStopped')); fresh(true); }
    else if (d.fall) {
      const r = G.farmSendAll(d.fall, rows.map(x => x.id), false, fFrom);
      toast(r.sent ? t('farmSent', { n: r.sent, k: d.fall }) + (r.strong ? ' · ' + t('farmStrong', { n: r.strong }) : '') : r.stop ? t(r.stop.why, r.stop) : r.strong ? t('farmStrongAll', { k: d.fall }) : t('farmNone'));
      if (r.sent) V.snd('drum'); fresh(true);
    } else if (d.fsend) {
      const [id, k] = d.fsend.split(':'), r = G.farmSend(id, k, fFrom);
      if (r.ok) V.snd('drum'); else toast(t(r.why, r)); fresh(true);
    } else if (d.frep) {   // off -> A -> B -> off
      const row = byId.get(d.frep), next = !row || !row.rep ? 'A' : TPL[TPL.indexOf(row.rep) + 1] || null, r = G.farmRepeat(d.frep, next, fFrom);
      toast(r.ok ? (next ? t('repStarted', { k: next }) : t('repStopped1')) : t(r.why, r)); fresh(true);
    } else if (d.oshow && window.VillageRegion) { close(farm); window.VillageRegion.show(d.oshow, fFrom); }
  });

  /* =====================================================  the movement overview  ===================================================== */
  const moves = layer('moves', '<header class="ohead"><button class="x" data-oclose aria-label="close">✕</button><h2 id="mtitle"></h2><p class="desc" id="msum"></p></header><div class="otabs" id="mtabs"></div><div id="mtop"></div><div id="mlist" class="vbox"></div>');
  const MROW = 62;
  let tab = 'out', mrows = [], dir = 1, mRev = -1, mMin = 0; const openG = new Set();
  const sumOf = (list, pick) => { const o = {}; for (const m of list) { const p = pick(m) || {}; for (const k in p) o[k] = (o[k] || 0) + p[k]; } return o; };
  const when = at => '<div class="mwhen"><b>' + hhmm(at) + '</b><span data-until="' + at + '"></span></div>';
  function mrow(r) {
    if (r.type === 'i') {
      const b = BOT.get(r.x.bot);
      const raid = r.x.kind === 'raid';
      return '<i class="fdot r"></i><div class="finfo"><b>' + b.who + ' <small>(' + b.town + ')</small></b><span>' + t(r.x.kind === 'siege' ? 'incSiege' : r.x.revenge ? 'incRevenge' : 'incRaid') + ' · ' + t('hallLv') + ' ' + G.botNow(r.x.bot).level + (r.x.noble ? ' · <span class="bad">' + t('incNoble') + '</span>' : '') + '</span><span>' + t('incTarget') + ' <b>' + (raid ? V.pname(r.x.target) : t(r.x.target)) + '</b>' + (raid ? ' · ' + t('defNow') + ' ' + num(G.defenceAt(r.x.target)) : '') + '</span></div>' +
        (raid && V.many() ? '<button class="mini fb help" data-mhelp="' + r.x.bot + '">' + t('findHelp') + '</button>' : '') + when(r.x.at);
    }
    if (r.type === 'h') {   // carts: loaded on the way there, empty on the way back
      const h = r.h;
      return '<img class="mico" src="art/ui/m-caravan.webp' + V.ARTV + '" alt=""><div class="finfo"><b>' + V.pname(h.from) + ' → ' + V.pname(h.to) + '</b><span>' + (h.done ? t('haulBack') : res3(h.res)) + '</span><span>' + t('cartsN', { n: h.carts }) + '</span></div>' +
        (h.done && !h.ret ? '<button class="mini fb help" data-chome="' + h.from + '" title="' + t('cartsHome') + '">' + t('cartsHomeS') + ' ' + V.coin(G.econ.carts) + '</button>' : '') + when(h.done ? h.backAt : h.arriveAt);
    }
    if (r.type === 's') return '<img class="mico" src="art/ui/m-army.webp' + V.ARTV + '" alt=""><div class="finfo"><b>' + V.pname(r.s.from) + ' → ' + V.pname(r.s.to) + (r.s.hero ? ' <em class="mx">' + t('hero') + '</em>' : '') + '</b><span>' + chips(r.s.units) + '</span><span>' + t('shiftJoin') + '</span></div>' + when(r.s.arriveAt);
    const back = tab === 'back';
    if (r.type === 'g') {
      const g = r.g, units = sumOf(g.list, m => m.left || m.sent), loot = back ? sumOf(g.list, m => m.result && m.result.loot) : null, dead = back ? Object.values(sumOf(g.list, m => m.result && m.result.lost)).reduce((a, b) => a + b, 0) : 0;
      return '<button class="mgrp' + (openG.has(g.id) ? ' on' : '') + '" data-mgrp="' + g.id + '" aria-label="' + t('mvExpand') + '">' + (openG.has(g.id) ? '▾' : '▸') + '</button><div class="finfo" data-oshow="' + g.id + '"><b>' + place(g.id) + ' <em class="mx">' + g.list.length + '×</em></b>' +
        '<span>' + (back ? res3(loot) + (dead ? ' <span class="bad">' + t('lost', { n: num(dead) }) + '</span>' : '') : chips(units)) + '</span><span>' + t(back ? 'mvFirstBack' : 'mvFirstHit') + '</span></div>' + when(g.at);
    }
    const m = r.m, res = m.result || {}, lost = Object.values(res.lost || {}).reduce((a, b) => a + b, 0);
    return (r.child ? '<i class="mind"></i>' : '<i class="fdot ' + (m.kind === 'scout' ? 'b' : back ? (res.scout ? 'b' : !res.win ? 'r' : lost ? 'y' : 'g') : 'n') + '"></i>') + '<div class="finfo" data-oshow="' + m.node + '"><b>' + place(m.node) + (m.tpl ? ' <em class="mx">' + m.tpl + '</em>' : '') + (m.hero ? ' <em class="mx">' + t('hero') + '</em>' : '') + '</b>' +
      '<span>' + chips(m.left || m.sent) + '</span><span>' + (m.kind === 'scout' ? t('marchScout') : back ? (res.win ? res3(res.loot) + (lost ? ' <span class="bad">' + t('lost', { n: lost }) + '</span>' : ' · ' + t('noLoss')) : res.scout ? t('scouted') : '<span class="bad">' + t('lostFight') + ' · ' + t('lost', { n: lost }) + '</span>') : t('carry') + ' ' + num(G.carryOf(m.sent, !!m.hero))) + '</span></div>' + when(back ? m.backAt : m.arriveAt);
  }
  const mlist = vlist($('mlist'), MROW, i => mrow(mrows[i]));
  function mfresh(force) {
    if (moves.hidden) return;
    const min = Math.floor(Date.now() / 60000);
    if (!force && G.rev === mRev && min === mMin) return;
    if (!force && mlist.scrolling) return;
    mRev = G.rev; mMin = min;
    const mv = G.moves(), now = Date.now(), tabBtn = (k, n, alarm) => '<button class="' + (tab === k ? 'on' : '') + '" data-mtab="' + k + '">' + t('mv_' + k) + (n ? ' <em class="' + (alarm ? 'alarm' : '') + '">' + num(n) + '</em>' : '') + '</button>';
    $('mtitle').textContent = t('moves');
    $('msum').innerHTML = '<b>' + t('parties', { n: num(mv.n), m: num(mv.max) }) + '</b> · ' + t('mvOut') + ' <b>' + num(mv.out) + '</b> · ' + t('mvBack') + ' <b>' + num(mv.back) + '</b> · ' + t('mvHome') + ' ' + res3(mv.home) +
      (mv.nextHit ? ' · ' + t('mvNextHit') + ' <b data-until="' + mv.nextHit + '">' + clock(mv.nextHit - now) + '</b>' : '') + (mv.nextBack ? ' · ' + t('mvNextBack') + ' <b data-until="' + mv.nextBack + '">' + clock(mv.nextBack - now) + '</b>' : '');
    const hl = G.hauls(), sh = G.shifts(), many = V.many() || hl.length || sh.length;
    if (!many && (tab === 'haul' || tab === 'shift')) tab = 'out';
    if (many) $('msum').innerHTML += ' · ' + t('mv_haul') + ' <b>' + hl.length + '</b> · ' + t('mv_shift') + ' <b>' + sh.length + '</b>';
    $('mtabs').innerHTML = tabBtn('out', mv.out) + tabBtn('back', mv.back) + (many ? tabBtn('haul', hl.length) + tabBtn('shift', sh.length) : '') + tabBtn('inc', mv.incoming.length, true);
    $('mtabs').classList.toggle('five', !!many);
    mrows = [];
    if (tab === 'inc') { for (const x of mv.incoming) mrows.push({ type: 'i', x }); }
    else if (tab === 'haul') { for (const h of hl.slice().sort((a, b) => (a.done ? a.backAt : a.arriveAt) - (b.done ? b.backAt : b.arriveAt))) mrows.push({ type: 'h', h }); }
    else if (tab === 'shift') { for (const x of sh.slice().sort((a, b) => a.arriveAt - b.arriveAt)) mrows.push({ type: 's', s: x }); }
    else {
      const back = tab === 'back', groups = new Map();
      for (const m of G.state.region.marches) { if (!!m.left !== back) continue; const at = back ? m.backAt : m.arriveAt; let g = groups.get(m.node); if (!g) groups.set(m.node, g = { id: m.node, at, list: [] }); g.list.push(m); if (at < g.at) g.at = at; }
      for (const g of [...groups.values()].sort((a, b) => dir * (a.at - b.at))) {   // one row per target; several parties to one place fold into a line that opens
        if (g.list.length === 1) { mrows.push({ type: 'p', m: g.list[0] }); continue; }
        mrows.push({ type: 'g', g });
        if (openG.has(g.id)) for (const m of g.list.sort((a, b) => back ? a.backAt - b.backAt : a.arriveAt - b.arriveAt)) mrows.push({ type: 'p', m, child: true });
      }
    }
    $('mtop').innerHTML = tab === 'haul' || tab === 'shift' ? '<p class="desc">' + (mrows.length ? '' : t(tab === 'haul' ? 'mvNoHaul' : 'mvNoShift')) + '</p>' + (V.many() ? '<div class="fline"><button class="chipb" ' + (tab === 'haul' ? 'data-rsend' : 'data-rmove') + '>＋ ' + t(tab === 'haul' ? 'sendRes' : 'moveArmy') + '</button></div>' : '')
      : tab === 'inc' ? '<p class="desc">' + (mrows.length ? t('incHow') : t('incNone')) + '</p>'
      : (tab === 'back' ? '<p class="mhome">' + t('mvHomeLine', { w: num(mv.home.wood), s: num(mv.home.stone), g: num(mv.home.silver) }) + '</p>' : '') +
        (mrows.length ? '<button class="chipb" data-msort>' + t(tab === 'back' ? 'mvSortBack' : 'mvSortHit') + ' ' + (dir > 0 ? '↑' : '↓') + '</button>' : '<p class="desc">' + t(tab === 'back' ? 'mvNoBack' : 'mvNoOut') + '</p>');
    mlist.set(mrows.length);
  }
  moves.addEventListener('click', e => {
    const el = e.target.closest('[data-oclose],[data-mtab],[data-mgrp],[data-msort],[data-oshow],[data-mhelp]');
    if (!el) { if (e.target === moves) close(moves); return; }
    const d = el.dataset;
    if ('oclose' in d) close(moves);
    else if (d.mhelp) { const x = G.incoming().find(i => i.kind === 'raid' && i.bot === d.mhelp); if (x && window.VillageRealm) window.VillageRealm.support(x); }
    else if (d.mtab) { tab = d.mtab; mlist.top(); mfresh(true); }
    else if (d.mgrp) { if (openG.has(d.mgrp)) openG.delete(d.mgrp); else openG.add(d.mgrp); mfresh(true); }
    else if ('msort' in d) { dir = -dir; mlist.top(); mfresh(true); }
    else if (d.oshow && window.VillageRegion) { close(moves); window.VillageRegion.show(d.oshow); }
  });

  function close(el) { el.hidden = true; V.render(); if (window.VillageRegion) window.VillageRegion.refresh(); }
  setInterval(() => { if (document.hidden) return; fresh(false); mfresh(false); }, 1000);
  window.VillageRaids = {
    farm(from) { autoSig = ''; moves.hidden = true; farm.hidden = false; fFrom = from && G.has(from) ? from : G.has(G.cur) && G.settlements().find(p => p.id === G.cur).men > 0 ? G.cur : G.has(fFrom) ? fFrom : 'home'; fresh(true); editor(); },
    refresh() { autoSig = ''; fresh(true); mfresh(true); },
    moves(which) { G.mark('moves'); farm.hidden = true; moves.hidden = false; if (which) tab = which; else if (G.incoming().length) tab = 'inc'; mfresh(true); },
    get open() { return !farm.hidden || !moves.hidden; }
  };
})();
