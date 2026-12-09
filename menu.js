/* The main menu and what hangs off it: profile, messages, inventory, tribe, ranking, settings.
   Only screens here; every rule lives in engine.js. Opened with the Menu button (the old "Buildings" button). */
(() => {
  'use strict';
  const V = window.VillageGame, D = window.VillageData;
  if (!V) return;
  const { G, t, num, icon, clock, toast } = V, $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const snd = n => { if (window.VillageSound) window.VillageSound.play(n); };
  const head = (title, back = true) => '<button class="x" data-shut aria-label="close">✕</button>' + (back ? '<button class="back" data-menu aria-label="menu">‹ ' + t('menu') + '</button>' : '') + '<h2>' + title + '</h2>';
  const put = (html, keep) => { const top = $('sheet').scrollTop; $('sheet').innerHTML = html; $('modal').hidden = false; $('sheet').scrollTop = keep ? top : 0; };
  const memWord = n => n + ' ' + t(n === 1 ? 'members1' : n >= 2 && n <= 4 ? 'members2' : 'membersN');   // 1 člen, 4 členové, 5 členů
  const botName = id => { const b = D.BOTS.find(x => x.id === id); return b ? b.who + ' (' + b.town + ')' : '?'; };
  const ago = at => { const m = Math.max(0, Math.round((Date.now() - at) / 60000)); return m < 1 ? t('justNow') : m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h' : Math.floor(m / 1440) + ' d'; };
  const gains = g => Object.keys(g || {}).filter(k => g[k] > 0).map(k => '<span>' + icon(k) + num(g[k]) + '</span>').join(' ');

  /* ---------- the menu itself ---------- */
  function menu() {
    const items = Object.values(G.state.items).reduce((a, b) => a + b, 0), unread = G.unread, T = G.state.tribe;
    const tile = (go, pic, title, sub, badge) => '<button class="mtile" data-go="' + go + '"><img src="' + pic + V.ARTV + '" alt=""><b>' + title + '</b><span>' + sub + '</span>' + (badge ? '<em>' + badge + '</em>' : '') + '</button>';
    const p = G.profile();
    put(head(t('menu'), false) + '<div class="mgrid">' +
      tile('profile', 'art/ui/m-home.webp', t('profile'), t(p.title) + ' · ' + V.ptsWord(p.points), G.feats().filter(f => f.done && !f.claimed).length || '') +
      tile('hero', 'art/hero/' + G.heroInfo().cls + '.jpg', t('hero'), t('level') + ' ' + G.heroInfo().lv + (G.heroInfo().pts ? ' · ' + t('ptsFree', { n: G.heroInfo().pts }) : ''), heroBadge() || '') +
      tile('buildings', 'art/tech/r_masonry.jpg', t('buildings'), t('mBuildSub')) +
      tile('army', 'art/units/sword.jpg', t('army'), num(p.army) + ' · ' + t('armyAtt').toLowerCase() + ' ' + num(p.attack)) +
      tile('farm', 'art/units/lcav.jpg', t('navFarm'), t('mFarmSub')) +
      tile('moves', 'art/tech/r_boots.jpg', t('moves'), t('mMovesSub', { a: num(G.moves().out), b: num(G.moves().back) }), G.incoming().length || '') +
      tile('realm', 'art/events/estate.jpg', t('pan'), V.many() ? t('mRealmSub', { n: G.places().length }) : V.hamLimit()) +
      tile('tasks', 'art/items/medal.jpg', t('tasksT'), t('mTasksSub'), G.claimable() || '') +
      tile('crown', 'art/items/vip-card.jpg', t('duc'), G.vip ? t('vipShort') + ' · ' + V.left(G.vipUntil - Date.now()) : num(G.duc) + ' · ' + t('mVipSub')) +
      tile('log', 'art/units/scout.jpg', t('messages'), t('mLogSub'), unread || '') +
      tile('items', 'art/events/daily.jpg', t('inventory'), items ? t('mItemsN', { n: items }) : t('mItemsSub')) +
      tile('tribe', 'art/units/hcav.jpg', t('tribe'), T ? esc(T.name) + ' · ' + t('level') + ' ' + T.level : t('mTribeSub')) +
      tile('rank', 'art/ui/m-fort.webp', t('rank'), p.rank + '. ' + t('ofN', { n: p.of })) +
      tile('how', 'art/events/e_pilgrims.jpg', t('howTo'), t('mHowSub')) +
      tile('settings', 'art/tech/r_tools.jpg', t('settings'), t('mSetSub')) + '</div>');
  }

  /* ---------- profile ---------- */
  function profile() {
    const p = G.profile(), st = p.stats, row = (label, value) => '<div class="stat"><span>' + label + '</span><b>' + value + '</b></div>';
    put(head(t('profile')) + '<div class="phead"><img src="art/ui/crest.webp" alt=""><div><b>' + (p.name ? esc(p.name) : t('noName')) + '</b><span>' + t(p.title) + '</span>' + (G.vip ? '<span class="vbadge" data-vip>' + icon('vip') + t('vip') + ' · ' + V.left(G.vipUntil - Date.now()) + '</span>' : '') + '</div><button class="mini" data-rename>' + t('rename') + '</button></div>' +
      '<div class="stats">' + row(t('pointsL'), num(p.points)) + row(t('rankIn'), p.rank + '. ' + t('ofN', { n: p.of })) + row(t('daysPlayed'), p.days) + row(t('settlements'), p.towns) + row(t('fortsHeld'), p.forts + ' / ' + D.REGION.filter(n => n.kind === 'fort').length) + row(t('research'), p.tech + ' / 60') + '</div>' +
      '<h3><span>' + t('army') + '</span></h3><div class="stats">' + row(t('soldiers'), num(p.army)) + row(t('armyAtt'), num(p.attack)) + row(t('armyDef'), num(p.defence)) + row(t('trainedAll'), num(st.trained || 0)) + '</div>' +
      '<h3><span>' + t('deeds') + '</span></h3><div class="stats">' + row(t('raidsMade'), num(st.raids || 0)) + row(t('raidsWon'), num(st.wins || 0)) + row(t('lootAll'), num(st.loot || 0)) + row(t('defendedAll'), num(st.defended || 0)) + row(t('plunderedAll'), num(st.plundered || 0)) + row(t('builtAll'), num(st.built || 0)) + '</div>' +
      '<h3><span>' + t('badges') + '</span></h3><div class="feats">' + G.feats().sort((a, b) => (a.claimed - b.claimed) || ((b.done && !b.claimed) - (a.done && !a.claimed))).map(f => '<div class="feat' + (f.claimed ? ' got' : f.done ? ' ready' : '') + '"><img src="art/items/medal.jpg' + V.ARTV + '" alt=""><div><b>' + V.featName(f) + '</b><span>' + num(Math.min(f.have, f.n)) + ' / ' + num(f.n) + ' · ' + (f.reward.item ? t(f.reward.item) : gains(f.reward)) + ' ' + V.coin(f.duc, '+') + '</span></div>' + (f.claimed ? '<small>✓</small>' : '<button class="mini' + (f.done ? ' can' : '') + '" data-feat="' + f.id + '"' + (f.done ? '' : ' disabled') + '>' + t('dailyTake') + '</button>') + '</div>').join('') + '</div>' +
      '<h3><span>' + t('titles') + '</span></h3><p class="desc">' + D.TITLES.map(x => '<span class="' + (p.points >= x[0] ? 'got' : 'not') + '">' + t(x[1]) + ' (' + num(x[0]) + ')</span>').join(' · ') + '</p>');
  }

  /* ---------- hero: the whole screen lives in hero.js ---------- */
  const hero = () => { if (window.VillageHero) window.VillageHero.open(); };
  const heroBadge = () => { const h = G.heroInfo(); return h.pts + h.bag.filter(it => it.n).length; };   // points to spend and gear not looked at yet

  /* ---------- messages: every report can be read again ---------- */
  function logLine(n) {
    if (n.kind === 'defence') { const where = n.place && n.place !== 'home' ? (D.TOWNS[n.place] ? t(D.TOWNS[n.place].name) : esc(n.name || '?')) : ''; return [(n.revenge ? t('revengeT') : t('raided')) + (where ? ' · ' + where : ''), botName(n.bot) + ' · ' + (n.win ? t('heldOff') : t(where ? 'plunderedAt' : 'plundered', { b: where })), n.win ? 'win' : 'lose', 'art/units/axe.jpg']; }
    if (n.kind === 'mission') return [t('misRep') + ' · ' + t('mi_' + n.type), t(n.win ? 'misWin' : 'misLose') + ' · ' + t('xpPlus', { n: num(n.xp) }) + (gains(n.res) ? ' · ' + gains(n.res) : ''), n.win ? 'win' : 'lose', 'art/hero/mi-' + n.type + '.jpg'];
    if (n.kind === 'heroEvent') return [t('ev_' + n.ev), t('evOverD', { b: t('evOverT'), n: n.place, m: n.of, p: num(n.score) }), 'win', 'art/hero/mi-' + n.ev + '.jpg'];
    if (n.kind === 'taken') return [t('takenT'), t('takenD', { who: botName(n.bot), b: esc(n.name) }), 'lose', 'art/units/noble.jpg'];
    if (n.kind === 'town') return [t('townsT'), t('townFounded', { b: D.TOWNS[n.town] ? t(D.TOWNS[n.town].name) : '?' }), 'win', 'art/ui/m-home.webp'];
    if (n.kind === 'ham') return [t('hams'), t('hamFounded', { b: n.name }), 'win', 'art/units/noble.jpg'];
    if (n.kind === 'siege') return [t('siegeT'), t(n.node) + ' · ' + t(n.win ? 'siegeHeld' : 'siegeLost'), n.win ? 'win' : 'lose', 'art/ui/m-fort.webp'];
    if (n.kind === 'tribe') return [t('tribe'), n.what === 'gift' ? t('tGift', { who: botName(n.who[0]), n: num(n.n), r: t(n.res).toLowerCase() }) : n.what === 'joined' ? t('tJoined', { who: botName(n.who[0]) }) : t('tFounded', { who: n.who.map(botName).join(', ') }), 'win', 'art/units/hcav.jpg'];
    if (n.scout) return [t('report'), t(n.node) + ' · ' + t('scouted'), 'win', 'art/units/scout.jpg'];
    const bot = D.BOTS.find(b => b.id === n.node);
    return [t('report'), (bot ? bot.town : t(n.node)) + ' · ' + (n.captured ? t('captured') : n.win ? t('won') : t('lostFight')) + (gains(n.loot) ? ' · ' + gains(n.loot) : ''), n.win ? 'win' : 'lose', 'art/units/spear.jpg'];
  }
  function log() {
    const list = G.state.log;
    put(head(t('messages')) + (list.length ? list.map((n, i) => { const [title, text, cls, pic] = logLine(n); return '<button class="mrow ' + cls + (n.at > (G.state.logSeen || 0) ? ' new' : '') + '" data-logi="' + i + '"><img src="' + pic + V.ARTV + '" alt=""><div><b>' + title + '</b><span>' + text + '</span></div><small>' + ago(n.at) + '</small></button>'; }).join('') : '<p class="desc">' + t('noMessages') + '</p>'));
    G.seenLog(); V.render();
  }

  /* ---------- inventory ---------- */
  function items(keep) {
    const s = G.state, info = G.tribeInfo(), ids = Object.keys(D.ITEMS), tools = ids.filter(id => !D.ITEMS[id].pack), packs = ids.filter(id => D.ITEMS[id].pack).sort((a, b) => (s.items[b] > 0) - (s.items[a] > 0));   // the packages in hand first
    const pack = id => {   // what it holds right now (it grows with the realm's output), whether it fits here, and its price
      const p = G.packInfo(id), n = p.n;
      return '<div class="unit irow prow' + (n ? ' have' : '') + '"><img class="uimg sm" src="' + D.ITEMS[id].pic + V.ARTV + '" alt=""><div><b>' + t(id) + ' <em>×' + n + '</em></b><span>' + Object.keys(p.gain).map(k => icon(k) + num(p.gain[k])).join(' ') + ' · ' + t('packHours', { h: (Math.round(p.hours * 10) / 10).toLocaleString(V.lang === 'cs' ? 'cs-CZ' : 'en-GB') }) + (p.lost && n ? ' · <i class="bad">' + t('packLost', { n: num(p.lost) }) + '</i>' : '') + '</span></div>' +
        '<button class="mini" data-use="' + id + '"' + (n ? '' : ' disabled') + '>' + t('packOpen') + '</button><button class="mini buy' + (G.duc >= p.price ? '' : ' off') + '" data-buy="' + id + '" aria-label="' + t('packBuy') + '">' + V.coin(p.price) + '</button></div>';
    };
    put(head(t('inventory')) + '<p class="desc">' + t('itemsSub') + '</p>' +
      (info.truce ? '<p class="verdict win">' + t('truceOn') + ' <span data-until="' + (Date.now() + info.truce) + '">' + clock(info.truce) + '</span></p>' : '') + (info.horn ? '<p class="verdict win">' + t('hornReady') + '</p>' : '') +
      (order => order[0] + order[1])((x => tools.some(id => s.items[id] > 0) || !packs.some(id => s.items[id] > 0) ? x : x.reverse())(['<h3><span>' + t('tools') + '</span></h3>' + tools.map(id => { const n = s.items[id] || 0; return '<div class="unit irow' + (n ? '' : ' none') + '"><img class="uimg sm" src="' + D.ITEMS[id].pic + V.ARTV + '" alt=""><div><b>' + t(id) + ' <em>×' + n + '</em></b><span>' + t('d' + id) + '</span></div><button class="mini" data-use="' + id + '"' + (n ? '' : ' disabled') + '>' + t('use') + '</button></div>'; }).join('') +
      '<p class="desc more">' + t('itemsHow') + '</p>',
      '<h3><span>' + t('packs') + '</span></h3><p class="desc">' + t('packSub', { b: V.pname(G.cur) }) + ' ' + t('ducBal') + ' ' + V.coin(G.duc) + '.</p>' + packs.map(pack).join('')])), keep);   // what the player actually holds comes first
  }

  /* ---------- tribe ---------- */
  let pickTotem = 'wood';
  const totemRow = (cur, attr) => '<div class="totems">' + D.TOTEMS.map(k => '<button class="' + (k === cur ? 'on' : '') + '" ' + attr + '="' + k + '"><img src="art/totem/' + k + '.jpg' + V.ARTV + '" alt=""><b>' + t('to_' + k) + '</b><span>' + t('tod_' + k) + '</span></button>').join('') + '</div>';
  function tribe() {
    const info = G.tribeInfo(), T = info.tribe, s = G.state;
    let html = head(t('tribe'));
    if (!T) {
      const ok = s.lv.hall >= info.needHall && s.res.silver >= info.cost.silver;
      html += '<img class="banner" src="art/events/e_feast.jpg' + V.ARTV + '" alt=""><p class="desc">' + t('tribeWhy') + '</p><h3><span>' + t('tribeName') + '</span></h3><input class="tname" id="tname" maxlength="22" placeholder="' + t('tribeNamePh') + '">' +
        '<h3><span>' + t('totem') + '</span></h3>' + totemRow(pickTotem, 'data-totem') + '<h3><span>' + t('cost') + '</span></h3><div class="cost">' + V.costRow(info.cost, s) + '</div>' +
        '<button class="go" data-found-tribe' + (ok ? '' : ' disabled') + '>' + t('foundTribe') + '</button>' + (s.lv.hall < info.needHall ? '<p class="why">' + t('tribeNeed') + '</p>' : '');
    } else {
      const lot = G.tradeLot();
      html += '<div class="phead"><img src="art/ui/crest.webp" alt=""><div><b>' + esc(T.name) + '</b><span>' + t('level') + ' ' + T.level + ' · ' + memWord(T.members.length + 1) + '</span></div></div>' +
        '<div class="stats"><div class="stat"><span>' + t('totem') + '</span><b>' + t('to_' + T.totem) + '</b></div><div class="stat"><span>' + t('tribeBonus') + '</span><b>+' + info.bonus + ' % ' + t('tod_' + T.totem) + '</b></div></div>' +
        (T.level < 10 ? '<h3><span>' + t('treasury') + '</span></h3><div class="prog still"><i style="width:' + Math.min(100, T.xp / info.next * 100) + '%"></i><b>' + num(T.xp) + ' / ' + num(info.next) + '</b></div><p class="desc">' + t('donateSub') + '</p><div class="acts3">' +
          D.RES.map(k => '<button class="mini" data-donate="' + k + '"' + (s.res[k] >= lot ? '' : ' disabled') + '>' + icon(k) + num(lot) + '</button>').join('') + '</div>' : '<p class="verdict win">' + t('tribeMax') + '</p>') +
        '<h3><span>' + t('members') + '</span></h3><div class="unit"><div><b>' + (s.name ? esc(s.name) : t('you')) + '</b><span>' + t('founder') + ' · ' + t('village') + '</span></div><b>' + num(G.myPoints()) + '</b></div>' +
        T.members.map(id => { const b = D.BOTS.find(x => x.id === id), bn = G.botNow(id); return '<div class="unit"><div><b>' + b.who + '</b><span>' + b.town + ' · ' + t('hallLv') + ' ' + bn.level + '</span></div><b>' + num(bn.points) + '</b></div>'; }).join('') +
        '<p class="desc more">' + t('tribePerks') + '</p><h3><span>' + t('changeTotem') + '</span></h3>' + totemRow(T.totem, 'data-set-totem') + '<p class="desc">' + t('changeTotemCost') + '</p>';
    }
    html += '<h3><span>' + t('tribeRank') + '</span></h3>' + info.rank.map((r, i) => '<div class="unit' + (r.me ? ' me' : '') + '"><div><b>' + (i + 1) + '. ' + esc(r.name) + '</b><span>' + memWord(r.members) + '</span></div><b>' + num(r.points) + '</b></div>').join('');
    if (T) html += '<div class="menu"><button class="danger" data-leave-tribe>' + t('leaveTribe') + '</button></div>';
    put(html);
  }

  /* ---------- ranking and settings ---------- */
  function rank() {
    const rows = G.ranking();
    put(head(t('rank')) + rows.map((r, i) => '<div class="unit' + (r.me ? ' me' : '') + '"><div><b>' + (i + 1) + '. ' + (r.me ? (G.state.name ? esc(G.state.name) : t('you')) : r.who) + '</b><span>' + (r.me ? t('village') : r.town) + (!r.me && G.state.tribe && G.state.tribe.members.includes(r.id) ? ' · ' + t('ally') : '') + '</span></div><b>' + num(r.points) + '</b></div>').join(''));
  }
  function settings() {
    put(head(t('settings')) + '<div class="menu col"><button data-lang>' + t('lang') + '</button><button data-sound>' + t(window.VillageSound && window.VillageSound.on ? 'soundOn' : 'soundOff') + '</button><button data-go="how">' + t('howTo') + '</button>' + perfRow() + '<button data-test>' + t('testBtn') + '</button><button class="danger" data-reset>' + t('reset') + '</button></div><p class="desc more">' + t('saveNote') + '</p>');
  }
  /* Výkon: Automaticky / Plynulost / Krása, and under it what the choice does (and, on Automaticky, what was found here) */
  function perfRow() {
    const P = window.VillagePerf; if (!P) return '';
    const c = P.choice, note = c === 'auto' ? t(P.found === 'smooth' ? 'perfAutoSmooth' : P.found === 'beauty' ? 'perfAutoBeauty' : 'perfAutoWait') : t(c === 'smooth' ? 'perfSmoothSub' : 'perfBeautySub');
    return '<div class="perfset"><b>' + t('perf') + '</b><div class="seg">' + ['auto', 'smooth', 'beauty'].map(k => '<button class="' + (c === k ? 'on' : '') + '" data-perf="' + k + '">' + t('perf_' + k) + '</button>').join('') + '</div><span>' + note + '</span></div>';
  }
  /* how the game is played, in seven short steps, each with a button that leads to the place it talks about */
  function how() {
    const step = (pic, k, attr) => '<div class="hstep"><img src="' + pic + V.ARTV + '" alt=""><b>' + t('how' + k + 'T') + '</b><span>' + t('how' + k) + '</span>' + (attr ? '<button class="mini" ' + attr + '>' + t('how' + k + 'B') + ' ›</button>' : '') + '</div>';
    put(head(t('howTo')) + '<div class="how"><p class="desc">' + t('howSub') + '</p>' +
      step('art/tech/r_masonry.jpg', 1, 'data-tasks') + step('art/events/farm-helper.jpg', 2, 'data-farm') + step('art/units/noble.jpg', 3, 'data-region') + step('art/events/e_caravan.jpg', 4, 'data-realm') +
      step('art/totem/guard.jpg', 5, 'data-moves="inc"') + step('art/hero/' + G.heroInfo().cls + '.jpg', 6, 'data-go="hero"') + step('art/items/vip-card.jpg', 7, 'data-duc') +
      '<p class="hnew"><b>' + t('howNewT') + '</b> ' + t('howNew') + '</p></div>');
  }
  const screens = { profile, hero, log, items, tribe, rank, settings, how };
  let current = null;

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-menu],[data-go],[data-rename],[data-logi],[data-use],[data-buy],[data-totem],[data-set-totem],[data-found-tribe],[data-donate],[data-leave-tribe],[data-feat]');
    if (!el) return;
    const d = el.dataset;
    if ('menu' in d) { current = null; menu(); return; }
    if (d.go) {
      if (d.go === 'buildings') { V.drawList(true); return; }
      if (d.go === 'realm') { document.getElementById('modal').hidden = true; window.VillagePan.open(); return; }
      if (d.go === 'army') { V.drawArmy(); return; }
      if (d.go === 'farm' || d.go === 'moves') { document.getElementById('modal').hidden = true; if (window.VillageRaids) window.VillageRaids[d.go](); return; }
      if (d.go === 'welcome') { V.welcomeBox(); return; }
      if (d.go === 'tasks') { window.VillageCrown.tasks(); return; }   // these two live in crown.js (they must be asked before the check below, or their tiles do nothing)
      if (d.go === 'crown') { window.VillageCrown.ducats(true); return; }
      if (!screens[d.go]) return;
      current = d.go; screens[d.go](); return;
    }
    if (d.feat) { const r = G.claimFeat(d.feat); if (r.ok) { toast(t('claimed') + (r.duc ? ' · +' + V.ducWord(r.duc) : '')); snd('coin'); } V.render(); profile(); return; }
    if ('rename' in d) { V.ask('', n => { G.rename(n); profile(); }, { title: t('renameAsk'), input: G.state.name || '' }); return; }
    if (d.logi !== undefined) { const n = G.state.log[Number(d.logi)]; if (n && (n.kind === 'mission' || n.kind === 'heroEvent')) { if (window.VillageHero) window.VillageHero.report(n); } else if (n && n.kind === 'ham') { if (G.hamView(n.ham)) { document.getElementById('modal').hidden = true; window.VillageHam.open(n.ham); } } else if (n && n.kind !== 'tribe') V.reportBox(n); return; }
    if (d.use) {
      const used = r => {
      if (r.ok) { toast(r.gain ? t('packGot') + ' · ' + Object.keys(r.gain).map(k => '+' + num(r.gain[k]) + ' ' + t(k).toLowerCase()).join(', ') : t(d.use) + ' – ' + t('used')); snd('coin'); } else toast(t(r.why, r));
      V.render(); if (window.VillageHam) window.VillageHam.refresh(); items(true); };
      const r = G.useItem(d.use, V.TOWN);
      if (!r.ok && r.why === 'packOver') V.ask(t('packOver', { n: num(r.n) }), () => used(G.useItem(d.use, V.TOWN, true)), { title: t(d.use), yes: t('packOpen') });   // part would not fit under the roof: ask first
      else used(r);
      return;
    }
    if (d.buy) { const r = G.buyItem(d.buy); if (r.ok) { toast(t('packBought') + ': ' + t(d.buy)); snd('coin'); } else toast(t(r.why, r)); V.render(); items(true); return; }
    if (d.totem) { pickTotem = d.totem; const keep = ($('tname') || {}).value; tribe(); if ($('tname')) $('tname').value = keep || ''; return; }
    if (d.setTotem) { const r = G.setTotem(d.setTotem); toast(r.ok ? t('totemSet') : t(r.why)); V.render(); tribe(); return; }
    if ('foundTribe' in d) { const r = G.foundTribe(($('tname') || {}).value, pickTotem); if (r.ok) { toast(t('tribeFounded')); snd('done'); } else toast(t(r.why)); V.render(); tribe(); return; }
    if (d.donate) { const r = G.donate(d.donate); if (r.ok) { snd('coin'); if (r.up) toast(t('tribeUp', { n: r.level })); } else toast(t(r.why)); V.render(); tribe(); return; }
    if ('leaveTribe' in d) { V.ask(t('leaveAsk'), () => { G.leaveTribe(); V.render(); tribe(); }, { title: t('leaveTribe'), yes: t('leaveTribe'), danger: true }); return; }
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-perf]'); if (!b || !window.VillagePerf) return; window.VillagePerf.set(b.dataset.perf); settings(); });
  /* language or sound changed from the settings screen: stay there */
  document.addEventListener('click', e => { if (current === 'settings' && e.target.closest('[data-lang],[data-sound]')) setTimeout(settings, 0); });

  /* the mark on the Menu button counts only what waits behind the menu and is marked nowhere else: unread messages and badges
     to collect (attacks are marked on the map, the hero on his own button, tasks on the task box; things lying in the inventory are not news) */
  window.VillageMenu = { go: k => { if (screens[k]) { current = k; screens[k](); } }, line: n => { const [title, text] = logLine(n); return title + ': ' + text.replace(/<[^>]+>/g, ''); }, open: menu, heroBadge, feats: () => G.feats().filter(f => f.done && !f.claimed).length, badge: () => G.unread + G.feats().filter(f => f.done && !f.claimed).length };
})();
