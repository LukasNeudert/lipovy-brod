/* The region map: camps to raid, neutral strongholds to capture, places for future settlements.
   A full-screen layer over the village; the rules live in engine.js, this file only draws and sends taps. */
(() => {
  'use strict';
  const V = window.VillageGame, D = window.VillageData;
  if (!V) return;
  const { G, t, num, icon, clock, dur, toast } = V;
  const W = (D.REGION_SIZE || [1536, 1024])[0], H = (D.REGION_SIZE || [1536, 1024])[1];
  /* the world: painted regions side by side, the home one first (D.WORLD.regions: overview picture, folder of sharp squares, width) */
  /* the world: painted regions placed on one big sheet (D.WORLD.regions: overview picture, folder of sharp squares, position and
     size in map pixels, the home region at 0,0); where nothing is painted yet the sheet shows unexplored fog */
  const REGS = (D.WORLD.regions || [{ lo: 'art/region-lo.jpg', dir: 'art/rg', x: 0, y: 0, w: W, h: H }]).map(r => Object.assign({ x0: r.x, y0: r.y }, r));
  const OX = -Math.min(...REGS.map(r => r.x)), OY = -Math.min(...REGS.map(r => r.y)), WW = Math.max(...REGS.map(r => r.x + r.w)) + OX, HH = Math.max(...REGS.map(r => r.y + r.h)) + OY;
  const regAt = (x, y) => REGS.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || null;
  let spot = null, look = 'plain', tsel = null;   // a free place the player tapped; the look picked for the new village; a town of yours picked on the map
  /* across the sea: take all ships and only as many soldiers as fit aboard, the strongest attackers first */
  /* Every attack leaves from one of your settlements (`from`). When a place is picked, the nearest settlement that has soldiers
     is offered (over the sea: the harbour, where the ships lie); the player may choose another one. */
  let from = 'home';
  const army = () => G.state.armies[G.has(from) ? from : (from = 'home')];
  const farTo = (p, n) => { const o = G.posOf(p); return Math.hypot(n.x - o.x, n.y - o.y); };
  function pickFrom() {
    const n = node && G.place(node); if (!n) return;
    const all = G.settlements().filter(p => n.sea ? Object.keys(D.UNITS).some(u => D.UNITS[u].ship && p.army[u] > 0) : Object.keys(D.UNITS).some(u => !D.UNITS[u].ship && p.army[u] > 0));
    from = all.length ? all.sort((a, b) => farTo(a.id, n) - farTo(b.id, n))[0].id : n.sea && G.has('port') ? 'port' : G.has(G.cur) ? G.cur : 'home';
  }
  function fitHold() {
    const n = node && G.place(node), army = G.state.armies[from];
    if (!n || !n.sea) return;
    let room = 0; for (const u of Object.keys(D.UNITS)) if (D.UNITS[u].ship) room += (pick[u] === undefined ? army[u] : pick[u]) * D.UNITS[u].hold;
    for (const u of Object.keys(D.UNITS).filter(u => !D.UNITS[u].ship).sort((a, b) => D.UNITS[b].att - D.UNITS[a].att)) {
      const want = pick[u] === undefined ? (u === 'scout' || u === 'noble' ? 0 : army[u]) : pick[u]; pick[u] = Math.min(want, room); room -= pick[u];
    }
  }
  let node = null, pick = {}, scale = 1, zoom = 0, maxZoom = 4, panX = 0, panY = 0, drag = null, sig = '', laid = 0, zoomT = 0;   // laid: the scale the map was last laid out at (a pinch scales it meanwhile)
  const touches = new Map(); let pinch = 0;

  const root = document.createElement('div');
  root.id = 'region'; root.hidden = true;
  root.innerHTML = '<div id="rmap"><div id="rlos"></div><div id="rtiles"></div><svg id="rlines" viewBox="' + (-OX) + ' ' + (-OY) + ' ' + WW + ' ' + HH + '" preserveAspectRatio="none"></svg><div id="rwild"></div><div id="rnodes"></div><div id="rmovers"></div></div>' +
    '<div id="rbar"><button id="rback" data-rclose></button><button id="rrank" data-rrank></button><button id="rfarm" data-farm></button><button id="rmoves" data-moves></button></div><aside id="rpanel" hidden></aside>';
  document.body.appendChild(root);
  const $ = id => document.getElementById(id);
  const pos = (x, y) => 'left:' + ((x + OX) / WW * 100) + '%;top:' + ((y + OY) / HH * 100) + '%';
  const glyph = { camp: '<path d="M3 20 12 4l9 16zM12 4v16"/>', fort: '<path d="M4 21V9h3V6h3v3h4V6h3v3h3v12zM10 21v-5h4v5"/>', site: '<path d="M6 22V3M6 4h12l-3 4 3 4H6"/>', home: '<path d="M3 12 12 4l9 8M6 10v10h12V10"/>' };
  const svg = k => '<img class="rico" src="art/ui/m-' + k + '.webp?v=135" alt="">';   // painted map icons (camp, fort, site, bot, home)

  function fit() {
    const vw = root.clientWidth, vh = root.clientHeight;
    if (!vw || !vh) { requestAnimationFrame(() => { if (!root.hidden && root.clientWidth) fit(); }); return; }   // not laid out yet: a zero size would make the zoom infinite for good
    const base = Math.max(vw / WW, vh / HH);
    maxZoom = Math.max(2, 1.3 / base);                         // closest view: a bit past the painted detail
    if (!zoom) zoom = Math.min(maxZoom, Math.max(1, .5 / base));   // first view: a comfortable middle distance
    scale = base * zoom;
    root.classList.toggle('far', scale < .4);   // zoomed out: neighbours show only their badge
    root.classList.toggle('near', scale >= .7);   // zoomed in: the small camps show their names
    root.style.setProperty('--hz', Math.round(Math.max(30, Math.min(92, 170 * scale))) + 'px');   // your villages are painted pictures that grow with the zoom: clear to read, never covering the map
    $('rmap').style.width = WW * scale + 'px'; $('rmap').style.height = HH * scale + 'px'; laid = scale; clearTimeout(zoomT); zoomT = 0;
    move(0, 0, true); placeMovers(true);
    if (!declT) declT = setTimeout(declutter, 90);   // the zoom changed how much room the names have (at most one pass per 90 ms of pinching)
  }
  function move(dx, dy, centre) {
    const vw = root.clientWidth, vh = root.clientHeight;
    if (centre && panX === 0 && panY === 0) { const o = G.posOf(G.cur); panX = vw / 2 - (o.x + OX) * scale; panY = vh / 2 - (o.y + OY) * scale; }   // the map opens over the settlement you came from
    panX = Math.min(0, Math.max(vw - WW * scale, panX + dx)); panY = Math.min(0, Math.max(vh - HH * scale, panY + dy));
    $('rmap').style.transform = 'translate(' + panX + 'px,' + panY + 'px)' + (laid && laid !== scale ? ' scale(' + scale / laid + ')' : '');   // while pinching: only scaled, laid out anew when the zoom rests
    if (!tilesDue) { tilesDue = true; requestAnimationFrame(tiles); }
  }
  /* The sharp map is cut into squares (art/rg/t-<col>-<row>.jpg, 512 map units each); only the ones in view are loaded,
     and only when the view is close enough for the soft overview picture to look blurry. */
  const TILE = 512, shown = new Map();
  let tilesDue = false;
  function tiles() {
    tilesDue = false;
    if (root.hidden) return;
    const dev = scale * (window.devicePixelRatio || 1), vw = root.clientWidth, vh = root.clientHeight, sharp = dev > .55, keep = new Set();
    const half = dev <= 1;   // the screen shows at most one pixel per map unit: the half-size squares (t1/) look the same, at a quarter of the memory and decoding
    { const mx = vw / scale * .3, my = vh / scale * .3, x0 = -panX / scale - OX - mx, x1 = (vw - panX) / scale - OX + mx, y0 = -panY / scale - OY - my, y1 = (vh - panY) / scale - OY + my;   // overview pictures of the regions in and a little around the view
      for (const R of REGS) if (!R.asked && x1 >= R.x && x0 <= R.x + R.w && y1 >= R.y && y0 <= R.y + R.h) imgOf(R); }
    if (sharp) {
      const x0 = -panX / scale - OX, x1 = (vw - panX) / scale - OX, y0 = -panY / scale - OY, y1 = (vh - panY) / scale - OY;
      REGS.forEach((R, ri) => {
        if (x1 < R.x || x0 > R.x + R.w || y1 < R.y || y0 > R.y + R.h) return;
        const c0 = Math.max(0, Math.floor((x0 - R.x) / TILE)), c1 = Math.min(Math.ceil(R.w / TILE) - 1, Math.floor((x1 - R.x) / TILE));
        const r0 = Math.max(0, Math.floor((y0 - R.y) / TILE)), r1 = Math.min(Math.ceil(R.h / TILE) - 1, Math.floor((y1 - R.y) / TILE));
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
          const key = ri + ':' + c + '-' + r + (half ? 'h' : ''); keep.add(key);
          if (shown.has(key)) continue;
          const tw = Math.min(TILE, R.w - c * TILE), th = Math.min(TILE, R.h - r * TILE), im = new Image(); im.draggable = false; im.alt = ''; im.decoding = 'async';
          im.style.cssText = 'left:' + ((R.x + OX + c * TILE) / WW * 100) + '%;top:' + ((R.y + OY + r * TILE) / HH * 100) + '%;width:' + (tw / WW * 100 + .01) + '%;height:' + (th / HH * 100 + .01) + '%';
          im.src = R.dir + (half ? '1' : '') + '/t-' + c + '-' + r + '.jpg?v=135';
          $('rtiles').appendChild(im); shown.set(key, im);
        }
      });
    }
    if (shown.size > 24) for (const [key, im] of shown) if (!keep.has(key)) { im.remove(); shown.delete(key); }   // do not hoard far-away squares
    drawWild();
  }

  function zoomAt(factor, cx, cy) {
    const next = Math.min(maxZoom, Math.max(1, zoom * factor));
    if (next === zoom) return;
    const k = next / zoom, mx = cx - panX, my = cy - panY;
    zoom = next; panX = cx - mx * k; panY = cy - my * k;
    scale = Math.max(root.clientWidth / WW, root.clientHeight / HH) * zoom; move(0, 0);
    clearTimeout(zoomT); zoomT = setTimeout(fit, 160);
  }
  /* The named places, the neighbours and your villages: redrawn only when something about them changed (a party left or
     came home, a place was picked, a minute passed), not twice a second. */
  let nodesSig = '', wildSig = '', wildBox = null;
  function drawNodes() {
    const s = G.state, now = Date.now(), hi = G.hamInfo();
    const key = [G.rev, node, tsel, spot ? spot.x + ':' + spot.y : '', Math.floor(now / 60000), V.lang, hi.list.map(h => h.slots.filter(Boolean).length + ':' + (h.wall || 0) + (h.loy === undefined ? '' : 'l')).join(''), hi.trips.length, Object.keys(s.towns).length, G.incoming().length].join('|');
    if (key !== nodesSig) {
      nodesSig = key; wildSig = '';
      const by = G.moves().by;
      let html = '<span class="rnode home" style="' + pos(D.HOME.x, D.HOME.y) + '">' + svg('home') + '<b>' + t('village') + '</b></span>';
      for (const n of D.REGION) {
        const info = G.placeInfo(n.id), away = by.has(n.id);
        html += '<button class="rnode ' + n.kind + (info.held ? ' held' : '') + (info.owner && info.owner !== 'me' ? ' theirs' : '') + (node === n.id ? ' on' : '') + (away ? ' busy' : '') + '" data-rnode="' + n.id + '" style="' + pos(n.x, n.y) + '">' + svg(n.kind) + '<b>' + t(n.id) + '</b></button>';
      }
      for (const k of Object.keys(D.TOWNS)) if (s.towns[k]) { const o = G.posOf(k);   // your towns stand where they were founded
        html += '<button class="rnode site mine town' + (tsel === k ? ' on' : '') + '" data-rtsel="' + k + '" style="' + pos(o.x, o.y) + '">' + svg('home') + '<b>' + t(D.TOWNS[k].name) + '</b></button>'; }
      for (const b of D.BOTS) {
        if (G.placeInfo(b.id).gone) continue;   // won over: drawn among your villages
        const away = by.has(b.id), bn = G.botNow(b.id);
        html += '<button class="rnode bot' + (node === b.id ? ' on' : '') + (away ? ' busy' : '') + '" data-rnode="' + b.id + '" style="' + pos(b.x, b.y) + '">' + svg('bot') + '<b>' + b.town + '</b><em>' + bn.level + '</em></button>';
      }
      const hit = new Set(G.incoming().filter(x => x.kind === 'raid').map(x => x.target));   // settlements with an attack on the way are marked
      if (hit.has('home')) html = html.replace('class="rnode home"', 'class="rnode home hit"');
      for (const h of hi.list) { const v = G.hamView(h.id), low = v.loy < 100;   // a palisade hamlet, a village, a walled town: by what stands there; attacks and shaken loyalty are marked on the picture
        html += '<button class="rnode ham mine' + (hit.has(h.id) ? ' hit' : '') + (low ? ' loy' : '') + '" data-rham="' + h.id + '" style="' + pos(h.x, h.y) + '">' + svg('ham' + v.stage) + '<b>' + esc(h.name) + (low ? ' <em>' + v.loy + '</em>' : '') + '</b></button>'; }
      for (const tr of hi.trips) html += '<span class="rnode ham trip" style="' + pos(tr.x, tr.y) + '">' + svg('site') + '<b>' + (tr.town ? t('tnTrip', { b: t(D.TOWNS[tr.town].name) }) : t('hamTrip')) + ' · <span data-until="' + tr.arriveAt + '">' + clock(tr.arriveAt - now) + '</span></b></span>';
      if (spot) html += '<span class="rnode spot on" style="' + pos(spot.x, spot.y) + '">' + svg('site') + '</span>';
      $('rnodes').innerHTML = html;
    }
    drawWild();
    /* Lines: with thousands of parties out only sixty targets are drawn (those whose party is nearest to its goal or to home),
       one line each. The lines are written when a party leaves, fights or returns; in between only the dots are moved. */
    if (lineSig !== G.rev) {
      lineSig = G.rev; drawn = []; movers = [];
      const at = new Map(), origin = p => { let o = at.get(p); if (!o) at.set(p, o = G.posOf(G.has(p) ? p : 'home')); return o; };
      let list = s.region.marches, lines = '', dots = '', icons = '';
      /* carts and soldiers between your settlements: a line and a small picture that rides along it (the forty that arrive soonest) */
      const road = (x, kind, a, b, t0, t1) => { if (movers.length >= 40 || !G.has(a) || !G.has(b)) return; const p = origin(a), q = origin(b); movers.push({ p, q, t0, t1 }); lines += '<line class="' + kind + '" x1="' + p.x + '" y1="' + p.y + '" x2="' + q.x + '" y2="' + q.y + '"/>'; icons += '<img class="rmov ' + kind + '" src="art/ui/m-' + (kind === 'cart' ? 'caravan' : 'army') + '.webp' + V.ARTV + '" alt="">'; };
      for (const h of G.hauls().slice().sort((x, y) => (x.done ? x.backAt : x.arriveAt) - (y.done ? y.backAt : y.arriveAt))) if (h.done) road(h, 'cart back', h.to, h.from, h.arriveAt, h.backAt); else road(h, 'cart', h.from, h.to, h.startAt, h.arriveAt);
      for (const x of G.shifts().slice().sort((a, b) => a.arriveAt - b.arriveAt)) road(x, 'troop', x.from, x.to, x.startAt, x.arriveAt);
      for (const tr of hi.trips) {   // settlers: a wagon on its way from the settlement that sent it
        if (movers.length >= 40) break;
        const p = origin(tr.from || 'home'), q = { x: tr.x, y: tr.y }; movers.push({ p, q, t0: tr.startAt, t1: tr.arriveAt });
        lines += '<line class="trip" x1="' + p.x + '" y1="' + p.y + '" x2="' + q.x + '" y2="' + q.y + '"/>'; icons += '<img class="rmov trip" src="art/ui/m-trip.webp' + V.ARTV + '" alt="">';
      }
      $('rmovers').innerHTML = icons; moverEls = $('rmovers').children;
      if (list.length > 60) list = list.slice().sort((x, y) => (x.left ? x.backAt : x.arriveAt) - (y.left ? y.backAt : y.arriveAt));
      const seen = new Set();
      for (const m of list) {
        if (seen.has(m.node)) continue;
        const n = G.place(m.node); if (!n) continue;
        const o = origin(m.from || 'home');
        seen.add(m.node); drawn.push([m, n, o]);
        lines += '<line x1="' + o.x + '" y1="' + o.y + '" x2="' + n.x + '" y2="' + n.y + '"/>';
        dots += '<circle r="9" class="' + (m.kind === 'scout' ? 'sc' : m.left ? 'bk' : '') + '"/>';
        if (drawn.length >= 60) break;
      }
      $('rlines').innerHTML = lines + dots;
      dotEls = $('rlines').querySelectorAll('circle');
    }
    drawn.forEach(([m, n, o], i) => {
      const back = !!m.left, a = back ? m.arriveAt : m.startAt, b = back ? m.backAt : m.arriveAt, k = Math.min(1, Math.max(0, (now - a) / (b - a))), f = back ? 1 - k : k;
      dotEls[i].setAttribute('cx', Math.round(o.x + (n.x - o.x) * f)); dotEls[i].setAttribute('cy', Math.round(o.y + (n.y - o.y) * f));
    });
    placeMovers(false);
  }
  /* Carts and soldiers ride by transform (the compositor slides them; a left/top transition re-laid the whole map every frame).
     After a new zoom they jump to their new spots instead of sliding there. */
  function placeMovers(jump) {
    const now = Date.now(), L = laid || scale;
    movers.forEach((v, i) => { const k = Math.min(1, Math.max(0, (now - v.t0) / (v.t1 - v.t0))), el = moverEls[i]; if (!el) return;
      if (jump) el.style.transition = 'none';
      el.style.transform = 'translate(' + ((v.p.x + (v.q.x - v.p.x) * k + OX) * L).toFixed(1) + 'px,' + ((v.p.y + (v.q.y - v.p.y) * k + OY) * L).toFixed(1) + 'px)';
      if (jump) requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = ''; })); });
  }
  let lineSig = -1, drawn = [], dotEls = [], movers = [], moverEls = [];
  /* The small camps: hundreds on the map, so only those in (and a little around) the view are in the page, as light markers.
     The set is rebuilt when the view leaves the stretch it was built for, or when a party changed something. */
  function drawWild() {
    if (root.hidden) return;
    const vw = root.clientWidth, vh = root.clientHeight, x0 = -panX / scale - OX, x1 = (vw - panX) / scale - OX, y0 = -panY / scale - OY, y1 = (vh - panY) / scale - OY;
    const key = G.rev + '|' + node + '|' + V.lang;
    if (key === wildSig && wildBox && x0 >= wildBox[0] && x1 <= wildBox[2] && y0 >= wildBox[1] && y1 <= wildBox[3]) return;
    const mx = (x1 - x0) * .5, my = (y1 - y0) * .5, by = G.moves().by;
    wildSig = key; wildBox = [x0 - mx, y0 - my, x1 + mx, y1 + my];
    let html = '';
    for (const n of D.WILD) {
      if (n.x < wildBox[0] || n.x > wildBox[2] || n.y < wildBox[1] || n.y > wildBox[3]) continue;
      const last = (G.state.region.nodes[n.id] || {}).last;
      html += '<button class="rnode wild' + (node === n.id ? ' on' : '') + (by.has(n.id) ? ' busy' : '') + (last ? (last.win ? ' won' : ' lost') : '') + '" data-rnode="' + n.id + '" style="' + pos(n.x, n.y) + '"><img class="rico" src="art/ui/m-camp.webp?v=135" alt=""><b>' + t(n.id) + '</b></button>';
    }
    $('rwild').innerHTML = html;
    declutter();
  }
  /* Names must not lie over each other: every marker in (and a little around) the view gets its turn by importance (your own
     settlements, anything attacked or picked first, then strongholds, town sites, neighbours, named camps, the small camps last)
     and keeps its name only where no name or marker placed before it stands; the others show just their picture (class `nn`)
     until the player zooms in. Runs when the markers are rewritten or the zoom changes, never on a plain pan; a name hidden last
     time waits behind its equals (`hid`), so nothing flickers when the view moves on. One read of the layout per run. */
  const hid = new Set(); let declT = 0;
  function declutter() {
    clearTimeout(declT); declT = 0;
    if (root.hidden || !wildBox) return;
    const bx0 = (wildBox[0] + OX) * scale, by0 = (wildBox[1] + OY) * scale, bx1 = (wildBox[2] + OX) * scale, by1 = (wildBox[3] + OY) * scale, list = [];
    for (const el of root.querySelectorAll('#rnodes>.rnode,#rwild>.rnode')) {
      const cx = parseFloat(el.style.left) / 100 * WW * scale, cy = parseFloat(el.style.top) / 100 * HH * scale;
      if (cx < bx0 || cx > bx1 || cy < by0 || cy > by1) continue;
      const c = el.classList, id = el.dataset.rnode || el.dataset.rham || '';
      const pri = c.contains('on') || c.contains('hit') || c.contains('mine') || c.contains('home') || c.contains('trip') || c.contains('spot') ? 0 : c.contains('fort') ? 1 : c.contains('site') ? 2 : c.contains('bot') ? 3 : c.contains('wild') ? 5 : 4;
      if (c.contains('nn')) c.remove('nn');
      list.push({ el, id, cx, cy, pri, was: hid.has(id) ? 1 : 0 });
    }
    for (const o of list) { const b = o.el.querySelector('b'); o.w = o.el.offsetWidth / 2; o.h = o.el.offsetHeight / 2; o.name = !!b && b.offsetWidth > 0; }   // all reads together: one layout
    list.sort((a, b) => a.pri - b.pri || a.was - b.was);
    const put = [];
    for (const o of list) {
      let x0 = o.cx - o.w, y0 = o.cy - o.h, x1 = o.cx + o.w, y1 = o.cy + o.h;
      if (o.name && o.pri && put.some(p => x0 < p[2] && x1 > p[0] && y0 < p[3] && y1 > p[1])) {
        o.el.classList.add('nn'); hid.add(o.id);
        const r = Math.min(o.h, 15); x0 = o.cx - r; x1 = o.cx + r; y0 = o.cy - r; y1 = o.cy + r;   // what stays is the picture, on the spot itself
      } else if (o.name) hid.delete(o.id);
      put.push([x0, y0, x1, y1]);
    }
  }
  function unitsText(army) { return Object.keys(army).filter(u => army[u] > 0).map(u => army[u] + '× ' + t('u_' + u)).join(', '); }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /* is this spot of the world water? read from the small overview picture (mirrored copies read mirrored) */
  function isWater(x, y) {
    try {
      const R = regAt(x, y); if (!R) return false;
      const cw = Math.round(R.w / 8), ch = Math.round(R.h / 8);
      if (!R.ctx) { imgOf(R); if (!R.img.complete || !R.img.naturalWidth) return false; const c = document.createElement('canvas'); c.width = cw; c.height = ch; R.ctx = c.getContext('2d', { willReadFrequently: true }); R.ctx.drawImage(R.img, 0, 0, cw, ch); }
      const d = R.ctx.getImageData(Math.max(0, Math.min(cw - 1, Math.floor((x - R.x) / 8))), Math.max(0, Math.min(ch - 1, Math.floor((y - R.y) / 8))), 1, 1).data;
      return d[2] > d[0] + 22 && d[2] > 70;
    } catch { return false; }
  }
  /* ---- the land around a spot, read from the same overview pictures: every 16 map pixels one cell, sorted by its colour into
     forest / rock / snow / water / field / sand. Returns the shares within the near radius (and `sea`: the share of water in
     the wide circle), or null while a picture it needs is still loading. The bonuses themselves are the engine's (G.terrain). ---- */
  const LC = 16;
  /* The overview pictures weigh 0.7-2 MB each and there are eighteen of them: a region's picture is asked for only when the
     view comes near it (tiles()) or when the land under a spot has to be read (landData, isWater), never all at once. */
  function picOf(R) { if (!R.img) { const im = new Image(); im.alt = ''; im.draggable = false; im.decoding = 'async'; R.img = im; } return R.img; }
  function imgOf(R) { const im = picOf(R); if (!R.asked) { R.asked = true; im.src = R.lo + '?v=135'; } return im; }
  function landData(R) {
    if (R.ld) return R.ld;
    const im = imgOf(R); if (!im.complete || !im.naturalWidth) return null;
    try { const c = document.createElement('canvas'); c.width = R.lw = Math.round(R.w / LC); c.height = R.lh = Math.round(R.h / LC); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); R.ld = x.getImageData(0, 0, c.width, c.height).data; } catch { return null; }
    return R.ld;
  }
  function landKind(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), lum = (3 * r + 6 * g + b) / 10, sat = (mx - mn) / (mx || 1);
    if (b > r + 14 && b > 60) return lum > 150 ? 'snow' : 'water';     // pale blue is ice and snow in shadow
    if (lum > 150 && sat < .2) return 'snow';
    if (lum < 72) return g >= b + 8 ? 'forest' : 'rock';               // the painted woods are dark
    if (r > g * 1.38) return 'rock';                                    // red cliffs and canyons
    if (lum > 145 && r > g * 1.1) return 'sand';
    return sat >= .4 ? 'field' : 'rock';
  }
  function landAt(x, y) {
    const L = G.landRule, n = { forest: 0, rock: 0, snow: 0, water: 0, field: 0, sand: 0 }, r2 = L.radius * L.radius, w2 = L.wide * L.wide;
    let all = 0, wide = 0, wet = 0, miss = false;
    for (let dy = -L.wide; dy <= L.wide; dy += LC) for (let dx = -L.wide; dx <= L.wide; dx += LC) {
      const d2 = dx * dx + dy * dy; if (d2 > w2) continue;
      const near = d2 <= r2, far = !((dx / LC + dy / LC) & 3);   // the wide circle is only sampled
      if (!near && !far) continue;
      const R = regAt(x + dx, y + dy); let k = 'water';          // beyond the painted world lies the open sea
      if (R) { const d = landData(R); if (!d) { miss = true; continue; } const i = (Math.min(R.lh - 1, Math.floor((y + dy - R.y) / LC)) * R.lw + Math.min(R.lw - 1, Math.floor((x + dx - R.x) / LC))) * 4; k = landKind(d[i], d[i + 1], d[i + 2]); }
      if (near) { n[k]++; all++; }
      if (far) { wide++; if (k === 'water') wet++; }
    }
    if (miss || !all) return null;
    for (const k of Object.keys(n)) n[k] = Math.round(n[k] / all * 1000) / 1000;
    n.sea = Math.round(wet / Math.max(1, wide) * 1000) / 1000;
    return n;
  }
  /* villages that stood before the land counted (and villages won from a neighbour) get their bonuses once, from where they stand */
  setInterval(() => { if (document.hidden) return; for (const h of G.hamInfo().list) if (!h.tb) { const sh = landAt(h.x, h.y); if (sh && G.hamTerrain(h.id, sh)) { V.render(); if (window.VillageHam) window.VillageHam.refresh(); } } }, 3000);
  const dm = secs => dur(Math.max(60, Math.round(secs / 60) * 60));
  /* a free spot was tapped: found a village there. The panel says what the land gives, how far the spot is from everything
     that matters and what lies within reach; tap elsewhere and the numbers follow. */
  function drawSpot(el) {
    const s = G.state, hi = G.hamInfo(), c = G.canFoundHam(spot.x, spot.y), nobles = Object.keys(s.armies).reduce((a, p) => a + (s.armies[p].noble || 0), 0);
    let html = '<button class="x" data-rshut aria-label="close">✕</button><h2>' + t('hamFoundT') + '</h2><p class="desc">' + V.hamLimit() + ' · ' + t('u_noble') + ' ×' + nobles + '</p>';
    if (spot.fog) html += '<p class="why">' + t('hamFog') + '</p>';
    else if (spot.water) html += '<p class="why">' + t('hamWater') + '</p>';
    else {
      G.mark('spot');   // the player has looked at what a spot gives (a guided task asks for it)
      if (!c.ok && c.why !== 'lacking') html += '<p class="why top">' + V.lackText(c) + '</p>';   // why a village cannot stand here is said before the long list, not only under the button at its end
      const info = G.spotInfo(spot.x, spot.y), sh = spot.sh = landAt(spot.x, spot.y), tb = sh ? G.terrain(sh) : null, hints = [];
      /* the look that fits the land is offered first; the player may pick any other */
      if (sh && !spot.auto) { spot.auto = 1; look = sh.sand >= .3 ? 'desert' : sh.snow >= .3 ? 'snow' : tb.coast && spot.y > 2700 ? 'tropic' : sh.water >= .08 && !tb.coast ? 'river' : sh.forest >= .22 ? 'forest' : sh.rock >= .45 ? 'rock' : tb.coast ? 'coast' : 'plain'; }
      if (tb) { const best = Object.keys(tb).filter(k => k !== 'coast' && tb[k] > 0).sort((a, b) => tb[b] - tb[a])[0]; if (best && tb[best] >= .15) hints.push(['good', t(tb[best] >= .3 ? 'sp_great' : 'sp_good', { b: t('tb_' + best) })]); if (tb.coast) hints.push(['good', t('sp_coast')]); if (tb.food < 0) hints.push(['bad', t('sp_barren')]); }
      if (info.help > 30 * 60) hints.push(['bad', t('sp_far', { t: dm(info.help) })]); else if (info.help < 10 * 60) hints.push(['good', t('sp_near')]);
      if (info.camps.n >= 25) hints.push(['good', t('sp_camps', { n: info.camps.n })]); else if (info.camps.n < 3) hints.push(['bad', t('sp_nocamps')]);
      const foe = info.bots.find(b => b.mood === 'att' && b.dist < 600); if (foe) hints.push(['bad', t('sp_danger', { b: D.BOTS.find(b => b.id === foe.id).town })]);
      html += '<h3><span>' + t('spLand') + '</span></h3>' + (tb ? '<p class="ptb big">' + V.tbHtml(tb, true) + '</p><p class="desc more">' + ['forest', 'rock', 'snow', 'water', 'field', 'sand'].filter(k => sh[k] >= .05).sort((a, b) => sh[b] - sh[a]).map(k => t('ld_' + k) + ' ' + Math.round(sh[k] * 100) + ' %').join(' · ') + '</p>' : '<p class="desc">' + t('spLandWait') + '</p>') +
        (hints.length ? '<p class="sphints">' + hints.map(h => '<span class="' + h[0] + '">' + h[1] + '</span>').join('') + '</p>' : '') + townsHtml(sh) +
        '<h3><span>' + t('spOwn') + '</span></h3><p class="time">' + t('spFrom') + ' <b>' + V.pname(info.from) + '</b> · ' + t('dist', { n: num(info.dist) }) + ' · ' + t('hamWay') + ' <b>' + dm(info.secs) + '</b></p>' +
        info.own.map(o => '<div class="sprow"><b>' + V.pname(o.id) + '</b><span>' + t('dist', { n: num(o.dist) }) + '</span><span title="' + t('spCartT') + '">' + icon('carry') + dm(o.cart) + '</span><span title="' + t('spWalkT') + '">⚔ ' + dm(o.walk) + '</span></div>').join('') +
        '<h3><span>' + t('spBots') + '</span></h3>' + info.bots.map(b => '<div class="sprow"><b>' + D.BOTS.find(x => x.id === b.id).town + '</b><span>' + t('dist', { n: num(b.dist) }) + '</span><span>' + t('hallLv') + ' ' + b.level + '</span><span class="' + (b.mood === 'att' ? 'bad' : '') + '">' + t('mood_' + b.mood) + '</span></div>').join('') +
        '<h3><span>' + t('spReach') + '</span></h3><p class="time">' + icon('carry') + ' ' + t('spCamps', { n: info.camps.n, m: info.camps.mins }) + (info.camps.n ? ' · ' + t('spYield', { n: num(info.camps.rate) }) : '') + '</p>' +
        (info.forts.length ? '<p class="time">' + t('spForts') + ' ' + info.forts.map(f => t(f.id) + ' (' + t('dist', { n: num(f.dist) }) + (f.held ? ' ✓' : '') + (f.sea ? ' · ' + t('bySea') : '') + ')').join(', ') + '</p>' : '') +
        '<h3><span>' + t('hamLook') + '</span></h3><div class="looks">' + D.HAM.lands.map(l => '<button class="lookb' + (l === look ? ' on' : '') + '" data-rlook="' + l + '"><img src="art/ham/' + l + '-s.jpg' + V.ARTV + '" alt=""><b>' + t('land_' + l) + '</b></button>').join('') + '</div>' +
        '<h3><span>' + t('cost') + '</span></h3><div class="cost">' + V.costRow(hi.foundCost, { res: s.stores[info.from] }) + '</div>' +
        '<button class="go" data-rsettle' + (c.ok ? '' : ' disabled') + '>' + t('hamSend') + '</button>' + (c.ok ? '' : '<p class="why">' + V.lackText(c) + '</p>' + V.bringBtn(c)) + '<p class="desc more">' + t('spMove') + '</p>';
    }
    const top = el.scrollTop; el.innerHTML = html; el.hidden = false; el.scrollTop = top;
  }
  /* the towns this player has not founded yet, offered on every free spot: what each needs, whether THIS spot suits it (and
     if not, why), the price and the settlers' way. Towns already standing or on the way are not offered again. */
  function townsHtml(sh) {
    const s = G.state, fit = k => sh ? G.townFit(k, sh) : null;
    const ks = Object.keys(D.TOWNS).filter(k => !s.towns[k] && !G.hamInfo().trips.some(tr => tr.town === k)).sort((a, b) => (fit(b) && fit(b).ok ? 1 : 0) - (fit(a) && fit(a).ok ? 1 : 0));   // the towns that suit this spot first
    if (!ks.length) return '';
    return '<h3><span>' + t('townsT') + '</span></h3><p class="desc more">' + t('tnOne') + ' ' + t('tnNoNoble') + '</p>' + ks.map(k => {
      const T = D.TOWNS[k], R = G.townRule[k], f = fit(k), need = t(T.need, { n: Math.round((k === 'mount' ? R.rock : R.water || 0) * 100) });
      let html = '<div class="tnrow' + (f && f.ok ? ' fits' : '') + '"><b>' + t(T.name) + '</b> <span class="' + (f ? f.ok ? 'good' : 'bad' : '') + '">' + (f ? (f.ok ? '✓ ' + t('tnFits') : '✗ ' + t(f.why, f)) : t('spLandWait')) + '</span><p class="desc more">' + need + '</p>' + (s.lv.hall < T.needHall ? '<p class="why">' + t('siteNeed', { n: T.needHall + 1 }) + '</p>' : '');
      if (f && f.ok) {   // only a spot that suits the town shows its price, the way and the button
        const c = G.canFoundTown(k, spot.x, spot.y, sh), from = G.townFrom(k, spot.x, spot.y);
        html += '<div class="cost">' + V.costRow(T.cost, { res: s.stores[from] }) + '</div><p class="time">' + t('spFrom') + ' <b>' + V.pname(from) + '</b> · ' + t('hamWay') + ' <b>' + dm(G.townSecs(k, spot.x, spot.y)) + '</b></p>' +
          '<button class="go" data-rtfound="' + k + '"' + (c.ok ? '' : ' disabled') + '>' + t('tnSend', { b: t(T.name) }) + '</button>' + (c.ok || c.why === 'siteNeed' ? '' : '<p class="why">' + V.lackText(c) + '</p>' + (c.why === 'lacking' ? V.bringBtn(c) : ''));   // the hall level is said once, above
      }
      return html + '</div>';
    }).join('');
  }
  /* one of your towns picked on the map */
  function drawTown(el) {
    const k = tsel, o = G.posOf(k), A = G.state.armies[k] || {};
    const html = '<button class="x" data-rshut aria-label="close">✕</button><h2>' + t(D.TOWNS[k].name) + '</h2><p class="desc">' + t('pTown') + ' · ' + t('hallLv') + ' ' + G.state.lv[D.TOWNS[k].hall] + ' · ' + t('dist', { n: num(Math.round(farTo('home', o))) }) + ' · ' + num(Object.values(A).reduce((a, b) => a + b, 0)) + ' ⚔</p>' +
      '<p class="verdict win">' + t('yourTown') + '</p><button class="go" data-rtown="' + k + '">' + t('enterTown') + '</button><div class="acts2"><button class="mini" data-rsend data-rto="' + k + '">' + t('sendRes') + '</button><button class="mini" data-rmove data-rto="' + k + '">' + t('moveArmy') + '</button></div>';
    const top = el.scrollTop; el.innerHTML = html; el.hidden = false; el.scrollTop = top;
  }
  function drawPanel() {
    const el = $('rpanel');
    if (!node) { if (tsel && G.has(tsel)) drawTown(el); else if (spot) drawSpot(el); else el.hidden = true; return; }
    const s = G.state, bot = D.BOTS.find(x => x.id === node), n = bot ? Object.assign({ kind: 'bot' }, bot) : G.place(node), now = Date.now();
    const bn = bot ? G.botNow(node) : null, A = army(), many = V.many();
    const info = G.placeInfo(node, from);
    let html = '<button class="x" data-rshut aria-label="close">✕</button><h2>' + (bot ? bot.town : t(n.id)) + '</h2><p class="desc">' + (bot ? t('owner') + ' ' + bot.who + ' · ' + V.ptsWord(bn.points) + ' · ' + t('hallLv') + ' ' + bn.level : t(n.wild ? 'wild_' + n.wild : n.kind) + (n.kind === 'camp' ? ' · ' + t('mightL') + ' ' + t('might' + info.might) : '')) + ' · ' + t('dist', { n: num(info.dist) }) + '</p>';
    if (bot) html += '<div class="stats"><div class="stat"><span>' + t('loyalty') + '</span><b>' + info.loy + ' / 100</b></div></div>';
    if (n.far) html += '<p class="desc">' + t('wildCamp') + '</p>';
    if (bot && bn.shieldUntil > now) html += '<p class="why">' + t('shield') + ' <span data-until="' + bn.shieldUntil + '">' + clock(bn.shieldUntil - now) + '</span></p>';
    if (n.sea && !G.canSail()) html += '<p class="why">' + t('needShips') + '</p>';
    if (n.kind === 'fort' && info.owner && info.owner !== 'me') { const ob = D.BOTS.find(x => x.id === info.owner); html += '<p class="why">' + t('holds') + ' ' + ob.who + ' (' + ob.town + ')</p>'; }
    if (n.kind === 'fort' && info.held) html += '<p class="verdict win">' + t('held') + '</p><p class="desc">' + t('bonus') + ': ' + Object.keys(n.bonus).map(k => '+' + Math.round(n.bonus[k] * 100) + ' % ' + t('b_' + k)).join(', ') + '</p>';
    else {
      const here = G.campNow(node);
      html += '<div class="stats">' +
        '<div class="stat"><span>' + t('guards') + (info.sight ? ' <small class="sight" title="' + t('sightHow') + '">· ' + t('sightNote') + '</small>' : '') + '</span><b>' + (info.known ? (unitsText(here.guard) || t('guardNone')) + ((bot ? bn.wall : n.wall) ? ' · ' + t('wall') + ' ' + (bot ? bn.wall : n.wall) : '') : t('unknown')) + '</b></div>' +
        (bot ? '<div class="stat"><span>' + t('stockNow') + '</span><b>' + (info.known ? Object.keys(here.loot).map(k => icon(k) + num(here.loot[k])).join(' ') : '?') + '</b></div>' : n.kind === 'camp' ? '<div class="stat' + (info.seen ? ' wide' : '') + '"><span>' + t('lootNow') + (info.seen ? ' · ' + t('seenAgo') + ' ' + V.agoEl(info.seen.at) : '') + '</span><b>' + (info.seen ? D.RES.map(k => icon(k) + num(info.seen.loot[k] || 0)).join(' ') : t('lootUnknown')) + '</b></div>' +   /* never the live stock: only what your men saw last */
          (info.rate ? '<div class="stat"><span>' + t('campRate') + '</span><b>+' + num(info.rate) + ' ' + t('perHour') + '</b></div>' : '') +
          (info.last ? '<div class="stat wide"><span>' + t('lastRaid') + ' · ' + V.agoEl(info.last.at) + '</span><b class="' + (info.last.win ? '' : 'bad') + '">' + (info.last.win ? '+' + num(info.last.got) + (info.last.haul ? ' · ' + t('haulS_' + info.last.haul) : '') + (info.last.dead ? ' · ' + t('lost', { n: info.last.dead }) : '') : t('lostFight')) + '</b></div>' : '')
          : '<div class="stat"><span>' + t('bonus') + '</span><b>' + Object.keys(n.bonus).map(k => '+' + Math.round(n.bonus[k] * 100) + ' % ' + t('b_' + k)).join(', ') + '</b></div>') + '</div>';
      if (many) {   // where the party leaves from: every settlement with its distance and its infantry's marching time
        const sea = !!n.sea, list = G.settlements();
        html += '<h3><span>' + t('fromL') + '</span></h3><select class="fsel wide" data-rfrom>' + list.map(p => { const d = Math.round(farTo(p.id, n)); return '<option value="' + p.id + '"' + (p.id === from ? ' selected' : '') + '>' + V.pname(p.id) + ' · ' + t('dist', { n: num(d) }) + ' · ' + dur(G.travelSecs(node, sea ? { barge: 1 } : { spear: 1 }, p.id)) + ' · ' + num(p.men) + ' ⚔</option>'; }).join('') + '</select>' + (sea ? '<p class="desc">' + t('seaFrom') + '</p>' : '');
      }
      html += '<h3><span>' + t('pickArmy') + '</span></h3>' + (Object.keys(D.UNITS).filter(u => A[u] > 0 && (n.sea || !D.UNITS[u].ship)).length > 1 ? '<div class="acts2"><button class="mini" data-rall="1">' + t('pickAll') + '</button><button class="mini" data-rall="0">' + t('pickNone') + '</button></div>' : '');
      let any = false;
      for (const u of Object.keys(D.UNITS)) {
        if (D.UNITS[u].ship && !n.sea) { pick[u] = 0; continue; }
        if (!A[u]) continue; any = true;
        if (u === 'noble' && !bot) { pick[u] = 0; continue; }
        pick[u] = Math.min(pick[u] === undefined ? (u === 'scout' || u === 'noble' ? 0 : A[u]) : pick[u], A[u]);
        html += '<div class="unit">' + V.uimg(u, 'sm') + '<div><b>' + t('u_' + u) + '</b><span>' + (D.UNITS[u].ship ? D.UNITS[u].hold + ' ' + t('holdL') : t('att') + ' ' + D.UNITS[u].att) + ' · ' + t('carry') + ' ' + D.UNITS[u].carry + '</span></div>' +
          '<button class="step" data-rstep="' + u + ':-5">−</button><input class="cnt" type="number" inputmode="numeric" min="0" max="' + A[u] + '" value="' + pick[u] + '" data-rcnt="' + u + '"><button class="step" data-rstep="' + u + ':5">+</button><small>/ ' + A[u] + '</small></div>';
      }
      if (any) { const h = G.heroInfo(), here = h.at === from; html += '<button class="mini wide herob' + (h.lead && h.fit && !h.away && here ? ' on' : '') + '" data-rhero' + (h.fit && !h.away && here ? '' : ' disabled') + '><img src="art/hero/' + h.cls + '.jpg' + V.ARTV + '" alt="">' + (!h.fit ? t('heroHurt') + ' <span data-until="' + h.healAt + '">' + clock(h.healAt - now) + '</span>' : h.away ? t('heroAway') : !here ? t('heroElse', { b: V.pname(h.at) }) : t(h.lead ? 'leadOn' : 'leadOff') + (h.lead && h.att ? ' · +' + h.att + ' %' : '')) + '</button>'; }
      if (!any) html += '<p class="why">' + t(many ? 'noArmyHere' : 'noArmy') + '</p>';
      else {
        const sent = Object.fromEntries(Object.keys(pick).filter(u => pick[u] > 0).map(u => [u, pick[u]])), has = Object.keys(sent).some(u => D.UNITS[u].att > 0);
        const fl = G.fleet(sent), sail = !n.sea || (fl.hold > 0 && fl.men <= fl.hold);
        if (n.sea) html += '<p class="time hold' + (sail ? '' : ' bad') + '">' + t('holdNow') + ' <b>' + fl.men + ' / ' + fl.hold + '</b></p>' + (sail ? '' : '<p class="why">' + t(fl.hold ? 'needHold' : 'needFleet') + '</p>');
        const f = has ? G.forecast(node, sent, from) : null;
        const any2 = Object.keys(sent).length > 0, secs = any2 ? G.travelSecs(node, sent, from, G.heroLeads(from)) : 0, pace = any2 ? G.paceOf(node, sent) : null, hl = G.heroInfo(), pi = G.partyInfo();
        html += '<p class="time">' + t('carryAll') + ' <b>' + num(G.carryOf(sent, hl.lead && hl.fit && !hl.away && hl.at === from)) + '</b>' + (pace ? ' · ' + t('paceBy') + ' <b>' + t('u_' + pace) + '</b>' : '') + '</p>' +   /* what the chosen men bring home, and who slows them down */
          '<p class="time">' + t('travel') + ' <b>' + (any2 ? dur(secs) : '–') + '</b>' + (any2 ? ' · ' + t('wayBoth') + ' <b>' + dur(2 * secs) + '</b>' : '') + (f && info.known ? ' · ' + t('armyAtt') + ' ' + num(f.attack) + ' / ' + t('def') + ' ' + num(f.defence) : '') + '</p>' +
          (pi.n * 2 >= pi.max ? '<p class="desc">' + t('parties', { n: num(pi.n), m: num(pi.max) }) + '</p>' : '') +   /* the limit matters only when it is near */
          '<div class="acts2"><button class="mini" data-rscout' + (A.scout ? '' : ' disabled') + '>' + t('scoutIt') + '</button>' +
          '<button class="mini go2 ' + (f && info.known ? f.label : '') + '" data-rattack' + (has && sail ? '' : ' disabled') + '>' + t('attack') + (f && info.known ? '<small>' + t(f.label) + '</small>' : '') + '</button></div>' +
          (!(s.stats.wins > 0) && n.kind === 'camp' ? '<p class="desc more tipl">' + t(info.sight ? 'firstRaidTip' : 'sightHow') + '</p>' : '');   // before the first win: how to keep the losses small
      }
    }
    if (n.kind === 'camp') {   // the helper's saved parties, one tap from the map too
      const fi = G.farmInfo(from);
      html += '<h3><span>' + t('farmH') + '</span></h3><div class="acts2">' + ['A', 'B'].map(k => '<button class="mini" data-rtpl="' + k + '"' + (Object.keys(fi[k].units).length ? '' : ' disabled') + '>' + t('tplSend', { k }) + '<small>' + (unitsText(fi[k].units) || t('tplNone')) + '</small></button>').join('') + '</div>' +
        '<div class="acts2"><button class="mini' + (info.rep ? ' on' : '') + '" data-rrep>' + (info.rep ? t('repOn', { k: info.rep }) : t('repOff')) + '</button><button class="mini" data-farm>' + t('farmOpen') + '</button></div>';
    }
    const out = (info.out + info.back) ? s.region.marches.filter(m => m.node === node).sort((x, y) => (x.left ? x.backAt : x.arriveAt) - (y.left ? y.backAt : y.arriveAt)) : [];
    if (out.length > 4) html += '<p class="desc">' + t('partiesHere', { a: info.out, b: info.back }) + '</p>';
    for (const m of out.slice(0, 4)) html += '<div class="prog"><i data-from="' + (m.left ? m.arriveAt : m.startAt) + '" data-to="' + (m.left ? m.backAt : m.arriveAt) + '"></i><b>' + (m.left ? t('returning') : t('marching')) + ' · <span data-until="' + (m.left ? m.backAt : m.arriveAt) + '">' + clock((m.left ? m.backAt : m.arriveAt) - now) + '</span></b></div>';
    const top = el.scrollTop; el.innerHTML = html; el.hidden = false; el.scrollTop = top;
  }
  /* when to redraw the panel: the engine's counter moves with every party that leaves, fights or comes home */
  const sign = () => { const s = G.state; return [node, from, spot ? spot.x + ':' + spot.y + look + (spot.sh ? 1 : landAt(spot.x, spot.y) ? 2 : 0) + Object.keys(s.armies).map(p => s.armies[p].noble).join('') + G.hamInfo().count + ':' + G.hamInfo().trips.length + ':' + s.lv.hall + Object.keys(s.towns).join('') + Object.keys(D.TOWNS).map(k => Math.floor(s.stores[G.townFrom(k, spot.x, spot.y)].silver / 500)).join('') + Math.floor(s.stores[G.foundFrom(spot.x, spot.y)].wood / 500) : '', tsel, node && G.place(node) && G.place(node).kind === 'fort' ? G.placeInfo(node).owner || '-' : '', JSON.stringify(army()), G.rev, node ? Math.floor(Date.now() / 60000) : 0].join('|'); };
  function refresh(force) {
    if (root.hidden) return;
    if (node && G.placeInfo(node).gone) { node = null; force = true; }   // the neighbour's village just became yours: its attack panel has nothing more to say
    drawNodes();
    const now = sign();
    if (force || now !== sig) { sig = now; drawPanel(); }
    const inc = G.incoming().length;   // an attack on the way to you: a red mark on the overview button
    if (inc !== incShown) { incShown = inc; $('rmoves').innerHTML = t('moves') + (inc ? '<em class="alarm">' + inc + '</em>' : ''); }
  }
  let incShown = -1;

  let downOn = '';
  const spread = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  root.addEventListener('pointerdown', e => {
    downOn = '';
    if (e.target.closest('#rpanel')) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const hit = e.target.closest('[data-rnode],[data-rham]'); downOn = hit ? (hit.dataset.rnode ? '[data-rnode="' + hit.dataset.rnode + '"]' : '[data-rham="' + hit.dataset.rham + '"]') : '';   // the markers are redrawn often (every raid that lands): a tap must still reach the marker the finger came down on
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
  root.addEventListener('wheel', e => { if (e.target.closest('#rpanel')) return; e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
  root.addEventListener('input', e => { const u = e.target.dataset.rcnt; if (!u) return; pick[u] = Math.max(0, Math.min(army()[u], Math.floor(Number(e.target.value) || 0))); });
  root.addEventListener('change', e => { if (e.target.dataset.rcnt) drawPanel(); else if ('rfrom' in e.target.dataset) { from = e.target.value; pick = {}; fitHold(); refresh(true); } });
  root.addEventListener('click', e => {
    if (drag && drag.moved > 6) return;
    const el = e.target.closest('[data-rnode],[data-rtsel],[data-rtfound],[data-rclose],[data-rshut],[data-rstep],[data-rscout],[data-rattack],[data-rrank],[data-rfound],[data-rtown],[data-rall],[data-rhero],[data-rham],[data-rlook],[data-rsettle],[data-rtpl],[data-rrep],[data-farm],[data-moves],[data-rsend],[data-rmove],[data-rfrom]') || (e.target.closest('#rpanel') ? null : downOn && root.querySelector(downOn));   // the marker the finger came down on, if a redraw took it away meanwhile
    if (el && ('farm' in el.dataset || 'moves' in el.dataset || 'rsend' in el.dataset || 'rmove' in el.dataset || 'rfrom' in el.dataset)) return;   // the helper and the movement overview open themselves (ui.js)
    if (el && el.dataset.rtpl) { const r = G.farmSend(node, el.dataset.rtpl, from); if (r.ok) V.snd('drum'); else toast(t(r.why, r)); refresh(true); return; }
    if (el && 'rrep' in el.dataset) { const on = G.placeInfo(node).rep, r = G.farmRepeat(node, on ? null : 'A', from); if (!r.ok) toast(t(r.why, r)); else if (!on) toast(t('repStarted', { k: 'A' })); refresh(true); return; }
    if (el && el.dataset.rham) { window.VillageHam.open(el.dataset.rham); return; }
    if (el && el.dataset.rlook) { look = el.dataset.rlook; drawPanel(); return; }
    if (el && el.dataset.rtsel) { tsel = el.dataset.rtsel; node = null; spot = null; refresh(true); reveal(); return; }
    if (el && el.dataset.rtfound) { const k = el.dataset.rtfound, r = G.foundTown(k, spot.x, spot.y, spot.sh || landAt(spot.x, spot.y)); if (r.ok) { toast(t('tnTrip', { b: t(D.TOWNS[k].name) }) + ' · ' + dm(r.secs)); spot = null; V.render(); } else toast(V.lackText(r)); refresh(true); return; }
    if (el && 'rsettle' in el.dataset) { const r = G.foundHam(spot.x, spot.y, look, spot.sh || landAt(spot.x, spot.y)); if (r.ok) { toast(t('hamTrip')); spot = null; V.render(); } else toast(t(r.why, r)); refresh(true); return; }
    if (!el && !e.target.closest('#rpanel') && G.state.lv.hall >= 3) {   // a tap on the open map: a place for a new village
      const x = Math.round((e.clientX - panX) / scale - OX), y = Math.round((e.clientY - panY) / scale - OY);
      spot = { x, y, water: isWater(x, y), fog: !regAt(x, y) }; node = null; tsel = null; refresh(true); reveal(); return;
    }
    if (el && 'rhero' in el.dataset) { G.heroLead(!G.heroInfo().lead); drawPanel(); return; }
    if (el && el.dataset.rall) { for (const u of Object.keys(D.UNITS)) pick[u] = el.dataset.rall === '1' && u !== 'scout' && u !== 'noble' ? army()[u] : 0; fitHold(); drawPanel(); return; }
    if (el && el.dataset.rtown) { V.goTown(el.dataset.rtown); return; }
    if (!el) return;
    if ('rrank' in el.dataset) {
      const rows = G.ranking();
      document.getElementById('sheet').innerHTML = '<button class="x" data-shut aria-label="close">✕</button><h2>' + t('rank') + '</h2>' + rows.map((r, i) => '<div class="unit' + (r.me ? ' me' : '') + '"><div><b>' + (i + 1) + '. ' + (r.me ? t('village') : r.town) + '</b><span>' + (r.me ? t('you') : r.who) + '</span></div><b>' + num(r.points) + '</b></div>').join('');
      document.getElementById('modal').hidden = false; return;
    }
    if (el.dataset.rnode) { node = el.dataset.rnode; spot = null; tsel = null; pick = {}; pickFrom(); fitHold(); refresh(true); reveal(); }
    else if ('rclose' in el.dataset) { root.hidden = true; node = null; V.render(); }
    else if ('rshut' in el.dataset) { node = null; spot = null; tsel = null; refresh(true); }
    else if (el.dataset.rstep) { const [u, d] = el.dataset.rstep.split(':'); pick[u] = Math.max(0, Math.min(army()[u], (pick[u] || 0) + Number(d))); drawPanel(); }
    else {
      const scout = 'rscout' in el.dataset;
      const r = G.send(node, scout ? { scout: Math.max(1, Math.min(pick.scout || 1, army().scout)) } : pick, scout ? 'scout' : 'raid', from);
      if (!r.ok) toast(t(r.why, r)); else pick = {};
      refresh(true);
    }
  });
  window.addEventListener('resize', () => { if (!root.hidden) fit(); });
  setInterval(() => { if (!root.hidden && !document.hidden) refresh(); }, 500);

  /* on a phone the panel covers the lower part of the map: slide the chosen place into the strip that stays visible */
  function reveal() {
    if (root.clientWidth >= 860 || (!node && !spot && !tsel)) return;
    const b = node && D.BOTS.find(x => x.id === node), n = node ? b || G.place(node) : spot || (tsel && G.posOf(tsel)); if (!n) return;
    const y = (n.y + OY) * scale + panY, x = (n.x + OX) * scale + panX, h = root.clientHeight;
    if (y > h * .34 || y < 110 || x < 40 || x > root.clientWidth - 40) { panX = root.clientWidth / 2 - (n.x + OX) * scale; panY = h * .22 - (n.y + OY) * scale; move(0, 0); refresh(true); }
  }
  window.VillageRegion = {
    open() { root.hidden = false; if (window.VillagePerf) window.VillagePerf.map(); if (!$('rlos').firstChild) for (const R of REGS) { const im = picOf(R); im.style.cssText = 'left:' + ((R.x + OX) / WW * 100) + '%;top:' + ((R.y + OY) / HH * 100) + '%;width:' + (R.w / WW * 100 + .01) + '%;height:' + (R.h / HH * 100 + .01) + '%'; $('rlos').appendChild(im); }
      $('rback').textContent = t('backHome'); $('rrank').textContent = t('rank'); $('rfarm').textContent = t('farmShort'); incShown = -1; nodesSig = ''; lineSig = -1; panX = panY = 0; fit(); refresh(true); },
    /* open the map on a place and pick it (from the helper and the movement overview) */
    show(id, origin) { const n = G.place(id); if (!n) return; this.open(); node = id; spot = null; pick = {}; pickFrom(); if (origin && G.has(origin)) from = origin; fitHold(); panX = root.clientWidth / 2 - (n.x + OX) * scale; panY = root.clientHeight * (root.clientWidth < 860 ? .22 : .5) - (n.y + OY) * scale; move(0, 0); refresh(true); },
    /* the guided task "found the harbour / mountain / fishing town": open the map on the nearest good spot for it (TOWNS.hint)
       and pick that spot, so the founding panel shows at once what the town needs and that the land there suits it */
    hint(k) {
      const T = D.TOWNS[k]; if (!T || !T.hint || !T.hint.length) { this.open(); return; }
      const own = G.places().map(G.posOf), d = h => Math.min(...own.map(o => Math.hypot(o.x - h[0], o.y - h[1])));
      const h = T.hint.slice().sort((a, b) => d(a) - d(b))[0];
      this.open(); node = null; tsel = null; spot = { x: h[0], y: h[1], water: isWater(h[0], h[1]), fog: !regAt(h[0], h[1]) };
      panX = root.clientWidth / 2 - (h[0] + OX) * scale; panY = root.clientHeight * (root.clientWidth < 860 ? .22 : .5) - (h[1] + OY) * scale; move(0, 0); refresh(true);
      const go = () => { const el = $('rpanel'), r = el.querySelector('.tnrow.fits'); if (r) el.scrollTop = Math.max(0, r.offsetTop - 50); else if (spot && spot.x === h[0] && tries++ < 20) setTimeout(go, 300); }; let tries = 0;   // the land is read once its picture has loaded
      setTimeout(go, 100);
    },
    /* the land around a spot as shares (null while its picture loads): the founding panel, and anyone who wants to check a spot */
    land: landAt,
    refresh: () => refresh(true)
  };
})();
