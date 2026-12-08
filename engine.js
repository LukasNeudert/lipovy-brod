/* Village rules. No DOM here, so the same file can later run on a server.
   Everything is derived from timestamps: the village keeps working while the game is closed.
   Economy: wood, stone and silver are stored; food is a ceiling on mouths (villagers + soldiers). */
(() => {
  'use strict';
  const D = window.VillageData;
  const KEY = 'village.save.v1';
  const OFFLINE_MAX = 8 * 3600 * 1000, GROW_MS = 40000, TAX = 2;
  const PACE = .9, INTEL = 2 * 3600000, FARM_BUCKET = 300000, PARTY_CAP = 3000;   // seconds per map pixel for infantry; how long a look at a place stays fresh; raid summary grain; most parties ever
  /* steep growth up to level 12, gentler after it, so levels 20 and 30 stay reachable */
  const steps = (level, early, late) => Math.pow(early, Math.min(level, 12) - 1) * Math.pow(late, Math.max(0, level - 12));
  const curve = (base, level) => level ? Math.round(base * level * Math.pow(1.2, Math.min(level, 12) - 1) * Math.pow(1.08, Math.max(0, level - 12))) : 0;

  function fresh(time) {
    return { v: 1, at: time, res: { wood: 220, stone: 160, silver: 60 }, people: 4, growAt: time,
      lv: Object.fromEntries(D.ORDER.map(id => [id, 0])), job: null, task: 0, created: time, lang: null,
      army: Object.fromEntries(Object.keys(D.UNITS).map(u => [u, 0])), train: [], region: { nodes: {}, marches: [] }, towns: {}, jobs: {},
      tech: Object.fromEntries(Object.keys(D.RESEARCH).map(id => [id, 0])), study: null, daily: { day: 0, streak: 0 },
      stats: {}, log: [], items: {}, tribe: null, name: '', hams: {}, trips: [], hamSeq: 0, farm: { A: { spear: 10 }, B: { lcav: 10 } }, farmLog: [] };
  }

  function create(options = {}) {
    const now = options.now || Date.now, store = options.memory ? null : localStorage;
    let state = null, away = null;
    try { const o = JSON.parse(store.getItem(KEY)); if (o && o.v === 1 && o.lv && o.res) state = o; } catch { state = null; }
    if (!state) state = fresh(now());
    /* saves from earlier versions: gold became silver, buildings and units were added */
    if (state.res.silver === undefined) { state.res.silver = state.res.gold || 0; delete state.res.gold; }
    for (const id of D.ORDER) if (!Number.isFinite(state.lv[id])) state.lv[id] = 0;
    if (!state.army) state.army = {};
    for (const u of Object.keys(D.UNITS)) if (!Number.isFinite(state.army[u])) state.army[u] = 0;
    for (const u of Object.keys(state.army)) if (!D.UNITS[u]) delete state.army[u];
    state.train = (Array.isArray(state.train) ? state.train : []).filter(t => D.UNITS[t.type]);
    delete state.raid;   // old single-raid system
    if (!state.region || !Array.isArray(state.region.marches)) state.region = { nodes: {}, marches: [] };
    if (state.task > D.TASKS.length) state.task = D.TASKS.length;
    if (!state.towns) state.towns = {};   // settlements founded besides the village
    if (!state.jobs) state.jobs = {};     // their build queues (the village keeps state.job)
    if (!state.daily) state.daily = { day: 0, streak: 0 };
    if (!state.stats) state.stats = {};   // lifetime counters for the profile
    if (!Array.isArray(state.log)) state.log = [];   // the last reports and messages
    if (!state.items) state.items = {};   // the inventory
    if (state.tribe === undefined) state.tribe = null;
    if (!state.tech) state.tech = {};   // research levels; state.study = the one being studied
    for (const id of Object.keys(D.RESEARCH)) if (!Number.isFinite(state.tech[id])) state.tech[id] = 0;   // daily reward: last day collected and the streak
    /* camps used to be "empty since"; now each keeps a real stock and remembers when its garrison was last beaten */
    for (const id of Object.keys(state.region.nodes)) { const m = state.region.nodes[id]; if (m && m.emptiedAt !== undefined) { if (m.stockAt === undefined) { m.stock = { wood: 0, stone: 0, silver: 0 }; m.stockAt = m.emptiedAt; } if (!m.beatAt) m.beatAt = m.emptiedAt; delete m.emptiedAt; } }
    const news = [];   // things that happened since the screen last asked (raid results)
    if (options.demo) {   // showcase village (?demo=10 in the address): never saved, the real game is untouched
      const level = Math.max(1, Math.min(30, Math.floor(options.demo)));
      for (const id of D.ORDER) state.lv[id] = level;
      state.army = Object.fromEntries(Object.keys(D.UNITS).map((u, i) => [u, Math.max(0, 6 - i) * level]));
      state.people = Math.min(40 * level, 6 + Math.round(D.BUILDINGS.houses.beds * level * Math.pow(1.2, Math.min(level, 12) - 1) * Math.pow(1.08, Math.max(0, level - 12)))); for (const id of D.ORDER) state.lv[id] = Math.min(level, D.BUILDINGS[id].max); state.res = { wood: 6000 * level * level, stone: 6000 * level * level, silver: 4000 * level * level }; state.task = D.TASKS.length; state.train = []; state.region = { nodes: {}, marches: [] }; state.job = null; state.jobs = {}; state.study = null; for (const id of Object.keys(D.RESEARCH)) state.tech[id] = Math.min(10, Math.floor(level / 2)); state.towns = Object.fromEntries(Object.keys(D.TOWNS).map(k => [k, { at: now() }])); state.created = now() - level * 5 * 3600000;   // an older world, so the neighbours match the showcase level
    }
    /* Saving writes the whole state, and with thousands of parties on the road that is a big text: actions only mark the
       state as changed and it is written once, a moment later (at once when the page is being left: api.save). */
    let saveTimer = 0, rev = 0;   // rev: bumped whenever a party leaves, arrives or comes home (screens and caches watch it)
    const flush = () => { if (saveTimer) clearTimeout(saveTimer); saveTimer = 0; try { store.setItem(KEY, JSON.stringify(state)); } catch {} };
    const save = () => { if (store && !saveTimer) saveTimer = setTimeout(flush, 1500); };
    /* one pass over the parties gives everything asked many times a tick: soldiers away, the hero, counts per target */
    let aggRev = -1, aggList = null, aggOut = null;
    function agg() {
      const list = state.region.marches;
      if (aggRev === rev && aggList === list && aggOut.n === list.length) return aggOut;
      const a = { n: list.length, away: 0, hero: false, ships: false, by: new Map(), out: 0, back: 0, home: { wood: 0, stone: 0, silver: 0 }, nextHit: 0, nextBack: 0 };
      for (const m of list) {
        const p = m.left || m.sent; for (const u in p) { a.away += p[u]; if (p[u] && D.UNITS[u] && D.UNITS[u].ship) a.ships = true; }
        if (m.hero) a.hero = true;
        let t = a.by.get(m.node); if (!t) a.by.set(m.node, t = { out: 0, back: 0, hit: 0, home: 0 });
        if (m.left) { a.back++; t.back++; if (!t.home || m.backAt < t.home) t.home = m.backAt; if (!a.nextBack || m.backAt < a.nextBack) a.nextBack = m.backAt; const l = m.result && m.result.loot; if (l) for (const k in l) a.home[k] += l[k]; }
        else { a.out++; t.out++; if (!t.hit || m.arriveAt < t.hit) t.hit = m.arriveAt; if (!a.nextHit || m.arriveAt < a.nextHit) a.nextHit = m.arriveAt; }
      }
      aggRev = rev; aggList = list; return aggOut = a;
    }

    const maxLevel = id => D.BUILDINGS[id].max;
    const cost = (id, level) => Object.fromEntries(Object.entries(D.BUILDINGS[id].cost).map(([k, v]) => [k, Math.round(v * steps(level, 1.6, 1.28) / 5) * 5]));
    const buildSpeed = hall => 1 + .05 * hall;
    const townOf = id => D.BUILDINGS[id].town || 'home';
    const hallOf = id => state.lv[(D.TOWNS[townOf(id)] || { hall: 'hall' }).hall];   // each settlement has its own hall
    const isTownHall = id => Object.keys(D.TOWNS).some(k => D.TOWNS[k].hall === id);
    const jobOf = town => (town === 'home' ? state.job : state.jobs[town]) || null;
    const tech = id => 1 + D.RESEARCH[id].per * (state.tech[id] || 0);   // what a research multiplies
    const secs = (id, level) => Math.max(3, Math.round(D.BUILDINGS[id].secs * steps(level, 1.7, 1.25) / buildSpeed(hallOf(id)) / tech('r_masonry')));
    const output = (id, level) => level ? Math.round(D.BUILDINGS[id].out * level * steps(level, 1.25, 1.1)) : 0;
    const workers = (id, level) => (D.BUILDINGS[id].workers || 0) * level;
    const beds = lv => 6 + curve(D.BUILDINGS.houses.beds, lv.houses) + curve(D.BUILDINGS.phouses.beds, lv.phouses) + curve(D.BUILDINGS.mhouses.beds, lv.mhouses) + curve(D.BUILDINGS.dhouses.beds, lv.dhouses) + hamSum(s => s.b === 'hhouses' ? curve(HB.hhouses.beds, s.lv) : 0);
    /* food for the whole realm; the delta's salt works make every store of food go further */
    const feeds = lv => Math.round((curve(D.BUILDINGS.mpasture.feeds, lv.mpasture) + 8 + Math.round((curve(D.BUILDINGS.farm.feeds, lv.farm) + curve(D.BUILDINGS.fishery.feeds, lv.fishery)) * (1 + .1 * lv.windmill)) + curve(D.BUILDINGS.pdock.feeds, lv.pdock) + curve(D.BUILDINGS.dfish.feeds, lv.dfish) + hamSum(s => s.b === 'hfarm' ? curve(HB.hfarm.feeds, s.lv) : 0)) * (1 + .02 * lv.dsalt));
    const storage = (hall, depot, ware = 0) => Math.round(600 * steps(hall + 1, 1.6, 1.28) * (1 + .5 * depot + .25 * ware) * (1 + .08 * hamLv('hstore')) / 50) * 50;
    const hidden = (hall, depot) => Math.round(storage(hall, depot) * Math.min(.5, .03 * depot));
    const levelCap = hall => 2 + hall * 2;
    const totem = kind => state.tribe && state.tribe.totem === kind ? 1 + .08 + .01 * state.tribe.level : 1;   // the tribe's shared bonus
    const ally = id => !!state.tribe && state.tribe.members.includes(id);
    const stat = (k, n = 1) => { state.stats[k] = (state.stats[k] || 0) + n; };
    const tradeRate = level => Math.min(.95, .5 + .02 * level + (totem('trade') > 1 ? totem('trade') - 1 : 0));
    const tier = level => level >= 20 ? 5 : level >= 10 ? 4 : level >= 6 ? 3 : level >= 3 ? 2 : level >= 1 ? 1 : 0;   // which picture a building shows
    const unlocked = id => (townOf(id) === 'home' || !!state.towns[townOf(id)]) && (state.lv[id] > 0 || hallOf(id) >= (D.BUILDINGS[id].needHall || 0));
    const count = army => Object.values(army).reduce((a, b) => a + b, 0);
    /* ---- small villages: eight plots, the player picks what stands on each; stock, food and people are the realm's ---- */
    const HB = D.HAM.B;
    const hams = () => state.hams || (state.hams = {});
    const trips = () => state.trips || (state.trips = []);
    const hamList = () => Object.keys(hams()).map(id => hams()[id]);
    const hamSum = f => hamList().reduce((a, h) => a + h.slots.reduce((x, s) => x + (s ? f(s) : 0), 0), 0);
    const hamLv = b => hamSum(s => s.b === b ? s.lv : 0);
    const hamOut = (b, lv) => lv ? Math.round(HB[b].out * lv * Math.pow(1.22, lv - 1)) : 0;
    const hamCost = (b, lv) => Object.fromEntries(Object.entries(HB[b].cost).map(([k, v]) => [k, Math.round(v * Math.pow(1.55, lv - 1) / 5) * 5]));
    const hamSecs = (b, lv) => Math.max(3, Math.round(HB[b].secs * Math.pow(1.6, lv - 1) / tech('r_masonry')));
    const hamMax = () => Math.floor((state.lv.hall + 1) / 2);
    const hamCount = () => hamList().length + trips().length;
    const hamFoundCost = () => { const k = Math.pow(1.6, hamCount()), r = v => Math.round(v * k / 100) * 100; return { wood: r(2500), stone: r(2500), silver: r(1500) }; };
    const gone = id => !!hams()[id];   // a neighbour whose village you won
    const loyNow = (id, time) => { const m = state.region.nodes[id] || {}; return Math.min(100, (m.loy === undefined ? 100 : m.loy) + Math.max(0, (time - (m.loyAt || time)) / 3600000) * 2); };
    const soldiers = () => hamSum(s => (s.train || []).length) + count(state.army) + state.train.length + agg().away;
    /* ---- battle rules (own model): attack splits into infantry and cavalry; the defender's units answer each part
       with the matching defence value; walls multiply defence, rams knock part of that bonus down ---- */
    const arms = () => 1 + .03 * state.lv.smithy;
    const attB = () => arms() * tech('r_blades') * totem('war'), defB = () => arms() * tech('r_armour') * (1 + .04 * state.lv.mtower) * totem('guard');   // the watchtower in the mountains warns the whole realm
    function attackOf(army, bonus = 1) {
      let inf = 0, cav = 0, rams = 0;
      for (const u of Object.keys(army)) { const U = D.UNITS[u], n = army[u] || 0; if (!U) continue; if (U.kind === 'cav') cav += n * U.att; else inf += n * U.att; if (U.ram) rams += n; }
      return { inf: inf * bonus, cav: cav * bonus, total: (inf + cav) * bonus, rams };
    }
    function defenceOf(army, wall, attack, bonus = 1) {
      const share = attack.total > 0 ? attack.inf / attack.total : .5;
      let d = 0;
      for (const u of Object.keys(army)) { const U = D.UNITS[u], n = army[u] || 0; if (U) d += n * (U.dInf * share + U.dCav * (1 - share)); }
      const wallLeft = Math.max(0, wall - Math.floor(attack.rams / 2));          // two rams cancel one wall level
      return (d * bonus + 15 + 12 * wallLeft) * (1 + .05 * wallLeft);
    }
    /* returns who wins and what share of each side falls; the loser loses everything */
    function battle(attackers, defenders, wall, attBonus = 1, defBonus = 1) {
      const a = attackOf(attackers, attBonus), dv = defenceOf(defenders, wall, a, defBonus), win = a.total > dv;
      const r = win ? dv / a.total : a.total / dv;
      return { win, attack: Math.round(a.total), defence: Math.round(dv), attLoss: win ? Math.pow(r, 1.5) : 1, defLoss: win ? 1 : Math.pow(r, 1.5) };
    }
    const powerOf = army => Math.round(attackOf(army, attB()).total);
    /* ---- the hero: leads attacks, guards the village when at home, learns from every fight ---- */
    const H = () => state.hero || (state.hero = { cls: 'knight', lv: 1, xp: 0, pts: 0, skills: { war: 0, guard: 0, econ: 0 }, gear: {}, bag: [], hurtUntil: 0, lead: true });
    const gearOf = slot => H().gear[slot] ? D.GEAR[slot][H().gear[slot] - 1] : 0;
    const heroAway = () => agg().hero;
    const heroFit = (t = now()) => H().hurtUntil <= t;
    const heroAtt = () => 1 + .02 * H().skills.war + gearOf('weapon');
    const heroDef = () => heroFit() && !heroAway() ? 1 + .02 * H().skills.guard + gearOf('armour') : 1;
    const heroNeed = lv => Math.round(80 * Math.pow(lv, 1.6));
    const heroXp = n => { const h = H(); h.xp += Math.max(1, Math.round(n)); while (h.lv < 30 && h.xp >= heroNeed(h.lv)) { h.xp -= heroNeed(h.lv); h.lv++; h.pts++; } };
    const homeDefence = () => Math.round(defenceOf(state.army, state.lv.castle, { inf: 1, cav: 1, total: 2, rams: 0 }, defB() * heroDef()));
    /* ---- the region: camps, strongholds, marches ---- */
    const PLACES = new Map(D.REGION.concat(D.WILD || []).map(n => [n.id, n])), BOTMAP = new Map(D.BOTS.map(b => [b.id, b])), CAMPS = D.REGION.concat(D.WILD || []).filter(n => n.kind === 'camp');
    const botById = id => BOTMAP.get(id);
    const dist = n => Math.hypot(n.x - D.HOME.x, n.y - D.HOME.y);
    const far = n => Math.max(40, Math.round(dist(n) * PACE));   // marching time of infantry: it follows the distance on the map
    /* far lands: the region repeats to the west and east, mirrored; its camps (ids like c3@2) are stronger and richer the farther they lie */
    const W0 = D.REGION_SIZE[0];
    const farCamp = id => {
      const at = String(id).indexOf('@'); if (at < 0) return null;
      const base = PLACES.get(id.slice(0, at)), k = Number(id.slice(at + 1)), d = Math.abs(k);
      if (!base || base.kind !== 'camp' || !d || k < -D.WORLD.left || k > D.WORLD.right) return null;
      const n = Object.assign({}, base, { id, far: d, x: k * W0 + (d % 2 ? W0 - base.x : base.x), wall: base.wall + 2 * d, guard: {}, loot: {} });
      for (const u of Object.keys(base.guard)) n.guard[u] = Math.round(base.guard[u] * Math.pow(1.7, d));
      for (const r of Object.keys(base.loot)) n.loot[r] = Math.round(base.loot[r] * Math.pow(2.2, d));
      delete n.secs; return n;
    };
    const place0 = id => (PLACES.has(id) && Object.assign({ secs: far(PLACES.get(id)) }, PLACES.get(id))) || (botById(id) ? Object.assign({ kind: 'bot', secs: far(botById(id)) }, botById(id)) : null);
    const placeMemo = new Map();   // places never change, and thousands of parties ask for them
    const place = id => { let p = placeMemo.get(id); if (p === undefined) { const f = farCamp(id); p = f ? Object.assign({ secs: far(f) }, f) : place0(id); placeMemo.set(id, p); } return p; };
    /* a neighbour at a given moment: strength grows with the age of the world; stock piles up between raids */
    function botNow(id, time = now()) {
      const b = botById(id), m = mem(id), hours = Math.max(0, (time - state.created) / 3600000);
      const s = .5 + b.base * .35 + b.rate * .9 * Math.sqrt(hours), level = Math.max(1, Math.min(30, Math.round(s)));   // neighbours start small, like you
      const hurt = m.raidedAt ? Math.max(.3, Math.min(1, (time - m.raidedAt) / (2 * 3600000))) : 1;
      const guard = {}, mix = D.MOODS[b.mood];
      for (const u of Object.keys(mix)) guard[u] = Math.max(1, Math.round(mix[u] * Math.pow(s, 1.6) * 1.6 * hurt));
      const cap = 800 * Math.pow(s, 1.5), since = Math.max(0, (time - (m.raidedAt || state.created)) / 3600000);
      const stock = Math.min(cap, 150 * Math.pow(s, 1.6) * (m.raidedAt ? since : since + 1.5)), open = stock * (1 - Math.min(.4, .03 * s));
      const loot = { wood: Math.floor(open * .4), stone: Math.floor(open * .33), silver: Math.floor(open * .27) };
      return { level, points: Math.round(40 * s * s), guard, wall: Math.floor(s * .6), loot, shieldUntil: (m.raidedAt || 0) + 20 * 60000 };
    }
    const myPoints = () => Math.round(hamSum(s => 10 * Math.pow(s.lv, 1.5)) + D.ORDER.reduce((a, id) => a + 10 * Math.pow(state.lv[id], 1.5), 0) + soldiers() * 2);
    function ranking() {
      const rows = D.BOTS.filter(b => !gone(b.id)).map(b => ({ id: b.id, who: b.who, town: b.town, points: botNow(b.id).points }));
      rows.push({ id: 'me', me: true, points: myPoints() });
      return rows.sort((a, b) => b.points - a.points);
    }
    /* raiders among the neighbours come for your stock now and then; the storehouse hides part of it */
    function botRaids(time) {
      let done = 0;
      for (const b of D.BOTS) {
        if (gone(b.id)) continue;
        const m = mem(b.id), seed = D.BOTS.indexOf(b), revenge = !!m.revenge;
        if (b.mood !== 'att' && !revenge) continue;   // raiders by nature, or anyone you plundered
        if (!m.nextAttack) m.nextAttack = state.created + (2.5 + seed * .9) * 3600000;
        if (m.nextAttack > time) continue;
        const at = m.nextAttack;
        m.nextAttack = Math.max(at, time - 3600000) + (6 + (seed * 7 % 5)) * 3600000;
        m.revenge = false;
        if (ally(b.id) || at < (state.truceUntil || 0)) continue;   // tribe mates do not raid you; a truce holds everyone off
        if (!revenge && at - (state.lastRaidAt || 0) < 5 * 3600000) continue;   // the neighbours do not queue up: at most one ordinary raid in five hours
        if (state.lv.hall < 2 || done >= 2) continue;                     // beginner protection; never a pile of raids at once
        done++; state.lastRaidAt = at;
        const bot = botNow(b.id, at), party = {};
        for (const u of Object.keys(bot.guard)) party[u] = Math.max(1, Math.round(bot.guard[u] * .35));   // they send a raiding party, not everyone
        const fight = battle(party, state.army, state.lv.castle, 1, defB() * heroDef()), r = { kind: 'defence', bot: b.id, revenge, win: !fight.win, attack: fight.attack, defence: fight.defence, lost: {}, loot: {} };
        for (const u of Object.keys(state.army)) { if (D.UNITS[u].ship) continue; const dead = Math.min(state.army[u], Math.round(state.army[u] * Math.min(.5, fight.defLoss))); if (dead) { r.lost[u] = dead; state.army[u] -= dead; } }   // beaten defenders scatter, at most half fall
        if (fight.win) {
          const s = status(), safe = hidden(state.lv.hall, state.lv.store);
          let carry = 0; for (const u of Object.keys(party)) carry += Math.round(party[u] * (1 - fight.attLoss)) * D.UNITS[u].carry;
          const open = D.RES.map(k => Math.max(0, Math.min(state.res[k] - safe, state.res[k] * .2))), all = open.reduce((x, y) => x + y, 0) || 1, part = Math.min(1, carry / all);
          D.RES.forEach((k, i) => { r.loot[k] = Math.floor(open[i] * part); state.res[k] -= r.loot[k]; });
        }
        if (r.win && heroDef() > 1) heroXp(fight.attack / 40);
        stat(r.win ? 'defended' : 'plundered'); r.at = at; tell(r);
      }
    }
    const mem = id => state.region.nodes[id] || (state.region.nodes[id] = {});
    /* strongholds: neighbours move in one by one as the world grows older (the nearest neighbour to each); you can take them
       from a neighbour, and now and then one of them tries to take yours back */
    const FORTS = D.REGION.filter(n => n.kind === 'fort');
    const nearBot = (n, pick = () => true) => D.BOTS.filter(b => !gone(b.id) && pick(b)).reduce((best, b) => !best || Math.hypot(b.x - n.x, b.y - n.y) < Math.hypot(best.x - n.x, best.y - n.y) ? b : best, null);
    function fortOwner(id, time = now()) {
      const m = state.region.nodes[id] || {}, n = FORTS.find(f => f.id === id);
      if (m.held) return 'me';
      if (m.lostTo && !gone(m.lostTo)) return m.lostTo;
      return time >= state.created + (10 + FORTS.indexOf(n) * 7) * 3600000 ? nearBot(n).id : null;
    }
    function siegeStep(time) {
      if (!state.nextSiegeAt) state.nextSiegeAt = time + 10 * 3600000;
      if (options.demo) return;
      if (!state.siegePlan && state.nextSiegeAt - 20 * 60000 <= time) {   // the attackers set out: seen twenty minutes ahead
        const mine = FORTS.filter(n => (state.region.nodes[n.id] || {}).held && state.nextSiegeAt - (mem(n.id).heldAt || 0) > 20 * 3600000);
        const n = mine.length ? mine[Math.floor(Math.random() * mine.length)] : null, b = n ? nearBot(n, x => x.mood !== 'def' && !ally(x.id)) : null;
        state.siegePlan = { at: state.nextSiegeAt, node: n && b ? n.id : null, bot: b ? b.id : null };
      }
      if (state.nextSiegeAt > time) return;
      const sp = state.siegePlan || {}, at = state.nextSiegeAt;
      state.nextSiegeAt = time + (9 + Math.random() * 8) * 3600000; state.siegePlan = null;
      const n = sp.node && FORTS.find(f => f.id === sp.node), b = sp.bot && botById(sp.bot);
      if (!n || !b || gone(b.id) || !mem(n.id).held || at < (state.truceUntil || 0)) return;
      const bot = botNow(b.id, time), party = {};
      for (const u of Object.keys(bot.guard)) party[u] = Math.max(1, Math.round(bot.guard[u] * .4));
      const fight = battle(party, state.army, n.wall, 1, defB() * heroDef());   // your army rides out to hold the walls
      if (fight.win) { const m = mem(n.id); m.held = false; m.lostTo = b.id; }
      tell({ kind: 'siege', at: time, node: n.id, bot: b.id, win: !fight.win, attack: fight.attack, defence: fight.defence, lost: {}, loot: {} });
    }
    /* A camp keeps gathering: its store fills by loot / regen every minute up to `loot`, and a raid takes only what the
       survivors can carry. Its garrison is weak right after a defeat (a fifth) and is back in full after three times `regen`,
       so a store that has just refilled is still thinly held. */
    const stockNow = (n, m, time) => { const s = {}, mins = m.stockAt === undefined ? 0 : Math.max(0, (time - m.stockAt) / 60000); for (const k of Object.keys(n.loot || {})) s[k] = m.stockAt === undefined ? n.loot[k] : Math.min(n.loot[k], ((m.stock || {})[k] || 0) + n.loot[k] / n.regen * mins); return s; };
    function campNow(id, time = now()) {
      if (botById(id)) { const b = botNow(id, time); return { guard: b.guard, loot: b.loot, full: true, fullAt: 0, wall: b.wall }; }
      const n = place(id), m = mem(id), f = m.beatAt ? Math.min(1, (time - m.beatAt) / (3 * n.regen * 60000)) : 1;
      const guard = {}, loot = {}, rate = {}, own = n.kind === 'fort' ? fortOwner(id, time) : null, more = own && own !== 'me' ? 1.15 + .06 * botNow(own, time).level : 1;   // a neighbour's garrison is stronger
      for (const u of Object.keys(n.guard)) guard[u] = Math.max(1, Math.round(n.guard[u] * Math.max(.2, f) * more));
      const stock = stockNow(n, m, time); let full = true;
      for (const k of Object.keys(stock)) { loot[k] = Math.floor(stock[k]); rate[k] = Math.round(n.loot[k] / n.regen * 60); if (stock[k] < n.loot[k]) full = false; }
      return { guard, loot, stock, rate, full };
    }
    /* how strong a camp looks from outside, 1-5 (its full garrison behind its wall); the exact garrison stays a scout's job */
    const mightOf = n => { const d = defenceOf(n.guard, n.wall, { inf: 1, cav: 1, total: 2, rams: 0 }); return d < 250 ? 1 : d < 1200 ? 2 : d < 5000 ? 3 : d < 20000 ? 4 : 5; };
    const movers = (id, sent) => { const all = Object.keys(sent).filter(u => sent[u] > 0), ships = all.filter(u => D.UNITS[u].ship); return place(id).sea && ships.length ? ships : all; };   // across the sea the soldiers ride: only the ships set the pace
    const fleet = sent => { let hold = 0, men = 0; for (const u of Object.keys(sent)) { const U = D.UNITS[u], k = sent[u] || 0; if (!U) continue; if (U.ship) hold += k * U.hold; else men += k; } return { hold, men }; };
    const wayBonus = sea => (sea ? 1 + .05 * state.lv.pyard : 1 + .03 * state.lv.dferry) * tech('r_boots');   // a better shipyard sails faster, the ferry and good boots march faster
    const travelSecs = (id, sent) => Math.max(5, Math.round(place(id).secs * Math.max(.4, ...movers(id, sent).map(u => D.SPEED[u])) / wayBonus(place(id).sea)));
    const paceOf = (id, sent) => movers(id, sent).reduce((slow, u) => !slow || D.SPEED[u] > D.SPEED[slow] ? u : slow, null);   // the unit everyone waits for
    const carryOf = (sent, hero) => { let c = 0; for (const u of Object.keys(sent)) if (D.UNITS[u]) c += (sent[u] || 0) * D.UNITS[u].carry; return Math.floor(c * tech('r_carts') * (hero ? 1 + gearOf('charm') : 1)); };
    const partyMax = () => Math.min(PARTY_CAP, 100 + 100 * state.lv.hall);   // never the bottleneck of farming: soldiers and food are
    function forecast(id, sent) {
      const n = place(id), here = campNow(id), b = battle(sent, here.guard, here.wall !== undefined ? here.wall : n.wall, attB() * (state.horn ? 1.2 : 1) * (H().lead && heroFit() && !heroAway() ? heroAtt() : 1));
      return Object.assign(b, { label: !b.win ? 'f_bad' : b.attLoss < .12 ? 'f_sure' : b.attLoss < .4 ? 'f_good' : 'f_even' });
    }
    /* ---- the raid helper: two saved parties, sent again and again; what they bring is kept as a rolling summary ---- */
    const farm = () => { const f = state.farm || (state.farm = { A: { spear: 10 }, B: { lcav: 10 } }); if (!f.A) f.A = {}; if (!f.B) f.B = {}; return f; };
    /* the party a saved template makes for a place: over the sea it takes along the ships it needs (the biggest first) */
    function farmParty(id, k) {
      const n = place(id), tp = farm()[k] || {}, p = {};
      for (const u of Object.keys(tp)) { const U = D.UNITS[u]; if (U && tp[u] > 0 && !U.ship && !U.noble) p[u] = Math.floor(tp[u]); }
      if (n && n.sea) { let need = fleet(p).men; for (const u of Object.keys(D.UNITS).filter(x => D.UNITS[x].ship).sort((x, y) => D.UNITS[y].hold - D.UNITS[x].hold)) { const k2 = Math.min(state.army[u], Math.ceil(Math.max(0, need) / D.UNITS[u].hold)); if (k2 > 0) { p[u] = k2; need -= k2 * D.UNITS[u].hold; } } }
      return p;
    }
    function farmCheck(id, k) {
      const p = farmParty(id, k);
      if (attackOf(p).total <= 0) return { ok: false, why: 'tplEmpty', k };
      if (state.region.marches.length >= partyMax()) return { ok: false, why: 'tooMany', n: state.region.marches.length, m: partyMax() };
      if (Object.keys(p).some(u => !D.UNITS[u].ship && state.army[u] < p[u])) return { ok: false, why: 'tplLack', k };
      return prep(id, p, 'raid');
    }
    function farmNote(r, at) {
      const L = state.farmLog || (state.farmLog = []), t0 = Math.floor(at / FARM_BUCKET) * FARM_BUCKET;
      let b = null; for (let i = L.length - 1; i >= 0 && L[i].t >= t0; i--) if (L[i].t === t0) { b = L[i]; break; }
      if (!b) { b = { t: t0, n: 0, w: 0, wood: 0, stone: 0, silver: 0, d: 0 }; L.push(b); if (L.length > 1 && L[L.length - 2].t > t0) L.sort((x, y) => x.t - y.t); }
      b.n++; if (r.win) b.w++; for (const k of Object.keys(r.loot)) b[k] += r.loot[k]; for (const u of Object.keys(r.lost)) b.d += r.lost[u];
      while (L.length && L[0].t < at - 86400000) L.shift();
    }
    /* everything that must hold before a party may leave; returns the party as it will really march */
    function prep(id, sent, kind) {
      const n = place(id), party = {};
      if (!n || n.kind === 'site') return { ok: false, why: 'pickSome' };
      if (n.sea && state.lv.pyard < 1) return { ok: false, why: 'needShips' };
      if (state.region.marches.length >= partyMax()) return { ok: false, why: 'tooMany', n: state.region.marches.length, m: partyMax() };
      for (const u of Object.keys(D.UNITS)) { const k = Math.max(0, Math.min(state.army[u], Math.floor(sent[u] || 0))); if (k) party[u] = k; }
      if (kind === 'scout') { if (!party.scout) return { ok: false, why: 'needScout' }; for (const u of Object.keys(party)) if (u !== 'scout') delete party[u]; }
      if (gone(id)) return { ok: false, why: 'pickSome' };
      if (n.kind !== 'bot' || kind === 'scout') delete party.noble;   // noblemen only ride against a neighbour's village
      if (party.noble && hamCount() >= hamMax()) return { ok: false, why: 'hamLimit' };
      if (!n.sea) for (const u of Object.keys(party)) if (D.UNITS[u].ship) delete party[u];   // ships stay in the harbour unless the way leads over water
      if (kind !== 'scout' && n.sea) { const f = fleet(party); if (!f.hold) return { ok: false, why: 'needFleet' }; if (f.men > f.hold) return { ok: false, why: 'needHold' }; }
      if (kind !== 'scout' && attackOf(party).total <= 0) return { ok: false, why: 'pickSome' };
      if (kind !== 'scout' && n.kind === 'fort' && mem(id).held) return { ok: false, why: 'pickSome' };
      if (kind !== 'scout' && n.kind === 'bot' && botNow(id).shieldUntil > now()) return { ok: false, why: 'shield' };
      if (kind !== 'scout' && ally(id)) return { ok: false, why: 'allyNo' };
      return { ok: true, party };
    }
    /* the party leaves at `at`. Helper parties (quiet) go without the hero and the horn and report into the summary. */
    function dispatch(id, party, kind, at, quiet, tpl) {
      const t = travelSecs(id, party) * 1000, march = { node: id, kind, sent: party, startAt: at, arriveAt: at + t, backAt: at + 2 * t };
      for (const u of Object.keys(party)) state.army[u] -= party[u];
      if (quiet) { march.quiet = 1; if (tpl) march.tpl = tpl; }
      else if (kind !== 'scout') {
        if (H().lead && heroFit() && !heroAway()) march.hero = true;   // the hero rides at the head
        if (state.horn) { march.bonus = 1.2; state.horn = false; }   // the war horn was sounded for this attack
      }
      state.region.marches.push(march); rev++;
      return march;
    }
    function arrive(m) {
      const n = place(m.node), r = { node: m.node, kind: m.kind, loot: {}, lost: {} };
      if (m.quiet) r.quiet = 1;
      if (!n || gone(m.node)) { m.left = Object.assign({}, m.sent); r.scout = true; }   // the village changed hands on the way: turn back
      else if (m.kind === 'scout') {   // scouts count the garrison and the stock, and at a camp also how fast the stock grows
        const here = campNow(m.node, m.arriveAt), sm = mem(m.node);
        sm.intelUntil = m.arriveAt + INTEL; m.left = Object.assign({}, m.sent); r.scout = true; r.guard = here.guard; r.wall = here.wall !== undefined ? here.wall : n.wall;
        if (n.kind === 'camp' || n.kind === 'bot') r.stock = here.loot;
        if (n.kind === 'camp') { r.rate = here.rate; sm.seen = { at: m.arriveAt, loot: here.loot }; sm.rated = 1; }
      } else {
        const here = campNow(m.node, m.arriveAt), b = battle(m.sent, here.guard, here.wall !== undefined ? here.wall : n.wall, attB() * (m.bonus || 1) * (m.hero ? heroAtt() : 1));
        let carry = 0, dead = 0; m.left = {};
        for (const u of Object.keys(m.sent)) { const d = Math.min(m.sent[u], Math.round(m.sent[u] * b.attLoss * (D.UNITS[u].ship ? .5 : 1))); if (d) { r.lost[u] = d; dead += d; } m.left[u] = m.sent[u] - d; carry += m.left[u] * D.UNITS[u].carry * tech('r_carts') * (m.hero ? 1 + gearOf('charm') : 1); }
        Object.assign(r, { win: b.win, attack: b.attack, defence: b.defence });
        if (m.hero) {   // the hero learns from the fight; a lost one leaves a wound, a won one may yield a piece of gear
          const gain = b.win ? 5 + b.defence / 25 : 3; heroXp(gain); r.hero = { xp: Math.round(gain) };
          if (!b.win) { H().hurtUntil = m.arriveAt + 3 * 3600000; r.hero.hurt = true; }
          else if (Math.random() < .22 && H().bag.length < 12) {
            const roll = Math.random(), tier = roll < Math.min(.45, b.defence / 40000) ? 3 : roll < Math.min(.7, .15 + b.defence / 6000) ? 2 : 1, slot = ['weapon', 'armour', 'charm'][Math.floor(Math.random() * 3)];
            H().bag.push({ slot, tier }); r.gear = { slot, tier };
          }
        }
        if (b.win && n.kind === 'bot') {
          const all = Object.values(here.loot).reduce((x, y) => x + y, 0) || 1, part = Math.min(1, carry / all);
          for (const k of Object.keys(here.loot)) r.loot[k] = Math.floor(here.loot[k] * part);
          const bm = mem(m.node); bm.raidedAt = m.arriveAt; if (n.mood !== 'def') { bm.revenge = true; bm.nextAttack = Math.min(bm.nextAttack || Infinity, m.arriveAt + (1 + Math.random() * 1.5) * 3600000); }   // they will come back for it
        }
        if (n.kind === 'camp') {
          const cm = mem(m.node); let got = 0;
          if (b.win) {   // the survivors load what they can carry, a fair share of each kind; the rest stays and keeps growing
            const all = Object.values(here.loot).reduce((x, y) => x + y, 0), part = all > 0 ? Math.min(1, carry / all) : 0, rest = {}, left = {};
            for (const k of Object.keys(here.loot)) { r.loot[k] = Math.floor(here.loot[k] * part); got += r.loot[k]; rest[k] = Math.max(0, here.stock[k] - r.loot[k]); left[k] = Math.floor(rest[k]); }
            cm.stock = rest; cm.stockAt = m.arriveAt; cm.beatAt = m.arriveAt; cm.seen = { at: m.arriveAt, loot: left };
            r.haul = all < 1 ? 'none' : carry >= all ? 'all' : 'some'; r.left = left;
          }
          cm.last = { at: m.arriveAt, win: b.win ? 1 : 0, dead, got, haul: r.haul || '' };
        }
        if (b.win && n.kind === 'bot' && (m.left.noble || 0) > 0) {   // the nobleman stays and talks the village over
          const bm = mem(m.node), drop = 20 + Math.floor(Math.random() * 16), loy = Math.max(0, Math.round(loyNow(m.node, m.arriveAt) - drop));
          m.left.noble--; bm.loy = loy; bm.loyAt = m.arriveAt; r.noble = { drop, loy };
          if (loy <= 0 && hamCount() < hamMax()) {
            const bot = botById(m.node);
            hams()[bot.id] = { id: bot.id, x: bot.x, y: bot.y, land: D.HAM.lands[D.BOTS.indexOf(bot) % 3], name: bot.town, won: true, job: null, at: m.arriveAt,
              slots: [{ b: 'hhouses', lv: 2 }, { b: 'hfarm', lv: 2 }, { b: 'hstore', lv: 1 }].concat(Array(D.HAM.slots - 3).fill(null)) };
            if (state.tribe) state.tribe.members = state.tribe.members.filter(x => x !== bot.id);
            for (const f of FORTS) if (mem(f.id).lostTo === bot.id) mem(f.id).lostTo = null;
            r.conquered = true; stat('conquered');
          }
        }
        if (b.win && n.kind === 'fort') { const fm = mem(m.node); fm.held = true; fm.heldAt = m.arriveAt; fm.lostTo = null; r.captured = true; }
        if (b.win && !m.quiet && b.defence * 4 < b.attack) r.easy = b.defence * 4 / b.attack;   // a walk-over rarely turns up anything worth keeping
        mem(m.node).intelUntil = m.arriveAt + INTEL;
      }
      m.result = r;
    }
    /* Parties that reached their goal fight; parties that are back unload. Both in the order they happened. A helper
       party on repeat leaves again the moment it is home, so after a long absence the passes go on until nothing is due. */
    function marchStep(time) {
      for (let pass = 0; pass < 2000; pass++) {
        let due = null, home = null;
        for (const m of state.region.marches) if (!m.left && m.arriveAt <= time) (due || (due = [])).push(m);
        if (due) { due.sort((x, y) => x.arriveAt - y.arriveAt); for (const m of due) arrive(m); rev++; }
        for (const m of state.region.marches) if (m.left && m.backAt <= time) (home || (home = [])).push(m);
        if (!home) break;
        home.sort((x, y) => x.backAt - y.backAt);
        const cap = status().cap * 1.5, back = new Set(home), again = [];
        state.region.marches = state.region.marches.filter(m => !back.has(m)); rev++;
        for (const m of home) {
          const res = m.result; res.at = m.backAt;
          for (const u of Object.keys(m.left)) state.army[u] += m.left[u];
          for (const k of Object.keys(res.loot)) state.res[k] = Math.max(state.res[k], Math.min(cap, state.res[k] + res.loot[k]));
          if (!res.scout) {
            stat('raids'); stat(res.win ? 'wins' : 'losses'); stat('loot', Object.values(res.loot).reduce((a, b) => a + b, 0)); if (res.captured) stat('forts');
            if (res.win && !m.quiet && Math.random() < .14 * (res.easy === undefined ? 1 : res.easy)) { res.item = Math.random() < .6 ? 'i_chest' : 'i_horn'; addItem(res.item); }
          }
          if (m.quiet && !res.scout) {   // helper parties go into the summary; only a defeat is told one by one
            farmNote(res, m.backAt);
            const cm = mem(m.node), hurt = !res.win || Object.keys(res.lost).length > 0;
            if (!res.win) tell(res);
            if (cm.rep) { if (hurt) { delete cm.rep; cm.repEnd = 'loss'; } else again.push([m.node, cm.rep, m.backAt]); }
          } else tell(res);
        }
        let more = false;
        for (const [id, k, at] of again) { const c = farmCheck(id, k); if (c.ok) { dispatch(id, c.party, 'raid', at, true, k); more = true; } else { const cm = mem(id); delete cm.rep; cm.repEnd = c.why; } }
        if (!more) break;
      }
    }
    /* ---- attacks on the way to you: a neighbour's raid is seen coming some minutes ahead (the farther he lives, the sooner) ---- */
    const leadOf = b => Math.min(30, Math.max(8, dist(b) * PACE * 3 / 60)) * 60000;
    function incoming(time = now()) {
      const out = []; let last = state.lastRaidAt || 0;
      const due = D.BOTS.filter(b => { const m = state.region.nodes[b.id]; return m && m.nextAttack && m.nextAttack - leadOf(b) <= time && !gone(b.id) && (b.mood === 'att' || m.revenge); }).sort((x, y) => state.region.nodes[x.id].nextAttack - state.region.nodes[y.id].nextAttack);
      for (const b of due) {
        const m = state.region.nodes[b.id], at = m.nextAttack;
        if (ally(b.id) || at < (state.truceUntil || 0) || state.lv.hall < 2 || options.demo) continue;
        if (!m.revenge) { if (at - last < 5 * 3600000) continue; last = at; }
        out.push({ kind: 'raid', bot: b.id, at, target: 'home', revenge: !!m.revenge, seenAt: at - leadOf(b) });
      }
      const sp = state.siegePlan;
      if (sp && sp.node && sp.at >= (state.truceUntil || 0) && (state.region.nodes[sp.node] || {}).held) out.push({ kind: 'siege', bot: sp.bot, at: sp.at, target: sp.node, seenAt: sp.at - 20 * 60000 });
      return out.sort((x, y) => x.at - y.at);
    }
    const boostAt = (kind, at) => state.boost && state.boost.kind === kind && state.boost.until > at ? state.boost.mult : 1;   // an event's bonus still running at that moment
    function status(lv = state.lv, at = now()) {
      const need = D.ORDER.reduce((a, id) => a + workers(id, lv[id]), 0), folk = Math.floor(state.people);
      const eff = need > 0 ? Math.min(1, folk / need) : 1;
      const rate = { wood: 0, stone: 0, silver: 0 };
      for (const h of hamList()) for (const x of h.slots) if (x && HB[x.b].makes) rate[HB[x.b].makes] += hamOut(x.b, x.lv) * eff;
      for (const id of D.ORDER) { const m = D.BUILDINGS[id].makes; if (m) rate[m] += output(id, lv[id]) * eff * (id === 'ptrade' ? 1 + .05 * lv.plight : 1); }   // the lighthouse brings more merchant ships
      for (const n of D.REGION) if (n.kind === 'fort' && (state.region.nodes[n.id] || {}).held) for (const k of Object.keys(n.bonus)) rate[k] *= 1 + n.bonus[k];   // strongholds you hold
      for (const k of D.RES) rate[k] *= tech('r_tools') * totem(k) * (1 + .01 * H().skills.econ);
      rate.silver += folk * (TAX + lv.tavern);
      for (const k of D.RES) rate[k] *= boostAt('prod', at);
      const food = feeds(lv), army = soldiers();
      return { need, eff, rate, cap: storage(lv.hall, lv.store, lv.pware), beds: beds(lv), food, mouths: folk + army, army,
        room: Math.max(0, Math.min(beds(lv), food - army)), levelCap: levelCap(lv.hall), growMs: GROW_MS / (1 + .15 * lv.vineyard) / boostAt('grow', at) };
    }
    /* What a building gives at a level, as rows the panel can compare (current level against the next). */
    function effects(id, level) {
      const lv = Object.assign({}, state.lv, { [id]: level }), B = D.BUILDINGS[id], rows = [];
      const pct = (key, icon, value) => rows.push({ key, icon, value, unit: '%', plus: true });
      if (B.makes) rows.push({ key: 'out_' + B.makes, icon: B.makes, value: output(id, level), unit: 'h' });
      if (id === 'houses' || id === 'phouses' || id === 'mhouses' || id === 'dhouses') rows.push({ key: 'beds', icon: 'people', value: beds(lv) });
      if (id === 'windmill') pct('fx_food', 'food', 10 * level);
      if (id === 'dsalt') pct('fx_salt', 'food', 2 * level);
      if (id === 'dferry') pct('fx_march', 'hammer', 3 * level);
      if (id === 'farm' || id === 'fishery' || id === 'windmill' || id === 'pdock' || id === 'mpasture' || id === 'dfish' || id === 'dsalt') rows.push({ key: 'feeds', icon: 'food', value: feeds(lv) });
      if (id === 'hall' || id === 'store' || id === 'pware') rows.push({ key: 'storage', icon: 'wood', value: storage(lv.hall, lv.store, lv.pware) });
      if (id === 'store') rows.push({ key: 'fx_hide', icon: 'stone', value: hidden(lv.hall, lv.store) });
      if (id === 'pyard') pct('fx_sail', 'hammer', 5 * level);
      if (id === 'plight') pct('fx_trade', 'silver', 5 * level);
      if (id === 'mtower') pct('fx_guard', 'stone', 4 * level);
      if (id === 'mmonk') pct('fx_study', 'hammer', 6 * level);
      if (id === 'hall' || isTownHall(id)) { rows.push({ key: 'maxLevel', icon: 'hammer', value: levelCap(level) }); pct('fx_speed', 'hammer', Math.round((buildSpeed(level) - 1) * 100)); }
      if (id === 'market') rows.push({ key: 'fx_rate', icon: 'silver', value: Math.round(tradeRate(level) * 100), unit: '%' });
      if (id === 'smithy') pct('fx_arms', 'hammer', 3 * level);
      if (id === 'tavern') rows.push({ key: 'fx_tax', icon: 'silver', value: TAX + level, unit: 'h' });
      if (id === 'vineyard') pct('fx_arrive', 'people', 15 * level);
      if (id === 'barracks' || id === 'lodge' || id === 'stables') pct('fx_train', 'hammer', 10 * level);
      if (id === 'castle') pct('fx_wall', 'stone', 5 * level);
      if (B.workers) rows.push({ key: 'workers', icon: 'people', value: workers(id, level) });
      return rows;
    }
    function run(from, to) {
      if (to <= from) return;
      const s = status(state.lv, from), hours = (to - from) / 3600000;
      for (const k of D.RES) state.res[k] = Math.max(state.res[k], Math.min(s.cap, state.res[k] + s.rate[k] * hours));
      if (state.people < s.room) {
        const add = Math.floor((to - state.growAt) / s.growMs);
        if (add > 0) { state.people = Math.min(s.room, state.people + add); state.growAt += add * s.growMs; }
      } else state.growAt = to;
    }
    /* Advance the village to `time`. A construction that finished in between changes output from that moment on. */
    function sync(time = now()) {
      let from = Math.max(state.at, time - OFFLINE_MAX);
      const finished = [];
      if (state.growAt < from - OFFLINE_MAX) state.growAt = from;
      const due = [['home', state.job]].concat(Object.keys(state.jobs).map(k => [k, state.jobs[k]])).filter(x => x[1] && x[1].endAt <= time).sort((a, b) => a[1].endAt - b[1].endAt);
      for (const [town, job] of due) {   // every settlement builds on its own
        const at = Math.max(from, job.endAt);
        run(from, at); from = at;
        state.lv[job.id] = job.to; finished.push({ id: job.id, level: job.to }); stat('built');
        if (town === 'home') state.job = null; else delete state.jobs[town];
      }
      if (state.boost && state.boost.until > from && state.boost.until < time) { run(from, state.boost.until); from = state.boost.until; }   // the bonus ended in between
      if (state.study && state.study.endAt <= time) { state.tech[state.study.id] = state.study.to; finished.push({ id: state.study.id, level: state.study.to }); state.study = null; }
      run(from, time);
      state.at = time;
      eventStep(time);
      siegeStep(time);
      if (state.tribe && !options.demo) {   // tribe mates send a little help now and then
        if (!state.tribe.nextGift) state.tribe.nextGift = time + 4 * 3600000;
        if (state.tribe.nextGift <= time) { state.tribe.nextGift = time + (6 + Math.random() * 6) * 3600000; const who = state.tribe.members[Math.floor(Math.random() * state.tribe.members.length)], k = D.RES[Math.floor(Math.random() * 3)], n = Math.round(status().cap * .05 / 10) * 10; give({ [k]: n }); tell({ kind: 'tribe', what: 'gift', who: [who], res: k, n }); }
      }
      while (state.train.length && state.train[0].endAt <= time) state.army[state.train.shift().type]++;
      for (const h of hamList()) {
        if (h.job && h.job.endAt <= time) { const x = h.slots[h.job.slot]; if (x) x.lv = h.job.to; else h.slots[h.job.slot] = { b: h.job.b, lv: 1 }; finished.push({ id: h.job.b, level: h.job.to, ham: h.id }); stat('built'); h.job = null; }
        for (const x of h.slots) if (x && x.train) while (x.train.length && x.train[0].endAt <= time) state.army[x.train.shift().type]++;
      }
      for (let i = trips().length - 1; i >= 0; i--) {   // settlers who reached their spot found the village
        const tr = trips()[i]; if (tr.arriveAt > time) continue;
        state.hamSeq = (state.hamSeq || 0) + 1;
        const id = 'v' + state.hamSeq, name = D.HAM.names[(state.hamSeq - 1) % D.HAM.names.length] + (state.hamSeq > D.HAM.names.length ? ' ' + Math.ceil(state.hamSeq / D.HAM.names.length) : '');
        hams()[id] = { id, x: tr.x, y: tr.y, land: tr.land, name, slots: Array(D.HAM.slots).fill(null), job: null, at: tr.arriveAt };
        trips().splice(i, 1); stat('founded'); tell({ kind: 'ham', what: 'founded', ham: id, name, at: tr.arriveAt });
      }
      marchStep(time);
      botRaids(time);
      return finished;
    }
    function check(id) {
      const lv = state.lv[id], to = lv + 1, s = status();
      if (!unlocked(id)) return { ok: false, why: 'locked', n: (D.BUILDINGS[id].needHall || 0) + 1 };
      if (lv >= maxLevel(id)) return { ok: false, why: 'maxed' };
      const job = jobOf(townOf(id));
      if (job) return { ok: false, why: job.id === id ? 'building' : 'busy' };
      if (isTownHall(id) && to > state.lv.hall) return { ok: false, why: 'needHomeHall2' };
      if (id !== 'hall' && !isTownHall(id) && to > levelCap(hallOf(id))) return { ok: false, why: townOf(id) === 'home' ? 'needHall' : 'needTownHall' };
      const c = cost(id, to);
      if (Object.keys(c).some(k => c[k] > s.cap)) return { ok: false, why: 'needStore' };
      if (Object.keys(c).some(k => state.res[k] < c[k])) return { ok: false, why: 'lacking' };
      return { ok: true };
    }
    function taskInfo() {
      const t = D.TASKS[state.task];
      if (!t) return null;
      const have = t.kind === 'people' ? Math.floor(state.people) : t.kind === 'army' ? soldiers() : t.kind === 'forts' ? D.REGION.filter(n => n.kind === 'fort' && (state.region.nodes[n.id] || {}).held).length
        : t.kind === 'tech' ? Object.values(state.tech).reduce((a, b) => a + b, 0) : t.kind === 'town' ? (state.towns[t.what] ? 1 : 0) : t.kind === 'raid' ? ((state.region.nodes[t.what] || {}).beatAt ? 1 : 0) : state.lv[t.what];
      return Object.assign({ have, done: have >= t.n }, t);
    }

    if (options.demo) state.people = Math.max(state.people, status().need);   // the showcase is fully staffed
    /* ---- events: one waits at a time; if nobody takes it within three hours it passes and another comes later ---- */
    function eventStep(time) {
      if (options.demo) return;
      if (!state.nextEventAt) state.nextEventAt = time + 20 * 60000;
      if (state.event && state.event.until <= time) { state.event = null; state.nextEventAt = time + (1.5 + 2 * Math.random()) * 3600000; }
      if (!state.event && state.nextEventAt <= time && state.lv.hall >= 1) {
        const pool = D.EVENTS.filter(e => (!e.town || state.towns[e.town]) && (!e.people || status().room > Math.floor(state.people)));
        state.event = { id: pool[Math.floor(Math.random() * pool.length)].id, until: time + 3 * 3600000 };
        if (state.event.id === 'e_offer') { const a = Math.floor(Math.random() * 3), b = (a + 1 + Math.floor(Math.random() * 2)) % 3; Object.assign(state.event, { from: D.RES[a], to: D.RES[b], bot: D.BOTS[Math.floor(Math.random() * D.BOTS.length)].id }); }
      }
    }
    function eventInfo() {
      const E = state.event && D.EVENTS.find(e => e.id === state.event.id);
      if (!E) return null;
      const s = status(), gain = {};
      for (const k of Object.keys(E.gain || {})) gain[k] = Math.max(100, Math.round(s.rate[k] * E.gain[k] / 10) * 10);
      const pay = {};
      if (E.offer) { const cap = s.cap; pay[state.event.from] = Math.round(cap * .1 / 10) * 10; gain[state.event.to] = Math.round(cap * .17 / 10) * 10; }
      return { id: E.id, until: state.event.until, gain, pay, bot: state.event.bot || null, people: E.people ? Math.min(E.people + state.lv.hall, Math.max(0, s.room - Math.floor(state.people))) : 0, boost: E.boost || null };
    }
    const dayOf = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };   // the player's own calendar day
    function dailyInfo() {
      const today = dayOf(now()), last = state.daily.day, streak = last === today ? state.daily.streak : last === dayOf(now() - 86400000) ? state.daily.streak % 7 + 1 : 1;
      const cap = status().cap, share = D.DAILY[streak - 1], round = v => Math.max(100 + 50 * streak, Math.round(v / 10) * 10);   // never a trifle, even for a brand-new village
      return { available: last !== today && !options.demo, streak, reward: { wood: round(cap * share), stone: round(cap * share), silver: round(cap * share * .7) } };
    }
    const addItem = (id, n = 1) => { state.items[id] = (state.items[id] || 0) + n; };
    /* everything worth remembering goes to the screen (news) and into the log the player can re-read */
    const tell = r => { r.at = r.at || now(); if (news.length < 200) news.push(r); state.log.unshift(JSON.parse(JSON.stringify(r))); if (state.log.length > 60) state.log.length = 60; };
    const give = gain => { const cap = status().cap * 1.5; for (const k of Object.keys(gain)) state.res[k] = Math.max(state.res[k], Math.min(cap, state.res[k] + gain[k])); };

    const started = now(), gap = started - state.at, before = Object.assign({}, state.res), peopleBefore = state.people;
    const finishedAway = sync(started);
    if (gap > 60000) away = { ms: Math.min(gap, OFFLINE_MAX), gained: Object.fromEntries(D.RES.map(k => [k, Math.floor(state.res[k] - before[k])])), people: Math.floor(state.people - peopleBefore), finished: finishedAway };
    save();

    const api = {
      get state() { return state; },
      get away() { const a = away; away = null; return a; },
      sync(time) { const r = rev, f = sync(time); if (f.length || rev !== r) save(); return f; },
      save: flush, get rev() { return rev; }, status, effects, cost, secs, tier, check, taskInfo, unlocked, maxLevel, powerOf, soldiers, tradeRate, homeDefence, forecast, campNow, travelSecs, botNow, ranking, myPoints,
      /* what the player knows about a place. The stock of a camp is never told: only what scouts or a returning party saw (`seen`, while fresh) */
      placeInfo(id) { const m = state.region.nodes[id] || {}, n = place(id), f = !!n && n.kind === 'fort', t = agg().by.get(id); return { loy: botById(id) ? Math.round(loyNow(id, now())) : null, gone: gone(id), held: !!m.held, owner: f ? fortOwner(id) : null, known: (m.intelUntil || 0) > now(), intelUntil: m.intelUntil || 0,
        seen: m.seen && now() - m.seen.at < INTEL ? m.seen : null, last: m.last || null, rate: m.rated && n && n.kind === 'camp' ? Object.keys(n.loot).reduce((a, k) => a + Math.round(n.loot[k] / n.regen * 60), 0) : 0, might: n && n.kind === 'camp' ? mightOf(n) : 0, dist: n ? Math.round(dist(n)) : 0, rep: m.rep || null, out: t ? t.out : 0, back: t ? t.back : 0 }; },
      partyInfo: () => ({ n: state.region.marches.length, max: partyMax() }),
      carryOf, paceOf, incoming,
      /* seconds a unit needs for 1000 map pixels right now (ships: by sea) */
      speedOf: u => Math.round(1000 * PACE * Math.max(.4, D.SPEED[u]) / wayBonus(!!D.UNITS[u].ship)),
      /* all movement at a glance: counts, loot on the way home, the next impact and the next return, attacks coming at you */
      moves() { const a = agg(); return { n: a.n, max: partyMax(), out: a.out, back: a.back, home: Object.assign({}, a.home), nextHit: a.nextHit, nextBack: a.nextBack, by: a.by, incoming: incoming() }; },
      /* ---- raid helper ---- */
      farmInfo() {
        const f = farm(), one = k => { const p = farmParty('c1', k), units = Object.keys(p), pace = units.reduce((slow, u) => !slow || D.SPEED[u] > D.SPEED[slow] ? u : slow, null); return { units: Object.assign({}, p), carry: carryOf(p), pace, speed: pace ? api.speedOf(pace) : 0, times: units.length ? Math.min(...units.map(u => Math.floor(state.army[u] / p[u]))) : 0, attack: Math.round(attackOf(p, attB()).total) }; };
        return { A: one('A'), B: one('B'), n: state.region.marches.length, max: partyMax(), raw: f };
      },
      setFarm(k, u, n) { const f = farm(), U = D.UNITS[u]; if (!f[k] || !U || U.ship || U.noble) return; n = Math.max(0, Math.min(9999, Math.floor(Number(n) || 0))); if (n) f[k][u] = n; else delete f[k][u]; rev++; save(); },
      /* every camp the player can reach, nearest first (by the marching time of party A, or of infantry while A is empty) */
      farmRows() {
        const t = now(), a = agg(), ships = state.lv.pyard >= 1 && (a.ships || Object.keys(D.UNITS).some(u => D.UNITS[u].ship && state.army[u] > 0)),   /* camps over the sea are listed once you own a ship, at home or out */  fA = attackOf(farmParty('c1', 'A')).total > 0, fB = attackOf(farmParty('c1', 'B')).total > 0, rows = [];
        for (const n of CAMPS) {
          if (n.sea && !ships) continue;
          const m = state.region.nodes[n.id] || {}, pA = farmParty(n.id, 'A'), pB = farmParty(n.id, 'B'), by = a.by.get(n.id), cA = farmCheck(n.id, 'A'), cB = farmCheck(n.id, 'B');
          rows.push({ id: n.id, d: Math.round(dist(n)), sea: !!n.sea, might: mightOf(n), sA: fA ? travelSecs(n.id, pA) : 0, sB: fB ? travelSecs(n.id, pB) : 0, base: place(n.id).secs, last: m.last || null, seen: m.seen && t - m.seen.at < INTEL ? m.seen : null,
            out: by ? by.out : 0, back: by ? by.back : 0, hit: by ? by.hit : 0, home: by ? by.home : 0, rep: m.rep || '', repEnd: m.repEnd || '', okA: cA.ok, whyA: cA.ok ? null : cA, okB: cB.ok, whyB: cB.ok ? null : cB });
        }
        return rows.sort((x, y) => (x.sA || x.base) - (y.sA || y.base) || x.d - y.d);
      },
      farmSend(id, k) { sync(); const c = farmCheck(id, k); if (!c.ok) return c; const cm = mem(id); delete cm.repEnd; dispatch(id, c.party, 'raid', now(), true, k); save(); return { ok: true }; },
      /* one tap: the template goes to every listed camp that has no party on the way and that it beats without a loss, nearest
         first, while soldiers and party slots last. `repeat` also arms the repeat on each camp it reaches. */
      farmSendAll(k, ids, repeat) {
        sync();
        const a = agg(), r = { ok: true, sent: 0, strong: 0, busy: 0, stop: null };
        for (const id of ids || api.farmRows().map(x => x.id)) {
          const n = place(id); if (!n || n.kind !== 'camp') continue;
          if (a.by.has(id)) { r.busy++; continue; }
          const c = farmCheck(id, k);
          if (!c.ok) { if (c.why === 'needFleet' || c.why === 'needHold' || c.why === 'needShips') continue; r.stop = c; break; }
          const here = campNow(id), f = battle(c.party, here.guard, n.wall, attB());
          if (!f.win || Object.keys(c.party).some(u => Math.round(c.party[u] * f.attLoss * (D.UNITS[u].ship ? .5 : 1)) > 0)) { r.strong++; continue; }   // the helper only goes where nobody will fall
          const cm = mem(id); delete cm.repEnd; if (repeat) cm.rep = k;
          dispatch(id, c.party, 'raid', now(), true, k); r.sent++;
        }
        save(); return r;
      },
      /* repeat: the template goes back to this camp every time its party comes home, until stopped or until blood is spilt.
         (k = 'A' / 'B' arms it and sends the first party if none is on the way; null stops it.) */
      farmRepeat(id, k) {
        sync();
        const n = place(id); if (!n || n.kind !== 'camp') return { ok: false, why: 'pickSome' };
        const cm = mem(id);
        if (!k) { delete cm.rep; delete cm.repEnd; rev++; save(); return { ok: true }; }
        if (!agg().by.has(id)) { const c = farmCheck(id, k); if (!c.ok) return c; dispatch(id, c.party, 'raid', now(), true, k); }
        cm.rep = k; delete cm.repEnd; rev++; save(); return { ok: true };
      },
      farmStopAll() { for (const id of Object.keys(state.region.nodes)) { const m = state.region.nodes[id]; if (m && m.rep) delete m.rep; } rev++; save(); return { ok: true }; },
      /* what the helper's parties brought home in the last while */
      farmSummary(ms = 3600000) { const t = now() - ms, r = { n: 0, w: 0, wood: 0, stone: 0, silver: 0, d: 0, rep: 0 }; for (const b of state.farmLog || []) if (b.t + FARM_BUCKET > t) { r.n += b.n; r.w += b.w; r.wood += b.wood; r.stone += b.stone; r.silver += b.silver; r.d += b.d; } for (const id of Object.keys(state.region.nodes)) if (state.region.nodes[id] && state.region.nodes[id].rep) r.rep++; return r; },
      news() { return news.splice(0); },
      townOf, townJob: jobOf, eventInfo, dailyInfo,
      /* research: cost and time of the next level, and whether it can start now */
      techInfo(id) {
        const R = D.RESEARCH[id], lv = state.tech[id], to = lv + 1, k = Math.pow(1.5, lv);
        const cost = Object.fromEntries(Object.keys(R.cost).map(r => [r, Math.round(R.cost[r] * k / 10) * 10]));
        const why = lv >= 10 ? 'maxed' : state.study ? (state.study.id === id ? 'studying' : 'studyBusy') : state.lv.smithy < to ? 'needSmithy' : Object.keys(cost).some(r => state.res[r] < cost[r]) ? 'lacking' : null;
        return { level: lv, to, cost, secs: Math.round(R.secs * k / (1 + .05 * state.lv.smithy) / (1 + .06 * state.lv.mmonk)), now: Math.round(R.per * lv * 100), next: Math.round(R.per * to * 100), ok: !why, why, n: to };
      },
      research(id) {
        sync();
        const i = api.techInfo(id);
        if (!i.ok) return i;
        for (const r of Object.keys(i.cost)) state.res[r] -= i.cost[r];
        state.study = { id, to: i.to, startAt: now(), endAt: now() + i.secs * 1000 };
        save();
        return { ok: true };
      },
      get boost() { return state.boost && state.boost.until > now() ? state.boost : null; },
      takeEvent() {
        sync();
        const e = eventInfo();
        if (!e) return { ok: false };
        if (Object.keys(e.pay).some(k => state.res[k] < e.pay[k])) return { ok: false, why: 'lacking' };
        for (const k of Object.keys(e.pay)) state.res[k] -= e.pay[k];
        give(e.gain); stat('events'); if (Math.random() < .2) { e.item = 'i_harvest'; addItem(e.item); }
        if (e.people) state.people += e.people;
        if (e.boost) state.boost = { kind: e.boost.kind, mult: e.boost.mult, until: now() + e.boost.mins * 60000, id: e.id };
        state.event = null; state.nextEventAt = now() + (2 + 2 * Math.random()) * 3600000;
        save();
        return { ok: true, event: e };
      },
      claimDaily() {
        sync();
        const d = dailyInfo();
        if (!d.available) return { ok: false };
        give(d.reward); state.daily = { day: dayOf(now()), streak: d.streak };
        const gift = { 3: 'i_chest', 5: 'i_harvest', 6: 'i_drill', 7: 'i_builders' }[d.streak]; if (gift) addItem(gift); if (d.streak === 7) addItem('i_truce');
        save();
        return { ok: true, reward: d.reward, streak: d.streak };
      },
      /* found a settlement on its site of the region map: pay once, its hall starts at level 1 */
      canFound(town) {
        const T = D.TOWNS[town];
        if (!T || state.towns[town]) return { ok: false, why: 'busy' };
        if (state.lv.hall < T.needHall) return { ok: false, why: 'siteNeed', n: T.needHall + 1 };
        if (Object.keys(T.cost).some(k => state.res[k] < T.cost[k])) return { ok: false, why: 'lacking' };
        return { ok: true };
      },
      found(town) {
        sync();
        const c = api.canFound(town);
        if (!c.ok) return c;
        const T = D.TOWNS[town];
        for (const k of Object.keys(T.cost)) state.res[k] -= T.cost[k];
        state.towns[town] = { at: now() }; state.lv[T.hall] = Math.max(1, state.lv[T.hall]);
        save();
        return { ok: true };
      },
      upgrade(id) {
        sync();
        const c = check(id);
        if (!c.ok) return c;
        const to = state.lv[id] + 1, price = cost(id, to);
        for (const k of Object.keys(price)) state.res[k] -= price[k];
        const job = { id, to, startAt: now(), endAt: now() + secs(id, to) * 1000 };
        if (townOf(id) === 'home') state.job = job; else state.jobs[townOf(id)] = job;
        save();
        return { ok: true };
      },
      claim() {
        sync();
        const t = taskInfo();
        if (!t || !t.done) return { ok: false };
        const cap = status().cap;
        for (const k of Object.keys(t.reward)) state.res[k] = Math.max(state.res[k], Math.min(cap * 1.5, state.res[k] + t.reward[k]));
        state.task++; if (state.task % 4 === 0) { const all = Object.keys(D.ITEMS); addItem(all[state.task / 4 % all.length]); }
        save();
        return { ok: true, reward: t.reward };
      },
      /* market: swap one tenth of the storage of one resource for another at the market's rate */
      tradeLot: () => Math.max(50, Math.round(status().cap * .1 / 50) * 50),
      trade(from, to) {
        sync();
        if (state.lv.market < 1) return { ok: false, why: 'noMarket' };
        if (from === to || !D.RES.includes(from) || !D.RES.includes(to)) return { ok: false, why: 'lacking' };
        const lot = api.tradeLot();
        if (state.res[from] < lot) return { ok: false, why: 'lacking' };
        state.res[from] -= lot; state.res[to] = Math.min(Math.max(state.res[to], status().cap), state.res[to] + Math.round(lot * tradeRate(state.lv.market)));
        save();
        return { ok: true };
      },
      unitSecs: u => Math.max(3, Math.round(D.UNITS[u].secs / (1 + .1 * state.lv[D.UNITS[u].at]))),
      /* how many of a unit can be recruited right now: limited by stock and by villagers (four always stay) */
      fleet, place: id => place(id),
      /* ---- small villages ---- */
      hamInfo() { return { list: hamList(), trips: trips(), max: hamMax(), count: hamCount(), foundCost: hamFoundCost() }; },
      hamView(id) {
        const h = hams()[id]; if (!h) return null;
        return { h, job: h.job, slots: h.slots.map(x => x ? { b: x.b, lv: x.lv, tier: x.lv >= 8 ? 3 : x.lv >= 4 ? 2 : 1, out: HB[x.b].makes ? hamOut(x.b, x.lv) : 0, outNext: HB[x.b].makes ? hamOut(x.b, x.lv + 1) : 0, train: x.train || [],
          next: x.lv < D.HAM.max ? { cost: hamCost(x.b, x.lv + 1), secs: hamSecs(x.b, x.lv + 1) } : null } : null),
          options: Object.keys(HB).map(b => ({ b, cost: hamCost(b, 1), secs: hamSecs(b, 1) })) };
      },
      /* settlers set out for a free spot (x, y in map pixels; the screen has checked it is dry land) */
      foundSecs: (x, y) => Math.max(300, Math.round(Math.hypot(x - D.HOME.x, y - D.HOME.y) * 5 / (1 + .03 * state.lv.dferry) / tech('r_boots'))),
      canFoundHam(x, y) {
        if (hamCount() >= hamMax()) return { ok: false, why: 'hamLimit' };
        if (state.army.noble < 1) return { ok: false, why: 'hamNeedNoble' };
        const near = (ax, ay) => Math.hypot(ax - x, ay - y) < 90;
        if (near(D.HOME.x, D.HOME.y) || D.REGION.some(n => near(n.x, n.y)) || (D.WILD || []).some(n => near(n.x, n.y)) || D.BOTS.some(b => near(b.x, b.y)) || hamList().some(h => near(h.x, h.y)) || trips().some(tr => near(tr.x, tr.y))) return { ok: false, why: 'tooClose' };
        const c = hamFoundCost(); if (Object.keys(c).some(k => state.res[k] < c[k])) return { ok: false, why: 'lacking' };
        return { ok: true };
      },
      foundHam(x, y, land) {
        sync();
        const c = api.canFoundHam(x, y); if (!c.ok) return c;
        if (!D.HAM.lands.includes(land)) return { ok: false, why: 'pickSome' };
        const cost = hamFoundCost(); for (const k of Object.keys(cost)) state.res[k] -= cost[k];
        state.army.noble--;
        trips().push({ x: Math.round(x), y: Math.round(y), land, startAt: now(), arriveAt: now() + api.foundSecs(x, y) * 1000 });
        save(); return { ok: true };
      },
      hamBuild(id, slot, b) {
        sync();
        const h = hams()[id]; if (!h || slot < 0 || slot >= D.HAM.slots) return { ok: false, why: 'pickSome' };
        if (h.job) return { ok: false, why: 'hamBusy' };
        const x = h.slots[slot], what = x ? x.b : b, to = x ? x.lv + 1 : 1;
        if (!HB[what]) return { ok: false, why: 'pickSome' };
        if (to > D.HAM.max) return { ok: false, why: 'maxed' };
        const cost = hamCost(what, to); if (Object.keys(cost).some(k => state.res[k] < cost[k])) return { ok: false, why: 'lacking' };
        for (const k of Object.keys(cost)) state.res[k] -= cost[k];
        h.job = { slot, b: what, to, startAt: now(), endAt: now() + hamSecs(what, to) * 1000 };
        save(); return { ok: true };
      },
      hamRaze(id, slot) {
        sync();
        const h = hams()[id], x = h && h.slots[slot]; if (!x) return { ok: false, why: 'pickSome' };
        if (h.job && h.job.slot === slot) return { ok: false, why: 'hamBusy' };
        if (x.train && x.train.length) return { ok: false, why: 'hamTraining' };
        h.slots[slot] = null; save(); return { ok: true };
      },
      hamRename(id, name) { const h = hams()[id]; if (h) { h.name = String(name || '').trim().slice(0, 20) || h.name; save(); } },
      hamUnitSecs: (u, lv) => Math.max(3, Math.round(D.UNITS[u].secs / (1 + .1 * lv))),
      hamMaxRecruit(id, slot, u) {
        const h = hams()[id], x = h && h.slots[slot], U = D.UNITS[u];
        if (!x || !(HB[x.b].trains || []).includes(u) || x.lv < U.need) return 0;
        return Math.max(0, Math.min(500, Math.floor(state.people) - 4, ...Object.keys(U.cost).map(k => Math.floor(state.res[k] / U.cost[k]))));
      },
      hamRecruit(id, slot, u, n = 1) {
        sync();
        n = Math.max(1, Math.floor(n));
        const h = hams()[id], x = h && h.slots[slot], U = D.UNITS[u];
        if (!x || !U || !(HB[x.b].trains || []).includes(u)) return { ok: false, why: 'pickSome' };
        if (x.lv < U.need) return { ok: false, why: 'needLevel', n: U.need };
        if (Math.floor(state.people) - 4 < n) return { ok: false, why: 'noPeople' };
        if (Object.keys(U.cost).some(k => state.res[k] < U.cost[k] * n)) return { ok: false, why: 'lacking' };
        const each = api.hamUnitSecs(u, x.lv) * 1000; x.train = x.train || [];
        let at = Math.max(now(), x.train.length ? x.train[x.train.length - 1].endAt : 0);
        for (const k of Object.keys(U.cost)) state.res[k] -= U.cost[k] * n;
        state.people -= n;
        for (let i = 0; i < n; i++) { at += each; x.train.push({ type: u, endAt: at }); }
        stat('trained', n); save(); return { ok: true, n };
      },
      maxRecruit(u) {
        const U = D.UNITS[u];
        if (state.lv[U.at] < U.need) return 0;
        return Math.max(0, Math.min(500, Math.floor(state.people) - 4, ...Object.keys(U.cost).map(k => Math.floor(state.res[k] / U.cost[k]))));
      },
      canRecruit(u, n = 1) {
        const U = D.UNITS[u];
        if (state.lv[U.at] < U.need) return { ok: false, why: 'needLevel', n: U.need };
        if (Math.floor(state.people) - 4 < n) return { ok: false, why: 'noPeople' };
        if (Object.keys(U.cost).some(k => state.res[k] < U.cost[k] * n)) return { ok: false, why: 'lacking' };
        return { ok: true };
      },
      recruit(u, n = 1) {
        sync();
        n = Math.max(1, Math.floor(n));
        const c = api.canRecruit(u, n);
        if (!c.ok) return c;
        const U = D.UNITS[u], each = api.unitSecs(u) * 1000;
        let at = Math.max(now(), state.train.length ? state.train[state.train.length - 1].endAt : 0);
        for (const k of Object.keys(U.cost)) state.res[k] -= U.cost[k] * n;
        state.people -= n;   // villagers become soldiers: the same mouths to feed
        for (let i = 0; i < n; i++) { at += each; state.train.push({ type: u, endAt: at }); }
        stat('trained', n);
        save();
        return { ok: true, n };
      },
      /* send part of the army to a place: kind 'raid' (attack a camp or stronghold) or 'scout' (scouts only, reveals the garrison) */
      send(id, sent, kind = 'raid') {
        sync();
        const c = prep(id, sent, kind);
        if (!c.ok) return c;
        dispatch(id, c.party, kind, now(), false);
        save();
        return { ok: true };
      },
      setLang(l) { state.lang = l; save(); },
      welcomed() { state.welcomed = true; save(); },
      /* ---- profile ---- */
      rename(name) { state.name = String(name || '').trim().slice(0, 18); save(); },
      profile() {
        const points = myPoints(), rows = ranking(), title = D.TITLES.filter(x => points >= x[0]).pop()[1];
        return { name: state.name, points, title, rank: rows.findIndex(r => r.me) + 1, of: rows.length, days: Math.max(1, Math.ceil((now() - state.created) / 86400000)), towns: 1 + Object.keys(state.towns).length,
          forts: FORTS.filter(n => (state.region.nodes[n.id] || {}).held).length, stats: Object.assign({}, state.stats), tech: Object.values(state.tech).reduce((a, b) => a + b, 0), army: soldiers(), attack: powerOf(state.army), defence: homeDefence() };
      },
      seenLog() { state.logSeen = now(); save(); },
      get unread() { return state.log.filter(x => x.at > (state.logSeen || 0)).length; },
      /* ---- hero ---- */
      heroInfo() {
        const h = H();
        return { cls: h.cls, lv: h.lv, xp: h.xp, need: heroNeed(h.lv), pts: h.pts, skills: Object.assign({}, h.skills), gear: Object.assign({}, h.gear), bag: h.bag.slice(), lead: h.lead, away: heroAway(), fit: heroFit(), healAt: h.hurtUntil,
          att: Math.round((heroAtt() - 1) * 100), def: Math.round((.02 * h.skills.guard + gearOf('armour')) * 100), loot: Math.round(gearOf('charm') * 100), econ: h.skills.econ };
      },
      heroSkill(k) { const h = H(); if (h.pts < 1 || !(k in h.skills) || h.skills[k] >= 15) return { ok: false }; h.pts--; h.skills[k]++; save(); return { ok: true }; },
      heroEquip(i) { const h = H(), it = h.bag[i]; if (!it) return { ok: false }; const old = h.gear[it.slot]; h.gear[it.slot] = it.tier; h.bag.splice(i, 1); if (old) h.bag.push({ slot: it.slot, tier: old }); save(); return { ok: true }; },
      heroSell(i) { const h = H(), it = h.bag[i]; if (!it) return { ok: false }; h.bag.splice(i, 1); const silver = [200, 1500, 8000][it.tier - 1]; give({ silver }); save(); return { ok: true, silver }; },
      heroLead(v) { H().lead = !!v; save(); },
      heroClass(c) { if (D.HEROES.includes(c)) { H().cls = c; save(); } },
      /* ---- badges ---- */
      feats() {
        const p = api.profile(), have = k => k === 'towns' ? p.towns : k === 'forts' ? Math.max(p.forts, state.stats.forts || 0) : k === 'tech' ? p.tech : k === 'hero' ? H().lv : k === 'tribe' ? (state.tribe ? 1 : 0) : (state.stats[k] || 0);
        const got = state.feats || {};
        return D.FEATS.map(f => ({ id: f[0], key: f[1], n: f[2], reward: f[3], have: have(f[1]), done: have(f[1]) >= f[2], claimed: !!got[f[0]] }));
      },
      claimFeat(id) {
        sync();
        const f = api.feats().find(x => x.id === id);
        if (!f || !f.done || f.claimed) return { ok: false };
        if (f.reward.item) addItem(f.reward.item); else give(f.reward);
        (state.feats || (state.feats = {}))[id] = true; save();
        return { ok: true, reward: f.reward };
      },
      /* ---- inventory ---- */
      useItem(id, town = 'home') {
        sync();
        if (!(state.items[id] > 0)) return { ok: false, why: 'noItem' };
        if (id === 'i_chest') { const cap = status().cap; give({ wood: Math.round(cap * .2), stone: Math.round(cap * .2), silver: Math.round(cap * .2) }); }
        else if (id === 'i_harvest') state.boost = { kind: 'prod', mult: 1.3, until: now() + 3600000, id: 'e_harvest' };
        else if (id === 'i_builders') { const job = jobOf(town); if (!job) return { ok: false, why: 'noJob' }; job.endAt = now(); }
        else if (id === 'i_drill') { if (!state.train.length) return { ok: false, why: 'noTraining' }; for (const x of state.train) x.endAt = now(); }
        else if (id === 'i_truce') state.truceUntil = Math.max(now(), state.truceUntil || 0) + 8 * 3600000;
        else if (id === 'i_horn') { if (state.horn) return { ok: false, why: 'hornOn' }; state.horn = true; }
        state.items[id]--; sync(); save();
        return { ok: true };
      },
      /* ---- tribe: found one, pick its totem, feed its treasury to raise its level; neighbours join as it grows ---- */
      tribeInfo() {
        const T = state.tribe;
        const mine = T ? { id: 'me', name: T.name, me: true, members: T.members.length + 1, points: myPoints() + T.members.reduce((a, id) => a + botNow(id).points, 0) } : null;
        const others = D.TRIBES.map(x => { const m = x.members.filter(id => !ally(id)); return { id: x.id, name: x.name, members: m.length, points: m.reduce((a, id) => a + botNow(id).points, 0) }; });
        return { tribe: T, cost: { silver: 3000 }, needHall: 4, bonus: T ? Math.round((totem(T.totem) - 1) * 100) : 8, next: T ? T.level * T.level * 6000 : 0, rank: (mine ? others.concat([mine]) : others).sort((a, b) => b.points - a.points),
          truce: Math.max(0, (state.truceUntil || 0) - now()), horn: !!state.horn };
      },
      foundTribe(name, tot) {
        sync();
        if (state.tribe) return { ok: false, why: 'busy' };
        if (state.lv.hall < 4) return { ok: false, why: 'tribeNeed' };
        if (state.res.silver < 3000) return { ok: false, why: 'lacking' };
        if (!D.TOTEMS.includes(tot)) return { ok: false, why: 'pickSome' };
        state.res.silver -= 3000;
        const near = D.BOTS.filter(b => b.mood !== 'att').sort((a, b) => Math.hypot(a.x - D.HOME.x, a.y - D.HOME.y) - Math.hypot(b.x - D.HOME.x, b.y - D.HOME.y)).slice(0, 3).map(b => b.id);
        state.tribe = { name: String(name || '').trim().slice(0, 22) || 'Lipový kmen', totem: tot, level: 1, xp: 0, members: near, at: now() };
        tell({ kind: 'tribe', what: 'founded', who: near });
        save();
        return { ok: true };
      },
      setTotem(tot) { if (!state.tribe || !D.TOTEMS.includes(tot) || state.res.silver < 2000) return { ok: false, why: 'lacking' }; state.res.silver -= 2000; state.tribe.totem = tot; save(); return { ok: true }; },
      donate(k) {
        sync();
        const T = state.tribe, lot = api.tradeLot();
        if (!T) return { ok: false, why: 'busy' };
        if (T.level >= 10) return { ok: false, why: 'maxed' };
        if (state.res[k] < lot) return { ok: false, why: 'lacking' };
        state.res[k] -= lot; T.xp += lot; stat('donated', lot);
        let up = false;
        while (T.level < 10 && T.xp >= T.level * T.level * 6000) {   // each level needs more; a new neighbour joins with it
          T.xp -= T.level * T.level * 6000; T.level++; up = true;
          const next = D.BOTS.filter(b => !T.members.includes(b.id)).sort((a, b) => Math.hypot(a.x - D.HOME.x, a.y - D.HOME.y) - Math.hypot(b.x - D.HOME.x, b.y - D.HOME.y))[0];
          if (next && T.members.length < 12) { T.members.push(next.id); mem(next.id).revenge = false; tell({ kind: 'tribe', what: 'joined', who: [next.id], level: T.level }); }
        }
        save();
        return { ok: true, up, level: T.level };
      },
      leaveTribe() { state.tribe = null; save(); return { ok: true }; },
      reset() { state = fresh(now()); rev++; flush(); }
    };
    return api;
  }
  window.Village = Object.freeze({ create });
})();
