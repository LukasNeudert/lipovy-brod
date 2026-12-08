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
    rock: [[346, 257], [607, 257], [902, 257], [1160, 257], [292, 576], [607, 584], [914, 584], [1210, 576]]
  };
  let id = null, sel = null, scale = 1, zoom = 1, panX = 0, panY = 0, drag = null, pinch = 0, sig = '', sharp = '', back = false;
  const qty = {}, touches = new Map();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const snd = n => window.VillageSound && window.VillageSound.play(n);
  const pic = (b, tier) => 'art/ham/b/' + b + '-' + tier + '.png' + V.ARTV;

  const root = document.createElement('div');
  root.id = 'ham'; root.hidden = true;
  root.innerHTML = '<div id="hmap"><img id="hbg" alt="" draggable="false"><div id="hslots"></div></div><div id="hhead"></div><button id="hback" data-hclose></button><aside id="hpanel" hidden></aside>';
  document.body.appendChild(root);
  const $ = x => document.getElementById(x);

  function fit() {
    const vw = root.clientWidth, vh = root.clientHeight, base = Math.max(vw / W, vh / H);
    scale = base * zoom;
    $('hmap').style.width = W * scale + 'px'; $('hmap').style.height = H * scale + 'px';
    move(0, 0);
    const h = id && G.hamView(id);   // close up: swap in the double-resolution painting
    if (h && scale * (window.devicePixelRatio || 1) > 1.15 && sharp !== h.h.land) { sharp = h.h.land; const im = new Image(), land = sharp; im.onload = () => { if (sharp === land && !root.hidden) $('hbg').src = im.src; }; im.src = 'art/ham/' + land + '-2x.jpg' + V.ARTV; }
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
      if (x) html += '<button class="hb' + (sel === i ? ' on' : '') + (job ? ' work' : '') + '" data-hslot="' + i + '" style="' + st + '"><img src="' + pic(x.b, x.tier) + '" alt="" draggable="false"><span class="hchip">' + t(x.b) + ' <em>' + x.lv + '</em>' + (x.train.length ? ' <i>⚔ ' + x.train.length + '</i>' : '') + '</span>' + work + '</button>';
      else html += '<button class="hb free' + (sel === i ? ' on' : '') + '" data-hslot="' + i + '" style="' + st + '">' + (job ? '<span class="hchip">' + t(job.b) + '</span>' + work : '<span class="hchip">+ ' + t('hamFree') + '</span>') + '</button>';
    });
    $('hslots').innerHTML = html;
    const built = v.slots.filter(Boolean).length;
    const men = Object.values(v.army).reduce((a, b) => a + b, 0), inc = G.incomingAt(id)[0];
    $('hhead').innerHTML = '<b>' + esc(v.h.name) + '</b><span>' + t('land_' + v.h.land) + ' · ' + built + ' / ' + D.HAM.slots + ' ' + t('hamSlots') + '</span>' +
      '<span>⚔ ' + num(men) + ' · ' + t('armyDef') + ' ' + num(G.defenceAt(id)) + (v.wall ? ' · ' + t('wall') + ' ' + v.wall : '') + (v.loy < 100 ? ' · <i class="bad">' + t('loyalty') + ' ' + v.loy + '</i>' : '') + '</span>' +
      (inc ? '<span class="bad">' + t(inc.noble ? 'incNoble' : 'incRaid') + ' · <i data-until="' + inc.at + '">' + clock(inc.at - now) + '</i></span>' : '') +
      '<div class="hacts"><button class="mini" data-hrename>' + t('hamRename') + '</button><button class="mini" data-rsend="' + id + '">' + t('sendRes') + '</button><button class="mini" data-rsend data-rto="' + id + '">' + t('bringT') + '</button><button class="mini" data-rmove="' + id + '">' + t('moveArmy') + '</button>' + (inc ? '<button class="mini alarm" data-hhelp>' + t('findHelp') + '</button>' : '') + '</div>';
    $('hback').textContent = t(back ? 'backMap' : 'backHome');
  }
  const costLine = c => '<div class="cost">' + V.costRow(c, G.state) + '</div>';
  /* under a cost this village cannot pay: what is short, and the button that fetches it from the nearest settlements */
  const lack = (cost, n = 1) => { const res = G.hamView(id).res, need = {}; for (const k of Object.keys(cost)) if (res[k] < cost[k] * n) need[k] = Math.ceil(cost[k] * n - res[k]); const c = { why: 'lacking', at: id, need }; return Object.keys(need).length ? '<p class="why">' + V.lackText(c) + '</p>' + V.bringBtn(c) : ''; };
  function unitCard(i, x, u) {
    const U = D.UNITS[u], max = G.hamMaxRecruit(id, i, u), locked = x.lv < U.need, key = i + u;
    const n = qty[key] = Math.max(1, Math.min(qty[key] || 1, Math.max(1, max))), secs = G.hamUnitSecs(u, x.lv);
    return '<div class="ucard' + (locked ? ' locked' : '') + '">' + V.uimg(u) + '<div class="uinfo"><b>' + t('u_' + u) + ' <em>×' + G.state.army[u] + '</em></b><span>' + V.unitStats(u) + '</span>' +
      '<span>' + Object.keys(U.cost).map(r => icon(r) + U.cost[r]).join(' ') + ' · ◷ ' + dur(secs) + '</span></div>' +
      (locked ? '<p class="why">' + t('needLevelB', { n: U.need }) + '</p>' :
        '<div class="uqty"><button class="step" data-hq="' + key + ':-1">−</button><input class="cnt" type="number" inputmode="numeric" min="1" max="' + Math.max(1, max) + '" value="' + n + '" data-hqin="' + key + '"><button class="step" data-hq="' + key + ':1">+</button>' +
        '<button class="step wide" data-hqmax="' + key + ':' + max + '">' + t('maxBtn') + ' ' + max + '</button></div>' +
        '<button class="mini rec" data-hrec="' + u + '"' + (max >= n ? '' : ' disabled') + '><b>' + t('recruit') + ' ' + n + '×</b><small>' + Object.keys(U.cost).map(r => icon(r) + num(U.cost[r] * n)).join(' ') + ' · ◷ ' + dur(secs * n) + '</small></button>' + lack(U.cost, n)) + '</div>';
  }
  function drawPanel() {
    const el = $('hpanel');
    if (sel === null) { el.hidden = true; return; }
    const v = G.hamView(id), x = v.slots[sel], now = Date.now(), job = v.job, mine = job && job.slot === sel;
    const prog = j => '<div class="prog"><i data-from="' + j.startAt + '" data-to="' + j.endAt + '"></i><b>' + t(j.b) + ' · ' + t('level') + ' ' + j.to + ' · <span data-until="' + j.endAt + '">' + clock(j.endAt - now) + '</span></b></div>';
    let html = '<button class="x" data-hshut aria-label="close">✕</button>';
    if (!x) {
      html += '<h2>' + t(mine ? job.b : 'hamPick') + '</h2>';
      if (mine) html += prog(job);
      else {
        if (job) html += '<p class="why">' + t('hamBusy') + ' · <span data-until="' + job.endAt + '">' + clock(job.endAt - now) + '</span></p>';
        for (const o of v.options) {
          const ok = !job && Object.keys(o.cost).every(k => v.res[k] >= o.cost[k]);
          html += '<div class="ucard hopt"><img class="uimg" src="' + pic(o.b, 1) + '" alt=""><div class="uinfo"><b>' + t(o.b) + '</b><span>' + t('hd_' + o.b) + '</span><span>' + Object.keys(o.cost).map(r => '<i class="' + (v.res[r] < o.cost[r] ? 'bad' : '') + '">' + icon(r) + num(o.cost[r]) + '</i>').join(' ') + ' · ◷ ' + dur(o.secs) + '</span></div>' +
            '<button class="mini rec" data-hbuild="' + o.b + '"' + (ok ? '' : ' disabled') + '><b>' + t('hamBuildB') + '</b></button>' + (job ? '' : lack(o.cost)) + '</div>';
        }
      }
    } else {
      const B = HB[x.b];
      html += '<h2>' + t(x.b) + '</h2><p class="tags"><span class="cat">' + esc(v.h.name) + '</span><span>' + t('level') + ' ' + x.lv + ' · ' + t('upTo') + ' ' + D.HAM.max + '</span></p><p class="desc">' + t('hd_' + x.b) + '</p>';
      if (B.makes) html += '<div class="stats"><div class="stat"><span>' + icon(B.makes) + ' ' + t('perHour') + '</span><b>' + num(x.out) + (x.next ? ' → ' + num(x.outNext) : '') + '</b></div></div>';
      if (x.b === 'hstore') html += '<div class="stats"><div class="stat"><span>' + icon('wood') + t('storage') + '</span><b>' + num(v.cap) + '</b></div><div class="stat"><span>' + icon('stone') + t('fx_hide') + '</span><b>' + num(v.hidden) + '</b></div></div>';
      if (x.b === 'hwall') html += '<div class="stats"><div class="stat"><span>' + icon('stone') + t('fx_wall') + '</span><b>+' + 5 * v.wall + ' %</b></div><div class="stat"><span>' + t('armyDef') + '</span><b>' + num(G.defenceAt(id)) + '</b></div></div>';
      if (mine) html += prog(job);
      else if (x.next) {
        const big = Object.keys(x.next.cost).some(k => x.next.cost[k] > v.cap), ok = !job && !big && Object.keys(x.next.cost).every(k => v.res[k] >= x.next.cost[k]);
        html += '<h3><span>' + t('costUp') + '</span></h3>' + costLine(x.next.cost) + '<p class="time">◷ ' + dur(x.next.secs) + '</p><button class="go" data-hup' + (ok ? '' : ' disabled') + '>' + t('hamUp') + ' → ' + (x.lv + 1) + '</button>' + (big ? '<p class="why">' + t('hamNeedStore') + '</p>' : job ? '' : lack(x.next.cost)) +
          (job ? '<p class="why">' + t('hamBusy') + ' · <span data-until="' + job.endAt + '">' + clock(job.endAt - now) + '</span></p>' : '');
      }
      if (B.trains) {
        html += '<h3><span>' + t('units') + '</span></h3>' + B.trains.map(u => unitCard(sel, x, u)).join('');
        if (x.train.length) {
          const by = {}; for (const q of x.train) by[q.type] = (by[q.type] || 0) + 1;
          const last = x.train[x.train.length - 1];
          html += '<h3><span>' + t('training') + '</span></h3><p class="desc">' + Object.keys(by).map(u => by[u] + '× ' + t('u_' + u)).join(', ') + ' · ' + t('allIn') + ' <span data-until="' + last.endAt + '">' + clock(last.endAt - now) + '</span></p>';
        }
      }
      html += '<button class="mini wide raze" data-hraze>' + t('hamRaze') + '</button>';
    }
    const top = el.scrollTop; el.innerHTML = html; el.hidden = false; el.scrollTop = top;
  }
  const sign = () => { const v = G.hamView(id), s = G.state; return v ? JSON.stringify([v.h.slots, v.job && v.job.endAt, sel, Math.floor(v.res.wood / 50), Math.floor(v.res.stone / 50), Math.floor(v.res.silver / 50), Math.floor(s.people), v.army, v.loy, G.incomingAt(id).length, G.places().length]) : ''; };
  function refresh(force) {
    if (root.hidden) return;
    if (!G.hamView(id)) { close(); return; }
    const now = sign();
    if (force || now !== sig) { sig = now; drawSlots(); drawPanel(); }
    const time = Date.now();
    for (const e of root.querySelectorAll('[data-until]')) e.textContent = clock(Number(e.dataset.until) - time);
    for (const e of root.querySelectorAll('.prog i')) { const a = Number(e.dataset.from), b = Number(e.dataset.to); e.style.width = Math.max(0, Math.min(100, (time - a) / (b - a) * 100)) + '%'; }
  }
  function close() { root.hidden = true; id = null; sel = null; G.focus(V.TOWN); if (back && window.VillageRegion) window.VillageRegion.open(); V.render(); }   // the stock on screen is the settlement's underneath again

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
    const el = e.target.closest('[data-hslot],[data-hclose],[data-hshut],[data-hbuild],[data-hup],[data-hraze],[data-hq],[data-hqmax],[data-hrec],[data-hrename],[data-hhelp]');
    if (!el) { if (!e.target.closest('#hpanel') && sel !== null) { sel = null; refresh(true); } return; }
    const d = el.dataset, say = r => { if (!r.ok) toast(t(r.why, r)); return r.ok; };
    if ('hclose' in d) { close(); return; }
    if ('hhelp' in d) { const x = G.incomingAt(id)[0]; if (x && window.VillageRealm) window.VillageRealm.support(x); return; }
    if ('hshut' in d) sel = null;
    else if (d.hslot !== undefined) sel = Number(d.hslot);
    else if (d.hbuild) { if (say(G.hamBuild(id, sel, d.hbuild))) snd('build'); }
    else if ('hup' in d) { if (say(G.hamBuild(id, sel))) snd('build'); }
    else if ('hraze' in d) { if (confirm(t('hamRazeSure'))) say(G.hamRaze(id, sel)); }
    else if (d.hq) { const [k, s] = d.hq.split(':'); qty[k] = Math.max(1, (qty[k] || 1) + Number(s)); }
    else if (d.hqmax) { const [k, m] = d.hqmax.split(':'); qty[k] = Math.max(1, Number(m)); }
    else if (d.hrec) { const r = G.hamRecruit(id, sel, d.hrec, qty[sel + d.hrec] || 1); if (say(r)) { toast(t('recruit') + ' ' + r.n + '× ' + t('u_' + d.hrec)); snd('drum'); } }
    else if ('hrename' in d) { const n = prompt(t('hamRename'), G.hamView(id).h.name); if (n) G.hamRename(id, n); }
    V.render(); refresh(true);
  });
  window.addEventListener('resize', () => { if (!root.hidden) fit(); });
  setInterval(() => { if (!root.hidden && !document.hidden) refresh(); }, 500);

  /* the realm on one sheet: every settlement with its stock, its garrison and what it is building, the settlers on the way,
     and the two things one does between settlements: sending goods and moving soldiers */
  function list() {
    const s = G.state, hi = G.hamInfo(), now = Date.now(), all = G.settlements(), many = all.length > 1, nobles = all.reduce((a, p) => a + (p.army.noble || 0), 0);
    const res3 = p => D.RES.map(k => '<i class="' + (p.res[k] >= p.cap ? 'bad' : '') + '">' + icon(k) + V.short(p.res[k]) + '</i>').join(' ');
    const card = (p, img, name, sub, btn) => '<div class="rcard' + (p.incoming.length ? ' hit' : '') + (p.id === G.cur ? ' cur' : '') + '"><div class="unit"><img class="uimg sm" src="' + img + V.ARTV + '" alt=""><div><b>' + name + '</b><span>' + sub + '</span></div>' + btn + '</div>' +
      '<p class="rstock">' + res3(p) + ' <small>/ ' + V.short(p.cap) + '</small></p><p class="rstock"><span>⚔ ' + num(p.men) + (p.hero ? ' · ' + t('hero') : '') + ' · ' + t('armyDef') + ' ' + V.short(p.defence) + '</span>' + (p.training ? '<span>' + t('inTraining') + ' ' + p.training + '</span>' : '') +
      (many ? '<span>' + icon('carry') + p.carts.free + ' / ' + p.carts.all + '</span>' : '') + (p.loy !== null && p.loy < 100 ? '<span class="bad">' + t('loyalty') + ' ' + p.loy + '</span>' : '') + '</p>' +
      (p.job ? '<p class="rstock">' + icon('hammer') + t(p.job.id) + ' ' + p.job.to + ' · <span data-until="' + p.job.endAt + '">' + clock(p.job.endAt - now) + '</span></p>' : '') +
      (p.incoming.length ? '<p class="rstock bad">' + t(p.incoming[0].noble ? 'incNoble' : 'incRaid') + ' · <span data-until="' + p.incoming[0].at + '">' + clock(p.incoming[0].at - now) + '</span> <button class="mini" data-rhelp="' + p.id + '">' + t('findHelp') + '</button></p>' : '') +
      (many ? '<div class="acts2"><button class="mini" data-rsend="' + p.id + '">' + t('sendRes') + '</button><button class="mini" data-rmove="' + p.id + '">' + t('moveArmy') + '</button></div>' : '') + '</div>';
    let html = '<button class="x" data-shut aria-label="close">✕</button><h2>' + t('realm') + '</h2><p class="desc">' + t('hamCount', { n: hi.count, m: hi.max }) + ' · ' + t('u_noble') + ' ×' + nobles + (many ? ' · ' + t('realmHow') : '') + '</p>';
    for (const p of all) {
      if (p.kind === 'ham' && !html.includes('<h3')) html += '<h3><span>' + t('hams') + '</span></h3>';
      if (p.kind === 'home') html += card(p, 'art/ui/m-home.png', t('village'), t('level') + ' ' + p.level, '<button class="mini" data-htown="home">' + t('enterTown') + '</button>');
      else if (p.kind === 'town') html += card(p, 'art/ui/m-site.png', t(D.TOWNS[p.id].name), t('level') + ' ' + p.level, '<button class="mini" data-htown="' + p.id + '">' + t('enterTown') + '</button>');
      else html += card(p, 'art/ham/' + p.land + '-s.jpg', esc(p.name), p.level + ' / ' + D.HAM.slots + ' ' + t('hamSlots'), '<button class="mini" data-hopen="' + p.id + '">' + t('hamEnter') + '</button>');
    }
    if (hi.trips.length && !hi.list.length) html += '<h3><span>' + t('hams') + '</span></h3>';
    for (const tr of hi.trips) html += '<div class="unit"><img class="uimg sm" src="art/ham/' + tr.land + '-s.jpg' + V.ARTV + '" alt=""><div><b>' + t('hamTrip') + '</b><span data-until="' + tr.arriveAt + '">' + clock(tr.arriveAt - now) + '</span></div></div>';
    if (!hi.list.length && !hi.trips.length) html += '<p class="desc">' + t('hamEmpty') + '</p>';
    html += '<button class="go" data-hmap>' + t('openMap') + '</button>';
    $('sheet').innerHTML = html; $('modal').hidden = false;
  }
  document.addEventListener('click', e => { const el = e.target.closest('#sheet [data-rhelp]'); if (!el) return; const x = G.incomingAt(el.dataset.rhelp)[0]; if (x && window.VillageRealm) window.VillageRealm.support(x); });
  document.addEventListener('click', e => {
    const el = e.target.closest('#sheet [data-hopen],#sheet [data-htown],#sheet [data-hmap]'); if (!el) return;
    $('modal').hidden = true;
    if (el.dataset.hopen) api.open(el.dataset.hopen);
    else if (el.dataset.htown) { if (el.dataset.htown !== V.TOWN) V.goTown(el.dataset.htown); }
    else if (window.VillageRegion) window.VillageRegion.open();
  });

  const api = window.VillageHam = {
    open(hid) {
      const v = G.hamView(hid); if (!v) return;
      const region = document.getElementById('region');
      back = !!region && !region.hidden; if (back) region.hidden = true;   // return to the map afterwards
      id = hid; sel = null; G.focus(hid); V.render(); zoom = innerHeight > innerWidth ? 1 : 1.25; panX = panY = 0; sharp = '';
      $('hbg').src = 'art/ham/' + v.h.land + '.jpg' + V.ARTV;
      root.hidden = false; fit();
      panX = (root.clientWidth - W * scale) / 2; panY = (root.clientHeight - H * scale) / 2; move(0, 0);
      refresh(true);
    },
    list, refresh: () => refresh(true)
  };
})();
