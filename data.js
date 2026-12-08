/* Static content: buildings, units, raids, tasks and all texts (Czech + English).
   Economy: three resources (wood, stone, silver) and food. Food is not stored: farms, the fishery and the windmill
   decide how many mouths (villagers + soldiers) the village can feed. */
(() => {
  'use strict';

  /* cost and time grow per level (see engine.js); `max` is the highest level; `needHall` the town-hall level that unlocks it */
  const BUILDINGS = {
    sawmill: { cost: { wood: 40, stone: 30 }, secs: 10, makes: 'wood', out: 120, workers: 2, max: 30 },
    quarry: { cost: { wood: 60, stone: 10 }, secs: 15, makes: 'stone', out: 100, workers: 2, max: 30 },
    mine: { cost: { wood: 80, stone: 50 }, secs: 20, makes: 'silver', out: 80, workers: 2, max: 30 },
    houses: { cost: { wood: 70, stone: 40 }, secs: 15, beds: 6, max: 30 },
    farm: { cost: { wood: 50, stone: 10 }, secs: 12, feeds: 10, workers: 1, max: 30 },
    fishery: { cost: { wood: 60 }, secs: 14, feeds: 7, workers: 1, max: 20 },
    hall: { cost: { wood: 120, stone: 120, silver: 60 }, secs: 40, max: 30 },
    store: { cost: { wood: 100, stone: 70 }, secs: 25, max: 30, needHall: 1 },
    market: { cost: { wood: 80, stone: 60, silver: 40 }, secs: 25, workers: 1, max: 20, needHall: 1 },
    smithy: { cost: { wood: 60, stone: 90, silver: 60 }, secs: 30, workers: 1, max: 20, needHall: 1 },
    tavern: { cost: { wood: 110, stone: 50, silver: 50 }, secs: 30, workers: 1, max: 20, needHall: 1 },
    windmill: { cost: { wood: 120, stone: 80, silver: 30 }, secs: 35, workers: 1, max: 20, needHall: 2 },
    barracks: { cost: { wood: 160, stone: 120, silver: 80 }, secs: 45, max: 20, needHall: 2 },
    lodge: { cost: { wood: 90, stone: 40, silver: 30 }, secs: 30, max: 20, needHall: 2 },
    stables: { cost: { wood: 130, stone: 60, silver: 90 }, secs: 35, max: 20, needHall: 3 },
    vineyard: { cost: { wood: 140, silver: 90 }, secs: 40, workers: 2, max: 20, needHall: 3 },
    castle: { cost: { wood: 400, stone: 600, silver: 300 }, secs: 120, max: 30, needHall: 4 },
    /* the harbour (second settlement, `town: 'port'`): its own map, build queue and hall (needHall = harbour office level);
       stock, people and food are shared with the village */
    phall: { town: 'port', cost: { wood: 300, stone: 300, silver: 200 }, secs: 60, max: 20 },
    pdock: { town: 'port', cost: { wood: 200, stone: 60 }, secs: 30, feeds: 16, workers: 1, max: 20 },
    phouses: { town: 'port', cost: { wood: 220, stone: 140 }, secs: 30, beds: 9, max: 20 },
    pware: { town: 'port', cost: { wood: 300, stone: 220 }, secs: 40, max: 20 },
    ptrade: { town: 'port', cost: { wood: 260, stone: 180, silver: 160 }, secs: 45, makes: 'silver', out: 150, workers: 2, max: 20 },
    pyard: { town: 'port', cost: { wood: 500, stone: 200, silver: 200 }, secs: 60, workers: 2, max: 20, needHall: 1 },
    plight: { town: 'port', cost: { wood: 150, stone: 400, silver: 150 }, secs: 50, max: 20, needHall: 2 },
    /* the mountain town (third settlement, `town: 'mount'`) */
    mhall: { town: 'mount', cost: { wood: 900, stone: 900, silver: 600 }, secs: 90, max: 20 },
    mmine: { town: 'mount', cost: { wood: 700, stone: 300, silver: 200 }, secs: 60, makes: 'stone', out: 320, workers: 3, max: 20 },
    msmelt: { town: 'mount', cost: { wood: 600, stone: 700, silver: 300 }, secs: 70, makes: 'silver', out: 240, workers: 2, max: 20 },
    mhouses: { town: 'mount', cost: { wood: 700, stone: 400 }, secs: 50, beds: 12, max: 20 },
    mpasture: { town: 'mount', cost: { wood: 600, stone: 150 }, secs: 50, feeds: 22, workers: 1, max: 20 },
    mtower: { town: 'mount', cost: { wood: 400, stone: 1200, silver: 400 }, secs: 80, max: 20, needHall: 1 },
    mmonk: { town: 'mount', cost: { wood: 800, stone: 1000, silver: 900 }, secs: 100, workers: 1, max: 20, needHall: 2 },
    /* the fishing town in the river delta (fourth settlement, `town: 'delta'`) */
    dhall: { town: 'delta', cost: { wood: 1400, stone: 1200, silver: 900 }, secs: 110, max: 20 },
    dfish: { town: 'delta', cost: { wood: 900, stone: 250 }, secs: 60, feeds: 28, workers: 1, max: 20 },
    dsmoke: { town: 'delta', cost: { wood: 900, stone: 700, silver: 400 }, secs: 80, makes: 'silver', out: 300, workers: 2, max: 20 },
    dhouses: { town: 'delta', cost: { wood: 1000, stone: 500 }, secs: 60, beds: 14, max: 20 },
    dreed: { town: 'delta', cost: { wood: 500, stone: 400, silver: 300 }, secs: 70, makes: 'wood', out: 420, workers: 3, max: 20 },
    dsalt: { town: 'delta', cost: { wood: 800, stone: 1200, silver: 700 }, secs: 100, workers: 1, max: 20, needHall: 1 },
    dferry: { town: 'delta', cost: { wood: 1500, stone: 900, silver: 900 }, secs: 110, workers: 1, max: 20, needHall: 2 }
  };
  const ORDER = ['sawmill', 'quarry', 'mine', 'houses', 'farm', 'fishery', 'hall', 'store', 'market', 'smithy', 'tavern', 'windmill', 'barracks', 'lodge', 'stables', 'vineyard', 'castle',
    'phall', 'pdock', 'phouses', 'pware', 'ptrade', 'pyard', 'plight',
    'mhall', 'mmine', 'msmelt', 'mhouses', 'mpasture', 'mtower', 'mmonk',
    'dhall', 'dfish', 'dsmoke', 'dhouses', 'dreed', 'dsalt', 'dferry'];
  /* settlements you can found: where on the region map, what it costs, which village level it needs */
  const TOWNS = {   // hall = the building that runs it; name / sub = text keys
    port: { site: 's1', hall: 'phall', name: 'portName', sub: 'foundSub', cost: { wood: 4000, stone: 4000, silver: 2500 }, needHall: 8 },
    mount: { site: 's6', hall: 'mhall', name: 'mountName', sub: 'foundSubMount', cost: { wood: 20000, stone: 20000, silver: 15000 }, needHall: 13 },
    delta: { site: 's4', hall: 'dhall', name: 'deltaName', sub: 'foundSubDelta', cost: { wood: 60000, stone: 50000, silver: 40000 }, needHall: 14 }
  };
  const RES = ['wood', 'stone', 'silver'];
  /* what each building is for, shown on its card */
  const CATS = { cProd: ['sawmill', 'quarry', 'mine', 'mmine', 'msmelt', 'ptrade', 'dsmoke', 'dreed'], cFood: ['farm', 'fishery', 'windmill', 'pdock', 'mpasture', 'dfish', 'dsalt'], cPeople: ['houses', 'phouses', 'mhouses', 'dhouses', 'vineyard'],
    cRule: ['hall', 'phall', 'mhall', 'dhall'], cStore: ['store', 'pware'], cTrade: ['market', 'tavern', 'plight'], cArmy: ['barracks', 'lodge', 'stables', 'castle', 'mtower', 'pyard', 'dferry'], cLore: ['smithy', 'mmonk'] };
  for (const c of Object.keys(CATS)) for (const id of CATS[c]) BUILDINGS[id].cat = c;

  /* Soldiers: recruited from villagers in the building `at` once it reaches level `need`. Each eats like one villager.
     kind: inf (infantry, archers and rams attack as infantry) or cav. att = attack; dInf / dCav = defence against
     infantry / cavalry; carry = loot one soldier brings home. Own values, tuned for this game.
     Roles (every soldier is one mouth, so "per mouth" matters late, "per cost" early):
     - spear: the cheap start. Stops cavalry (dCav 30), carries well for his price - the first farmer on foot.
     - sword: the wall against infantry (dInf 34), slow on the march, poor carrier.
     - axe: the attacker. Most attack per cost of all (30 for 130), nearly no defence.
     - archer: defends evenly against both kinds, so he is the garrison you leave at home; dear for what he attacks with.
     - scout: sees the garrison, the stock and the hourly yield of a place; does not fight or carry.
     - lcav: the farmer. Twice as fast as infantry, carries 3-4 times as much per mouth, hits harder than an axeman per mouth
       but far less per cost (55 for 475), and is weak when attacked at home. (Attack was 70: per mouth and per cost it
       made the axeman pointless; defence 18/24 lowered so that it is clearly not a defender.)
     - hcav: the expensive all-rounder from stables 10: best attack and defence per mouth, worst per cost.
     - ram: cancels walls (two rams = one wall level), slowest on the march, carries nothing.
     - ships only carry soldiers and loot across the sea; the galley also fights. */
  const UNITS = {
    spear: { at: 'barracks', need: 1, kind: 'inf', att: 8, dInf: 14, dCav: 30, carry: 40, cost: { wood: 50, stone: 30, silver: 10 }, secs: 15 },
    sword: { at: 'barracks', need: 3, kind: 'inf', att: 18, dInf: 34, dCav: 12, carry: 24, cost: { wood: 30, stone: 30, silver: 70 }, secs: 22 },
    axe: { at: 'barracks', need: 5, kind: 'inf', att: 30, dInf: 8, dCav: 6, carry: 30, cost: { wood: 60, stone: 30, silver: 40 }, secs: 20 },
    archer: { at: 'lodge', need: 1, kind: 'inf', att: 14, dInf: 30, dCav: 26, carry: 16, cost: { wood: 100, stone: 30, silver: 40 }, secs: 25 },
    scout: { at: 'stables', need: 1, kind: 'cav', att: 0, dInf: 1, dCav: 1, carry: 0, cost: { wood: 50, stone: 50, silver: 20 }, secs: 15 },
    lcav: { at: 'stables', need: 3, kind: 'cav', att: 55, dInf: 14, dCav: 18, carry: 120, cost: { wood: 125, stone: 100, silver: 250 }, secs: 30 },
    hcav: { at: 'stables', need: 10, kind: 'cav', att: 110, dInf: 90, dCav: 50, carry: 70, cost: { wood: 200, stone: 150, silver: 600 }, secs: 60 },
    ram: { at: 'smithy', need: 5, kind: 'inf', att: 4, dInf: 12, dCav: 20, carry: 0, ram: true, cost: { wood: 300, stone: 200, silver: 100 }, secs: 80 },
    /* ships are built in the harbour shipyard and sail only to places across the sea; `hold` = soldiers one ship takes aboard */
    barge: { at: 'pyard', need: 1, kind: 'ship', ship: true, hold: 25, att: 0, dInf: 0, dCav: 0, carry: 200, cost: { wood: 400, stone: 50, silver: 100 }, secs: 60 },
    cog: { at: 'pyard', need: 4, kind: 'ship', ship: true, hold: 60, att: 0, dInf: 0, dCav: 0, carry: 1500, cost: { wood: 1200, stone: 200, silver: 500 }, secs: 150 },
    /* the nobleman leads settlers to found a village anywhere on the map, and wins over a neighbour's village after a won battle */
    noble: { at: 'hall', need: 4, kind: 'inf', noble: true, att: 20, dInf: 30, dCav: 30, carry: 0, cost: { wood: 3000, stone: 3000, silver: 4000 }, secs: 600 },
    galley: { at: 'pyard', need: 8, kind: 'ship', ship: true, hold: 40, att: 260, dInf: 0, dCav: 0, carry: 300, cost: { wood: 1500, stone: 300, silver: 1200 }, secs: 240 }
  };
  /* How fast each unit marches: time to a place = distance on the map × PACE seconds × the slowest unit's factor
     (infantry: 15 minutes per 1000 map pixels; the screens call a map pixel a "hon"). */
  const SPEED = { spear: 1, sword: 1.2, axe: 1, archer: 1, scout: .4, lcav: .5, hcav: .6, ram: 1.8, barge: 1, cog: 1.25, galley: .7, noble: 1.6 };
  /* The region around the village (single-player for now; these become shared places on the server later).
     x, y = position on the world map (map pixels). Marching time follows the distance from the village.
     camp: keeps gathering loot: `loot` is what its store holds at most, and an empty store is full again after `regen`
     minutes (so it yields loot / regen per minute). After a defeat the garrison is weak and is back in full after three times
     `regen`: a store that has just filled up again is still thinly guarded, which is what makes going back worth it.
     (The nearest camps had `regen` 20-100; raised so that one camp yields hundreds per hour, not thousands.)
     fort: neutral stronghold; beat its garrison and it is yours and gives `bonus` (share added to that output).
     site: a place where a second settlement can be founded later. */
  const REGION = [
    { id: 'c1', kind: 'camp', x: 1997, y: 1443, wall: 0, regen: 45, guard: { spear: 5 }, loot: { wood: 300, stone: 100, silver: 100 } },
    { id: 'c2', kind: 'camp', x: 1704, y: 1401, wall: 1, regen: 90, guard: { spear: 14, archer: 6 }, loot: { wood: 800, stone: 800, silver: 500 } },
    { id: 'c3', kind: 'camp', x: 2932, y: 1862, wall: 2, regen: 120, guard: { spear: 20, axe: 12, archer: 8 }, loot: { wood: 1400, stone: 1000, silver: 1200 } },
    { id: 'c4', kind: 'camp', x: 2883, y: 1247, wall: 4, regen: 180, guard: { spear: 25, sword: 25, archer: 14 }, loot: { wood: 1800, stone: 2800, silver: 3000 } },
    { id: 'c5', kind: 'camp', x: 2932, y: 1108, wall: 8, regen: 240, guard: { spear: 60, sword: 50, archer: 40, lcav: 12 }, loot: { wood: 10000, stone: 10000, silver: 8000 } },
    { id: 'c6', kind: 'camp', x: 2625, y: 1094, wall: 14, regen: 480, guard: { spear: 150, sword: 140, archer: 110, hcav: 40 }, loot: { wood: 40000, stone: 40000, silver: 36000 } },
    { id: 'f1', kind: 'fort', x: 2206, y: 1561, wall: 3, guard: { spear: 20, sword: 10, archer: 10 }, bonus: { silver: .1 } },
    { id: 'f2', kind: 'fort', x: 1711, y: 1129, wall: 5, guard: { archer: 40, sword: 20 }, bonus: { wood: .1 } },
    { id: 'f3', kind: 'fort', x: 2206, y: 1129, wall: 6, guard: { spear: 40, sword: 40, archer: 25 }, bonus: { stone: .15 } },
    { id: 'c7', kind: 'camp', x: 3971, y: 1309, wall: 5, regen: 150, guard: { spear: 40, sword: 30, archer: 25 }, loot: { wood: 3000, stone: 4400, silver: 4000 } },
    { id: 'c8', kind: 'camp', x: 4388, y: 2691, wall: 10, regen: 300, guard: { spear: 90, sword: 80, archer: 60, lcav: 25 }, loot: { wood: 16000, stone: 18000, silver: 14000 } },
    { id: 'c9', kind: 'camp', x: 3313, y: 2538, wall: 3, regen: 150, guard: { spear: 30, axe: 20, archer: 15 }, loot: { wood: 2400, stone: 1800, silver: 2200 } },
    { id: 'c10', kind: 'camp', x: 1843, y: 2373, wall: 6, regen: 180, guard: { sword: 45, axe: 35, archer: 30 }, loot: { wood: 5000, stone: 3600, silver: 7000 } },
    { id: 'c11', kind: 'camp', x: 2260, y: 2779, wall: 2, regen: 150, guard: { spear: 25, axe: 25, archer: 10 }, loot: { wood: 1950, stone: 1000, silver: 2500 } },
    { id: 'c12', kind: 'camp', x: 4454, y: 1199, wall: 4, regen: 240, guard: { axe: 60, lcav: 50 }, loot: { wood: 4200, stone: 3500, silver: 6300 } },
    { id: 'f4', kind: 'fort', x: 4015, y: 1638, wall: 7, guard: { spear: 60, sword: 50, archer: 40 }, bonus: { silver: .15 } },
    { id: 'f5', kind: 'fort', x: 4432, y: 1496, wall: 8, guard: { spear: 70, sword: 70, archer: 50, lcav: 10 }, bonus: { wood: .15 } },
    { id: 'f6', kind: 'fort', x: 4235, y: 2209, wall: 9, guard: { spear: 90, sword: 80, archer: 70 }, bonus: { stone: .2 } },
    { id: 'f7', kind: 'fort', x: 3445, y: 1259, wall: 10, guard: { sword: 90, archer: 90, hcav: 15 }, bonus: { silver: .2 } },
    { id: 'c13', sea: true, kind: 'camp', x: 706, y: 1526, wall: 8, regen: 300, guard: { sword: 110, axe: 90, archer: 80 }, loot: { wood: 5600, stone: 19600, silver: 16800 } },
    { id: 'c14', sea: true, kind: 'camp', x: 878, y: 2477, wall: 1, regen: 200, guard: { axe: 70, archer: 40 }, loot: { wood: 8400, stone: 2100, silver: 12600 } },
    { id: 'c15', sea: true, kind: 'camp', x: 432, y: 216, wall: 6, regen: 280, guard: { axe: 140, sword: 60, archer: 50 }, loot: { wood: 9800, stone: 8400, silver: 15400 } },
    { id: 'c16', kind: 'camp', x: 3499, y: 706, wall: 14, regen: 480, guard: { spear: 200, sword: 220, archer: 180, hcav: 60 }, loot: { wood: 28000, stone: 35000, silver: 56000 } },
    { id: 'c17', kind: 'camp', x: 4320, y: 619, wall: 7, regen: 260, guard: { spear: 80, sword: 70, archer: 90 }, loot: { wood: 7000, stone: 12600, silver: 11200 } },
    { id: 'c18', kind: 'camp', x: 4032, y: 864, wall: 5, regen: 220, guard: { spear: 70, axe: 60, archer: 40 }, loot: { wood: 4900, stone: 9800, silver: 7000 } },
    { id: 'f8', sea: true, kind: 'fort', x: 274, y: 1763, wall: 12, guard: { spear: 120, sword: 110, archer: 120 }, bonus: { silver: .25 } },
    { id: 'f9', sea: true, kind: 'fort', x: 230, y: 2664, wall: 9, guard: { spear: 80, sword: 60, archer: 110 }, bonus: { wood: .2 } },
    { id: 'f10', kind: 'fort', x: 2117, y: 432, wall: 13, guard: { spear: 130, sword: 150, archer: 90 }, bonus: { stone: .3 } },
    { id: 'f11', kind: 'fort', x: 2808, y: 518, wall: 10, guard: { spear: 100, sword: 80, archer: 100 }, bonus: { silver: .2, wood: .1 } },
    { id: 'f12', kind: 'fort', x: 3859, y: 173, wall: 15, guard: { spear: 160, sword: 170, archer: 150, hcav: 30 }, bonus: { stone: .2, silver: .2 } },
    { id: 's5', sea: true, kind: 'site', x: 922, y: 1987, needHall: 16 },
    { id: 's6', kind: 'site', x: 3139, y: 490, needHall: 13 },
    { id: 's4', kind: 'site', x: 2677, y: 2209, needHall: 14 },
    { id: 's1', kind: 'site', x: 1815, y: 1722, secs: 600, needHall: 8 },
    { id: 's2', kind: 'site', x: 2388, y: 1806, secs: 500, needHall: 10 },
    { id: 's3', kind: 'site', x: 2597, y: 1275, secs: 900, needHall: 12 },
    /* the eastern land (art/e1, map x 4608..7488): plains, the rock keep, the lake, the stone steppe and the far coast */
    { id: 'c19', kind: 'camp', x: 5178, y: 750, wall: 6, regen: 240, guard: { lcav: 60, spear: 80, archer: 60 }, loot: { wood: 14000, stone: 9000, silver: 16000 } },
    { id: 'c20', kind: 'camp', x: 5538, y: 1605, wall: 7, regen: 240, guard: { spear: 110, sword: 90, archer: 70 }, loot: { wood: 12000, stone: 20000, silver: 18000 } },
    { id: 'c21', kind: 'camp', x: 5328, y: 1920, wall: 6, regen: 200, guard: { axe: 120, archer: 110, spear: 60 }, loot: { wood: 30000, stone: 8000, silver: 12000 } },
    { id: 'c22', kind: 'camp', x: 5388, y: 2370, wall: 9, regen: 300, guard: { spear: 130, sword: 120, archer: 90, lcav: 30 }, loot: { wood: 16000, stone: 34000, silver: 22000 } },
    { id: 'c23', kind: 'camp', x: 5868, y: 2610, wall: 11, regen: 360, guard: { sword: 170, spear: 150, archer: 130, hcav: 25 }, loot: { wood: 24000, stone: 46000, silver: 34000 } },
    { id: 'c24', kind: 'camp', x: 6288, y: 1110, wall: 8, regen: 300, guard: { archer: 160, spear: 120, sword: 80 }, loot: { wood: 26000, stone: 18000, silver: 30000 } },
    { id: 'c25', kind: 'camp', x: 6348, y: 1995, wall: 10, regen: 360, guard: { sword: 160, spear: 140, archer: 120, lcav: 50 }, loot: { wood: 30000, stone: 30000, silver: 40000 } },
    { id: 'c26', kind: 'camp', x: 6078, y: 300, wall: 12, regen: 420, guard: { sword: 200, archer: 180, spear: 150, hcav: 40 }, loot: { wood: 30000, stone: 50000, silver: 50000 } },
    { id: 'c27', kind: 'camp', x: 6828, y: 2460, wall: 12, regen: 420, guard: { axe: 220, sword: 180, archer: 150, lcav: 80 }, loot: { wood: 50000, stone: 40000, silver: 60000 } },
    { id: 'f13', kind: 'fort', x: 5628, y: 1140, wall: 14, guard: { sword: 220, spear: 200, archer: 180, hcav: 50 }, bonus: { stone: .2, silver: .1 } },
    { id: 'f14', sea: true, kind: 'fort', x: 7158, y: 690, wall: 12, guard: { sword: 180, archer: 200, spear: 120 }, bonus: { silver: .25 } },
    /* the volcano land in the far east (art/e3, map x 10368..13248); reached by ship */
    { id: 'c45', sea: true, kind: 'camp', x: 12018, y: 615, wall: 14, regen: 480, guard: { sword: 360, archer: 320, spear: 300 }, loot: { wood: 120000, stone: 90000, silver: 160000 } },
    { id: 'c46', sea: true, kind: 'camp', x: 11238, y: 1110, wall: 13, regen: 480, guard: { axe: 400, archer: 340, spear: 260 }, loot: { wood: 220000, stone: 60000, silver: 100000 } },
    { id: 'c47', sea: true, kind: 'camp', x: 11178, y: 1320, wall: 12, regen: 420, guard: { axe: 340, sword: 300, archer: 260 }, loot: { wood: 160000, stone: 80000, silver: 90000 } },
    { id: 'c48', sea: true, kind: 'camp', x: 11178, y: 1854, wall: 15, regen: 540, guard: { sword: 420, spear: 380, archer: 340, hcav: 80 }, loot: { wood: 140000, stone: 160000, silver: 180000 } },
    { id: 'c49', sea: true, kind: 'camp', x: 12288, y: 1350, wall: 12, regen: 480, guard: { spear: 380, lcav: 200, archer: 300 }, loot: { wood: 130000, stone: 110000, silver: 200000 } },
    { id: 'c50', sea: true, kind: 'camp', x: 12828, y: 1800, wall: 11, regen: 480, guard: { lcav: 260, spear: 320, archer: 280 }, loot: { wood: 90000, stone: 150000, silver: 220000 } },
    { id: 'c51', sea: true, kind: 'camp', x: 12168, y: 2700, wall: 12, regen: 480, guard: { axe: 420, archer: 360, sword: 260 }, loot: { wood: 150000, stone: 120000, silver: 240000 } },
    { id: 'c52', sea: true, kind: 'camp', x: 12588, y: 390, wall: 16, regen: 600, guard: { sword: 480, spear: 420, archer: 400, hcav: 120 }, loot: { wood: 100000, stone: 260000, silver: 260000 } },
    { id: 'f17', sea: true, kind: 'fort', x: 12903, y: 1020, wall: 18, guard: { sword: 460, spear: 420, archer: 380, hcav: 120 }, bonus: { wood: .2, silver: .2 } },
    /* the warm south (art/sa, map y 3072..4608) */
    { id: 'c53', kind: 'camp', x: 1680, y: 3171, wall: 8, regen: 300, guard: { axe: 180, archer: 160, spear: 120 }, loot: { wood: 60000, stone: 20000, silver: 30000 } },
    { id: 'c54', kind: 'camp', x: 2835, y: 3606, wall: 10, regen: 360, guard: { spear: 220, sword: 200, archer: 160 }, loot: { wood: 40000, stone: 60000, silver: 60000 } },
    { id: 'c55', kind: 'camp', x: 3120, y: 3846, wall: 9, regen: 300, guard: { lcav: 120, spear: 200, archer: 160 }, loot: { wood: 50000, stone: 40000, silver: 70000 } },
    { id: 'c56', kind: 'camp', x: 2580, y: 3306, wall: 8, regen: 300, guard: { spear: 200, archer: 180, axe: 120 }, loot: { wood: 70000, stone: 30000, silver: 50000 } },
    { id: 'c57', kind: 'camp', x: 4200, y: 3771, wall: 12, regen: 420, guard: { sword: 280, archer: 240, spear: 220, lcav: 60 }, loot: { wood: 40000, stone: 110000, silver: 80000 } },
    { id: 'c58', kind: 'camp', x: 4260, y: 4176, wall: 11, regen: 420, guard: { lcav: 180, archer: 240, spear: 200 }, loot: { wood: 50000, stone: 60000, silver: 130000 } },
    { id: 'c59', kind: 'camp', x: 1050, y: 4326, wall: 9, regen: 360, guard: { axe: 240, archer: 200, spear: 140 }, loot: { wood: 60000, stone: 50000, silver: 90000 } },
    { id: 'c60', sea: true, kind: 'camp', x: 645, y: 3156, wall: 9, regen: 420, guard: { axe: 260, archer: 220 }, loot: { wood: 70000, stone: 40000, silver: 110000 } },
    { id: 'f18', kind: 'fort', x: 3450, y: 3261, wall: 15, guard: { sword: 320, spear: 280, archer: 260, hcav: 60 }, bonus: { wood: .15, stone: .15 } },
    /* the western archipelago (art/wa, map x -2880..0); all by ship */
    { id: 'c61', sea: true, kind: 'camp', x: -1740, y: 795, wall: 9, regen: 360, guard: { axe: 220, archer: 180, spear: 140 }, loot: { wood: 80000, stone: 30000, silver: 60000 } },
    { id: 'c62', sea: true, kind: 'camp', x: -840, y: 795, wall: 11, regen: 420, guard: { sword: 260, archer: 220, spear: 200 }, loot: { wood: 40000, stone: 90000, silver: 90000 } },
    { id: 'c63', sea: true, kind: 'camp', x: -2160, y: 1245, wall: 10, regen: 420, guard: { axe: 280, archer: 240 }, loot: { wood: 50000, stone: 40000, silver: 140000 } },
    { id: 'c64', sea: true, kind: 'camp', x: -930, y: 1320, wall: 12, regen: 480, guard: { sword: 300, spear: 260, archer: 240, lcav: 60 }, loot: { wood: 110000, stone: 70000, silver: 110000 } },
    { id: 'c65', sea: true, kind: 'camp', x: -690, y: 1860, wall: 11, regen: 420, guard: { axe: 300, archer: 260, spear: 180 }, loot: { wood: 120000, stone: 50000, silver: 90000 } },
    { id: 'c66', sea: true, kind: 'camp', x: -1575, y: 2070, wall: 8, regen: 480, guard: { axe: 320, archer: 200 }, loot: { wood: 60000, stone: 30000, silver: 200000 } },
    { id: 'c67', sea: true, kind: 'camp', x: -1770, y: 2550, wall: 10, regen: 420, guard: { spear: 260, archer: 240, axe: 200 }, loot: { wood: 90000, stone: 70000, silver: 120000 } },
    { id: 'c68', sea: true, kind: 'camp', x: -1080, y: 390, wall: 12, regen: 480, guard: { sword: 300, archer: 280, spear: 220 }, loot: { wood: 70000, stone: 110000, silver: 130000 } },
    { id: 'f19', sea: true, kind: 'fort', x: -2355, y: 1650, wall: 16, guard: { sword: 360, archer: 340, spear: 300 }, bonus: { silver: .3 } },
    /* the volcano mountains in the far north-east corner (art/ne3); by ship */
    { id: 'c96', sea: true, kind: 'camp', x: 11508, y: -1056, wall: 14, regen: 540, guard: { sword: 420, archer: 380, spear: 340 }, loot: { wood: 90000, stone: 220000, silver: 240000 } },
    { id: 'c97', sea: true, kind: 'camp', x: 11268, y: -246, wall: 12, regen: 480, guard: { axe: 420, archer: 340, spear: 260 }, loot: { wood: 240000, stone: 80000, silver: 140000 } },
    { id: 'c98', sea: true, kind: 'camp', x: 12048, y: -582, wall: 15, regen: 540, guard: { sword: 460, spear: 400, archer: 360, hcav: 80 }, loot: { wood: 120000, stone: 200000, silver: 260000 } },
    { id: 'c99', sea: true, kind: 'camp', x: 12918, y: -336, wall: 16, regen: 600, guard: { sword: 500, spear: 440, archer: 420, hcav: 120 }, loot: { wood: 100000, stone: 300000, silver: 300000 } },
    { id: 'f28', sea: true, kind: 'fort', x: 12708, y: -951, wall: 19, guard: { sword: 520, spear: 460, archer: 420, hcav: 140 }, bonus: { stone: .3, silver: .3 } },
    /* the ice strait above the second eastern land (art/ne2) and the river land below the third (art/se3); all by ship */
    { id: 'f26', sea: true, kind: 'fort', x: 8403, y: -1236, wall: 18, guard: { sword: 440, archer: 400, spear: 360 }, bonus: { stone: .25, silver: .25 } },
    { id: 'c89', sea: true, kind: 'camp', x: 9318, y: -456, wall: 12, regen: 480, guard: { axe: 380, archer: 320, spear: 260 }, loot: { wood: 200000, stone: 60000, silver: 120000 } },
    { id: 'c90', sea: true, kind: 'camp', x: 9843, y: -741, wall: 14, regen: 540, guard: { sword: 400, spear: 360, archer: 320 }, loot: { wood: 80000, stone: 200000, silver: 180000 } },
    { id: 'c91', sea: true, kind: 'camp', x: 7923, y: -741, wall: 10, regen: 480, guard: { axe: 340, archer: 300 }, loot: { wood: 90000, stone: 70000, silver: 220000 } },
    { id: 'c92', sea: true, kind: 'camp', x: 10968, y: 3456, wall: 15, regen: 540, guard: { sword: 420, archer: 380, spear: 340, hcav: 80 }, loot: { wood: 160000, stone: 180000, silver: 260000 } },
    { id: 'c93', sea: true, kind: 'camp', x: 11208, y: 4206, wall: 12, regen: 480, guard: { lcav: 260, spear: 340, archer: 300 }, loot: { wood: 120000, stone: 160000, silver: 200000 } },
    { id: 'c94', sea: true, kind: 'camp', x: 12408, y: 3426, wall: 11, regen: 480, guard: { axe: 380, archer: 320, spear: 220 }, loot: { wood: 180000, stone: 80000, silver: 220000 } },
    { id: 'c95', sea: true, kind: 'camp', x: 11958, y: 3486, wall: 12, regen: 480, guard: { axe: 400, archer: 340 }, loot: { wood: 220000, stone: 60000, silver: 180000 } },
    { id: 'f27', sea: true, kind: 'fort', x: 12798, y: 3846, wall: 17, guard: { sword: 440, spear: 400, archer: 360, hcav: 100 }, bonus: { wood: .25, silver: .2 } },
    /* the tundra in the north-east (art/ne) and the gulf coast below the second eastern land (art/se2) */
    { id: 'c81', kind: 'camp', x: 5748, y: -636, wall: 10, regen: 420, guard: { axe: 280, archer: 260, spear: 180 }, loot: { wood: 110000, stone: 40000, silver: 90000 } },
    { id: 'c82', kind: 'camp', x: 5178, y: -681, wall: 9, regen: 420, guard: { lcav: 160, archer: 240, spear: 220 }, loot: { wood: 50000, stone: 70000, silver: 140000 } },
    { id: 'c83', kind: 'camp', x: 6408, y: -966, wall: 13, regen: 480, guard: { sword: 320, archer: 280, spear: 260 }, loot: { wood: 40000, stone: 130000, silver: 150000 } },
    { id: 'c84', kind: 'camp', x: 4998, y: -216, wall: 11, regen: 420, guard: { sword: 280, spear: 260, archer: 220 }, loot: { wood: 60000, stone: 110000, silver: 100000 } },
    { id: 'f23', kind: 'fort', x: 7038, y: -741, wall: 16, guard: { sword: 360, archer: 320, spear: 300, hcav: 60 }, bonus: { stone: .2, silver: .2 } },
    { id: 'c85', sea: true, kind: 'camp', x: 8238, y: 3576, wall: 9, regen: 420, guard: { axe: 300, archer: 260 }, loot: { wood: 80000, stone: 50000, silver: 180000 } },
    { id: 'c86', sea: true, kind: 'camp', x: 8778, y: 3891, wall: 10, regen: 420, guard: { spear: 300, lcav: 160, archer: 240 }, loot: { wood: 70000, stone: 90000, silver: 200000 } },
    { id: 'c87', sea: true, kind: 'camp', x: 9468, y: 3831, wall: 12, regen: 480, guard: { sword: 340, spear: 300, archer: 280 }, loot: { wood: 100000, stone: 140000, silver: 150000 } },
    { id: 'c88', sea: true, kind: 'camp', x: 9108, y: 4326, wall: 11, regen: 480, guard: { lcav: 240, spear: 300, archer: 260 }, loot: { wood: 130000, stone: 90000, silver: 170000 } },
    { id: 'f24', sea: true, kind: 'fort', x: 7788, y: 3711, wall: 15, guard: { sword: 340, archer: 320, spear: 280 }, bonus: { silver: .3 } },
    { id: 'f25', sea: true, kind: 'fort', x: 9918, y: 3486, wall: 17, guard: { sword: 420, spear: 380, archer: 340, hcav: 100 }, bonus: { wood: .2, stone: .2 } },
    /* the southern sea in the south-west corner (art/sw) and the desert in the south-east (art/se) */
    { id: 'c72', sea: true, kind: 'camp', x: -1980, y: 3456, wall: 9, regen: 420, guard: { axe: 260, archer: 220, spear: 160 }, loot: { wood: 90000, stone: 40000, silver: 110000 } },
    { id: 'c73', sea: true, kind: 'camp', x: -2460, y: 3966, wall: 11, regen: 480, guard: { sword: 280, archer: 260, spear: 200 }, loot: { wood: 50000, stone: 130000, silver: 120000 } },
    { id: 'c74', sea: true, kind: 'camp', x: -1110, y: 4011, wall: 8, regen: 480, guard: { axe: 320, archer: 220 }, loot: { wood: 70000, stone: 30000, silver: 220000 } },
    { id: 'c75', sea: true, kind: 'camp', x: -540, y: 3891, wall: 8, regen: 360, guard: { axe: 220, archer: 200, spear: 140 }, loot: { wood: 100000, stone: 30000, silver: 80000 } },
    { id: 'f21', sea: true, kind: 'fort', x: -2355, y: 3171, wall: 15, guard: { sword: 320, archer: 300, spear: 260 }, bonus: { wood: .15, silver: .2 } },
    { id: 'c76', kind: 'camp', x: 6258, y: 3306, wall: 12, regen: 420, guard: { sword: 280, archer: 240, spear: 240 }, loot: { wood: 40000, stone: 140000, silver: 90000 } },
    { id: 'c77', kind: 'camp', x: 5748, y: 3891, wall: 10, regen: 420, guard: { lcav: 180, spear: 260, archer: 220 }, loot: { wood: 90000, stone: 60000, silver: 130000 } },
    { id: 'c78', kind: 'camp', x: 5577, y: 4419, wall: 9, regen: 360, guard: { lcav: 220, archer: 240, spear: 160 }, loot: { wood: 60000, stone: 50000, silver: 170000 } },
    { id: 'c79', kind: 'camp', x: 6723, y: 3756, wall: 10, regen: 420, guard: { axe: 300, archer: 260, sword: 180 }, loot: { wood: 80000, stone: 70000, silver: 150000 } },
    { id: 'c80', kind: 'camp', x: 4728, y: 3546, wall: 11, regen: 420, guard: { sword: 260, spear: 260, archer: 220 }, loot: { wood: 50000, stone: 120000, silver: 100000 } },
    { id: 'f22', kind: 'fort', x: 6468, y: 3801, wall: 17, guard: { sword: 380, spear: 340, archer: 320, hcav: 80 }, bonus: { stone: .2, silver: .25 } },
    /* the frozen sea in the north-west corner (art/nw) */
    { id: 'c69', kind: 'camp', x: -780, y: -1356, wall: 12, regen: 480, guard: { sword: 300, archer: 260, spear: 240 }, loot: { wood: 50000, stone: 120000, silver: 110000 } },
    { id: 'c70', sea: true, kind: 'camp', x: -630, y: -246, wall: 9, regen: 420, guard: { axe: 280, archer: 240 }, loot: { wood: 70000, stone: 40000, silver: 130000 } },
    { id: 'c71', sea: true, kind: 'camp', x: -1785, y: -291, wall: 8, regen: 420, guard: { axe: 260, archer: 220, spear: 120 }, loot: { wood: 60000, stone: 60000, silver: 120000 } },
    { id: 'f20', sea: true, kind: 'fort', x: -1860, y: -981, wall: 17, guard: { sword: 380, archer: 340, spear: 300 }, bonus: { stone: .2, silver: .2 } },
    /* the frozen north beyond the mountains (art/na, map y -1536..0) */
    { id: 'c38', kind: 'camp', x: 2145, y: -696, wall: 9, regen: 300, guard: { axe: 180, archer: 150, spear: 120 }, loot: { wood: 50000, stone: 20000, silver: 30000 } },
    { id: 'c39', kind: 'camp', x: 3150, y: -576, wall: 13, regen: 420, guard: { sword: 260, spear: 220, archer: 180 }, loot: { wood: 30000, stone: 90000, silver: 60000 } },
    { id: 'c40', kind: 'camp', x: 3750, y: -636, wall: 8, regen: 300, guard: { lcav: 120, archer: 200, spear: 160 }, loot: { wood: 40000, stone: 30000, silver: 70000 } },
    { id: 'c41', kind: 'camp', x: 2700, y: -1236, wall: 12, regen: 480, guard: { sword: 300, archer: 240, spear: 240, hcav: 40 }, loot: { wood: 40000, stone: 80000, silver: 110000 } },
    { id: 'c42', kind: 'camp', x: 990, y: -636, wall: 10, regen: 360, guard: { axe: 240, spear: 200, archer: 160 }, loot: { wood: 70000, stone: 50000, silver: 50000 } },
    { id: 'c43', sea: true, kind: 'camp', x: 300, y: -1371, wall: 9, regen: 420, guard: { axe: 260, archer: 220 }, loot: { wood: 60000, stone: 40000, silver: 100000 } },
    { id: 'c44', kind: 'camp', x: 4020, y: -981, wall: 11, regen: 420, guard: { spear: 280, lcav: 140, archer: 220 }, loot: { wood: 60000, stone: 60000, silver: 90000 } },
    { id: 'f16', kind: 'fort', x: 1785, y: -1236, wall: 16, guard: { sword: 340, archer: 300, spear: 280, hcav: 60 }, bonus: { silver: .3 } },
    /* the land beyond the eastern strait (art/e2, map x 7488..10368); everything here is reached by ship */
    { id: 'c28', sea: true, kind: 'camp', x: 7668, y: 1125, wall: 8, regen: 300, guard: { axe: 200, archer: 160, spear: 120 }, loot: { wood: 40000, stone: 30000, silver: 50000 } },
    { id: 'c29', sea: true, kind: 'camp', x: 8208, y: 270, wall: 12, regen: 360, guard: { sword: 240, archer: 220, spear: 180 }, loot: { wood: 50000, stone: 70000, silver: 60000 } },
    { id: 'c30', sea: true, kind: 'camp', x: 8508, y: 720, wall: 12, regen: 360, guard: { spear: 260, sword: 220, archer: 200, lcav: 60 }, loot: { wood: 70000, stone: 60000, silver: 70000 } },
    { id: 'c31', sea: true, kind: 'camp', x: 8703, y: 1215, wall: 13, regen: 420, guard: { sword: 280, spear: 240, archer: 220, lcav: 80 }, loot: { wood: 60000, stone: 80000, silver: 90000 } },
    { id: 'c32', sea: true, kind: 'camp', x: 8388, y: 1410, wall: 10, regen: 360, guard: { archer: 300, axe: 240, spear: 160 }, loot: { wood: 90000, stone: 40000, silver: 70000 } },
    { id: 'c33', sea: true, kind: 'camp', x: 9708, y: 600, wall: 14, regen: 480, guard: { sword: 320, archer: 280, spear: 260, hcav: 60 }, loot: { wood: 80000, stone: 120000, silver: 100000 } },
    { id: 'c34', sea: true, kind: 'camp', x: 10053, y: 1020, wall: 14, regen: 480, guard: { sword: 340, spear: 300, archer: 260, hcav: 80 }, loot: { wood: 100000, stone: 100000, silver: 130000 } },
    { id: 'c35', sea: true, kind: 'camp', x: 9843, y: 1860, wall: 13, regen: 420, guard: { axe: 320, sword: 280, archer: 240, lcav: 100 }, loot: { wood: 120000, stone: 80000, silver: 110000 } },
    { id: 'c36', sea: true, kind: 'camp', x: 8598, y: 2550, wall: 11, regen: 420, guard: { axe: 300, archer: 260, sword: 200 }, loot: { wood: 90000, stone: 70000, silver: 120000 } },
    { id: 'c37', sea: true, kind: 'camp', x: 9558, y: 2700, wall: 12, regen: 420, guard: { lcav: 180, spear: 260, archer: 220 }, loot: { wood: 80000, stone: 90000, silver: 140000 } },
    { id: 'f15', sea: true, kind: 'fort', x: 9768, y: 1380, wall: 16, guard: { sword: 380, spear: 320, archer: 300, hcav: 90 }, bonus: { wood: .15, stone: .15, silver: .15 } }
  ];
  const HOME = { x: 2178, y: 1345 };
  /* Small camps scattered over the whole world (positions from tools/gen_camps.py: seeded, on dry land, away from named
     places; the third number marks a camp that needs ships). Everything else follows from the distance to the village:
     the farther, the bigger the garrison, the store and the hourly yield. Three sorts by who lives there:
     farm (spearmen and archers, mostly wood), den (axemen and spearmen, mostly silver), hunt (archers and swordsmen, stone). */
  const WILD_AT = [[2283,1348],[2137,1245],[2090,1515],[2020,1121],[2377,1144],[2391,1558],[2505,1404],[1844,1406],[2245,962],[2048,960],[1928,1678],[2441,1707],[2245,1801],[1898,972],[2408,939],[2632,1548],[1648,1300],[2227,798],[1674,1568],[2731,1242],[2576,922],[2355,1909],[1792,832],[2050,709],[2827,1386],[2792,1103],[2804,1579],[2627,1849],[2177,2022],[1497,1476],[1886,1977],[2510,1959],[2767,1754],[2748,873],[2572,705],[2146,589],[2407,2076],[2007,2092],[1759,685],[1416,1162],[1371,1310],[2914,1004],[2660,1999],[2266,2165],[1602,752],[2947,1717],[1911,519],[2789,726],[3047,1259],[1772,2132],[2827,1960],[2548,2165],[2486,470],[2682,559],[3101,1517],[1365,843],[2971,791],[1602,488],[2252,2382],[2979,2036],[1968,297],[3148,1809],[2215,231],[2583,2388],[2972,533],[3271,1009],[1345,552],[2822,386],[1997,2492],[3352,1348],[3324,1686],[2927,2284],[1110,1954,1],[1704,171],[1792,2562],[3215,593],[2342,20],[3415,777],[830,1564,1],[2127,2710],[2648,2629],[2884,2520],[3322,2110],[3039,268],[1912,-9],[2456,2717],[3605,1553],[1025,464,1],[3282,388],[3612,1024],[2926,49],[1896,2833],[3615,1863],[3178,2500],[796,2004,1],[580,1280,1],[3544,2184],[3400,2384],[3047,2698],[2646,2893],[634,832,1],[963,259,1],[3818,1267],[3729,804],[598,1810,1],[3618,504],[1577,-213],[2904,2859],[3251,10],[3741,2060],[3480,210],[2073,3079],[3926,1521],[2454,3087],[3905,1775],[3426,2659],[418,903,1],[2802,3051],[3184,2865],[3095,-240],[923,4,1],[3846,542],[3620,2531],[1871,3192],[495,2180,1],[394,1974,1],[2394,-548],[1545,3163],[3681,140],[4072,975],[359,692,1],[4024,1956],[4130,1256],[3827,293],[4102,1699],[3901,2274],[2233,3302],[2810,-526],[1681,-596],[3457,2942],[134,1784,1],[2072,3437],[2004,-744],[346,298,1],[3121,3235],[3318,3131],[1655,3416],[3365,-433],[2863,3371],[1863,3470],[2401,3483],[3914,75],[130,678,1],[4326,1560],[4119,2290],[429,78,1],[4260,1924],[4349,1243],[2613,3490],[4319,858],[3769,2863],[4026,2627],[792,3167,1],[2604,-949],[4499,1712],[2153,3705],[3854,-324],[359,-240,1],[3428,3409],[1337,3617],[4554,797],[2501,3765],[3159,3628],[4521,440],[4693,1257],[1732,3889],[4446,2582],[-411,1338,1],[-403,1858,1],[4035,3224],[4722,2086],[4496,-24],[2943,3982],[4335,3053],[1994,4101],[719,3696,1],[2371,4129],[3448,3831],[3760,3675],[5020,1001],[5009,1795],[5072,1347],[4266,-675],[-688,844,1],[5008,592],[-398,2747,1],[4809,2683],[4175,3525],[-791,1417,1],[5014,2309],[-795,1969,1],[3189,4292],[4021,3877],[5301,761],[2100,4526],[2609,4521],[1754,4523],[-772,2628,1],[-909,408,1],[4798,3231],[4570,3537],[4492,-939],[3751,4196],[5435,1404],[1411,4518],[2941,4522],[773,4299],[5224,2575],[5463,1054],[5047,2986],[5337,336],[5459,1922],[-1171,1116,1],[5412,2260],[-906,-41,1],[-599,3296,1],[3514,4512],[4308,4045],[-463,3635,1],[-667,-748,1],[5669,688],[4047,4401],[5505,-12],[5400,2974],[4959,-966],[5802,1323],[4732,3921],[-1477,1361,1],[-1299,2487,1],[5157,3487],[5792,2076],[5662,2668],[5260,-762],[5944,1635],[-1108,3232,1],[5856,387],[-571,-1334],[-1647,848,1],[5489,3324],[4702,4292],[6015,740],[-329,4332,1],[5934,2454],[4450,4535],[5587,-609],[5159,3966],[6171,1391],[-1646,2601,1],[5939,-91],[5869,2957],[-1626,6,1],[6152,2127],[6200,353],[5934,-502],[5055,4387],[5827,3435],[6351,794],[-2011,708,1],[6246,2629],[-1567,3403,1],[6456,1690],[5834,-912],[-1109,4116,1],[5589,3985],[-2118,2327,1],[5437,4329],[6302,-258],[-2232,1734,1],[6514,2310],[6332,2956],[6710,988],[6781,1466],[-1810,3700,1],[6758,403,1],[6357,3444],[-2080,3305,1],[6119,3883],[5852,4333],[6682,2832],[6628,-392],[-2610,2307,1],[-2137,3635,1],[7059,1126,1],[6955,2486],[6812,3209],[6233,4264],[-2424,3323,1],[6607,3971],[-2074,4255,1],[6899,3656],[7073,-581],[-2602,4103,1],[6905,4350],[7250,3940],[7978,1830,1],[8055,1376,1],[7302,4531,1],[7920,3313,1],[8260,434,1],[7819,3908,1],[8330,2112,1],[8418,879,1],[8512,1401,1],[8468,2578,1],[7795,4486,1],[8710,1926,1],[8337,3614,1],[8329,-1067,1],[8836,2358,1],[8914,1226,1],[8881,359,1],[8715,-552,1],[9017,811,1],[8523,4139,1],[8941,3163,1],[8790,3777,1],[9346,1467,1],[9399,1892,1],[9357,2573,1],[9518,939,1],[8915,4518,1],[9370,-693,1],[9400,3291,1],[9581,257,1],[9215,4069,1],[9915,1127,1],[9802,2789,1],[9883,2347,1],[9988,1720,1],[9838,-263,1],[10021,719,1],[9784,3544,1],[10036,276,1],[9699,3994,1],[10069,3196,1],[10113,-592,1],[10334,2108,1],[9760,4483,1],[10283,2814,1],[10460,355,1],[10207,3607,1],[10518,1728,1],[10541,1234,1],[10544,789,1],[10129,4088,1],[10761,2408,1],[10727,3156,1],[10946,1049,1],[10931,1943,1],[10911,388,1],[10637,3834,1],[10415,4499,1],[11062,2732,1],[11189,1546,1],[11390,1078,1],[11370,243,1],[11191,3462,1],[10922,4430,1],[11475,666,1],[11607,2108,1],[11571,2534,1],[11295,4031,1],[11525,-519,1],[11838,1459,1],[11898,1036,1],[11802,2910,1],[11453,4459,1],[11943,467,1],[11769,3520,1],[11798,-969,1],[12045,-221,1],[11923,4028,1],[12294,1878,1],[12143,3253,1],[12237,2807,1],[12347,1092,1],[11923,4462,1],[12368,277,1],[12549,2220,1],[12536,-176,1],[12398,3905,1],[12413,-1284,1],[12747,2900,1],[12713,-610,1],[12429,4520,1],[12900,1900,1],[12958,1435,1],[12956,2332,1],[12995,445,1],[12957,-65,1],[12847,3554,1],[13148,1043,1],[12942,-1317,1],[12993,4441,1]];
  const WILD_KINDS = [['Dvorec', 'Farmstead', 'farm'], ['Doupě', 'Den', 'den'], ['Chýše', 'Hut', 'hunt'], ['Mlýn', 'Mill', 'farm'], ['Skrýš', 'Hideout', 'den'], ['Hláska', 'Watchpost', 'hunt'], ['Salaš', 'Sheepfold', 'farm'], ['Tábor', 'Camp', 'den'], ['Srub', 'Cabin', 'hunt']];
  const WILD_BY = [['u Tří dubů', 'by the Three Oaks'], ['u Černé skály', 'by the Black Rock'], ['u Vlčí rokle', 'by Wolf Gorge'], ['u Staré vrby', 'by the Old Willow'], ['u Suchého potoka', 'by the Dry Brook'],
    ['u Kamenného kříže', 'by the Stone Cross'], ['u Liščí nory', 'by the Fox Den'], ['u Zlomené borovice', 'by the Broken Pine'], ['u Havraního vrchu', 'by Raven Hill'], ['u Bílého kamene', 'by the White Stone'],
    ['u Jelení studánky', 'by the Deer Spring'], ['u Mokré louky', 'by the Wet Meadow'], ['u Dlouhé meze', 'by the Long Baulk'], ['u Křivé břízy', 'by the Crooked Birch'], ['u Medvědí stopy', 'by the Bear Track'],
    ['u Starého brodu', 'by the Old Ford'], ['u Šibeničního vrchu', 'by Gallows Hill'], ['u Zelené tůně', 'by the Green Pool'], ['u Sovího hájku', 'by Owl Grove'], ['u Pusté stráně', 'by the Bare Slope'],
    ['u Rezavé studny', 'by the Rusty Well'], ['u Kančího dolu', 'by Boar Hollow'], ['u Spálené lípy', 'by the Burnt Linden'], ['u Zaječí paseky', 'by Hare Clearing'], ['u Orlího hnízda', 'by the Eagle’s Nest'],
    ['u Tiché vody', 'by the Still Water'], ['u Hadího kamene', 'by Snake Stone'], ['u Větrné hůrky', 'by Windy Knoll'], ['u Trnkového keře', 'by the Sloe Bush'], ['u Čertovy stěny', 'by the Devil’s Wall'],
    ['u Jalovcové stráně', 'by Juniper Slope'], ['u Ztracené stezky', 'by the Lost Path'], ['u Mechové skály', 'by Mossy Rock'], ['u Dvou jedlí', 'by the Two Firs'], ['u Kozího hřbetu', 'by Goat Ridge'],
    ['u Ptačí louky', 'by Bird Meadow'], ['u Slepého ramene', 'by the Oxbow'], ['u Krvavého pole', 'by the Bloody Field'], ['u Šedého balvanu', 'by the Grey Boulder'], ['u Starého milíře', 'by the Old Charcoal Pile'],
    ['u Rysí skály', 'by Lynx Rock'], ['u Hluboké strže', 'by the Deep Ravine'], ['u Zlaté jámy', 'by the Gold Pit'], ['u Kapradinové rokle', 'by Fern Gorge'], ['u Pastýřova kříže', 'by the Shepherd’s Cross'],
    ['u Tří pramenů', 'by the Three Springs'], ['u Vraního stromu', 'by the Crow Tree'], ['u Padlého obra', 'by the Fallen Giant'], ['u Mlžného sedla', 'by Misty Saddle'], ['u Posledního smrku', 'by the Last Spruce']];
  const WILD_MIX = { farm: [{ spear: .6, archer: .4 }, { wood: .5, stone: .22, silver: .28 }], den: [{ axe: .6, spear: .4 }, { wood: .27, stone: .2, silver: .53 }], hunt: [{ archer: .6, sword: .4 }, { wood: .25, stone: .5, silver: .25 }] };
  const WILD = WILD_AT.map((p, i) => {
    const s = Math.hypot(p[0] - HOME.x, p[1] - HOME.y) / 1000, K = WILD_KINDS[i % WILD_KINDS.length], mix = WILD_MIX[K[2]], by = WILD_BY[(Math.floor(i / WILD_KINDS.length) * 17 + i % WILD_KINDS.length * 5) % WILD_BY.length];
    const men = (2 + 24 * Math.pow(s, 1.35)) * (K[2] === 'hunt' ? .75 : 1), cap = 300 + 1500 * Math.pow(s, 1.6), n = { id: 'w' + (i + 1), kind: 'camp', wild: K[2], x: p[0], y: p[1], wall: Math.min(10, Math.floor(s * 1.2)), regen: Math.round(Math.min(480, 60 + 60 * s)), guard: {}, loot: {}, name: [K[0] + ' ' + by[0], K[1] + ' ' + by[1]] };
    if (p[2]) n.sea = true;
    for (const u of Object.keys(mix[0])) n.guard[u] = Math.max(1, Math.round(men * mix[0][u]));
    if (K[2] === 'den' && s > 3) n.guard.lcav = Math.round(men * .15);   // far dens keep riders
    for (const k of Object.keys(mix[1])) n.loot[k] = Math.round(cap * mix[1][k] / 10) * 10;
    return n;
  });
  /* Small villages: founded anywhere on dry land (or won from a neighbour), eight plots each, the player picks what stands where.
     Stock, food and people are shared with the realm; every barracks and stable trains on its own. */
  const HAM = {
    slots: 8, max: 10, lands: ['plain', 'forest', 'coast', 'rock'],
    names: ['Lhotka', 'Újezd', 'Podlesí', 'Záhoří', 'Višňová', 'Mokřiny', 'Hůrka', 'Borová', 'Stráž', 'Příkopy', 'Javorník', 'Olešná', 'Skalka', 'Dubina', 'Lužná', 'Vrbice', 'Kamenec', 'Zálesí', 'Bukovina', 'Rokytná'],
    B: {
      hstore: { cost: { wood: 300, stone: 300 }, secs: 40 },
      hhouses: { cost: { wood: 250, stone: 150 }, secs: 30, beds: 8 },
      hfarm: { cost: { wood: 220, stone: 80 }, secs: 30, feeds: 13 },
      hsaw: { cost: { wood: 150, stone: 200 }, secs: 30, makes: 'wood', out: 70 },
      hquarry: { cost: { wood: 200, stone: 120 }, secs: 30, makes: 'stone', out: 70 },
      hmine: { cost: { wood: 260, stone: 260 }, secs: 40, makes: 'silver', out: 50 },
      hbarr: { cost: { wood: 400, stone: 300, silver: 200 }, secs: 50, trains: ['spear', 'sword', 'axe', 'archer'] },
      hstable: { cost: { wood: 500, stone: 400, silver: 400 }, secs: 60, trains: ['scout', 'lcav', 'hcav'] },
      hwall: { cost: { wood: 300, stone: 500 }, secs: 50, one: true }   // walls: each level strengthens the village's defence (one per village)
    }
  };
  const WORLD = { left: 0, right: 0,   // regions of the world from west to east: overview picture, folder of sharp squares, width in map pixels
    regions: [
      { lo: 'art/region-lo.jpg', dir: 'art/rg', x: 0, y: 0, w: 4608, h: 3072 },
      { lo: 'art/e1/lo.jpg', dir: 'art/e1/t', x: 4608, y: 0, w: 2880, h: 3072 },
      { lo: 'art/e2/lo.jpg', dir: 'art/e2/t', x: 7488, y: 0, w: 2880, h: 3072 },
      { lo: 'art/na/lo.jpg', dir: 'art/na/t', x: 0, y: -1536, w: 4608, h: 1536 },
      { lo: 'art/e3/lo.jpg', dir: 'art/e3/t', x: 10368, y: 0, w: 2880, h: 3072 },
      { lo: 'art/sa/lo.jpg', dir: 'art/sa/t', x: 0, y: 3072, w: 4608, h: 1536 },
      { lo: 'art/wa/lo.jpg', dir: 'art/wa/t', x: -2880, y: 0, w: 2880, h: 3072 },
      { lo: 'art/nw/lo.jpg', dir: 'art/nw/t', x: -2880, y: -1536, w: 2880, h: 1536 },
      { lo: 'art/sw/lo.jpg', dir: 'art/sw/t', x: -2880, y: 3072, w: 2880, h: 1536 },
      { lo: 'art/se/lo.jpg', dir: 'art/se/t', x: 4608, y: 3072, w: 2880, h: 1536 },
      { lo: 'art/ne/lo.jpg', dir: 'art/ne/t', x: 4608, y: -1536, w: 2880, h: 1536 },
      { lo: 'art/se2/lo.jpg', dir: 'art/se2/t', x: 7488, y: 3072, w: 2880, h: 1536 },
      { lo: 'art/ne2/lo.jpg', dir: 'art/ne2/t', x: 7488, y: -1536, w: 2880, h: 1536 },
      { lo: 'art/se3/lo.jpg', dir: 'art/se3/t', x: 10368, y: 3072, w: 2880, h: 1536 },
      { lo: 'art/ne3/lo.jpg', dir: 'art/ne3/t', x: 10368, y: -1536, w: 2880, h: 1536 }
    ] };   // how many mirrored copies of the region lie to the west and east of the home one
  const REGION_SIZE = [4608, 3072];   // the painted region map (art/region-lo.jpg + the sharp squares in art/rg)
  /* Simulated neighbours (stand-ins for real players until the game runs on a server). Everything about them is
     worked out from the clock: `base` + `rate` say how strong they are and how fast they grow; `mood` decides the
     kind of army they keep (def = defenders, att = raiders who also attack you, mix = a bit of both). */
  const BOTS = [
    { id: 'b1', who: 'Záviš', town: 'Dubová Lhota', x: 2366, y: 1454, base: 2, rate: 1.1, mood: 'mix' },
    { id: 'b2', who: 'Jitřenka', town: 'Bílý Potok', x: 2521, y: 1599, base: 1, rate: .9, mood: 'def' },
    { id: 'b3', who: 'Bivoj', town: 'Medvědí Laz', x: 2006, y: 1259, base: 3, rate: 1.4, mood: 'att' },
    { id: 'b4', who: 'Dobromila', town: 'Tři Lípy', x: 2721, y: 1429, base: 2, rate: 1, mood: 'def' },
    { id: 'b5', who: 'Rarach', town: 'Vlčí Důl', x: 1836, y: 1569, base: 4, rate: 1.6, mood: 'att' },
    { id: 'b6', who: 'Kazimír', town: 'Kamenný Újezd', x: 2441, y: 1229, base: 5, rate: 1.2, mood: 'mix' },
    { id: 'b7', who: 'Ludmila', town: 'Rybná', x: 2096, y: 1929, base: 1, rate: .8, mood: 'def' },
    { id: 'b8', who: 'Černý Petr', town: 'Havraní Skála', x: 2846, y: 1679, base: 6, rate: 1.8, mood: 'att' },
    { id: 'b9', who: 'Světlana', town: 'Zlatá Stoka', x: 2556, y: 1769, base: 3, rate: 1.1, mood: 'mix' },
    { id: 'b10', who: 'hrabě Kuno', town: 'Sokolí Hnízdo', x: 2991, y: 1494, base: 8, rate: 2, mood: 'att' },
    { id: 'b11', who: 'Oldřich', town: 'Stará Huť', x: 1891, y: 1219, base: 2, rate: 1.3, mood: 'mix' },
    { id: 'b12', who: 'Vlasta', town: 'Jelení Brod', x: 2296, y: 1664, base: 1, rate: 1, mood: 'def' },
    { id: 'b13', who: 'Božena', town: 'Jezerná', x: 3236, y: 1444, base: 3, rate: 1.1, mood: 'def' },
    { id: 'b14', who: 'Jaromír', town: 'Dlouhá Mez', x: 3686, y: 1354, base: 4, rate: 1.3, mood: 'mix' },
    { id: 'b15', who: 'Drahoslav', town: 'Orlí Stráň', x: 4186, y: 1354, base: 6, rate: 1.7, mood: 'att' },
    { id: 'b16', who: 'Mlada', town: 'Vřesová', x: 3786, y: 1784, base: 3, rate: 1, mood: 'def' },
    { id: 'b17', who: 'Ctibor', town: 'Kamenice', x: 4336, y: 2024, base: 7, rate: 1.5, mood: 'mix' },
    { id: 'b18', who: 'Vratislav', town: 'Dubina', x: 3436, y: 1924, base: 5, rate: 1.4, mood: 'att' },
    { id: 'b19', who: 'Zdislava', town: 'Rákosná', x: 3036, y: 2274, base: 2, rate: 1, mood: 'def' },
    { id: 'b20', who: 'Kruto', town: 'Suchý Důl', x: 3686, y: 2324, base: 8, rate: 1.9, mood: 'att' },
    { id: 'b21', who: 'Radana', town: 'Bělá', x: 2486, y: 2474, base: 2, rate: .9, mood: 'mix' },
    { id: 'b22', who: 'Slavoj', town: 'Zálesí', x: 2936, y: 2724, base: 4, rate: 1.2, mood: 'mix' },
    { id: 'b23', who: 'Milíč', town: 'Rudná', x: 3836, y: 2724, base: 9, rate: 2.1, mood: 'att' },
    { id: 'b24', who: 'Bohdana', town: 'Písečná', x: 2156, y: 2204, base: 1, rate: .9, mood: 'def' }
  ];
  const MOODS = { def: { spear: 3, sword: 2, archer: 3 }, att: { spear: 1, axe: 4, lcav: 1 }, mix: { spear: 2, sword: 1, axe: 2, archer: 1 } };

  const TASKS = [
    { id: 't1', kind: 'level', what: 'sawmill', n: 1, reward: { wood: 60, stone: 60 } },
    { id: 't2', kind: 'level', what: 'quarry', n: 1, reward: { wood: 80, stone: 40 } },
    { id: 't3', kind: 'level', what: 'houses', n: 1, reward: { wood: 80, stone: 60 } },
    { id: 't4', kind: 'level', what: 'farm', n: 1, reward: { wood: 60, silver: 40 } },
    { id: 't5', kind: 'level', what: 'mine', n: 1, reward: { stone: 100, silver: 60 } },
    { id: 't6', kind: 'level', what: 'sawmill', n: 2, reward: { stone: 120 } },
    { id: 't7', kind: 'level', what: 'fishery', n: 1, reward: { wood: 100, silver: 40 } },
    { id: 't8', kind: 'people', n: 12, reward: { silver: 120 } },
    { id: 't9', kind: 'level', what: 'hall', n: 1, reward: { wood: 200, stone: 200, silver: 100 } },
    { id: 't10', kind: 'level', what: 'store', n: 1, reward: { stone: 250 } },
    { id: 't11', kind: 'level', what: 'market', n: 1, reward: { wood: 200, silver: 80 } },
    { id: 't12', kind: 'level', what: 'smithy', n: 1, reward: { wood: 200, silver: 80 } },
    { id: 't13', kind: 'level', what: 'tavern', n: 1, reward: { silver: 200 } },
    { id: 't14', kind: 'level', what: 'mine', n: 3, reward: { wood: 300 } },
    { id: 't15', kind: 'people', n: 25, reward: { silver: 250 } },
    { id: 't16', kind: 'level', what: 'hall', n: 2, reward: { wood: 400, stone: 400 } },
    { id: 't17', kind: 'level', what: 'barracks', n: 1, reward: { silver: 300, wood: 200 } },
    { id: 't18', kind: 'army', n: 5, reward: { silver: 300 } },
    { id: 't19', kind: 'level', what: 'lodge', n: 1, reward: { stone: 300 } },
    { id: 't20', kind: 'level', what: 'windmill', n: 1, reward: { silver: 300 } },
    { id: 't21', kind: 'level', what: 'hall', n: 3, reward: { wood: 800, stone: 800 } },
    { id: 't22', kind: 'level', what: 'stables', n: 1, reward: { wood: 600 } },
    { id: 't23', kind: 'level', what: 'vineyard', n: 1, reward: { stone: 900 } },
    { id: 't24', kind: 'people', n: 45, reward: { silver: 700 } },
    { id: 't25', kind: 'level', what: 'houses', n: 6, reward: { wood: 900, stone: 700 } },
    { id: 't26', kind: 'level', what: 'hall', n: 4, reward: { wood: 1500, stone: 1500, silver: 800 } },
    { id: 't27', kind: 'level', what: 'castle', n: 1, reward: { silver: 2000 } },
    { id: 't28', kind: 'army', n: 40, reward: { silver: 2500 } },
    { id: 't29', kind: 'people', n: 90, reward: { silver: 2500 } },
    { id: 't30', kind: 'level', what: 'hall', n: 6, reward: { wood: 5000, stone: 5000, silver: 3000 } },
    { id: 't31', kind: 'level', what: 'castle', n: 5, reward: { wood: 12000, stone: 12000 } },
    { id: 't32', kind: 'level', what: 'hall', n: 10, reward: { wood: 30000, stone: 30000, silver: 20000 } },
    /* the realm: strongholds, the harbour, the islands. kinds: forts (hold n strongholds), town (found it), raid (plunder that camp once) */
    { id: 't33', kind: 'forts', n: 1, reward: { silver: 4000 } },
    { id: 't34', kind: 'town', what: 'port', n: 1, reward: { wood: 4000, stone: 4000 } },
    { id: 't35', kind: 'level', what: 'pdock', n: 1, reward: { wood: 1500, silver: 800 } },
    { id: 't36', kind: 'level', what: 'phouses', n: 1, reward: { stone: 1500, silver: 800 } },
    { id: 't37', kind: 'level', what: 'ptrade', n: 1, reward: { wood: 2000, stone: 2000 } },
    { id: 't38', kind: 'level', what: 'phall', n: 2, reward: { wood: 3000, stone: 3000, silver: 1500 } },
    { id: 't39', kind: 'level', what: 'pyard', n: 1, reward: { silver: 4000 } },
    { id: 't40', kind: 'raid', what: 'c14', n: 1, reward: { wood: 5000, stone: 5000 } },
    { id: 't41', kind: 'level', what: 'pware', n: 3, reward: { wood: 6000, stone: 6000 } },
    { id: 't42', kind: 'forts', n: 3, reward: { silver: 9000 } },
    { id: 't43', kind: 'level', what: 'plight', n: 1, reward: { silver: 6000 } },
    { id: 't44', kind: 'level', what: 'phall', n: 5, reward: { wood: 12000, stone: 12000, silver: 8000 } },
    { id: 't45', kind: 'raid', what: 'c13', n: 1, reward: { silver: 15000 } },
    { id: 't46', kind: 'level', what: 'pyard', n: 5, reward: { wood: 15000, stone: 10000 } },
    { id: 't47', kind: 'forts', n: 6, reward: { wood: 20000, stone: 20000, silver: 20000 } },
    { id: 't48', kind: 'level', what: 'phall', n: 10, reward: { wood: 40000, stone: 40000, silver: 25000 } },
    { id: 't49', kind: 'raid', what: 'c16', n: 1, reward: { silver: 60000 } },
    { id: 't50', kind: 'forts', n: 12, reward: { wood: 100000, stone: 100000, silver: 100000 } },
    /* the mountain town and research */
    { id: 't51', kind: 'tech', n: 6, reward: { silver: 20000 } },
    { id: 't52', kind: 'town', what: 'mount', n: 1, reward: { wood: 30000, stone: 30000 } },
    { id: 't53', kind: 'level', what: 'mmine', n: 1, reward: { wood: 12000, silver: 8000 } },
    { id: 't54', kind: 'level', what: 'mpasture', n: 1, reward: { stone: 12000, silver: 8000 } },
    { id: 't55', kind: 'level', what: 'msmelt', n: 1, reward: { wood: 15000, stone: 15000 } },
    { id: 't56', kind: 'level', what: 'mhall', n: 3, reward: { wood: 30000, stone: 30000, silver: 20000 } },
    { id: 't57', kind: 'level', what: 'mmonk', n: 1, reward: { silver: 40000 } },
    { id: 't58', kind: 'level', what: 'mtower', n: 5, reward: { wood: 50000, stone: 80000 } },
    { id: 't59', kind: 'tech', n: 30, reward: { wood: 120000, stone: 120000, silver: 120000 } },
    { id: 't60', kind: 'level', what: 'mhall', n: 10, reward: { wood: 200000, stone: 200000, silver: 150000 } },
    /* the fishing town in the delta */
    { id: 't61', kind: 'town', what: 'delta', n: 1, reward: { wood: 80000, stone: 60000 } },
    { id: 't62', kind: 'level', what: 'dfish', n: 1, reward: { wood: 30000, silver: 20000 } },
    { id: 't63', kind: 'level', what: 'dreed', n: 1, reward: { stone: 30000, silver: 20000 } },
    { id: 't64', kind: 'level', what: 'dsmoke', n: 1, reward: { wood: 40000, stone: 40000 } },
    { id: 't65', kind: 'level', what: 'dhall', n: 3, reward: { wood: 80000, stone: 80000, silver: 50000 } },
    { id: 't66', kind: 'level', what: 'dsalt', n: 3, reward: { silver: 100000 } },
    { id: 't67', kind: 'level', what: 'dferry', n: 5, reward: { wood: 150000, stone: 150000 } },
    { id: 't68', kind: 'level', what: 'dhall', n: 10, reward: { wood: 400000, stone: 400000, silver: 300000 } }
  ];
  /* Things that happen in the village now and then. gain: hours of your own output of that resource, given at once;
     boost: prod = all output x mult, grow = settlers arrive x mult, for `mins`; people: settlers who join if there is room. */
  const EVENTS = [
    { id: 'e_harvest', boost: { kind: 'prod', mult: 1.3, mins: 60 } },
    { id: 'e_feast', boost: { kind: 'grow', mult: 2.5, mins: 90 } },
    { id: 'e_pilgrims', people: 4 },
    { id: 'e_vein', gain: { silver: 2 } },
    { id: 'e_timber', gain: { wood: 2.5 } },
    { id: 'e_stone', gain: { stone: 2.5 } },
    { id: 'e_caravan', gain: { wood: 1, stone: 1, silver: 1 } },
    { id: 'e_ship', town: 'port', gain: { wood: 1.5, stone: 1.5, silver: 3 } },
    { id: 'e_offer', offer: true }   // a neighbour offers a swap: a tenth of your storage of one resource for more of another
  ];
  /* Research in the smithy: one study at a time, up to level 10; a study cannot outrun the smithy's own level.
     `per` = bonus per level (as a share); cost and time grow by half with every level. */
  const RESEARCH = {
    r_blades: { per: .04, cost: { wood: 120, stone: 80, silver: 220 }, secs: 150 },
    r_armour: { per: .04, cost: { wood: 80, stone: 160, silver: 220 }, secs: 150 },
    r_tools: { per: .03, cost: { wood: 200, stone: 200, silver: 150 }, secs: 180 },
    r_carts: { per: .06, cost: { wood: 260, stone: 60, silver: 120 }, secs: 120 },
    r_boots: { per: .03, cost: { wood: 100, stone: 60, silver: 180 }, secs: 120 },
    r_masonry: { per: .03, cost: { wood: 150, stone: 300, silver: 150 }, secs: 180 }
  };
  /* Things kept in the inventory and used when the player chooses. pic = a picture already in the game. */
  const ITEMS = {
    i_chest: { pic: 'art/events/daily.jpg' },        // a fifth of the storage of every resource
    i_harvest: { pic: 'art/events/e_harvest.jpg' },  // all output +30 % for an hour
    i_builders: { pic: 'art/tech/r_masonry.jpg' },   // finishes the construction running in this settlement
    i_drill: { pic: 'art/items/i_drill.jpg' },         // finishes all training at once
    i_truce: { pic: 'art/items/i_truce.jpg' },      // no raids or sieges against you for eight hours
    i_horn: { pic: 'art/items/i_horn.jpg' }            // the next attack you send fights 20 % harder
  };
  /* A tribe's totem: the one bonus all its members share. It starts at 8 % and gains 1 % with each tribe level. */
  const TOTEMS = ['wood', 'stone', 'silver', 'war', 'guard', 'trade'];
  /* three tribes the neighbours have founded themselves (for the tribe ranking) */
  const TRIBES = [{ id: 'tr1', name: 'Vlčí smečka', members: ['b1', 'b4', 'b9', 'b15', 'b20', 'b23'] }, { id: 'tr2', name: 'Bratrstvo brodu', members: ['b2', 'b6', 'b12', 'b13', 'b19'] }, { id: 'tr3', name: 'Kupecký spolek', members: ['b3', 'b7', 'b14', 'b16', 'b22'] }];
  /* the player's title by points */
  const TITLES = [[0, 'tl_0'], [300, 'tl_1'], [1500, 'tl_2'], [6000, 'tl_3'], [20000, 'tl_4'], [60000, 'tl_5'], [150000, 'tl_6']];
  /* The hero: three looks to choose from, three skills, three pieces of gear in three qualities.
     GEAR values = the bonus of quality 1, 2, 3 (weapon: attack, armour: defence, charm: loot carried home). */
  const HEROES = ['knight', 'huntress', 'steward'];
  const GEAR = { weapon: [.04, .08, .14], armour: [.04, .08, .14], charm: [.1, .2, .35] };
  /* Badges: [id, what is counted, how many, reward]. Counted: lifetime stats, or towns / forts / tech / hero level / tribe. */
  const FEATS = [
    ['f_build1', 'built', 10, { silver: 300 }], ['f_build2', 'built', 60, { silver: 4000 }], ['f_build3', 'built', 200, { item: 'i_builders' }],
    ['f_train1', 'trained', 50, { silver: 500 }], ['f_train2', 'trained', 500, { item: 'i_drill' }], ['f_train3', 'trained', 3000, { silver: 30000 }],
    ['f_win1', 'wins', 1, { silver: 300 }], ['f_win2', 'wins', 25, { item: 'i_horn' }], ['f_win3', 'wins', 150, { silver: 40000 }],
    ['f_loot1', 'loot', 10000, { item: 'i_chest' }], ['f_loot2', 'loot', 250000, { silver: 25000 }],
    ['f_def1', 'defended', 5, { item: 'i_truce' }], ['f_fort1', 'forts', 1, { silver: 2000 }], ['f_fort2', 'forts', 6, { silver: 30000 }],
    ['f_town1', 'towns', 2, { item: 'i_builders' }], ['f_town2', 'towns', 3, { silver: 50000 }], ['f_tech1', 'tech', 10, { item: 'i_harvest' }],
    ['f_hero1', 'hero', 5, { silver: 3000 }], ['f_hero2', 'hero', 15, { silver: 40000 }], ['f_tribe1', 'tribe', 1, { item: 'i_chest' }]
  ];
  /* share of the storage each day of the daily-reward streak gives (wood and stone; silver gets 70 % of it) */
  const DAILY = [.08, .1, .12, .15, .18, .22, .4];

  const TEXT = {
    cs: {
      village: 'Lipový Brod', level: 'Úroveň', wood: 'Dřevo', stone: 'Kámen', silver: 'Stříbro', food: 'Jídlo', people: 'Obyvatelé',
      sawmill: 'Vodní pila', quarry: 'Kamenolom', mine: 'Stříbrný důl', houses: 'Chalupy', farm: 'Statek', fishery: 'Rybárna', hall: 'Kaple a radnice',
      store: 'Sklad', market: 'Tržiště', smithy: 'Kovárna', tavern: 'Hospoda', windmill: 'Větrný mlýn', barracks: 'Kasárny', lodge: 'Hájovna',
      stables: 'Stáje', vineyard: 'Vinice', castle: 'Tvrz',
      d_sawmill: 'Řeže klády na prkna. Dřevo potřebuje každá stavba.',
      d_quarry: 'Láme kámen ze skály pod vodopádem.',
      d_mine: 'Stříbro ze skály. Platí se jím řemeslníci i vojáci.',
      d_houses: 'Bydlení pro osadníky. Bez lidí nemá kdo pracovat ani bojovat.',
      d_farm: 'Živí osadu. Kolik krků uživíš, tolik lidí a vojáků můžeš mít.',
      d_fishery: 'Ryby z řeky uživí další krky.',
      d_hall: 'Srdce osady. Zvyšuje úroveň osady, zrychluje stavbu a dovolí vyšší úrovně ostatních budov.',
      d_store: 'Víc místa na suroviny a úkryt, který nájezdník nevyrabuje.',
      d_market: 'Směna surovin. Čím větší trh, tím lepší kurz.',
      d_smithy: 'Lepší zbraně a zbroj pro celé vojsko. Staví se tu i beranidla.',
      d_tavern: 'Kde se pije, tam se platí: z každého obyvatele je víc stříbra.',
      d_windmill: 'Mele obilí na mouku: statek i rybárna uživí víc krků.',
      d_barracks: 'Výcvik pěchoty. Odtud vyráží vojsko na výpravy.',
      d_lodge: 'Lovci a hajní z lesa. Cvičí se tu lučištníci.',
      d_stables: 'Koně pro zvědy a jízdu.',
      d_vineyard: 'Dobré víno, spokojení lidé: noví osadníci přicházejí rychleji.',
      d_castle: 'Hradby a sídlo pána. Chrání osadu před nájezdy.',
      build: 'Postavit', upgrade: 'Vylepšit', building: 'Staví se', busy: 'Stavitelé už pracují jinde', notBuilt: 'Nepostaveno',
      cost: 'Cena', costUp: 'Cena vylepšení', time: 'Doba stavby', maxed: 'Nejvyšší úroveň', needHall: 'Nejdřív vylepši kapli a radnici',
      lacking: 'Chybí suroviny', perHour: '/ h', out_wood: 'Výroba dřeva', out_stone: 'Těžba kamene', out_silver: 'Těžba stříbra',
      workers: 'Pracovníci', beds: 'Lůžka', feeds: 'Uživí krků', storage: 'Kapacita skladu', maxLevel: 'Strop ostatních budov',
      fx_speed: 'Rychlost stavby', fx_hide: 'Úkryt před nájezdem', fx_rate: 'Kurz směny', fx_arms: 'Síla vojska', fx_tax: 'Stříbro z obyvatele',
      fx_food: 'Bonus jídla', fx_arrive: 'Rychlost příchodu lidí', fx_train: 'Rychlost výcviku', fx_wall: 'Obrana osady',
      locked: 'Odemkne se s úrovní osady {n}', needStore: 'Cena se nevejde do skladu – zvětši sklad nebo radnici',
      task: 'Úkol osady', taskDone: 'Splněno – vyzvednout', reward: 'Odměna', allTasks: 'Osada vzkvétá', allTasksSub: 'Všechny úkoly splněny',
      t_level1: 'Postav: {b}', t_level: '{b} na úroveň {n}', t_people: 'Měj {n} obyvatel', t_army: 'Měj {n} vojáků',
      research: 'Výzkum', study: 'Zkoumat', studying: 'Zkoumá se', needSmithy: 'Kovárna na úroveň {n}', studyBusy: 'Kovárna už něco zkoumá',
      r_blades: 'Kalené čepele', rd_blades: 'útok vojska', r_armour: 'Kroužková zbroj', rd_armour: 'obrana vojska', r_tools: 'Lepší nářadí', rd_tools: 'výroba dřeva, kamene a stříbra',
      r_carts: 'Nákladní vozy', rd_carts: 'kořist, kterou vojsko unese', r_boots: 'Pevné boty', rd_boots: 'rychlost pochodu', r_masonry: 'Stavitelské umění', rd_masonry: 'rychlost stavby',
      t_forts1: 'Dobuď první tvrz', t_forts: 'Drž {n} tvrzí', t_town: 'Založ osadu: {b}', t_raid: 'Vyplen: {b}', t_tech: 'Měj {n} úrovní výzkumu',
      daily: 'Denní odměna', dailySub: 'Den {n} ze 7. Přijď každý den, odměna roste; sedmý den je největší.', dailyTake: 'Vyzvednout', dailyDay: 'Den',
      event: 'Událost', eventTake: 'Přijmout', eventLeft: 'Nabídka platí ještě', boostOn: 'Běží',
      e_harvest: 'Dobrá úroda', ed_harvest: 'Počasí přeje a všem jde práce od ruky. Hodinu vyrábíš o 30 % víc.',
      e_feast: 'Slavnost v osadě', ed_feast: 'O slavnosti se mluví v celém kraji. Hodinu a půl přicházejí noví obyvatelé mnohem rychleji.',
      e_pilgrims: 'Poutníci', ed_pilgrims: 'Skupina poutníků se chce v osadě usadit.',
      e_vein: 'Nová žíla', ed_vein: 'Havíři narazili na bohatou stříbrnou žílu.',
      e_timber: 'Polom v lese', ed_timber: 'Vichr porazil kus lesa. Stačí dřevo svézt.',
      e_stone: 'Sesuv v lomu', ed_stone: 'Ve skále se uvolnila stěna a kámen leží připravený.',
      e_caravan: 'Kupecká karavana', ed_caravan: 'Kupci platí za nocleh zbožím.',
      e_ship: 'Loď v přístavu', ed_ship: 'V Tiché zátoce zakotvila kupecká koga s plným podpalubím.',
      ud_spear: 'Levný obránce. Kopí zastaví jízdu, proti pěchotě je slabší. Základ každé posádky.', ud_sword: 'Pevná obrana proti pěchotě a slušný útok. Proti jízdě potřebuje kopiníky po boku.', ud_axe: 'Čistý útok. Skoro se neubrání, ale tábory dobývá nejlevněji.', ud_archer: 'Dobře brání proti pěchotě i jízdě. Na výpravách toho moc neunese.',
      ud_scout: 'Nejrychlejší jezdec. Nebojuje, ale zjistí posádku a zásoby cíle dřív, než pošleš vojsko.', ud_lcav: 'Rychlý útok a největší kořist na jednoho vojáka. Ideální na vzdálené tábory.', ud_hcav: 'Nejsilnější jednotka: drtivý útok a výborná obrana. Drahá a hladová.', ud_ram: 'Pomalé, ale boří hradby: každá dvě beranidla zruší jednu úroveň opevnění cíle.', ud_barge: 'Malá loď s plachtou a vesly. Převeze 25 vojáků přes moře a odveze trochu kořisti.', ud_cog: 'Břichatá kupecká loď. Pomalejší, ale vezme 60 vojáků a obrovský náklad kořisti.', ud_galley: 'Rychlá válečná loď s beranem na přídi. Sama bojuje, veze 40 vojáků a zrychlí celou plavbu, když pluje bez pomalých lodí.',
      defInf: 'obrana proti pěchotě', defCav: 'obrana proti jízdě', speedL: 'rychlost pochodu', trainTime: 'doba výcviku', where: 'verbuje se', kindInf: 'pěchota', kindCav: 'jízda', kindShip: 'loď', holdL: 'vojáků na palubě', holdNow: 'Místa na lodích', needFleet: 'Přes moře potřebuješ lodě – postav je v loděnici', needHold: 'Na lodích není dost místa – uber vojáky, nebo přidej lodě', buildShip: 'Postavit', shipsOnly: 'pluje jen přes moře',
      maxBtn: 'max', allIn: 'vše za', armyView: 'Přehled vojska', inTraining: 've výcviku', awayNow: 'na výpravě', marchOut: 'na cestě tam', marchBack: 'vrací se', marchScout: 'zvědové na cestě', pickAll: 'Vše', pickNone: 'Nic',
      welcome: 'Vítej v Lipovém Brodě', letsGo: 'Jdeme na to', tip1: 'Klepni na prázdnou parcelu a postav budovu. Pila, lom a důl dávají suroviny, i když hru zavřeš.', tip2: 'Úkol vlevo dole ti vždy poradí další krok a přidá odměnu.', tip3: 'Chalupy a statek přivedou lidi. Bez lidí budovy nepracují naplno.', tip4: 'Později postavíš kasárny, vyrazíš na mapu kraje a založíš další osady.',
      cProd: 'Výroba surovin', cFood: 'Jídlo', cPeople: 'Obyvatelé', cRule: 'Správa osady', cStore: 'Sklady', cTrade: 'Obchod a stříbro', cArmy: 'Vojsko a obrana', cLore: 'Řemeslo a výzkum',
      nowGives: 'Co teď dává', willGive: 'Co dá po postavení', afterUp: 'Po vylepšení na úroveň {n}', unlocksU: 'Verbuje se tu', unlocksB: 'Další úroveň odemkne', maxLv: 'nejvýš {n}', alsoDoes: 'Navíc', doTrade: 'výměna surovin', doStudy: 'výzkum', doSea: 'plavba na ostrovy',
      menu: 'Menu', profile: 'Profil', messages: 'Zprávy', inventory: 'Inventář', tribe: 'Kmen', settings: 'Nastavení', mBuildSub: 'seznam a vylepšování', mLogSub: 'hlášení z bojů a novinky', mItemsSub: 'truhly a rozkazy', mTribeSub: 'založ si vlastní', mSetSub: 'jazyk, zvuk, nová hra', ofN: 'z {n}', justNow: 'teď',
      noName: 'Bezejmenný rychtář', rename: 'Přejmenovat', renameAsk: 'Jak se jmenuješ?', rankIn: 'Místo v kraji', daysPlayed: 'Dní ve hře', settlements: 'Osady', fortsHeld: 'Držené tvrze', soldiers: 'Vojáků', trainedAll: 'Vycvičeno celkem', deeds: 'Činy', raidsMade: 'Výprav', raidsWon: 'Vítězství', lootAll: 'Kořist celkem', defendedAll: 'Odražených útoků', plunderedAll: 'Vyplenění osady', builtAll: 'Dokončených staveb', titles: 'Tituly',
      tl_0: 'Osadník', tl_1: 'Sedlák', tl_2: 'Rychtář', tl_3: 'Zeman', tl_4: 'Rytíř', tl_5: 'Hrabě', tl_6: 'Kníže',
      noMessages: 'Zatím žádné zprávy. Hlášení z výprav, přepadení a novinky z kmene najdeš tady.', found: 'Nalezeno', use: 'Použít', used: 'použito', itemsSub: 'Předměty dostáváš za denní odměny, úkoly, události a někdy je přiveze vojsko z výpravy.', itemsHow: 'Stavitelský cech dokončí stavbu v osadě, ve které právě jsi.',
      i_chest: 'Truhla surovin', di_chest: 'Přidá pětinu skladu dřeva, kamene i stříbra.', i_harvest: 'Požehnaná úroda', di_harvest: 'Hodinu vyrábíš o 30 % víc.', i_builders: 'Stavitelský cech', di_builders: 'Okamžitě dokončí rozestavěnou budovu.', i_drill: 'Výcvikový rozkaz', di_drill: 'Okamžitě dokončí celý výcvik vojska.',
      i_truce: 'Mírová smlouva', di_truce: 'Osm hodin tě nikdo nepřepadne ani neoblehne tvrz.', i_horn: 'Válečný roh', di_horn: 'Příští útok, který vyšleš, bojuje o 20 % silněji.', noItem: 'Tenhle předmět nemáš', noJob: 'V téhle osadě se nic nestaví', noTraining: 'Nikdo se necvičí', hornOn: 'Roh už zazněl – vyšli útok', truceOn: 'Mír platí ještě', hornReady: 'Válečný roh zazněl: příští útok je o 20 % silnější',
      tribeWhy: 'Kmen spojí tvou osadu se sousedy. Členové tě nepřepadají, občas pošlou pomoc a všichni sdílíte bonus totemu. Kmen roste tím, že plníš jeho pokladnici.', tribeName: 'Jméno kmene', tribeNamePh: 'třeba Lipový kmen', totem: 'Totem', foundTribe: 'Založit kmen', tribeNeed: 'Kmen jde založit od úrovně osady 5', tribeFounded: 'Kmen založen!', membersN: 'členů', members: 'Členové', founder: 'zakladatel', you: 'Ty', ally: 'spojenec', allyNo: 'Na člena vlastního kmene neútočíš',
      tribeBonus: 'Bonus kmene', treasury: 'Pokladnice kmene', donateSub: 'Každý příspěvek plní pokladnici. S novou úrovní roste bonus o 1 % a přidá se další soused.', tribeMax: 'Kmen je na nejvyšší úrovni', tribePerks: 'Členové kmene tě nepřepadají ani neobléhají tvé tvrze a občas ti pošlou suroviny.', changeTotem: 'Změnit totem', changeTotemCost: 'Změna stojí 2 000 stříbra.', totemSet: 'Totem změněn', tribeRank: 'Žebříček kmenů', leaveTribe: 'Rozpustit kmen', leaveAsk: 'Opravdu rozpustit kmen? Úroveň kmene se ztratí.', tribeUp: 'Kmen postoupil na úroveň {n}!',
      to_wood: 'Dub', tod_wood: 'výroba dřeva', to_stone: 'Skála', tod_stone: 'výroba kamene', to_silver: 'Stříbrná žíla', tod_silver: 'výroba stříbra', to_war: 'Vlk', tod_war: 'útok vojska', to_guard: 'Medvěd', tod_guard: 'obrana vojska', to_trade: 'Váhy', tod_trade: 'kurz na tržišti',
      tGift: '{who} posílá {n} – {r}', tJoined: '{who} vstupuje do kmene', tFounded: 'Kmen založen. Přidali se: {who}', howTo: 'Jak hrát', saveNote: 'Hra se ukládá v tomhle prohlížeči. Až bude registrace, půjde ji přenést mezi zařízeními.',
      hero: 'Hrdina', hc_knight: 'Rytíř', hc_huntress: 'Lovkyně', hc_steward: 'Správce', xp: 'zkušenosti', ptsFree: '{n} bodů k rozdání', skills: 'Dovednosti', sk_war: 'Velitel', skd_war: '+2 % k útoku výprav, které vede', sk_guard: 'Ochránce', skd_guard: '+2 % k obraně, když je doma', sk_econ: 'Hospodář', skd_econ: '+1 % k výrobě všech surovin',
      gear: 'Výstroj', g_weapon: 'Zbraň', g_armour: 'Zbroj', g_charm: 'Talisman', gd_weapon: 'útok', gd_armour: 'obrana', gd_charm: 'kořist', q_1: 'Obyčejná', q_2: 'Vzácná', q_3: 'Legendární', gearNone: 'nic nenasazeno', bag: 'Truhlice', bagEmpty: 'Prázdná. Výstroj občas přiveze hrdina z vítězné výpravy; silnější cíl dává lepší kusy.', equip: 'Nasadit', sell: 'Prodat',
      heroAttB: 'Útok výprav', heroDefB: 'Obrana doma', heroLootB: 'Kořist', heroEconB: 'Výroba', leadOn: 'Hrdina vede výpravy', leadOff: 'Hrdina zůstává doma', heroHome: 'Je doma a hlídá osadu', heroAway: 'Je na výpravě', heroHurt: 'Zraněn, uzdraví se za', heroHurtNow: 'hrdina byl zraněn', heroHow: 'Hrdina sbírá zkušenosti v každém boji. S každou úrovní dostane bod do dovedností. Když výprava prohraje, je tři hodiny zraněn.',
      badges: 'Odznaky', ft_built: 'Dokonči {n} staveb', ft_trained: 'Vycvič {n} vojáků', ft_wins: 'Vyhraj {n} výprav', ft_loot: 'Přivez kořist {n}', ft_defended: 'Odraz {n} útoků', ft_forts: 'Dobuď {n} tvrzí', ft_towns: 'Měj {n} osady', ft_tech: 'Měj {n} úrovní výzkumu', ft_hero: 'Hrdina na úrovni {n}', ft_tribe: 'Založ kmen',
      soundOn: 'Zvuk: zapnutý', soundOff: 'Zvuk: vypnutý',
      e_offer: 'Nabídka souseda', ed_offer: 'Soused nabízí výhodnou výměnu.', youGive: 'Dáš', youGet: 'Dostaneš', revengeT: 'Odveta!', siegeT: 'Útok na tvrz', siegeHeld: 'Tvrz ubráněna', siegeLost: 'Tvrz padla', holds: 'Drží ji',
      b_prod: 'výroba', b_grow: 'příchod lidí', settlers: 'noví obyvatelé',
      buildings: 'Budovy', empty: 'Volná parcela', away: 'Zatímco jsi byl pryč', awaySub: 'Osada pracovala {t}', ok: 'Pokračovat',
      shortHands: 'Chybí pracovníci – výroba běží na {p} %', reset: 'Začít znovu', resetAsk: 'Opravdu smazat celou osadu?', yes: 'Smazat', no: 'Zpět',
      lang: 'English', done: 'Hotovo: {b} ({l})', claimed: 'Odměna vyzvednuta',
      army: 'Vojsko', power: 'síla', recruit: 'Verbovat', training: 'Ve výcviku', raids: 'Výpravy', march: 'Vyrazit', units: 'Jednotky',
      u_spear: 'Kopiník', u_sword: 'Šermíř', u_axe: 'Sekerník', u_archer: 'Lučištník', u_scout: 'Zvěd', u_lcav: 'Lehká jízda', u_hcav: 'Těžká jízda', u_ram: 'Beranidlo', u_noble: 'Šlechtic', ud_noble: 'Vede osadníky: založí vesnici kdekoli na souši. Po vyhrané bitvě u souseda sníží jeho loajalitu, a když klesne na nulu, vesnice je tvoje. Při tom zůstane na místě.', u_barge: 'Převozní loď', u_cog: 'Koga', u_galley: 'Válečná galéra',
      needLevel: 'od úrovně {n}', c1: 'Lapkové v lese', c2: 'Tábor zbojníků', c3: 'Bažinní lupiči', c4: 'Vypálená tvrz', c5: 'Vlčí průsmyk', c6: 'Medvědí jeskyně',
      f1: 'Starý brod', f2: 'Strážní věž', f3: 'Opuštěná štola', s1: 'Tichá zátoka', s2: 'Vinný vrch', s3: 'Horská louka',
      c28: 'Ostrůvek v úžině', c29: 'Severní útesy', c30: 'Terasy', c31: 'Tříoblouký most', c32: 'Rákosová delta', c33: 'Vodopád', c34: 'Velký kamenný kruh', c35: 'Jižní most', c36: 'Borový ostrov', c37: 'Písečné duny', f15: 'Zřícené opatství',
      c38: 'Horký pramen', c39: 'Průsmyk soch', c40: 'Lovci sobů', c41: 'Ledové pole', c42: 'Zamrzlý břeh', c43: 'Ledový ostrůvek', c44: 'Bílá tundra', f16: 'Ledová pevnost',
      c45: 'Potopená zřícenina', c46: 'Prales obrů', c47: 'Padlý kmen', c48: 'Dlouhý kamenný most', c49: 'Vinice', c50: 'Solné jezero', c51: 'Písečná kosa', c52: 'Lávové pole', f17: 'Osamělá věž',
      c53: 'Pobřežní bor', c54: 'Kamenný most na jihu', c55: 'Brod', c56: 'Olivové háje', c57: 'Skalní brána', c58: 'Oáza', c59: 'Laguna', c60: 'Křovinatý ostrov', f18: 'Amfiteátr',
      c61: 'Ostrov se zátokou', c62: 'Mořská jeskyně', c63: 'Atol', c64: 'Dvojitý ostrov', c65: 'Lesní ostrov', c66: 'Vrak na útesu', c67: 'Zelené ostrovy', c68: 'Ostrov mezi krami', f19: 'Mořská pevnost',
      c69: 'Sněžný masiv', c70: 'Skalní ostrov v ledu', c71: 'Ledovcový ostrůvek', f20: 'Ledový hrad',
      c72: 'Půlměsíční ostrov', c73: 'Dýmající ostrov', c74: 'Vrak na mělčině', c75: 'Palmový ostrůvek', f21: 'Zřícený chrám', c76: 'Skalní most', c77: 'Velká oáza', c78: 'Karavanní studna', c79: 'Horká zátoka', c80: 'Rudé stolové hory', f22: 'Zasypané město',
      c81: 'Tábor lovců', c82: 'Mamutí kosti', c83: 'Ledová jeskyně', c84: 'Zamrzlé jezírko', f23: 'Osamělá strážnice', c85: 'Písečné ostrovy', c86: 'Solné pánve', c87: 'Most v savaně', c88: 'Dlouhá pláž', f24: 'Maják na mysu', f25: 'Pevnost nad zálivem',
      f26: 'Pevnost v ledové úžině', c89: 'Severní jedlový les', c90: 'Zamrzlý vodopád', c91: 'Skalní ostrůvek', c92: 'Zarostlá pyramida', c93: 'Termitiště', c94: 'Písečná kosa s palmami', c95: 'Ostrov v laguně', f27: 'Skalní mys',
      c96: 'Kráterové jezero', c97: 'Borový žleb', c98: 'Provazový most', c99: 'Čedičové pole', f28: 'Horský klášter v sopkách',
      c19: 'Stepní jezdci', c20: 'Mýtníci u mostu', c21: 'Černý bor', c22: 'Skalní jehly', c23: 'Kamenné město', c24: 'Jezerní rákosiny', c25: 'Dlouhý most', c26: 'Orlí hnízdo', c27: 'Pirátská zátoka', f13: 'Skalní hrad', f14: 'Majákový ostrov',
      c7: 'Menhiry', c8: 'Rudý kaňon', c9: 'Kamenný kruh', c10: 'Zřícený maják', c11: 'Pašerácká zátoka', c12: 'Stepní nájezdníci', f4: 'Kamenný most', f5: 'Spálené hradiště', f6: 'Starý lom', f7: 'Jezerní ostrov', s4: 'Říční delta', p_s4: 'Rybářské město',
      c13: 'Sopečný ostrov', c14: 'Vrak na útesech', c15: 'Severní ostrov', c16: 'Dračí sluj', c17: 'Zamrzlá věž', c18: 'Obří schody', f8: 'Mořská pevnost', f9: 'Věž na útesu', f10: 'Trpasličí brána', f11: 'Horský klášter', f12: 'Orlí hrad', s5: 'Ostrovní zátoka', p_s5: 'Ostrovní přístav', s6: 'Skryté údolí', p_s6: 'Horské město',
      bot: 'Osada souseda', owner: 'Vládce', points: 'body', rank: 'Žebříček kraje', you: 'Ty', shield: 'Pod ochranou ještě', stockNow: 'Zásoby k odnesení', hallLv: 'Úroveň osady',
      raided: 'Přepadení!', heldOff: 'Útok odražen', plundered: 'Osada vyrabována', attacker: 'Útočník', stolen: 'Odneseno', protect: 'Jsi pod ochranou nováčka do úrovně osady 3',
      region: 'Mapa kraje', backHome: 'Zpět do osady', camp: 'Tábor', fort: 'Pevnost', site: 'Místo pro sídlo', held: 'Je tvoje', unknown: 'Posádka neznámá – pošli zvěda',
      scoutIt: 'Vyslat zvěda', attack: 'Zaútočit', pickArmy: 'Koho poslat', all: 'Vše', none: 'Nikoho', travel: 'Cesta tam', lootNow: 'Kořist', regrow: 'obnoví se za',
      bonus: 'Bonus za držení', b_wood: 'dřevo', b_stone: 'kámen', b_silver: 'stříbro', siteSoon: 'Tady půjde založit nové sídlo. Připravujeme.',
      mhall: 'Horská rychta', mmine: 'Kamenný důl', msmelt: 'Stříbrná huť', mhouses: 'Horské chalupy', mpasture: 'Salaš', mtower: 'Strážní věž', mmonk: 'Klášter',
      d_mhall: 'Řídí horské město. Každá úroveň dovolí stavět jeho budovy o dvě úrovně výš a zrychluje stavbu.', d_mmine: 'Ve skále se láme nejlepší kámen v kraji.', d_msmelt: 'Taví rudu z okolních štol na čisté stříbro.',
      d_mhouses: 'Dřevěné chalupy pro horníky a pastevce. Víc lůžek znamená víc lidí.', d_mpasture: 'Ovce, krávy a sýr z horských luk nakrmí další obyvatele i vojáky.', d_mtower: 'Hlídá průsmyky. Kdo chce přepadnout vesnici, je vidět zdaleka: obrana říše roste.', d_mmonk: 'Mniši opisují knihy a radí kovářům. Výzkum v kovárně jde rychleji.',
      mountName: 'Skryté údolí', foundSubMount: 'Třetí osada tvé říše: kámen a stříbro z hor, pastviny, strážní věž a klášter, který urychlí výzkum.', toTown: 'Do osady', foundTown: 'Založit osadu', enterTown: 'Vstoupit do osady', needTownHall: 'Nejdřív zvyš správu této osady', needHomeHall2: 'Správa osady nemůže být výš než radnice ve vesnici',
      hstore: 'Sklad', hhouses: 'Domky', hfarm: 'Statek', hsaw: 'Pila', hquarry: 'Lom', hmine: 'Důl', hbarr: 'Kasárny', hstable: 'Stáje',
      hd_hstore: 'Zvětšuje sklad této vesnice, ukryje část zásob před nájezdem a přidá povozy.', hwall: 'Hradby', hd_hwall: 'Chrání vesnici: každá úroveň zesílí obranu její posádky. Bez hradeb a bez vojska si nájezdník odnese, co chce.', hd_hhouses: 'Lůžka pro další lidi.', hd_hfarm: 'Jídlo pro lidi i vojsko.', hd_hsaw: 'Dává dřevo.', hd_hquarry: 'Dává kámen.', hd_hmine: 'Dává stříbro.',
      hd_hbarr: 'Cvičí pěchotu a lučištníky ve vlastní frontě. Vyšší úroveň odemyká lepší jednotky a zrychluje výcvik.', hd_hstable: 'Cvičí zvědy a jízdu ve vlastní frontě. Vyšší úroveň odemyká lepší jednotky a zrychluje výcvik.',
      land_plain: 'Louky', land_forest: 'Lesní mýtina', land_coast: 'Pobřeží', land_rock: 'Horská pláň',
      hams: 'Vesnice', realm: 'Říše', upTo: 'nejvýš', hamFree: 'Volná parcela', hamPick: 'Co tu postavit?', hamBuildB: 'Postavit', hamUp: 'Vylepšit', hamRaze: 'Zbourat', hamRazeSure: 'Opravdu zbourat? Suroviny se nevrátí.', hamBusy: 'Ve vesnici se už staví', hamTraining: 'Tady se ještě cvičí',
      hamFoundT: 'Založit vesnici zde', hamLook: 'Vzhled vesnice', hamSend: 'Vyslat šlechtice s osadníky', hamTrip: 'Osadníci na cestě', hamNeedNoble: 'Potřebuješ šlechtice (radnice, úroveň 5)', hamLimit: 'Víc vesnic zatím nemůžeš mít – zvyš radnici', hamWater: 'Tady je voda – vyber místo na souši', hamFog: 'Neprozkoumaný kraj – sem se zatím nedá dojít', tooClose: 'Moc blízko jiného místa', hamCount: 'Vesnice {n} / {m}',
      hamFounded: 'Osadníci dorazili: vesnice {b} je založena!', hamEnter: 'Vstoupit do vesnice', hamWay: 'Cesta potrvá', loyalty: 'Loajalita', loyDrop: 'Šlechtic snížil loajalitu o {n} na {l}', conquered: 'Vesnice je tvoje!', backMap: 'Zpět na mapu', hamEmpty: 'Zatím žádná vesnice. Vycvič v radnici šlechtice, na mapě kraje klikni na volné místo na souši a založ první.',
      hamRename: 'Přejmenovat', hamSlots: 'parcel zastavěno', needLevelB: 'od úrovně {n}', farLand: 'Daleký kraj', wildCamp: 'Tábor v dalekém kraji: silnější posádka, větší kořist.',
      fx_guard: 'Obrana říše', fx_study: 'Rychlost výzkumu', fx_salt: 'Jídlo v celé říši', fx_march: 'Rychlost výprav po souši',
      dhall: 'Rychta v deltě', dfish: 'Rybí sádky', dsmoke: 'Udírna', dhouses: 'Domky na kůlech', dreed: 'Rákosníci', dsalt: 'Solivar', dferry: 'Přívoz',
      d_dhall: 'Řídí rybářské město. Každá úroveň dovolí stavět jeho budovy o dvě úrovně výš a zrychluje stavbu.', d_dfish: 'Sádky a jezy v mělčinách dávají ryby po celý rok. Nakrmí další obyvatele i vojáky.', d_dsmoke: 'Uzené ryby se dobře prodávají do celého kraje. Přináší stříbro.',
      d_dhouses: 'Rákosem kryté domky rybářů. Víc lůžek znamená víc lidí.', d_dreed: 'Řežou rákos a vrbové proutí a plaví klády po řece. Dávají dřevo.', d_dsalt: 'Sůl z mořské vody uchová zásoby. Jídla je v celé říši o 2 % víc za každou úroveň.', d_dferry: 'Převáží vojsko přes ramena řeky. Výpravy po souši jsou o 3 % rychlejší za každou úroveň.',
      deltaName: 'Rákosí', foundSubDelta: 'Čtvrtá osada tvé říše: ryby a sůl z delty, uzené ryby na prodej, dřevo z rákosin a přívoz, který zrychlí výpravy.',
      phall: 'Přístavní správa', pdock: 'Rybářské molo', phouses: 'Rybářské domky', pware: 'Přístavní sklad', ptrade: 'Obchodní stanice', pyard: 'Loděnice', plight: 'Maják',
      d_phall: 'Řídí přístav. Každá úroveň dovolí stavět ostatní přístavní budovy o dvě úrovně výš a zrychluje stavbu.', d_pdock: 'Rybáři z mola nakrmí další obyvatele i vojáky celé říše.', d_phouses: 'Domky pro rybáře a námořníky. Víc lůžek znamená víc lidí.',
      d_pware: 'Zboží z lodí se skládá tady. Zvětšuje sklad přístavu, ukryje část zásob a přidá povozy.', d_ptrade: 'Kupci vykupují zboží z lodí. Přináší stříbro.', d_pyard: 'Staví lodě, které vozí vojsko přes moře na ostrovy. Vyšší úroveň odemyká větší lodě a zrychluje stavbu i plavbu.', d_plight: 'Bezpečně navádí kupecké lodě. Obchodní stanice díky němu vydělá víc.',
      portName: 'Tichá zátoka', foundPort: 'Založit přístav', enterPort: 'Vstoupit do přístavu', toVillage: 'Do vesnice', toPort: 'Do přístavu', foundSub: 'Druhá osada tvé říše: vlastní stavby, rybáři, obchod a lodě na ostrovy.', founded: 'Přístav založen!', yourTown: 'Tvoje osada',
      needPHall: 'Nejdřív zvyš přístavní správu', needHomeHall: 'Přístavní správa nemůže být výš než radnice ve vesnici', needShips: 'Po moři – postav v přístavu loděnici', overSea: 'Leží za mořem', fx_sail: 'Rychlost plavby', fx_trade: 'Výnos obchodní stanice', siteNeed: 'Od úrovně osady {n}',
      p_s1: 'Přístav', p_s2: 'Klášter s vinicemi', p_s3: 'Horní městečko', marching: 'Na pochodu', returning: 'Vrací se', tooMany: 'Na cestě je už {n} výprav z {m} – víc jich dovolí vyšší úroveň osady', pickSome: 'Vyber, koho poslat', needScout: 'Potřebuješ zvěda (stáje)',
      scouted: 'Zvědové se vrátili', captured: 'Pevnost obsazena', raidsOnMap: 'Výpravy najdeš na mapě kraje', openMap: 'Otevřít mapu',
      att: 'útok', def: 'obrana', carry: 'unese', guards: 'Posádka', wall: 'hradby', f_sure: 'Jasná výhra', f_good: 'Dobré šance', f_even: 'Vyrovnané', f_bad: 'Nebezpečné', noArmy: 'Nemáš vojsko',
      report: 'Hlášení z výpravy', won: 'Vítězství', lostFight: 'Porážka', losses: 'Ztráty', loot: 'Kořist', nothing: 'nic', armyAtt: 'Útok', armyDef: 'Obrana osady',
      onRaid: 'Vojsko je na výpravě', noFood: 'Osada víc krků neuživí – rozšiř statek nebo rybárnu', noPeople: 'Osada potřebuje aspoň 5 obyvatel', weak: 'Slabé vojsko', needPower: 'potřeba síla {n}',
      raidBack: 'Vojsko se vrátilo: {t}', lost: 'padlo {n}', noLoss: 'beze ztrát',
      /* raiding: hidden stock, the helper, the movement overview */
      agoT: 'před {t}', speedPer: '{t} na 1000 honů', dist: '{n} honů', parties: 'Výpravy {n} / {m}', moves: 'Přehled pohybů', farm: 'Pomocník rabování', farmShort: 'Rabování',
      mvOut: 'na cestě tam', mvBack: 'vrací se', mvHome: 'kořist na cestě domů', andMore: 'Další cíle: {n} – všechny najdeš v přehledu pohybů',
      scoutStock: 'Co tam leží', scoutRate: 'Přirůstá za hodinu', haul_all: 'Odnesli jste všechno.', haul_some: 'Něco tam zbylo – vojáci se vrátili plní. Příště pošli víc.', haul_none: 'Tábor byl prázdný – nebylo co brát.',
      haulS_all: 'vše odneseno', haulS_some: 'vrátili se plní, něco zbylo', haulS_none: 'bylo prázdno',
      farmBeat1: 'Výprava prohrála: {b}', farmBeatN: 'Prohrané výpravy: {n} – podívej se do pomocníka rabování', incToast: 'Blíží se útok! {who}, dopad za {t}',
      wild_farm: 'Obsazený statek', wild_den: 'Doupě lapků', wild_hunt: 'Tábor pytláků', mightL: 'síla', might1: 'nepatrná', might2: 'malá', might3: 'střední', might4: 'velká', might5: 'obrovská',
      lootUnknown: 'neznámá – zjistí ji zvěd nebo výprava', seenAgo: 'viděno', campRate: 'Přirůstá', lastRaid: 'Poslední výprava',
      carryAll: 'Unese celkem', paceBy: 'tempo určuje', wayBoth: 'tam a zpět', tplSend: 'Poslat oddíl {k}', tplNone: 'prázdný',
      repOn: '↻ Oddíl {k} se opakuje – zastavit', repOff: '↻ Opakovat výpravu', farmOpen: 'Otevřít pomocníka', partiesHere: 'Sem míří výprav: {a} · vrací se odtud: {b}',
      repStarted: 'Oddíl {k} se sem bude vracet, dokud ho nezastavíš nebo dokud někdo nepadne', repStopped: 'Všechna opakování zastavena', repStopped1: 'Opakování zastaveno', repEnded: 'opakování skončilo', repCount: 'opakuje se: {n}', repStopAll: 'Zastavit opakování',
      farmOut: 'na cestě, dopad za', farmBack: 'vrací se, doma za', farmNever: 'ještě nevypleněno', farmWall: 'porážka – pošli silnější oddíl nebo zvěda', bySea: 'po moři',
      farmHour: 'Za poslední hodinu výprav: {n}', tplTimes: 'doma na {n}×', tplHint: 'Nastav, kdo v oddílu pojede', tplDone: 'Hotovo', tplEdit: 'Upravit', tplTitle: 'Oddíl {k}', tplHome: 'doma {n}',
      tplNote: 'Přes moře si oddíl vezme lodě sám. Hrdina a válečný roh s oddíly pomocníka nejezdí. „Poslat všem“ posílá jen tam, kde oddíl vyhraje beze ztrát.',
      sendAll: 'Poslat {k} všem', fDist: 'Vzdálenost', fDistTo: 'do {n} honů', fDistAll: 'všechny vzdálenosti', fFree: 'Jen bez výpravy', fFull: 'Poslední výprava plná', fFresh: 'Nevypleněné', fShown: 'táborů: {n}',
      farmSent: 'Vysláno {n}× oddíl {k}', farmStrong: 'moc silných táborů: {n}', farmStrongAll: 'Na oddíl {k} jsou všechny volné tábory moc silné – rozbij je nejdřív větším vojskem', farmNone: 'Není kam poslat – všude už výprava je',
      tplEmpty: 'Oddíl {k} je prázdný – nastav ho v pomocníku rabování', tplLack: 'Na oddíl {k} teď nemáš doma dost vojáků',
      incSiege: 'obléhání pevnosti', incRevenge: 'odvetný nájezd', incRaid: 'nájezd', incTarget: 'cíl:', incNone: 'Nikdo se neblíží.',
      incHow: 'Sousedův nájezd je vidět pár minut předem. Stihneš naverbovat obránce, utratit suroviny nebo vyhlásit příměří.',
      mv_out: 'Odchozí', mv_back: 'Návraty', mv_inc: 'Příchozí', mvExpand: 'rozbalit', mvFirstBack: 'první se vrátí', mvFirstHit: 'první dopad', mvNextHit: 'nejbližší dopad', mvNextBack: 'nejbližší návrat',
      mvHomeLine: 'Na cestě domů: {w} dřeva, {s} kamene, {g} stříbra', mvSortBack: 'Řadit podle návratu', mvSortHit: 'Řadit podle dopadu', mvNoBack: 'Nikdo se nevrací.', mvNoOut: 'Žádná výprava není na cestě.',
      mFarmSub: 'oddíly A a B, všechny tábory', mMovesSub: 'tam {a} · zpět {b}',
      trade: 'Směna', tradeDone: 'Vyměněno', noMarket: 'Postav tržiště',
      /* every settlement has its own stock and garrison; carts and soldiers travel between them */
      storeCap: 'sklad', lackOf: 'Chybí', missing: 'chybí', fx_carts: 'Povozy', needStoreT: 'Cena se nevejde do skladu této osady – zvyš její správu', hamNeedStore: 'Cena se nevejde do skladu vesnice – postav nebo vylepši Sklad', hamOne: 'Hradby může mít vesnice jen jedny',
      fromL: 'Odkud', toL: 'Kam', sendRes: 'Poslat suroviny', moveArmy: 'Přesunout vojsko', bring: 'Přivézt', bringT: 'Přivézt suroviny', bringAll: 'Přivézt vše', bringEdit: 'Upravit zásilku', bringNone: 'Žádná jiná osada to teď nemá nebo nemá volné povozy.', bringPart: 'Ostatní osady pokryjí jen část. Ještě bude chybět',
      roomLeft: 'v cíli místo na', onWay: 'na cestě', arrives: 'dorazí v {t}', cartsUse: 'Povozy: {n} z {m} volných (osada jich má {a}, jeden uveze {c})', noCarts: 'Je třeba {n} povozů, volných je jen {m}. Povozy přidá trh, sklad a radnice.', overWarn: 'Pozor: {n} surovin se do skladu v cíli nevejde a propadne!',
      haulSent: 'Povozy vyjely, dorazí za {t}', haulDone: 'Povozy dorazily: {b}', haulLost: 'část se nevešla do skladu a propadla', haulBack: 'prázdné se vrací domů', cartsN: 'povozů: {n}', shiftSent: 'Vojsko vyrazilo, dorazí za {t}', shiftDone: 'Vojsko dorazilo: {b}', shiftJoin: 'přidá se k posádce',
      shipsStay: 'Lodě kotví jen v přístavu', shipsNote: 'Lodě kotví jen v přístavu a přesunout se nedají.', needFleetHere: 'Odsud lodě nevyplují. Lodě kotví v přístavu – přesuň vojsko tam.', seaFrom: 'Přes moře se pluje z přístavu: tam kotví lodě.', noArmyHere: 'V této osadě není žádné vojsko',
      heroGoOn: 'Hrdina jde s vojskem', heroGoOff: 'Hrdina zůstává', heroElse: 'Hrdina je v osadě {b}', heroHow2: 'Hrdina patří k osadě, ve které právě je: brání jen ji a výpravy vede jen z ní. Jinam ho pošleš s přesunem vojska.',
      mv_haul: 'Povozy', mv_shift: 'Přesuny', mvNoHaul: 'Žádné povozy nejsou na cestě.', mvNoShift: 'Žádné vojsko se nepřesouvá.', farmFromHint: 'Oddíly se počítají z posádky této osady a vrací se do ní i s kořistí.',
      findHelp: 'Najít podporu', helpT: 'Podpora pro: {b}', helpSub: 'Dopad za', defNow: 'obrana teď', helpBefore: 'stihne to', helpLate: 'dorazí pozdě', helpNone: 'V jiných osadách nemáš žádné vojsko, které by přišlo na pomoc.', helpSend: 'Poslat podporu', helpSent: 'Podpora vyrazila z {n} osad',
      incNoble: 'se šlechticem – chce vesnici zabrat!', incToastAt: '{who} táhne na osadu {b}! Dopad za {t}', incToastN: '{who} vede šlechtice na vesnici {b} – chce ji zabrat! Dopad za {t}', plunderedAt: 'Osada {b} vyrabována',
      loyDropMine: 'Cizí šlechtic snížil loajalitu vesnice o {n} na {l}. Klesne-li na nulu, vesnice je ztracena – posil posádku a postav hradby.', nobleOff: 'Šlechtic odražen – o tuhle vesnici se už nepokusí.',
      takenT: 'Vesnice ztracena', takenD: '{who} zabral vesnici {b}.', takenHow: 'Její sklad i posádka jsou pryč. Co bylo na cestě do ní, vrací se zpět.', armyRealm: 'V celé říši máš {n} vojáků (posádky, výpravy, výcvik).', realmHow: 'každá osada má svůj sklad a svou posádku', mRealmSub: '{n} osad · sklady, posádky, povozy'
    },
    en: {
      village: 'Linden Ford', level: 'Level', wood: 'Wood', stone: 'Stone', silver: 'Silver', food: 'Food', people: 'Villagers',
      sawmill: 'Water Sawmill', quarry: 'Quarry', mine: 'Silver Mine', houses: 'Cottages', farm: 'Farmstead', fishery: 'Fishery', hall: 'Chapel & Town Hall',
      store: 'Storehouse', market: 'Market', smithy: 'Smithy', tavern: 'Tavern', windmill: 'Windmill', barracks: 'Barracks', lodge: 'Forester’s Lodge',
      stables: 'Stables', vineyard: 'Vineyard', castle: 'Keep',
      d_sawmill: 'Saws logs into planks. Every building needs wood.',
      d_quarry: 'Cuts stone from the cliff below the waterfall.',
      d_mine: 'Silver from the rock. It pays craftsmen and soldiers.',
      d_houses: 'Homes for settlers. No people, no workers and no soldiers.',
      d_farm: 'Feeds the village. The more mouths you can feed, the more people and soldiers you can have.',
      d_fishery: 'Fish from the river feed more mouths.',
      d_hall: 'The heart of the village. Raises village level, speeds up building and unlocks higher levels for other buildings.',
      d_store: 'More room for resources and a hideout raiders cannot plunder.',
      d_market: 'Exchange resources. A bigger market gives a better rate.',
      d_smithy: 'Better weapons and armour for the whole army. Rams are built here too.',
      d_tavern: 'Where people drink, they pay: every villager brings in more silver.',
      d_windmill: 'Grinds grain into flour: the farm and fishery feed more mouths.',
      d_barracks: 'Infantry training. The army marches out on raids from here.',
      d_lodge: 'Hunters and foresters. Archers are trained here.',
      d_stables: 'Horses for scouts and cavalry.',
      d_vineyard: 'Good wine, happy people: new settlers arrive faster.',
      d_castle: 'Walls and the lord’s seat. Protects the village from raids.',
      build: 'Build', upgrade: 'Upgrade', building: 'Under construction', busy: 'Builders are busy elsewhere', notBuilt: 'Not built',
      cost: 'Cost', costUp: 'Upgrade cost', time: 'Build time', maxed: 'Highest level', needHall: 'Upgrade the Chapel & Town Hall first',
      lacking: 'Not enough resources', perHour: '/ h', out_wood: 'Wood output', out_stone: 'Stone output', out_silver: 'Silver output',
      workers: 'Workers', beds: 'Beds', feeds: 'Feeds mouths', storage: 'Storage', maxLevel: 'Cap for other buildings',
      fx_speed: 'Build speed', fx_hide: 'Hidden from raiders', fx_rate: 'Exchange rate', fx_arms: 'Army strength', fx_tax: 'Silver per villager',
      fx_food: 'Food bonus', fx_arrive: 'Settler arrival speed', fx_train: 'Training speed', fx_wall: 'Village defence',
      locked: 'Unlocks at village level {n}', needStore: 'The cost exceeds your storage – enlarge the storehouse or town hall',
      task: 'Village task', taskDone: 'Done – collect', reward: 'Reward', allTasks: 'The village thrives', allTasksSub: 'All tasks complete',
      t_level1: 'Build: {b}', t_level: '{b} to level {n}', t_people: 'Reach {n} villagers', t_army: 'Have {n} soldiers',
      research: 'Research', study: 'Study', studying: 'Studying', needSmithy: 'Smithy to level {n}', studyBusy: 'The smithy is already studying',
      r_blades: 'Tempered blades', rd_blades: 'army attack', r_armour: 'Mail armour', rd_armour: 'army defence', r_tools: 'Better tools', rd_tools: 'wood, stone and silver output',
      r_carts: 'Supply wagons', rd_carts: 'loot the army can carry', r_boots: 'Sturdy boots', rd_boots: 'marching speed', r_masonry: 'Masonry', rd_masonry: 'building speed',
      t_forts1: 'Capture your first stronghold', t_forts: 'Hold {n} strongholds', t_town: 'Found: {b}', t_raid: 'Plunder: {b}', t_tech: 'Have {n} research levels',
      daily: 'Daily reward', dailySub: 'Day {n} of 7. Come back every day, the reward grows; day seven is the biggest.', dailyTake: 'Collect', dailyDay: 'Day',
      event: 'Event', eventTake: 'Accept', eventLeft: 'Offer lasts', boostOn: 'Active',
      e_harvest: 'Good harvest', ed_harvest: 'The weather is kind and work goes well. For an hour you produce 30 % more.',
      e_feast: 'Village feast', ed_feast: 'The whole region talks about your feast. For an hour and a half settlers arrive much faster.',
      e_pilgrims: 'Pilgrims', ed_pilgrims: 'A group of pilgrims wishes to settle in the village.',
      e_vein: 'A new vein', ed_vein: 'The miners struck a rich vein of silver.',
      e_timber: 'Windfall in the forest', ed_timber: 'A gale felled part of the forest. The timber only needs hauling.',
      e_stone: 'Rockslide in the quarry', ed_stone: 'A face of the rock came loose and the stone lies ready.',
      e_caravan: 'Merchant caravan', ed_caravan: 'The merchants pay for their lodging in goods.',
      e_ship: 'A ship in the harbour', ed_ship: 'A merchant cog with a full hold has anchored in Quiet Bay.',
      ud_spear: 'A cheap defender. The spear stops cavalry; weaker against infantry. The core of every garrison.', ud_sword: 'Solid defence against infantry and a decent attack. Needs spearmen beside him against cavalry.', ud_axe: 'Pure attack. Hardly defends at all, but takes camps most cheaply.', ud_archer: 'Defends well against both infantry and cavalry. Carries little on raids.',
      ud_scout: 'The fastest rider. Does not fight, but learns a target’s garrison and stock before you send the army.', ud_lcav: 'A fast attack and the most loot per soldier. Ideal for distant camps.', ud_hcav: 'The strongest unit: a crushing attack and excellent defence. Costly and hungry.', ud_ram: 'Slow, but it breaks walls: every two rams cancel one level of the target’s fortification.', ud_barge: 'A small boat with a sail and oars. Takes 25 soldiers across the sea and brings back a little loot.', ud_cog: 'A broad merchant ship. Slower, but it takes 60 soldiers and a huge load of loot.', ud_galley: 'A fast warship with a ram at the bow. It fights by itself, carries 40 soldiers and is the quickest way across when it sails without slower ships.',
      defInf: 'defence vs infantry', defCav: 'defence vs cavalry', speedL: 'marching speed', trainTime: 'training time', where: 'recruited in', kindInf: 'infantry', kindCav: 'cavalry', kindShip: 'ship', holdL: 'soldiers aboard', holdNow: 'Room on the ships', needFleet: 'You need ships to cross the sea – build them in the shipyard', needHold: 'Not enough room on the ships – take fewer soldiers or more ships', buildShip: 'Build', shipsOnly: 'sails only across the sea',
      maxBtn: 'max', allIn: 'all in', armyView: 'Army overview', inTraining: 'in training', awayNow: 'away', marchOut: 'on the way there', marchBack: 'returning', marchScout: 'scouts on the way', pickAll: 'All', pickNone: 'None',
      welcome: 'Welcome to Linden Ford', letsGo: 'Let’s go', tip1: 'Tap an empty plot to build. The sawmill, quarry and mine keep producing even while the game is closed.', tip2: 'The task in the bottom left always suggests the next step and adds a reward.', tip3: 'Cottages and the farm bring people. Without people buildings do not work at full strength.', tip4: 'Later you will build barracks, march across the region map and found more settlements.',
      cProd: 'Resource production', cFood: 'Food', cPeople: 'Villagers', cRule: 'Administration', cStore: 'Storage', cTrade: 'Trade and silver', cArmy: 'Army and defence', cLore: 'Craft and research',
      nowGives: 'What it gives now', willGive: 'What it will give', afterUp: 'After the upgrade to level {n}', unlocksU: 'Recruited here', unlocksB: 'Next level unlocks', maxLv: 'up to {n}', alsoDoes: 'Also', doTrade: 'resource exchange', doStudy: 'research', doSea: 'sailing to the islands',
      menu: 'Menu', profile: 'Profile', messages: 'Messages', inventory: 'Inventory', tribe: 'Tribe', settings: 'Settings', mBuildSub: 'list and upgrades', mLogSub: 'battle reports and news', mItemsSub: 'chests and orders', mTribeSub: 'found your own', mSetSub: 'language, sound, new game', ofN: 'of {n}', justNow: 'now',
      noName: 'Nameless reeve', rename: 'Rename', renameAsk: 'What is your name?', rankIn: 'Place in the region', daysPlayed: 'Days played', settlements: 'Settlements', fortsHeld: 'Strongholds held', soldiers: 'Soldiers', trainedAll: 'Trained in total', deeds: 'Deeds', raidsMade: 'Raids', raidsWon: 'Victories', lootAll: 'Total loot', defendedAll: 'Attacks repelled', plunderedAll: 'Times plundered', builtAll: 'Buildings finished', titles: 'Titles',
      tl_0: 'Settler', tl_1: 'Farmer', tl_2: 'Reeve', tl_3: 'Squire', tl_4: 'Knight', tl_5: 'Count', tl_6: 'Prince',
      noMessages: 'No messages yet. Raid reports, attacks and tribe news will appear here.', found: 'Found', use: 'Use', used: 'used', itemsSub: 'Items come from daily rewards, tasks, events and sometimes the army brings one home from a raid.', itemsHow: 'The builders’ guild finishes the building in the settlement you are in.',
      i_chest: 'Resource chest', di_chest: 'Adds a fifth of the storage of wood, stone and silver.', i_harvest: 'Blessed harvest', di_harvest: 'For an hour you produce 30 % more.', i_builders: 'Builders’ guild', di_builders: 'Finishes the building under construction at once.', i_drill: 'Drill order', di_drill: 'Finishes all army training at once.',
      i_truce: 'Peace treaty', di_truce: 'For eight hours nobody raids you or besieges your strongholds.', i_horn: 'War horn', di_horn: 'The next attack you send fights 20 % harder.', noItem: 'You do not have this item', noJob: 'Nothing is being built in this settlement', noTraining: 'Nobody is in training', hornOn: 'The horn has sounded – send an attack', truceOn: 'Peace lasts', hornReady: 'The war horn has sounded: the next attack is 20 % stronger',
      tribeWhy: 'A tribe joins your village with its neighbours. Members do not raid you, send help now and then, and all share the totem’s bonus. The tribe grows as you fill its treasury.', tribeName: 'Tribe name', tribeNamePh: 'e.g. Linden tribe', totem: 'Totem', foundTribe: 'Found the tribe', tribeNeed: 'A tribe can be founded from village level 5', tribeFounded: 'Tribe founded!', membersN: 'members', members: 'Members', founder: 'founder', you: 'You', ally: 'ally', allyNo: 'You do not attack a member of your own tribe',
      tribeBonus: 'Tribe bonus', treasury: 'Tribe treasury', donateSub: 'Every gift fills the treasury. Each new level adds 1 % to the bonus and another neighbour joins.', tribeMax: 'The tribe is at its highest level', tribePerks: 'Tribe members do not raid you or besiege your strongholds, and send you resources now and then.', changeTotem: 'Change the totem', changeTotemCost: 'Changing costs 2,000 silver.', totemSet: 'Totem changed', tribeRank: 'Tribe ranking', leaveTribe: 'Disband the tribe', leaveAsk: 'Really disband the tribe? Its level will be lost.', tribeUp: 'The tribe reached level {n}!',
      to_wood: 'Oak', tod_wood: 'wood output', to_stone: 'Rock', tod_stone: 'stone output', to_silver: 'Silver vein', tod_silver: 'silver output', to_war: 'Wolf', tod_war: 'army attack', to_guard: 'Bear', tod_guard: 'army defence', to_trade: 'Scales', tod_trade: 'market rate',
      tGift: '{who} sends {n} – {r}', tJoined: '{who} joins the tribe', tFounded: 'Tribe founded. Joined by: {who}', howTo: 'How to play', saveNote: 'The game is saved in this browser. Once registration exists it can be moved between devices.',
      hero: 'Hero', hc_knight: 'Knight', hc_huntress: 'Huntress', hc_steward: 'Steward', xp: 'experience', ptsFree: '{n} points to spend', skills: 'Skills', sk_war: 'Commander', skd_war: '+2 % attack for raids he leads', sk_guard: 'Protector', skd_guard: '+2 % defence while at home', sk_econ: 'Steward', skd_econ: '+1 % output of every resource',
      gear: 'Gear', g_weapon: 'Weapon', g_armour: 'Armour', g_charm: 'Charm', gd_weapon: 'attack', gd_armour: 'defence', gd_charm: 'loot', q_1: 'Common', q_2: 'Rare', q_3: 'Legendary', gearNone: 'nothing equipped', bag: 'Chest', bagEmpty: 'Empty. The hero sometimes brings gear home from a won raid; stronger targets give better pieces.', equip: 'Equip', sell: 'Sell',
      heroAttB: 'Raid attack', heroDefB: 'Defence at home', heroLootB: 'Loot', heroEconB: 'Output', leadOn: 'The hero leads raids', leadOff: 'The hero stays home', heroHome: 'At home, guarding the village', heroAway: 'Away on a raid', heroHurt: 'Wounded, recovers in', heroHurtNow: 'the hero was wounded', heroHow: 'The hero gains experience in every fight. Each level gives a skill point. When a raid is lost, the hero is wounded for three hours.',
      badges: 'Badges', ft_built: 'Finish {n} buildings', ft_trained: 'Train {n} soldiers', ft_wins: 'Win {n} raids', ft_loot: 'Bring home loot of {n}', ft_defended: 'Repel {n} attacks', ft_forts: 'Capture {n} strongholds', ft_towns: 'Have {n} settlements', ft_tech: 'Have {n} research levels', ft_hero: 'Hero at level {n}', ft_tribe: 'Found a tribe',
      soundOn: 'Sound: on', soundOff: 'Sound: off',
      e_offer: 'A neighbour’s offer', ed_offer: 'A neighbour offers a good swap.', youGive: 'You give', youGet: 'You get', revengeT: 'Revenge!', siegeT: 'Attack on a stronghold', siegeHeld: 'Stronghold held', siegeLost: 'Stronghold lost', holds: 'Held by',
      b_prod: 'output', b_grow: 'settlers', settlers: 'new villagers',
      buildings: 'Buildings', empty: 'Empty plot', away: 'While you were away', awaySub: 'The village worked for {t}', ok: 'Continue',
      shortHands: 'Short of workers – output at {p}%', reset: 'Start over', resetAsk: 'Really erase the whole village?', yes: 'Erase', no: 'Back',
      lang: 'Česky', done: 'Finished: {b} ({l})', claimed: 'Reward collected',
      army: 'Army', power: 'power', recruit: 'Recruit', training: 'In training', raids: 'Raids', march: 'March', units: 'Units',
      u_spear: 'Spearman', u_sword: 'Swordsman', u_axe: 'Axeman', u_archer: 'Archer', u_scout: 'Scout', u_lcav: 'Light cavalry', u_hcav: 'Heavy cavalry', u_ram: 'Ram', u_noble: 'Nobleman', ud_noble: 'Leads settlers: founds a village anywhere on dry land. After a won battle at a neighbour he lowers its loyalty; at zero the village is yours. He stays there.', u_barge: 'Ferry boat', u_cog: 'Cog', u_galley: 'War galley',
      needLevel: 'from level {n}', c1: 'Bandits in the woods', c2: 'Outlaw camp', c3: 'Marsh robbers', c4: 'Burned keep', c5: 'Wolf pass', c6: 'Bear cave',
      f1: 'Old ford', f2: 'Watchtower', f3: 'Abandoned mine', s1: 'Quiet bay', s2: 'Vine hill', s3: 'Mountain meadow',
      c28: 'Islet in the strait', c29: 'Northern cliffs', c30: 'Terraces', c31: 'Three-arch bridge', c32: 'Reed delta', c33: 'Waterfall', c34: 'Great stone circle', c35: 'South bridge', c36: 'Pine island', c37: 'Sand dunes', f15: 'Ruined abbey',
      c38: 'Hot spring', c39: 'Pass of statues', c40: 'Reindeer hunters', c41: 'Ice field', c42: 'Frozen shore', c43: 'Ice islet', c44: 'White tundra', f16: 'Ice fortress',
      c45: 'Sunken ruin', c46: 'Forest of giants', c47: 'Fallen trunk', c48: 'Long stone bridge', c49: 'Vineyards', c50: 'Salt lake', c51: 'Sand spit', c52: 'Lava field', f17: 'Lone tower',
      c53: 'Coastal pinewood', c54: 'Southern stone bridge', c55: 'Ford', c56: 'Olive groves', c57: 'Rock gate', c58: 'Oasis', c59: 'Lagoon', c60: 'Scrub island', f18: 'Amphitheatre',
      c61: 'Cove island', c62: 'Sea cave', c63: 'Atoll', c64: 'Twin island', c65: 'Forest island', c66: 'Wreck on the reef', c67: 'Green islands', c68: 'Island among the ice', f19: 'Sea fortress',
      c69: 'Snow massif', c70: 'Rock island in the ice', c71: 'Glacier islet', f20: 'Ice castle',
      c72: 'Crescent island', c73: 'Smoking island', c74: 'Wreck on the sandbank', c75: 'Palm islet', f21: 'Ruined temple', c76: 'Rock bridge', c77: 'Great oasis', c78: 'Caravan well', c79: 'Hot bay', c80: 'Red mesas', f22: 'Buried city',
      c81: 'Hunters’ camp', c82: 'Mammoth bones', c83: 'Ice cave', c84: 'Frozen pool', f23: 'Lonely watchtower', c85: 'Sandy islands', c86: 'Salt pans', c87: 'Savanna bridge', c88: 'Long beach', f24: 'Cape lighthouse', f25: 'Fort above the gulf',
      f26: 'Fort in the ice strait', c89: 'Northern fir wood', c90: 'Frozen waterfall', c91: 'Rock islet', c92: 'Overgrown pyramid', c93: 'Termite rocks', c94: 'Palm sand spit', c95: 'Lagoon island', f27: 'Rocky cape',
      c96: 'Crater lake', c97: 'Pine gully', c98: 'Rope bridge', c99: 'Basalt field', f28: 'Monastery among the volcanoes',
      c19: 'Steppe riders', c20: 'Toll men at the bridge', c21: 'Black pinewood', c22: 'Rock needles', c23: 'Stone city', c24: 'Lake reeds', c25: 'Long bridge', c26: 'Eagle’s nest', c27: 'Pirate cove', f13: 'Rock keep', f14: 'Lighthouse island',
      c7: 'Standing stones', c8: 'Red canyon', c9: 'Stone ring', c10: 'Ruined lighthouse', c11: 'Smugglers’ cove', c12: 'Steppe raiders', f4: 'Stone bridge', f5: 'Burnt hill fort', f6: 'Old quarry', f7: 'Lake island', s4: 'River delta', p_s4: 'Fishing town',
      c13: 'Volcano island', c14: 'Wreck on the reef', c15: 'Northern island', c16: 'Dragon’s lair', c17: 'Frozen tower', c18: 'Giant’s stair', f8: 'Sea fortress', f9: 'Tower on the stack', f10: 'Dwarven gate', f11: 'Mountain monastery', f12: 'Eagle castle', s5: 'Island cove', p_s5: 'Island harbour', s6: 'Hidden valley', p_s6: 'Mountain town',
      bot: 'Neighbour’s village', owner: 'Ruler', points: 'points', rank: 'Region ranking', you: 'You', shield: 'Protected for', stockNow: 'Stock to carry off', hallLv: 'Village level',
      raided: 'Raid!', heldOff: 'Attack repelled', plundered: 'Village plundered', attacker: 'Attacker', stolen: 'Taken', protect: 'You are under beginner protection until village level 3',
      region: 'Region map', backHome: 'Back to the village', camp: 'Camp', fort: 'Stronghold', site: 'Settlement site', held: 'Yours', unknown: 'Garrison unknown – send a scout',
      scoutIt: 'Send a scout', attack: 'Attack', pickArmy: 'Who to send', all: 'All', none: 'None', travel: 'One way', lootNow: 'Loot', regrow: 'regrows in',
      bonus: 'Bonus while held', b_wood: 'wood', b_stone: 'stone', b_silver: 'silver', siteSoon: 'A new settlement can be founded here. Coming soon.',
      mhall: 'Mountain Reeve', mmine: 'Stone Mine', msmelt: 'Silver Smelter', mhouses: 'Mountain Chalets', mpasture: 'Alpine Dairy', mtower: 'Watchtower', mmonk: 'Monastery',
      d_mhall: 'Runs the mountain town. Each level lets its buildings rise two levels higher and speeds up building.', d_mmine: 'The best stone in the region is quarried from this rock.', d_msmelt: 'Smelts ore from the surrounding adits into pure silver.',
      d_mhouses: 'Timber chalets for miners and herdsmen. More beds, more people.', d_mpasture: 'Sheep, cows and cheese from the high meadows feed more villagers and soldiers.', d_mtower: 'Watches the passes. Raiders are seen from afar: the defence of your realm grows.', d_mmonk: 'Monks copy books and advise the smiths. Research in the smithy goes faster.',
      mountName: 'Hidden Valley', foundSubMount: 'The third settlement of your realm: stone and silver from the mountains, pastures, a watchtower and a monastery that speeds up research.', toTown: 'To settlement', foundTown: 'Found the settlement', enterTown: 'Enter the settlement', needTownHall: 'Raise this settlement’s hall first', needHomeHall2: 'A settlement’s hall cannot outrank the village hall',
      hstore: 'Storehouse', hhouses: 'Cottages', hfarm: 'Farm', hsaw: 'Sawmill', hquarry: 'Quarry', hmine: 'Mine', hbarr: 'Barracks', hstable: 'Stables',
      hd_hstore: 'Enlarges this village\'s storage, hides part of the stock from raiders and adds carts.', hwall: 'Walls', hd_hwall: 'Protects the village: every level strengthens its garrison\'s defence. Without walls and soldiers a raider takes what he likes.', hd_hhouses: 'Beds for more people.', hd_hfarm: 'Food for people and army.', hd_hsaw: 'Gives wood.', hd_hquarry: 'Gives stone.', hd_hmine: 'Gives silver.',
      hd_hbarr: 'Trains infantry and archers in its own queue. Higher levels unlock better units and train faster.', hd_hstable: 'Trains scouts and cavalry in its own queue. Higher levels unlock better units and train faster.',
      land_plain: 'Meadows', land_forest: 'Forest clearing', land_coast: 'Coast', land_rock: 'Mountain plateau',
      hams: 'Villages', realm: 'Realm', upTo: 'up to', hamFree: 'Free plot', hamPick: 'What to build here?', hamBuildB: 'Build', hamUp: 'Upgrade', hamRaze: 'Demolish', hamRazeSure: 'Really demolish? Resources are not returned.', hamBusy: 'The village is already building', hamTraining: 'Units are still training here',
      hamFoundT: 'Found a village here', hamLook: 'Look of the village', hamSend: 'Send a nobleman with settlers', hamTrip: 'Settlers on the way', hamNeedNoble: 'You need a nobleman (hall, level 5)', hamLimit: 'You cannot have more villages yet – raise the hall', hamWater: 'This is water – pick a place on dry land', hamFog: 'Unexplored land – nobody can reach it yet', tooClose: 'Too close to another place', hamCount: 'Villages {n} / {m}',
      hamFounded: 'The settlers arrived: the village of {b} is founded!', hamEnter: 'Enter the village', hamWay: 'The journey takes', loyalty: 'Loyalty', loyDrop: 'The nobleman lowered loyalty by {n} to {l}', conquered: 'The village is yours!', backMap: 'Back to the map', hamEmpty: 'No village yet. Train a nobleman in the hall, tap a free spot of dry land on the region map and found the first one.',
      hamRename: 'Rename', hamSlots: 'plots built', needLevelB: 'from level {n}', farLand: 'Far land', wildCamp: 'A camp in a far land: stronger garrison, bigger loot.',
      fx_guard: 'Realm defence', fx_study: 'Research speed', fx_salt: 'Food across the realm', fx_march: 'Speed of raids over land',
      dhall: 'Delta Reeve', dfish: 'Fish Pens', dsmoke: 'Smokehouse', dhouses: 'Stilt Cottages', dreed: 'Reed Cutters', dsalt: 'Salt Works', dferry: 'Ferry',
      d_dhall: 'Runs the fishing town. Each level lets its buildings rise two levels higher and speeds up building.', d_dfish: 'Pens and weirs in the shallows give fish all year round. Feeds more villagers and soldiers.', d_dsmoke: 'Smoked fish sells well all over the land. Brings silver.',
      d_dhouses: 'Reed-thatched cottages of the fishermen. More beds, more people.', d_dreed: 'They cut reeds and willow and raft logs down the river. Gives wood.', d_dsalt: 'Salt from sea water keeps the stores. 2 % more food across the realm for every level.', d_dferry: 'Carries the army across the river arms. Raids over land are 3 % faster for every level.',
      deltaName: 'Reedmouth', foundSubDelta: 'The fourth settlement of your realm: fish and salt from the delta, smoked fish for sale, wood from the reed beds and a ferry that speeds up raids.',
      phall: 'Harbour Office', pdock: 'Fishing Jetty', phouses: 'Fishermen’s Cottages', pware: 'Harbour Warehouse', ptrade: 'Trading Post', pyard: 'Shipyard', plight: 'Lighthouse',
      d_phall: 'Runs the harbour. Each level lets the other harbour buildings rise two levels higher and speeds up building.', d_pdock: 'Fishermen from the jetty feed more villagers and soldiers across your realm.', d_phouses: 'Homes for fishermen and sailors. More beds, more people.',
      d_pware: 'Goods from the ships are stacked here. Enlarges the harbour\'s storage, hides part of the stock and adds carts.', d_ptrade: 'Merchants buy up goods from the ships. Brings silver.', d_pyard: 'Builds the ships that carry your army across the sea to the islands. Higher levels unlock bigger ships and speed up building and sailing.', d_plight: 'Guides merchant ships in safely. The trading post earns more.',
      portName: 'Quiet Bay', foundPort: 'Found the harbour', enterPort: 'Enter the harbour', toVillage: 'To the village', toPort: 'To the harbour', foundSub: 'The second settlement of your realm: its own buildings, fishermen, trade and ships to the islands.', founded: 'Harbour founded!', yourTown: 'Your settlement',
      needPHall: 'Raise the harbour office first', needHomeHall: 'The harbour office cannot outrank the village hall', needShips: 'Across the sea – build a shipyard in the harbour', overSea: 'Lies across the sea', fx_sail: 'Sailing speed', fx_trade: 'Trading post income', siteNeed: 'From village level {n}',
      p_s1: 'Harbour', p_s2: 'Monastery with vineyards', p_s3: 'Mining town', marching: 'Marching', returning: 'Returning', tooMany: '{n} of {m} parties are already out – a higher village level allows more', pickSome: 'Choose who to send', needScout: 'You need a scout (stables)',
      scouted: 'The scouts are back', captured: 'Stronghold captured', raidsOnMap: 'Raids are on the region map', openMap: 'Open the map',
      att: 'attack', def: 'defence', carry: 'carries', guards: 'Garrison', wall: 'wall', f_sure: 'Certain win', f_good: 'Good odds', f_even: 'Even', f_bad: 'Dangerous', noArmy: 'You have no army',
      report: 'Raid report', won: 'Victory', lostFight: 'Defeat', losses: 'Losses', loot: 'Loot', nothing: 'nothing', armyAtt: 'Attack', armyDef: 'Village defence',
      onRaid: 'The army is away on a raid', noFood: 'The village cannot feed more mouths – enlarge the farm or fishery', noPeople: 'The village needs at least 5 villagers', weak: 'Army too weak', needPower: 'needs power {n}',
      raidBack: 'The army is back: {t}', lost: '{n} fell', noLoss: 'no losses',
      /* raiding: hidden stock, the helper, the movement overview */
      agoT: '{t} ago', speedPer: '{t} per 1000 furlongs', dist: '{n} furlongs', parties: 'Parties {n} / {m}', moves: 'Movements', farm: 'Raid helper', farmShort: 'Raiding',
      mvOut: 'on the way out', mvBack: 'returning', mvHome: 'loot on the way home', andMore: 'More targets: {n} – all of them are in the movement overview',
      scoutStock: 'What lies there', scoutRate: 'Grows per hour', haul_all: 'You carried off everything.', haul_some: 'Something was left – the men came back full. Send more next time.', haul_none: 'The camp was empty – nothing to take.',
      haulS_all: 'took it all', haulS_some: 'came back full, some left', haulS_none: 'was empty',
      farmBeat1: 'A party was beaten: {b}', farmBeatN: '{n} parties were beaten – see the raid helper', incToast: 'An attack is coming! {who}, impact in {t}',
      wild_farm: 'Occupied farmstead', wild_den: 'Bandit den', wild_hunt: 'Poachers’ camp', mightL: 'strength', might1: 'tiny', might2: 'small', might3: 'medium', might4: 'great', might5: 'huge',
      lootUnknown: 'unknown – a scout or a raid will tell', seenAgo: 'seen', campRate: 'Grows by', lastRaid: 'Last raid',
      carryAll: 'Carries in all', paceBy: 'pace set by', wayBoth: 'there and back', tplSend: 'Send party {k}', tplNone: 'empty',
      repOn: '↻ Party {k} repeats – stop', repOff: '↻ Repeat the raid', farmOpen: 'Open the helper', partiesHere: 'Heading here: {a} · returning from here: {b}',
      repStarted: 'Party {k} will keep coming back here until you stop it or someone falls', repStopped: 'All repeats stopped', repStopped1: 'Repeat stopped', repEnded: 'repeat ended', repCount: 'repeating: {n}', repStopAll: 'Stop all repeats',
      farmOut: 'on the way, impact in', farmBack: 'returning, home in', farmNever: 'not raided yet', farmWall: 'defeat – send a stronger party or a scout', bySea: 'by sea',
      farmHour: 'Raids in the last hour: {n}', tplTimes: 'enough at home for {n}×', tplHint: 'Choose who rides in this party', tplDone: 'Done', tplEdit: 'Edit', tplTitle: 'Party {k}', tplHome: '{n} at home',
      tplNote: 'Across the sea the party takes the ships it needs. The hero and the war horn do not ride with helper parties. “Send to all” only goes where the party wins without a loss.',
      sendAll: 'Send {k} to all', fDist: 'Distance', fDistTo: 'within {n} furlongs', fDistAll: 'any distance', fFree: 'No party on the way', fFull: 'Last raid came back full', fFresh: 'Not raided yet', fShown: 'camps: {n}',
      farmSent: 'Party {k} sent {n}×', farmStrong: 'camps too strong for it: {n}', farmStrongAll: 'Every free camp is too strong for party {k} – break them with a bigger force first', farmNone: 'Nowhere to send – a party is already on its way everywhere',
      tplEmpty: 'Party {k} is empty – set it up in the raid helper', tplLack: 'Not enough soldiers at home for party {k}',
      incSiege: 'siege of a stronghold', incRevenge: 'revenge raid', incRaid: 'raid', incTarget: 'target:', incNone: 'Nobody is coming.',
      incHow: 'A neighbour’s raid is seen a few minutes ahead: time to recruit defenders, spend your stock or call a truce.',
      mv_out: 'Outgoing', mv_back: 'Returning', mv_inc: 'Incoming', mvExpand: 'expand', mvFirstBack: 'first one home', mvFirstHit: 'first impact', mvNextHit: 'next impact', mvNextBack: 'next return',
      mvHomeLine: 'On the way home: {w} wood, {s} stone, {g} silver', mvSortBack: 'Sort by return', mvSortHit: 'Sort by impact', mvNoBack: 'Nobody is returning.', mvNoOut: 'No party is on the way.',
      mFarmSub: 'parties A and B, every camp', mMovesSub: 'out {a} · back {b}',
      trade: 'Exchange', tradeDone: 'Exchanged', noMarket: 'Build a market',
      storeCap: 'storage', lackOf: 'Missing', missing: 'missing', fx_carts: 'Carts', needStoreT: 'The cost exceeds this settlement\'s storage – raise its office', hamNeedStore: 'The cost exceeds the village\'s storage – build or upgrade a Storehouse', hamOne: 'A village can have only one set of walls',
      fromL: 'From', toL: 'To', sendRes: 'Send resources', moveArmy: 'Move troops', bring: 'Fetch', bringT: 'Fetch resources', bringAll: 'Fetch all', bringEdit: 'Edit the shipment', bringNone: 'No other settlement has it right now, or has free carts.', bringPart: 'The other settlements cover only part. Still missing',
      roomLeft: 'room at the target', onWay: 'on the way', arrives: 'arrives at {t}', cartsUse: 'Carts: {n} of {m} free (the settlement has {a}, one carries {c})', noCarts: '{n} carts are needed, only {m} are free. A market, a storehouse and the hall add carts.', overWarn: 'Careful: {n} resources will not fit into the target\'s storage and will be lost!',
      haulSent: 'The carts have left, they arrive in {t}', haulDone: 'The carts arrived: {b}', haulLost: 'part did not fit into the storage and was lost', haulBack: 'empty, on the way home', cartsN: 'carts: {n}', shiftSent: 'The troops have left, they arrive in {t}', shiftDone: 'The troops arrived: {b}', shiftJoin: 'will join the garrison',
      shipsStay: 'Ships are moored only in the harbour', shipsNote: 'Ships are moored only in the harbour and cannot be moved.', needFleetHere: 'No ships sail from here. They are moored in the harbour – move your troops there.', seaFrom: 'Across the sea you sail from the harbour: that is where the ships are.', noArmyHere: 'There are no troops in this settlement',
      heroGoOn: 'The hero goes with the troops', heroGoOff: 'The hero stays', heroElse: 'The hero is in {b}', heroHow2: 'The hero belongs to the settlement he is in: he guards only that one and leads raids only from it. Send him elsewhere with a troop move.',
      mv_haul: 'Carts', mv_shift: 'Moves', mvNoHaul: 'No carts are on the road.', mvNoShift: 'No troops are on the move.', farmFromHint: 'Parties are counted against this settlement\'s garrison and return to it with their loot.',
      findHelp: 'Find support', helpT: 'Support for: {b}', helpSub: 'Impact in', defNow: 'defence now', helpBefore: 'in time', helpLate: 'arrives late', helpNone: 'You have no troops in other settlements that could come to help.', helpSend: 'Send support', helpSent: 'Support has left from {n} settlements',
      incNoble: 'with a nobleman – he wants to take the village!', incToastAt: '{who} is marching on {b}! Impact in {t}', incToastN: '{who} is leading a nobleman to {b} – he wants to take it! Impact in {t}', plunderedAt: '{b} plundered',
      loyDropMine: 'A foreign nobleman lowered the village\'s loyalty by {n} to {l}. At zero the village is lost – strengthen the garrison and build walls.', nobleOff: 'The nobleman was driven off – he will not try for this village again.',
      takenT: 'Village lost', takenD: '{who} has taken the village of {b}.', takenHow: 'Its stock and garrison are gone. Whatever was on the way there is turning back.', armyRealm: 'In the whole realm you have {n} soldiers (garrisons, parties, training).', realmHow: 'every settlement has its own stock and garrison', mRealmSub: '{n} settlements · stock, garrisons, carts'
    }
  };

  for (const n of WILD) { TEXT.cs[n.id] = n.name[0]; TEXT.en[n.id] = n.name[1]; }   // the small camps are named like every other place
  window.VillageData = Object.freeze({ WILD, BUILDINGS, ORDER, RES, TASKS, TEXT, UNITS, SPEED, REGION, HOME, BOTS, MOODS, REGION_SIZE, TOWNS, HAM, WORLD, EVENTS, DAILY, RESEARCH, ITEMS, TOTEMS, TRIBES, TITLES, CATS, HEROES, GEAR, FEATS });
})();
