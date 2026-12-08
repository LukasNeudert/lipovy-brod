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
  const botName = id => { const b = D.BOTS.find(x => x.id === id); return b ? b.who + ' (' + b.town + ')' : '?'; };
  const ago = at => { const m = Math.max(0, Math.round((Date.now() - at) / 60000)); return m < 1 ? t('justNow') : m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h' : Math.floor(m / 1440) + ' d'; };
  const gains = g => Object.keys(g || {}).filter(k => g[k] > 0).map(k => '<span>' + icon(k) + num(g[k]) + '</span>').join(' ');

  /* ---------- the menu itself ---------- */
  function menu() {
    const items = Object.values(G.state.items).reduce((a, b) => a + b, 0), unread = G.unread, T = G.state.tribe;
    const tile = (go, pic, title, sub, badge) => '<button class="mtile" data-go="' + go + '"><img src="' + pic + V.ARTV + '" alt=""><b>' + title + '</b><span>' + sub + '</span>' + (badge ? '<em>' + badge + '</em>' : '') + '</button>';
    const p = G.profile();
    put(head(t('menu'), false) + '<div class="mgrid">' +
      tile('profile', 'art/ui/m-home.png', t('profile'), t(p.title) + ' · ' + num(p.points) + ' ' + t('points')) +
      tile('hero', 'art/hero/' + G.heroInfo().cls + '.jpg', t('hero'), t('level') + ' ' + G.heroInfo().lv + (G.heroInfo().pts ? ' · ' + t('ptsFree', { n: G.heroInfo().pts }) : ''), (G.heroInfo().pts + G.heroInfo().bag.length) || '') +
      tile('buildings', 'art/tech/r_masonry.jpg', t('buildings'), t('mBuildSub')) +
      tile('army', 'art/units/sword.jpg', t('army'), num(p.army) + ' · ' + t('armyAtt').toLowerCase() + ' ' + num(p.attack)) +
      tile('farm', 'art/units/lcav.jpg', t('farmH'), t('mFarmSub')) +
      tile('moves', 'art/units/scout.jpg', t('moves'), t('mMovesSub', { a: num(G.moves().out), b: num(G.moves().back) }), G.incoming().length || '') +
      tile('realm', 'art/events/estate.jpg', t('pan'), V.many() ? t('mRealmSub', { n: G.places().length }) : t('hamCount', { n: G.hamInfo().list.length, m: G.hamInfo().max })) +
      tile('tasks', 'art/items/medal.jpg', t('tasksT'), t('mTasksSub'), G.claimable() || '') +
      tile('crown', 'art/items/vip-card.jpg', t('duc'), G.vip ? t('vipShort') + ' · ' + V.left(G.vipUntil - Date.now()) : num(G.duc) + ' · ' + t('mVipSub')) +
      tile('log', 'art/events/e_pilgrims.jpg', t('messages'), t('mLogSub'), unread || '') +
      tile('items', 'art/events/daily.jpg', t('inventory'), t('mItemsSub'), items || '') +
      tile('tribe', 'art/units/hcav.jpg', t('tribe'), T ? esc(T.name) + ' · ' + t('level') + ' ' + T.level : t('mTribeSub')) +
      tile('rank', 'art/ui/m-fort.png', t('rank'), p.rank + '. ' + t('ofN', { n: p.of })) +
      tile('settings', 'art/tech/r_tools.jpg', t('settings'), t('mSetSub')) + '</div>');
  }

  /* ---------- profile ---------- */
  function profile() {
    const p = G.profile(), st = p.stats, row = (label, value) => '<div class="stat"><span>' + label + '</span><b>' + value + '</b></div>';
    put(head(t('profile')) + '<div class="phead"><img src="art/ui/crest.png" alt=""><div><b>' + (p.name ? esc(p.name) : t('noName')) + '</b><span>' + t(p.title) + '</span>' + (G.vip ? '<span class="vbadge" data-vip>' + icon('vip') + t('vip') + ' · ' + V.left(G.vipUntil - Date.now()) + '</span>' : '') + '</div><button class="mini" data-rename>' + t('rename') + '</button></div>' +
      '<div class="stats">' + row(t('points'), num(p.points)) + row(t('rankIn'), p.rank + '. ' + t('ofN', { n: p.of })) + row(t('daysPlayed'), p.days) + row(t('settlements'), p.towns) + row(t('fortsHeld'), p.forts + ' / ' + D.REGION.filter(n => n.kind === 'fort').length) + row(t('research'), p.tech + ' / 60') + '</div>' +
      '<h3><span>' + t('army') + '</span></h3><div class="stats">' + row(t('soldiers'), num(p.army)) + row(t('armyAtt'), num(p.attack)) + row(t('armyDef'), num(p.defence)) + row(t('trainedAll'), num(st.trained || 0)) + '</div>' +
      '<h3><span>' + t('deeds') + '</span></h3><div class="stats">' + row(t('raidsMade'), num(st.raids || 0)) + row(t('raidsWon'), num(st.wins || 0)) + row(t('lootAll'), num(st.loot || 0)) + row(t('defendedAll'), num(st.defended || 0)) + row(t('plunderedAll'), num(st.plundered || 0)) + row(t('builtAll'), num(st.built || 0)) + '</div>' +
      '<h3><span>' + t('badges') + '</span></h3><div class="feats">' + G.feats().map(f => '<div class="feat' + (f.claimed ? ' got' : f.done ? ' ready' : '') + '"><img src="art/items/medal.jpg' + V.ARTV + '" alt=""><div><b>' + t('ft_' + f.key, { n: num(f.n) }) + '</b><span>' + num(Math.min(f.have, f.n)) + ' / ' + num(f.n) + ' · ' + (f.reward.item ? t(f.reward.item) : gains(f.reward)) + ' ' + V.coin(f.duc, '+') + '</span></div>' + (f.claimed ? '<small>✓</small>' : '<button class="mini" data-feat="' + f.id + '"' + (f.done ? '' : ' disabled') + '>' + t('dailyTake') + '</button>') + '</div>').join('') + '</div>' +
      '<h3><span>' + t('titles') + '</span></h3><p class="desc">' + D.TITLES.map(x => '<span class="' + (p.points >= x[0] ? 'got' : 'not') + '">' + t(x[1]) + ' (' + num(x[0]) + ')</span>').join(' · ') + '</p>');
  }

  /* ---------- hero ---------- */
  const gearPic = (slot, tier) => '<img class="uimg sm" src="art/gear/' + slot + '-' + tier + '.jpg' + V.ARTV + '" alt="">';
  const gearName = (slot, tier) => t('q_' + tier) + ' ' + t('g_' + slot).toLowerCase() + ' · +' + Math.round(D.GEAR[slot][tier - 1] * 100) + ' % ' + t('gd_' + slot);
  function hero() {
    const h = G.heroInfo(), now = Date.now();
    const state = !h.fit ? '<p class="verdict lose">' + t('heroHurt') + ' <span data-until="' + h.healAt + '">' + clock(h.healAt - now) + '</span></p>' : h.away ? '<p class="verdict win">' + t('heroAway') + '</p>' : '<p class="verdict win">' + (V.many() ? t('heroElse', { b: V.pname(h.at) }) : t('heroHome')) + '</p>';
    put(head(t('hero')) + '<img class="portrait" src="art/hero/' + h.cls + '.jpg' + V.ARTV + '" alt=""><div class="looks">' + D.HEROES.map(c => '<button class="' + (c === h.cls ? 'on' : '') + '" data-hero-cls="' + c + '"><img src="art/hero/' + c + '.jpg' + V.ARTV + '" alt=""></button>').join('') + '</div>' +
      '<h2>' + (G.state.name ? esc(G.state.name) : t('hc_' + h.cls)) + ' <small>' + t('level') + ' ' + h.lv + '</small></h2>' + state +
      '<div class="prog still"><i style="width:' + Math.min(100, h.xp / h.need * 100) + '%"></i><b>' + t('xp') + ' ' + num(h.xp) + ' / ' + num(h.need) + '</b></div>' +
      '<div class="stats"><div class="stat"><span>' + t('heroAttB') + '</span><b>+' + h.att + ' %</b></div><div class="stat"><span>' + t('heroDefB') + '</span><b>+' + h.def + ' %</b></div><div class="stat"><span>' + t('heroLootB') + '</span><b>+' + h.loot + ' %</b></div><div class="stat"><span>' + t('heroEconB') + '</span><b>+' + h.econ + ' %</b></div></div>' +
      '<button class="mini wide" data-hero-lead>' + t(h.lead ? 'leadOn' : 'leadOff') + '</button>' +
      '<h3><span>' + t('skills') + (h.pts ? ' · ' + t('ptsFree', { n: h.pts }) : '') + '</span></h3>' + ['war', 'guard', 'econ'].map(k => '<div class="unit"><div><b>' + t('sk_' + k) + ' <em>' + h.skills[k] + '</em></b><span>' + t('skd_' + k) + '</span></div><button class="mini" data-hero-skill="' + k + '"' + (h.pts && h.skills[k] < 15 ? '' : ' disabled') + '>＋</button></div>').join('') +
      '<h3><span>' + t('gear') + '</span></h3>' + ['weapon', 'armour', 'charm'].map(sl => '<div class="unit">' + (h.gear[sl] ? gearPic(sl, h.gear[sl]) : '<div class="slot"></div>') + '<div><b>' + t('g_' + sl) + '</b><span>' + (h.gear[sl] ? gearName(sl, h.gear[sl]) : t('gearNone')) + '</span></div></div>').join('') +
      '<h3><span>' + t('bag') + ' ' + h.bag.length + ' / 12</span></h3>' + (h.bag.length ? h.bag.map((it, i) => '<div class="unit q' + it.tier + '">' + gearPic(it.slot, it.tier) + '<div><b>' + t('g_' + it.slot) + '</b><span>' + gearName(it.slot, it.tier) + '</span></div><button class="mini" data-hero-equip="' + i + '">' + t('equip') + '</button><button class="mini" data-hero-sell="' + i + '">' + t('sell') + '</button></div>').join('') : '<p class="desc">' + t('bagEmpty') + '</p>') +
      '<p class="desc more">' + t('heroHow') + (V.many() ? ' ' + t('heroHow2') : '') + '</p>');
  }

  /* ---------- messages: every report can be read again ---------- */
  function logLine(n) {
    if (n.kind === 'defence') { const where = n.place && n.place !== 'home' ? (D.TOWNS[n.place] ? t(D.TOWNS[n.place].name) : esc(n.name || '?')) : ''; return [(n.revenge ? t('revengeT') : t('raided')) + (where ? ' · ' + where : ''), botName(n.bot) + ' · ' + (n.win ? t('heldOff') : t(where ? 'plunderedAt' : 'plundered', { b: where })), n.win ? 'win' : 'lose', 'art/units/axe.jpg']; }
    if (n.kind === 'taken') return [t('takenT'), t('takenD', { who: botName(n.bot), b: esc(n.name) }), 'lose', 'art/units/noble.jpg'];
    if (n.kind === 'ham') return [t('hams'), t('hamFounded', { b: n.name }), 'win', 'art/units/noble.jpg'];
    if (n.kind === 'siege') return [t('siegeT'), t(n.node) + ' · ' + t(n.win ? 'siegeHeld' : 'siegeLost'), n.win ? 'win' : 'lose', 'art/ui/m-fort.png'];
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
    const s = G.state, info = G.tribeInfo(), ids = Object.keys(D.ITEMS), tools = ids.filter(id => !D.ITEMS[id].pack), packs = ids.filter(id => D.ITEMS[id].pack);
    const pack = id => {   // what it holds right now (it grows with the realm's output), whether it fits here, and its price
      const p = G.packInfo(id), n = p.n;
      return '<div class="unit irow prow' + (n ? ' have' : '') + '"><img class="uimg sm" src="' + D.ITEMS[id].pic + V.ARTV + '" alt=""><div><b>' + t(id) + ' <em>×' + n + '</em></b><span>' + Object.keys(p.gain).map(k => icon(k) + num(p.gain[k])).join(' ') + ' · ' + t('packHours', { h: Math.round(p.hours * 10) / 10 }) + (p.lost && n ? ' · <i class="bad">' + t('packLost', { n: num(p.lost) }) + '</i>' : '') + '</span></div>' +
        '<button class="mini" data-use="' + id + '"' + (n ? '' : ' disabled') + '>' + t('packOpen') + '</button><button class="mini buy' + (G.duc >= p.price ? '' : ' off') + '" data-buy="' + id + '" aria-label="' + t('packBuy') + '">' + V.coin(p.price) + '</button></div>';
    };
    put(head(t('inventory')) + '<p class="desc">' + t('itemsSub') + '</p>' +
      (info.truce ? '<p class="verdict win">' + t('truceOn') + ' <span data-until="' + (Date.now() + info.truce) + '">' + clock(info.truce) + '</span></p>' : '') + (info.horn ? '<p class="verdict win">' + t('hornReady') + '</p>' : '') +
      '<h3><span>' + t('tools') + '</span></h3>' + tools.map(id => { const n = s.items[id] || 0; return '<div class="unit irow' + (n ? '' : ' none') + '"><img class="uimg sm" src="' + D.ITEMS[id].pic + V.ARTV + '" alt=""><div><b>' + t(id) + ' <em>×' + n + '</em></b><span>' + t('d' + id) + '</span></div><button class="mini" data-use="' + id + '"' + (n ? '' : ' disabled') + '>' + t('use') + '</button></div>'; }).join('') +
      '<p class="desc more">' + t('itemsHow') + '</p>' +
      '<h3><span>' + t('packs') + '</span></h3><p class="desc">' + t('packSub', { b: V.pname(G.cur) }) + ' ' + t('ducBal') + ' ' + V.coin(G.duc) + '.</p>' + packs.map(pack).join(''), keep);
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
      html += '<div class="phead"><img src="art/ui/crest.png" alt=""><div><b>' + esc(T.name) + '</b><span>' + t('level') + ' ' + T.level + ' · ' + (T.members.length + 1) + ' ' + t('membersN') + '</span></div></div>' +
        '<div class="stats"><div class="stat"><span>' + t('totem') + '</span><b>' + t('to_' + T.totem) + '</b></div><div class="stat"><span>' + t('tribeBonus') + '</span><b>+' + info.bonus + ' % ' + t('tod_' + T.totem) + '</b></div></div>' +
        (T.level < 10 ? '<h3><span>' + t('treasury') + '</span></h3><div class="prog still"><i style="width:' + Math.min(100, T.xp / info.next * 100) + '%"></i><b>' + num(T.xp) + ' / ' + num(info.next) + '</b></div><p class="desc">' + t('donateSub') + '</p><div class="acts3">' +
          D.RES.map(k => '<button class="mini" data-donate="' + k + '"' + (s.res[k] >= lot ? '' : ' disabled') + '>' + icon(k) + num(lot) + '</button>').join('') + '</div>' : '<p class="verdict win">' + t('tribeMax') + '</p>') +
        '<h3><span>' + t('members') + '</span></h3><div class="unit"><div><b>' + (s.name ? esc(s.name) : t('you')) + '</b><span>' + t('founder') + ' · ' + t('village') + '</span></div><b>' + num(G.myPoints()) + '</b></div>' +
        T.members.map(id => { const b = D.BOTS.find(x => x.id === id), bn = G.botNow(id); return '<div class="unit"><div><b>' + b.who + '</b><span>' + b.town + ' · ' + t('hallLv') + ' ' + bn.level + '</span></div><b>' + num(bn.points) + '</b></div>'; }).join('') +
        '<p class="desc more">' + t('tribePerks') + '</p><h3><span>' + t('changeTotem') + '</span></h3>' + totemRow(T.totem, 'data-set-totem') + '<p class="desc">' + t('changeTotemCost') + '</p>';
    }
    html += '<h3><span>' + t('tribeRank') + '</span></h3>' + info.rank.map((r, i) => '<div class="unit' + (r.me ? ' me' : '') + '"><div><b>' + (i + 1) + '. ' + esc(r.name) + '</b><span>' + r.members + ' ' + t('membersN') + '</span></div><b>' + num(r.points) + '</b></div>').join('');
    if (T) html += '<div class="menu"><button class="danger" data-leave-tribe>' + t('leaveTribe') + '</button></div>';
    put(html);
  }

  /* ---------- ranking and settings ---------- */
  function rank() {
    const rows = G.ranking();
    put(head(t('rank')) + rows.map((r, i) => '<div class="unit' + (r.me ? ' me' : '') + '"><div><b>' + (i + 1) + '. ' + (r.me ? (G.state.name ? esc(G.state.name) : t('you')) : r.who) + '</b><span>' + (r.me ? t('village') : r.town) + (!r.me && G.state.tribe && G.state.tribe.members.includes(r.id) ? ' · ' + t('ally') : '') + '</span></div><b>' + num(r.points) + '</b></div>').join(''));
  }
  function settings() {
    put(head(t('settings')) + '<div class="menu col"><button data-lang>' + t('lang') + '</button><button data-sound>' + t(window.VillageSound && window.VillageSound.on ? 'soundOn' : 'soundOff') + '</button><button data-go="welcome">' + t('howTo') + '</button><button class="danger" data-reset>' + t('reset') + '</button></div><p class="desc more">' + t('saveNote') + '</p>');
  }
  const screens = { profile, hero, log, items, tribe, rank, settings };
  let current = null;

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-menu],[data-go],[data-rename],[data-logi],[data-use],[data-buy],[data-totem],[data-set-totem],[data-found-tribe],[data-donate],[data-leave-tribe],[data-feat],[data-hero-cls],[data-hero-lead],[data-hero-skill],[data-hero-equip],[data-hero-sell]');
    if (!el) return;
    const d = el.dataset;
    if ('menu' in d) { current = null; menu(); return; }
    if (d.go) {
      if (d.go === 'buildings') { V.drawList(); return; }
      if (d.go === 'realm') { document.getElementById('modal').hidden = true; window.VillagePan.open(); return; }
      if (d.go === 'army') { V.drawArmy(); return; }
      if (d.go === 'farm' || d.go === 'moves') { document.getElementById('modal').hidden = true; if (window.VillageRaids) window.VillageRaids[d.go](); return; }
      if (d.go === 'welcome') { V.welcomeBox(); return; }
      if (d.go === 'tasks') { window.VillageCrown.tasks(); return; }
      if (d.go === 'crown') { window.VillageCrown.ducats(); return; }
      current = d.go; screens[d.go](); return;
    }
    if (d.feat) { const r = G.claimFeat(d.feat); if (r.ok) { toast(t('claimed') + (r.duc ? ' · +' + V.ducWord(r.duc) : '')); snd('coin'); } V.render(); profile(); return; }
    if (d.heroCls) { G.heroClass(d.heroCls); hero(); return; }
    if ('heroLead' in d) { G.heroLead(!G.heroInfo().lead); hero(); return; }
    if (d.heroSkill) { if (G.heroSkill(d.heroSkill).ok) snd('study'); V.render(); hero(); return; }
    if (d.heroEquip !== undefined) { G.heroEquip(Number(d.heroEquip)); snd('tick'); V.render(); hero(); return; }
    if (d.heroSell !== undefined) { const r = G.heroSell(Number(d.heroSell)); if (r.ok) { toast('+' + num(r.silver) + ' ' + t('silver').toLowerCase()); snd('coin'); } V.render(); hero(); return; }
    if ('rename' in d) { const n = window.prompt(t('renameAsk'), G.state.name || ''); if (n !== null) { G.rename(n); profile(); } return; }
    if (d.logi !== undefined) { const n = G.state.log[Number(d.logi)]; if (n && n.kind === 'ham') { if (G.hamView(n.ham)) { document.getElementById('modal').hidden = true; window.VillageHam.open(n.ham); } } else if (n && n.kind !== 'tribe') V.reportBox(n); return; }
    if (d.use) {
      let r = G.useItem(d.use, V.TOWN);
      if (!r.ok && r.why === 'packOver') { if (!window.confirm(t('packOver', { n: num(r.n) }))) return; r = G.useItem(d.use, V.TOWN, true); }   // part would not fit under the roof: ask first
      if (r.ok) { toast(r.gain ? t('packGot') + ' · ' + Object.keys(r.gain).map(k => '+' + num(r.gain[k]) + ' ' + t(k).toLowerCase()).join(', ') : t(d.use) + ' – ' + t('used')); snd('coin'); } else toast(t(r.why, r));
      V.render(); if (window.VillageHam) window.VillageHam.refresh(); items(true); return;
    }
    if (d.buy) { const r = G.buyItem(d.buy); if (r.ok) { toast(t('packBought') + ': ' + t(d.buy)); snd('coin'); } else toast(t(r.why, r)); V.render(); items(true); return; }
    if (d.totem) { pickTotem = d.totem; const keep = ($('tname') || {}).value; tribe(); if ($('tname')) $('tname').value = keep || ''; return; }
    if (d.setTotem) { const r = G.setTotem(d.setTotem); toast(r.ok ? t('totemSet') : t(r.why)); V.render(); tribe(); return; }
    if ('foundTribe' in d) { const r = G.foundTribe(($('tname') || {}).value, pickTotem); if (r.ok) { toast(t('tribeFounded')); snd('done'); } else toast(t(r.why)); V.render(); tribe(); return; }
    if (d.donate) { const r = G.donate(d.donate); if (r.ok) { snd('coin'); if (r.up) toast(t('tribeUp', { n: r.level })); } else toast(t(r.why)); V.render(); tribe(); return; }
    if ('leaveTribe' in d) { if (window.confirm(t('leaveAsk'))) { G.leaveTribe(); V.render(); tribe(); } return; }
  });
  /* language or sound changed from the settings screen: stay there */
  document.addEventListener('click', e => { if (current === 'settings' && e.target.closest('[data-lang],[data-sound]')) setTimeout(settings, 0); });

  window.VillageMenu = { go: k => { if (screens[k]) { current = k; screens[k](); } }, line: n => { const [title, text] = logLine(n); return title + ': ' + text.replace(/<[^>]+>/g, ''); }, open: menu, badge: () => G.incoming().length + G.unread + Object.values(G.state.items).reduce((a, b) => a + b, 0) + G.heroInfo().pts + G.feats().filter(f => f.done && !f.claimed).length };
})();
