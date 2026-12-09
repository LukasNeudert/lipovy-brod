/* Dukáty and what hangs off them: the ledger, Královská přízeň (VIP), the tasks sheet (guide, daily tasks, weekly goals),
   a village's look, and the taps that finish or cancel a construction anywhere in the game.
   Only screens here; every rule and every price lives in engine.js / D.ECON. */
(() => {
  'use strict';
  const V = window.VillageGame, D = window.VillageData;
  if (!V) return;
  const { G, t, num, icon, toast } = V, $ = id => document.getElementById(id);
  let ducBack = false;   // the dukáty sheet was opened from the Menu: it shows the way back there
  const head = (title, back) => '<button class="x" data-shut aria-label="close">✕</button>' + (back ? '<button class="back" data-menu aria-label="menu">‹ ' + t('menu') + '</button>' : '') + '<h2>' + title + '</h2>';
  const put = (html, keep) => { const sh = $('sheet'), top = sh.scrollTop; sh.innerHTML = html; $('modal').hidden = false; sh.scrollTop = keep ? top : 0; };
  /* whatever layer is open shows the change at once */
  const all = () => { V.render(); if (window.VillageHam) window.VillageHam.refresh(); if (window.VillagePan && window.VillagePan.isOpen) window.VillagePan.refresh(); };
  const say = r => { if (!r.ok && r.why) toast(t(r.why, r)); return r.ok; };
  const got = r => t('claimed') + (r.duc ? ' · +' + V.ducWord(r.duc) : '') + (r.item ? ' · ' + t(r.item) : '');
  let cur = null, tab = 'guide', lookId = null;

  /* ---------- dukáty: balance, where they come from, the ledger ---------- */
  function entry(e) {
    const x = e.x, step = e.why === 'task' ? D.TASKS.find(s => s.id === x) : null;
    const more = step ? V.stepLabel(step) : e.why === 'vip' ? t('vipD' + x) : e.why === 'buy' ? t(x) : e.why === 'finish' && x ? t(x) : e.why === 'region' && x !== null ? t('rg' + x) : e.why === 'feat' && x ? V.featName({ key: String(x).split(':')[0], n: Number(String(x).split(':')[1]) })
      : e.why === 'daily' && x ? t('dayN', { n: x }) : (e.why === 'rename' || e.why === 'look') && x ? V.esc(x) : e.why === 'carts' && x ? V.pname(x) : '';
    return '<div class="lrow"><div><b>' + t('dl_' + e.why) + '</b><span>' + (more ? more + ' · ' : '') + V.ago(e.at) + '</span></div><em class="' + (e.n > 0 ? 'plus' : 'minus') + '">' + (e.n > 0 ? '+' : '−') + num(Math.abs(e.n)) + '</em></div>';
  }
  function ducats(back) {
    cur = 'duc'; if (back !== undefined) ducBack = back === true;
    const log = G.ducLog(), on = G.vip;
    put(head(t('duc'), ducBack) + '<div class="dbal"><img src="art/ui/ducat.webp' + V.ARTV + '" alt=""><b>' + num(G.duc) + '</b></div><p class="desc">' + t('ducSub') + '</p>' +
      '<button class="vcard' + (on ? ' on' : '') + '" data-vip><img src="art/items/vip-card.jpg' + V.ARTV + '" alt=""><div><b>' + t('vip') + '</b><span>' + (on ? t('vipOn') + ' ' + V.left(G.vipUntil - Date.now()) : t('vipOff')) + '</span></div><em>›</em></button>' +
      '<div class="acts2"><button class="mini" data-go="items">' + t('packs') + '</button><button class="mini" data-tasks>' + t('tasksT') + '</button></div>' +
      '<h3><span>' + t('ducHow') + '</span></h3><p class="desc left">' + t('ducHowL') + '</p><h3><span>' + t('ducUse') + '</span></h3><p class="desc left">' + t('ducUseL') + '</p>' +
      '<h3><span>' + t('ducLog') + '</span></h3>' + (log.length ? '<p class="desc">' + t('ducLast', { n: 50 }) + '</p><div class="ledger">' + log.map(entry).join('') + '</div>' : '<p class="desc">' + t('ducNone') + '</p>'));
  }

  /* ---------- Královská přízeň ---------- */
  function vip() {
    cur = 'vip';
    const i = G.vipInfo(), a = i.auto, perk = (pic, title, text, state) => '<div class="perk"><img src="' + pic + V.ARTV + '" alt=""><div><b>' + title + '</b><span>' + text + '</span>' + (state ? '<i>' + state + '</i>' : '') + '</div></div>';
    const how = i.on ? t('vipNow') : t('vipWould');
    put(head(t('vip')) + '<img class="vipcard" src="art/items/vip-card.jpg' + V.ARTV + '" alt="">' +
      (i.on ? '<p class="verdict win sm">' + icon('vip') + ' ' + t('vipOn') + ' <b>' + V.left(i.until - Date.now()) + '</b></p>' : '<p class="desc"><b>' + t('vipOff') + '</b></p>') + '<p class="desc">' + t('vipSub') + '</p>' +
      (i.trial ? '<button class="go two" data-viptry>' + t('vipTry') + '</button><p class="desc">' + t('vipTrySub') + '</p>' : '') +
      '<div class="vbuy">' + Object.keys(i.prices).map(d => '<button class="mini' + (G.duc >= i.prices[d] ? '' : ' off') + '" data-vipbuy="' + d + '"><b>' + t('vipD' + d) + '</b><span>' + V.coin(i.prices[d]) + '</span></button>').join('') + '</div>' +
      '<p class="desc">' + t('ducBal') + ' ' + V.coin(G.duc) + ' · <a data-duc>' + t('ducLog') + '</a></p>' +
      '<h3><span>' + t('vipPerks') + '</span></h3>' +
      perk('art/ui/wood.webp', t('vp_prod', { p: i.pct }), how + ': ' + t('vp_prodN', { w: num(i.prod.wood), s: num(i.prod.stone), g: num(i.prod.silver) })) +
      perk('art/units/lcav.jpg', t('vp_auto'), t('vp_autoN', { n: a.reach }), i.on ? (a.on ? t('vp_autoOn', { n: a.n }) : t('vp_autoOff')) : '') +
      perk('art/ui/hammer.webp', t('vp_queue'), t('vp_queueN', { a: i.queue.a, b: i.queue.b })) +
      perk('art/ui/carry.webp', t('vp_cart'), t('vp_cartN', { a: num(i.cart.vip), b: num(i.cart.now), n: num(i.cart.all) })) +
      perk('art/units/axe.jpg', t('vp_tpl'), t('vp_tplN')) +
      (i.on ? '<button class="mini wide" data-farm>' + t('farmH') + '</button>' : ''));
  }

  /* ---------- tasks: the guide, daily tasks, weekly goals ---------- */
  const bar = (have, n) => '<i class="tbar"><u style="width:' + Math.min(100, Math.round(have / n * 100)) + '%"></u></i>';
  function guide() {
    let html = '';
    for (const c of G.tasksInfo()) {
      if (c.hidden) continue;
      const s = c.step, hint = s && D.TEXT.cs['th_' + s.id] ? t('th_' + s.id) : '';
      html += '<div class="chain' + (c.open ? '' : ' locked') + (s && s.done ? ' ready' : '') + '"><div class="chead"><b>' + t('ch_' + c.id) + '</b><span>' + t('chStep', { n: c.i, m: c.n }) + '</span>' + bar(c.i, c.n) + '</div>' +
        (!c.open ? '<p class="desc left">' + t('chLocked', { b: t('village') + ' · ' + t('level').toLowerCase() + ' ' + (c.need.hall + 1) }) + '</p>'
          : !s ? '<p class="desc left ok">✓ ' + t('chDone') + '</p>'
          : '<div class="trow"><div><b>' + V.stepLabel(s) + '</b>' + (hint ? '<span>' + hint + '</span>' : '') + (s.n > 1 ? '<span class="tp">' + num(Math.min(s.have, s.n)) + ' / ' + num(s.n) + '</span>' : '') + '<span class="rew">' + V.rewardHtml(s.reward, s.duc, [s.item]) + '</span></div>' +
            (s.done ? '<button class="mini can" data-tclaim="' + c.id + '">' + t('dailyTake') + '</button>' : '<button class="mini" data-tgo="' + c.id + '">' + t('show') + '</button>') + '</div>') + '</div>';
    }
    return html;
  }
  function questRows(kind, q) {
    const rew = kind === 'day' ? V.rewardHtml(q.reward, q.reward.duc) : V.rewardHtml({}, q.reward.duc, [q.reward.item]);
    return q.list.map((x, i) => '<div class="trow' + (x.got ? ' got' : x.done ? ' ready' : '') + '"><div><b>' + t(x.id, { n: num(x.n) }) + '</b><span class="tp">' + num(x.have) + ' / ' + num(x.n) + '</span>' + bar(x.have, x.n) + '<span class="rew">' + rew + '</span></div>' +
      (x.got ? '<small>✓</small>' : '<button class="mini' + (x.done ? ' can' : '') + '" data-qclaim="' + kind + ':' + i + '"' + (x.done ? '' : ' disabled') + '>' + t('dailyTake') + '</button>') + '</div>').join('');
  }
  function tasks(which, keep) {
    cur = 'tasks'; if (which) tab = which;
    const q = G.questInfo(), ti = G.tasksInfo(), n = { guide: ti.filter(c => c.step && c.step.done).length, day: q.day.list.filter(x => x.done && !x.got).length + (q.day.all.done && !q.day.all.got ? 1 : 0), week: q.week.list.filter(x => x.done && !x.got).length };
    const tb = (k, label) => '<button class="' + (tab === k ? 'on' : '') + '" data-ttab="' + k + '">' + t(label) + (n[k] ? ' <em class="alarm">' + n[k] + '</em>' : '') + '</button>';
    let html = head(t('tasksT')) + '<div class="otabs stabs">' + tb('guide', 'tabGuide') + tb('day', 'tabDay') + tb('week', 'tabWeek') + '</div>';
    if (tab === 'guide') html += guide();
    else if (tab === 'day') {
      const a = q.day.all;
      html += '<p class="desc">' + t('questSub') + '</p>' + questRows('day', q.day) +
        '<div class="trow bonus' + (a.got ? ' got' : a.done ? ' ready' : '') + '"><div><b>' + t('questAll') + '</b><span class="rew">' + V.rewardHtml({}, a.reward.duc, [a.reward.item]) + '</span></div>' + (a.got ? '<small>✓</small>' : '<button class="mini' + (a.done ? ' can' : '') + '" data-qclaim="all"' + (a.done ? '' : ' disabled') + '>' + t('dailyTake') + '</button>') + '</div>' +
        '<p class="time">' + t('dayLeft') + ' <b data-until="' + q.day.until + '">' + V.clock(q.day.until - Date.now()) + '</b></p>';
    } else html += '<p class="desc">' + t('weekSub') + '</p>' + questRows('week', q.week) + '<p class="time">' + t('weekLeft') + ' <b>' + V.left(q.week.until - Date.now()) + '</b></p>';
    put(html, keep);
  }

  /* ---------- a village's look ---------- */
  function look(id) {
    const v = G.hamView(id); if (!v) return;
    cur = 'look'; lookId = id;
    put(head(t('hamLookT')) + '<p class="desc">' + t('hamLookSub') + '</p><div class="looksg">' + D.HAM.lands.map(l => '<button class="' + (l === v.h.land ? 'on' : '') + '" data-lookpick="' + l + '"' + (l === v.h.land ? ' disabled' : '') + '><img src="art/ham/' + l + '-s.jpg' + V.ARTV + '" alt=""><b>' + t('land_' + l) + '</b><span>' + (l === v.h.land ? t('hamLookNow') : V.coin(G.econ.look)) + '</span></button>').join('') + '</div>');
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-duc],[data-vip],[data-viptry],[data-vipbuy],[data-ttab],[data-tclaim],[data-tgo],[data-qclaim],[data-fin],[data-qcancel],[data-look],[data-lookpick],[data-chome]');
    if (!el) return;
    const d = el.dataset;
    if ('duc' in d) { ducats(el.closest('#sheet') ? undefined : false); return; }   // from the bar above: no way back to the Menu; a link inside a sheet keeps what was
    if ('vip' in d) { vip(); return; }
    if ('viptry' in d) { const r = G.tryVip(); if (say(r)) { toast(t('vipTried')); V.snd('done'); } all(); if (window.VillageRaids && window.VillageRaids.open) window.VillageRaids.refresh(); vip(); return; }
    if (d.vipbuy) {   /* a week or a month costs a player's savings: one stray tap must not spend them (a single day goes at once) */
      const days = Number(d.vipbuy), price = G.vipInfo().prices[days], buy = () => { const r = G.buyVip(days); if (say(r)) { toast(t('vipBought', { n: t('vipD' + d.vipbuy) })); V.snd('done'); } all(); if (window.VillageRaids && window.VillageRaids.open) window.VillageRaids.refresh(); vip(); };
      if (days > 1 && G.duc >= price) V.ask(t('vipAsk', { n: t('vipD' + d.vipbuy), p: V.ducWord(price) }), buy, { title: t('vip') }); else buy();
      return;
    }
    if (d.ttab) { tasks(d.ttab); return; }
    if (d.tclaim) { const r = G.claim(d.tclaim); if (r.ok) { toast(got(r)); V.snd('coin'); } all(); tasks(null, true); return; }
    if (d.tgo) { const c = G.tasksInfo().find(x => x.id === d.tgo); if (c && c.step) V.goStep(c.step); return; }
    if (d.qclaim) { const [k, i] = d.qclaim.split(':'), r = G.claimQuest(k, Number(i)); if (r.ok) { toast(got(r)); V.snd('coin'); } all(); tasks(null, true); return; }
    if (d.fin) {
      const [kind, p, slot] = d.fin.split(':'), r = G.finish(kind, p, slot === undefined ? undefined : Number(slot));
      if (say(r)) { V.snd('done'); toast(r.finished.length ? r.finished.map(f => t('done', { b: t(f.id), l: t('level') + ' ' + f.level }) + (f.xp ? ' · ' + t('xpPlus', { n: num(f.xp) }) : '')).join(' · ') : t('finDone')); }
      all(); return;
    }
    if (d.qcancel) {
      const [p, i] = d.qcancel.split(':');
      const go = () => { if (say(G.cancelBuild(p, Number(i)))) toast(t('qCancelled')); all(); };
      if (Number(i) < 0) V.ask(t('qCancelSure', { p: Math.round(G.econ.refund * 100) }), go, { title: t('qCancel'), yes: t('qCancelYes'), danger: true }); else go();   // a started construction loses part of its price: ask first
      return;
    }
    if (d.look) { look(d.look); return; }
    if (d.lookpick) { const r = G.hamLook(lookId, d.lookpick); if (say(r)) { toast(t('hamLookDone')); V.snd('build'); $('modal').hidden = true; if (window.VillageHam) window.VillageHam.reload(); } all(); return; }
    if (d.chome !== undefined) { const r = G.cartsHome(d.chome || G.cur); if (say(r)) { toast(t('cartsBack')); V.snd('coin'); } all(); if (window.VillageRaids && window.VillageRaids.open) window.VillageRaids.refresh(); if (window.VillageRealm && window.VillageRealm.refresh) window.VillageRealm.refresh(); return; }
  });
  window.VillageCrown = { ducats, vip, tasks, look };
})();
