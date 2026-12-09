/* Life on the map: cloud shadows, birds, river shimmer, chimney smoke, people and carts on the roads,
   building-site dust and little "+wood" pops. Purely decorative; the game works the same without it. */
(() => {
  'use strict';
  const ART = window.VillageArt || {}, W = (ART.size || [1536, 1024])[0], H = (ART.size || [1536, 1024])[1], cv = document.getElementById('fx');
  if (!cv) return;
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d', { alpha: true, desynchronized: false }), ANCH = window.VillageAnchors || { smoke: {}, fire: {} };
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
  let world = { shown: {}, job: null, rates: {}, people: 0 }, last = 0, time = 0;
  /* Výkon: under Plynulost fewer particles and walkers (dens), drawn at most 30 times a second at screen resolution 1;
     under Krása everything as before, at most 60 times a second (a 120 Hz screen gains nothing from more for smoke and water). */
  const PERF = window.VillagePerf, lite = () => !!(PERF && PERF.lite);
  let dens = lite() ? .45 : 1;
  if (PERF) PERF.on(l => { dens = l ? .45 : 1; });

  /* ----- where the river is: read it off the landscape itself (turquoise pixels) ----- */
  const CELL = 8, mw = W / CELL, mh = H / CELL;
  let water = null, waterCells = [], foamCells = [];
  const ground = new Image();
  ground.onload = () => {
    const o = document.createElement('canvas'); o.width = mw; o.height = mh;
    const x = o.getContext('2d'); x.drawImage(ground, 0, 0, mw, mh);
    let d; try { d = x.getImageData(0, 0, mw, mh).data; } catch { return; }
    water = new Uint8Array(mw * mh);
    for (let i = 0; i < mw * mh; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      if (b > r + 28 && g > r + 12 && b > 100 && r < 150) { water[i] = 1; waterCells.push(i); }
    }
    // white water (falls, weir, rapids): very bright, slightly bluish cells that touch the river
    for (let i = 0; i < (window.TOWN === 'port' || window.TOWN === 'delta' ? 0 : mw * mh); i++) {   // not in the harbour: surf on the beach is not a waterfall
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      if (Math.min(r, g, b) < 172 || b < r - 6) continue;
      const x = i % mw, y = Math.floor(i / mw);
      let near = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < mw && yy < mh && water[yy * mw + xx]) near++; }
      if (near >= 3) foamCells.push(i);
    }
  };
  ground.src = !window.TOWN || window.TOWN === 'home' ? 'art/base-mask.jpg' : 'art/' + window.TOWN + '/base-mask.jpg';
  const isWater = (x, y) => water && x >= 0 && y >= 0 && x < W && y < H && water[Math.floor(y / CELL) * mw + Math.floor(x / CELL)] === 1;
  const waterPoint = () => { const i = pick(waterCells); return [(i % mw) * CELL + rnd(0, CELL), Math.floor(i / mw) * CELL + rnd(0, CELL)]; };

  /* ----- river: glints and short streaks drifting downstream (upper right to lower left) ----- */
  const glints = [], streaks = [];
  function river(dt) {
    if (!waterCells.length) return;
    while (glints.length < (calm ? 20 : 110 * dens)) { const [x, y] = waterPoint(); glints.push({ x, y, t: 0, life: rnd(.5, 1.5), s: rnd(1.5, 3.5) }); }
    while (streaks.length < (calm ? 0 : 170 * dens)) { const [x, y] = waterPoint(); streaks.push({ x, y, t: 0, life: rnd(1.2, 3), len: rnd(8, 18) }); }
    c.lineCap = 'round';
    for (let i = streaks.length - 1; i >= 0; i--) {
      const s = streaks[i]; s.t += dt; s.x -= 26 * dt; s.y += 16 * dt;
      if (s.t > s.life || !isWater(s.x, s.y)) { streaks.splice(i, 1); continue; }
      if (off(s.x, s.y, s.len)) continue;
      const a = Math.sin(s.t / s.life * Math.PI) * .32;
      c.strokeStyle = 'rgba(235,255,250,' + a.toFixed(3) + ')'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x + s.len * .85, s.y - s.len * .52); c.stroke();
    }
    for (let i = glints.length - 1; i >= 0; i--) {
      const g = glints[i]; g.t += dt;
      if (g.t > g.life) { glints.splice(i, 1); continue; }
      if (off(g.x, g.y, 8)) continue;
      const a = Math.sin(g.t / g.life * Math.PI);
      c.fillStyle = 'rgba(255,255,245,' + (a * .85).toFixed(3) + ')';
      c.beginPath(); c.moveTo(g.x - g.s * 2 * a, g.y); c.lineTo(g.x, g.y - g.s * .6); c.lineTo(g.x + g.s * 2 * a, g.y); c.lineTo(g.x, g.y + g.s * .6); c.fill();
    }
  }

  /* ----- white water: spray rising from falls and the weir, and bright flecks tumbling down ----- */
  const spray = [];
  const builtOver = (x, y) => Object.keys(world.shown).some(id => { const t = world.shown[id], b = t && ART[id] && ART[id][t]; return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h && covered(id + '-' + t, b, x, y); });
  function falls(dt) {
    if (!foamCells.length || calm) return;
    for (let k = 0; k < 5 * dens; k++) {
      if (spray.length > 420 * dens) break;
      const i = pick(foamCells), x = (i % mw) * CELL + rnd(0, CELL), y = Math.floor(i / mw) * CELL + rnd(0, CELL), mist = Math.random() < .25;
      if (builtOver(x, y)) continue;   // a building now stands on that stretch of water
      spray.push(mist ? { x, y, vx: rnd(-4, 4), vy: rnd(-10, -4), r: rnd(1.5, 3), t: 0, life: rnd(.7, 1.2), mist } : { x, y, vx: rnd(-3, 3), vy: rnd(22, 46), r: rnd(1, 2), t: 0, life: rnd(.35, .7) });
    }
    for (let i = spray.length - 1; i >= 0; i--) {
      const p = spray[i]; p.t += dt;
      if (p.t > p.life) { spray.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (off(p.x, p.y, 6)) continue;
      const k = p.t / p.life, a = Math.sin(k * Math.PI) * (p.mist ? .1 : .6);
      c.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.mist ? p.r + k * 2.5 : p.r, 0, 7); c.fill();   // fine spray only: big soft puffs read as bubbles
    }
  }

  /* ----- day and night: a slow cycle; at night the valley turns blue and every finished building glows ----- */
  const nightEl = document.getElementById('night'), CYCLE = 12 * 60000, fixed = (location.search.match(/[?&]time=(day|night)/) || [])[1];
  function darkness() {
    if (fixed) return fixed === 'night' ? 1 : 0;
    const p = (Date.now() % CYCLE) / CYCLE;                 // 0..1: day until .66, dusk to .75, night to .92, dawn to 1
    return p < .66 ? 0 : p < .75 ? (p - .66) / .09 : p < .92 ? 1 : 1 - (p - .92) / .08;
  }
  function lights(n) {
    const o = (n * .6).toFixed(3); if (nightEl && nightEl._o !== o) nightEl.style.opacity = nightEl._o = o;
    if (n < .1) return;
    c.globalCompositeOperation = 'lighter';
    for (const id of Object.keys(world.shown)) {
      const tier = world.shown[id], b = tier && ART[id] && ART[id][tier]; if (!b) continue;
      const x = b.x + b.w * .5, y = b.y + b.h * .58, r = Math.min(b.w, b.h) * .42 * (1 + Math.sin(time * 2.3 + b.x) * .04);
      if (off(x, y, r)) continue;
      const g = c.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(255,196,110,' + (.5 * n).toFixed(3) + ')'); g.addColorStop(.5, 'rgba(255,150,60,' + (.16 * n).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,140,40,0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.globalCompositeOperation = 'source-over';
  }

  /* ----- cloud shadows ----- */
  const clouds = [0, 1, 2, 3, 4].map(i => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(300, 460), v: rnd(7, 12) }));
  function shadows(dt) {
    for (const k of clouds) {
      k.x += k.v * dt; k.y += k.v * .35 * dt;
      if (k.x - k.r > W) { k.x = -k.r; k.y = rnd(-100, H); }
      if (off(k.x, k.y, k.r)) continue;
      const g = c.createRadialGradient(k.x, k.y, k.r * .15, k.x, k.y, k.r);
      g.addColorStop(0, 'rgba(12,28,22,.17)'); g.addColorStop(1, 'rgba(12,28,22,0)');
      c.fillStyle = g; c.fillRect(k.x - k.r, k.y - k.r, k.r * 2, k.r * 2);
    }
  }

  /* ----- birds ----- */
  const birds = []; let nextFlock = 3;
  function flock(dt) {
    nextFlock -= dt;
    if (nextFlock <= 0 && !calm) {
      nextFlock = rnd(7, 16);
      const y = rnd(60, H * .7), dir = Math.random() < .5 ? 1 : -1, n = Math.floor(rnd(3, 7)), v = rnd(70, 110);
      for (let i = 0; i < n; i++) birds.push({ x: dir > 0 ? -30 - i * rnd(14, 26) : W + 30 + i * rnd(14, 26), y: y + rnd(-30, 30) + i * 6, dir, v, ph: rnd(0, 6), s: rnd(5, 8) });
    }
    c.strokeStyle = 'rgba(24,28,30,.75)'; c.lineWidth = 1.8; c.lineCap = 'round';
    for (let i = birds.length - 1; i >= 0; i--) {
      const b = birds[i]; b.x += b.v * b.dir * dt; b.y -= 6 * dt; b.ph += dt * 11;
      if (b.x < -80 || b.x > W + 80) { birds.splice(i, 1); continue; }
      if (off(b.x, b.y + 35, 45)) continue;   // the bird and its shadow on the ground
      const f = Math.sin(b.ph) * b.s * .7;
      c.beginPath(); c.moveTo(b.x - b.s, b.y - f); c.quadraticCurveTo(b.x - b.s * .4, b.y - b.s * .3, b.x, b.y); c.quadraticCurveTo(b.x + b.s * .4, b.y - b.s * .3, b.x + b.s, b.y - f); c.stroke();
      c.fillStyle = 'rgba(10,20,14,.13)'; c.beginPath(); c.ellipse(b.x + 26, b.y + 70, b.s, b.s * .4, 0, 0, 7); c.fill();
    }
  }

  /* ----- smoke, forge glow, building-site dust ----- */
  const puffs = []; let smokeClock = 0;
  function smoke(dt) {
    smokeClock += dt;
    if (smokeClock > .3) {
      smokeClock = 0;
      for (const id of Object.keys(world.shown)) {
        const tier = world.shown[id]; if (!tier) continue;
        for (const p of (ANCH.smoke[id + '-' + tier] || [])) if (Math.random() < .8) puffs.push({ x: p[0] + rnd(-2, 2), y: p[1], vx: rnd(4, 11), vy: rnd(-24, -15), r: rnd(3, 5), t: 0, life: rnd(3, 4.6), tone: 225 });
      }
      if (world.job && ART[world.job.id]) {
        const b = ART[world.job.id].plot;
        for (let i = 0; i < 2; i++) puffs.push({ x: b.x + b.w * rnd(.3, .7), y: b.y + b.h * rnd(.45, .75), vx: rnd(-8, 8), vy: rnd(-12, -5), r: rnd(4, 7), t: 0, life: rnd(1.2, 2), tone: 196, dust: true });
      }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.t += dt;
      if (p.t > p.life) { puffs.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx += 3 * dt; p.r += (p.dust ? 9 : 4.2) * dt;
      if (off(p.x, p.y, p.r)) continue;
      const k = p.t / p.life, a = (p.dust ? .34 : .3) * Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k);
      c.fillStyle = p.dust ? 'rgba(' + p.tone + ',170,120,' + a.toFixed(3) + ')' : 'rgba(' + p.tone + ',' + (p.tone - 4) + ',' + (p.tone - 12) + ',' + a.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
    }
    for (const id of Object.keys(world.shown)) {   // open fires: the forge, the lighthouse beacon
      const fire = world.shown[id] && ANCH.fire[id + '-' + world.shown[id]];
      if (!fire || off(fire[0], fire[1], 32)) continue;
      const r = 26 + Math.sin(time * 9) * 4 + Math.sin(time * 23) * 2, g = c.createRadialGradient(fire[0], fire[1], 2, fire[0], fire[1], r);
      g.addColorStop(0, 'rgba(255,190,90,.55)'); g.addColorStop(1, 'rgba(255,120,30,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(fire[0] - r, fire[1] - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over';
    }
  }

  /* ----- people and carts on the roads ----- */
  const P = window.VillagePaths || {};
  const MAIN = P.main || [[0, 503], [188, 589], [563, 683], [819, 776], [956, 751], [1195, 725], [1365, 657], [1502, 563], [1536, 512]];
  const ROUTES = [MAIN, MAIN].concat(P.side || []), SEA = P.sea || [];   // SEA: where boats sail (the harbour)
  const lengths = route => { let t = 0; const out = [0]; for (let i = 1; i < route.length; i++) { t += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); out.push(t); } return out; };
  const SPRITES = window.VillagePeople || [], folkEl = document.getElementById('folk');
  const walkers = [], showPaths = /[?&]paths=1/.test(location.search);
  function spawn(anywhere) {
    let kind = pick(SPRITES);
    if (kind.sea && (!SEA.length || walkers.filter(w => w.kind.sea).length >= 3)) kind = pick(SPRITES.filter(k => !k.sea));   // only a few boats in the bay at once
    if (!kind) return;
    const route = kind.sea ? pick(SEA) : kind.cart ? MAIN : pick(ROUTES), len = lengths(route), total = len[len.length - 1];
    const el = document.createElement('img');
    el.src = 'art/people/' + kind.src + '.webp'; el.alt = ''; el.draggable = false; el.decoding = 'async';
    el.style.width = (kind.size / W * 100) + '%';
    folkEl.appendChild(el);
    walkers.push({ route, len, total, d: anywhere ? rnd(0, total) : 0, back: Math.random() < .5, v: (kind.sea ? rnd(9, 15) : kind.cart ? rnd(17, 22) : rnd(10, 15)) * (kind.sea || kind.cart ? 1 : kind.size / 36), kind, el, ph: rnd(0, 6), side: kind.sea ? rnd(-14, 14) : rnd(-3, 3) });
  }
  function place(w) {
    const d = w.back ? w.total - w.d : w.d;
    let i = 1; while (i < w.len.length - 1 && w.len[i] < d) i++;
    const a = w.route[i - 1], b = w.route[i], k = (d - w.len[i - 1]) / (w.len[i] - w.len[i - 1] || 1);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + w.side, (b[0] - a[0]) * (w.back ? -1 : 1) >= 0 ? 1 : -1];
  }
  /* The exact outline of every building picture (its -m.png), read once into a small grid, so a walker can tell
     whether a building really stands between it and the viewer. */
  const outlines = {}, MDIR = !window.TOWN || window.TOWN === 'home' ? 'art/b/' : 'art/' + window.TOWN + '/b/';
  function covered(key, b, x, y) {
    let o = outlines[key];
    if (!o) {
      o = outlines[key] = { w: Math.max(4, Math.round(b.w / 4)), h: Math.max(4, Math.round(b.h / 4)), a: null };
      const im = new Image();
      im.onload = () => { const cv = document.createElement('canvas'); cv.width = o.w; cv.height = o.h; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, o.w, o.h); try { const d = g.getImageData(0, 0, o.w, o.h).data; o.a = new Uint8Array(o.w * o.h); for (let k = 0; k < o.a.length; k++) o.a[k] = d[k * 4 + 3]; } catch {} };
      im.src = MDIR + key + '-m.png';
    }
    if (!o.a) return false;
    const mx = Math.floor((x - b.x) / b.w * o.w), my = Math.floor((y - b.y) / b.h * o.h);
    return mx >= 0 && my >= 0 && mx < o.w && my < o.h && o.a[my * o.w + mx] > 24;
  }
  /* The figures are painted pictures placed over the map (not drawn on the effects canvas), so they stay sharp when zoomed in. */
  function folk(dt, night) {
    if (!folkEl || !SPRITES.length) return;
    const want = calm ? 4 : Math.round(Math.min(24, 6 + Math.floor(world.people / 10)) * (dens < 1 ? .5 : 1));
    for (let n = walkers.length; n < want; n++) spawn(n < want - 1 || time < 1);
    while (walkers.length > want) walkers.pop().el.remove();   // the player switched to Plynulost: fewer walkers at once
    const tint = night > .05 ? 'brightness(' + (1 - night * .55).toFixed(2) + ') saturate(' + (1 - night * .3).toFixed(2) + ')' : '';
    if (folkEl._tint !== tint) folkEl.style.filter = folkEl._tint = tint;
    const k = view ? view.ls : 0;   // map pixels per map unit as laid out: walkers move by transform alone (no layout per frame)
    for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i]; w.d += w.v * dt; w.ph += dt * w.v * .5;
      if (w.d >= w.total) { w.el.remove(); walkers.splice(i, 1); continue; }
      const [x, y, face] = place(w), s = w.kind.size, step = Math.sin(w.ph * (36 / s) * 1.6);   // one sway per stride
      const bob = w.kind.sea ? Math.sin(w.ph * .25) * 1.5 : w.kind.cart ? Math.abs(step) * .6 : Math.abs(step) * s * .05;
      const tilt = w.kind.sea ? Math.sin(w.ph * .2) * 2 : w.kind.cart ? step * .8 : step * 3.5;
      const turn = (face < 0 ? ' scaleX(-1)' : '') + ' rotate(' + tilt.toFixed(1) + 'deg)';
      if (k) w.el.style.transform = 'translate(' + ((x - s / 2) * k).toFixed(1) + 'px,' + ((y - s * .93 - bob) * k).toFixed(1) + 'px)' + turn;
      else { w.el.style.left = ((x - s / 2) / W * 100).toFixed(3) + '%'; w.el.style.top = ((y - s * .93 - bob) / H * 100).toFixed(3) + '%'; w.el.style.transform = turn; }
      /* Where a road leads through a building's ground, the walker goes inside: unseen until coming out the other side.
         (Without this, figures showed through the soft edges of the building pictures like ghosts.) */
      let inside = false;
      for (const id of Object.keys(world.shown)) {
        const t = world.shown[id], b = t && ART[id] && ART[id][t];
        if (!b || y >= ART[id].plot.y + ART[id].plot.h * .82 || x < b.x || x > b.x + b.w || y < b.y || y - s > b.y + b.h) continue;   // only buildings the walker is behind
        if (covered(id + '-' + t, b, x, y - s * .45) || covered(id + '-' + t, b, x, y - 3)) { inside = true; break; }
      }
      const want = inside ? 0 : Math.max(0, Math.min(1, w.d / 45, (w.total - w.d) / 45));   // also walk in and out of the map gently instead of popping up
      w.op = w.op === undefined ? want : w.op + (want - w.op) * Math.min(1, dt * 7);
      const op = w.op.toFixed(2), z = Math.round(y);
      if (w._op !== op) w.el.style.opacity = w._op = op;   // only what changed is written
      if (w._z !== z) w.el.style.zIndex = w._z = z;   // the same scale as the buildings' z-index: in front of a house, or hidden behind it
    }
  }

  /* ----- "+3 wood" rising from buildings that produce something ----- */
  const icons = {}; for (const k of ['wood', 'stone', 'silver']) { icons[k] = new Image(); icons[k].src = 'art/ui/' + k + '.webp'; }
  const makers = { sawmill: 'wood', quarry: 'stone', mine: 'silver', ptrade: 'silver' }, due = {}, pops = [];
  function yields(dt) {
    for (const id of Object.keys(makers)) {
      const tier = world.shown[id], rate = world.rates[makers[id]] || 0;
      if (!tier || rate <= 0 || !ART[id] || !ART[id][tier]) continue;
      const every = Math.max(5, 3600 / rate);
      due[id] = (due[id] === undefined ? rnd(1, every) : due[id]) - dt;
      if (due[id] > 0) continue;
      due[id] = every;
      const b = ART[id].plot;
      pops.push({ x: b.x + b.w / 2, y: b.y + b.h * .25, t: 0, text: '+' + Math.max(1, Math.round(rate * every / 3600)), icon: icons[makers[id]] });
    }
    c.font = '700 22px Georgia, serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]; p.t += dt;
      if (p.t > 1.8) { pops.splice(i, 1); continue; }
      if (off(p.x, p.y - 30, 60)) continue;
      const k = p.t / 1.8, y = p.y - 46 * (1 - Math.pow(1 - k, 2));
      c.globalAlpha = k < .15 ? k / .15 : k > .7 ? (1 - k) / .3 : 1;
      if (p.icon.complete && p.icon.naturalWidth) c.drawImage(p.icon, p.x - 30, y - 14, 28, 28);
      c.lineWidth = 5; c.strokeStyle = 'rgba(8,20,12,.9)'; c.strokeText(p.text, p.x + 2, y);
      c.fillStyle = '#fff3c4'; c.fillText(p.text, p.x + 2, y);
      c.globalAlpha = 1;
    }
  }

  /* The canvas covers only the stretch of the map in view (and a margin around it, so a pan does not run past its edge
     between two drawings), at the resolution the screen really shows it, never finer than one pixel per map unit (what
     the old full-map canvas had). That old canvas (4.7 megapixels, cleared and sent to the graphics chip every frame,
     120 times a second on some screens) was the heaviest single load of the village screen. */
  let view = null, box = null, drawnAt = 0;
  const off = (x, y, r) => x + r < box.x0 || x - r > box.x1 || y + r < box.y0 || y - r > box.y1;   // nothing of it on the canvas: not drawn
  function frameBox() {
    view = window.VillageView && window.VillageView.s ? window.VillageView : null;
    if (!view) { if (!box || !box.full) { box = { x0: 0, y0: 0, x1: W, y1: H, k: 1, full: true }; cv.width = W; cv.height = H; cv.removeAttribute('style'); } return; }
    let k = Math.min(1, view.s * Math.min(window.devicePixelRatio || 1, lite() ? 1 : 3));
    k = Math.min(1, Math.pow(2, Math.ceil(Math.log2(k) * 4) / 4));   // in steps, so a pinch does not make a new canvas every frame
    const x0 = -view.x / view.s, y0 = -view.y / view.s, x1 = x0 + view.vw / view.s, y1 = y0 + view.vh / view.s;
    if (box && !box.full && box.k === k && x0 >= box.x0 && y0 >= box.y0 && x1 <= box.x1 && y1 <= box.y1) return;
    const mx = (x1 - x0) * .2, my = (y1 - y0) * .2;
    const b = { x0: Math.max(0, Math.floor(x0 - mx)), y0: Math.max(0, Math.floor(y0 - my)), x1: Math.min(W, Math.ceil(x1 + mx)), y1: Math.min(H, Math.ceil(y1 + my)), k };
    const cw = Math.max(1, Math.round((b.x1 - b.x0) * k)), ch = Math.max(1, Math.round((b.y1 - b.y0) * k));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    cv.style.left = (b.x0 / W * 100) + '%'; cv.style.top = (b.y0 / H * 100) + '%'; cv.style.width = ((b.x1 - b.x0) / W * 100) + '%'; cv.style.height = ((b.y1 - b.y0) / H * 100) + '%';
    box = b;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const cl = document.body.classList;
    if (document.hidden || cl.contains('covered') || cl.contains('dimmed')) { last = now; return; }   // the map or a full-screen list lies over the village: nothing of this is seen
    if (now - drawnAt < (lite() ? 31 : 15)) return;   // at most 60 (Plynulost: 30) drawings a second, whatever the screen's refresh rate
    drawnAt = now;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += dt;
    frameBox();
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(box.k, 0, 0, box.k, -box.x0 * box.k, -box.y0 * box.k);   // everything below draws in map units, as before
    const n = darkness();
    river(dt); falls(dt); folk(dt, n); smoke(dt); if (n < .6) { shadows(dt); flock(dt); } lights(n); yields(dt);
    if (showPaths) { c.strokeStyle = '#f0f'; c.lineWidth = 3; for (const r of ROUTES) { c.beginPath(); r.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } }
  }
  requestAnimationFrame(frame);
  window.VillageFx = { update(next) { world = next; } };
})();
