/* Village screen: the painted map with buildings on fixed plots, the resource bar, the task box and the building panel. */
(() => {
  'use strict';
  const demo = Number(new URLSearchParams(location.search).get('demo')) || 0;
  const D = window.VillageData, G = window.Village.create(demo ? { memory: true, demo } : {}), ART = window.VillageArt || {};
  const W = (ART.size || [1536, 1024])[0], H = (ART.size || [1536, 1024])[1];
  /* which settlement this page shows: the village, or (with ?town=port) the harbour; index.html swaps the pictures to match */
  const TOWN = D.TOWNS[window.TOWN] && G.state.towns[window.TOWN] ? window.TOWN : 'home', ADIR = TOWN === 'home' ? 'art/' : 'art/' + TOWN + '/', DIR = ADIR + 'b/', DIR1 = ADIR + 'b1/';
  /* Building pictures exist twice: normal (b1/) and double resolution (b/). The sharp ones are four times heavier, so they
     are fetched only when the screen can show the difference (a retina screen, or zooming in). Outlines (-m.png) are shared. */
  let sharp = false, laid = 0, zoomT = 0, swapT = 0;   // laid: the scale the map was last laid out at (a pinch scales it meanwhile)
  const PERF = window.VillagePerf; window.VillageView = { x: 0, y: 0, s: 0, ls: 0, vw: 0, vh: 0 };
  const sharpOnes = new Set(), fetching = new Set();   // building pictures already swapped to the sharp version / on their way
  if (window.TOWN !== 'home' && TOWN === 'home') { const q = new URLSearchParams(location.search); q.delete('town'); location.replace(location.pathname + (q.toString() ? '?' + q : '')); }
  const MINE = D.ORDER.filter(id => G.townOf(id) === TOWN), HALL = TOWN === 'home' ? 'hall' : D.TOWNS[TOWN].hall, MAXZOOM = TOWN === 'home' ? 3 : 2.2;
  const townJob = () => G.townJob(TOWN);
  G.focus(TOWN);   // the stock and the garrison on screen are this settlement's
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /* a settlement's name: the village, a town, or a small village */
  const pname = p => p === 'home' || !p ? t('village') : D.TOWNS[p] ? t(D.TOWNS[p].name) : (h => h ? esc(h.name) : '?')((G.state.hams || {})[p]);
  const many = () => G.places().length > 1;
  const bringBtn = c => window.VillageRealm ? window.VillageRealm.bringBtn(c) : '';
  /* what the land gives a small village: icons with percentages (long: with words) */
  const TBI = { wood: 'wood', stone: 'stone', silver: 'silver', food: 'food', cart: 'speed', build: 'hammer' };
  const tbHtml = (tb, long) => !tb ? '' : Object.keys(TBI).filter(k => tb[k]).map(k => '<span class="tb' + (tb[k] < 0 ? ' bad' : '') + '" title="' + t('tb_' + k) + '">' + icon(TBI[k]) + (tb[k] > 0 ? '+' : '−') + Math.abs(Math.round(tb[k] * 100)) + ' %' + (long ? ' ' + t('tb_' + k) : '') + '</span>').join('') +
    (tb.coast ? '<span class="tb" title="' + t('tbCoastT') + '"><img class="ic" src="art/ui/m-ship.webp" alt="">' + (long ? t('tbCoast') : '') + '</span>' : '');
  /* the small-village limit in words: "Vesnice 2 / 5 · od radnice 25 bez omezení", or with no limit any more "Vesnice 9 · bez omezení" */
  const hamLimit = (hi = G.hamInfo()) => hi.free ? t('hamCountFree', { n: hi.count }) : t('hamCount', { n: hi.count, m: hi.max }) + ' · ' + t('hamFreeAt', { n: hi.freeAt });
  const lackText = c => c.why === 'lacking' && c.need ? t('lackOf') + ' ' + Object.keys(c.need).map(k => icon(k) + num(c.need[k])).join(' ') : t(c.why, c);   // which resource is short, and by how much
  const $ = id => document.getElementById(id);
  let lang = G.state.lang || ((navigator.language || 'en').toLowerCase().startsWith('cs') ? 'cs' : 'en');
  let open = null, toastTimer = 0, sig = '', scale = 1, zoom = innerHeight > innerWidth ? 0 : window.TOWN !== 'home' ? 1.15 : 1.5, panX = 0,   /* a phone held upright already sees the map large */ panY = 0, drag = null;
  const ARTV = '?v=135', touches = new Map();   // ARTV: bump when pictures change so browsers fetch the new ones
  let lastBuildings = '';
  let viewed = false;
  const shown = {};   // which picture each plot showed last time, so only a newly finished building fades in

  const snd = name => { if (window.VillageSound) window.VillageSound.play(name); };
  const t = (key, vars) => { const far = typeof key === 'string' ? key.indexOf('@') : -1; if (far > 0) return t(key.slice(0, far)) + ' ' + (['', 'II', 'III', 'IV', 'V'][Math.abs(Number(key.slice(far + 1)))] || '');   // a camp in a far land
    let s = (D.TEXT[lang][key] ?? D.TEXT.en[key] ?? key); if (vars) for (const k of Object.keys(vars)) s = s.replace('{' + k + '}', vars[k]); return s; };
  const num = n => Math.floor(n).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-US');
  /* short form for the top bar: 2 400 116 -> 2,4 M */
  const short = n => n >= 1e6 ? (n / 1e6).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-US', { maximumFractionDigits: n >= 1e7 ? 1 : 2 }) + ' M' : n >= (innerWidth < 520 ? 1e4 : 1e5) ? Math.floor(n / 1000).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-US') + ' k' : num(n);
  const icon = (name, cls = '') => '<img class="ic ' + cls + '" src="art/ui/' + name + '.webp" alt="">';
  function clock(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s % 60).padStart(2, '0');
  }
  /* time left in words for long spans: 6 d 3 h, 5 h 12 min, 12 min */
  const left = ms => { const m = Math.max(0, Math.ceil(ms / 60000)); return m >= 1440 ? Math.floor(m / 1440) + ' d ' + Math.floor(m % 1440 / 60) + ' h' : m >= 60 ? Math.floor(m / 60) + ' h ' + m % 60 + ' min' : m + ' min'; };
  function dur(secs) {
    if (secs < 60) return secs + ' s';
    if (secs < 3600) return Math.floor(secs / 60) + ' min' + (secs % 60 ? ' ' + secs % 60 + ' s' : '');
    const m = Math.round(secs / 60);   // whole minutes first: 2 h 59 min 40 s is "3 h", never "2 h 60 min"
    return m >= 1440 * 3 ? Math.floor(m / 1440) + ' d ' + Math.floor(m % 1440 / 60) + ' h' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');
  }
  /* "12 min ago"; elements carrying data-ago keep themselves up to date (see tick) */
  const ago = at => { const m = Math.max(0, Math.floor((Date.now() - at) / 60000)); return m < 1 ? t('justNow') : t('agoT', { t: m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h ' + (m % 60 ? m % 60 + ' min' : '') : Math.floor(m / 1440) + ' d' }); };
  const agoEl = at => '<span data-ago="' + at + '">' + ago(at) + '</span>';
  function toast(text) {
    const el = $('toast'); el.textContent = text; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, Math.min(6000, 2600 + 40 * Math.max(0, String(text).length - 40)));   // a long note stays long enough to be read
  }
  /* dukáty: in words for short notes ("3 dukáty"), with the coin in panels */
  const ducWord = n => num(n) + ' ' + t(n === 1 ? 'duc1' : lang === 'cs' && n >= 2 && n <= 4 ? 'duc2' : lang === 'cs' ? 'duc5' : 'duc2');
  /* "1 018 bodů": the number with the right form of the word */
  const ptsWord = n => num(n) + ' ' + t(n === 1 ? 'pts1' : lang === 'cs' && n >= 2 && n <= 4 ? 'pts2' : 'pts5');
  const featName = f => t('ft_' + f.key + (f.n === 1 && D.TEXT.cs['ft_' + f.key + '1'] ? '1' : ''), { n: num(f.n) });   // "win your first raid", not "win 1 raids"
  const coin = (n, sign = '') => '<span class="dc">' + icon('ducat') + sign + num(n) + '</span>';
  const ducWhy = e => t('dl_' + e.why) + (e.why === 'region' && e.x !== null ? ': ' + t('rg' + e.x) : '');
  /* a reward as a row of icons: resources, dukáty, items and packages */
  const rewardHtml = (res, duc, items) => Object.keys(res || {}).filter(k => D.RES.includes(k) && res[k] > 0).map(k => '<span>' + icon(k) + '+' + num(res[k]) + '</span>').join('') + (duc ? coin(duc, '+') : '') +
    (items || []).filter(id => D.ITEMS[id]).map(id => '<span class="ri"><img class="ic" src="' + D.ITEMS[id].pic + ARTV + '" alt="">' + t(id) + '</span>').join('');
  /* a guided step in words, and where a tap on it leads */
  function stepLabel(s) {
    if (D.TEXT.cs['tk_' + s.id]) return t('tk_' + s.id);
    return s.kind === 'people' ? t('t_people', { n: s.n }) : s.kind === 'army' ? t('t_army', { n: s.n }) : s.kind === 'forts' ? t(s.n === 1 ? 't_forts1' : 't_forts', { n: s.n }) : s.kind === 'town' ? t('t_town', { b: t(D.TOWNS[s.what].name) }) : s.kind === 'tech' ? t('t_tech', { n: s.n })
      : s.kind === 'raid' ? t('t_raid', { b: t(s.what) }) : s.kind === 'units' ? t('t_units', { b: t('u_' + s.what) }) : s.n === 1 ? t('t_level1', { b: t(s.what) }) : t('t_level', { b: t(s.what), n: s.n });
  }
  const stepGo = s => s.go || (s.kind === 'level' ? s.what : s.kind === 'army' ? 'barracks' : s.kind === 'people' ? 'houses' : s.kind === 'tech' ? 'smithy' : 'region');
  /* the building a step points at, if any. `go: 'farm'` is the raid helper, not the farmstead (a building of the same name). */
  const stepBld = s => { const go = stepGo(s); return D.BUILDINGS[go] && !(s.go === 'farm') ? go : null; };
  function goStep(s) {
    const go = stepGo(s), C = window.VillageCrown, R = window.VillageRaids;
    $('modal').hidden = true;
    if (s.kind === 'town' && window.VillageRegion && window.VillageRegion.hint) { window.VillageRegion.hint(s.what); return; }   // a town is founded on land that suits it: the map opens on such a spot
    if (stepBld(s)) { if (G.townOf(go) !== TOWN) goTown(G.townOf(go)); else { open = go; focus(go); render(); } }   // the building may stand in another settlement
    else if (go === 'region') { if (window.VillageRegion) { if (s.id === 'g_raid' && !G.placeInfo('c1').last) window.VillageRegion.show('c1'); else window.VillageRegion.open(); } }   // the first raid: straight to the nearest camp
    else if (go === 'farm' || go === 'moves') { if (R) R[go](); }
    else if (go === 'pan') { if (window.VillagePan) window.VillagePan.open(); }
    else if (go === 'vip') { if (C) C.vip(); }
    else if (go === 'hero' || go === 'items') { if (window.VillageMenu) window.VillageMenu.go(go); }
    else if (go === 'list') drawList(false);
  }
  /* a step that is not simply "build this": what to do and why, the reward, and a button that leads there */
  function taskCard(s) {
    $('sheet').innerHTML = '<button class="x" data-shut aria-label="close">✕</button><h2>' + stepLabel(s) + '</h2><p class="desc tcard">' + t('th_' + s.id) + '</p>' + (s.n > 1 ? '<p class="time">' + num(Math.min(s.have, s.n)) + ' / ' + num(s.n) + '</p>' : '') +
      '<h3><span>' + t('reward') + '</span></h3><div class="cost gains">' + rewardHtml(s.reward, s.duc, [s.item]) + '</div><button class="go" data-tgo="' + s.chain + '">' + t('taskGo') + '</button><button class="mini wide" data-tasks>' + t('tasksAll') + '</button>';
    $('modal').hidden = false;
  }
  /* questions asked inside the game instead of the browser's own dialogs: ask(text, onYes, { title, yes, no, danger, input, max });
     with `input` the answer handed to onYes is the text typed in */
  const askEl = document.createElement('div'); askEl.id = 'ask'; askEl.hidden = true; document.body.appendChild(askEl);
  let askYes = null;
  function ask(text, onYes, o = {}) {
    askYes = onYes;
    askEl.innerHTML = '<div class="askbox"><h2>' + (o.title || t('askT')) + '</h2>' + (text ? '<p class="desc">' + text + '</p>' : '') + (o.input !== undefined ? '<input class="tname" id="askIn" maxlength="' + (o.max || 22) + '" value="' + esc(o.input) + '">' : '') +
      '<div class="menu"><button data-askno>' + (o.no || t(o.input !== undefined ? 'askCancel' : 'askNo')) + '</button><button class="' + (o.danger ? 'danger' : 'yes') + '" data-askyes>' + (o.yes || t(o.input !== undefined ? 'askSave' : 'askYes')) + '</button></div></div>';
    askEl.hidden = false;
    if (o.input !== undefined) { const i = $('askIn'); try { i.focus(); i.select(); } catch (e) { /* a phone may refuse the keyboard */ } }
  }
  const askDone = yes => { const f = askYes, v = $('askIn') ? $('askIn').value : true; askEl.hidden = true; askYes = null; if (yes && f) f(v); };
  askEl.addEventListener('click', e => { e.stopPropagation(); if (e.target === askEl || e.target.closest('[data-askno]')) askDone(false); else if (e.target.closest('[data-askyes]')) askDone(true); });
  askEl.addEventListener('keydown', e => { if (e.key === 'Enter') askDone(true); else if (e.key === 'Escape') askDone(false); });
  /* "finish now" for a construction ('build'), the research ('study') or a training queue ('train'): the price is on the button */
  const finBtn = (kind, p, slot) => { const f = G.finishInfo(kind, p, slot); return f.ok ? '<button class="mini fin' + (f.free ? ' free' : '') + '" data-fin="' + kind + ':' + p + (slot === undefined ? '' : ':' + slot) + '">' + (f.free ? t('finFree') : t('finNow') + ' ' + coin(f.price)) + '</button>' : ''; };
  /* the building queue of a settlement: the running construction, what waits behind it, and the buttons to finish or cancel */
  function queueHtml(p) {
    const q = G.queueInfo(p), now = Date.now(); if (!q.job && !q.list.length) return '';
    let html = '<h3><span>' + t('queueT') + ' ' + ((q.job ? 1 : 0) + q.list.length) + ' / ' + q.max + '</span></h3><div class="queue">';
    if (q.job) html += '<div class="qrow run"><div class="qinfo"><b>1. ' + t(q.job.id) + ' <em>' + q.job.to + '</em></b><span>' + t('queueRun') + ' · <i data-until="' + q.job.endAt + '">' + clock(q.job.endAt - now) + '</i></span></div>' + finBtn('build', p) + '<button class="mini qx" data-qcancel="' + p + ':-1" aria-label="' + t('qCancel') + '">✕</button></div>';
    q.list.forEach((x, i) => { html += '<div class="qrow"><div class="qinfo"><b>' + (i + 2) + '. ' + t(x.id) + ' <em>' + x.to + '</em></b><span>' + t('queueWait') + '</span></div><button class="mini qx" data-qcancel="' + p + ':' + i + '" aria-label="' + t('qCancel') + '">✕</button></div>'; });
    return html + '</div>' + (q.list.length ? '' : '<p class="desc qhint">' + t('queueHint') + '</p>');
  }
  const costRow = (c, s) => Object.keys(c).map(k => '<span class="' + (s.res[k] < c[k] ? 'lack' : '') + '">' + icon(k) + num(c[k]) + '</span>').join('<i></i>');
  /* The picture for a level: the highest stage that has been painted, at or below the stage the level calls for. */
  const artTier = (id, lv) => { let k = G.tier(lv); while (k > 1 && !(ART[id] && ART[id][k])) k--; return k; };
  const pct = (v, of) => (v / of * 100).toFixed(3) + '%';
  const box = b => 'left:' + pct(b.x, W) + ';top:' + pct(b.y, H) + ';width:' + pct(b.w, W) + ';height:' + pct(b.h, H);

  /* ---------- map ---------- */
  /* On a phone the bars cover the top and bottom of the valley, so it may be zoomed out until all of it fits between them
     (the strips under the bars stay dark). On a wide screen the width already decides and nothing changes. */
  function bars() {
    const vh = $('stage').clientHeight, r = $('res'), n = $('nav');
    if ($('stage').clientWidth >= 860 || !r || !n) return { top: 0, bot: 0 };
    return { top: Math.max(0, r.getBoundingClientRect().bottom + 4), bot: Math.max(0, vh - n.getBoundingClientRect().top) };
  }
  function minZoom() {
    const vw = $('stage').clientWidth, vh = $('stage').clientHeight, b = bars(), base = Math.max(vw / W, vh / H);
    return Math.min(1, Math.max(.6, Math.max(vw / W, (vh - b.top - b.bot) / H) / base));
  }
  function fit() {
    const vw = $('stage').clientWidth, vh = $('stage').clientHeight;
    zoom = zoom ? Math.max(minZoom(), zoom) : minZoom();   // 0 = a phone held upright opens zoomed out as far as it may
    scale = Math.max(vw / W, vh / H) * zoom;
    const map = $('map');
    map.classList.toggle('far', scale < .42);   // zoomed far out: chips shrink to their level number
    map.style.width = W * scale + 'px'; map.style.height = H * scale + 'px'; laid = scale; clearTimeout(zoomT); zoomT = 0;
    if (panX === 0 && panY === 0) {
      const v = (new URLSearchParams(location.search).get('view') || '').split(',').map(Number);   // ?view=x,y,zoom opens the map at a given spot
      if (v.length === 3 && v.every(Number.isFinite) && !viewed) { viewed = true; zoom = Math.min(MAXZOOM, Math.max(1, v[2])); scale = Math.max(vw / W, vh / H) * zoom; map.style.width = W * scale + 'px'; map.style.height = H * scale + 'px'; laid = scale; panX = vw / 2 - v[0] * scale; panY = vh / 2 - v[1] * scale; }
      else if (TOWN !== 'home') { panX = vw / 2 - W / 2 * scale; panY = vh / 2 - H * .45 * scale; }
      else { panX = vw / 2 - 760 * scale; panY = vh / 2 - 1000 * scale; }   // start over the old village by the river
    }
    move(0, 0);
  }
  function move(dx, dy) {
    const vw = $('stage').clientWidth, vh = $('stage').clientHeight;
    // With the building panel open the map may slide further, so the chosen building is not hidden behind it.
    const side = open && vw >= 860 ? 400 : 0, low = open && vw < 860 ? vh * .58 : 0;
    const loose = Math.min(1, (zoom - 1) * 3);   // zoomed in: room to pull the map edge out from under the bars; at zoom 1: none
    let top = Math.min(90, vh * .12) * loose, bottom = Math.min(110, vh * .14) * loose;
    if (zoom < 1) { const b = bars(), u = Math.min(1, (1 - zoom) / Math.max(.01, 1 - minZoom())); top = b.top * u; bottom = b.bot * u; }   // zoomed out below 1: the valley may sit between the bars
    panX = Math.min(0, Math.max(vw - W * scale - side, panX + dx)); panY = Math.min(top, Math.max(vh - H * scale - Math.max(low, bottom), panY + dy));
    // While fingers pinch, the map is only scaled (one layer, no new layout); the real layout follows once they rest.
    $('map').style.transform = 'translate(' + panX + 'px,' + panY + 'px)' + (laid && laid !== scale ? ' scale(' + scale / laid + ')' : '');
    const V = window.VillageView; V.x = panX; V.y = panY; V.s = scale; V.ls = laid || scale; V.vw = vw; V.vh = vh;   // for the effects layer: where the view is
    if (!tilesDue) { tilesDue = true; requestAnimationFrame(groundTiles); }
    if (!sharp && scale * Math.min(window.devicePixelRatio || 1, PERF && PERF.lite ? 1.5 : 9) > 1.15) sharpen();   // Plynulost: a phone keeps the lighter pictures until zoomed in
  }
  /* From here on the screen can show double resolution: sharp landscape squares, and sharp pictures for the buildings in view. */
  function sharpen() { sharp = true; if (!tilesDue) { tilesDue = true; requestAnimationFrame(groundTiles); } }
  /* The landscape is a light overview picture plus sharp squares (512 map units each) laid over it. Only the squares
     in view are fetched, so a phone never has to download or hold the whole painting. */
  const TILE = 512, TDIR = ADIR + 'tiles', tiles = new Map();   // tiles/ = double resolution, tiles1/ = normal
  let tilesDue = false;
  function groundTiles() {
    tilesDue = false;
    const vw = $('stage').clientWidth, vh = $('stage').clientHeight, keep = new Set(), box = $('gtiles');
    if (scale * (window.devicePixelRatio || 1) > .3) {   // the overview alone is sharp enough only when zoomed far out on a plain screen
      const c0 = Math.max(0, Math.floor(-panX / scale / TILE)), c1 = Math.min(Math.ceil(W / TILE) - 1, Math.floor((vw - panX) / scale / TILE));
      const r0 = Math.max(0, Math.floor(-panY / scale / TILE)), r1 = Math.min(Math.ceil(H / TILE) - 1, Math.floor((vh - panY) / scale / TILE));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const key = (sharp ? 's' : 'n') + c + '-' + r; keep.add(key);
        if (tiles.has(key)) continue;
        const im = new Image(); im.draggable = false; im.alt = ''; im.decoding = 'async';
        if (sharp) im.style.zIndex = 1;   // sharp squares lie over the normal ones they replace
        im.style.cssText += 'left:' + (c * TILE / W * 100) + '%;top:' + (r * TILE / H * 100) + '%;width:' + (TILE / W * 100 + .02) + '%;height:' + (TILE / H * 100 + .04) + '%';
        im.src = TDIR + (sharp ? '/' : '1/') + 'g-' + c + '-' + r + '.jpg' + ARTV;
        box.appendChild(im); tiles.set(key, im);
      }
    }
    if (sharp) for (const id of MINE) {   // buildings in view get their sharp picture; it is swapped in once it has arrived, so nothing blinks
      const t = shown[id], a = t && ART[id] && ART[id][t], key = id + '-' + t;
      if (!a || sharpOnes.has(key) || fetching.has(key)) continue;
      if ((a.x + a.w) * scale + panX < -200 || a.x * scale + panX > vw + 200 || (a.y + a.h) * scale + panY < -200 || a.y * scale + panY > vh + 200) continue;
      fetching.add(key);
      const im = new Image(); im.src = DIR + key + '.jpg' + ARTV;
      im.decode().then(() => { sharpOnes.add(key); fetching.delete(key); if (!swapT) swapT = setTimeout(() => { swapT = 0; lastBuildings = ''; drawMap(); }, 150); }, () => fetching.delete(key));   // decoded off the main thread first; several arrivals make one redraw
    }
    if (tiles.size > 14) for (const [key, im] of tiles) if (!keep.has(key)) { im.remove(); tiles.delete(key); }   // let go of squares far out of view
  }
  function focus(id) {
    const p = ART[id] && ART[id].plot; if (!p) return;
    const vw = $('stage').clientWidth, vh = $('stage').clientHeight, side = vw >= 860 ? 400 : 0, low = vw >= 860 ? 0 : vh * .6;
    panX = (vw - side) / 2 - (p.x + p.w / 2) * scale; panY = (vh - low) / 2 - (p.y + p.h / 2) * scale; move(0, 0);
  }
  /* Zoom in or out around a point on the screen (mouse wheel, pinch, double tap). 1 = whole height of the valley visible. */
  function zoomAt(factor, cx, cy) {
    const next = Math.min(MAXZOOM, Math.max(minZoom(), zoom * factor));
    if (next === zoom) return;
    const k = next / zoom, mx = (cx - panX), my = (cy - panY);
    zoom = next; panX = cx - mx * k; panY = cy - my * k;
    scale = Math.max($('stage').clientWidth / W, $('stage').clientHeight / H) * zoom; move(0, 0);   // at once: the scaled layer
    clearTimeout(zoomT); zoomT = setTimeout(fit, 160);   // then the sharp layout, when the zoom has rested
  }
  function drawMap() {
    const s = G.state, job_ = townJob(), task_ = G.taskInfo(), goalId = task_ && !task_.done ? stepBld(task_) : null;
    let html = '', spots = '';   // all buildings first, labels on top of them
    for (const r of (ART.roads || [])) html += '<div class="bld" style="' + box(r) + ';background-image:url(' + DIR + r.name + '.jpg' + ARTV + ');-webkit-mask-image:url(' + DIR + r.name + '-m.png' + ARTV + ');mask-image:url(' + DIR + r.name + '-m.png' + ARTV + ')"></div>';   // footpaths lie under everything
    // far buildings first, near ones last, so a house in front overlaps the one behind it
    const order = MINE.filter(id => ART[id]).sort((p, q) => { const bp = ART[p].plot, bq = ART[q].plot; return (bp.y + bp.h) - (bq.y + bq.h); });   // by where the plot lies, so the order never changes as buildings grow
    for (const id of order) {
      const a = ART[id];
      const lv = s.lv[id], tier = artTier(id, lv), job = job_ && job_.id === id ? job_ : null, locked = !G.unlocked(id);
      if (tier && a[tier]) html += '<div class="bld' + (shown[id] !== undefined && shown[id] !== tier ? ' fresh' : '') + '" style="' + box(a[tier]) + ';z-index:' + Math.round(a.plot.y + a.plot.h * .82) + ';background-image:url(' + (sharpOnes.has(id + '-' + tier) ? DIR : DIR1) + id + '-' + tier + '.jpg' + ARTV + ');-webkit-mask-image:url(' + DIR + id + '-' + tier + '-m.png' + ARTV + ');mask-image:url(' + DIR + id + '-' + tier + '-m.png' + ARTV + ')"></div>';
      shown[id] = tier;
      const can = G.check(id).ok, goal = goalId === id;   // the building the current task asks for is pointed out
      spots += '<button class="spot' + (open === id ? ' on' : '') + '" data-open="' + id + '" style="' + box(a.plot) + '" aria-label="' + t(id) + '">' +
        '<span class="chip' + (locked ? ' locked' : job ? ' busy' : lv ? '' : ' new') + (can ? ' can' : '') + (goal && !job ? ' goal' : '') + '">' + (locked ? '<b>' + t(id) + '</b><em>' + t('level') + ' ' + ((D.BUILDINGS[id].needHall || 0) + 1) + '</em>' : job ? icon('hammer') + '<b data-until="' + job.endAt + '">' + clock(job.endAt - Date.now()) + '</b>' : lv ? '<b>' + t(id) + '</b><em>' + lv + '</em>' : '<b>＋ ' + t(id) + '</b>') + '</span></button>';
    }
    if (html !== lastBuildings) { $('layer').innerHTML = html; lastBuildings = html; }   // buildings are only redrawn when one changes
    $('spots').innerHTML = spots;
    if (sharp && !tilesDue) { tilesDue = true; requestAnimationFrame(groundTiles); }   // a newly built stage may need its sharp picture
    if (window.VillageFx) window.VillageFx.update({ shown: Object.assign({}, shown), job: job_, rates: G.status().rate, people: s.people });
  }

  /* ---------- hud ---------- */
  /* The bars are checked twice a second but written only when their text changed: rewriting a button under a finger
     (between touch down and touch up) swallows the tap. */
  const put = (el, html) => { if (el._html !== html) { el._html = html; el.innerHTML = html; } };
  /* entered from Panství (the page reloaded into this settlement): a chip leads straight back there */
  let fromPan = false; try { fromPan = sessionStorage.getItem('lb.fromPan') === '1'; sessionStorage.removeItem('lb.fromPan'); } catch (e) { /* private mode */ }
  function hud() {
    const s = G.state, st = G.status();
    $('vName').textContent = t(TOWN === 'home' ? 'village' : D.TOWNS[TOWN].name); $('vLevel').textContent = t('level') + ' ' + (s.lv[HALL] + (TOWN === 'home' ? 1 : 0));
    const tb = $('townBtn'), nx = nextTown(); tb.hidden = nx === TOWN; tb.textContent = '➜ ' + t(nx === 'home' ? 'village' : D.TOWNS[nx].name);
    put($('res'), D.RES.map(k => '<span class="' + (s.res[k] >= st.cap ? 'full' : '') + '" title="' + t(k) + ' · +' + num(st.rate[k]) + ' ' + t('perHour') + '">' + icon(k) + '<b>' + short(s.res[k]) + '</b><small>+' + short(st.rate[k]) + '</small></span>').join('') +
      '<span class="' + (st.mouths >= st.food ? 'full' : '') + '" title="' + t('food') + '">' + icon('food') + '<b>' + st.mouths + '</b><small>/ ' + st.food + '</small></span>' +
      '<span title="' + t('people') + '">' + icon('people') + '<b>' + Math.floor(s.people) + '</b><small>/ ' + st.beds + '</small></span>' +
      '<span class="duc" data-duc title="' + t('duc') + '">' + icon('ducat') + '<b>' + short(G.duc) + '</b></span>' +   // dukáty are the realm's, not this store's
      '<span class="rname">' + (many() ? '<i class="rnm"><b>' + pname(G.cur) + '</b> · </i>' : '') + '<em class="rlv">' + $('vLevel').textContent + ' · </em>' + t('storeCap') + ' ' + short(st.cap) +
      (nx === TOWN ? '' : '<button class="rtown" data-town>' + tb.textContent + '</button>') + '</span>');   // whose stock this is, and how much it holds; on a phone also the level and the next town (the crest and the town button are hidden there)
    const pb = $('panBack'); if (pb && fromPan && pb.hidden) { pb.textContent = '↩ ' + t('panBack'); pb.hidden = false; }
    const vb = $('vipBtn'); vb.hidden = !G.vip; if (G.vip) put(vb, icon('vip') + '<b>' + t('vipShort') + '</b> <span>' + left(G.vipUntil - Date.now()) + '</span>');
    const task = G.taskInfo(), el = $('task'), wait = G.claimable(), more = '<em class="tmore' + (wait ? ' has' : '') + '" data-tasks aria-label="' + t('tasksT') + '">☰' + (wait ? '<i>' + wait + '</i>' : '') + '</em>';
    if (!task) { put(el, icon('crest', 'big') + '<div><small>' + t('task') + '</small><b>' + t('allTasks') + '</b><span>' + t('allTasksSub') + '</span></div>' + more); el.classList.remove('done'); }
    else {
      put(el, icon('hammer', 'big') + '<div><small>' + (task.done ? t('taskDone') : t('task')) + '</small><b>' + stepLabel(task) + '</b><span class="rew">' + rewardHtml(task.reward, task.duc, [task.item]) + '</span></div>' + more);
      el.classList.toggle('done', task.done);
    }
    const warn = st.eff < 1 ? t('shortHands', { p: Math.round(st.eff * 100) }) + ' ›' : '';
    if ($('warn').textContent !== warn) $('warn').textContent = warn; $('warn').hidden = !warn; $('warn').dataset.open = st.mouths >= st.food ? 'farm' : 'houses';   // a tap leads to what brings more hands
    /* an attack on the way stays on screen with its countdown until it lands; a tap opens the list of attacks */
    const inc = G.incoming()[0], ab = $('alarmBtn'); ab.hidden = !inc;
    if (inc) { const where = inc.kind === 'raid' ? pname(inc.target) : t(inc.target), key = inc.bot + inc.at + lang + G.incoming().length; if (ab.dataset.k !== key) { ab.dataset.k = key; ab.innerHTML = '⚔ ' + t('alarmPill', { b: where }) + ' <span data-until="' + inc.at + '">' + clock(inc.at - Date.now()) + '</span>' + (G.incoming().length > 1 ? ' <em>+' + (G.incoming().length - 1) + '</em>' : '') + ' ›'; } }
    const ev = G.eventInfo(), eb = $('eventBtn'), bo = G.boost, bb = $('boost');
    eb.hidden = !ev; if (ev && eb.textContent !== '✦ ' + t(ev.id)) eb.textContent = '✦ ' + t(ev.id);
    bb.hidden = !bo; if (bo && bb.dataset.k !== bo.id + bo.until + lang) { bb.dataset.k = bo.id + bo.until + lang; bb.innerHTML = t(bo.id) + ' · +' + Math.round((bo.mult - 1) * 100) + ' % ' + t('b_' + bo.kind) + ' · <span data-until="' + bo.until + '">' + clock(bo.until - Date.now()) + '</span>'; }
  }
  /* ---------- daily reward and events ---------- */
  let dailySeen = false;
  const gainRow = g => Object.keys(g).filter(k => g[k] > 0).map(k => '<span>' + icon(k) + '+' + num(g[k]) + '</span>').join('');
  function dailyBox() {
    const d = G.dailyInfo(); dailySeen = true;
    const days = n => '<div class="days">' + D.DAILY.map((_, i) => '<i class="' + (i + 1 < n ? 'had' : i + 1 === n ? 'now' : '') + '">' + (i + 1) + '</i>').join('') + '</div>';
    $('sheet').innerHTML = '<img class="banner" src="art/events/daily.jpg' + ARTV + '" alt=""><h2>' + t('daily') + '</h2><p class="desc">' + t('dailySub', { n: (d.keep || d).streak }) + '</p>' + days(d.keep ? d.keep.streak : d.streak) +
      (d.keep ? '<p class="desc">' + t('dailyMissed') + '</p><div class="cost gains">' + rewardHtml(d.keep.reward, d.keep.duc, d.keep.items) + '</div><button class="go two" data-daily="keep">' + t('dailyKeep', { n: d.keep.streak }) + ' ' + coin(d.keep.price) + '</button><h3><span>' + t('dailyFrom1') + '</span></h3>' : '') +
      '<div class="cost gains">' + rewardHtml(d.reward, d.duc, d.items) + '</div><button class="' + (d.keep ? 'mini wide' : 'go') + '" data-daily>' + t(d.keep ? 'dailyFrom1' : 'dailyTake') + '</button>';
    $('modal').hidden = false;
  }
  function welcomeBox() {
    $('sheet').innerHTML = '<img class="banner" src="art/events/e_pilgrims.jpg' + ARTV + '" alt=""><h2 class="one">' + t('welcome') + '</h2>' + [1, 2, 3, 4].map(i => '<p class="desc tip"><b>' + i + '</b>' + t('tip' + i) + '</p>').join('') + '<button class="go" data-welcome>' + t('letsGo') + '</button>';
    $('modal').hidden = false;
  }
  function eventBox() {
    const e = G.eventInfo(); if (!e) return;
    const bot = e.bot && D.BOTS.find(x => x.id === e.bot), pays = Object.keys(e.pay);
    $('sheet').innerHTML = '<button class="x" data-shut aria-label="close">✕</button><img class="banner" src="art/events/' + e.id + '.jpg' + ARTV + '" alt=""><h2>' + t(e.id) + '</h2><p class="desc">' + (bot ? bot.who + ' (' + bot.town + '): ' : '') + t('ed_' + e.id.slice(2)) + '</p>' +
      (pays.length ? '<h3><span>' + t('youGive') + '</span></h3><div class="cost">' + costRow(e.pay, G.state) + '</div><h3><span>' + t('youGet') + '</span></h3>' : '') +
      (Object.keys(e.gain).length || e.people ? '<div class="cost gains">' + gainRow(e.gain) + (e.people ? '<span>' + icon('people') + '+' + e.people + '</span>' : '') + '</div>' : '') +
      '<p class="time">' + t('eventLeft') + ' <b data-until="' + e.until + '">' + clock(e.until - Date.now()) + '</b></p><button class="go" data-event>' + t('eventTake') + '</button>';
    $('modal').hidden = false;
  }

  /* ---------- building panel ---------- */
  function rows(id, lv, to) {
    const show = r => (r.plus ? '+' : '') + num(r.value) + (r.unit === 'h' ? ' ' + t('perHour') : r.unit === '%' ? ' %' : '');
    const now = G.effects(id, lv), next = G.effects(id, to);
    return next.map((r, i) => '<div class="stat"><span>' + icon(r.icon) + t(r.key) + '</span><b>' + show(now[i]) + '</b><i>→</i><b class="up">' + show(r) + '</b></div>').join('');
  }
  const unitsOf = id => Object.keys(D.UNITS).filter(k => D.UNITS[k].at === id);
  /* ---------- army: recruiting with a chosen number, training in progress, the army overview ---------- */
  const qty = {};   // how many of each unit the player has dialled in
  const uimg = (u, cls = '') => '<img class="uimg ' + cls + '" data-unit="' + u + '" src="art/units/' + u + '.jpg' + ARTV + '" alt="">';   // tap a portrait for the unit's card
  const speedText = u => t('speedPer', { t: dur(G.speedOf(u)) });   // how long the unit needs for 1000 map pixels
  const unitStats = u => { const U = D.UNITS[u]; if (U.ship) return (U.att ? t('att') + ' <b>' + U.att + '</b> · ' : '') + '<b>' + U.hold + '</b> ' + t('holdL') + ' · ' + t('carry') + ' <b>' + num(U.carry) + '</b> · ◷ <b>' + speedText(u) + '</b>'; return t('att') + ' <b>' + U.att + '</b> · ' + t('def') + ' <b>' + U.dInf + '</b>/<b>' + U.dCav + '</b>' + (U.carry ? ' · ' + t('carry') + ' <b>' + U.carry + '</b>' : '') + ' · ◷ <b>' + speedText(u) + '</b>'; };
  function armyHtml(id) {
    const s = G.state, now = Date.now(), st = G.status();
    let html = '<h3><span>' + t('army') + ' ' + st.army + ' · ' + t('armyAtt') + ' ' + num(G.powerOf(s.army)) + ' · ' + t('armyDef') + ' ' + num(G.homeDefence()) + '</span></h3>';
    if (s.train.length) {
      const by = {}; for (const x of s.train) by[x.type] = (by[x.type] || 0) + 1;
      const first = s.train[0], last = s.train[s.train.length - 1], each = G.unitSecs(first.type) * 1000;
      html += '<p class="desc trn"><b>' + t('training') + ':</b> ' + Object.keys(by).map(u => by[u] + '× ' + t('u_' + u)).join(', ') + '</p>' +
        '<div class="prog"><i data-from="' + (first.endAt - each) + '" data-to="' + first.endAt + '"></i><b>' + t('u_' + first.type) + ' · <span data-until="' + first.endAt + '">' + clock(first.endAt - now) + '</span>' + (s.train.length > 1 ? ' · ' + t('allIn') + ' <span data-until="' + last.endAt + '">' + clock(last.endAt - now) + '</span>' : '') + '</b></div><div class="finrow">' + finBtn('train', TOWN) + '</div>';
    }
    for (const k of unitsOf(id)) {
      const U = Object.assign({}, D.UNITS[k], { cost: G.unitCost(k) }), max = G.maxRecruit(k), locked = s.lv[U.at] < U.need;   // the nobleman's price grows with every village
      const n = qty[k] = Math.max(1, Math.min(qty[k] || 1, Math.max(1, max))), c = G.canRecruit(k, n);
      html += '<div class="ucard' + (locked ? ' locked' : '') + '">' + uimg(k) + '<div class="uinfo"><b>' + t('u_' + k) + ' <em>×' + s.army[k] + '</em></b><span>' + unitStats(k) + '</span>' +
        '<span>' + Object.keys(U.cost).map(r => icon(r) + U.cost[r]).join(' ') + ' · ◷ ' + dur(G.unitSecs(k)) + '</span>' + (U.noble ? '<span class="unote">' + t('nobleNote') + ' ' + t('nobleDear', { p: Math.round((G.nobleGrow - 1) * 100), n: G.hamInfo().count }) + '</span>' : '') + '</div>' +
        (locked ? '<p class="why">' + t(U.at) + ' ' + t('needLevel', { n: U.need }) + '</p>' :
          '<div class="uqty"><button class="step" data-qstep="' + k + ':-1">−</button><input class="cnt" type="number" inputmode="numeric" min="1" max="' + Math.max(1, max) + '" value="' + n + '" data-qin="' + k + '"><button class="step" data-qstep="' + k + ':1">+</button>' +
          '<button class="step wide" data-qmax="' + k + '">' + t('maxBtn') + ' ' + max + '</button></div>' +
          '<button class="mini rec" data-rec="' + k + '"' + (c.ok ? '' : ' disabled') + '><b>' + t(U.ship ? 'buildShip' : 'recruit') + ' ' + n + '×</b><small>' + Object.keys(U.cost).map(r => icon(r) + num(U.cost[r] * n)).join(' ') + ' ' + icon('people') + n + ' · ◷ ' + dur(G.unitSecs(k) * n) + '</small></button>' +
          (c.ok ? '' : '<p class="why">' + lackText(c) + '</p>' + bringBtn(c))) + '</div>';
    }
    html += '<div class="acts2"><button class="mini" data-army>' + t('armyView') + '</button><button class="mini" data-region>' + t('openMap') + '</button></div>' + (many() ? '<button class="mini wide" data-rmove="' + TOWN + '">' + t('moveArmy') + '</button>' : '');
    return html;
  }
  /* a unit's own card: the big portrait, what it is good at, all its numbers */
  function drawUnit(u) {
    const U = Object.assign({}, D.UNITS[u], { cost: G.unitCost(u) }), s = G.state, row = (label, value) => '<div class="stat"><span>' + label + '</span><b>' + value + '</b></div>';
    $('sheet').innerHTML = '<button class="x" data-shut aria-label="close">✕</button><img class="portrait" src="art/units/' + u + '.jpg' + ARTV + '" alt=""><h2>' + t('u_' + u) + ' <small>×' + s.army[u] + '</small></h2><p class="desc">' + t('ud_' + u) + '</p><div class="stats">' +
      row(t('att'), U.att + ' (' + t(U.kind === 'cav' ? 'kindCav' : U.ship ? 'kindShip' : 'kindInf') + ')') + (U.ship ? row(t('holdL'), U.hold) : row(t('defInf'), U.dInf) + row(t('defCav'), U.dCav)) + row(t('carry'), num(U.carry)) + row(t('speedL'), speedText(u)) +
      row(t('cost'), Object.keys(U.cost).map(r => icon(r) + U.cost[r]).join(' ')) + row(t('trainTime'), dur(G.unitSecs(u))) + row(t('where'), t(U.at) + ' · ' + t('needLevel', { n: U.need })) + '</div><button class="go" data-shut>' + t('ok') + '</button>';
    $('modal').hidden = false;
  }
  /* everything about the army on one sheet: who is home, in training and away */
  function drawArmy() {
    const s = G.state, now = Date.now(), st = G.status(), away = {}, training = {};
    for (const m of s.region.marches) if ((m.from || 'home') === G.cur) for (const u of Object.keys(m.left || m.sent)) away[u] = (away[u] || 0) + (m.left || m.sent)[u];   // this settlement's own parties and recruits
    for (const x of s.train) if (G.townOf(D.UNITS[x.type].at) === G.cur) training[x.type] = (training[x.type] || 0) + 1;
    let html = '<button class="x" data-shut aria-label="close">✕</button><h2>' + t('army') + (many() ? ' <small>' + pname(G.cur) + '</small>' : '') + '</h2><p class="desc">' + t('armyAtt') + ' <b>' + num(G.powerOf(s.army)) + '</b> · ' + t('armyDef') + ' <b>' + num(G.homeDefence()) + '</b> · ' + icon('food') + st.mouths + ' / ' + st.food + '</p><div class="ugrid">';
    for (const u of Object.keys(D.UNITS)) {
      const U = D.UNITS[u], have = s.army[u] + (away[u] || 0) + (training[u] || 0);
      html += '<div class="utile' + (have ? '' : ' none') + '">' + uimg(u) + '<b>' + t('u_' + u) + '</b><em>' + num(s.army[u]) + '</em>' +
        '<small>' + (training[u] ? '+' + training[u] + ' ' + t('inTraining') : '') + (training[u] && away[u] ? ' · ' : '') + (away[u] ? away[u] + ' ' + t('awayNow') : '') + (!training[u] && !away[u] ? unitStats(u) : '') + '</small>' +
        (s.lv[U.at] < U.need ? '<small class="lock">' + t(U.at) + ' ' + t('needLevel', { n: U.need }) + '</small>' : '') + '</div>';
    }
    html += '</div>';
    if (s.region.marches.length) {   // with hundreds of parties out: totals, and the targets with the most parties; every party is in the movement overview
      const mv = G.moves(), top = [...mv.by.entries()].sort((x, y) => (y[1].out + y[1].back) - (x[1].out + x[1].back)).slice(0, 8);
      html += '<h3><span>' + t('parties', { n: num(mv.n), m: num(mv.max) }) + '</span></h3><p class="desc">' + t('mvOut') + ' <b>' + num(mv.out) + '</b> · ' + t('mvBack') + ' <b>' + num(mv.back) + '</b>' + (mv.back ? ' · ' + t('mvHome') + ' ' + D.RES.map(k => icon(k) + num(mv.home[k])).join(' ') : '') + '</p>';
      for (const [id, x] of top) {
        const bot = D.BOTS.find(b => b.id === id), until = x.out ? x.hit : x.home;
        html += '<div class="unit"><div><b>' + (bot ? bot.town : t(id)) + '</b><span>' + (x.out ? x.out + '× ' + t('marchOut') : '') + (x.out && x.back ? ' · ' : '') + (x.back ? x.back + '× ' + t('marchBack') : '') + '</span></div><b data-until="' + until + '">' + clock(until - now) + '</b></div>';
      }
      if (mv.by.size > top.length) html += '<p class="desc">' + t('andMore', { n: mv.by.size - top.length }) + '</p>';
    }
    if (many()) html += '<p class="desc">' + t('armyRealm', { n: num(st.army) }) + '</p><div class="acts2"><button class="mini" data-rmove="' + G.cur + '">' + t('moveArmy') + '</button><button class="mini" data-realm>' + t('pan') + '</button></div>';
    $('sheet').innerHTML = html + '<div class="menu"><button data-moves>' + t('moves') + '</button><button data-farm>' + t('farmH') + '</button><button data-region>' + t('openMap') + '</button></div>';
    $('modal').hidden = false;
  }
  function researchHtml() {
    const s = G.state, now = Date.now();
    let html = '<h3><span>' + t('research') + '</span></h3>';
    if (s.study) html += '<div class="prog"><i data-from="' + s.study.startAt + '" data-to="' + s.study.endAt + '"></i><b>' + t(s.study.id) + ' ' + s.study.to + ' · <span data-until="' + s.study.endAt + '">' + clock(s.study.endAt - now) + '</span></b></div><div class="finrow">' + finBtn('study', 'home') + '</div>';
    for (const id of Object.keys(D.RESEARCH)) {
      const i = G.techInfo(id), max = i.why === 'maxed';
      html += '<div class="unit"><img class="uimg sm" src="art/tech/' + id + '.jpg' + ARTV + '" alt=""><div><b>' + t(id) + ' <em>' + i.level + '</em></b><span>+' + i.now + ' %' + (max ? '' : ' → <i class="up">+' + i.next + ' %</i>') + ' ' + t('rd_' + id.slice(2)) + (max ? '' : '<br>' + dur(i.secs) + ' · ' + Object.keys(i.cost).map(r => icon(r) + num(i.cost[r])).join(' ')) + '</span></div>' +
        '<button class="mini" data-study="' + id + '"' + (i.ok ? '' : ' disabled') + '>' + (max ? t('maxed') : i.why === 'needSmithy' ? t('needSmithy', i) : i.why === 'studying' ? t('studying') : t('study')) + '</button></div>' + (i.need ? bringBtn({ why: 'lacking', at: 'home', need: i.need }) : '');
    }
    return html;
  }
  function tradeHtml() {
    const s = G.state, lot = G.tradeLot(), get = Math.round(lot * G.tradeRate(s.lv.market));
    let html = '<h3><span>' + t('trade') + '</span></h3>';
    for (const a of D.RES) for (const b of D.RES) if (a !== b)
      html += '<div class="unit"><div><b>' + icon(a) + ' ' + num(lot) + ' → ' + icon(b) + ' ' + num(get) + '</b></div><button class="mini" data-trade="' + a + ':' + b + '"' + (s.res[a] >= lot ? '' : ' disabled') + '>' + t('trade') + '</button></div>';
    return html;
  }
  function drawPanel() {
    const el = $('panel');
    if (!open) { el.hidden = true; return; }
    const s = G.state, id = open, lv = s.lv[id], plan = G.planned(id), max = plan >= G.maxLevel(id), to = Math.min(G.maxLevel(id), plan + 1), chk = G.check(id), job_ = townJob(), job = job_ && job_.id === id ? job_ : null;   // plan: the level once everything ordered is built
    const thumb = (level, label) => { const tr = artTier(id, level); return '<figure>' + (tr ? '<img src="' + DIR1 + id + '-' + tr + '.jpg' + ARTV + '" alt="">' : '<div class="plot">' + t('empty') + '</div>') + '<figcaption>' + label + '</figcaption></figure>'; };
    /* the building's card: what it belongs to, what it does, what it gives right now */
    const B = D.BUILDINGS[id], town = G.townOf(id), show = r => (r.plus ? '+' : '') + num(r.value) + (r.unit === 'h' ? ' ' + t('perHour') : r.unit === '%' ? ' %' : '');
    const nowRows = G.effects(id, Math.max(1, lv)).map(r => '<div class="stat"><span>' + icon(r.icon) + t(r.key) + '</span><b>' + show(r) + '</b></div>').join('');
    const hallUnlocks = id === HALL ? MINE.filter(b => (D.BUILDINGS[b].needHall || 0) === lv + 1).map(b => t(b)) : [];
    const extra = [unitsOf(id).length ? t('unlocksU') + ': ' + unitsOf(id).map(u => t('u_' + u)).join(', ') : '', id === 'market' ? t('alsoDoes') + ': ' + t('doTrade') : '', id === 'smithy' ? t('alsoDoes') + ': ' + t('doStudy') : '', id === 'pyard' ? t('alsoDoes') + ': ' + t('doSea') : '',
      hallUnlocks.length ? t('unlocksB') + ': ' + hallUnlocks.join(', ') : ''].filter(Boolean);
    /* three parts: the card, what the building does (recruiting, trade, research: shown first, it is why the panel was opened)
       and the next level. A plot with nothing on it gets the short form, so the Build button is in view on a phone. */
    const head = '<button class="x" data-close aria-label="close">✕</button><h2>' + t(id) + '</h2><p class="tags"><span class="cat">' + t(B.cat) + '</span><span>' + t(town === 'home' ? 'village' : D.TOWNS[town].name) + '</span><span>' + (lv ? t('level') + ' ' + lv + ' · ' : '') + t('maxLv', { n: B.max }) + '</span></p>' +
      '<p class="desc">' + t('d_' + id) + '</p>';
    const empty = plan === 0, gives = '<h3><span>' + t(lv ? 'nowGives' : 'willGive') + '</span></h3><div class="stats now">' + nowRows + '</div>' + extra.map(x => '<p class="desc more">' + x + '</p>').join('');
    const pics = empty ? '<div class="tiers one">' + thumb(1, t('level') + ' 1') + '</div>' : '<div class="tiers">' + thumb(plan, plan ? t('level') + ' ' + plan : t('notBuilt')) + (max ? '' : '<span>➜</span>' + thumb(to, t('level') + ' ' + to)) + '</div>';
    let up = gives + (empty || max ? '' : '<h3><span>' + t('afterUp', { n: to }) + '</span></h3>') + (empty ? '' : pics);
    if (!max) {
      const c = G.cost(id, to);
      up += (empty ? '' : '<div class="stats">' + rows(id, plan, to) + '</div>') + '<h3><span>' + (lv ? t('costUp') : t('cost')) + '</span></h3><div class="cost">' + costRow(c, s) + '</div>' +
        '<p class="time">◷ ' + t('time') + ' <b>' + dur(G.secs(id, to)) + '</b></p>';
    }
    if (job) up += '<div class="prog"><i data-from="' + job.startAt + '" data-to="' + job.endAt + '"></i><b>' + t('building') + ' · <span data-until="' + job.endAt + '">' + clock(job.endAt - Date.now()) + '</span></b></div>';
    if (!job || !max) up += '<button class="go' + (job_ && !max ? ' two' : '') + '" data-up="' + id + '"' + (chk.ok ? '' : ' disabled') + '>' + (max ? t('maxed') : job_ ? t('queueAdd') + ' · ' + t('queueLv', { n: to }) : lv ? t('upgrade') : t('build')) + '</button>' + (!chk.ok && !max ? '<p class="why">' + lackText(chk) + '</p>' + bringBtn(chk) + (chk.why === 'queueFull' ? '<button class="mini wide vipb" data-vip>' + icon('vip') + ' ' + t('vip') + '</button>' : '') : '');
    if (empty) up += pics;
    const does = lv > 0 ? (unitsOf(id).length ? armyHtml(id) : '') + (id === 'market' ? tradeHtml() : '') + (id === 'smithy' ? researchHtml() : '') : '';
    const html = head + does + (does ? '<h3 class="uph"><span>' + t('upSection') + '</span></h3>' : '') + up + queueHtml(town);
    const top = el.scrollTop; el.innerHTML = html; el.hidden = false; el.scrollTop = top;
  }
  let listBack = false;   // the list was opened from the Menu: it shows the way back there
  function drawList(back) {
    const s = G.state;
    if (back !== undefined) listBack = back === true;
    $('sheet').innerHTML = '<button class="x" data-shut aria-label="close">✕</button>' + (listBack ? '<button class="back" data-menu aria-label="menu">‹ ' + t('menu') + '</button>' : '') + '<h2>' + t('buildings') + '</h2>' + MINE.filter(id => G.unlocked(id)).map(id => {
      const tr = artTier(id, s.lv[id]);
      return '<button class="item" data-open="' + id + '">' + (tr ? '<img src="' + DIR1 + id + '-' + tr + '.jpg' + ARTV + '" alt="">' : ART[id] && ART[id][1] ? '<img class="ghost" src="' + DIR1 + id + '-1.jpg' + ARTV + '" alt="">' : '<div class="plot"></div>') + '<div><b>' + t(id) + '</b><span>' + (s.lv[id] ? t('level') + ' ' + s.lv[id] : t('notBuilt')) + ' · ' + t(D.BUILDINGS[id].cat) + '</span>' + (s.lv[id] ? (r => r ? '<span class="gives">' + icon(r.icon) + t(r.key) + ' ' + (r.plus ? '+' : '') + num(r.value) + (r.unit === 'h' ? ' ' + t('perHour') : r.unit === '%' ? ' %' : '') + '</span>' : '')(G.effects(id, s.lv[id])[0]) : '') + '</div>' + (G.check(id).ok ? '<em>▲</em>' : '') + '</button>';
    }).join('') + '<div class="menu"><button data-army>' + t('army') + '</button></div><div class="menu"><button data-lang>' + t('lang') + '</button><button data-sound>' + t(window.VillageSound && window.VillageSound.on ? 'soundOn' : 'soundOff') + '</button><button data-reset>' + t('reset') + '</button></div>';
    $('modal').hidden = false;
  }
  /* Test panel: jump the whole village to a level, switch day and night, turn the army screen on. Nothing here is saved. */
  function drawTest() {
    const q = new URLSearchParams(location.search), link = (k, v) => { const n = new URLSearchParams(q); if (v === null) n.delete(k); else n.set(k, v); const s = n.toString(); return location.pathname + (s ? '?' + s : ''); };
    const cur = q.get('demo'), time = q.get('time');
    const btn = (href, label, on) => '<a class="tbtn' + (on ? ' on' : '') + '" href="' + href + '">' + label + '</a>';
    $('sheet').innerHTML = '<button class="x" data-shut aria-label="close">✕</button><h2>Test</h2><p class="desc">' + (lang === 'cs' ? 'Ukázka se neukládá, vaše hra zůstane, jak je.' : 'The preview is never saved; your game stays as it is.') + '</p>' +
      '<h3><span>' + (lang === 'cs' ? 'Všechny budovy na úrovni' : 'All buildings at level') + '</span></h3><div class="trow">' + [1, 3, 5, 6, 10, 15, 20, 30].map(n => btn(link('demo', n), n, String(n) === cur)).join('') + '</div>' +
      '<h3><span>' + (lang === 'cs' ? 'Denní doba' : 'Time of day') + '</span></h3><div class="trow">' + btn(link('time', 'day'), lang === 'cs' ? 'Den' : 'Day', time === 'day') + btn(link('time', 'night'), lang === 'cs' ? 'Noc' : 'Night', time === 'night') + btn(link('time', null), lang === 'cs' ? 'Střídat' : 'Cycle', !time) + '</div>' +
      '<h3><span>' + (lang === 'cs' ? 'Ostatní' : 'Other') + '</span></h3><div class="trow">' + btn(link('paths', q.get('paths') ? null : '1'), (lang === 'cs' ? 'Trasy postav' : 'Walker routes'), !!q.get('paths')) + '</div>' +
      '<h3><span>' + (lang === 'cs' ? 'Osada' : 'Settlement') + '</span></h3><div class="trow">' + btn(link('town', null), t('village'), !q.get('town')) + Object.keys(D.TOWNS).map(k => btn(link('town', k), t(D.TOWNS[k].name), q.get('town') === k)).join('') + '</div>' +
      '<div class="menu">' + btn(location.pathname, lang === 'cs' ? 'Zpět do mé hry' : 'Back to my game', false) + '</div>';
    $('modal').hidden = false;
  }
  const unitChips = army => Object.keys(army).filter(u => army[u] > 0).map(u => '<span class="uchip">' + uimg(u) + army[u] + '× ' + t('u_' + u) + '</span>').join('');
  function reportBox(n) {
    const lost = Object.keys(n.lost || {}), loot = Object.keys(n.loot || {}).filter(k => n.loot[k] > 0);
    if (n.kind === 'taken') {   // a small village went over to a neighbour
      const b = D.BOTS.find(x => x.id === n.bot);
      $('sheet').innerHTML = '<h2>' + t('takenT') + '</h2><p class="verdict lose">' + t('takenD', { who: b ? b.who + ' (' + b.town + ')' : '?', b: esc(n.name) }) + '</p><p class="desc">' + t('takenHow') + '</p><button class="go" data-shut>' + t('ok') + '</button>';
      $('modal').hidden = false; render(); if (window.VillageRegion) window.VillageRegion.refresh(); return;
    }
    if (n.kind === 'defence' || n.kind === 'siege') {
      const b = D.BOTS.find(x => x.id === n.bot), where = n.place && n.place !== 'home' ? (D.TOWNS[n.place] ? t(D.TOWNS[n.place].name) : esc(n.name || '?')) : '';
      if (n.kind === 'siege') {
        $('sheet').innerHTML = '<h2>' + t('siegeT') + '</h2><p class="desc">' + t(n.node) + ' · ' + t('attacker') + ': ' + b.who + ' (' + b.town + ') · ' + t('att') + ' ' + num(n.attack) + ' / ' + t('def') + ' ' + num(n.defence) + '</p><p class="verdict ' + (n.win ? 'win' : 'lose') + '">' + t(n.win ? 'siegeHeld' : 'siegeLost') + '</p>' + (n.duc ? '<p class="verdict win sm">' + coin(n.duc, '+') + '</p>' : '') + '<button class="go" data-shut>' + t('ok') + '</button>';
        $('modal').hidden = false; render(); if (window.VillageRegion) window.VillageRegion.refresh(); return;
      }
      $('sheet').innerHTML = '<h2>' + t(n.revenge ? 'revengeT' : 'raided') + (where ? ' <small>' + where + '</small>' : '') + '</h2><p class="desc">' + t('attacker') + ': ' + b.who + ' (' + b.town + ') · ' + t('att') + ' ' + num(n.attack) + ' / ' + t('def') + ' ' + num(n.defence) + '</p>' +
        '<p class="verdict ' + (n.win ? 'win' : 'lose') + '">' + (n.win ? t('heldOff') : t(where ? 'plunderedAt' : 'plundered', { b: where })) + '</p>' +
        (n.duc ? '<p class="verdict win sm">' + coin(n.duc, '+') + '</p>' : '') + (n.heroXp ? '<p class="desc xpl">' + t('hero') + ': ' + t('xpPlus', { n: num(n.heroXp) }) + '</p>' : '') +
        (n.noble ? '<p class="why">' + t('loyDropMine', { n: n.noble.drop, l: n.noble.loy }) + '</p>' : n.nobleOff ? '<p class="verdict win">' + t('nobleOff') + '</p>' : '') +
        (n.win ? '' : '<h3><span>' + t('stolen') + '</span></h3><div class="cost gains">' + (loot.length ? loot.map(k => '<span>' + icon(k) + '−' + num(n.loot[k]) + '</span>').join('') : t('nothing')) + '</div>') +
        '<h3><span>' + t('losses') + '</span></h3><p class="desc">' + (lost.length ? unitChips(n.lost) : t('noLoss')) + '</p><button class="go" data-shut>' + t('ok') + '</button>';
      $('modal').hidden = false; render(); return;
    }
    const nb = D.BOTS.find(x => x.id === n.node), resRow = (g, sign) => { const ks = Object.keys(g || {}).filter(k => g[k] > 0); return ks.length ? ks.map(k => '<span>' + icon(k) + sign + num(g[k]) + '</span>').join('') : t('nothing'); };
    let html = '<h2>' + t('report') + '</h2><p class="desc">' + (nb ? nb.town : t(n.node)) + (n.scout ? '' : ' · ' + t('armyAtt').toLowerCase() + ' ' + num(n.attack) + ' / ' + t('def') + ' ' + num(n.defence)) + (n.at ? ' · ' + ago(n.at) : '') + '</p>';
    if (n.scout) {   // what the scouts counted: the garrison, what lies there and how fast it grows
      html += '<p class="verdict win">' + t('scouted') + '</p>';
      if (n.guard) html += '<h3><span>' + t('guards') + (n.wall ? ' · ' + t('wall') + ' ' + n.wall : '') + '</span></h3><p class="desc">' + (unitChips(n.guard) || t('nothing')) + '</p>';
      if (n.stock) html += '<h3><span>' + t('scoutStock') + '</span></h3><div class="cost gains">' + resRow(n.stock, '') + '</div>';
      if (n.rate) html += '<h3><span>' + t('scoutRate') + '</span></h3><div class="cost gains">' + resRow(n.rate, '+') + '</div>';
    }
    else {
      html += '<p class="verdict ' + (n.win ? 'win' : 'lose') + '">' + (n.captured ? t('captured') : n.win ? t('won') : t('lostFight')) + '</p>';
      if (!n.captured) html += '<h3><span>' + t('loot') + '</span></h3><div class="cost gains">' + (loot.length ? loot.map(k => '<span>' + icon(k) + '+' + num(n.loot[k]) + '</span>').join('') : t('nothing')) + '</div>';
      if (n.haul) html += '<p class="desc haul ' + n.haul + '">' + t('haul_' + n.haul) + '</p>';   // did they bring everything, or is it worth sending more?
      html += '<h3><span>' + t('losses') + '</span></h3><p class="desc">' + (lost.length ? unitChips(n.lost) : t('noLoss')) + '</p>';
    }
    if (n.item) html += '<p class="verdict win">' + t('found') + ': ' + t(n.item) + '</p>';
    if (n.pack) html += '<p class="verdict win sm">' + t('found') + ': ' + t(n.pack) + '</p>';
    if (n.duc) html += '<p class="verdict win sm">' + t('found') + ': ' + coin(n.duc, '+') + '</p>';
    if (n.noble) html += '<p class="desc">' + t('loyDrop', { n: n.noble.drop, l: n.noble.loy }) + '</p>';
    if (n.conquered) html += '<p class="verdict win">' + t('conquered') + '</p>';
    const hxp = (n.hero ? n.hero.xp : 0) + (n.xpMore || 0), hurt = !!(n.hero && n.hero.hurt);
    if (hxp || hurt) html += '<p class="desc xpl">' + t('hero') + ': ' + [hxp ? t('xpPlus', { n: num(hxp) }) : '', hurt ? t('heroHurtNow') : ''].filter(Boolean).join(' · ') + '</p>';
    if (n.gear) html += '<p class="verdict win sm">' + t('found') + ': <img class="gic" src="art/gear/' + n.gear.slot + '-' + n.gear.tier + '.jpg' + ARTV + '" alt=""> ' + t('g_' + n.gear.slot) + ' ' + '★'.repeat(n.gear.tier) + ' <small>(' + (n.gear.sold ? t('gearSold', { n: num(n.gear.sold) }) : t('gq_' + n.gear.tier)) + ')</small></p>';
    $('sheet').innerHTML = html + '<button class="go" data-shut>' + t('ok') + '</button>';
    $('modal').hidden = false; render();
    if (window.VillageRegion) window.VillageRegion.refresh();
  }
  /* "While you were away": one sheet that says truthfully what happened, instead of a pile of report sheets one over another.
     `list` = the news of the catching-up (reports stay in Messages; the hero's own sheets follow after this one is closed). */
  function awayBox(a, list = []) {
    const gains = D.RES.filter(k => a.gained[k] > 0).map(k => '<span>' + icon(k) + '+' + short(a.gained[k]) + '</span>').join('') + (a.people > 0 ? '<span>' + icon('people') + '+' + a.people + '</span>' : '');
    const lines = [], line = (cls, text) => lines.push('<p class="aline ' + cls + '">' + text + '</p>'), names = l => [...new Set(l.map(n => esc(n.name || (n.place && n.place !== 'home' ? pname(n.place) : t('village')))))].join(', ');
    const def = list.filter(n => n.kind === 'defence' || n.kind === 'siege'), held = def.filter(n => n.win), lost = def.filter(n => !n.win), taken = list.filter(n => n.kind === 'taken');
    const mine = list.filter(n => n.kind === 'raid' && !n.quiet), beaten = list.filter(n => n.kind === 'raid' && n.quiet).length, mis = list.filter(n => n.kind === 'mission'), f = a.farm || { n: 0 };
    for (const n of taken) line('bad', t('awTaken', { b: esc(n.name || '?') }));
    if (lost.length) line('bad', t('awLost', { n: lost.length, b: names(lost) }));
    if (held.length) line('good', t('awHeld', { n: held.length, b: names(held) }));
    if (f.n) line('', t('awFarm', { n: num(f.n), w: short(f.wood + f.stone + f.silver) }) + (f.d ? ' · ' + t('awFell', { n: num(f.d) }) : '') + (beaten ? ' · ' + t('awBeaten', { n: beaten }) : ''));
    if (mine.length) line('', t('awRaids', { n: mine.length, w: mine.filter(n => n.win).length }));
    for (const n of mis) line(n.win ? 'good' : '', t(n.win ? 'awMisWin' : 'awMisFail', { b: t('mi_' + n.type) }));
    for (const n of list) if (n.kind === 'town' && D.TOWNS[n.town]) line('good', t('townFounded', { b: t(D.TOWNS[n.town].name) })); else if (n.kind === 'ham') line('good', t('hamFounded', { b: esc(n.name) })); else if (n.kind === 'raid' && n.conquered) line('good', t('awConq', { b: esc((D.BOTS.find(b => b.id === n.node) || {}).town || '?') }));
    if (!gains && !a.finished.length && !lines.length) return;
    const long = a.gap > a.ms + 60000;   // the settlements work at most so long without their lord: say both times
    $('sheet').innerHTML = '<h2>' + t('away') + '</h2><p class="desc">' + (long ? t('awaySubLong', { g: dur(Math.round(a.gap / 60000) * 60), t: dur(Math.round(a.ms / 60000) * 60) }) : t('awaySub', { t: dur(Math.round(a.ms / 60000) * 60) })) + '</p>' +
      (gains ? '<p class="desc alabel">' + t('awNet') + '</p><div class="cost gains">' + gains + '</div>' : '') + lines.join('') +
      (a.finished.length ? '<h3><span>' + t('awBuilt') + '</span></h3>' + a.finished.slice(0, 8).map(f => '<p class="desc">' + t('done', { b: t(f.id), l: t('level') + ' ' + f.level }) + (f.xp ? ' · ' + t('xpPlus', { n: num(f.xp) }) : '') + '</p>').join('') + (a.finished.length > 8 ? '<p class="desc">+ ' + (a.finished.length - 8) + '</p>' : '') : '') +
      (def.length + mine.length + taken.length + beaten ? '<button class="mini wide" data-go="log">' + t('awLog') + '</button>' : '') + '<button class="go" data-shut>' + t('ok') + '</button>';
    $('modal').hidden = false;
  }

  /* ---------- loop ---------- */
  let incN = 0, agoAt = 0; const warned = new Set();
  const sign = () => { const s = G.state; return [lang, open, JSON.stringify(s.army), s.train.length, open ? Object.keys(D.UNITS).map(k => G.canRecruit(k).ok ? 1 : 0).join('') + G.powerOf(s.army) + (open === 'market' ? D.RES.map(k => s.res[k] >= G.tradeLot() ? 1 : 0).join('') : '') : '', JSON.stringify(s.lv), window.VillageMenu ? window.VillageMenu.badge() : 0, JSON.stringify(s.tech), s.study && s.study.id, open === 'smithy' ? Object.keys(D.RESEARCH).map(id => G.techInfo(id).ok ? 1 : 0).join('') : '', s.job && s.job.id, JSON.stringify(s.jobs), JSON.stringify(s.towns), s.task, G.duc, G.vip, G.claimable(), (h => h.pts + ':' + h.bag.length + h.cls)(G.heroInfo()), JSON.stringify(s.queue || 0), (f => f.price + (f.free ? 'f' : ''))(G.finishInfo('build', TOWN)), s.study ? G.finishInfo('study').price : 0, s.train.length ? G.finishInfo('train', TOWN).price : 0, (G.taskInfo() || {}).id, D.ORDER.map(id => G.check(id).ok ? 1 : 0).join('')].join('|'); };
  function render() { hud(); drawMap(); drawPanel(); sig = sign(); nav(); document.documentElement.lang = lang; }
  /* the navigation bar: the five places a player goes to all the time, each with a mark only when something waits there */
  let navSig = '';
  function nav() {
    const M = window.VillageMenu, h = G.heroInfo(), hb = M ? M.heroBadge() : 0, mb = M ? M.badge() : 0;
    const b = (attr, pic, label, n, alarm) => '<button ' + attr + '><img src="' + pic + ARTV + '" alt=""><b>' + label + '</b>' + (n ? '<em class="' + (alarm ? 'alarm' : '') + '">' + n + '</em>' : '') + '</button>';
    const html = b('data-region', 'art/ui/m-fort.webp', t('navMap'), incN, true) + b('data-farm', 'art/nav/raid.jpg', t('navFarm'), 0) + b('data-realm', 'art/nav/estate.jpg', t('pan'), incN, true) +
      b('data-go="hero"', 'art/nav/' + h.cls + '.jpg', t('hero'), hb) + b('data-menu', 'art/ui/crest.webp', t('menu'), mb);
    if (html !== navSig) { navSig = html; $('nav').innerHTML = html; }
  }
  let beatN = 0, beatNode = null, beatTold = 0;
  function tick() {
    if (document.hidden) return;
    const finished = G.sync();
    for (const f of finished) toast(t('done', { b: t(f.id), l: t('level') + ' ' + f.level }) + (f.xp ? ' · ' + t('xpPlus', { n: num(f.xp) }) : ''));   // every finished construction and study teaches the hero
    if (finished.length) snd('done');
    let beaten = 0, beatenAt = null;
    for (const n of G.news()) {
      if (n.quiet) { beaten++; beatenAt = n.node; continue; }   // a helper party: only its defeat is news, and many at once make one line
      if (n.kind === 'duc') { toast('+' + ducWord(n.n) + ' · ' + ducWhy(n)); snd('coin'); continue; }   // dukáty that came by themselves
      if (n.kind === 'vipEnd') { toast(t('vipEnd')); continue; }
      if (n.kind === 'xp') { toast(t('xpToast', { n: num(n.n), b: t('xw_' + n.why) })); continue; }
      if (n.kind === 'heroUp' || n.kind === 'mission' || n.kind === 'heroEvent') { if (window.VillageHero) window.VillageHero.news(n); continue; }   // the hero's own sheets, one after another
      if (n.kind === 'town') { if (D.TOWNS[n.town]) toast(t('townFounded', { b: t(D.TOWNS[n.town].name) })); snd('done'); if (window.VillageRegion) window.VillageRegion.refresh(); continue; }
      if (n.kind === 'ham') { toast(t('hamFounded', { b: n.name })); snd('done'); if (window.VillageRegion) window.VillageRegion.refresh(); continue; }
      if (n.kind === 'haul') { toast(t('haulDone', { b: pname(n.to) }) + (n.lost ? ' · ' + t('haulLost') : '')); snd('coin'); continue; }   // carts and soldiers that arrived: a short note
      if (n.kind === 'shift') { toast(t(n.hero && !Object.keys(n.units || {}).length ? 'heroArrived' : 'shiftDone', { b: pname(n.to) })); snd('drum'); continue; }
      if (n.kind === 'tribe') { if (window.VillageMenu) toast(window.VillageMenu.line(n)); snd('coin'); continue; }   // tribe news is a short note, not a full report
      reportBox(n); snd(n.kind === 'defence' || n.kind === 'siege' || n.kind === 'taken' ? 'horn' : 'drum');
    }
    /* with hundreds of helper parties out a defeat comes every few seconds: they are counted and told at most twice a minute */
    if (beaten) { beatN += beaten; beatNode = beatenAt; }
    if (beatN && Date.now() - beatTold > 30000) { toast(beatN === 1 ? t('farmBeat1', { b: t(beatNode) }) : t('farmBeatN', { n: beatN })); snd('horn'); beatN = 0; beatTold = Date.now(); }
    const inc = G.incoming();   // an attack seen coming: say it once, and keep a red mark on the map button while it lasts
    for (const x of inc) { const key = x.bot + ':' + x.at; if (!warned.has(key)) { warned.add(key); if (x.at - Date.now() > 5000) { const b = D.BOTS.find(y => y.id === x.bot); toast(t(x.noble ? 'incToastN' : x.kind === 'raid' && many() ? 'incToastAt' : 'incToast', { who: b.who, t: clock(x.at - Date.now()), b: x.kind === 'raid' ? pname(x.target) : '' })); snd('horn'); } } }
    if (inc.length !== incN) { incN = inc.length; render(); }
    if (!demo && !G.state.welcomed && $('modal').hidden) { if (G.state.task === 0 && G.state.lv.hall === 0) welcomeBox(); else G.welcomed(); }
    else if (!dailySeen && $('modal').hidden && G.dailyInfo().available) dailyBox();   // once a day, after any other message has been closed
    hud();
    const now = Date.now();
    document.querySelectorAll('[data-until]').forEach(el => { el.textContent = clock(Number(el.dataset.until) - now); });
    if (now - agoAt > 5000) { agoAt = now; document.querySelectorAll('[data-ago]').forEach(el => { const x = ago(Number(el.dataset.ago)); if (el.textContent !== x) el.textContent = x; }); }
    document.querySelectorAll('.prog i[data-from]').forEach(el => { const a = Number(el.dataset.from), b = Number(el.dataset.to); el.style.width = Math.min(100, (now - a) / (b - a) * 100) + '%'; });
    const covered = (r => r && !r.hidden)($('region')) || (r => r && !r.hidden)($('ham'));   // the map or a small village lies over the settlement
    if (document.body.classList.contains('over') !== !!covered) document.body.classList.toggle('over', !!covered);
    if ((window.VillageRaids && window.VillageRaids.open) || (window.VillagePan && window.VillagePan.isOpen) || ((r => r && !r.hidden)($('region')))) return;   // the village is covered by a full-screen layer: nothing of it needs redrawing (closing the layer redraws it)
    if (sign() !== sig) render();
    else if (open) { const s = G.state, c = G.cost(open, Math.min(G.maxLevel(open), G.planned(open) + 1)), row = document.querySelector('#panel .cost'); if (row) row.innerHTML = costRow(c, s); }
  }

  /* ---------- input ---------- */
  const stage = $('stage');
  const spread = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  let pinch = 0;
  stage.addEventListener('pointerdown', e => {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { pinch = spread().d; if (drag) drag.moved = 99; } else drag = { x: e.clientX, y: e.clientY, moved: 0 };
  });
  window.addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2 && pinch) { const s = spread(); zoomAt(s.d / pinch, s.x, s.y); pinch = s.d; return; }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    if (drag.moved > 6) move(dx, dy);
  });
  const lift = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = 0; setTimeout(() => { if (!touches.size) drag = null; }, 0); };
  window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift);
  stage.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
  stage.addEventListener('dblclick', e => zoomAt(zoom > 1.6 ? 1 / zoom : 1.8, e.clientX, e.clientY));
  document.addEventListener('click', e => {
    if (drag && drag.moved > 6) return;
    const el = e.target.closest('[data-open],[data-close],[data-up],[data-shut],[data-lang],[data-reset],[data-rec],[data-region],[data-trade],[data-daily],[data-event],[data-study],[data-sound],[data-qstep],[data-qmax],[data-army],[data-welcome],[data-unit],[data-farm],[data-moves],[data-realm],[data-tasks],[data-test],[data-town],#task,#townBtn,#eventBtn');
    if (!el) { if (e.target === $('modal') && !$('sheet').querySelector('[data-daily]')) $('modal').hidden = true; return; }   // a stray tap beside the daily reward must not throw the gift away (it would not be offered again until the next visit)
    if (open && ['region', 'farm', 'moves', 'realm'].some(k => k in el.dataset)) { open = null; render(); }   // a building's panel left open must not stay on top of the map or the lists
    if ('test' in el.dataset) { drawTest(); return; }
    if (el.id === 'eventBtn') { eventBox(); return; }
    if ('welcome' in el.dataset) { G.welcomed(); $('modal').hidden = true; return; }
    if ('sound' in el.dataset) { if (window.VillageSound) window.VillageSound.toggle(); drawList(); return; }
    if (el.dataset.study) { const r = G.research(el.dataset.study); if (!r.ok) toast(t(r.why, r)); else snd('study'); render(); return; }
    if ('daily' in el.dataset) { const r = G.claimDaily(el.dataset.daily === 'keep'); if (!r.ok && r.why) { toast(t(r.why, r)); return; } $('modal').hidden = true; if (r.ok) { toast(t('claimed') + (r.duc ? ' · +' + ducWord(r.duc) : '')); snd('coin'); } render(); return; }
    if ('tasks' in el.dataset) { if (window.VillageCrown) window.VillageCrown.tasks(); return; }
    if ('event' in el.dataset) { const r = G.takeEvent(); if (!r.ok && r.why) { toast(t(r.why)); return; } $('modal').hidden = true; if (r.ok) { toast(t(r.event.id) + (r.event.item ? ' · ' + t('found') + ': ' + t(r.event.item) : '')); snd('coin'); } render(); return; }
    if (el.id === 'townBtn' || 'town' in el.dataset) { goTown(nextTown()); return; }
    if (el.dataset.rec) { const u = el.dataset.rec, r = G.recruit(u, qty[u] || 1); if (!r.ok) toast(t(r.why, r)); else { snd('drum'); toast(r.n + '× ' + t('u_' + u) + ' – ' + t('training').toLowerCase()); qty[u] = 1; } render(); return; }
    if (el.dataset.qstep) { const [u, d] = el.dataset.qstep.split(':'); qty[u] = Math.max(1, Math.min(Math.max(1, G.maxRecruit(u)), (qty[u] || 1) + Number(d))); drawPanel(); return; }
    if (el.dataset.qmax) { qty[el.dataset.qmax] = Math.max(1, G.maxRecruit(el.dataset.qmax)); drawPanel(); return; }
    if ('army' in el.dataset) { drawArmy(); return; }
    if ('realm' in el.dataset) { if (window.VillagePan) { $('modal').hidden = true; window.VillagePan.open(); } return; }
    if ('farm' in el.dataset) { if (window.VillageRaids) { $('modal').hidden = true; window.VillageRaids.farm(); } return; }
    if ('moves' in el.dataset) { if (window.VillageRaids) { $('modal').hidden = true; window.VillageRaids.moves(el.dataset.moves || ''); } return; }
    if (el.dataset.unit) { drawUnit(el.dataset.unit); return; }
    if (el.dataset.trade) { const [a, b] = el.dataset.trade.split(':'), r = G.trade(a, b); toast(r.ok ? t('tradeDone') : t(r.why, r)); render(); return; }
    if ('region' in el.dataset) { if (window.VillageRegion) { $('modal').hidden = true; window.VillageRegion.open(); } return; }
    if (el.id === 'task') {
      const task = G.taskInfo();
      if (task && task.done) { const r = G.claim(); if (r.ok) { toast(t('claimed') + (r.duc ? ' · +' + ducWord(r.duc) : '') + (r.item ? ' · ' + t(r.item) : '')); snd('coin'); } render(); }
      else if (task && D.TEXT.cs['th_' + task.id] && !stepBld(task)) taskCard(task);   // not a building to tap: say how it is done first
      else if (task) goStep(task);
      else if (window.VillageCrown) window.VillageCrown.tasks();
      return;
    }
    if (el.dataset.open) { open = el.dataset.open; $('modal').hidden = true; focus(open); render(); }
    else if ('close' in el.dataset) { open = null; render(); move(0, 0); }
    else if ('shut' in el.dataset) $('modal').hidden = true;
    else if (el.dataset.up) { const r = G.upgrade(el.dataset.up); if (!r.ok) toast(t(r.why, r)); else { snd('build'); if (r.queued) toast(t('queued')); } render(); }
    else if ('lang' in el.dataset) { lang = lang === 'cs' ? 'en' : 'cs'; G.setLang(lang); render(); drawList(); }
    else if ('reset' in el.dataset) ask(t('resetAsk'), () => { G.reset(); open = null; $('modal').hidden = true; render(); }, { title: t('reset'), yes: t('yes'), no: t('no'), danger: true });
  });
  document.addEventListener('change', e => { const u = e.target.dataset && e.target.dataset.qin; if (!u) return; qty[u] = Math.max(1, Math.min(Math.max(1, G.maxRecruit(u)), Math.floor(Number(e.target.value) || 1))); drawPanel(); });
  window.addEventListener('resize', fit);
  /* A full-screen layer over the settlement: under the world map or a small village (opaque) the settlement is not painted
     at all ('covered'); under Panství and the lists (dark glass) it stays as a still picture ('dimmed'). The effects layer
     pauses under both. Watched on every show/hide, so the village is back in the same frame the layer closes. */
  const layers = () => { const on = id => { const el = document.getElementById(id); return !!el && !el.hidden; }, cl = document.body.classList;
    const cov = on('region') || on('ham'), dim = !cov && (on('pan') || [...document.querySelectorAll('body>.over')].some(e => !e.hidden));
    if (cl.contains('covered') !== cov) cl.toggle('covered', cov); if (cl.contains('dimmed') !== dim) cl.toggle('dimmed', dim); };
  new MutationObserver(layers).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); else { G.sync(); render(); } });
  window.addEventListener('pagehide', () => G.save());

  /* the settlement the round button leads to: village -> harbour -> mountain town -> village, skipping ones not founded yet */
  function nextTown() { const all = ['home'].concat(Object.keys(D.TOWNS).filter(k => G.state.towns[k])); return all[(all.indexOf(TOWN) + 1) % all.length]; }
  /* switch to another settlement: the same page with its pictures (the game itself is saved, so nothing is lost) */
  function goTown(town) { G.save(); const q = new URLSearchParams(location.search); if (town === 'home') q.delete('town'); else q.set('town', town); q.delete('view'); location.href = location.pathname + (q.toString() ? '?' + q : ''); }
  window.VillageGame = { G, t, num, icon, clock, dur, toast, render, goTown, costRow, TOWN, uimg, unitChips, ARTV, drawList, drawArmy, welcomeBox, reportBox, hamLimit, ago, agoEl, unitStats, short, snd, pname, esc, many, bringBtn, lackText, tbHtml, ducWord, coin, ducWhy, rewardHtml, stepLabel, stepGo, goStep, finBtn, queueHtml, left, ask, taskCard, ptsWord, featName, get lang() { return lang; } };   // shared with region.js
  hud(); nav(); fit(); render();   // the bars first: on a phone their height decides how far the valley may zoom out
  /* Coming back: what happened meanwhile is told on one sheet. The news of the catching-up are taken at once (so the loop
     below does not open a report sheet for each), the sheet itself waits until every script is in (the hero's sheets queue
     behind it). Dukáty, finished marches of carts and the like are not repeated: they are in the numbers. */
  const a = G.away;
  if (a) { const list = G.news(); for (let i = 0; i < 12; i++) { a.finished.push(...G.sync()); const more = G.news(); if (!more.length) break; list.push(...more); }   // neighbours' raids that fell due meanwhile are played one round a pass: play them all before telling
    const worth = a.gap >= 10 * 60000 || list.length || a.finished.length;   // a minute away with nothing to tell is not news
    const show = () => { for (const n of list) if ((n.kind === 'heroUp' || n.kind === 'mission' || n.kind === 'heroEvent') && window.VillageHero) window.VillageHero.news(n); if (worth) awayBox(a, list); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show(); }
  setInterval(tick, 500);
})();
