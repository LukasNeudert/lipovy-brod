/* Small villages: a painted landscape with eight plots; the player picks what stands on each one.
   A full-screen layer like the region map; the rules live in engine.js, this file only draws and sends taps. */
(() => {
  'use strict';
  const V = window.VillageGame, D = window.VillageData;
  if (!V) return;
  const { G, t, num, icon, clock, dur, toast } = V, HB = D.HAM.B, W = 1536, H = 1024;
  /* the middle of every plot in each landscape, in picture pixels (1536 x 1024): upper row, then lower row, west to east */
  const PLOTS = {
    plain: [[307, 276], [614, 269], [922, 269], [1221, 276], [238, 603], [576, 611], [960, 611], [1298, 603]],
    forest: [[346, 257], [622, 257], [910, 257], [1187, 257], [292, 603], [614, 611], [922, 611], [1236, 603]],
    coast: [[307, 146], [614, 146], [922, 146], [1221, 146], [288, 430], [614, 434], [922, 434], [1236, 430]],
    rock: [[346, 257], [607, 257], [902, 257], [1160, 257], [292, 576], [607, 584], [914, 584], [1210, 576]],
    desert: [[318, 270], [610, 270], [928, 270], [1224, 270], [271, 602], [594, 602], [949, 604], [1269, 603]],
    snow: [[292, 295], [588, 292], [952, 294], [1244, 295], [221, 611], [568, 611], [972, 611], [1314, 611]],
    tropic: [[366, 229], [624, 229], [910, 231], [1176, 229], [329, 546], [610, 546], [921, 546], [1197, 546]],
    river: [[295, 295], [601, 295], [933, 296], [1243, 296], [231, 634], [585, 634], [954, 634], [1307, 634]]
  };
  const WALL = -1;   // `sel` when the walls' panel is open (and the "plot" the engine raises them on)
  let id = null, sel = null, scale = 1, zoom = 1, panX = 0, panY = 0, drag = null, pinch = 0, sig = '', back = false, backPan = false;
  const qty = {}, touches = new Map();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const snd = n => window.VillageSound && window.VillageSound.play(n);
  /* The sprites stand on a patch of ground: grass for most landscapes, snow and sand for the two where grass looks pasted on
     (art/ham/b-snow, art/ham/b-sand, same file names). A picture missing there falls back to the grass one (`back`). */
  const CLIM = { snow: 'b-snow', desert: 'b-sand' };
  const pic = (b, tier, land) => 'art/ham/' + (CLIM[land] || 'b') + '/' + b + '-' + tier + '.webp' + V.ARTV;
  const img = (b, tier, land, cls) => '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + pic(b, tier, land) + '"' + (CLIM[land] ? ' data-back="' + pic(b, tier) + '"' : '') + ' alt="" draggable="false">';

  const root = document.createElement('div');
  root.id = 'ham'; root.hidden = true;
  root.innerHTML = '<div id="hmap"><img id="hbg" alt="" draggable="false"><img id="hfade" alt="" draggable="false"><div id="hslots"></div></div><div id="hhead"></div><button id="hback" data-hclose></button><aside id="hpanel" hidden></aside>';
  document.body.appendChild(root);
  const $ = x => document.getElementById(x);

  function fit() {
    const vw = root.clientWidth, vh = root.clientHeight, base = Math.max(vw / W, vh / H);
    scale = base * zoom;
    $('hmap').style.width = W * scale + 'px'; $('hmap').style.height = H * scale + 'px';
    move(0, 0);
    paint(false);
  }
  /* The painting under the plots: the landscape, or the same landscape with the walls of the village's tier around it
     (art/ham/<land>-wall<1|2|3>.jpg, tier by D.HAM.B.hwall.tiers). Always preloaded before it is shown, so nothing flashes:
     the normal picture first, the double-resolution one once the view is close enough. A walled picture that is missing or
     fails falls back to the plain landscape (remembered in `missing`). When the walls cross into a new tier (or the
     village gets a new look) the new painting fades in over the old one. */
  const missing = new Set();
  let bgWant = '', bgBase = '', bgRes = 0, bgSharp = '', bgNow = '', fadeT = 0;   // bgNow: what #hbg shows, or will once a fade ends
  const bgUrl = (base, big) => 'art/ham/' + base + (big ? '-2x' : '') + '.jpg' + V.ARTV;
  function fetchBg(bases, big, done) {
    const base = bases[0]; if (!base) return;
    const url = bgUrl(base, big); if (missing.has(url)) { fetchBg(bases.slice(1), big, done); return; }
    const im = new Image();
    im.onload = () => done(url, base);
    im.onerror = () => { missing.add(url); fetchBg(bases.slice(1), big, done); };
    im.src = url;
  }
  function putBg(url, fade) {
    const bg = $('hbg'), fd = $('hfade'); clearTimeout(fadeT); fadeT = 0; bgNow = url;
    if (!fade || !bg.getAttribute('src')) { bg.src = url; fd.classList.remove('in'); return; }
    fd.classList.remove('in'); fd.src = url; void fd.offsetWidth; fd.classList.add('in');   // the new painting fades in on top
    fadeT = setTimeout(() => { fadeT = 0; bg.src = bgNow; const off = () => fd.classList.remove('in'); (bg.decode ? bg.decode().then(off, off) : off()); }, 650);
  }
  function paint(fade) {
    const v = id && G.hamView(id); if (!v || root.hidden) return;
    const land = v.h.land, tier = v.walls.tier, want = land + ':' + tier, big = scale * (window.devicePixelRatio || 1) > 1.15;
    if (want !== bgWant) {
      bgWant = want; bgRes = 0; bgSharp = '';
      fetchBg((tier ? [land + '-wall' + tier] : []).concat(land), false, (url, base) => { if (bgWant !== want || root.hidden) return; putBg(url, fade); bgBase = base; bgRes = 1; paint(false); });
      return;
    }
    if (big && bgRes === 1 && bgSharp !== bgBase) {   // close up: the double-resolution painting of what is shown
      const base = bgSharp = bgBase;
      fetchBg([base], true, url => { if (bgWant !== want || bgBase !== base || root.hidden) return; bgNow = url; if (!fadeT) $('hbg').src = url; bgRes = 2; });
    }
  }
  function move(dx, dy) {
    const vw = root.clientWidth, vh = root.clientHeight;
    panX = Math.min(0, Math.max(vw - W * scale, panX + dx)); panY = Math.min(0, Math.max(vh - H * scale, panY + dy));
    $('hmap').style.transform = 'translate(' + panX + 'px,' + panY + 'px)';
  }
  function zoomAt(f, cx, cy) {
    const next = Math.min(2.6, Math.max(1, zoom * f)); if (next === zoom) return;
    const k = next / zoom, mx = cx - panX, my = cy - panY; zoom = next; panX = cx - mx * k; panY = cy - my * k; fit();
  }

  function drawSlots() {
    const v = G.hamView(id), now = Date.now(), P = PLOTS[v.h.land] || PLOTS.plain;
    let html = '';
    v.slots.forEach((x, i) => {
      const p = P[i], job = v.job && v.job.slot === i ? v.job : null, st = 'left:' + (p[0] / W * 100) + '%;top:' + (p[1] / H * 100) + '%;z-index:' + Math.round(p[1]);
      const work = job ? '<span class="hwork">' + icon('hammer') + '<span data-until="' + job.endAt + '">' + clock(job.endAt - now) + '</span></span>' : '';
      if (x) html += '<button class="hb' + (sel === i ? ' on' : '') + (job ? ' work' : '') + '" data-hslot="' + i + '" style="' + st + '">' + img(x.b, x.tier, v.h.land) + '<span class="hchip">' + t(x.b) + ' <em>' + x.lv + '</em>' + (x.train.length ? ' <i>⚔ ' + x.train.length + '</i>' : '') + '</span>' + work + '</button>';
      else html += '<button class="hb free' + (sel === i ? ' on' : '') + '" data-hslot="' + i + '" style="' + st + '">' + (job ? '<span class="hchip">' + t(job.b) + '</span>' + work : '<span class="hchip">+ ' + t('hamFree') + '</span>') + '</button>';
    });
    $('hslots').innerHTML = html;
    const built = v.slots.filter(Boolean).length;
    const men = Object.values(v.army).reduce((a, b) => a + b, 0), inc = G.incomingAt(id)[0];
    $('hhead').innerHTML = '<b>' + esc(v.h.name) + '</b><span>' + t('land_' + v.h.land) + ' · ' + built + ' / ' + D.HAM.slots + ' ' + t('hamSlots') + '</span>' + (v.tb ? '<span class="htb" title="' + t('tbHow') + '">' + V.tbHtml(v.tb) + '</span>' : '') +
      '<span>⚔ ' + num(men) + ' · ' + t('armyDef') + ' ' + num(G.defenceAt(id)) + (v.loy < 100 ? ' · <i class="bad">' + t('loyalty') + ' ' + v.loy + '</i>' : '') + '</span>' +
      wallBtn(v, now) +
      (inc ? '<span class="bad">' + t(inc.noble ? 'incNoble' : 'incRaid') + ' · <i data-until="' + inc.at + '">' + clock(inc.at - now) + '</i></span>' : '') +
      (v.job ? '<span class="hjob">' + icon('hammer') + t(v.job.b) + ' ' + v.job.to + ' · <i data-until="' + v.job.endAt + '">' + clock(v.job.endAt - now) + '</i>' + (v.queue.length ? ' · ' + t('queueMore', { n: v.queue.length }) : '') + '</span>' : '') +
      '<div class="hacts"><button class="mini" data-realm>' + t('pan') + '</button><button class="mini" data-hrename>' + t('hamRename') + (G.hamRenamePrice(id) ? ' ' + V.coin(G.hamRenamePrice(id)) : '') + '</button><button class="mini" data-look="' + id + '">' + t('hamLook') + '</button><button class="mini" data-rsend="' + id + '">' + t('sendRes') + '</button><button class="mini" data-rsend data-rto="' + id + '">' + t('bringT') + '</button><button class="mini" data-rmove="' + id + '">' + t('moveArmy') + '</button>' + (inc ? '<button class="mini alarm" data-hhelp>' + t('findHelp') + '</button>' : '') + '</div>';
    $('hback').textContent = t(backPan ? 'backPan' : back ? 'backMap' : 'backHome');
  }
  /* the walls ring the whole village: their own button in the header (level, a hammer while they are being raised) */
  function wallBtn(v, now) {
    const w = v.walls, job = v.job && v.job.slot === WALL ? v.job : null, waits = v.queue.some(q => q.slot === WALL);
    return '<button class="hwallb' + (sel === WALL ? ' on' : '') + (w.lv ? '' : ' none') + '" data-hwall><img src="art/ui/m-fort.webp' + V.ARTV + '" alt=""><strong>' + t('wallBtn') + '</strong><em>' + (w.lv ? t('level') + ' ' + w.lv : t('wallNone')) + '</em>' +
      (job ? '<span class="hwork">' + icon('hammer') + '<span data-until="' + job.endAt + '">' + clock(job.endAt - now) + '</span></span>' : waits ? '<span class="hwork">' + icon('hammer') + '</span>' : w.next && !w.lv ? '<i>+</i>' : '') + '</button>';
  }
  const costLine = c => '<div class="cost">' + V.costRow(c, G.state) + '</div>';
  /* under a cost this village cannot pay: what is short, and the button that fetches it from the nearest settlements */
  const lack = (cost, n = 1) => { const res = G.hamView(id).res, need = {}; for (const k of Object.keys(cost)) if (res[k] < cost[k] * n) need[k] = Math.ceil(cost[k] * n - res[k]); const c = { why: 'lacking', at: id, need }; return Object.keys(need).length ? '<p class="why">' + V.lackText(c) + '</p>' + V.bringBtn(c) : ''; };
  function unitCard(i, x, u) {
    const U = Object.assign({}, D.UNITS[u], { cost: G.unitCost(u) }), max = G.hamMaxRecruit(id, i, u), need = G.hamNeed(x.b, u), locked = x.lv < need, key = i + u;
    const n = qty[key] = Math.max(1, Math.min(qty[key] || 1, Math.max(1, max))), secs = G.hamUnitSecs(u, x.lv);
    return '<div class="ucard' + (locked ? ' locked' : '') + '">' + V.uimg(u) + '<div class="uinfo"><b>' + t('u_' + u) + ' <em>×' + G.state.army[u] + '</em></b><span>' + V.unitStats(u) + '</span>' +
      '<span>' + Object.keys(U.cost).map(r => icon(r) + U.cost[r]).join(' ') + ' · ◷ ' + dur(secs) + '</span></div>' +
      (locked ? '<p class="why">' + t('needLevelB', { n: need }) + '</p>' :
        '<div class="uqty"><button class="step" data-hq="' + key + ':-1">−</button><input class="cnt" type="number" inputmode="numeric" min="1" max="' + Math.max(1, max) + '" value="' + n + '" data-hqin="' + key + '"><button class="step" data-hq="' + key + ':1">+</button>' +
        '<button class="step wide" data-hqmax="' + key + ':' + max + '">' + t('maxBtn') + ' ' + max + '</button></div>' +
        '<button class="mini rec" data-hrec="' + u + '"' + (max >= n ? '' : ' disabled') + '><b>' + t(U.ship ? 'buildShip' : 'recruit') + ' ' + n + '×</b><small>' + Object.keys(U.cost).map(r => icon(r) + num(U.cost[r] * n)).join(' ') + ' · ◷ ' + dur(secs * n) + '</small></button>' + lack(U.cost, n)) + '</div>';
  }
  function drawPanel() {
    const el = $('hpanel');
    if (sel === null) { el.hidden = true; return; }
    const v = G.hamView(id), x = v.slots[sel], now = Date.now(), job = v.job, mine = job && job.slot === sel, full = !!job && v.queue.length >= v.queueMax - 1, waits = v.queue.find(q => q.slot === sel);   // full: no room left in the village's queue
    const prog = j => '<div class="prog"><i data-from="' + j.startAt + '" data-to="' + j.endAt + '"></i><b>' + t(j.b) + ' · ' + t('level') + ' ' + j.to + ' · <span data-until="' + j.endAt + '">' + clock(j.endAt - now) + '</span></b></div>';
    let html = '<button class="x" data-hshut aria-label="close">✕</button>';
    if (sel === WALL) {
      const w = v.walls, mineW = job && job.slot === WALL, look = n => t('wallT' + n);
      html += '<h2>' + t('hwall') + '</h2><p class="tags"><span class="cat">' + esc(v.h.name) + '</span><span>' + t('level') + ' ' + w.lv + ' · ' + t('upTo') + ' ' + w.max + '</span></p><p class="desc">' + t('hd_hwall') + '</p><p class="desc more">' + t('wallRing') + '</p>' +
        '<div class="stats"><div class="stat"><span>' + icon('stone') + t('wallBonus') + '</span><b>+' + w.bonus + ' %</b></div><div class="stat"><span>' + t('wallMilitia') + '</span><b>' + num(w.militia) + '</b></div><div class="stat"><span>' + t('wallNow') + '</span><b>' + num(w.def) + '</b></div><div class="stat"><span>' + t('wallLookNow') + '</span><b>' + look(w.tier) + '</b></div></div>' +
        (w.nextTier ? '<p class="desc more">' + t('wallLookAt', { n: w.nextTier, w: look(w.tier + 1) }) + '</p>' : '');
      if (mineW) html += prog(job);
      if (w.next) {
        const n = w.next, big = Object.keys(n.cost).some(k => n.cost[k] > v.cap), ok = !full && !big && Object.keys(n.cost).every(k => v.res[k] >= n.cost[k]);
        html += '<h3><span>' + t('wallNext', { n: n.to }) + '</span></h3><p class="desc">' + t('wallNextB', { b: n.bonus, m: num(n.militia), d: num(n.def) }) + (n.tier > G.wallTier(n.to - 1) ? ' · ' + look(n.tier) : '') + '</p>' +
          '<h3><span>' + t('costUp') + '</span></h3>' + costLine(n.cost) + '<p class="time">◷ ' + dur(n.secs) + '</p><button class="go' + (job ? ' two' : '') + '" data-hwup' + (ok ? '' : ' disabled') + '>' + (job ? t('queueAdd') + ' · ' + t('queueLv', { n: n.to }) : (w.plan ? t('hamUp') : t('wallBuild')) + ' → ' + n.to) + '</button>' +
          (big ? '<p class="why">' + t('hamNeedStore') + '</p>' : full ? '<p class="why">' + t(v.queueMax > 2 ? 'queueFullV' : 'queueFull', { n: v.queueMax, m: G.econ.vipQueue }) + '</p>' + (v.queueMax > 2 ? '' : '<button class="mini wide vipb" data-vip>' + icon('vip') + ' ' + t('vip') + '</button>') : lack(n.cost));
      }
      html += V.queueHtml(id);
      const top = el.scrollTop; el.innerHTML = html; el.hidden = false; el.scrollTop = top; return;
    }
    if (!x) {
      html += '<h2>' + t(mine ? job.b : waits ? waits.b : 'hamPick') + '</h2>';
      if (mine) html += prog(job);
      else if (waits) html += '<p class="desc">' + t('queueWait') + '</p>';
      else {
        if (full) html += '<p class="why">' + t(v.queueMax > 2 ? 'queueFullV' : 'queueFull', { n: v.queueMax, m: G.econ.vipQueue }) + '</p>';
        for (const o of v.options) {
          const ok = !full && Object.keys(o.cost).every(k => v.res[k] >= o.cost[k]);
          html += '<div class="ucard hopt">' + img(o.b, 1, v.h.land, 'uimg') + '<div class="uinfo"><b>' + t(o.b) + '</b><span>' + t('hd_' + o.b) + '</span><span>' + Object.keys(o.cost).map(r => '<i class="' + (v.res[r] < o.cost[r] ? 'bad' : '') + '">' + icon(r) + num(o.cost[r]) + '</i>').join(' ') + ' · ◷ ' + dur(o.secs) + '</span></div>' +
            '<button class="mini rec" data-hbuild="' + o.b + '"' + (ok ? '' : ' disabled') + '><b>' + t(job ? 'queueAdd' : 'hamBuildB') + '</b></button>' + (full ? '' : lack(o.cost)) + '</div>';
        }
      }
    } else {
      const B = HB[x.b];
      html += '<h2>' + t(x.b) + '</h2><p class="tags"><span class="cat">' + esc(v.h.name) + '</span><span>' + t('level') + ' ' + x.lv + ' · ' + t('upTo') + ' ' + D.HAM.max + '</span></p><p class="desc">' + t('hd_' + x.b) + '</p>';
      const land = k => v.tb && v.tb[k] ? '<p class="desc more">' + t('tbIn', { n: (v.tb[k] > 0 ? '+' : '−') + Math.abs(Math.round(v.tb[k] * 100)) }) + '</p>' : '';   // the figures already hold what the land gives
      if (B.makes) html += '<div class="stats"><div class="stat"><span>' + icon(B.makes) + ' ' + t('perHour') + '</span><b>' + num(x.out) + (x.next ? ' → ' + num(x.outNext) : '') + '</b></div></div>' + land(B.makes);
      if (x.feeds) html += '<div class="stats"><div class="stat"><span>' + icon('food') + ' ' + t('feeds') + '</span><b>' + num(x.feeds) + '</b></div>' + (x.cart ? '<div class="stat"><span>' + icon('speed') + ' ' + t('fx_cartFast') + '</span><b>+' + x.cart + ' %</b></div>' : '') + '</div>' + land('food');
      if (x.b === 'hstore') html += '<div class="stats"><div class="stat"><span>' + icon('wood') + t('storage') + '</span><b>' + num(v.cap) + '</b></div><div class="stat"><span>' + icon('stone') + t('fx_hide') + '</span><b>' + num(v.hidden) + '</b></div></div>';
      if (mine) html += prog(job);
      if (x.next) {   // with a construction running the next level goes into the queue
        const big = Object.keys(x.next.cost).some(k => x.next.cost[k] > v.cap), ok = !full && !big && Object.keys(x.next.cost).every(k => v.res[k] >= x.next.cost[k]);
        html += '<h3><span>' + t('costUp') + '</span></h3>' + costLine(x.next.cost) + '<p class="time">◷ ' + dur(x.next.secs) + '</p><button class="go' + (job ? ' two' : '') + '" data-hup' + (ok ? '' : ' disabled') + '>' + (job ? t('queueAdd') + ' · ' + t('queueLv', { n: x.next.to }) : t('hamUp') + ' → ' + x.next.to) + '</button>' +
          (big ? '<p class="why">' + t('hamNeedStore') + '</p>' : full ? '<p class="why">' + t(v.queueMax > 2 ? 'queueFullV' : 'queueFull', { n: v.queueMax, m: G.econ.vipQueue }) + '</p>' + (v.queueMax > 2 ? '' : '<button class="mini wide vipb" data-vip>' + icon('vip') + ' ' + t('vip') + '</button>') : lack(x.next.cost));
      }
      if (B.trains) {
        html += '<h3><span>' + t('units') + '</span></h3>' + B.trains.map(u => unitCard(sel, x, u)).join('');
        if (x.train.length) {
          const by = {}; for (const q of x.train) by[q.type] = (by[q.type] || 0) + 1;
          const last = x.train[x.train.length - 1];
          html += '<h3><span>' + t('training') + '</span></h3><p class="desc">' + Object.keys(by).map(u => by[u] + '× ' + t('u_' + u)).join(', ') + ' · ' + t('allIn') + ' <span data-until="' + last.endAt + '">' + clock(last.endAt - now) + '</span></p><div class="finrow">' + V.finBtn('train', id, sel) + '</div>';
        }
      }
      html += V.queueHtml(id) + '<button class="mini wide raze" data-hraze>' + t('hamRaze') + '</button>';
    }
    if (!x) html += V.queueHtml(id);
    const top = el.scrollTop; el.innerHTML = html; el.hidden = false; el.scrollTop = top;
  }
  const sign = () => { const v = G.hamView(id), s = G.state; return v ? JSON.stringify([v.h.slots, v.walls.lv, v.walls.def, v.job && v.job.endAt, v.queue, v.queueMax, v.h.land, v.h.name, G.duc, G.finishInfo('build', id).price, G.finishInfo('build', id).free, sel !== null && v.slots[sel] && v.slots[sel].train.length ? G.finishInfo('train', id, sel).price : 0, sel, Math.floor(v.res.wood / 50), Math.floor(v.res.stone / 50), Math.floor(v.res.silver / 50), Math.floor(s.people), v.army, v.loy, v.tb, G.incomingAt(id).length, G.places().length]) : ''; };
  function refresh(force) {
    if (root.hidden) return;
    if (!G.hamView(id)) { close(); return; }
    const now = sign();
    if (force || now !== sig) { sig = now; drawSlots(); drawPanel(); paint(true); }
    const time = Date.now();
    for (const e of root.querySelectorAll('[data-until]')) e.textContent = clock(Number(e.dataset.until) - time);
    for (const e of root.querySelectorAll('.prog i')) { const a = Number(e.dataset.from), b = Number(e.dataset.to); e.style.width = Math.max(0, Math.min(100, (time - a) / (b - a) * 100)) + '%'; }
  }
  function close() { root.hidden = true; id = null; sel = null; G.focus(V.TOWN); if (backPan && window.VillagePan) window.VillagePan.open(); else if (back && window.VillageRegion) window.VillageRegion.open(); V.render(); }   // the stock on screen is the settlement's underneath again

  const spread = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  root.addEventListener('pointerdown', e => {
    if (e.target.closest('#hpanel')) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { pinch = spread().d; if (drag) drag.moved = 99; } else drag = { x: e.clientX, y: e.clientY, moved: 0 };
  });
  window.addEventListener('pointermove', e => {
    if (root.hidden) return;
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2 && pinch) { const s = spread(); zoomAt(s.d / pinch, s.x, s.y); pinch = s.d; return; }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    if (drag.moved > 6) move(dx, dy);
  });
  const lift = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = 0; setTimeout(() => { if (!touches.size) drag = null; }, 0); };
  window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift);
  root.addEventListener('wheel', e => { if (e.target.closest('#hpanel')) return; e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
  root.addEventListener('input', e => { const k = e.target.dataset.hqin; if (k) qty[k] = Math.max(1, Math.floor(Number(e.target.value) || 1)); });
  root.addEventListener('change', e => { if (e.target.dataset.hqin) drawPanel(); });
  root.addEventListener('click', e => {
    if (drag && drag.moved > 6) return;
    const el = e.target.closest('[data-hslot],[data-hwall],[data-hwup],[data-hclose],[data-hshut],[data-hbuild],[data-hup],[data-hraze],[data-hq],[data-hqmax],[data-hrec],[data-hrename],[data-hhelp]');
    if (!el) { if (!e.target.closest('#hpanel') && sel !== null) { sel = null; refresh(true); } return; }
    const d = el.dataset, say = r => { if (!r.ok) toast(t(r.why, r)); return r.ok; };
    if ('hclose' in d) { close(); return; }
    if ('hhelp' in d) { const x = G.incomingAt(id)[0]; if (x && window.VillageRealm) window.VillageRealm.support(x); return; }
    if ('hshut' in d) sel = null;
    else if (d.hslot !== undefined) sel = Number(d.hslot);
    else if ('hwall' in d) sel = sel === WALL ? null : WALL;
    else if ('hwup' in d) { const r = G.hamBuild(id, WALL, 'hwall'); if (say(r)) { snd('build'); if (r.queued) toast(t('queued')); } }
    else if (d.hbuild || 'hup' in d) { const r = G.hamBuild(id, sel, d.hbuild); if (say(r)) { snd('build'); if (r.queued) toast(t('queued')); } }
    else if ('hraze' in d) { const at = sel; V.ask(t('hamRazeSure'), () => { say(G.hamRaze(id, at)); V.render(); refresh(true); }, { title: t('hamRaze'), yes: t('hamRaze'), danger: true }); return; }
    else if (d.hq) { const [k, s] = d.hq.split(':'); qty[k] = Math.max(1, (qty[k] || 1) + Number(s)); }
    else if (d.hqmax) { const [k, m] = d.hqmax.split(':'); qty[k] = Math.max(1, Number(m)); }
    else if (d.hrec) { const r = G.hamRecruit(id, sel, d.hrec, qty[sel + d.hrec] || 1); if (say(r)) { toast(t('recruit') + ' ' + r.n + '× ' + t('u_' + d.hrec)); snd('drum'); } }
    else if ('hrename' in d) { const was = G.hamView(id).h.name; V.ask('', n => { if (n && n.trim() && n.trim() !== was) say(G.hamRename(id, n)); V.render(); refresh(true); }, { title: t('hamRename'), input: was }); return; }
    V.render(); refresh(true);
  });
  root.addEventListener('error', e => { const el = e.target, alt = el.dataset && el.dataset.back; if (alt) { delete el.dataset.back; el.src = alt; } }, true);   // no snow/sand picture: the grass one
  window.addEventListener('resize', () => { if (!root.hidden) fit(); });
  setInterval(() => { if (!root.hidden && !document.hidden) refresh(); }, 500);

  const api = window.VillageHam = {
    open(hid, fromPan) {
      const v = G.hamView(hid); if (!v) return;
      backPan = !!fromPan;   // entered from the Panství screen: return there afterwards
      const region = document.getElementById('region');
      back = !!region && !region.hidden; if (back) region.hidden = true;   // return to the map afterwards
      id = hid; sel = null; G.focus(hid); V.render(); zoom = innerHeight > innerWidth ? 1 : 1.25; panX = panY = 0;
      if (bgWant !== v.h.land + ':' + v.walls.tier) { bgWant = bgBase = bgSharp = ''; bgRes = 0; clearTimeout(fadeT); fadeT = 0; $('hfade').classList.remove('in'); $('hbg').removeAttribute('src'); }   // another village: no old painting while the new one loads
      root.hidden = false; fit();
      panX = (root.clientWidth - W * scale) / 2; panY = (root.clientHeight - H * scale) / 2; move(0, 0);
      refresh(true);
    },
    list: () => window.VillagePan && window.VillagePan.open(), refresh: () => refresh(true),
    /* the village got a new look: swap the painting under the plots */
    reload() { if (!id || !G.hamView(id)) return; fit(); refresh(true); }   // paint() sees the new land and fades it in
  };
})();
