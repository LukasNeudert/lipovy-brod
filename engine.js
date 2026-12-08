/* Village rules. No DOM here. Everything is derived from timestamps, so the village keeps working while the game is closed. */
(() => {
  'use strict';
  const D = window.VillageData;
  const KEY = 'village.save.v1';
  const OFFLINE_MAX = 8 * 3600 * 1000, GROW_MS = 40000, TAX = 3;
  const grow = (base, level, factor) => base * Math.pow(factor, level - 1);
  const curve = (base, level) => level ? Math.round(base * level * Math.pow(1.22, level - 1)) : 0;

  function fresh(time) {
    return { v: 1, at: time, res: { wood: 220, stone: 160, gold: 90 }, people: 4, growAt: time,
      lv: Object.fromEntries(D.ORDER.map(id => [id, 0])), job: null, task: 0, created: time, lang: null };
  }

  function create(options = {}) {
    const now = options.now || Date.now, store = options.memory ? null : localStorage;
    let state = null, away = null;
    try { const o = JSON.parse(store.getItem(KEY)); if (o && o.v === 1 && o.lv && o.res) state = o; } catch { state = null; }
    if (!state) state = fresh(now());
    for (const id of D.ORDER) if (!Number.isFinite(state.lv[id])) state.lv[id] = 0;   // buildings added in later versions
    if (options.demo) {   // showcase village (?demo=10 in the address): never saved, the real game is untouched
      const level = Math.max(1, Math.min(D.MAX_LEVEL, Math.floor(options.demo)));
      for (const id of D.ORDER) state.lv[id] = level;
      state.people = 30 * level; state.res = { wood: 6000 * level, stone: 6000 * level, gold: 4000 * level }; state.task = D.TASKS.length;
    }
    const save = () => { try { store.setItem(KEY, JSON.stringify(state)); } catch {} };

    const cost = (id, level) => Object.fromEntries(Object.entries(D.BUILDINGS[id].cost).map(([k, v]) => [k, Math.round(grow(v, level, 1.6) / 5) * 5]));
    const haste = level => 1 + .08 * level;
    const secs = (id, level) => Math.max(3, Math.round(grow(D.BUILDINGS[id].secs, level, 1.7) / haste(state.lv.stables)));
    const output = (id, level) => level ? Math.round(D.BUILDINGS[id].out * level * Math.pow(1.25, level - 1)) : 0;
    const workers = (id, level) => (D.BUILDINGS[id].workers || 0) * level;
    const beds = level => 4 + curve(D.BUILDINGS.houses.beds, level);
    const feeds = (farm, fishery, mill = 0) => 6 + Math.round((curve(D.BUILDINGS.farm.feeds, farm) + curve(D.BUILDINGS.fishery.feeds, fishery)) * (1 + .1 * mill));
    const storage = (hall, depot) => Math.round(600 * Math.pow(1.6, hall) * (1 + .5 * depot) / 50) * 50;
    const levelCap = hall => Math.min(D.MAX_LEVEL, 2 + hall * 2);
    const tier = level => level >= 6 ? 3 : level >= 3 ? 2 : level >= 1 ? 1 : 0;
    const tools = level => 1 + .1 * level;
    const unlocked = id => state.lv[id] > 0 || state.lv.hall >= (D.BUILDINGS[id].needHall || 0);

    function status(lv = state.lv) {
      const need = D.ORDER.reduce((a, id) => a + workers(id, lv[id]), 0);
      const eff = need > 0 ? Math.min(1, Math.floor(state.people) / need) : 1, boost = tools(lv.smithy), lord = 1 + .05 * lv.castle;
      const rate = { wood: 0, stone: 0, gold: 0 };
      for (const id of D.ORDER) { const m = D.BUILDINGS[id].makes; if (m) rate[m] += output(id, lv[id]) * eff * (m === 'gold' ? 1 : boost) * lord; }
      rate.gold += Math.floor(state.people) * (TAX + lv.tavern);
      return { need, eff, rate, cap: storage(lv.hall, lv.store), room: Math.min(beds(lv.houses), feeds(lv.farm, lv.fishery, lv.windmill)), beds: beds(lv.houses), feeds: feeds(lv.farm, lv.fishery, lv.windmill), levelCap: levelCap(lv.hall), growMs: GROW_MS / (1 + .15 * lv.tavern) };
    }
    /* What a building gives at a level, as rows the panel can compare (current level against the next). */
    function effects(id, level) {
      const lv = Object.assign({}, state.lv, { [id]: level }), B = D.BUILDINGS[id], rows = [];
      if (B.makes) rows.push({ key: 'out_' + B.makes, icon: B.makes, value: output(id, level), unit: 'h' });
      if (id === 'houses') rows.push({ key: 'beds', icon: 'people', value: beds(level) });
      if (id === 'windmill') rows.push({ key: 'fx_food', icon: 'people', value: 10 * level, unit: '%', plus: true });
      if (id === 'stables') rows.push({ key: 'fx_build', icon: 'hammer', value: Math.round((haste(level) - 1) * 100), unit: '%', plus: true });
      if (id === 'castle') rows.push({ key: 'fx_all', icon: 'crest', value: 5 * level, unit: '%', plus: true });
      if (id === 'farm' || id === 'fishery' || id === 'windmill') rows.push({ key: 'feeds', icon: 'people', value: feeds(lv.farm, lv.fishery, lv.windmill) });
      if (id === 'hall' || id === 'store') rows.push({ key: 'storage', icon: 'wood', value: storage(lv.hall, lv.store) });
      if (id === 'hall') rows.push({ key: 'maxLevel', icon: 'hammer', value: levelCap(level) });
      if (id === 'smithy') rows.push({ key: 'fx_tools', icon: 'hammer', value: Math.round((tools(level) - 1) * 100), unit: '%', plus: true });
      if (id === 'tavern') { rows.push({ key: 'fx_tax', icon: 'gold', value: TAX + level, unit: 'h' }); rows.push({ key: 'fx_arrive', icon: 'people', value: 15 * level, unit: '%', plus: true }); }
      if (B.workers) rows.push({ key: 'workers', icon: 'people', value: workers(id, level) });
      return rows;
    }
    function run(from, to) {
      if (to <= from) return;
      const s = status(), hours = (to - from) / 3600000;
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
      if (state.job && state.job.endAt <= time) {
        const at = Math.max(from, state.job.endAt);
        run(from, at); from = at;
        state.lv[state.job.id] = state.job.to; finished.push({ id: state.job.id, level: state.job.to }); state.job = null;
      }
      run(from, time);
      state.at = time;
      return finished;
    }
    function check(id) {
      const lv = state.lv[id], to = lv + 1, s = status();
      if (!unlocked(id)) return { ok: false, why: 'locked', n: (D.BUILDINGS[id].needHall || 0) + 1 };
      if (lv >= D.MAX_LEVEL) return { ok: false, why: 'maxed' };
      if (state.job) return { ok: false, why: state.job.id === id ? 'building' : 'busy' };
      if (id !== 'hall' && to > s.levelCap) return { ok: false, why: 'needHall' };
      const c = cost(id, to);
      if (Object.keys(c).some(k => c[k] > s.cap)) return { ok: false, why: 'needStore' };
      if (Object.keys(c).some(k => state.res[k] < c[k])) return { ok: false, why: 'lacking' };
      return { ok: true };
    }
    function taskInfo() {
      const t = D.TASKS[state.task];
      if (!t) return null;
      const have = t.kind === 'people' ? Math.floor(state.people) : state.lv[t.what];
      return Object.assign({ have, done: have >= t.n }, t);
    }

    const started = now(), gap = started - state.at, before = Object.assign({}, state.res), peopleBefore = state.people;
    const finishedAway = sync(started);
    if (gap > 60000) away = { ms: Math.min(gap, OFFLINE_MAX), gained: Object.fromEntries(D.RES.map(k => [k, Math.floor(state.res[k] - before[k])])), people: Math.floor(state.people - peopleBefore), finished: finishedAway };
    save();

    return {
      get state() { return state; },
      get away() { const a = away; away = null; return a; },
      sync(time) { const f = sync(time); if (f.length) save(); return f; },
      save, status, effects, cost, secs, tier, check, taskInfo, unlocked,
      upgrade(id) {
        sync();
        const c = check(id);
        if (!c.ok) return c;
        const to = state.lv[id] + 1, price = cost(id, to);
        for (const k of Object.keys(price)) state.res[k] -= price[k];
        state.job = { id, to, startAt: now(), endAt: now() + secs(id, to) * 1000 };
        save();
        return { ok: true };
      },
      claim() {
        sync();
        const t = taskInfo();
        if (!t || !t.done) return { ok: false };
        const cap = status().cap;
        for (const k of Object.keys(t.reward)) state.res[k] = Math.max(state.res[k], Math.min(cap * 1.5, state.res[k] + t.reward[k]));
        state.task++; save();
        return { ok: true, reward: t.reward };
      },
      setLang(l) { state.lang = l; save(); },
      reset() { state = fresh(now()); save(); }
    };
  }
  window.Village = Object.freeze({ create });
})();
