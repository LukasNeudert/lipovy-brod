/* Village rules. No DOM here, so the same file can later run on a server.
   Everything is derived from timestamps: the village keeps working while the game is closed.
   Economy: wood, stone and silver are stored; food is a ceiling on mouths (villagers + soldiers). */
(() => {
  'use strict';
  const D = window.VillageData;
  const KEY = 'village.save.v1', E = D.ECON;   // E: dukáty, Královská přízeň, queue and package amounts (one table in data.js)
  const OFFLINE_MAX = 8 * 3600 * 1000, GROW_MS = 40000, TAX = 2;
  /* The split realm, tunable in one place. Every settlement (the village, a town, a small village) has its own stock, its own
     garrison and its own carts; goods and soldiers travel between them, and the neighbours may raid any of them. */
  const RULE = {
    cart: 1000, cartPace: .8,                       // what one cart carries; carts roll a bit faster than infantry marches
    capTown: { port: 3000, mount: 6000, delta: 8000 },   // storage base of a town (grows with its hall like the village's)
    hamStart: { wood: 600, stone: 600, silver: 300 }, townStart: .25,   // what a new small village / town (share of its price) starts with
    calm: 6 * 3600000,                              // a new settlement is left alone by raiders this long
    /* a neighbour's nobleman may try to take a SMALL village (never the home village, never a town): only one attempt in the
       whole realm at a time, only against a village older than `age`, only while you keep at least `keep` small villages, each
       won attack lowers loyalty by `drop`, loyalty grows back by `regen` an hour, the next attack comes after `again` hours,
       a held-off attack ends the attempt and nobody tries again for `rest`. on: false switches the whole thing off. */
    take: { on: true, age: 24 * 3600000, keep: 2, level: 6, chance: .25, drop: [18, 28], regen: 2, again: [5, 8], rest: 24 * 3600000 },
    /* Where a small village stands matters. The screen reads the land around the spot from the map picture (shares of forest,
       rock, snow, water, open fields and sand within `radius` map pixels, and the share of water in the wider `wide` circle) and
       terrain() turns them into bonuses that are fixed when the village is founded: each bonus is weight x share, rounded to
       `step`, never above `max`; only the `keep` strongest count; together they give at most `sum` and at least `least` (so no
       spot is useless and none absurd). Barren land (snow, sand) feeds worse: food may go down to `foodMin`. A village with
       water at its door and the open sea around it is a coastal village: ships may lie there. */
    land: { radius: 300, wide: 900, step: .05, max: .4, keep: 3, sum: .7, least: .2, foodMin: -.2, coast: [.12, .3],
      w: { wood: { forest: 1.1, field: .1 }, stone: { rock: .6, sand: .15 }, silver: { snow: .9, rock: .15 }, food: { field: .4, water: .7 }, cart: { water: .7, sand: .3, field: .1 }, build: { field: .4, sand: .2 } } },
    /* The three towns are types founded on land that suits them, read the same way as the land under a small village (shares
       of the circle of `land.radius` around the spot; `sea` = water in the wider circle). Checked by townFit():
       port  – the harbour town needs the coast, the same test as a coastal village (land.coast: water at the door and the open
               sea around), and at least `land` of the near circle must be dry land, so it is a shore and not a rock in the sea.
       mount – the mountain town needs rock and snow together at least `rock` of the near circle (the painted mountains read
               0.65-0.9; foothills and plains 0.25-0.5).
       delta – the fishing town wants fresh water: a river, delta or lake. The reading cannot tell river water from sea water
               by colour, so: water in the near circle at least `water` (a river through the circle gives 0.08-0.35), the
               wide circle no more than `sea` water (more is open sea: that is the harbour's coast), and no more than `rock`
               rock and snow (in the mountains blue snow shadows read as water), and at least `land` dry land (a shore, not an
               islet). With these numbers about a quarter of the land fits the mountain town, a third the coast, a fifth the
               fishing town, and each has fitting spots in several regions near home (TOWNS.hint in data.js). */
    towns: { port: { land: .55 }, mount: { rock: .65 }, delta: { water: .08, sea: .3, rock: .5, land: .55 } },
    /* small villages: one per two hall levels until the hall reaches `hamFree` (internal level; the player sees it +1), then as
       many as the player likes. The brake is the price: founding costs base x hamGrow^n and the nobleman base x nobleGrow^n
       (n = small villages owned or on the way, both rounded to 100), so every further village is dearer than the last. */
    hamFree: 24, hamGrow: 1.2, nobleGrow: 1.3,
    sight: 450,                                     // a camp this near one of your settlements is watched from its towers: its garrison is known without scouts
    reach: 20,                                      // "within easy reach" for the founding panel: minutes of infantry on the march
    farRaid: 3000,                                  // a neighbour of the far lands rides only against settlements this near him (map pixels), unless you plundered him
    farGrow: [.04, .9]                              // camps and strongholds outside the home region: garrison and stock x (1 + a x days^b): x1.9 after a month, x3.3 after three, x5.3 after six
  };
  const LANDS = ['forest', 'rock', 'snow', 'water', 'field', 'sand'], TB = ['wood', 'stone', 'silver', 'food', 'cart', 'build'];
  const PACE = 3.6, LOOTX = 2, INTEL = 2 * 3600000, FARM_BUCKET = 300000, PARTY_CAP = 3000;   // seconds per map pixel for infantry (4× slower since 9 Dec: distance must matter, like Tribal Wars); camps hold and gather twice their listed loot so the longer ride pays; how long a look at a place stays fresh; raid summary grain; most parties ever
  /* steep growth up to level 12, gentler after it, so levels 20 and 30 stay reachable */
  const steps = (level, early, late) => Math.pow(early, Math.min(level, 12) - 1) * Math.pow(late, Math.max(0, level - 12));
  const curve = (base, level) => level ? Math.round(base * level * Math.pow(1.2, Math.min(level, 12) - 1) * Math.pow(1.08, Math.max(0, level - 12))) : 0;

  function fresh(time) {
    return { v: 1, at: time, res: { wood: 220, stone: 160, silver: 60 }, people: 4, growAt: time,
      lv: Object.fromEntries(D.ORDER.map(id => [id, 0])), job: null, task: 0, created: time, lang: null,
      army: Object.fromEntries(Object.keys(D.UNITS).map(u => [u, 0])), train: [], region: { nodes: {}, marches: [] }, towns: {}, jobs: {},
      tech: Object.fromEntries(Object.keys(D.RESEARCH).map(id => [id, 0])), study: null, daily: { day: 0, streak: 0 },
      stats: {}, log: [], items: {}, tribe: null, name: '', hams: {}, trips: [], hamSeq: 0, hauls: [], shifts: [], farm: { A: { spear: 10 }, B: { lcav: 10 }, C: {} }, farmLog: [], fav: {},
      duc: 0, ducLog: [], vipUntil: 0, chains: {}, chainV: 2, did: {}, firsts: {}, regions: { 0: 1 }, queue: {}, quests: {} };   // chains present = a game begun with the guided chains (older saves are moved over in create)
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
    state.train = (Array.isArray(state.train) ? state.train : []).filter(t => D.UNITS[t.type]);
    delete state.raid;   // old single-raid system
    if (!state.region || !Array.isArray(state.region.marches)) state.region = { nodes: {}, marches: [] };
    if (!Number.isFinite(state.duc)) state.duc = 0;   // dukáty: the realm's bonus currency
    if (!Array.isArray(state.ducLog)) state.ducLog = [];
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

    /* Královská přízeň (VIP): while it lasts, more output, bigger carts, a longer building queue (amounts in D.ECON) */
    const vip = (t = now()) => (state.vipUntil || 0) > t;
    const cartLoad = () => Math.round(RULE.cart * (vip() ? 1 + E.vipCart : 1));
    const queueMax = () => vip() ? E.vipQueue : E.queue;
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
    const feeds = lv => Math.round((curve(D.BUILDINGS.mpasture.feeds, lv.mpasture) + 8 + Math.round((curve(D.BUILDINGS.farm.feeds, lv.farm) + curve(D.BUILDINGS.fishery.feeds, lv.fishery)) * (1 + .1 * lv.windmill)) + curve(D.BUILDINGS.pdock.feeds, lv.pdock) + curve(D.BUILDINGS.dfish.feeds, lv.dfish) + hamFood()) * (1 + .02 * lv.dsalt));
    const storage = (hall, depot) => Math.round(600 * steps(hall + 1, 1.6, 1.28) * (1 + .5 * depot) / 50) * 50;   // the home village's own storehouse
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
    const WALL_SLOT = -1;   // a small village's walls in its build queue: a job or order with this "plot" raises h.wall
    const wallTier = lv => HB.hwall.tiers.reduce((a, n, i) => lv >= n ? i + 1 : a, 0);   // which walled landscape a wall level shows (0: none)
    const hams = () => state.hams || (state.hams = {});
    const trips = () => state.trips || (state.trips = []);
    const hamList = () => Object.keys(hams()).map(id => hams()[id]);
    const hamSum = f => hamList().reduce((a, h) => a + h.slots.reduce((x, s) => x + (s ? f(s) : 0), 0), 0);
    const hamLv = b => hamSum(s => s.b === b ? s.lv : 0);
    /* what the land gives a small village (see RULE.land): a factor for one of wood / stone / silver / food / cart / build */
    const tbx = (h, k) => 1 + ((h && h.tb && h.tb[k]) || 0);
    const hamFood = () => hamList().reduce((a, h) => a + Math.round(h.slots.reduce((x, s) => x + (s && HB[s.b].feeds ? curve(HB[s.b].feeds, s.lv) : 0), 0) * tbx(h, 'food')), 0);   // farms, and the fishermen of a small harbour
    const portCart = p => { const h = hams()[p]; let lv = 0; if (h) for (const x of h.slots) if (x && x.b === 'hport') lv = x.lv; return 1 + (HB.hport.cart || 0) * lv; };   // a small harbour speeds its village's carts
    function terrain(sh) {
      const L = RULE.land, s = {}, raw = {}, out = {}; let all = 0;
      for (const k of LANDS) { s[k] = Math.max(0, Number((sh || {})[k]) || 0); all += s[k]; }
      if (all > 0) for (const k of LANDS) s[k] /= all;
      const water = Math.min(s.water, .3), r5 = v => Math.round(v / L.step) * L.step;
      for (const k of TB) { let v = 0; for (const l of Object.keys(L.w[k])) v += L.w[k][l] * (l === 'water' ? water : s[l]); raw[k] = v; }
      const barren = Math.max(0, s.snow + .6 * s.sand - .25);   // snow and sand feed nobody
      raw.food -= barren * .8;
      const top = TB.filter(k => raw[k] > 0).sort((a, b) => raw[b] - raw[a]).slice(0, L.keep);
      for (const k of top) { const v = Math.min(L.max, r5(raw[k])); if (v >= 2 * L.step) out[k] = v; }
      const sum = () => Object.keys(out).reduce((a, k) => a + Math.max(0, out[k]), 0);
      while (sum() > L.sum + 1e-9) { const k = Object.keys(out).sort((a, b) => out[b] - out[a])[0]; out[k] = r5(out[k] - L.step); }
      const best = top[0] || 'build';
      while (sum() < L.least - 1e-9) out[best] = r5((out[best] || 0) + L.step);
      if (raw.food < 0 && !out.food) { const v = Math.max(L.foodMin, r5(raw.food)); if (v <= -2 * L.step) out.food = v; }
      for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 100) / 100;
      if (s.water >= L.coast[0] && (Number((sh || {}).sea) || 0) >= L.coast[1]) out.coast = 1;
      return out;
    }
    const isCoast = p => p === 'port' || !!(hams()[p] && hams()[p].tb && hams()[p].tb.coast);   // where ships may lie
    const stageOf = h => { const f = hamShape(h); return f.wall >= 7 || f.n >= 7 ? 3 : f.wall >= 3 || f.n >= 4 ? 2 : 1; };   // how big a small village looks on the map
    const hamOut = (b, lv) => lv ? Math.round(HB[b].out * lv * Math.pow(1.22, lv - 1)) : 0;
    const hamCost = (b, lv) => Object.fromEntries(Object.entries(HB[b].cost).map(([k, v]) => [k, Math.round(v * Math.pow(1.55, lv - 1) / 5) * 5]));
    const hamSecs = (b, lv, h) => Math.max(3, Math.round(HB[b].secs * Math.pow(1.6, lv - 1) / tech('r_masonry') / tbx(h, 'build')));
    const hamFree = () => state.lv.hall >= RULE.hamFree;   // from this hall level on there is no limit (RULE.hamFree)
    const hamMax = () => hamFree() ? Infinity : Math.floor((state.lv.hall + 1) / 2);
    const hamTrips = () => trips().filter(tr => !tr.town);   // trips() holds the settlers of towns too
    const hamCount = () => hamList().length + hamTrips().length;
    const hamFoundCost = () => { const k = Math.pow(RULE.hamGrow, hamCount()), r = v => Math.round(v * k / 100) * 100; return { wood: r(2500), stone: r(2500), silver: r(1500) }; };
    /* what a unit costs: the nobleman grows dearer with every small village the player owns (RULE.nobleGrow) */
    const ucost = u => { const c = D.UNITS[u].cost; if (!D.UNITS[u].noble) return c; const k = Math.pow(RULE.nobleGrow, hamCount()); return Object.fromEntries(Object.keys(c).map(r => [r, Math.round(c[r] * k / 100) * 100])); };
    /* does the land (shares as the screen reads them, see RULE.land) suit a town type? { ok, why, have, need } */
    function townFit(k, sh) {
      const R = RULE.towns[k]; if (!R) return { ok: false, why: 'pickSome' };
      if (!sh) return { ok: false, why: 'spLandWait' };
      const n = x => Math.max(0, Number(sh[x]) || 0), land = 1 - n('water'), rock = n('rock') + n('snow'), pc = v => Math.round(v * 100);
      if (k === 'port') { if (!terrain(sh).coast) return { ok: false, why: 'tnNoCoast' }; if (land < R.land) return { ok: false, why: 'tnIslet' }; return { ok: true }; }
      if (k === 'mount') return rock >= R.rock ? { ok: true } : { ok: false, why: 'tnNoRock', have: pc(rock), need: pc(R.rock) };
      if (n('water') < R.water) return { ok: false, why: 'tnNoWater', have: pc(n('water')), need: pc(R.water) };
      if (n('sea') > R.sea) return { ok: false, why: 'tnSea' };
      if (rock > R.rock) return { ok: false, why: 'tnRocky' };
      if (land < R.land) return { ok: false, why: 'tnIslet' };
      return { ok: true };
    }
    const gone = id => !!hams()[id];   // a neighbour whose village you won
    const loyNow = (id, time) => { const m = state.region.nodes[id] || {}; return Math.min(100, (m.loy === undefined ? 100 : m.loy) + Math.max(0, (time - (m.loyAt || time)) / 3600000) * 2); };
    /* ================= the split realm =================
       A "place" is the id of one of the player's settlements: 'home', a town key ('port', 'mount', 'delta') or a small
       village's id. state.stores[place] is its stock, state.armies[place] its garrison. state.res and state.army always
       POINT AT the store and garrison of the settlement the player is looking at (`cur`, switched by focus()), so the screens
       and every "the player taps a button here" rule keep reading state.res / state.army. Whatever runs by the clock
       (production, queues, parties coming home, carts, raids by neighbours) names its settlement explicitly. */
    let cur = 'home';
    const TOWN_KEYS = Object.keys(D.TOWNS), UKEYS = Object.keys(D.UNITS);
    const hauls = () => state.hauls || (state.hauls = []);     // carts on the road: { from, to, res, carts, startAt, arriveAt, backAt, done }
    const shifts = () => state.shifts || (state.shifts = []);   // soldiers moving house: { from, to, units, hero, startAt, arriveAt }
    const hasPlace = p => p === 'home' || (D.TOWNS[p] ? !!state.towns[p] : !!hams()[p]);
    const placesOf = () => ['home'].concat(TOWN_KEYS.filter(k => state.towns[k]), Object.keys(hams()));
    const kindOf = p => p === 'home' ? 'home' : D.TOWNS[p] ? 'town' : 'ham';
    /* where a town stands: stored with it when founded (a town from an old save gets its old site's place in link()) */
    const townPos = k => { const T = state.towns[k]; return T && Number.isFinite(T.x) ? T : D.TOWNS[k].was; };
    const posOf = p => p === 'home' ? D.HOME : D.TOWNS[p] ? townPos(p) : hams()[p] || D.HOME;
    const foundedAt = p => p === 'home' ? 0 : D.TOWNS[p] ? ((state.towns[p] || {}).at || 0) : (hams()[p] || {}).at || 0;
    const distance = (a, b) => { const x = posOf(a), y = posOf(b); return Math.hypot(x.x - y.x, x.y - y.y); };
    const noArmy = () => Object.fromEntries(UKEYS.map(u => [u, 0]));
    const starter = p => { const T = D.TOWNS[p]; return T ? Object.fromEntries(D.RES.map(k => [k, Math.round((T.cost[k] || 0) * RULE.townStart)])) : Object.assign({}, RULE.hamStart); };
    const storeOf = p => state.stores[p] || (state.stores[p] = p === 'home' ? { wood: 0, stone: 0, silver: 0 } : starter(p));
    const armyOf = p => state.armies[p] || (state.armies[p] = noArmy());
    const hamShape = h => { const wall = Math.min(D.HAM.max, h.wall || 0); let n = 0, st = 0, all = wall; for (const x of h.slots) if (x) { n++; all += x.lv; if (x.b === 'hstore') st += x.lv; } return { n, st, all, wall }; };   // n: plot buildings; the walls (h.wall) ring the village and take no plot, but their levels still count towards its storage
    /* how much of each resource a settlement can hold: the village by its hall and storehouse, a town by its own hall (the
       harbour's warehouse adds to it), a small village by the levels of its buildings and, much more, by its storehouse */
    function capOf(p, lv = state.lv) {
      if (p === 'home') return storage(lv.hall, lv.store);
      const T = D.TOWNS[p];
      if (T) return Math.round(RULE.capTown[p] * steps(lv[T.hall] + 1, 1.6, 1.28) * (1 + .5 * lv[T.hall] + (p === 'port' ? .5 * lv.pware : 0)) / 50) * 50;
      const h = hams()[p]; if (!h) return 0;
      const f = hamShape(h); return Math.round((3000 + 400 * f.all) * Math.pow(1.45, f.st) / 50) * 50;   // grows with everything built there, so its own next level always fits
    }
    /* the part of each resource raiders never find */
    function hiddenOf(p, lv = state.lv) {
      const T = D.TOWNS[p], h = hams()[p];
      return Math.round(capOf(p, lv) * (p === 'home' ? Math.min(.5, .03 * lv.store) : p === 'port' ? Math.min(.5, .03 * lv.pware + .01 * lv.phall) : T ? Math.min(.3, .02 * lv[T.hall]) : h ? Math.min(.5, .05 * hamShape(h).st) : 0));
    }
    /* walls: the castle at home, the watchtower in the mountain town, a palisade that grows with the hall in the other towns,
       the walls around a small village (h.wall, raised like a building through the village's queue, on no plot) */
    const wallOf = p => p === 'home' ? state.lv.castle : p === 'mount' ? Math.max(state.lv.mtower, Math.floor(state.lv.mhall / 2)) : D.TOWNS[p] ? Math.floor(state.lv[D.TOWNS[p].hall] / 2) : hams()[p] ? hamShape(hams()[p]).wall : 0;
    /* carts a settlement owns: trade buildings count most */
    function cartsOf(p, lv = state.lv) {
      const h = hams()[p];
      if (p === 'home') return 3 + 2 * lv.hall + 4 * lv.market + lv.store;
      if (p === 'port') return 3 + 2 * lv.phall + 4 * lv.ptrade + 2 * lv.pware;
      if (p === 'mount') return 3 + 3 * lv.mhall;
      if (p === 'delta') return 3 + 3 * lv.dhall + 2 * lv.dferry;
      if (!h) return 0;
      const f = hamShape(h); return 2 + f.n + 3 * f.st;
    }
    const cartsOut = p => { let n = 0; for (const h of hauls()) if (h.from === p) n += h.carts; return n; };
    const onWayTo = p => { const r = { wood: 0, stone: 0, silver: 0 }; for (const h of hauls()) if (h.to === p && !h.done) for (const k of D.RES) r[k] += h.res[k] || 0; return r; };
    const cartSecs = (a, b) => Math.max(30, Math.round(distance(a, b) * PACE * RULE.cartPace / wayBonus(false) / tbx(hams()[a], 'cart') / portCart(a)));   // carts of a village by the water roll faster, and faster still from a small harbour
    const slowest = units => { let f = 0; for (const u of Object.keys(units)) if (units[u] > 0 && D.SPEED[u] > f) f = D.SPEED[u]; return Math.max(.4, f); };
    const walkSecs = (a, b, units) => Math.max(30, Math.round(distance(a, b) * PACE * slowest(units) / wayBonus(false)));
    /* the settlers leave from the nearest settlement that has a nobleman AND a storehouse big enough to ever hold the price
       (the price grows with every village; a small village's store soon cannot hold it). If none can, the nearest with a nobleman. */
    /* a town's settlers need no nobleman: they leave from the nearest settlement that can pay the price now, else the nearest
       whose storehouse could ever hold it, else the home village */
    const townFrom = (k, x, y) => { const c = D.TOWNS[k].cost, need = Math.max(...Object.values(c)); let best = null, d = 0, fit = null, df = 0; for (const p of placesOf()) { const o = posOf(p), q = Math.hypot(o.x - x, o.y - y), R = storeOf(p); if (Object.keys(c).every(r => R[r] >= c[r]) && (!best || q < d)) { best = p; d = q; } if (capOf(p) >= need && (!fit || q < df)) { fit = p; df = q; } } return best || fit || 'home'; };
    /* how long settlers walk from a settlement to a spot (villages and towns alike) */
    const settleSecs = (from, x, y) => { const o = posOf(from); return Math.max(300, Math.round(Math.hypot(x - o.x, y - o.y) * 7 / (1 + .03 * state.lv.dferry) / tech('r_boots'))); };
    /* no new settlement right next to another place */
    const tooClose = (x, y) => { const near = (ax, ay, r = 90) => Math.hypot(ax - x, ay - y) < r;   // the hundreds of small camps keep a smaller clearing (55) than named places, or half the map would be "too close"
      return near(D.HOME.x, D.HOME.y) || D.REGION.some(n => near(n.x, n.y)) || (D.WILD || []).some(n => near(n.x, n.y, 55)) || D.BOTS.some(b => near(b.x, b.y)) || hamList().some(h => near(h.x, h.y)) || trips().some(tr => near(tr.x, tr.y)) || TOWN_KEYS.some(k => state.towns[k] && near(townPos(k).x, townPos(k).y)); };
    const foundFrom = (x, y) => { const c = hamFoundCost(), need = Math.max(c.wood, c.stone, c.silver); let best = null, d = 0, any = null, da = 0; for (const p of placesOf()) if (armyOf(p).noble > 0) { const o = posOf(p), q = Math.hypot(o.x - x, o.y - y); if (!any || q < da) { any = p; da = q; } if (capOf(p) >= need && (!best || q < d)) { best = p; d = q; } } return best || any || cur; };
    function focus(p) { cur = hasPlace(p) ? p : 'home'; state.res = storeOf(cur); state.army = armyOf(cur); return cur; }
    /* called once after loading (and after a reset): saves from before the split had one stock and one army; both stay in the
       home village (ships go to the harbour, where they are built), other settlements start with a starter stock */
    function link() {
      const old = !state.stores || !state.armies;
      for (const k of Object.keys(state.towns || {})) { let T = state.towns[k]; if (!D.TOWNS[k] || !T) continue; if (typeof T !== 'object') T = state.towns[k] = { at: typeof T === 'number' ? T : 0 }; if (!Number.isFinite(T.x)) { T.x = D.TOWNS[k].was.x; T.y = D.TOWNS[k].was.y; } }   // towns from before 9 Dec 2026 stood on fixed sites: they keep that place (the oldest saves held just `true`)
      if (!state.stores) state.stores = { home: state.res };
      if (!state.armies) state.armies = { home: state.army };
      if (!state.stores.home) state.stores.home = { wood: 0, stone: 0, silver: 0 };
      for (const p of Object.keys(state.stores)) if (!hasPlace(p)) delete state.stores[p];
      for (const p of Object.keys(state.armies)) if (!hasPlace(p)) delete state.armies[p];
      for (const p of placesOf()) {
        const isNew = !state.stores[p], R = storeOf(p), A = armyOf(p);
        if (isNew && old && p !== 'home') for (const k of D.RES) R[k] = Math.max(R[k], Math.round(Math.min(capOf(p), capOf('home')) * .1));   // an existing settlement is not left with empty hands
        for (const k of D.RES) if (!Number.isFinite(R[k])) R[k] = 0;
        for (const u of UKEYS) if (!Number.isFinite(A[u])) A[u] = 0;
        for (const u of Object.keys(A)) if (!D.UNITS[u]) delete A[u];
      }
      if (old && state.towns.port) for (const u of UKEYS) if (D.UNITS[u].ship && state.armies.home[u]) { state.armies.port[u] += state.armies.home[u]; state.armies.home[u] = 0; }
      if (!Array.isArray(state.hauls)) state.hauls = [];
      if (!Array.isArray(state.shifts)) state.shifts = [];
      /* until v131 the walls of a small village stood on one of its plots: they keep their level as the village's wall and
         the plot is free; a wall being built or waiting in the queue moves to the wall (WALL_SLOT) with nothing lost */
      for (const h of hamList()) {
        if (!Number.isFinite(h.wall)) h.wall = 0;
        h.slots.forEach((x, i) => { if (x && x.b === 'hwall') { h.wall = Math.min(D.HAM.max, h.wall + (x.lv || 0)); h.slots[i] = null; } });
        if (h.job && h.job.b === 'hwall') h.job.slot = WALL_SLOT;
        for (const q of h.queue || []) if (q.b === 'hwall') q.slot = WALL_SLOT;
      }
      focus('home');
    }
    const garrisons = () => { let n = 0; for (const p in state.armies) { const a = state.armies[p]; for (const u in a) n += a[u]; } for (const x of shifts()) for (const u in x.units) n += x.units[u]; return n; };
    const soldiers = () => hamSum(s => (s.train || []).length) + garrisons() + state.train.length + agg().away + (state.hero && state.hero.mission ? count(state.hero.mission.escort || {}) : 0);   // a mission's escort still eats
    /* ================= the battle model, in plain words (every fight in the game goes through battle()) =================
       ATTACK   = sum of the attackers' attack values, split into an infantry part and a cavalry part,
                  x the attacker's bonuses: smithy (+3 % a level), research "blades" (+4 % a level), the tribe's war totem,
                  the war horn (+20 %, one attack), the hero when he leads (Velitel skill + weapon + banner, at most about +46 %).
       DEFENCE  = sum over the defenders of (defence against infantry x the infantry share of the attack
                  + defence against cavalry x the cavalry share), so the right defenders matter against the right attackers,
                  x the defender's bonuses: smithy, research "armour", the mountain watchtower (+4 % a level), the guard totem,
                  the hero where he stands (Ochránce skill + armour + shield, at most about +54 %),
                  + the militia of a walled place: 15 + 12 x wall + 4 x wall^2 (an empty village behind a good wall is not free;
                  a place with no wall at all has no militia),
                  and all of it x (1 + 5 % x wall level).
       RAMS     two rams knock one wall level out of the count for that fight, but never more than three quarters of the wall:
                  a castle always keeps a quarter of its levels however many rams come.
       RESULT   the attacker wins when ATTACK > DEFENCE. With r = weaker / stronger (0-1):
                  the winner loses the share r^1.5 of his men, the loser loses everything that fought
                  (4 : 1 -> 12 % losses, 2 : 1 -> 35 %, 5 : 4 -> 72 %, an even fight is a bloodbath for both).
                  Ships lose half that share; the hero's helmet takes up to 14 % off the losses of a party he leads.
                  Your own beaten garrison scatters: at most half of it falls (botRaids).
       AFTER    a beaten camp is held by a fifth of its garrison and is back in full after 3 x its `regen`; a neighbour you
                  plundered is at 30 % and back in two hours. A HELD-OFF attack still costs the defender the share r^1.5 of his
                  men for a while (dentAdd): a second wave finds a thinner garrison.
       FORECAST forecast() runs the same battle() with the garrison as it will stand when the party ARRIVES, so what the attack
                  panel promises is what happens, unless another fight at that place comes in between. Without fresh scouting
                  (or a recent visit) the panel shows no numbers at all: scouts are what turns a guess into a forecast.
       NEIGHBOURS grow with the age of the world (botNow): strength s = 0.5 + base x 0.35 + rate x (0.9 x sqrt(hours) + hours / 400),
                  garrison ~ s^1.6, wall = 0.6 x s but at most 30 (like your own castle), a raid brings 35 % of the garrison.
       FAR LANDS  camps and strongholds outside the home region grow too: garrison and stock x (1 + 0.04 x days^0.9), see place(). ---- */
    const arms = () => 1 + .03 * state.lv.smithy;
    const attB = () => arms() * tech('r_blades') * totem('war'), defB = () => arms() * tech('r_armour') * (1 + .04 * state.lv.mtower) * totem('guard');   // the watchtower in the mountains warns the whole realm
    function attackOf(army, bonus = 1) {
      let inf = 0, cav = 0, rams = 0;
      for (const u of Object.keys(army)) { const U = D.UNITS[u], n = army[u] || 0; if (!U) continue; if (U.kind === 'cav') cav += n * U.att; else inf += n * U.att; if (U.ram) rams += n; }
      return { inf: inf * bonus, cav: cav * bonus, total: (inf + cav) * bonus, rams };
    }
    const militia = w => w > 0 ? 15 + 12 * w + 4 * w * w : 0;   // the men a wall puts up by itself
    function defenceOf(army, wall, attack, bonus = 1) {
      const share = attack.total > 0 ? attack.inf / attack.total : .5;
      let d = 0;
      for (const u of Object.keys(army)) { const U = D.UNITS[u], n = army[u] || 0; if (U) d += n * (U.dInf * share + U.dCav * (1 - share)); }
      const wallLeft = Math.max(0, wall - Math.min(Math.ceil(wall * .75), Math.floor(attack.rams / 2)));   // two rams cancel one wall level, at most three quarters of the wall
      return (d * bonus + militia(wallLeft)) * (1 + .05 * wallLeft);   // no wall, no militia: an open camp is held only by the men standing in it
    }
    /* returns who wins and what share of each side falls; the loser loses everything */
    function battle(attackers, defenders, wall, attBonus = 1, defBonus = 1) {
      const a = attackOf(attackers, attBonus), dv = defenceOf(defenders, wall, a, defBonus), win = a.total > dv;
      const r = win ? dv / a.total : a.total / dv;
      return { win, attack: Math.round(a.total), defence: Math.round(dv), attLoss: win ? Math.pow(r, 1.5) : 1, defLoss: win ? 1 : Math.pow(r, 1.5) };
    }
    const powerOf = army => Math.round(attackOf(army, attB()).total);
    /* ================= the hero =================
       One hero for the whole realm; every number is in D.HERO and D.GEAR (data.js). He lives in one settlement (`at`): only
       there he adds to the defence and to the output, and only from there he leads raids. He is busy while he leads a raid,
       travels, is on a mission or at an event, and rests after a lost raid or a failed mission.
       state.hero: { cls, lv, xp, pts, skills: { war, guard, econ, quarter, path, luck }, gear: { slot: quality }, bag: [{ slot, tier }],
         hurtUntil, lead, at, mission: { type, diff, startAt, endAt, p, from, escort, gain } | null, board: { until, list },
         busyUntil (an event attempt), st: { n, at } (stamina), ev: { k, score, tries, base, marks } (the running event) } */
    const HR = D.HERO, SKILLS = Object.keys(HR.skills), SLOTS = Object.keys(D.GEAR);
    let heroRef = null;
    const H = () => {
      if (state.hero && state.hero === heroRef) return heroRef;
      const h = state.hero || (state.hero = { cls: 'knight', lv: 1, xp: 0, pts: 0, skills: {}, gear: {}, bag: [], hurtUntil: 0, lead: true, v: 2 });
      if (!h.skills) h.skills = {}; if (!h.gear) h.gear = {}; if (!Array.isArray(h.bag)) h.bag = []; if (!Number.isFinite(h.hurtUntil)) h.hurtUntil = 0;
      for (const k of Object.keys(h.skills)) if (!HR.skills[k]) delete h.skills[k];
      for (const k of SKILLS) if (!Number.isFinite(h.skills[k])) h.skills[k] = 0;
      if (h.v !== 2) { for (const k of SKILLS) { h.pts += h.skills[k]; h.skills[k] = 0; } h.v = 2; h.moved = 1; }   // a hero from before the six skills: his points come back to be spent under the new rules
      for (const k of Object.keys(h.gear)) if (!D.GEAR[k] || !(h.gear[k] >= 1 && h.gear[k] <= 3)) delete h.gear[k];
      h.bag = h.bag.filter(it => it && D.GEAR[it.slot] && it.tier >= 1 && it.tier <= 3);
      if (!(h.lv >= 1)) h.lv = 1; h.lv = Math.min(HR.max, Math.floor(h.lv)); if (!(h.xp >= 0)) h.xp = 0;
      while (h.lv < HR.max && h.xp >= heroNeed(h.lv)) { h.xp -= heroNeed(h.lv); h.lv++; h.pts++; }   // experience kept from the older, steeper curve
      return heroRef = h;
    };
    const skillAt = (k, n) => HR.skills[k] * (Math.min(n, HR.skillFull) + Math.max(0, n - HR.skillFull) / 2);   // diminishing returns: the upper levels give half
    const skillVal = k => skillAt(k, H().skills[k]);
    const gearSum = stat => { const g = H().gear; let v = 0; for (const sl of SLOTS) if (g[sl] && D.GEAR[sl].stat === stat) v += D.GEAR[sl].v[g[sl] - 1]; return v; };
    const gearPts = () => { const g = H().gear; let n = 0; for (const sl of SLOTS) n += g[sl] || 0; return n; };
    const heroAt = () => { const h = H(); return hasPlace(h.at || 'home') ? h.at || 'home' : 'home'; };   // the settlement the hero lives in
    const heroBusy = (t = now()) => { const h = H(); return h.mission ? 'mission' : (h.busyUntil || 0) > t ? 'event' : agg().hero ? 'raid' : shifts().some(x => x.hero) ? 'travel' : null; };
    const heroAway = () => !!heroBusy();
    const heroFit = (t = now()) => H().hurtUntil <= t;
    const heroAtt = () => 1 + skillVal('war') + gearSum('att');
    const heroDef = (p = 'home') => heroFit() && !heroAway() && heroAt() === p ? 1 + skillVal('guard') + gearSum('def') : 1;   // he guards only where he is
    const heroSave = () => gearSum('save'), heroSpeed = () => 1 + skillVal('path') + gearSum('speed'), heroCarry = () => 1 + skillVal('quarter') + gearSum('loot'), heroLuck = () => skillVal('luck') + gearSum('luck');
    const heroLeads = from => H().lead && heroFit() && !heroAway() && heroAt() === from;
    const heroNeed = lv => Math.max(5, Math.round((HR.need.a * Math.pow(lv, HR.need.pow) + HR.need.b * lv) / 5) * 5);
    const heroPower = () => { const P = HR.power, h = H(); return Math.round(P.base + P.level * h.lv + P.gear * gearPts() + P.skill * SKILLS.reduce((a, k) => a + h.skills[k], 0)); };
    /* experience from anywhere; returns what was really added (the ring adds its share). Levels gained are told once, as one
       "heroUp" note, however many came at a time. */
    function heroXp(n, at) {
      const h = H(); if (h.lv >= HR.max) return 0;
      n = Math.max(1, Math.round(n * (1 + gearSum('luck'))));
      const from = h.lv; h.xp += n; stat('heroXp', n);
      while (h.lv < HR.max && h.xp >= heroNeed(h.lv)) { h.xp -= heroNeed(h.lv); h.lv++; h.pts++; }
      if (h.lv >= HR.max) h.xp = 0;
      if (h.lv > from) { const up = news.find(x => x.kind === 'heroUp'); if (up) { up.to = h.lv; up.pts += h.lv - from; } else if (news.length < 200) news.push({ kind: 'heroUp', at: at || now(), from, to: h.lv, pts: h.lv - from }); }
      return n;
    }
    const xpNote = (n, why, at) => { const got = heroXp(n, at); if (got && news.length < 200) news.push({ kind: 'xp', n: got, why, at: at || now() }); return got; };   // experience earned away from any report: a short note
    const builtXp = (level, p, at) => heroXp((HR.xp.build[0] + Math.pow(level, HR.xp.build[1])) * (heroAt() === p ? 1 + HR.xp.here : 1), at);
    /* a piece of gear found somewhere: q (0-1) says how good the source is; luck shifts the odds towards the better qualities */
    function gearRoll(q, min = 1) {
      const L = 1 + heroLuck(), r = Math.random(), p3 = Math.min(.5, q * .25 * L), p2 = Math.min(.8, (.15 + q * .5) * L);
      return { slot: SLOTS[Math.floor(Math.random() * SLOTS.length)], tier: Math.max(min, r < p3 ? 3 : r < p3 + p2 ? 2 : 1) };
    }
    /* into the chest; with the chest full the piece is sold on the spot (the silver goes to the hero's settlement) */
    function addGear(it, p) {
      const h = H(); stat('gear');
      if (h.bag.length >= HR.bag) { it.sold = HR.sell[it.tier - 1]; give({ silver: it.sold }, hasPlace(p) ? p : heroAt()); return it; }
      h.bag.push({ slot: it.slot, tier: it.tier, n: 1 }); return it;   // n: not looked at yet
    }
    /* what a mission / an event hands out: resources into a settlement, dukáty, an item, a piece of gear of a given quality */
    function grant(r, why, x, p) {
      const out = {}, res = {}; let any = false;
      for (const k of D.RES) if (r[k] > 0) { res[k] = r[k]; any = true; }
      if (any) { give(res, p); out.res = res; }
      if (r.duc) { ducat(r.duc, why, x); out.duc = r.duc; }
      if (r.item && D.ITEMS[r.item]) { addItem(r.item); out.item = r.item; }
      if (r.gear) out.gear = addGear({ slot: SLOTS[Math.floor(Math.random() * SLOTS.length)], tier: r.gear }, p);
      return out;
    }
    /* ---- missions ---- */
    const MI = HR.mission;
    const diffOf = (type, diff) => MI.types[type].rare ? MI.dragon : MI.diff[diff];
    function missionOdds(type, diff) {
      const T = MI.types[type], h = H(), parts = { base: diffOf(type, diff).base, level: h.lv * MI.per.level, gear: gearPts() * MI.per.gear, skill: h.skills[T.skill] * MI.per.skill };
      return { p: Math.max(MI.min, Math.min(MI.max, parts.base + parts.level + parts.gear + parts.skill)), parts, skill: T.skill, max: MI.max };
    }
    function missionGain(type, diff) {
      const T = MI.types[type], Df = diffOf(type, diff), rr = realmRate(), sum = Math.max(3 * E.pack.floor, rr.wood + rr.stone + rr.silver) * Df.hours * (T.hours || 1), res = {};
      for (const k of Object.keys(T.res)) res[k] = Math.max(10, Math.round(sum * T.res[k] / 10) * 10);
      const xp = Df.xp * (T.xp || 1) * (1 + MI.xpLv * H().lv);
      return { res, xp, xpShown: Math.round(xp * (1 + gearSum('luck'))), gear: Math.min(1, Df.gear * (T.gear || 1) * (1 + heroLuck())), duc: Math.min(1, E.find.mission * Df.duc * (T.duc || 1)), ducN: Df.ducN || E.find.missionDuc,
        pack: Math.min(1, Df.pack[0] * (T.pack || 1)), packSize: Df.pack[1], secs: Df.secs, rest: Df.rest, escort: T.escort ? T.escort[diff] : 0 };
    }
    function dealMissions() {
      const types = Object.keys(MI.types).filter(k => !MI.types[k].rare), list = [];
      for (const d of [0, Math.random() < .5 ? 0 : 1, 1, 2].slice(0, MI.board)) list.push({ type: types.splice(Math.floor(Math.random() * types.length), 1)[0], diff: d });
      if (H().lv >= MI.dragon.level && Math.random() < MI.dragon.chance) list[list.length - 1] = { type: 'dragon', diff: 2 };   // the dragon is rare and takes the long slot
      return list;
    }
    function missionBoard(time = now()) {
      const h = H();
      if (!h.board || !Array.isArray(h.board.list) || h.board.until <= time) h.board = { until: time + MI.refresh * 1000, list: dealMissions() };
      return h.board;
    }
    const ESCORT = ['spear', 'sword', 'axe', 'archer', 'lcav', 'hcav'];   // who rides along, the plainest soldiers first
    function escortPick(from, n) { const A = armyOf(from), out = {}; let left = n; for (const u of ESCORT) { const k = Math.min(left, A[u] || 0); if (k > 0) { out[u] = k; left -= k; } } return left > 0 ? null : out; }
    function missionCheck(i) {
      const it = missionBoard().list[i];
      if (!it) return { ok: false, why: 'pickSome' };
      const g = missionGain(it.type, it.diff), odds = missionOdds(it.type, it.diff), from = heroAt(), escort = g.escort ? escortPick(from, g.escort) : {};
      const base = { type: it.type, diff: it.diff, gain: g, odds, from };
      if (it.taken) return Object.assign(base, { ok: false, why: 'pickSome' });
      if (heroBusy()) return Object.assign(base, { ok: false, why: 'heroBusy' });
      if (!heroFit()) return Object.assign(base, { ok: false, why: 'heroResting' });
      if (!escort) return Object.assign(base, { ok: false, why: 'needEscort', n: g.escort });
      return Object.assign(base, { ok: true, escort });
    }
    function missionStep(time) {
      const h = H(), m = h.mission; if (!m || m.endAt > time) return;
      const at = m.endAt, T = MI.types[m.type] || MI.types.hunt, g = m.gain, win = Math.random() < m.p, f = win ? 1 : MI.fail, p = hasPlace(m.from) ? m.from : 'home', A = armyOf(p);
      const r = { kind: 'mission', at, type: m.type, diff: m.diff, win, place: p, res: {}, lost: {} };
      for (const k of Object.keys(g.res)) r.res[k] = Math.round(g.res[k] * f);
      give(r.res, p);
      h.mission = null;
      r.xp = heroXp(g.xp * f, at);
      for (const u of Object.keys(m.escort || {})) { const dead = win ? 0 : Math.round(m.escort[u] * MI.failEscort); if (dead) r.lost[u] = dead; A[u] += m.escort[u] - dead; }
      if (win) {
        if (Math.random() < g.gear) r.gear = addGear(gearRoll(T.rare ? .9 : [.05, .2, .45][m.diff] + h.lv / 200, T.rare ? MI.dragon.gearMin : 1), p);
        if (Math.random() < g.duc) { r.duc = g.ducN[0] + Math.floor(Math.random() * (g.ducN[1] - g.ducN[0] + 1)); ducat(r.duc, 'mission', m.type); }
        if (Math.random() < g.pack) { r.pack = 'p_' + (T.rare ? 'all' : D.RES[Math.floor(Math.random() * 3)]) + '_' + g.packSize; addItem(r.pack); }
        mark('missionWon'); stat('missionsWon');
      } else { h.hurtUntil = Math.max(h.hurtUntil || 0, at + g.rest * 1000); r.restUntil = h.hurtUntil; }
      rev++; tell(r);
    }
    /* ---- hero events: a rotating contest of the heroes of the whole neighbourhood ---- */
    const EV = HR.event;
    const evAt = (t = now()) => { const k = Math.floor((t - EV.epoch) / (EV.len * 1000)), n = EV.list.length; return { k, id: EV.list[((k % n) + n) % n], start: EV.epoch + k * EV.len * 1000, end: EV.epoch + (k + 1) * EV.len * 1000 }; };
    const evOf = k => evAt(EV.epoch + k * EV.len * 1000 + 1);
    const rnd01 = (a, b) => { let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); x ^= x >>> 16; return (x >>> 0) / 4294967296; };   // the same number for the same event and neighbour, every time
    /* the neighbours' scores at a moment of an event: each has a hero whose level grows with the age of the world and who makes
       a steady number of attempts an hour, so the table fills up over the two days. Replace this list with real players later. */
    function evBots(ev, t) {
      const e = Math.max(0, Math.min(t, ev.end) - ev.start) / 3600000, age = Math.max(0, (ev.start - state.created) / 3600000), P = HR.power, B = EV.bots, out = [];
      D.BOTS.forEach((b, i) => {
        if (gone(b.id) || b.far) return;   // the lords of the far lands keep to themselves: the table stays the home valley's
        const r1 = rnd01(ev.k, i + 1), r2 = rnd01(ev.k + 101, i + 1), r3 = rnd01(ev.k + 202, i + 1);
        const lv = Math.max(1, Math.min(HR.max, Math.round((b.base * B.lv[0] + b.rate * B.lv[1] * Math.sqrt(age)) * (.8 + .4 * r1))));
        const power = P.base + P.level * lv + P.gear * Math.min(24, Math.round(lv / 4)) + P.skill * (lv - 1), tries = Math.floor((B.tries[0] + (B.tries[1] - B.tries[0]) * r2) * e + r3);
        out.push({ id: b.id, lv, score: Math.round(tries * power * (.95 + .1 * r3)) });
      });
      return out;
    }
    const evRank = (ev, t, mine) => { const rows = evBots(ev, t); rows.push({ id: 'me', me: true, lv: H().lv, score: mine }); rows.sort((a, b) => b.score - a.score || (a.me ? -1 : 1)); return rows; };
    function stamina(t = now()) {
      const h = H(), st = h.st || (h.st = { n: EV.stamina, at: t }), got = Math.floor((t - st.at) / (EV.regen * 1000));
      if (st.n >= EV.stamina) st.at = t; else if (got > 0) { st.n = Math.min(EV.stamina, st.n + got); st.at = st.n >= EV.stamina ? t : st.at + got * EV.regen * 1000; }
      return st;
    }
    /* an event that ended while the hero had points in it: the final table, the reward for the place, a message */
    function evSettle(time) {
      const h = H(), e = h.ev; if (!e || e.k >= evAt(time).k) return;
      h.ev = null;
      if (!(e.score > 0)) return;
      const ev = evOf(e.k), rows = evRank(ev, ev.end, e.score), place = rows.findIndex(r => r.me) + 1, P = EV.places.find(x => place <= x[0]) || EV.places[EV.places.length - 1];
      tell({ kind: 'heroEvent', at: ev.end, ev: ev.id, place, of: rows.length, score: e.score, got: grant(P[1], 'hevent', ev.id, heroAt()), top: rows.slice(0, 3).map(r => ({ id: r.id, score: r.score })) });
      stat('events'); if (place <= 3) stat('eventTop');
    }
    const evBonus = id => skillVal(EV.skill[id]);
    function evCheck() {
      if (heroBusy()) return { ok: false, why: 'heroBusy' };
      if (!heroFit()) return { ok: false, why: 'heroResting' };
      if (stamina().n < 1) return { ok: false, why: 'noStamina' };
      return { ok: true };
    }
    function heroStep(time) { missionStep(time); evSettle(time); }
    const defenceAt = p => Math.round(defenceOf(armyOf(p), wallOf(p), { inf: 1, cav: 1, total: 2, rams: 0 }, defB() * heroDef(p)));
    const homeDefence = () => defenceAt(cur);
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
    /* Camps and strongholds OUTSIDE the home region grow with the age of the world (RULE.farGrow): garrison and stock both, so
       the far lands stay worth a march and a risk late in the game. The home region's camps stay as they are (the first days
       are tuned on them). Places are worked out once a day and remembered: thousands of parties ask for them. */
    const R0 = D.WORLD.regions[0], isFar = n => n.x < R0.x || n.x >= R0.x + R0.w || n.y < R0.y || n.y >= R0.y + R0.h;
    const farGrow = days => 1 + RULE.farGrow[0] * Math.pow(days, RULE.farGrow[1]);
    const grown = (p, days) => { if (!p || days < 1 || (p.kind !== 'camp' && p.kind !== 'fort') || !isFar(p)) return p; const g = farGrow(days), guard = {}, loot = {}; for (const u of Object.keys(p.guard || {})) guard[u] = Math.round(p.guard[u] * g); for (const k of Object.keys(p.loot || {})) loot[k] = Math.round(p.loot[k] * g); return Object.assign({}, p, { guard, loot, grown: g }); };
    const placeMemo = new Map(); let placeDay = -1;
    const place = id => {
      const day = Math.floor(Math.max(0, now() - state.created) / 86400000); if (day !== placeDay) { placeMemo.clear(); placeDay = day; }
      let p = placeMemo.get(id); if (p === undefined) { const f = farCamp(id); p = grown(f ? Object.assign({ secs: far(f) }, f) : place0(id), day); if (p && p.kind === 'camp' && p.loot) p = Object.assign({}, p, { loot: Object.fromEntries(Object.entries(p.loot).map(([k, v]) => [k, Math.round(v * LOOTX)])) }); placeMemo.set(id, p); } return p;
    };
    /* a neighbour at a given moment: strength grows with the age of the world; stock piles up between raids */
    function botNow(id, time = now()) {
      const b = botById(id), m = mem(id), hours = Math.max(0, (time - state.created) / 3600000);
      const s = .5 + b.base * .35 + b.rate * (.9 * Math.sqrt(hours) + hours / 400), level = Math.max(1, Math.min(30, Math.round(s)));   // neighbours start small, like you; the slow steady part keeps them growing in an old world
      const hurt = (m.raidedAt ? Math.max(.3, Math.min(1, (time - m.raidedAt) / (2 * 3600000))) : 1) * (1 - dentNow(m, time, 120));
      const guard = {}, mix = D.MOODS[b.mood];
      for (const u of Object.keys(mix)) guard[u] = Math.max(1, Math.round(mix[u] * Math.pow(s, 1.6) * 1.6 * hurt));
      const cap = 800 * Math.pow(s, 1.5), since = Math.max(0, (time - (m.raidedAt || state.created)) / 3600000);
      const stock = Math.min(cap, 150 * Math.pow(s, 1.6) * (m.raidedAt ? since : since + 1.5)), open = stock * (1 - Math.min(.4, .03 * s));
      const loot = { wood: Math.floor(open * .4), stone: Math.floor(open * .33), silver: Math.floor(open * .27) };
      return { level, points: Math.round(40 * s * s), guard, wall: Math.min(30, Math.floor(s * .6)), loot, shieldUntil: (m.raidedAt || 0) + 20 * 60000 };
    }
    const myPoints = () => Math.round(hamSum(s => 10 * Math.pow(s.lv, 1.5)) + D.ORDER.reduce((a, id) => a + 10 * Math.pow(state.lv[id], 1.5), 0) + soldiers() * 2);
    function ranking() {
      const rows = D.BOTS.filter(b => !gone(b.id)).map(b => ({ id: b.id, who: b.who, town: b.town, points: botNow(b.id).points }));
      rows.push({ id: 'me', me: true, points: myPoints() });
      return rows.sort((a, b) => b.points - a.points);
    }
    /* ---- raiders among the neighbours come for your stock now and then; each storehouse hides part of it ---- */
    const hamLoy = (h, time) => Math.min(100, (h.loy === undefined ? 100 : h.loy) + Math.max(0, (time - (h.loyAt || time)) / 3600000) * RULE.take.regen);
    const raidLead = (b, p) => { const o = posOf(p); return Math.min(30, Math.max(8, Math.hypot(b.x - o.x, b.y - o.y) * PACE * 3 / 60)) * 60000; };
    /* Which settlement the raid due at `at` goes for. Decided once, when the raiders set out, and remembered: the richest, the
       weakest and the nearest settlements draw them most. With it is decided whether a nobleman rides along (RULE.take). */
    const inReach = (b, p) => { const o = posOf(p); return Math.hypot(b.x - o.x, b.y - o.y) <= RULE.farRaid; };
    const rides = (b, m, at = now()) => !b.far || m.revenge || m.press || placesOf().some(p => p !== 'home' && inReach(b, p) && at - foundedAt(p) > RULE.calm);   // far neighbours leave a realm that is not near them alone (the home village is never their goal unless you plundered them; a new settlement is left in peace for its first hours)
    function raidTarget(b, m, at) {
      if (m.tgtAt === at && hasPlace(m.tgt)) return m.tgt;
      const T = RULE.take, tk = state.take && state.take.until > at && hams()[state.take.ham] ? state.take : null;
      let best = 'home', noble = false;
      if (tk && tk.bot === b.id) { best = tk.ham; noble = true; }   // he is already working on that village
      else {
        const calm = placesOf().filter(p => p === 'home' || at - foundedAt(p) > RULE.calm), nearHim = b.far ? calm.filter(p => p !== 'home' && inReach(b, p)) : calm, list = nearHim.length ? nearHim : calm;   // a far neighbour goes for what lies near him (in revenge: anywhere)
        if (b.far && list.length === 1) best = list[0];
        if (list.length > 1) {
          const rich = list.map(p => Math.max(0, D.RES.reduce((x, k) => x + Math.max(0, storeOf(p)[k] - hiddenOf(p)), 0))), def = list.map(p => defenceAt(p)), rm = Math.max(1, ...rich), dm = Math.max(1, ...def);
          const w = list.map((p, i) => { const o = posOf(p); return (.25 + rich[i] / rm) * (1.25 - def[i] / dm) / (1 + Math.hypot(b.x - o.x, b.y - o.y) / 1500); });
          let roll = Math.random() * w.reduce((x, y) => x + y, 0);
          for (let i = 0; i < list.length; i++) { roll -= w[i]; if (roll <= 0) { best = list[i]; break; } }
        }
        const h = hams()[best];
        if (h && T.on && !tk && at >= (state.takeRest || 0) && hamList().length >= T.keep && at - (h.at || 0) > T.age && botNow(b.id, at).level >= T.level && Math.random() < T.chance) noble = true;
      }
      if (noble) state.take = { bot: b.id, ham: best, until: at + 12 * 3600000 };
      m.tgt = best; m.tgtAt = at; m.tgtNoble = noble;
      return best;
    }
    /* a small village goes over to a neighbour: its stock and garrison are gone; whatever was on the way to it turns back */
    function loseHam(p, bot, at) {
      const h = hams()[p]; if (!h) return;
      delete hams()[p]; delete state.stores[p]; delete state.armies[p];
      for (const m of state.region.marches) if (m.from === p) delete m.from;   // its parties come home to the village
      const hero = H(); if (hero.at === p) { hero.at = 'home'; hero.hurtUntil = Math.max(hero.hurtUntil, at + HR.rest * 1000); }
      const bm = state.region.nodes[p]; if (bm) { bm.loy = 100; bm.loyAt = at; }   // a won-over neighbour's village is his again
      if (cur === p) focus('home');
      rev++; stat('hamsLost');
      tell({ kind: 'taken', at, ham: p, name: h.name, bot });
    }
    function botRaids(time) {
      let done = 0;
      for (const b of D.BOTS) {
        if (gone(b.id)) continue;
        const m = mem(b.id), seed = D.BOTS.indexOf(b), revenge = !!m.revenge, press = !!m.press;
        if (b.mood !== 'att' && !revenge && !press) continue;   // raiders by nature, anyone you plundered, or one who is after a village
        if (!rides(b, m)) { m.nextAttack = 0; continue; }   // nothing of yours near him: he does not even plan a ride (the plan starts when you come near)
        if (!m.nextAttack) m.nextAttack = b.far ? time + (3 + seed % 5) * 3600000 : state.created + (2.5 + seed * .9) * 3600000;   // a far neighbour notices you a few hours after you settle near him
        if (m.nextAttack > time) continue;
        const at = m.nextAttack, skip = () => { if (state.take && state.take.bot === b.id) state.take = null; m.tgtAt = 0; };
        m.nextAttack = Math.max(at, time - 3600000) + (6 + (seed * 7 % 5)) * 3600000;
        m.revenge = false; m.press = false;
        if (ally(b.id) || at < (state.truceUntil || 0)) { skip(); continue; }   // tribe mates do not raid you; a truce holds everyone off
        if (!revenge && !press && at - (state.lastRaidAt || 0) < 5 * 3600000) { skip(); continue; }   // the neighbours do not queue up: at most one ordinary raid in five hours
        if (state.lv.hall < 2 || done >= 2) { skip(); continue; }                     // beginner protection; never a pile of raids at once
        done++; state.lastRaidAt = at;
        const p = raidTarget(b, m, at), A = armyOf(p), R = storeOf(p), h = hams()[p], noble = !!(m.tgtNoble && h), bot = botNow(b.id, at), party = {};
        m.tgtAt = 0;
        for (const u of Object.keys(bot.guard)) party[u] = Math.max(1, Math.round(bot.guard[u] * .35));   // they send a raiding party, not everyone
        const fight = battle(party, A, wallOf(p), 1, defB() * heroDef(p)), r = { kind: 'defence', bot: b.id, place: p, revenge, win: !fight.win, attack: fight.attack, defence: fight.defence, lost: {}, loot: {} };
        if (h) r.name = h.name;
        for (const u of Object.keys(A)) { if (D.UNITS[u].ship) continue; const dead = Math.min(A[u], Math.round(A[u] * Math.min(.5, fight.defLoss))); if (dead) { r.lost[u] = dead; A[u] -= dead; } }   // beaten defenders scatter, at most half fall
        if (fight.win) {
          const safe = hiddenOf(p);
          let carry = 0; for (const u of Object.keys(party)) carry += Math.round(party[u] * (1 - fight.attLoss)) * D.UNITS[u].carry;
          const open = D.RES.map(k => Math.max(0, Math.min(R[k] - safe, R[k] * .2))), all = open.reduce((x, y) => x + y, 0) || 1, part = Math.min(1, carry / all);
          D.RES.forEach((k, i) => { r.loot[k] = Math.floor(open[i] * part); R[k] -= r.loot[k]; });
        }
        if (noble) {
          const T = RULE.take;
          if (fight.win) {   // his nobleman talks the village round a little more each time
            const drop = T.drop[0] + Math.floor(Math.random() * (T.drop[1] - T.drop[0] + 1)), loy = Math.max(0, Math.round(hamLoy(h, at) - drop));
            h.loy = loy; h.loyAt = at; r.noble = { drop, loy };
            if (loy <= 0 && hamList().length >= T.keep) { r.taken = true; state.take = null; state.takeRest = at + T.rest; }
            else { m.press = true; m.nextAttack = at + (T.again[0] + Math.random() * (T.again[1] - T.again[0])) * 3600000; state.take = { bot: b.id, ham: p, until: m.nextAttack + 3600000 }; }
          } else { r.nobleOff = true; state.take = null; state.takeRest = at + T.rest; }   // held off: he gives the village up
        }
        if (r.win && heroDef(p) > 1) r.heroXp = heroXp(HR.xp.defend[0] + HR.xp.defend[1] * Math.sqrt(fight.attack), at);   // he stood on the wall
        stat(r.win ? 'defended' : 'plundered'); if (r.win) { r.duc = E.defence; ducat(r.duc, 'defence', b.id); } r.at = at; tell(r);
        if (r.taken) loseHam(p, b.id, at);
      }
    }
    const mem = id => state.region.nodes[id] || (state.region.nodes[id] = {});
    /* a held-off attack still costs the defenders men: the share that fell (`dent.f`) is missing right after the fight and is
       back after `mins` minutes */
    const dentNow = (m, time, mins) => m && m.dent ? m.dent.f * Math.max(0, 1 - (time - m.dent.at) / (mins * 60000)) : 0;
    const dentAdd = (m, time, mins, f) => { m.dent = { at: time, f: Math.min(.9, 1 - (1 - dentNow(m, time, mins)) * (1 - f)) }; };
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
      const all = noArmy(); for (const p in state.armies) for (const u of UKEYS) if (!D.UNITS[u].ship) all[u] += state.armies[p][u] || 0;
      const fight = battle(party, all, n.wall, 1, defB() * heroDef(heroAt()));   // the soldiers of every settlement ride out to hold the walls
      if (fight.win) { const m = mem(n.id); m.held = false; m.lostTo = b.id; }
      if (!fight.win) ducat(E.siege, 'siege', n.id);
      tell({ kind: 'siege', at: time, node: n.id, bot: b.id, win: !fight.win, duc: fight.win ? 0 : E.siege, attack: fight.attack, defence: fight.defence, lost: {}, loot: {} });
    }
    /* A camp keeps gathering: its store fills by loot / regen every minute up to `loot`, and a raid takes only what the
       survivors can carry. Its garrison is weak right after a defeat (a fifth) and is back in full after three times `regen`,
       so a store that has just refilled is still thinly held. */
    const stockNow = (n, m, time) => { const s = {}, mins = m.stockAt === undefined ? 0 : Math.max(0, (time - m.stockAt) / 60000); for (const k of Object.keys(n.loot || {})) s[k] = m.stockAt === undefined ? n.loot[k] : Math.min(n.loot[k], ((m.stock || {})[k] || 0) + n.loot[k] / n.regen * mins); return s; };
    function campNow(id, time = now()) {
      if (botById(id)) { const b = botNow(id, time); return { guard: b.guard, loot: b.loot, full: true, fullAt: 0, wall: b.wall }; }
      const n = place(id), m = mem(id), f = m.beatAt ? Math.min(1, (time - m.beatAt) / (3 * n.regen * 60000)) : 1;
      const guard = {}, loot = {}, rate = {}, own = n.kind === 'fort' ? fortOwner(id, time) : null, more = own && own !== 'me' ? 1.15 + .06 * botNow(own, time).level : 1;   // a neighbour's garrison is stronger
      for (const u of Object.keys(n.guard)) { const g = Math.max(f < 1 && n.kind === 'camp' ? 0 : 1, Math.round(n.guard[u] * Math.max(.2, f) * more * (1 - dentNow(m, time, n.regen)))); if (g) guard[u] = g; }   // a beaten camp of two or three men stands empty for a while: the first camps by the village can be gone back to without a loss
      const stock = stockNow(n, m, time); let full = true;
      for (const k of Object.keys(stock)) { loot[k] = Math.floor(stock[k]); rate[k] = Math.round(n.loot[k] / n.regen * 60); if (stock[k] < n.loot[k]) full = false; }
      return { guard, loot, stock, rate, full };
    }
    /* how strong a camp looks from outside, 1-5 (its full garrison behind its wall); the exact garrison stays a scout's job */
    const inSight = n => !!n && n.kind === 'camp' && !n.sea && placesOf().some(p => { const o = posOf(p); return Math.hypot(n.x - o.x, n.y - o.y) <= RULE.sight; });   // watched from one of your settlements
    const mightOf = n => { const d = defenceOf(n.guard, n.wall, { inf: 1, cav: 1, total: 2, rams: 0 }); return d < 250 ? 1 : d < 1200 ? 2 : d < 5000 ? 3 : d < 20000 ? 4 : 5; };
    const movers = (id, sent) => { const all = Object.keys(sent).filter(u => sent[u] > 0), ships = all.filter(u => D.UNITS[u].ship); return place(id).sea && ships.length ? ships : all; };   // across the sea the soldiers ride: only the ships set the pace
    const fleet = sent => { let hold = 0, men = 0; for (const u of Object.keys(sent)) { const U = D.UNITS[u], k = sent[u] || 0; if (!U) continue; if (U.ship) hold += k * U.hold; else men += k; } return { hold, men }; };
    const wayBonus = sea => (sea ? 1 + .05 * state.lv.pyard : 1 + .03 * state.lv.dferry) * tech('r_boots');   // a better shipyard sails faster, the ferry and good boots march faster
    const baseSecs = (id, from) => { if (!from || from === 'home') return place(id).secs; const n = place(id), o = posOf(from); return Math.max(40, Math.round(Math.hypot(n.x - o.x, n.y - o.y) * PACE)); };   // infantry's marching time from a settlement
    const travelSecs = (id, sent, from, hero) => Math.max(5, Math.round(baseSecs(id, from) * Math.max(.4, ...movers(id, sent).map(u => D.SPEED[u])) / wayBonus(place(id).sea) / (hero ? heroSpeed() : 1)));   // a party the hero leads moves faster (his horse, the Stopař skill)
    const paceOf = (id, sent) => movers(id, sent).reduce((slow, u) => !slow || D.SPEED[u] > D.SPEED[slow] ? u : slow, null);   // the unit everyone waits for
    const carryOf = (sent, hero) => { let c = 0; for (const u of Object.keys(sent)) if (D.UNITS[u]) c += (sent[u] || 0) * D.UNITS[u].carry; return Math.floor(c * tech('r_carts') * (hero ? heroCarry() : 1)); };
    const partyMax = () => Math.min(PARTY_CAP, 100 + 100 * state.lv.hall);   // never the bottleneck of farming: soldiers and food are
    function forecast(id, sent, from = cur) {
      const lead = heroLeads(from), at = now() + travelSecs(id, sent, from, lead) * 1000;   // counted for the moment the party gets there: a beaten garrison is partly back by then
      const n = place(id), here = campNow(id, at), b = battle(sent, here.guard, here.wall !== undefined ? here.wall : n.wall, attB() * (state.horn ? 1.2 : 1) * (lead ? heroAtt() : 1));
      if (lead) b.attLoss *= 1 - heroSave();
      return Object.assign(b, { label: !b.win ? 'f_bad' : b.attLoss < .12 ? 'f_sure' : b.attLoss < .4 ? 'f_good' : 'f_even' });
    }
    /* ---- the raid helper: two saved parties, sent again and again; what they bring is kept as a rolling summary ---- */
    const farm = () => { const f = state.farm || (state.farm = { A: { spear: 10 }, B: { lcav: 10 } }); if (!f.A) f.A = {}; if (!f.B) f.B = {}; if (!f.C) f.C = {}; return f; };   // C is the third party Královská přízeň adds
    /* the party a saved template makes for a place: over the sea it takes along the ships it needs (the biggest first) */
    function farmParty(id, k, from = 'home') {
      const n = place(id), tp = farm()[k] || {}, p = {}, army = armyOf(from);
      for (const u of Object.keys(tp)) { const U = D.UNITS[u]; if (U && tp[u] > 0 && !U.ship && !U.noble) p[u] = Math.floor(tp[u]); }
      if (n && n.sea) { let need = fleet(p).men; for (const u of Object.keys(D.UNITS).filter(x => D.UNITS[x].ship).sort((x, y) => D.UNITS[y].hold - D.UNITS[x].hold)) { const k2 = Math.min(army[u], Math.ceil(Math.max(0, need) / D.UNITS[u].hold)); if (k2 > 0) { p[u] = k2; need -= k2 * D.UNITS[u].hold; } } }
      return p;
    }
    function farmCheck(id, k, from = 'home') {
      if (!hasPlace(from)) return { ok: false, why: 'pickSome' };
      if (k === 'C' && !vip()) return { ok: false, why: 'needVip' };
      const p = farmParty(id, k, from), army = armyOf(from);
      if (attackOf(p).total <= 0) return { ok: false, why: 'tplEmpty', k };
      if (state.region.marches.length >= partyMax()) return { ok: false, why: 'tooMany', n: state.region.marches.length, m: partyMax() };
      if (Object.keys(p).some(u => !D.UNITS[u].ship && army[u] < p[u])) return { ok: false, why: 'tplLack', k };
      return prep(id, p, 'raid', from);
    }
    function farmNote(r, at) {
      const L = state.farmLog || (state.farmLog = []), t0 = Math.floor(at / FARM_BUCKET) * FARM_BUCKET;
      let b = null; for (let i = L.length - 1; i >= 0 && L[i].t >= t0; i--) if (L[i].t === t0) { b = L[i]; break; }
      if (!b) { b = { t: t0, n: 0, w: 0, wood: 0, stone: 0, silver: 0, d: 0 }; L.push(b); if (L.length > 1 && L[L.length - 2].t > t0) L.sort((x, y) => x.t - y.t); }
      b.n++; if (r.win) b.w++; for (const k of Object.keys(r.loot)) b[k] += r.loot[k]; for (const u of Object.keys(r.lost)) b.d += r.lost[u];
      while (L.length && L[0].t < at - 86400000) L.shift();
    }
    /* everything that must hold before a party may leave; returns the party as it will really march */
    function prep(id, sent, kind, from = cur) {
      const n = place(id), party = {}, army = armyOf(from);
      if (!n || n.kind === 'site' || !hasPlace(from)) return { ok: false, why: 'pickSome' };
      if (n.sea && state.lv.pyard < 1 && !hamLv('hport')) return { ok: false, why: 'needShips' };   // ships come from the shipyard or from a village's small harbour
      if (state.region.marches.length >= partyMax()) return { ok: false, why: 'tooMany', n: state.region.marches.length, m: partyMax() };
      for (const u of Object.keys(D.UNITS)) { const k = Math.max(0, Math.min(army[u], Math.floor(sent[u] || 0))); if (k) party[u] = k; }
      if (kind === 'scout') { if (!party.scout) return { ok: false, why: 'needScout' }; for (const u of Object.keys(party)) if (u !== 'scout') delete party[u]; }
      if (gone(id)) return { ok: false, why: 'pickSome' };
      if (n.kind !== 'bot' || kind === 'scout') delete party.noble;   // noblemen only ride against a neighbour's village
      if (party.noble && hamCount() >= hamMax()) return { ok: false, why: 'hamLimit' };
      if (!n.sea) for (const u of Object.keys(party)) if (D.UNITS[u].ship) delete party[u];   // ships stay in the harbour unless the way leads over water
      if (kind !== 'scout' && n.sea) { const f = fleet(party); if (!f.hold) return { ok: false, why: from === 'port' ? 'needFleet' : 'needFleetHere' }; if (f.men > f.hold) return { ok: false, why: 'needHold' }; }
      if (kind !== 'scout' && attackOf(party).total <= 0) return { ok: false, why: 'pickSome' };
      if (kind !== 'scout' && n.kind === 'fort' && mem(id).held) return { ok: false, why: 'pickSome' };
      if (kind !== 'scout' && n.kind === 'bot' && botNow(id).shieldUntil > now()) return { ok: false, why: 'shield' };
      if (kind !== 'scout' && ally(id)) return { ok: false, why: 'allyNo' };
      return { ok: true, party };
    }
    /* the party leaves at `at`. Helper parties (quiet) go without the hero and the horn and report into the summary. */
    function dispatch(id, party, kind, at, quiet, tpl, from = 'home') {
      const lead = !quiet && kind !== 'scout' && heroLeads(from), t = travelSecs(id, party, from, lead) * 1000, march = { node: id, kind, sent: party, startAt: at, arriveAt: at + t, backAt: at + 2 * t }, army = armyOf(from);
      if (from !== 'home') march.from = from;   // where it left from and where it comes back to (the village when not said)
      for (const u of Object.keys(party)) army[u] -= party[u];
      if (quiet) { march.quiet = 1; if (tpl) march.tpl = tpl; }
      else if (kind !== 'scout') {
        if (lead) march.hero = true;   // the hero rides at the head, from the settlement he lives in
        if (state.horn) { march.bonus = 1.2; state.horn = false; }   // the war horn was sounded for this attack
      }
      state.region.marches.push(march); rev++;
      return march;
    }
    function arrive(m) {
      const n = place(m.node), r = { node: m.node, kind: m.kind, loot: {}, lost: {} };
      if (m.quiet) r.quiet = 1;
      if (n && !gone(m.node)) reach(n.x, n.y, m.arriveAt);   // a new region of the world reached
      if (!n || gone(m.node)) { m.left = Object.assign({}, m.sent); r.scout = true; }   // the village changed hands on the way: turn back
      else if (m.kind === 'scout') {   // scouts count the garrison and the stock, and at a camp also how fast the stock grows
        const here = campNow(m.node, m.arriveAt), sm = mem(m.node);
        sm.intelUntil = m.arriveAt + INTEL; m.left = Object.assign({}, m.sent); r.scout = true; r.guard = here.guard; r.wall = here.wall !== undefined ? here.wall : n.wall;
        if (n.kind === 'camp' || n.kind === 'bot') r.stock = here.loot;
        if (n.kind === 'camp') { r.rate = here.rate; sm.seen = { at: m.arriveAt, loot: here.loot }; sm.rated = 1; }
      } else {
        const here = campNow(m.node, m.arriveAt), b = battle(m.sent, here.guard, here.wall !== undefined ? here.wall : n.wall, attB() * (m.bonus || 1) * (m.hero ? heroAtt() : 1));
        if (m.hero) b.attLoss *= 1 - heroSave();   // the hero's helmet: fewer of his men fall
        let carry = 0, dead = 0; m.left = {};
        for (const u of Object.keys(m.sent)) { const d = Math.min(m.sent[u], Math.round(m.sent[u] * b.attLoss * (D.UNITS[u].ship ? .5 : 1))); if (d) { r.lost[u] = d; dead += d; } m.left[u] = m.sent[u] - d; carry += m.left[u] * D.UNITS[u].carry * tech('r_carts') * (m.hero ? heroCarry() : 1); }
        Object.assign(r, { win: b.win, attack: b.attack, defence: b.defence });
        if (m.hero) {   // the hero learns from the fight (more from a strong enemy, little from a walk-over); a lost one leaves a wound, a won one may yield a piece of gear
          const X = HR.xp, soft = b.win && b.defence * 4 < b.attack ? Math.max(.3, b.defence * 4 / b.attack) : 1;
          r.hero = { xp: heroXp(b.win ? (X.win[0] + X.win[1] * Math.sqrt(b.defence)) * soft : X.lose, m.arriveAt) };
          if (!b.win) { H().hurtUntil = m.arriveAt + HR.rest * 1000; r.hero.hurt = true; }
          else if (Math.random() < (n.kind === 'fort' ? HR.drop.fort : HR.drop.raid * soft) * (1 + heroLuck())) r.gear = addGear(gearRoll(Math.min(1, b.defence / 20000)), m.from || 'home');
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
            hams()[bot.id] = { id: bot.id, x: bot.x, y: bot.y, land: bot.land || D.HAM.lands[D.BOTS.indexOf(bot) % 3], name: bot.town, won: true, job: null, at: m.arriveAt,
              slots: [{ b: 'hhouses', lv: 2 }, { b: 'hfarm', lv: 2 }, { b: 'hstore', lv: 1 }].concat(Array(D.HAM.slots - 3).fill(null)) };
            if (state.tribe) state.tribe.members = state.tribe.members.filter(x => x !== bot.id);
            for (const f of FORTS) if (mem(f.id).lostTo === bot.id) mem(f.id).lostTo = null;
            r.conquered = true; stat('conquered'); first('conquer', m.arriveAt); r.xpMore = heroXp(HR.xp.conquer, m.arriveAt);
          }
        }
        if (b.win && n.kind === 'fort') { const fm = mem(m.node); fm.held = true; fm.heldAt = m.arriveAt; fm.lostTo = null; r.captured = true; first('fort', m.arriveAt); r.xpMore = heroXp(HR.xp.fort, m.arriveAt); }
        if (!b.win && b.defLoss > 0) dentAdd(mem(m.node), m.arriveAt, n.kind === 'bot' ? 120 : n.regen, b.defLoss);   // a failed attack thins the garrison for a while
        if (b.win) delete mem(m.node).dent;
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
        const back = new Set(home), again = [], caps = {};
        state.region.marches = state.region.marches.filter(m => !back.has(m)); rev++;
        for (const m of home) {
          const res = m.result; res.at = m.backAt;
          const o = m.from && hasPlace(m.from) ? m.from : 'home', A = armyOf(o), R = storeOf(o), cap = caps[o] || (caps[o] = capOf(o) * 1.5);   // survivors and loot return where the party left from
          for (const u of Object.keys(m.left)) (D.UNITS[u].ship && !isCoast(o) && state.towns.port ? armyOf('port') : A)[u] += m.left[u];
          for (const k of Object.keys(res.loot)) R[k] = Math.max(R[k], Math.min(cap, R[k] + res.loot[k]));
          if (o !== 'home') res.from = o;
          if (!res.scout) {
            stat('raids'); stat(res.win ? 'wins' : 'losses'); stat('loot', Object.values(res.loot).reduce((a, b) => a + b, 0)); if (res.captured) stat('forts');
            if (res.win && !m.quiet && Math.random() < .14 * (res.easy === undefined ? 1 : res.easy)) { res.item = Math.random() < .6 ? 'i_chest' : 'i_horn'; addItem(res.item); }
            if (res.win && (place(m.node) || {}).sea) stat('seaWins');
            if (res.win && !m.quiet) {   // a raid the player sent himself may turn up dukáty or a small package (a walk-over rarely does)
              const F = E.find, luck = res.easy === undefined ? 1 : res.easy;
              if (Math.random() < F.raid * luck) { res.duc = F.raidDuc[0] + Math.floor(Math.random() * (F.raidDuc[1] - F.raidDuc[0] + 1)); ducat(res.duc, 'raid', m.node); }
              if (Math.random() < F.raidPack * luck) { res.pack = 'p_' + D.RES[Math.floor(Math.random() * 3)] + '_s'; addItem(res.pack); }
            }
          }
          if (m.quiet && !res.scout) {   // helper parties go into the summary; only a defeat is told one by one
            farmNote(res, m.backAt);
            const cm = mem(m.node), hurt = !res.win || Object.keys(res.lost).length > 0;
            if (!res.win) tell(res);
            if (cm.rep) { if (hurt) { delete cm.rep; delete cm.auto; cm.repEnd = 'loss'; } else again.push([m.node, cm.rep, m.backAt, cm.repFrom || 'home']); }
          } else tell(res);
        }
        let more = false;
        for (const [id, k, at, from] of again) {
          const cm = mem(id), c = farmCheck(id, k, from);
          /* an automatic repeat also needs the favour, the switch, the home reserve and a fight nobody falls in */
          const safe = !cm.auto || (c.ok && vip(at) && auto().on && menAt(from) - partyMen(c.party) >= keepOf(from) && cleanWin(id, c.party, at));
          if (c.ok && safe) { dispatch(id, c.party, 'raid', at, true, k, from); more = true; }
          else { delete cm.rep; delete cm.repFrom; if (cm.auto) delete cm.auto; else cm.repEnd = c.why; }
        }
        if (!more) break;
      }
    }
    /* ---- attacks on the way to you: a neighbour's raid is seen coming some minutes ahead (the farther he lives, the sooner) ---- */
    function incoming(time = now()) {
      const out = []; let last = state.lastRaidAt || 0;
      const due = D.BOTS.filter(b => { const m = state.region.nodes[b.id]; return m && m.nextAttack && m.nextAttack - 30 * 60000 <= time && !gone(b.id) && (b.mood === 'att' || m.revenge || m.press) && rides(b, m); }).sort((x, y) => state.region.nodes[x.id].nextAttack - state.region.nodes[y.id].nextAttack);
      for (const b of due) {
        const m = state.region.nodes[b.id], at = m.nextAttack;
        if (ally(b.id) || at < (state.truceUntil || 0) || state.lv.hall < 2 || options.demo) continue;
        if (!m.revenge && !m.press) { if (at - last < 5 * 3600000) continue; last = at; }
        const target = raidTarget(b, m, at), lead = raidLead(b, target);
        if (at - lead > time) continue;   // not seen yet: the nearer he lives to his goal, the later the warning
        out.push({ kind: 'raid', bot: b.id, at, target, noble: !!m.tgtNoble, revenge: !!m.revenge, seenAt: at - lead });
      }
      const sp = state.siegePlan;
      if (sp && sp.node && sp.at >= (state.truceUntil || 0) && (state.region.nodes[sp.node] || {}).held) out.push({ kind: 'siege', bot: sp.bot, at: sp.at, target: sp.node, seenAt: sp.at - 20 * 60000 });
      return out.sort((x, y) => x.at - y.at);
    }
    const boostAt = (kind, at) => state.boost && state.boost.kind === kind && state.boost.until > at ? state.boost.mult : 1;   // an event's bonus still running at that moment
    /* what multiplies every settlement's output right now */
    const MAKERS = {}; for (const id of D.ORDER) if (D.BUILDINGS[id].makes) (MAKERS[townOf(id)] || (MAKERS[townOf(id)] = [])).push(id);
    function mults(at) {
      const m = { wood: 1, stone: 1, silver: 1 }, boost = boostAt('prod', at), tools = tech('r_tools');
      for (const n of FORTS) if ((state.region.nodes[n.id] || {}).held) for (const k of Object.keys(n.bonus)) m[k] *= 1 + n.bonus[k];   // strongholds you hold
      const favour = vip(at) ? 1 + E.vipProd : 1;
      for (const k of D.RES) m[k] *= tools * totem(k) * favour;
      return { m, boost, hero: heroAt(), econ: 1 + skillVal('econ') };   // the hero's Hospodář skill helps the one settlement he lives in
    }
    /* what one settlement makes in an hour: its own buildings; the people's tax is paid in the home village */
    function rateOf(p, lv, eff, folk, mu) {
      const rate = { wood: 0, stone: 0, silver: 0 }, h = hams()[p];
      if (h) { for (const x of h.slots) if (x && HB[x.b].makes) rate[HB[x.b].makes] += hamOut(x.b, x.lv) * eff * tbx(h, HB[x.b].makes); }   // the land it stands on helps
      else for (const id of MAKERS[p] || []) rate[D.BUILDINGS[id].makes] += output(id, lv[id]) * eff * (id === 'ptrade' ? 1 + .05 * lv.plight : 1);   // the lighthouse brings more merchant ships
      for (const k of D.RES) rate[k] *= mu.m[k] * (p === mu.hero ? mu.econ : 1);
      if (p === 'home') rate.silver += folk * (TAX + lv.tavern);
      for (const k of D.RES) rate[k] *= mu.boost;
      return rate;
    }
    /* people, food and hands are the realm's; `rate` and `cap` are those of one settlement (the one being looked at unless named) */
    function status(lv = state.lv, at = now(), p = cur) {
      const need = D.ORDER.reduce((a, id) => a + workers(id, lv[id]), 0), folk = Math.floor(state.people);
      const eff = need > 0 ? Math.min(1, folk / need) : 1;
      const food = feeds(lv), army = soldiers();
      return { need, eff, folk, place: p, rate: rateOf(p, lv, eff, folk, mults(at)), cap: capOf(p, lv), beds: beds(lv), food, mouths: folk + army, army,
        room: Math.max(0, Math.min(beds(lv), food - army)), levelCap: levelCap(lv.hall), growMs: GROW_MS / (1 + .15 * lv.vineyard) / boostAt('grow', at) };
    }
    const realmRate = () => { const s = status(), mu = mults(now()), r = { wood: 0, stone: 0, silver: 0 }; for (const p of placesOf()) { const x = rateOf(p, state.lv, s.eff, s.folk, mu); for (const k of D.RES) r[k] += x[k]; } return r; };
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
      if (id === 'hall' || id === 'store' || id === 'pware' || isTownHall(id)) rows.push({ key: 'storage', icon: 'wood', value: capOf(townOf(id), lv) });
      if (id === 'store' || id === 'pware') rows.push({ key: 'fx_hide', icon: 'stone', value: hiddenOf(townOf(id), lv) });
      if (id === 'hall' || id === 'store' || id === 'market' || id === 'ptrade' || id === 'pware' || id === 'dferry' || isTownHall(id)) rows.push({ key: 'fx_carts', icon: 'hammer', value: cartsOf(townOf(id), lv) });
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
      const s = status(state.lv, from), hours = (to - from) / 3600000, mu = mults(from); let made = 0;
      for (const p of placesOf()) {   // every settlement fills its own store
        const R = storeOf(p), r = p === s.place ? s.rate : rateOf(p, state.lv, s.eff, s.folk, mu), cap = p === s.place ? s.cap : capOf(p);
        for (const k of D.RES) { const v = Math.max(R[k], Math.min(cap, R[k] + r[k] * hours)); made += v - R[k]; R[k] = v; }
      }
      if (made > 0) stat('made', made);   // counted for the daily tasks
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
      for (let guard = 0; guard < 400; guard++) {   // every settlement builds on its own; what waits in its queue starts the moment the one before is done
        let town = null, job = null;
        for (const k of ['home'].concat(Object.keys(state.jobs))) { const j = k === 'home' ? state.job : state.jobs[k]; if (j && j.endAt <= time && (!job || j.endAt < job.endAt)) { town = k; job = j; } }
        if (!job) break;
        const at = Math.max(from, job.endAt);
        run(from, at); from = at;
        state.lv[job.id] = job.to; finished.push({ id: job.id, level: job.to, xp: builtXp(job.to, town, at) }); stat('built');
        if (town === 'home') state.job = null; else delete state.jobs[town];
        const q = queueOf(town).shift(); if (q) startJob(town, q.id, q.to, at, q.cost);
      }
      for (const cut of [state.boost ? state.boost.until : 0, state.vipUntil || 0].sort((a, b) => a - b)) if (cut > from && cut < time) { run(from, cut); from = cut; }   // an event's bonus or the favour ended in between
      if (state.vipUntil && state.vipUntil <= time && state.vipSaid !== state.vipUntil) { state.vipSaid = state.vipUntil; if (news.length < 200) news.push({ kind: 'vipEnd', at: state.vipUntil }); }
      if (state.study && state.study.endAt <= time) { state.tech[state.study.id] = state.study.to; finished.push({ id: state.study.id, level: state.study.to, xp: heroXp(HR.xp.study[0] + HR.xp.study[1] * state.study.to, state.study.endAt) }); state.study = null; stat('studied'); }
      run(from, time);
      state.at = time;
      eventStep(time);
      siegeStep(time);
      if (state.tribe && !options.demo) {   // tribe mates send a little help now and then
        if (!state.tribe.nextGift) state.tribe.nextGift = time + 4 * 3600000;
        if (state.tribe.nextGift <= time) { state.tribe.nextGift = time + (6 + Math.random() * 6) * 3600000; const who = state.tribe.members[Math.floor(Math.random() * state.tribe.members.length)], k = D.RES[Math.floor(Math.random() * 3)], n = Math.round(capOf('home') * .05 / 10) * 10; give({ [k]: n }, 'home'); tell({ kind: 'tribe', what: 'gift', who: [who], res: k, n }); }
      }
      while (state.train.length && state.train[0].endAt <= time) { const u = state.train.shift().type, p = townOf(D.UNITS[u].at); armyOf(hasPlace(p) ? p : 'home')[u]++; }   // a new soldier joins the garrison of the settlement that trained him
      for (const h of hamList()) {
        for (let guard = 0; guard < 40 && h.job && h.job.endAt <= time; guard++) {
          const j = h.job, x = h.slots[j.slot]; if (j.slot === WALL_SLOT) h.wall = Math.max(h.wall || 0, j.to); else if (x) x.lv = j.to; else h.slots[j.slot] = { b: j.b, lv: 1 }; finished.push({ id: j.b, level: j.to, ham: h.id, xp: builtXp(j.to, h.id, j.endAt) }); stat('built'); h.job = null;
          const q = hamQ(h).shift(); if (q) h.job = { slot: q.slot, b: q.b, to: q.to, startAt: j.endAt, endAt: j.endAt + hamSecs(q.b, q.to, h) * 1000, cost: q.cost };   // the next one in the village's queue
        }
        for (const x of h.slots) if (x && x.train) while (x.train.length && x.train[0].endAt <= time) armyOf(h.id)[x.train.shift().type]++;
      }
      for (let i = trips().length - 1; i >= 0; i--) {   // settlers who reached their spot found the village
        const tr = trips()[i]; if (tr.arriveAt > time) continue;
        if (tr.town) {   // a town's settlers: the town appears where they stopped, its hall at level 1, with a starter stock
          const k = tr.town, T = D.TOWNS[k]; trips().splice(i, 1); rev++;
          if (!T || state.towns[k]) continue;
          state.towns[k] = { at: tr.arriveAt, x: tr.x, y: tr.y }; state.lv[T.hall] = Math.max(1, state.lv[T.hall]); storeOf(k); armyOf(k);
          tell({ kind: 'town', town: k, at: tr.arriveAt }); reach(tr.x, tr.y, tr.arriveAt); xpNote(HR.xp.ham, 'town', tr.arriveAt);
          continue;
        }
        state.hamSeq = (state.hamSeq || 0) + 1;
        const id = 'v' + state.hamSeq, name = D.HAM.names[(state.hamSeq - 1) % D.HAM.names.length] + (state.hamSeq > D.HAM.names.length ? ' ' + Math.ceil(state.hamSeq / D.HAM.names.length) : '');
        hams()[id] = { id, x: tr.x, y: tr.y, land: tr.land, name, slots: Array(D.HAM.slots).fill(null), wall: 0, job: null, at: tr.arriveAt }; if (tr.tb) hams()[id].tb = tr.tb;
        trips().splice(i, 1); rev++; stat('founded'); tell({ kind: 'ham', what: 'founded', ham: id, name, at: tr.arriveAt }); first('ham', tr.arriveAt); reach(tr.x, tr.y, tr.arriveAt); xpNote(HR.xp.ham, 'ham', tr.arriveAt);
      }
      moveStep(time);
      heroStep(time);
      marchStep(time);
      botRaids(time);
      autoStep(time);
      quests(time);
      return finished;
    }
    /* may this building be ordered now? With a construction running it goes into the settlement's queue (`queue`), for the
       level after everything already ordered (`to`). */
    function check(id) {
      const p = townOf(id), job = jobOf(p), lv = planned(id), to = lv + 1;
      if (!unlocked(id)) return { ok: false, why: 'locked', n: (D.BUILDINGS[id].needHall || 0) + 1 };
      if (lv >= maxLevel(id)) return { ok: false, why: 'maxed' };
      if (job && queueOf(p).length >= queueMax() - 1) return queueFull();
      if (isTownHall(id) && to > state.lv.hall) return { ok: false, why: 'needHomeHall2' };
      if (id !== 'hall' && !isTownHall(id) && to > levelCap(hallOf(id))) return { ok: false, why: p === 'home' ? 'needHall' : 'needTownHall' };
      const c = cost(id, to), R = storeOf(p), cap = capOf(p);   // paid from the stock of the settlement it stands in
      if (Object.keys(c).some(k => c[k] > cap)) return { ok: false, why: p === 'home' ? 'needStore' : 'needStoreT' };
      if (Object.keys(c).some(k => R[k] < c[k])) return { ok: false, why: 'lacking', at: p, need: lackOf(R, c) };
      return { ok: true, to, queue: !!job };
    }
    link();
    if (options.demo) { for (const k of TOWN_KEYS) Object.assign(storeOf(k), state.stores.home); state.people = Math.max(state.people, status().need); }   // the showcase is fully staffed and stocked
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
      const s = status(), gain = {}, rr = E.gain ? realmRate() : null;
      for (const k of Object.keys(E.gain || {})) gain[k] = Math.max(100, Math.round(rr[k] * E.gain[k] / 10) * 10);
      const pay = {};
      if (E.offer) { const cap = s.cap; pay[state.event.from] = Math.round(cap * .1 / 10) * 10; gain[state.event.to] = Math.round(cap * .17 / 10) * 10; }
      return { id: E.id, until: state.event.until, gain, pay, bot: state.event.bot || null, people: E.people ? Math.min(E.people + state.lv.hall, Math.max(0, s.room - Math.floor(state.people))) : 0, boost: E.boost || null };
    }
    const dayOf = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };   // the player's own calendar day
    const dateOf = n => new Date(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100).getTime();
    /* what day `streak` of the daily reward gives: resources, dukáty, and on some days items and a package */
    function dailyGift(streak) {
      const cap = status().cap, share = D.DAILY[streak - 1], round = v => Math.max(100 + 50 * streak, Math.round(v / 10) * 10);   // never a trifle, even for a brand-new village
      const items = [{ 3: 'i_chest', 5: 'i_harvest', 6: 'i_drill', 7: 'i_builders' }[streak], streak === 7 ? 'i_truce' : null, E.dailyPack[streak]].filter(Boolean);
      return { reward: { wood: round(cap * share), stone: round(cap * share), silver: round(cap * share * .7) }, duc: E.daily[streak - 1], items };
    }
    /* `keep`: a day (or a few) was missed and the streak would start again; dukáty let the player carry on with it */
    function dailyInfo() {
      const today = dayOf(now()), last = state.daily.day, on = state.daily.streak % 7 + 1, streak = last === today ? state.daily.streak : last === dayOf(now() - 86400000) ? on : 1;
      const gap = last ? Math.round((dayStart(now()) - dateOf(last)) / 86400000) : 0, keep = gap >= 2 && gap - 1 <= E.streakDays && on > 1 ? Object.assign({ streak: on, price: E.streak }, dailyGift(on)) : null;
      return Object.assign({ available: last !== today && !options.demo, streak, keep }, dailyGift(streak));
    }
    const addItem = (id, n = 1) => { state.items[id] = (state.items[id] || 0) + n; };
    /* everything worth remembering goes to the screen (news) and into the log the player can re-read */
    /* The messages keep the last 60 reports. Lost helper parties are reports too, and with hundreds of parties out they
       would push everything else (a conquest, a defence, a mission) out within minutes: only the last 12 of them are kept. */
    const tell = r => {
      r.at = r.at || now(); if (news.length < 200) news.push(r);
      const L = state.log; L.unshift(JSON.parse(JSON.stringify(r)));
      if (r.quiet) { let q = 0; for (let i = 0; i < L.length; i++) if (L[i].quiet && ++q > 12) { L.splice(i, 1); i--; } }
      if (L.length > 60) L.length = 60;
    };
    const give = (gain, p = cur) => { const cap = capOf(p) * 1.5, R = storeOf(p); for (const k of Object.keys(gain)) R[k] = Math.max(R[k], Math.min(cap, R[k] + gain[k])); };   // gifts and rewards go to the settlement being looked at
    const lackOf = (R, c, n = 1) => { const need = {}; for (const k of Object.keys(c)) if (R[k] < c[k] * n) need[k] = Math.ceil(c[k] * n - R[k]); return need; };
    /* ---- carts and soldiers between settlements ---- */
    function haulCheck(from, to, want) {
      if (!hasPlace(from) || !hasPlace(to) || from === to) return { ok: false, why: 'pickSome' };
      const R = storeOf(from), res = {}; let sum = 0;
      for (const k of D.RES) { const v = Math.max(0, Math.floor(Number((want || {})[k]) || 0)); if (v > R[k]) return { ok: false, why: 'lacking' }; if (v) { res[k] = v; sum += v; } }
      if (!sum) return { ok: false, why: 'pickSome' };
      const carts = Math.ceil(sum / cartLoad()), free = cartsOf(from) - cartsOut(from);
      if (carts > free) return { ok: false, why: 'noCarts', n: carts, m: Math.max(0, free) };
      const T = storeOf(to), cap = capOf(to), way = onWayTo(to), over = {}; let lost = 0;
      for (const k of Object.keys(res)) { const o = Math.max(0, Math.min(res[k], Math.floor(T[k] + way[k] + res[k] - cap))); if (o > 0) { over[k] = o; lost += o; } }
      return { ok: true, res, carts, secs: cartSecs(from, to), over, lost };
    }
    function shiftCheck(from, to, want, hero) {
      if (!hasPlace(from) || !hasPlace(to) || from === to) return { ok: false, why: 'pickSome' };
      const A = armyOf(from), units = {}; let n = 0;
      for (const u of UKEYS) { const k = Math.max(0, Math.min(A[u], Math.floor(Number((want || {})[u]) || 0))); if (!k) continue; if (D.UNITS[u].ship && !isCoast(to)) return { ok: false, why: 'shipsStay' }; units[u] = k; n += k; }   // ships sail only to the harbour or to a village on the coast
      hero = !!hero && heroAt() === from && heroFit() && !heroAway();
      if (!n && !hero) return { ok: false, why: 'pickSome' };
      return { ok: true, units, hero, secs: Math.max(30, Math.round(walkSecs(from, to, n ? units : { lcav: 1 }) / (hero ? heroSpeed() : 1))) };   // alone he rides like light cavalry; whoever marches with him keeps up with his pace bonus
    }
    /* carts unload (what does not fit under the roof is lost) and roll home; soldiers on the move join their new garrison */
    function moveStep(time) {
      const H2 = hauls(), S = shifts(); if (!H2.length && !S.length) return;
      let moved = false;
      for (let i = H2.length - 1; i >= 0; i--) {
        const h = H2[i];
        if (!h.done && h.arriveAt <= time) {
          h.done = 1; moved = true;
          if (hasPlace(h.to)) {
            const R = storeOf(h.to), cap = capOf(h.to), lost = {}; let any = 0;
            for (const k of Object.keys(h.res)) { const fit = Math.max(0, Math.min(h.res[k], Math.floor(cap - R[k]))); R[k] += fit; if (fit < h.res[k]) { lost[k] = h.res[k] - fit; any++; } }
            stat('hauled', Object.values(h.res).reduce((a, b) => a + b, 0));
            if (news.length < 200) news.push({ kind: 'haul', at: h.arriveAt, from: h.from, to: h.to, res: h.res, lost: any ? lost : null });
          } else h.ret = 1;   // the village is no longer yours: the carts bring the load back
        }
        if (h.done && h.backAt <= time) { if (h.ret) { const R = storeOf(hasPlace(h.from) ? h.from : 'home'); for (const k of Object.keys(h.res)) R[k] += h.res[k]; } H2.splice(i, 1); moved = true; }   // a load that came back is put back whole
      }
      for (let i = S.length - 1; i >= 0; i--) {
        const x = S[i]; if (x.arriveAt > time) continue;
        const to = hasPlace(x.to) ? x.to : hasPlace(x.from) ? x.from : 'home', A = armyOf(to);
        for (const u of Object.keys(x.units)) A[u] += x.units[u];
        if (x.hero) H().at = to;
        S.splice(i, 1); moved = true;
        if (news.length < 200) news.push({ kind: 'shift', at: x.arriveAt, from: x.from, to, units: x.units, hero: !!x.hero });
      }
      if (moved) rev++;
    }

    /* ---- what the "Panství" screen asks about every settlement ---- */
    let awayRev = -1, awayOut = null;
    function awayBy() {   // soldiers out on raids, by the settlement they left from (one pass per change, not per question)
      if (awayRev === rev && awayOut) return awayOut;
      const o = {};
      for (const m of state.region.marches) { const p = m.from && hasPlace(m.from) ? m.from : 'home', a = o[p] || (o[p] = { n: 0, parties: 0, units: {} }), u = m.left || m.sent; a.parties++; for (const k in u) if (u[k]) { a.units[k] = (a.units[k] || 0) + u[k]; a.n += u[k]; } }
      awayRev = rev; return awayOut = o;
    }
    const SOLDIER = u => { const U = D.UNITS[u]; return !U.ship && !U.noble && !U.ram; };
    const hamMaxRec = (id, x, u) => { const U = { cost: ucost(u) }; return !x || !(HB[x.b].trains || []).includes(u) || x.lv < hamNeed(x.b, u) ? 0 : Math.max(0, Math.min(500, Math.floor(state.people) - 4, ...Object.keys(U.cost).map(k => Math.floor(storeOf(id)[k] / U.cost[k])))); };
    /* recruiting in one settlement: n in the queue, when the queue ends, whether a soldiers' building stands idle (`free`) and
       whether it could start training right now from the settlement's own stock (`can`) */
    function trainInfo(p) {
      const h = hams()[p]; let n = 0, end = 0, free = false, can = false;
      if (h) {
        h.slots.forEach(x => { if (!x || !HB[x.b].trains) return; const q = x.train || []; n += q.length; if (q.length) end = Math.max(end, q[q.length - 1].endAt); else if (!HB[x.b].coast) {   // an idle small harbour is not an idle barracks
 free = true; if (HB[x.b].trains.some(u => hamMaxRec(p, x, u) > 0)) can = true; } });
      } else {
        const mine = UKEYS.filter(u => townOf(D.UNITS[u].at) === p);
        for (const x of state.train) if (mine.includes(x.type)) { n++; end = Math.max(end, x.endAt); }
        const ready = mine.filter(u => SOLDIER(u) && state.lv[D.UNITS[u].at] >= D.UNITS[u].need);
        if (ready.length && !n) { free = true; can = ready.some(u => api.maxRecruit(u) > 0); }
      }
      return { n, end, free, can };
    }
    /* building in one settlement: is the queue idle, the cheapest thing it could start right now (`can`), and the cheapest thing
       that fits under its roof but that it cannot pay (`lack`, with what is missing) */
    function buildInfo(p) {
      const h = hams()[p], R = storeOf(p), cap = capOf(p); let can = null, lack = null;
      const sumOf = c => Object.values(c).reduce((a, b) => a + b, 0);
      const offer = (what, to, cost) => {
        if (Object.keys(cost).some(k => cost[k] > cap)) return;
        const need = lackOf(R, cost), miss = sumOf(need), all = sumOf(cost);
        if (!miss) { if (!can || all < can.sum) can = { what, to, cost, sum: all }; }
        else if (!lack || miss < lack.miss) lack = { what, to, cost, need, miss };
      };
      if (h) {
        if (h.job) return { idle: false, can: null, lack: null };
        h.slots.forEach(x => { if (x && x.lv < D.HAM.max) offer(x.b, x.lv + 1, hamCost(x.b, x.lv + 1)); });
        if ((h.wall || 0) < D.HAM.max) offer('hwall', (h.wall || 0) + 1, hamCost('hwall', (h.wall || 0) + 1));
        if (h.slots.some(x => !x)) for (const b of plotKinds(h, p)) offer(b, 1, hamCost(b, 1));
      } else {
        if (jobOf(p)) return { idle: false, can: null, lack: null };
        for (const id of D.ORDER) { if (townOf(id) !== p) continue; const c = check(id); if (c.ok || c.why === 'lacking') offer(id, state.lv[id] + 1, cost(id, state.lv[id] + 1)); }
      }
      return { idle: true, can, lack };
    }
    /* the soldiers' buildings one recruiting template speaks to: 'barr' = barracks and hunters' lodge, 'stable' = stables */
    const recKind = u => D.UNITS[u].kind === 'cav' ? 'stable' : 'barr';
    const recTpl = () => { const d = { barr: { u: 'spear', n: 10 }, stable: { u: 'lcav', n: 5 } }, tp = state.recTpl || (state.recTpl = d); for (const k of Object.keys(d)) if (!tp[k] || !D.UNITS[tp[k].u] || !SOLDIER(tp[k].u) || recKind(tp[k].u) !== k) tp[k] = d[k]; return tp; };

    /* ================= dukáty, Královská přízeň, the building queue, packages, tasks =================
       Every price and amount is in D.ECON (data.js). Dukáty are the realm's, not a settlement's: state.duc. Whatever gives or
       takes them goes through ducat() / pay() and so into the ledger (state.ducLog, the last 50 entries). */
    function ducat(n, why, x, say) {
      n = Math.round(n); if (!n) return;
      state.duc = Math.max(0, (state.duc || 0) + n);
      const L = state.ducLog || (state.ducLog = []); L.unshift({ at: now(), n, why, x: x === undefined ? null : x }); if (L.length > 50) L.length = 50;
      if (n > 0) stat('ducats', n);
      if (say && news.length < 200) news.push({ kind: 'duc', n, why, x: x === undefined ? null : x });   // income that comes by itself is told with a short note
    }
    const pay = (n, why, x) => (state.duc || 0) < n ? { ok: false, why: 'ducLack', n: Math.floor(state.duc || 0), m: n } : (ducat(-n, why, x), { ok: true });
    /* things the player has done at least once (the guided tasks ask for them): queue, tpl, farmSend, repeat, moves, spot, haul,
       shift, help, vip, auto, mission, missionWon */
    const did = k => !!(state.did && state.did[k]);
    const mark = k => { const d = state.did || (state.did = {}); if (!d[k]) { d[k] = now(); save(); } };
    /* regions of the world the player has reached (a village founded there, or a party or scout that arrived there) */
    const regionAt = (x, y) => D.WORLD.regions.findIndex(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    const regions = () => state.regions || (state.regions = { 0: 1 });
    function reach(x, y, at, quiet) { const i = regionAt(x, y), R = regions(); if (i < 0 || R[i]) return; R[i] = at || now(); if (!quiet) ducat(E.first.region, 'region', i, true); }
    function first(k, at, quiet) { const F = state.firsts || (state.firsts = {}); if (F[k]) return; F[k] = at || now(); if (!quiet) ducat(E.first[k], k, null, true); }
    /* ---- the guided tasks: chains worked through side by side (D.CHAINS) ---- */
    const CH = D.CHAINS, chainAt = () => state.chains || (state.chains = {});
    const chainOpen = c => { const n = c.need; return !n || (n.hall !== undefined ? state.lv.hall >= n.hall : n.feature ? !!D.FEATURES[n.feature] : true); };
    function stepHave(t) {
      switch (t.kind) {
        case 'people': return Math.floor(state.people);
        case 'army': return soldiers();
        case 'forts': return Math.max(t.n === 1 ? state.stats.forts || 0 : 0, FORTS.filter(n => (state.region.nodes[n.id] || {}).held).length);
        case 'tech': return Object.values(state.tech).reduce((a, b) => a + b, 0);
        case 'town': return state.towns[t.what] ? 1 : 0;
        case 'raid': return (state.region.nodes[t.what] || {}).beatAt ? 1 : 0;
        case 'stat': return Math.floor(state.stats[t.what] || 0);
        case 'did': return did(t.what) ? 1 : 0;
        case 'units': { let n = t.what === 'noble' ? hamCount() : 0; for (const p in state.armies) n += state.armies[p][t.what] || 0; for (const m of state.region.marches) n += (m.left || m.sent)[t.what] || 0; return n; }   // a nobleman who has founded a village counts too
        case 'hams': return hamList().length;
        case 'hamn': return hamList().reduce((a, h) => Math.max(a, hamShape(h).n), 0);
        case 'hamb': return hamList().reduce((a, h) => Math.max(a, HB[t.what] && HB[t.what].wall ? hamShape(h).wall : 0, ...h.slots.map(x => x && x.b === t.what ? x.lv : 0)), 0);   // the walls are the village's, not a plot's
        case 'regions': return Object.keys(regions()).length;
        default: return state.lv[t.what] || 0;
      }
    }
    const stepInfo = (t, chain) => { const have = stepHave(t); return Object.assign({ have, done: have >= t.n, chain }, t); };
    const chainStep = c => { const i = chainAt()[c.id] || 0; return chainOpen(c) && i < c.steps.length ? stepInfo(c.steps[i], c.id) : null; };
    /* the one step the settlement screen shows: a finished one first, otherwise the open one that belongs to the lowest level */
    function taskInfo() {
      let best = null;
      for (const c of CH) { const s = chainStep(c); if (s && (!best || (s.done && !best.done) || (s.done === best.done && s.at < best.at))) best = s; }
      return best;
    }
    function tasksInfo() {
      return CH.map(c => { const i = Math.min(c.steps.length, chainAt()[c.id] || 0); return { id: c.id, open: chainOpen(c), need: c.need || null, hidden: !!(c.need && c.need.feature && !D.FEATURES[c.need.feature]), i, n: c.steps.length, step: chainStep(c) }; });
    }
    /* ---- daily tasks and weekly realm goals (D.QUESTS): dealt at the first look of the day / week, counted from then on ---- */
    const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
    const weekStart = t => { const d = new Date(dayStart(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };   // weeks begin on Monday
    function deal(kind, time, seed) {
      const hall = state.lv.hall, rr = realmRate(), sum = Math.max(300, rr.wood + rr.stone + rr.silver);
      const ok = q => !q.need || (q.need === 'many' ? placesOf().length > 1 : q.need === 'chain' ? CH.reduce((a, c) => a + (chainOpen(c) ? c.steps.length - (chainAt()[c.id] || 0) : 0), 0) >= 8
        : q.need === 'inc' ? incoming(time).some(x => x.kind === 'raid') : q.need === 'hall' ? hall >= 1 : state.lv[q.need] >= 1);
      const list = D.QUESTS[kind].filter(ok), out = [], want = kind === 'day' ? E.quest.n : E.week.n;
      let s = (seed * 7919 + Math.floor(state.created / 1000)) % 2147483647;
      const rnd = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
      while (out.length < want && list.length) {
        const q = list.splice(Math.floor(rnd() * list.length), 1)[0];
        out.push({ id: q.id, k: q.k, n: q.hours ? Math.max(100, Math.round(sum * q.hours / 100) * 100) : Math.max(1, Math.round(q.n[0] + q.n[1] * hall)), base: state.stats[q.k] || 0, got: 0 });
      }
      return out;
    }
    function quests(time = now()) {
      const Q = state.quests || (state.quests = {}), d0 = dayStart(time), w0 = weekStart(time);
      if (Q.day !== d0) { Q.day = d0; Q.list = deal('day', time, Math.round(d0 / 3600000)); Q.all = 0; }
      if (Q.week !== w0) { Q.week = w0; Q.wlist = deal('week', time, Math.round(w0 / 3600000) + 1); }
      return Q;
    }
    const questRes = () => { const v = Math.max(100, Math.round(capOf(cur) * E.quest.share / 10) * 10); return { wood: v, stone: v, silver: Math.round(v * .7 / 10) * 10 }; };
    function questInfo() {
      const Q = quests(), row = q => { const have = Math.max(0, Math.floor((state.stats[q.k] || 0) - q.base)); return { id: q.id, n: q.n, have: Math.min(have, q.n), done: have >= q.n, got: !!q.got }; };
      const day = Q.list.map(row), week = Q.wlist.map(row), next = new Date(Q.day); next.setDate(next.getDate() + 1); const wnext = new Date(Q.week); wnext.setDate(wnext.getDate() + 7);
      return { day: { list: day, until: next.getTime(), reward: Object.assign({ duc: E.quest.duc }, questRes()), all: { done: day.length > 0 && day.every(q => q.got), got: !!Q.all, reward: E.quest.all } },
        week: { list: week, until: wnext.getTime(), reward: { duc: E.week.duc, item: E.week.item } } };
    }
    /* how many rewards wait to be collected (the number on the tasks button) */
    function claimable() {
      const q = questInfo(); let n = 0;
      for (const c of CH) { const s = chainStep(c); if (s && s.done) n++; }
      for (const x of q.day.list) if (x.done && !x.got) n++;
      for (const x of q.week.list) if (x.done && !x.got) n++;
      if (q.day.all.done && !q.day.all.got) n++;
      return n;
    }
    /* ---- the building queue: the running construction stays where it always was (state.job, state.jobs[town], a small
       village's job); what waits behind it is in state.queue[place] / the village's queue. A waiting construction is already
       paid; it starts the moment the one before it is done, also while the game is closed. ---- */
    const queueOf = p => { const Q = state.queue || (state.queue = {}); return Q[p] || (Q[p] = []); };
    const hamQ = h => h.queue || (h.queue = []);
    const planned = id => { const j = jobOf(townOf(id)); return state.lv[id] + (j && j.id === id ? 1 : 0) + queueOf(townOf(id)).filter(q => q.id === id).length; };   // the level once everything ordered is built
    const startJob = (p, id, to, at, price) => { const job = { id, to, startAt: at, endAt: at + secs(id, to) * 1000, cost: price }; if (p === 'home') state.job = job; else state.jobs[p] = job; };
    const hamPlanned = (h, slot) => { const x = h.slots[slot]; return (slot === WALL_SLOT ? h.wall || 0 : x ? x.lv : 0) + (h.job && h.job.slot === slot ? 1 : 0) + hamQ(h).filter(q => q.slot === slot).length; };
    const hamWhat = (h, slot) => { if (slot === WALL_SLOT) return 'hwall'; const x = h.slots[slot], q = hamQ(h).find(y => y.slot === slot); return x ? x.b : h.job && h.job.slot === slot ? h.job.b : q ? q.b : null; };
    /* what may be built on a free plot: not the walls (they ring the village), a "one per village" kind only once, the
       harbour only by the sea */
    const plotKinds = (h, p) => Object.keys(HB).filter(b => !HB[b].wall && (!HB[b].one || !hamHas(h, b)) && (!HB[b].coast || isCoast(p)));
    const hamHas = (h, b) => h.slots.some(x => x && x.b === b) || (h.job && h.job.b === b) || hamQ(h).some(q => q.b === b);
    /* the walls of a small village as its screen shows them: level now, what the next level costs and gives, the look */
    function wallView(h, p) {
      const lv = hamShape(h).wall, plan = hamPlanned(h, WALL_SLOT), A = armyOf(p), bonus = defB() * heroDef(p), at = { inf: 1, cav: 1, total: 2, rams: 0 };
      const def = w => Math.round(defenceOf(A, w, at, bonus)), to = plan + 1;
      return { lv, plan, max: D.HAM.max, tier: wallTier(lv), bonus: 5 * lv, militia: militia(lv), def: def(lv), nextTier: HB.hwall.tiers.find(n => n > lv) || 0,
        next: plan < D.HAM.max ? { to, cost: hamCost('hwall', to), secs: hamSecs('hwall', to, h), bonus: 5 * to, militia: militia(to), def: def(to), tier: wallTier(to) } : null };
    }
    const hamNeed = (b, u) => (HB[b].needs && HB[b].needs[u]) || D.UNITS[u].need;   // the level a unit asks of the village building that trains it
    const queueFull = () => ({ ok: false, why: vip() ? 'queueFullV' : 'queueFull', n: queueMax(), m: E.vipQueue });
    const refund = (p, c, share) => { const R = storeOf(p); for (const k of Object.keys(c || {})) R[k] += Math.floor(c[k] * share); };
    /* ---- finishing now ---- */
    const finPrice = (left, free) => left <= 0 || (free && left <= E.finish.free * 1000) ? 0 : Math.max(E.finish.min, Math.min(E.finish.cap, Math.ceil(left / 1000 / E.finish.per)));
    function finishInfo(kind, p = cur, slot) {
      const h = hams()[p]; let end = 0, what = null;
      if (kind === 'build') { const j = h ? h.job : jobOf(p); if (j) { end = j.endAt; what = j.b || j.id; } }
      else if (kind === 'study') { if (state.study) { end = state.study.endAt; what = state.study.id; } }
      else if (kind === 'train') { const q = h ? ((h.slots[slot] || {}).train || []) : state.train; if (q.length) { end = q[q.length - 1].endAt; what = 'u_' + q[0].type; } }
      const left = Math.max(0, end - now());
      return { ok: left > 0, left, what, end, price: finPrice(left, kind === 'build'), free: kind === 'build' && left > 0 && left <= E.finish.free * 1000 };
    }
    /* ---- packages: hours of the realm's own output, opened into one settlement, never above its roof ---- */
    const packPrice = id => { const P = D.ITEMS[id].pack; return Math.round(E.pack[P.size].price * (P.res === 'all' ? E.pack.allPrice : 1)); };
    function packInfo(id, p = cur) {
      const P = D.ITEMS[id] && D.ITEMS[id].pack; if (!P) return null;
      const Z = E.pack[P.size], rr = realmRate(), R = storeOf(p), cap = capOf(p), gain = {}, fit = {}; let lost = 0;
      for (const k of D.RES) if (P.res === k || P.res === 'all') { gain[k] = Math.max(10, Math.round(Math.max(E.pack.floor, rr[k]) * Z.hours * (P.res === 'all' ? E.pack.all : 1) / 10) * 10); fit[k] = Math.max(0, Math.min(gain[k], Math.floor(cap - R[k]))); lost += gain[k] - fit[k]; }
      return { id, gain, fit, lost, hours: Z.hours * (P.res === 'all' ? E.pack.all : 1), price: packPrice(id), n: state.items[id] || 0, res: P.res, size: P.size };
    }
    /* ---- automatic raiding (Královská přízeň): the chosen template is armed as a repeat on every beaten camp in reach, from
       the nearest settlement that can spare the men; the repeat machinery in marchStep keeps it going while the game is closed.
       Safety: only camps whose last raid was won without a loss, only where the forecast says nobody falls, a target is
       dropped after losses, and a settlement never goes below its home reserve. ---- */
    const auto = () => { const a = state.auto || (state.auto = { on: false, tpl: 'A', range: 30, keep: {} }); if (!a.keep) a.keep = {}; if (!E.auto.range.includes(a.range)) a.range = 30; return a; };
    const menAt = p => { const A = armyOf(p); let n = 0; for (const u of UKEYS) if (!D.UNITS[u].ship) n += A[u]; return n; };
    const partyMen = party => { let n = 0; for (const u in party) if (!D.UNITS[u].ship) n += party[u]; return n; };
    const keepOf = p => Math.max(0, Math.floor(auto().keep[p] === undefined ? E.auto.keep : auto().keep[p]));
    const cleanWin = (id, party, time) => { const n = place(id), f = battle(party, campNow(id, time).guard, n.wall, attB()); return f.win && !Object.keys(party).some(u => Math.round(party[u] * f.attLoss * (D.UNITS[u].ship ? .5 : 1)) > 0); };
    const autoFit = m => !!m && !!m.last && !!m.last.win && !m.last.dead && !m.noAuto;   // a camp the automat may ride to
    function autoStop() { for (const id of Object.keys(state.region.nodes)) { const m = state.region.nodes[id]; if (m && m.auto) { delete m.rep; delete m.repFrom; delete m.auto; } } rev++; }
    let autoAt = 0, autoRev = -1;
    function autoStep(time) {
      const a = auto(); if (!a.on || options.demo) return;
      if (!vip(time)) { a.on = false; autoStop(); return; }   // the favour ran out: the helper's own repeats stay, the automatic ones end
      if (rev === autoRev && time - autoAt < 30000) return;
      autoAt = time;
      const by = agg().by, pairs = [], max = a.range * 60;
      for (const p of placesOf()) {
        if (menAt(p) <= keepOf(p)) continue;
        const o = posOf(p);
        for (const n of CAMPS) { const m = state.region.nodes[n.id]; if (!autoFit(m) || m.rep || by.has(n.id)) continue; const d = Math.hypot(n.x - o.x, n.y - o.y) * PACE; if (d <= max) pairs.push([d, p, n.id]); }
      }
      pairs.sort((x, y) => x[0] - y[0]);
      const taken = new Set();
      for (const [, p, id] of pairs) {
        if (taken.has(id)) continue;
        const c = farmCheck(id, a.tpl, p); if (!c.ok) { if (c.why === 'tooMany') break; continue; }
        if (menAt(p) - partyMen(c.party) < keepOf(p) || !cleanWin(id, c.party, time)) continue;
        taken.add(id);
        const cm = mem(id); delete cm.repEnd; cm.rep = a.tpl; cm.auto = 1; if (p === 'home') delete cm.repFrom; else cm.repFrom = p;
        dispatch(id, c.party, 'raid', time, true, a.tpl, p);
      }
      autoRev = rev;
    }
    function autoInfo() {
      const a = auto(), max = a.range * 60, spots = placesOf().map(posOf); let n = 0, reach = 0;
      for (const c of CAMPS) { const m = state.region.nodes[c.id]; if (m && m.auto && m.rep) n++; if (autoFit(m) && spots.some(o => Math.hypot(c.x - o.x, c.y - o.y) * PACE <= max)) reach++; }
      return { on: a.on && vip(), want: a.on, vip: vip(), tpl: a.tpl, range: a.range, ranges: E.auto.range, keep: Object.assign({}, a.keep), keepOf, n, reach };
    }
    /* a save from before these systems: flags and counters that can be read from what the player has, and the guided chains
       start after the steps already done (their dukáty are credited once, up to ECON.migrate) */
    if (!state.chains) {
      const d = state.did || (state.did = {}), S = state.stats, t0 = now(), N = state.region.nodes; let owed = 0;
      if ((S.raids || 0) > 0 && (state.farmLog || []).length) d.tpl = d.farmSend = t0;
      if (Object.keys(N).some(id => N[id] && N[id].rep)) d.tpl = d.farmSend = d.repeat = t0;
      if ((S.hauled || 0) > 0) d.haul = t0;
      if (hamList().length) d.spot = t0;
      if (!S.scouts && Object.keys(N).some(id => N[id] && N[id].rated)) S.scouts = 1;
      if (hamList().some(h => !h.won) || (S.founded || 0) > 0) first('ham', t0, true);
      if ((S.forts || 0) > 0 || FORTS.some(f => (N[f.id] || {}).held)) first('fort', t0, true);
      if ((S.conquered || 0) > 0 || hamList().some(h => h.won)) first('conquer', t0, true);
      for (const h of hamList()) reach(h.x, h.y, t0, true);
      for (const id of Object.keys(N)) { const m = N[id], n = m && (m.last || m.beatAt || m.intelUntil || m.held) ? place(id) : null; if (n) reach(n.x, n.y, t0, true); }
      state.chains = {};
      for (const c of CH) { let i = 0; while (i < c.steps.length && stepInfo(c.steps[i]).done) { owed += c.steps[i].duc || 0; i++; } state.chains[c.id] = i; }
      if (owed) ducat(Math.min(E.migrate, owed), 'old');
    }
    /* steps added to the chains later (marked nw in data.js): a save from before them keeps its place, the new steps behind it are skipped */
    else if ((state.chainV || 0) < 2) for (const c of CH) { let old = state.chains[c.id] || 0, i = 0; while (i < c.steps.length && (c.steps[i].nw || old-- > 0)) i++; state.chains[c.id] = i; }
    state.chainV = 2;
    if (options.demo) for (const c of CH) chainAt()[c.id] = c.steps.length;

    const started = now(), gap = started - state.at, total = () => { const r = { wood: 0, stone: 0, silver: 0 }; for (const p in state.stores) for (const k of D.RES) r[k] += state.stores[p][k] || 0; return r; }, before = total(), peopleBefore = state.people;
    const finishedAway = sync(started);
    if (gap > 60000) away = { gap, ms: Math.min(gap, OFFLINE_MAX), gained: (after => Object.fromEntries(D.RES.map(k => [k, Math.floor(after[k] - before[k])])))(total()), people: Math.floor(state.people - peopleBefore), finished: finishedAway };
    save();

    const api = {
      get state() { return state; },
      get away() { const a = away; away = null; if (a) a.farm = api.farmSummary(Math.min(a.gap, 3 * 86400000)); return a; },   // with what the helper's parties did meanwhile
      sync(time) { const r = rev, f = sync(time); if (f.length || rev !== r) save(); return f; },
      save: flush, get rev() { return rev; }, status, effects, cost, secs, tier, check, taskInfo, tasksInfo, questInfo, claimable, planned, unlocked, maxLevel, powerOf, soldiers, tradeRate, homeDefence, forecast, campNow, travelSecs, botNow, ranking, myPoints,
      /* what the player knows about a place. The stock of a camp is never told: only what scouts or a returning party saw (`seen`, while fresh) */
      placeInfo(id, from = cur) { const m = state.region.nodes[id] || {}, n = place(id), f = !!n && n.kind === 'fort', t = agg().by.get(id); return { loy: botById(id) ? Math.round(loyNow(id, now())) : null, gone: gone(id), held: !!m.held, owner: f ? fortOwner(id) : null, known: (m.intelUntil || 0) > now() || inSight(n), sight: inSight(n) && !((m.intelUntil || 0) > now()), intelUntil: m.intelUntil || 0,
        seen: m.seen && now() - m.seen.at < INTEL ? m.seen : null, last: m.last || null, rate: m.rated && n && n.kind === 'camp' ? Object.keys(n.loot).reduce((a, k) => a + Math.round(n.loot[k] / n.regen * 60), 0) : 0, might: n && n.kind === 'camp' ? mightOf(n) : 0, dist: n ? Math.round(Math.hypot(n.x - posOf(from).x, n.y - posOf(from).y)) : 0, rep: m.rep || null, repFrom: m.rep ? m.repFrom || 'home' : null, out: t ? t.out : 0, back: t ? t.back : 0 }; },
      partyInfo: () => ({ n: state.region.marches.length, max: partyMax() }),
      carryOf, paceOf, incoming,
      /* one fight by the rules, for forecasts and tests: battleOf(attackers, defenders, wall, attBonus, defBonus) */
      battleOf: battle,
      /* seconds a unit needs for 1000 map pixels right now (ships: by sea) */
      speedOf: u => Math.round(1000 * PACE * Math.max(.4, D.SPEED[u]) / wayBonus(!!D.UNITS[u].ship)),
      /* all movement at a glance: counts, loot on the way home, the next impact and the next return, attacks coming at you */
      moves() { const a = agg(); return { n: a.n, max: partyMax(), out: a.out, back: a.back, home: Object.assign({}, a.home), nextHit: a.nextHit, nextBack: a.nextBack, by: a.by, incoming: incoming() }; },
      /* ---- raid helper ---- */
      farmInfo(from = 'home') {
        const f = farm(), army = armyOf(from), one = k => { const p = farmParty('c1', k, from), units = Object.keys(p), pace = units.reduce((slow, u) => !slow || D.SPEED[u] > D.SPEED[slow] ? u : slow, null); return { units: Object.assign({}, p), carry: carryOf(p), pace, speed: pace ? api.speedOf(pace) : 0, times: units.length ? Math.min(...units.map(u => Math.floor(army[u] / p[u]))) : 0, attack: Math.round(attackOf(p, attB()).total) }; };
        return { A: one('A'), B: one('B'), C: one('C'), n: state.region.marches.length, max: partyMax(), raw: f, slots: vip() ? ['A', 'B', 'C'] : ['A', 'B'] };
      },
      setFarm(k, u, n) { const f = farm(), U = D.UNITS[u]; if (!f[k] || !U || U.ship || U.noble) return; n = Math.max(0, Math.min(9999, Math.floor(Number(n) || 0))); if (n) f[k][u] = n; else delete f[k][u]; rev++; mark('tpl'); save(); },
      /* every camp the player can reach, nearest first (by the marching time of party A, or of infantry while A is empty) */
      farmRows(from = 'home') {
        const t = now(), a = agg(), army = armyOf(from), o = posOf(from), ships = (state.lv.pyard >= 1 || hamLv('hport') > 0) && ((from === 'port' && a.ships) || UKEYS.some(u => D.UNITS[u].ship && army[u] > 0)),   /* camps over the sea are listed where your ships lie */  fA = attackOf(farmParty('c1', 'A', from)).total > 0, fB = attackOf(farmParty('c1', 'B', from)).total > 0, fC = vip() && attackOf(farmParty('c1', 'C', from)).total > 0, rows = [];
        for (const n of CAMPS) {
          if (n.sea && !ships) continue;
          const m = state.region.nodes[n.id] || {}, pA = farmParty(n.id, 'A', from), pB = farmParty(n.id, 'B', from), by = a.by.get(n.id), cA = farmCheck(n.id, 'A', from), cB = farmCheck(n.id, 'B', from), cC = fC ? farmCheck(n.id, 'C', from) : { ok: false, why: 'needVip' };
          /* where the garrison is known (in sight, scouted or just visited) each party gets a mark: g = nobody falls, y = a win with losses, r = a defeat */
          const known = (m.intelUntil || 0) > t || inSight(n), here = known ? campNow(n.id) : null;
          const fc = p => { if (!known || attackOf(p).total <= 0) return ''; const f = battle(p, here.guard, here.wall !== undefined ? here.wall : n.wall, attB()); return !f.win ? 'r' : Object.keys(p).some(u => Math.round(p[u] * f.attLoss * (D.UNITS[u].ship ? .5 : 1)) > 0) ? 'y' : 'g'; };
          rows.push({ id: n.id, fA: fc(pA), fB: fc(pB), fC: fC ? fc(farmParty(n.id, 'C', from)) : '', d: Math.round(Math.hypot(n.x - o.x, n.y - o.y)), sea: !!n.sea, might: mightOf(n), sA: fA ? travelSecs(n.id, pA, from) : 0, sB: fB ? travelSecs(n.id, pB, from) : 0, base: baseSecs(n.id, from), last: m.last || null, seen: m.seen && t - m.seen.at < INTEL ? m.seen : null,
            out: by ? by.out : 0, back: by ? by.back : 0, hit: by ? by.hit : 0, home: by ? by.home : 0, rep: m.rep || '', repFrom: m.rep ? m.repFrom || 'home' : '', repEnd: m.repEnd || '', okA: cA.ok, whyA: cA.ok ? null : cA, okB: cB.ok, whyB: cB.ok ? null : cB, okC: cC.ok, sC: fC ? travelSecs(n.id, farmParty(n.id, 'C', from), from) : 0, auto: !!(m.auto && m.rep) });
        }
        return rows.sort((x, y) => (x.sA || x.base) - (y.sA || y.base) || x.d - y.d);
      },
      farmSend(id, k, from = 'home') { sync(); const c = farmCheck(id, k, from); if (!c.ok) return c; const cm = mem(id); delete cm.repEnd; dispatch(id, c.party, 'raid', now(), true, k, from); mark('farmSend'); save(); return { ok: true }; },
      /* one tap: the template goes to every listed camp that has no party on the way and that it beats without a loss, nearest
         first, while soldiers and party slots last. `repeat` also arms the repeat on each camp it reaches. */
      farmSendAll(k, ids, repeat, from = 'home') {
        sync();
        const a = agg(), r = { ok: true, sent: 0, strong: 0, busy: 0, stop: null };
        for (const id of ids || api.farmRows(from).map(x => x.id)) {
          const n = place(id); if (!n || n.kind !== 'camp') continue;
          if (a.by.has(id)) { r.busy++; continue; }
          const c = farmCheck(id, k, from);
          if (!c.ok) { if (c.why === 'needFleet' || c.why === 'needFleetHere' || c.why === 'needHold' || c.why === 'needShips') continue; r.stop = c; break; }
          const here = campNow(id), f = battle(c.party, here.guard, n.wall, attB());
          if (!f.win || Object.keys(c.party).some(u => Math.round(c.party[u] * f.attLoss * (D.UNITS[u].ship ? .5 : 1)) > 0)) { r.strong++; continue; }   // the helper only goes where nobody will fall
          const cm = mem(id); delete cm.repEnd; if (repeat) { cm.rep = k; if (from === 'home') delete cm.repFrom; else cm.repFrom = from; }
          dispatch(id, c.party, 'raid', now(), true, k, from); r.sent++;
        }
        if (r.sent) mark('farmSend'); if (r.sent && repeat) mark('repeat');
        save(); return r;
      },
      /* repeat: the template goes back to this camp every time its party comes home, until stopped or until blood is spilt.
         (k = 'A' / 'B' arms it and sends the first party if none is on the way; null stops it.) */
      farmRepeat(id, k, from = 'home') {
        sync();
        const n = place(id); if (!n || n.kind !== 'camp') return { ok: false, why: 'pickSome' };
        const cm = mem(id);
        if (!k) { if (cm.auto) cm.noAuto = 1; delete cm.rep; delete cm.repFrom; delete cm.repEnd; delete cm.auto; rev++; save(); return { ok: true }; }   // a target the player takes from the automat stays his to decide
        if (!agg().by.has(id)) { const c = farmCheck(id, k, from); if (!c.ok) return c; dispatch(id, c.party, 'raid', now(), true, k, from); mark('farmSend'); }   // a repeat that sends its first party has also "sent a party from the helper"
        cm.rep = k; if (from === 'home') delete cm.repFrom; else cm.repFrom = from;   // the repeat remembers which settlement it rides from
        delete cm.repEnd; delete cm.auto; delete cm.noAuto; rev++; mark('repeat'); save(); return { ok: true };
      },
      farmStopAll() { for (const id of Object.keys(state.region.nodes)) { const m = state.region.nodes[id]; if (m && m.rep) { delete m.rep; delete m.repFrom; delete m.auto; } } if (auto().on) { auto().on = false; } rev++; save(); return { ok: true }; },   // stopping everything also switches the automat off
      /* what the helper's parties brought home in the last while */
      farmSummary(ms = 3600000) { const t = now() - ms, r = { n: 0, w: 0, wood: 0, stone: 0, silver: 0, d: 0, rep: 0 }; for (const b of state.farmLog || []) if (b.t + FARM_BUCKET > t) { r.n += b.n; r.w += b.w; r.wood += b.wood; r.stone += b.stone; r.silver += b.silver; r.d += b.d; } for (const id of Object.keys(state.region.nodes)) if (state.region.nodes[id] && state.region.nodes[id].rep) r.rep++; return r; },
      news() { return news.splice(0); },
      townOf, townJob: jobOf, eventInfo, dailyInfo,
      /* research: cost and time of the next level, and whether it can start now */
      techInfo(id) {
        const R = D.RESEARCH[id], lv = state.tech[id], to = lv + 1, k = Math.pow(1.5, lv);
        const cost = Object.fromEntries(Object.keys(R.cost).map(r => [r, Math.round(R.cost[r] * k / 10) * 10])), S = storeOf('home');   // the smithy stands in the home village: its stock pays
        const why = lv >= 10 ? 'maxed' : state.study ? (state.study.id === id ? 'studying' : 'studyBusy') : state.lv.smithy < to ? 'needSmithy' : Object.keys(cost).some(r => S[r] < cost[r]) ? 'lacking' : null;
        return { need: why === 'lacking' ? lackOf(S, cost) : null, level: lv, to, cost, secs: Math.round(R.secs * k / (1 + .05 * state.lv.smithy) / (1 + .06 * state.lv.mmonk)), now: Math.round(R.per * lv * 100), next: Math.round(R.per * to * 100), ok: !why, why, n: to };
      },
      research(id) {
        sync();
        const i = api.techInfo(id);
        if (!i.ok) return i;
        for (const r of Object.keys(i.cost)) storeOf('home')[r] -= i.cost[r];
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
      claimDaily(keep) {
        sync();
        const d = dailyInfo();
        if (!d.available) return { ok: false };
        const g = keep && d.keep ? d.keep : d;
        if (g === d.keep) { const r = pay(d.keep.price, 'streak'); if (!r.ok) return r; }
        give(g.reward); ducat(g.duc, 'daily', g.streak); for (const id of g.items) addItem(id);
        state.daily = { day: dayOf(now()), streak: g.streak };
        save();
        return { ok: true, reward: g.reward, duc: g.duc, items: g.items, streak: g.streak };
      },
      /* found a town of type `k` at x, y (map pixels; `sh` = the land shares the screen read there, see RULE.towns): one town
         of each type, the home hall high enough, land that suits it, the price paid by the settlement the settlers leave from
         (townFrom); the town appears when they arrive. Without x, y only what does not depend on the spot is checked. */
      canFoundTown(k, x, y, sh) {
        const T = D.TOWNS[k];
        if (!T) return { ok: false, why: 'pickSome' };
        if (state.towns[k] || trips().some(tr => tr.town === k)) return { ok: false, why: 'tnHave' };
        if (state.lv.hall < T.needHall) return { ok: false, why: 'siteNeed', n: T.needHall + 1 };
        if (x === undefined) return { ok: true };
        if (tooClose(x, y)) return { ok: false, why: 'tooClose' };
        const fit = townFit(k, sh); if (!fit.ok) return fit;
        const from = townFrom(k, x, y), R = storeOf(from);
        if (Object.keys(T.cost).some(r => T.cost[r] > capOf(from))) return { ok: false, why: 'needStoreT', at: from };
        if (Object.keys(T.cost).some(r => R[r] < T.cost[r])) return { ok: false, why: 'lacking', at: from, need: lackOf(R, T.cost) };
        return { ok: true, from };
      },
      foundTown(k, x, y, sh) {
        sync();
        const c = api.canFoundTown(k, x, y, sh); if (!c.ok || x === undefined) return c.ok ? { ok: false, why: 'pickSome' } : c;
        const T = D.TOWNS[k], R = storeOf(c.from), secs = settleSecs(c.from, x, y);
        for (const r of Object.keys(T.cost)) R[r] -= T.cost[r];
        trips().push({ town: k, x: Math.round(x), y: Math.round(y), from: c.from, startAt: now(), arriveAt: now() + secs * 1000 }); rev++;
        save(); return { ok: true, secs };
      },
      townFit, townRule: RULE.towns, townFrom: (k, x, y) => townFrom(k, x, y), townSecs: (k, x, y) => settleSecs(townFrom(k, x, y), x, y),
      upgrade(id) {
        sync();
        const c = check(id);
        if (!c.ok) return c;
        const p = townOf(id), price = cost(id, c.to), R = storeOf(p);
        for (const k of Object.keys(price)) R[k] -= price[k];
        if (c.queue) { queueOf(p).push({ id, to: c.to, cost: price }); mark('queue'); } else startJob(p, id, c.to, now(), price);
        save();
        return { ok: true, queued: c.queue, to: c.to };
      },
      /* the building queue of a settlement: the running construction (with what finishing it now costs) and what waits */
      queueInfo(p = cur) {
        const h = hams()[p], j = h ? h.job : jobOf(p);
        return { max: queueMax(), vip: vip(), vipMax: E.vipQueue, refund: E.refund, job: j ? { id: j.b || j.id, to: j.to, startAt: j.startAt, endAt: j.endAt, fin: finishInfo('build', p) } : null,
          list: (h ? hamQ(h) : queueOf(p)).map(q => ({ id: q.b || q.id, to: q.to, cost: q.cost })) };
      },
      /* cancel: i = -1 the running construction (part of its price comes back: ECON.refund), i >= 0 a waiting one (all of it).
         Later orders for the same building (or plot) go with it, since they build on it. */
      cancelBuild(p, i) {
        sync();
        const h = hams()[p], Q = h ? hamQ(h) : queueOf(p), j = h ? h.job : jobOf(p), same = (a, b) => h ? a.slot === b.slot : a.id === b.id;
        const x = i < 0 ? j : Q[i]; if (!x) return { ok: false, why: 'pickSome' };
        refund(p, x.cost || (h ? hamCost(x.b, x.to) : cost(x.id, x.to)), i < 0 ? E.refund : 1);
        for (let k = Q.length - 1; k > i; k--) if (same(Q[k], x)) { refund(p, Q[k].cost, 1); Q.splice(k, 1); }
        if (i >= 0) Q.splice(i, 1);
        else {
          const q = Q.shift(), t = now();
          if (h) h.job = q ? { slot: q.slot, b: q.b, to: q.to, startAt: t, endAt: t + hamSecs(q.b, q.to, h) * 1000, cost: q.cost } : null;
          else { if (p === 'home') state.job = null; else delete state.jobs[p]; if (q) startJob(p, q.id, q.to, t, q.cost); }
        }
        save(); return { ok: true };
      },
      /* ---- finishing now: kind 'build' (a settlement), 'study', 'train' (a settlement, or one building of a small village) ---- */
      finishInfo,
      finish(kind, p = cur, slot) {
        sync();
        const i = finishInfo(kind, p, slot), t = now(); if (!i.ok) return { ok: false, why: 'finNone' };
        if (i.price) { const r = pay(i.price, 'finish', i.what); if (!r.ok) return r; }
        const h = hams()[p];
        if (kind === 'build') (h ? h.job : jobOf(p)).endAt = t;
        else if (kind === 'study') state.study.endAt = t;
        else for (const x of (h ? h.slots[slot].train : state.train)) x.endAt = t;
        const finished = sync(); save();
        return { ok: true, price: i.price, finished };
      },
      /* collect a guided step: the one on the settlement screen, or the open step of a named chain */
      claim(chain) {
        sync();
        const c = chain ? CH.find(x => x.id === chain) : null, t = c ? chainStep(c) : taskInfo();
        if (!t || !t.done) return { ok: false };
        give(t.reward); if (t.duc) ducat(t.duc, 'task', t.id); if (t.item) addItem(t.item);
        chainAt()[t.chain] = (chainAt()[t.chain] || 0) + 1; state.task = (state.task || 0) + 1; stat('tasks');
        save();
        return { ok: true, reward: t.reward, duc: t.duc || 0, item: t.item || null, id: t.id };
      },
      /* collect a daily task ('day', i), a weekly goal ('week', i) or the bonus for all of today's tasks ('all') */
      claimQuest(kind, i) {
        sync();
        const Q = quests(), info = questInfo();
        if (kind === 'all') { if (!info.day.all.done || Q.all) return { ok: false }; Q.all = 1; ducat(E.quest.all.duc, 'questAll'); if (E.quest.all.item) addItem(E.quest.all.item); save(); return { ok: true, duc: E.quest.all.duc, item: E.quest.all.item || null }; }
        const list = kind === 'week' ? Q.wlist : Q.list, row = (kind === 'week' ? info.week : info.day).list[i];
        if (!row || !row.done || row.got) return { ok: false };
        list[i].got = 1;
        if (kind === 'week') { ducat(E.week.duc, 'week', row.id); if (E.week.item) addItem(E.week.item); save(); return { ok: true, duc: E.week.duc, item: E.week.item || null }; }
        const res = questRes(); give(res); ducat(E.quest.duc, 'quest', row.id); stat('quests'); save();
        return { ok: true, duc: E.quest.duc, reward: res };
      },
      /* ---- dukáty and Královská přízeň ---- */
      get duc() { return Math.floor(state.duc || 0); }, get vip() { return vip(); }, get vipUntil() { return state.vipUntil || 0; }, econ: E,
      ducLog: () => (state.ducLog || []).slice(),
      mark,
      /* for other parts of the game: give resources (into a settlement), dukáty (with the ledger reason: a text key `dl_<why>`)
         and items at once, e.g. reward({ duc: 3, item: 'p_wood_s', silver: 500 }, 'mission') */
      reward(r, why = 'gift', p = cur) { const res = {}; for (const k of D.RES) if (r && r[k] > 0) res[k] = r[k]; give(res, p); if (r && r.duc) ducat(r.duc, why, r.x, true); if (r && r.item && D.ITEMS[r.item]) addItem(r.item); save(); return { ok: true }; },
      regions: () => Object.keys(regions()).map(Number),
      /* what the favour gives, in numbers (what it adds now, or would add) */
      vipInfo() {
        const on = vip(), rr = realmRate(), prod = {}, P = E.vipProd; let carts = 0;
        for (const k of D.RES) prod[k] = Math.round(on ? rr[k] * P / (1 + P) : rr[k] * P);
        for (const p of placesOf()) carts += cartsOf(p);
        return { on, until: state.vipUntil || 0, prices: E.vip, pct: Math.round(P * 100), prod, cart: { now: RULE.cart, vip: Math.round(RULE.cart * (1 + E.vipCart)), all: carts * Math.round(RULE.cart * (1 + E.vipCart)) }, queue: { a: E.vipQueue, b: E.queue }, auto: autoInfo(), trial: !state.vipTried && !on ? E.vipTrial || 0 : 0 };
      },
      /* the first taste is on the king: once per game, `ECON.vipTrial` hours for nothing */
      tryVip() {
        sync();
        if (state.vipTried || vip() || !E.vipTrial) return { ok: false, why: 'pickSome' };
        state.vipTried = 1; state.vipUntil = now() + E.vipTrial * 3600000;
        mark('vip'); rev++; save();
        return { ok: true, until: state.vipUntil };
      },
      buyVip(days) {
        sync();
        const price = E.vip[days]; if (!price) return { ok: false, why: 'pickSome' };
        const r = pay(price, 'vip', days); if (!r.ok) return r;
        state.vipUntil = Math.max(now(), state.vipUntil || 0) + days * 86400000;   // time adds up
        mark('vip'); rev++; save();
        return { ok: true, until: state.vipUntil };
      },
      /* ---- automatic raiding ---- */
      autoInfo,
      setAuto(o) {
        sync();
        const a = auto();
        if (o.tpl && farm()[o.tpl]) { if (o.tpl !== a.tpl) autoStop(); a.tpl = o.tpl; }
        if (o.range && E.auto.range.includes(Number(o.range))) a.range = Number(o.range);
        if (o.keep) a.keep[o.keep[0]] = Math.max(0, Math.min(99999, Math.floor(Number(o.keep[1]) || 0)));
        if (o.on !== undefined) {
          if (o.on && !vip()) return { ok: false, why: 'needVip' };
          a.on = !!o.on; if (a.on) { mark('auto'); for (const id of Object.keys(state.region.nodes)) delete state.region.nodes[id].noAuto; } else autoStop();
        }
        autoRev = -1; if (a.on) autoStep(now());
        save(); return { ok: true };
      },
      /* ---- packages ---- */
      packInfo,
      buyItem(id) {
        sync();
        if (!D.ITEMS[id] || !D.ITEMS[id].pack) return { ok: false, why: 'pickSome' };
        const r = pay(packPrice(id), 'buy', id); if (!r.ok) return r;
        addItem(id); save(); return { ok: true };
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
      hamInfo() { return { list: hamList(), trips: trips(), max: hamMax(), count: hamCount(), free: hamFree(), freeAt: RULE.hamFree + 1, foundCost: hamFoundCost() }; },   // trips: villages AND towns on the way (a town's has `town`); max is Infinity once free
      unitCost: u => ucost(u), nobleGrow: RULE.nobleGrow,
      wallTier,
      hamView(id) {
        const h = hams()[id]; if (!h) return null;
        const f = hamShape(h);
        return { h, tb: h.tb || null, coast: isCoast(id), stage: stageOf(h), res: storeOf(id), cap: capOf(id), army: armyOf(id), wall: f.wall, loy: Math.round(hamLoy(h, now())), hidden: hiddenOf(id), job: h.job, queue: hamQ(h).slice(), queueMax: queueMax(), slots: h.slots.map((x, i) => x ? { b: x.b, lv: x.lv, plan: hamPlanned(h, i), tier: x.lv >= 8 ? 3 : x.lv >= 4 ? 2 : 1, out: HB[x.b].makes ? Math.round(hamOut(x.b, x.lv) * tbx(h, HB[x.b].makes)) : 0, outNext: HB[x.b].makes ? Math.round(hamOut(x.b, x.lv + 1) * tbx(h, HB[x.b].makes)) : 0, feeds: HB[x.b].feeds ? Math.round(curve(HB[x.b].feeds, x.lv) * tbx(h, 'food')) : 0, cart: HB[x.b].cart ? Math.round(HB[x.b].cart * x.lv * 100) : 0, train: x.train || [],
          next: hamPlanned(h, i) < D.HAM.max ? { to: hamPlanned(h, i) + 1, cost: hamCost(x.b, hamPlanned(h, i) + 1), secs: hamSecs(x.b, hamPlanned(h, i) + 1, h) } : null } : null),
          options: plotKinds(h, id).map(b => ({ b, cost: hamCost(b, 1), secs: hamSecs(b, 1, h) })), walls: wallView(h, id) };
      },
      /* settlers set out for a free spot (x, y in map pixels; the screen has checked it is dry land) */
      /* settlers leave from the nearest settlement that has a nobleman to lead them (it also pays for the journey) */
      foundFrom: (x, y) => foundFrom(x, y),
      foundSecs: (x, y) => settleSecs(foundFrom(x, y), x, y),
      canFoundHam(x, y) {
        if (hamCount() >= hamMax()) return { ok: false, why: 'hamLimit' };
        const from = foundFrom(x, y), R = storeOf(from);
        if (armyOf(from).noble < 1) return { ok: false, why: 'hamNeedNoble' };
        if (tooClose(x, y)) return { ok: false, why: 'tooClose' };
        const c = hamFoundCost(); if (Object.keys(c).some(k => R[k] < c[k])) return { ok: false, why: 'lacking', at: from, need: lackOf(R, c) };
        return { ok: true, from };
      },
      foundHam(x, y, land, shares) {
        sync();
        const c = api.canFoundHam(x, y); if (!c.ok) return c;
        if (!D.HAM.lands.includes(land)) return { ok: false, why: 'pickSome' };
        const cost = hamFoundCost(), R = storeOf(c.from), secs = api.foundSecs(x, y); for (const k of Object.keys(cost)) R[k] -= cost[k];   // the way is measured before the nobleman leaves: afterwards another settlement would be "the nearest with a nobleman"
        armyOf(c.from).noble--;
        const tr = { x: Math.round(x), y: Math.round(y), land, from: c.from, startAt: now(), arriveAt: now() + secs * 1000 }; if (shares) tr.tb = terrain(shares);   // the land's bonuses are fixed now
        trips().push(tr); rev++;
        save(); return { ok: true };
      },
      /* build on a free plot or raise what stands there; with a construction running the order waits in the village's queue */
      hamBuild(id, slot, b) {
        sync();
        const h = hams()[id]; if (!h || !(slot === WALL_SLOT || (slot >= 0 && slot < D.HAM.slots))) return { ok: false, why: 'pickSome' };   // WALL_SLOT: raise the walls
        if (h.job && hamQ(h).length >= queueMax() - 1) return queueFull();
        const what = hamWhat(h, slot) || b, to = hamPlanned(h, slot) + 1;
        if (!HB[what] || (HB[what].wall && slot !== WALL_SLOT)) return { ok: false, why: 'pickSome' };   // the walls never go on a plot
        if (to > D.HAM.max) return { ok: false, why: 'maxed' };
        if (HB[what].coast && !isCoast(id)) return { ok: false, why: 'hamCoastOnly' };
        if (to === 1 && HB[what].one && hamHas(h, what)) return { ok: false, why: 'hamOne' };
        const cost = hamCost(what, to), R = storeOf(id), cap = capOf(id);   // a small village pays from its own stock
        if (Object.keys(cost).some(k => cost[k] > cap)) return { ok: false, why: 'hamNeedStore' };
        if (Object.keys(cost).some(k => R[k] < cost[k])) return { ok: false, why: 'lacking', at: id, need: lackOf(R, cost) };
        for (const k of Object.keys(cost)) R[k] -= cost[k];
        const queued = !!h.job;
        if (queued) { hamQ(h).push({ slot, b: what, to, cost }); mark('queue'); }
        else h.job = { slot, b: what, to, startAt: now(), endAt: now() + hamSecs(what, to, h) * 1000, cost };
        save(); return { ok: true, queued, to };
      },
      hamRaze(id, slot) {
        sync();
        const h = hams()[id], x = h && h.slots[slot]; if (!x) return { ok: false, why: 'pickSome' };
        if ((h.job && h.job.slot === slot) || hamQ(h).some(q => q.slot === slot)) return { ok: false, why: 'hamRazeBusy' };
        if (x.train && x.train.length) return { ok: false, why: 'hamTraining' };
        h.slots[slot] = null; save(); return { ok: true };
      },
      /* small comforts for dukáty: a new name (the first is free), a new look, empty carts home at once */
      hamRenamePrice: id => (hams()[id] || {}).renamed ? E.rename : 0,
      hamRename(id, name) {
        const h = hams()[id]; name = String(name || '').trim().slice(0, 20);
        if (!h || !name || name === h.name) return { ok: false, why: 'pickSome' };
        if (h.renamed) { const r = pay(E.rename, 'rename', name); if (!r.ok) return r; }
        h.name = name; h.renamed = 1; save(); return { ok: true };
      },
      hamLook(id, land) {
        const h = hams()[id]; if (!h || !D.HAM.lands.includes(land) || land === h.land) return { ok: false, why: 'pickSome' };
        const r = pay(E.look, 'look', h.name); if (!r.ok) return r;
        h.land = land; rev++; save(); return { ok: true };
      },
      cartsBack(p = cur) { let n = 0; for (const x of hauls()) if (x.from === p && x.done && !x.ret) n += x.carts; return { n, price: E.carts }; },
      cartsHome(p = cur) {
        sync();
        if (!api.cartsBack(p).n) return { ok: false, why: 'cartsNone' };
        const r = pay(E.carts, 'carts', p); if (!r.ok) return r;
        state.hauls = hauls().filter(x => !(x.from === p && x.done && !x.ret)); rev++; save(); return { ok: true };
      },
      hamNeed, canSail: () => state.lv.pyard >= 1 || hamLv('hport') > 0,
      hamUnitSecs: (u, lv) => Math.max(3, Math.round(D.UNITS[u].secs / (1 + .1 * lv))),
      hamMaxRecruit(id, slot, u) {
        const h = hams()[id], x = h && h.slots[slot], U = D.UNITS[u] && { cost: ucost(u) };
        if (!x || !(HB[x.b].trains || []).includes(u) || x.lv < hamNeed(x.b, u)) return 0;
        return Math.max(0, Math.min(500, Math.floor(state.people) - 4, ...Object.keys(U.cost).map(k => Math.floor(storeOf(id)[k] / U.cost[k]))));
      },
      hamRecruit(id, slot, u, n = 1) {
        sync();
        n = Math.max(1, Math.floor(n));
        const h = hams()[id], x = h && h.slots[slot], U = D.UNITS[u] && Object.assign({}, D.UNITS[u], { cost: ucost(u) });
        if (!x || !U || !(HB[x.b].trains || []).includes(u)) return { ok: false, why: 'pickSome' };
        if (x.lv < hamNeed(x.b, u)) return { ok: false, why: 'needLevel', n: hamNeed(x.b, u) };
        if (Math.floor(state.people) - 4 < n) return { ok: false, why: 'noPeople' };
        const R = storeOf(id);
        if (Object.keys(U.cost).some(k => R[k] < U.cost[k] * n)) return { ok: false, why: 'lacking', at: id, need: lackOf(R, U.cost, n) };
        const each = api.hamUnitSecs(u, x.lv) * 1000; x.train = x.train || [];
        let at = Math.max(now(), x.train.length ? x.train[x.train.length - 1].endAt : 0);
        for (const k of Object.keys(U.cost)) R[k] -= U.cost[k] * n;
        state.people -= n;
        for (let i = 0; i < n; i++) { at += each; x.train.push({ type: u, endAt: at }); }
        stat('trained', n); save(); return { ok: true, n };
      },
      maxRecruit(u) {
        const U = Object.assign({}, D.UNITS[u], { cost: ucost(u) });
        if (state.lv[U.at] < U.need) return 0;
        const R = storeOf(townOf(U.at));   // recruits are paid by the settlement whose barracks train them
        return Math.max(0, Math.min(500, Math.floor(state.people) - 4, ...Object.keys(U.cost).map(k => Math.floor(R[k] / U.cost[k]))));
      },
      canRecruit(u, n = 1) {
        const U = Object.assign({}, D.UNITS[u], { cost: ucost(u) });
        if (state.lv[U.at] < U.need) return { ok: false, why: 'needLevel', n: U.need };
        if (Math.floor(state.people) - 4 < n) return { ok: false, why: 'noPeople' };
        const p = townOf(U.at), R = storeOf(p);
        if (Object.keys(U.cost).some(k => R[k] < U.cost[k] * n)) return { ok: false, why: 'lacking', at: p, need: lackOf(R, U.cost, n) };
        return { ok: true };
      },
      recruit(u, n = 1) {
        sync();
        n = Math.max(1, Math.floor(n));
        const c = api.canRecruit(u, n);
        if (!c.ok) return c;
        const U = Object.assign({}, D.UNITS[u], { cost: ucost(u) }), each = api.unitSecs(u) * 1000;
        let at = Math.max(now(), state.train.length ? state.train[state.train.length - 1].endAt : 0);
        const R = storeOf(townOf(U.at)); for (const k of Object.keys(U.cost)) R[k] -= U.cost[k] * n;
        state.people -= n;   // villagers become soldiers: the same mouths to feed
        for (let i = 0; i < n; i++) { at += each; state.train.push({ type: u, endAt: at }); }
        stat('trained', n);
        save();
        return { ok: true, n };
      },
      /* send part of the army to a place: kind 'raid' (attack a camp or stronghold) or 'scout' (scouts only, reveals the garrison) */
      send(id, sent, kind = 'raid', from = cur) {
        sync();
        const c = prep(id, sent, kind, from);
        if (!c.ok) return c;
        dispatch(id, c.party, kind, now(), false, null, from);
        if (kind === 'scout') stat('scouts');
        save();
        return { ok: true };
      },
      setLang(l) { state.lang = l; save(); },
      welcomed() { state.welcomed = true; save(); },
      /* ---- profile ---- */
      rename(name) { state.name = String(name || '').trim().slice(0, 18); save(); },
      profile() {
        const points = myPoints(), rows = ranking(), title = D.TITLES.filter(x => points >= x[0]).pop()[1];
        return { name: state.name, points, title, rank: rows.findIndex(r => r.me) + 1, of: rows.length, days: Math.max(1, Math.ceil((now() - state.created) / 86400000)), towns: placesOf().length,   /* every settlement: the village, the towns and the small villages */
          forts: FORTS.filter(n => (state.region.nodes[n.id] || {}).held).length, stats: Object.assign({}, state.stats), tech: Object.values(state.tech).reduce((a, b) => a + b, 0), army: soldiers(), attack: powerOf(state.army), defence: homeDefence() };
      },
      seenLog() { state.logSeen = now(); save(); },
      get unread() { return state.log.filter(x => x.at > (state.logSeen || 0)).length; },
      /* ---- hero ---- */
      heroInfo() {
        const h = H(), t = now(), busy = heroBusy(t), fit = heroFit(t), lead = busy === 'raid' ? state.region.marches.find(m => m.hero) : null, mv = busy === 'travel' ? shifts().find(x => x.hero) : null;
        const what = busy || (fit ? 'idle' : 'rest'), until = busy === 'mission' ? h.mission.endAt : busy === 'event' ? h.busyUntil : lead ? lead.backAt : mv ? mv.arriveAt : fit ? 0 : h.hurtUntil;
        return { at: heroAt(), cls: h.cls, lv: h.lv, max: HR.max, xp: h.xp, need: heroNeed(h.lv), pts: h.pts, skills: Object.assign({}, h.skills), gear: Object.assign({}, h.gear), bag: h.bag.map(it => Object.assign({}, it)), bagMax: HR.bag, lead: h.lead, away: !!busy, fit, healAt: h.hurtUntil,
          what, until, to: mv ? mv.to : lead ? lead.node : null, mission: h.mission ? Object.assign({}, h.mission) : null, moved: !!h.moved,
          att: Math.round((heroAtt() - 1) * 100), def: Math.round((skillVal('guard') + gearSum('def')) * 100), loot: Math.round((heroCarry() - 1) * 100), econ: Math.round(skillVal('econ') * 100), save: Math.round(heroSave() * 100), speed: Math.round((heroSpeed() - 1) * 100), luck: Math.round(heroLuck() * 100), xpB: Math.round(gearSum('luck') * 100),
          power: heroPower(), respec: HR.respec, spent: SKILLS.reduce((a, k) => a + h.skills[k], 0),
          skillList: SKILLS.map(k => ({ k, n: h.skills[k], max: HR.skillMax, val: skillVal(k), next: h.skills[k] < HR.skillMax ? skillAt(k, h.skills[k] + 1) : null, cap: skillAt(k, HR.skillMax) })) };
      },
      heroLeads,
      heroSkill(k) { const h = H(); if (h.pts < 1 || !(k in h.skills) || h.skills[k] >= HR.skillMax) return { ok: false }; h.pts--; h.skills[k]++; delete h.moved; rev++; save(); return { ok: true }; },
      /* all skill points back, for dukáty */
      heroRespec() { const h = H(), n = SKILLS.reduce((a, k) => a + h.skills[k], 0); if (!n) return { ok: false, why: 'pickSome' }; const r = pay(HR.respec, 'respec'); if (!r.ok) return r; for (const k of SKILLS) h.skills[k] = 0; h.pts += n; rev++; save(); return { ok: true, n }; },
      heroEquip(i) { const h = H(), it = h.bag[i]; if (!it) return { ok: false }; const old = h.gear[it.slot]; h.gear[it.slot] = it.tier; h.bag.splice(i, 1); if (old) h.bag.push({ slot: it.slot, tier: old }); rev++; save(); return { ok: true }; },
      heroUnequip(slot) { const h = H(); if (!h.gear[slot]) return { ok: false }; if (h.bag.length >= HR.bag) return { ok: false, why: 'bagFull' }; h.bag.push({ slot, tier: h.gear[slot] }); delete h.gear[slot]; rev++; save(); return { ok: true }; },
      /* puts on the best piece of every slot that lies in the chest */
      heroBest() {
        const h = H(); let n = 0;
        for (const sl of SLOTS) { let best = -1; h.bag.forEach((it, i) => { if (it.slot === sl && it.tier > (h.gear[sl] || 0) && (best < 0 || it.tier > h.bag[best].tier)) best = i; }); if (best >= 0) { const it = h.bag[best], old = h.gear[sl]; h.gear[sl] = it.tier; h.bag.splice(best, 1); if (old) h.bag.push({ slot: sl, tier: old }); n++; } }
        if (n) { rev++; save(); } return { ok: n > 0, n };
      },
      heroSell(i) { const h = H(), it = h.bag[i]; if (!it) return { ok: false }; h.bag.splice(i, 1); const silver = HR.sell[it.tier - 1]; give({ silver }); save(); return { ok: true, silver }; },
      /* three equal pieces from the chest make one of the next quality */
      heroMerge(slot, tier) {
        const h = H(), idx = []; h.bag.forEach((it, i) => { if (it.slot === slot && it.tier === tier && idx.length < HR.merge) idx.push(i); });
        if (tier >= 3 || idx.length < HR.merge) return { ok: false, why: 'mergeNeed', n: HR.merge };
        for (const i of idx.reverse()) h.bag.splice(i, 1);
        h.bag.push({ slot, tier: tier + 1, n: 1 }); stat('merged'); save(); return { ok: true, slot, tier: tier + 1 };
      },
      heroSeen() { const h = H(); let any = false; for (const it of h.bag) if (it.n) { delete it.n; any = true; } if (any) save(); },
      heroLead(v) { H().lead = !!v; save(); },
      heroClass(c) { if (D.HEROES.includes(c)) { H().cls = c; save(); } },
      /* the hero rides to another settlement on his own */
      heroGoCheck(to) { return shiftCheck(heroAt(), to, {}, true); },
      heroGo(to) { return api.shift(heroAt(), to, {}, true); },
      /* ---- missions: the board, what a mission promises, sending ---- */
      missionInfo() {
        const h = H(), b = missionBoard();
        return { until: b.until, price: MI.price, running: h.mission ? Object.assign({}, h.mission) : null, list: b.list.map((it, i) => Object.assign({ i, taken: !!it.taken, rare: !!MI.types[it.type].rare }, missionCheck(i))) };
      },
      missionSend(i) {
        sync();
        const c = missionCheck(i); if (!c.ok) return c;
        const h = H(), t = now(), A = armyOf(c.from);
        for (const u of Object.keys(c.escort)) A[u] -= c.escort[u];
        h.mission = { type: c.type, diff: c.diff, startAt: t, endAt: t + c.gain.secs * 1000, p: c.odds.p, from: c.from, escort: c.escort, gain: { res: c.gain.res, xp: c.gain.xp, gear: c.gain.gear, duc: c.gain.duc, ducN: c.gain.ducN, pack: c.gain.pack, packSize: c.gain.packSize, rest: c.gain.rest } };
        h.board.list[i].taken = 1; mark('mission'); stat('missions'); rev++; save();
        return { ok: true, endAt: h.mission.endAt };
      },
      missionRefresh() {
        sync();
        const h = H(), r = pay(MI.price, 'board'); if (!r.ok) return r;
        h.board = { until: now() + MI.refresh * 1000, list: dealMissions() }; save();
        return { ok: true };
      },
      /* ---- the hero event: the table, the milestones, an attempt ---- */
      eventHero() {
        const h = H(), t = now(), ev = evAt(t), e = h.ev && h.ev.k === ev.k ? h.ev : null, st = stamina(t), power = heroPower(), base = e ? e.base : power, score = e ? e.score : 0, rows = evRank(ev, t, score), place = rows.findIndex(r => r.me) + 1;
        return { id: ev.id, k: ev.k, start: ev.start, end: ev.end, skill: EV.skill[ev.id], bonus: evBonus(ev.id), power, per: Math.round(power * (1 + evBonus(ev.id))), roll: EV.roll, secs: EV.secs, xp: Math.round(EV.xp * (1 + MI.xpLv * h.lv) * (1 + gearSum('luck'))),
          stamina: { n: st.n, max: EV.stamina, nextAt: st.n < EV.stamina ? st.at + EV.regen * 1000 : 0, regen: EV.regen }, score, tries: e ? e.tries : 0, place, of: rows.length, rows,
          marks: EV.marks.map((m, i) => ({ need: Math.round(m[0] * base / 10) * 10, reward: m[1], got: !!e && e.marks > i })), places: EV.places, next: evOf(ev.k + 1).id, check: evCheck() };
      },
      eventTry() {
        sync();
        const c = evCheck(); if (!c.ok) return c;
        const h = H(), t = now(), ev = evAt(t), st = stamina(t), power = heroPower();
        if (!h.ev || h.ev.k !== ev.k) h.ev = { k: ev.k, score: 0, tries: 0, base: power, marks: 0 };
        const e = h.ev, pts = Math.max(1, Math.round(power * (1 + evBonus(ev.id)) * (EV.roll[0] + Math.random() * (EV.roll[1] - EV.roll[0])))), won = [];
        if (st.n >= EV.stamina) st.at = t; st.n--;
        e.score += pts; e.tries++; h.busyUntil = t + EV.secs * 1000;
        const xp = heroXp(EV.xp * (1 + MI.xpLv * h.lv), t);
        while (e.marks < EV.marks.length && e.score >= Math.round(EV.marks[e.marks][0] * e.base / 10) * 10) { won.push(grant(EV.marks[e.marks][1], 'hevent', ev.id, heroAt())); e.marks++; }
        stat('eventTries'); rev++; save();
        return { ok: true, pts, xp, won, score: e.score, busyUntil: h.busyUntil };
      },
      /* ---- badges ---- */
      feats() {
        const p = api.profile(), have = k => k === 'towns' ? p.towns : k === 'forts' ? Math.max(p.forts, state.stats.forts || 0) : k === 'tech' ? p.tech : k === 'hero' ? H().lv : k === 'tribe' ? (state.tribe ? 1 : 0) : (state.stats[k] || 0);
        const got = state.feats || {};
        const seen = {};   // every badge also pays dukáty: more for the second and third of a kind
        return D.FEATS.map(f => { const tier = seen[f[1]] = (seen[f[1]] || 0) + 1; return { id: f[0], key: f[1], n: f[2], reward: f[3], duc: E.feat[Math.min(tier, E.feat.length) - 1], have: have(f[1]), done: have(f[1]) >= f[2], claimed: !!got[f[0]] }; });
      },
      claimFeat(id) {
        sync();
        const f = api.feats().find(x => x.id === id);
        if (!f || !f.done || f.claimed) return { ok: false };
        if (f.reward.item) addItem(f.reward.item); else give(f.reward);
        ducat(f.duc, 'feat', f.key + ':' + f.n);
        (state.feats || (state.feats = {}))[id] = true; save();
        return { ok: true, reward: f.reward, duc: f.duc };
      },
      /* ---- inventory ---- */
      useItem(id, town = 'home', force) {
        sync();
        if (!(state.items[id] > 0)) return { ok: false, why: 'noItem' };
        if (D.ITEMS[id] && D.ITEMS[id].pack) {   // a package goes into the settlement being looked at; what would not fit is asked about first
          const i = packInfo(id); if (i.lost > 0 && !force) return { ok: false, why: 'packOver', n: i.lost };
          for (const k of Object.keys(i.fit)) state.res[k] += i.fit[k];
          stat('packs'); state.items[id]--; save(); return { ok: true, gain: i.fit };
        }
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
      reset() { state = fresh(now()); heroRef = null; placeDay = -1; link(); rev++; autoRev = -1; flush(); },
      /* ================= the realm: what the screens (and the coming "Panství" screen) work with =================
         place ids: 'home', 'port' / 'mount' / 'delta', or a small village's id.
         focus(place)            make a settlement the one being looked at (state.res / state.army point at it); returns the id
         cur                     the settlement being looked at
         settlements()           every settlement: { id, kind: 'home'|'town'|'ham', name (small villages only), x, y, level, res, cap,
                                 hidden, rate, army, men (soldiers at home), defence, wall, carts: { all, free }, coming (goods on
                                 the way in), job (what is being built, or null), training (soldiers in the queue), loy (small
                                 villages: 0-100), incoming: [attacks announced against it] }
         distance(a, b)          map pixels between two settlements
         travel(a, b, what)      seconds from a to b: what = 'cart', or a { unit: n } party (the slowest sets the pace)
         hauls() / shifts()      carts on the road ({ from, to, res, carts, startAt, arriveAt, backAt, done }) / soldiers on
                                 the move ({ from, to, units, hero, startAt, arriveAt })
         haulCheck(from, to, res) / haul(...)        may these goods go, how many carts, how long, what would not fit (`over`)
         shiftCheck(from, to, units, hero) / shift(...)   the same for soldiers (ships stay in the harbour)
         incoming()              announced attacks, each with `target` (a place id; a stronghold id for kind 'siege')
         incomingAt(place)       only those against one settlement
         support(place, at)      who can help: every other settlement with soldiers, what it could send, when it would arrive
                                 and whether that is before `at`
         fetchPlan(to, need)     the nearest settlements that can cover { resource: amount } with their free carts
         cartLoad                what one cart carries
         realm()                 settlements() plus what the Panství screen shows (see there): fill, fullIn, going, away, help,
                                 train, build, threat, fav, and for small villages tb / coast / stage
         star(place)             toggle a favourite
         terrain(shares) / landRule / hamTerrain(id, shares) / spotInfo(x, y)   the land under a village (RULE.land)
         recTpl() / setRecTpl(kind, unit, n) / recruitAll(go)   one recruiting template for every idle barracks and stable
         surplusPlan(to, keep)   transports that send everything above a reserve to one settlement */
      focus, get cur() { return cur; }, distance, hauls, shifts, haulCheck, shiftCheck, defenceAt, get cartLoad() { return cartLoad(); },
      has: hasPlace, places: placesOf, posOf: p => { const o = posOf(p); return { x: o.x, y: o.y }; },
      travel: (a, b, what) => what === 'cart' ? cartSecs(a, b) : walkSecs(a, b, what || { spear: 1 }),
      settlements() {
        const s = status(), mu = mults(now()), inc = incoming(), t = now();
        return placesOf().map(p => {
          const o = posOf(p), T = D.TOWNS[p], h = hams()[p], A = armyOf(p), all = cartsOf(p);
          return { id: p, kind: kindOf(p), name: h ? h.name : null, land: h ? h.land : null, x: o.x, y: o.y, level: p === 'home' ? state.lv.hall + 1 : T ? state.lv[T.hall] : hamShape(h).n, res: storeOf(p), cap: capOf(p), hidden: hiddenOf(p),
            rate: rateOf(p, state.lv, s.eff, s.folk, mu), army: A, men: count(A), defence: defenceAt(p), wall: wallOf(p), carts: { all, free: Math.max(0, all - cartsOut(p)) }, coming: onWayTo(p),
            job: h ? (h.job ? { id: h.job.b, to: h.job.to, startAt: h.job.startAt, endAt: h.job.endAt } : null) : jobOf(p), training: h ? h.slots.reduce((a, x) => a + (x && x.train ? x.train.length : 0), 0) : state.train.filter(x => townOf(D.UNITS[x.type].at) === p).length,
            queue: (h ? hamQ(h) : queueOf(p)).map(q => ({ id: q.b || q.id, to: q.to })),
            loy: h ? Math.round(hamLoy(h, t)) : null, hero: heroAt() === p && !heroAway(), incoming: inc.filter(x => x.kind === 'raid' && x.target === p) };
        });
      },
      /* The same list with everything the "Panství" screen shows, one row per settlement:
         fav (starred), tb (the land's bonuses) / coast / stage (small villages), fill (the fullest resource, 0-1) and fullIn (hours
         until the first store overflows at the present output; 0 = already full, Infinity = never), going (goods on the way
         out), away ({ n, parties, units } out on raids), help ({ n, first, units }: reinforcements walking here), train
         (trainInfo), build (buildInfo), threat (a neighbour's nobleman is working on this village: { bot, at }) */
      realm() {
        const rows = api.settlements(), away = awayBy(), going = {}, help = {};
        for (const h of hauls()) if (!h.done) { const g = going[h.from] || (going[h.from] = { wood: 0, stone: 0, silver: 0 }); for (const k of D.RES) g[k] += h.res[k] || 0; }
        for (const x of shifts()) { const g = help[x.to] || (help[x.to] = { n: 0, first: x.arriveAt, units: {} }); g.first = Math.min(g.first, x.arriveAt); for (const u of Object.keys(x.units)) { g.units[u] = (g.units[u] || 0) + x.units[u]; g.n += x.units[u]; } }
        const tk = state.take && hams()[state.take.ham] ? state.take : null, fav = state.fav || {};
        for (const r of rows) {
          const h = hams()[r.id]; let fill = 0, fullIn = Infinity;
          for (const k of D.RES) { fill = Math.max(fill, r.cap ? r.res[k] / r.cap : 0); if (r.res[k] >= r.cap) { if (r.rate[k] > 0) fullIn = 0; } else if (r.rate[k] > 0) fullIn = Math.min(fullIn, (r.cap - r.res[k]) / r.rate[k]); }
          Object.assign(r, { fav: !!fav[r.id], tb: h ? h.tb || null : null, coast: isCoast(r.id), stage: h ? stageOf(h) : 0, fill: Math.min(1, fill), fullIn, going: going[r.id] || { wood: 0, stone: 0, silver: 0 }, away: away[r.id] || { n: 0, parties: 0, units: {} },
            help: help[r.id] || { n: 0, first: 0, units: {} }, train: trainInfo(r.id), build: buildInfo(r.id), threat: tk && tk.ham === r.id ? { bot: tk.bot, at: (state.region.nodes[tk.bot] || {}).nextAttack || 0 } : null });
        }
        return rows;
      },
      star(p) { const f = state.fav || (state.fav = {}); if (f[p]) delete f[p]; else if (hasPlace(p)) f[p] = 1; save(); return !!f[p]; },
      /* ---- the land under a village ---- */
      landRule: RULE.land, terrain,
      /* a village founded (or won) before the land counted gets its bonuses once, from where it stands */
      hamTerrain(id, shares) { const h = hams()[id]; if (!h || h.tb || !shares) return false; h.tb = terrain(shares); rev++; save(); return true; },
      /* everything about a spot for a new village except the land itself (the screen reads that from the picture) */
      spotInfo(x, y) {
        const from = foundFrom(x, y), wb = wayBonus(false), d = a => Math.hypot(a.x - x, a.y - y), reach = RULE.reach * 60 / PACE * wb;
        const own = placesOf().map(p => { const dd = d(posOf(p)); return { id: p, dist: Math.round(dd), cart: Math.max(30, Math.round(dd * PACE * RULE.cartPace / wb / tbx(hams()[p], 'cart'))), walk: Math.max(30, Math.round(dd * PACE / wb)) }; }).sort((a, b) => a.dist - b.dist);
        const bots = D.BOTS.filter(b => !gone(b.id)).map(b => ({ id: b.id, dist: Math.round(d(b)), mood: b.mood, level: botNow(b.id).level, points: botNow(b.id).points })).sort((a, b) => a.dist - b.dist).slice(0, 3);
        let n = 0, rate = 0; for (const c of CAMPS) if (!c.sea && d(c) <= reach) { n++; for (const k of Object.keys(c.loot)) rate += c.loot[k] / c.regen * 60; }
        const forts = FORTS.map(f => ({ id: f.id, dist: Math.round(d(f)), sea: !!f.sea, held: !!(state.region.nodes[f.id] || {}).held })).filter(f => f.dist <= 2 * reach).sort((a, b) => a.dist - b.dist).slice(0, 3);
        return { from, dist: Math.round(d(posOf(from))), secs: api.foundSecs(x, y), own: own.slice(0, 3), bots, camps: { n, rate: Math.round(rate), mins: RULE.reach }, forts, help: own.length ? own[0].walk : 0 };
      },
      /* ---- things done in many settlements at once ---- */
      recTpl: () => JSON.parse(JSON.stringify(recTpl())),
      setRecTpl(kind, u, n) { const tp = recTpl(); if (!tp[kind] || !D.UNITS[u] || !SOLDIER(u) || recKind(u) !== kind) return; tp[kind] = { u, n: Math.max(1, Math.min(500, Math.floor(Number(n) || 1))) }; save(); },
      /* the template goes to every soldiers' building that stands idle: as many as the template says, or as many as that
         settlement can pay and the realm can spare people for. `go` false only tells what would happen. */
      recruitAll(go) {
        if (go) sync();
        const tp = recTpl(), rows = []; let people = Math.floor(state.people) - 4, men = 0;
        const take = (p, u, max, run) => { const U = D.UNITS[u], R = storeOf(p), n = Math.max(0, Math.min(tp[recKind(u)].n, max, people, ...Object.keys(U.cost).map(k => Math.floor(R[k] / U.cost[k])))); if (n < 1) return 0; if (go) { if (!run(n).ok) return 0; } people -= n; men += n; rows.push({ place: p, u, n }); return n; };
        for (const p of placesOf()) {
          const h = hams()[p];
          if (h) h.slots.forEach((x, i) => { if (!x || !HB[x.b].trains || (x.train && x.train.length)) return; const u = tp[x.b === 'hstable' ? 'stable' : 'barr'].u; if (HB[x.b].trains.includes(u) && x.lv >= D.UNITS[u].need) take(p, u, 500, n => api.hamRecruit(p, i, u, n)); });
          else if (!trainInfo(p).n) for (const k of ['barr', 'stable']) { const u = tp[k].u, U = D.UNITS[u]; if (townOf(U.at) === p && state.lv[U.at] >= U.need) take(p, u, 500, n => api.recruit(u, n)); }
        }
        return { ok: men > 0, men, rows, places: new Set(rows.map(r => r.place)).size };
      },
      /* everything above a reserve (a share of each sender's own storage) goes to one settlement, as far as free carts and
         the room under the target's roof allow; nearest senders first. Returns the transports to send with haul(). */
      surplusPlan(to, keep = .5) {
        if (!hasPlace(to)) return { list: [], total: 0 };
        const T = storeOf(to), cap = capOf(to), way = onWayTo(to), room = {}, list = []; let total = 0;
        for (const k of D.RES) room[k] = Math.max(0, Math.floor(cap - T[k] - way[k]));
        for (const q of placesOf().filter(q => q !== to).sort((a, b) => distance(a, to) - distance(b, to))) {
          const R = storeOf(q), qc = capOf(q), res = {}; let carts = Math.max(0, cartsOf(q) - cartsOut(q)) * cartLoad(), sum = 0;
          for (const k of D.RES) { const v = Math.max(0, Math.min(Math.floor(R[k] - keep * qc), carts, room[k])); if (v >= 50) { res[k] = v; carts -= v; room[k] -= v; sum += v; } }
          if (sum) { list.push({ from: q, res, sum, secs: cartSecs(q, to) }); total += sum; }
        }
        return { list, total };
      },
      incomingAt: p => incoming().filter(x => x.kind === 'raid' && x.target === p),
      haul(from, to, res) {
        sync();
        const c = haulCheck(from, to, res); if (!c.ok) return c;
        const R = storeOf(from), t = now(); for (const k of Object.keys(c.res)) R[k] -= c.res[k];
        hauls().push({ from, to, res: c.res, carts: c.carts, startAt: t, arriveAt: t + c.secs * 1000, backAt: t + 2 * c.secs * 1000 });
        rev++; stat('carts'); mark('haul'); save(); return c;
      },
      shift(from, to, units, hero) {
        sync();
        const c = shiftCheck(from, to, units, hero); if (!c.ok) return c;
        const A = armyOf(from), t = now(); for (const u of Object.keys(c.units)) A[u] -= c.units[u];
        const x = { from, to, units: c.units, startAt: t, arriveAt: t + c.secs * 1000 }; if (c.hero) x.hero = 1;
        shifts().push(x); rev++; mark('shift'); save(); return c;
      },
      support(p, at) {
        const t = now(), out = [], hit = new Set(incoming().filter(x => x.kind === 'raid').map(x => x.target));   // a settlement that waits for an attack itself is offered, never ticked
        for (const q of placesOf()) {
          if (q === p) continue;
          const A = armyOf(q), units = {}; let n = 0;
          for (const u of UKEYS) if (A[u] > 0 && !D.UNITS[u].ship && !D.UNITS[u].noble && u !== 'ram') { units[u] = A[u]; n += A[u]; }
          if (!n) continue;
          const secs = walkSecs(q, p, units);
          out.push({ from: q, units, men: n, secs, arriveAt: t + secs * 1000, before: t + secs * 1000 <= at, dist: Math.round(distance(q, p)), hit: hit.has(q) });
        }
        return out.sort((x, y) => x.arriveAt - y.arriveAt);
      },
      fetchPlan(to, need) {
        const left = {}, list = []; let open = 0;
        for (const k of D.RES) if ((need || {})[k] > 0) { left[k] = Math.ceil(need[k]); open += left[k]; }
        for (const q of placesOf().filter(q => q !== to).sort((a, b) => distance(a, to) - distance(b, to))) {
          if (open <= 0) break;
          const R = storeOf(q), res = {}; let room = Math.max(0, cartsOf(q) - cartsOut(q)) * cartLoad(), sum = 0;
          for (const k of Object.keys(left)) { const v = Math.min(left[k], Math.floor(R[k]), room); if (v > 0) { res[k] = v; room -= v; sum += v; } }
          if (!sum) continue;
          for (const k of Object.keys(res)) { left[k] -= res[k]; open -= res[k]; }
          list.push({ from: q, res, secs: cartSecs(q, to) });
        }
        return { list, covered: open <= 0, left };
      }
    };
    return api;
  }
  window.Village = Object.freeze({ create });
})();
