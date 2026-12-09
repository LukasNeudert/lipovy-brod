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
  /* the three towns are TYPES: every player may found one of each, by tapping free land on the world map that suits it
     (the land rules are RULE.towns in engine.js). hall = the building that runs it; name / sub / need = text keys; needHall =
     the home hall level it needs (internal, the player sees +1); was = where the town stood when it had a fixed site (s1 / s6 /
     s4): only read once to give a town founded in an old save its position; hint = good spots near home that the guided
     task points at (checked against the map picture on 9 Dec 2026). */
  const TOWNS = {
    port: { hall: 'phall', name: 'portName', sub: 'foundSub', need: 'tnNeed_port', cost: { wood: 4000, stone: 4000, silver: 2500 }, needHall: 8, was: { x: 1815, y: 1722 },
      hint: [[1800, 1700], [1600, 1100], [2000, 2200], [1900, 2700], [2000, -400]] },
    mount: { hall: 'mhall', name: 'mountName', sub: 'foundSubMount', need: 'tnNeed_mount', cost: { wood: 20000, stone: 20000, silver: 15000 }, needHall: 13, was: { x: 3139, y: 490 },
      hint: [[2200, 1000], [2700, 1000], [1700, 900], [2200, 500], [1700, -100]] },
    delta: { hall: 'dhall', name: 'deltaName', sub: 'foundSubDelta', need: 'tnNeed_delta', cost: { wood: 60000, stone: 50000, silver: 40000 }, needHall: 14, was: { x: 2677, y: 2209 },
      hint: [[2100, 1600], [2200, 2300], [3200, 1300], [2100, 2800], [5100, 1200]] }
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
     (infantry: 60 minutes per 1000 map pixels; the screens call a map pixel a "hon"). */
  const SPEED = { spear: 1, sword: 1.2, axe: 1, archer: 1, scout: .4, lcav: .5, hcav: .6, ram: 1.8, barge: 1, cog: 1.25, galley: .7, noble: 1.6 };
  /* The region around the village (single-player for now; these become shared places on the server later).
     x, y = position on the world map (map pixels). Marching time follows the distance from the village.
     camp: keeps gathering loot: `loot` is what its store holds at most, and an empty store is full again after `regen`
     minutes (so it yields loot / regen per minute). After a defeat the garrison is weak and is back in full after three times
     `regen`: a store that has just filled up again is still thinly guarded, which is what makes going back worth it.
     (The nearest camps had `regen` 20-100; raised so that one camp yields hundreds per hour, not thousands.)
     fort: neutral stronghold; beat its garrison and it is yours and gives `bonus` (share added to that output).
     (There were also `site`s, fixed places for the towns; since 9 Dec 2026 a town is founded on any land that suits its type.) */
  const REGION = [
    { id: 'c1', kind: 'camp', x: 1997, y: 1443, wall: 0, regen: 45, guard: { spear: 2 }, loot: { wood: 300, stone: 100, silver: 100 } },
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
    { id: 'f15', sea: true, kind: 'fort', x: 9768, y: 1380, wall: 16, guard: { sword: 380, spear: 320, archer: 300, hcav: 90 }, bonus: { wood: .15, stone: .15, silver: .15 } },
    /* the fallen empire in the farthest east (art/e4, map x 13248..16128), the ice peaks above it (art/ne4) and the jungle isles
       below it (art/se4); all by ship. The strongest places of the world: half as strong again as the volcano land, and richer. */
    { id: 'f29', sea: true, kind: 'fort', x: 14247, y: 1320, wall: 24, guard: { sword: 820, spear: 720, archer: 680, hcav: 240 }, bonus: { wood: .25, stone: .25, silver: .25 } },
    { id: 'c100', sea: true, kind: 'camp', x: 14007, y: 345, wall: 17, regen: 540, guard: { axe: 620, archer: 520, spear: 420 }, loot: { wood: 380000, stone: 90000, silver: 160000 } },
    { id: 'c101', sea: true, kind: 'camp', x: 14049, y: 840, wall: 21, regen: 600, guard: { sword: 680, spear: 600, archer: 560 }, loot: { wood: 140000, stone: 330000, silver: 260000 } },
    { id: 'c102', sea: true, kind: 'camp', x: 15567, y: 909, wall: 18, regen: 540, guard: { archer: 640, sword: 560, spear: 480 }, loot: { wood: 160000, stone: 240000, silver: 300000 } },
    { id: 'c103', sea: true, kind: 'camp', x: 13647, y: 1161, wall: 14, regen: 540, guard: { lcav: 520, hcav: 220, spear: 360, archer: 300 }, loot: { wood: 180000, stone: 140000, silver: 340000 } },
    { id: 'c104', sea: true, kind: 'camp', x: 13548, y: 1299, wall: 19, regen: 540, guard: { sword: 600, archer: 540, spear: 520 }, loot: { wood: 120000, stone: 360000, silver: 240000 } },
    { id: 'c105', sea: true, kind: 'camp', x: 14007, y: 1701, wall: 20, regen: 600, guard: { sword: 700, spear: 620, archer: 580, hcav: 180 }, loot: { wood: 160000, stone: 380000, silver: 360000 } },
    { id: 'c106', sea: true, kind: 'camp', x: 15087, y: 1500, wall: 18, regen: 600, guard: { axe: 640, archer: 560, sword: 520, hcav: 160 }, loot: { wood: 110000, stone: 200000, silver: 520000 } },
    { id: 'c107', sea: true, kind: 'camp', x: 14247, y: 2661, wall: 19, regen: 540, guard: { archer: 680, spear: 560, sword: 480 }, loot: { wood: 150000, stone: 300000, silver: 280000 } },
    { id: 'c108', sea: true, kind: 'camp', x: 15648, y: 2001, wall: 16, regen: 540, guard: { axe: 600, archer: 520, lcav: 240 }, loot: { wood: 260000, stone: 150000, silver: 300000 } },
    { id: 'c109', sea: true, kind: 'camp', x: 15069, y: 2520, wall: 17, regen: 540, guard: { axe: 580, archer: 560, spear: 380 }, loot: { wood: 200000, stone: 220000, silver: 280000 } },
    { id: 'f30', sea: true, kind: 'fort', x: 15168, y: 321, wall: 22, guard: { sword: 720, spear: 640, archer: 600, hcav: 180 }, bonus: { stone: .25, silver: .35 } },
    { id: 'f31', sea: true, kind: 'fort', x: 15618, y: -1176, wall: 23, guard: { sword: 760, archer: 680, spear: 620, hcav: 200 }, bonus: { stone: .35, silver: .3 } },
    { id: 'c110', sea: true, kind: 'camp', x: 14958, y: -1281, wall: 19, regen: 600, guard: { sword: 660, spear: 580, archer: 560 }, loot: { wood: 110000, stone: 340000, silver: 380000 } },
    { id: 'c111', sea: true, kind: 'camp', x: 15408, y: -576, wall: 22, regen: 660, guard: { sword: 760, archer: 640, spear: 620, hcav: 200 }, loot: { wood: 80000, stone: 460000, silver: 480000 } },
    { id: 'c112', sea: true, kind: 'camp', x: 13908, y: -786, wall: 17, regen: 540, guard: { axe: 600, archer: 540, spear: 440 }, loot: { wood: 340000, stone: 120000, silver: 200000 } },
    { id: 'c113', sea: true, kind: 'camp', x: 14148, y: -246, wall: 18, regen: 540, guard: { sword: 620, spear: 560, archer: 520 }, loot: { wood: 130000, stone: 320000, silver: 300000 } },
    { id: 'c114', sea: true, kind: 'camp', x: 14628, y: -666, wall: 20, regen: 600, guard: { sword: 680, archer: 620, spear: 560, hcav: 160 }, loot: { wood: 120000, stone: 360000, silver: 400000 } },
    { id: 'f32', sea: true, kind: 'fort', x: 14178, y: 3276, wall: 22, guard: { sword: 700, spear: 640, archer: 600, hcav: 180 }, bonus: { wood: .3, silver: .3 } },
    { id: 'c115', sea: true, kind: 'camp', x: 13998, y: 3486, wall: 16, regen: 540, guard: { axe: 640, archer: 560, spear: 400 }, loot: { wood: 400000, stone: 100000, silver: 220000 } },
    { id: 'c116', sea: true, kind: 'camp', x: 15288, y: 3396, wall: 15, regen: 540, guard: { axe: 600, archer: 540, lcav: 220 }, loot: { wood: 220000, stone: 140000, silver: 360000 } },
    { id: 'c117', sea: true, kind: 'camp', x: 15318, y: 3816, wall: 18, regen: 600, guard: { sword: 620, spear: 560, archer: 560, lcav: 200 }, loot: { wood: 180000, stone: 300000, silver: 340000 } },
    { id: 'c118', sea: true, kind: 'camp', x: 14808, y: 4086, wall: 19, regen: 540, guard: { sword: 640, archer: 600, spear: 520 }, loot: { wood: 150000, stone: 330000, silver: 320000 } },
    { id: 'c119', sea: true, kind: 'camp', x: 13758, y: 4236, wall: 8, regen: 720, guard: { axe: 320, archer: 260 }, loot: { wood: 60000, stone: 40000, silver: 620000 } }
  ];
  const HOME = { x: 2178, y: 1345 };
  /* Small camps scattered over the whole world (positions from tools/gen_camps.py: seeded, on dry land, away from named
     places; the third number marks a camp that needs ships). Everything else follows from the distance to the village:
     the farther, the bigger the garrison, the store and the hourly yield. Three sorts by who lives there:
     farm (spearmen and archers, mostly wood), den (axemen and spearmen, mostly silver), hunt (archers and swordsmen, stone). */
  const WILD_AT = [[2283,1348],[2137,1245],[2090,1515],[2020,1121],[2377,1144],[2391,1558],[2505,1404],[1844,1406],[2245,962],[2048,960],[1928,1678],[2441,1707],[2245,1801],[1898,972],[2408,939],[2632,1548],[1648,1300],[2227,798],[1674,1568],[2731,1242],[2576,922],[2355,1909],[1792,832],[2050,709],[2827,1386],[2792,1103],[2804,1579],[2627,1849],[2177,2022],[1497,1476],[1886,1977],[2510,1959],[2767,1754],[2748,873],[2572,705],[2146,589],[2407,2076],[2007,2092],[1759,685],[1416,1162],[1371,1310],[2914,1004],[2660,1999],[2266,2165],[1602,752],[2947,1717],[1911,519],[2789,726],[3047,1259],[1772,2132],[2827,1960],[2548,2165],[2486,470],[2682,559],[3101,1517],[1365,843],[2971,791],[1602,488],[2252,2382],[2979,2036],[1968,297],[3148,1809],[2215,231],[2583,2388],[2972,533],[3271,1009],[1345,552],[2822,386],[1997,2492],[3352,1348],[3324,1686],[2927,2284],[1110,1954,1],[1704,171],[1792,2562],[3215,593],[2342,20],[3415,777],[830,1564,1],[2127,2710],[2648,2629],[2884,2520],[3322,2110],[3039,268],[1912,-9],[2456,2717],[3605,1553],[1025,464,1],[3282,388],[3612,1024],[2926,49],[1896,2833],[3615,1863],[3178,2500],[796,2004,1],[580,1280,1],[3544,2184],[3400,2384],[3047,2698],[2646,2893],[634,832,1],[963,259,1],[3818,1267],[3729,804],[598,1810,1],[3618,504],[1577,-213],[2904,2859],[3251,10],[3741,2060],[3480,210],[2073,3079],[3926,1521],[2454,3087],[3905,1775],[3426,2659],[418,903,1],[2802,3051],[3184,2865],[3095,-240],[923,4,1],[3846,542],[3620,2531],[1871,3192],[495,2180,1],[394,1974,1],[2394,-548],[1545,3163],[3681,140],[4072,975],[359,692,1],[4024,1956],[4130,1256],[3827,293],[4102,1699],[3901,2274],[2233,3302],[2810,-526],[1681,-596],[3457,2942],[134,1784,1],[2072,3437],[2004,-744],[346,298,1],[3121,3235],[3318,3131],[1655,3416],[3365,-433],[2863,3371],[1863,3470],[2401,3483],[3914,75],[130,678,1],[4326,1560],[4119,2290],[429,78,1],[4260,1924],[4349,1243],[2613,3490],[4319,858],[3769,2863],[4026,2627],[792,3167,1],[2604,-949],[4499,1712],[2153,3705],[3854,-324],[359,-240,1],[3428,3409],[1337,3617],[4554,797],[2501,3765],[3159,3628],[4521,440],[4693,1257],[1732,3889],[4446,2582],[-411,1338,1],[-403,1858,1],[4035,3224],[4722,2086],[4496,-24],[2943,3982],[4335,3053],[1994,4101],[719,3696,1],[2371,4129],[3448,3831],[3760,3675],[5020,1001],[5009,1795],[5072,1347],[4266,-675],[-688,844,1],[5008,592],[-398,2747,1],[4809,2683],[4175,3525],[-791,1417,1],[5014,2309],[-795,1969,1],[3189,4292],[4021,3877],[5301,761],[2100,4526],[2609,4521],[1754,4523],[-772,2628,1],[-909,408,1],[4798,3231],[4570,3537],[4492,-939],[3751,4196],[5435,1404],[1411,4518],[2941,4522],[773,4299],[5224,2575],[5463,1054],[5047,2986],[5337,336],[5459,1922],[-1171,1116,1],[5412,2260],[-906,-41,1],[-599,3296,1],[3514,4512],[4308,4045],[-463,3635,1],[-667,-748,1],[5669,688],[4047,4401],[5505,-12],[5400,2974],[4959,-966],[5802,1323],[4732,3921],[-1477,1361,1],[-1299,2487,1],[5157,3487],[5792,2076],[5662,2668],[5260,-762],[5944,1635],[-1108,3232,1],[5856,387],[-571,-1334],[-1647,848,1],[5489,3324],[4702,4292],[6015,740],[-329,4332,1],[5934,2454],[4450,4535],[5587,-609],[5159,3966],[6171,1391],[-1646,2601,1],[5939,-91],[5869,2957],[-1626,6,1],[6152,2127],[6200,353],[5934,-502],[5055,4387],[5827,3435],[6351,794],[-2011,708,1],[6246,2629],[-1567,3403,1],[6456,1690],[5834,-912],[-1109,4116,1],[5589,3985],[-2118,2327,1],[5437,4329],[6302,-258],[-2232,1734,1],[6514,2310],[6332,2956],[6710,988],[6781,1466],[-1810,3700,1],[6758,403,1],[6357,3444],[-2080,3305,1],[6119,3883],[5852,4333],[6682,2832],[6628,-392],[-2610,2307,1],[-2137,3635,1],[7059,1126,1],[6955,2486],[6812,3209],[6233,4264],[-2424,3323,1],[6607,3971],[-2074,4255,1],[6899,3656],[7073,-581],[-2602,4103,1],[6905,4350],[7250,3940],[7978,1830,1],[8055,1376,1],[7302,4531,1],[7920,3313,1],[8260,434,1],[7819,3908,1],[8330,2112,1],[8418,879,1],[8512,1401,1],[8468,2578,1],[7795,4486,1],[8710,1926,1],[8337,3614,1],[8329,-1067,1],[8836,2358,1],[8914,1226,1],[8881,359,1],[8715,-552,1],[9017,811,1],[8523,4139,1],[8941,3163,1],[8790,3777,1],[9346,1467,1],[9399,1892,1],[9357,2573,1],[9518,939,1],[8915,4518,1],[9370,-693,1],[9400,3291,1],[9581,257,1],[9215,4069,1],[9915,1127,1],[9802,2789,1],[9883,2347,1],[9988,1720,1],[9838,-263,1],[10021,719,1],[9784,3544,1],[10036,276,1],[9699,3994,1],[10069,3196,1],[10113,-592,1],[10334,2108,1],[9760,4483,1],[10283,2814,1],[10460,355,1],[10207,3607,1],[10518,1728,1],[10541,1234,1],[10544,789,1],[10129,4088,1],[10761,2408,1],[10727,3156,1],[10946,1049,1],[10931,1943,1],[10911,388,1],[10637,3834,1],[10415,4499,1],[11062,2732,1],[11189,1546,1],[11390,1078,1],[11370,243,1],[11191,3462,1],[10922,4430,1],[11475,666,1],[11607,2108,1],[11571,2534,1],[11295,4031,1],[11525,-519,1],[11838,1459,1],[11898,1036,1],[11802,2910,1],[11453,4459,1],[11943,467,1],[11769,3520,1],[11798,-969,1],[12045,-221,1],[11923,4028,1],[12294,1878,1],[12143,3253,1],[12237,2807,1],[12347,1092,1],[11923,4462,1],[12368,277,1],[12549,2220,1],[12536,-176,1],[12398,3905,1],[12413,-1284,1],[12747,2900,1],[12713,-610,1],[12429,4520,1],[12900,1900,1],[12958,1435,1],[12956,2332,1],[12995,445,1],[12957,-65,1],[12847,3554,1],[13148,1043,1],[12942,-1317,1],[12993,4441,1],[14842,1773,1],[15530,1188,1],[14250,1074,1],[14053,1818,1],[14435,2765,1],[15622,1679,1],[15097,1087,1],[15868,677,1],[13546,2424,1],[14080,2278,1],[13830,1278,1],[14609,1408,1],[14679,483,1],[14231,508,1],[13746,586,1],[14629,2158,1],[15109,607,1],[13466,1781,1],[15312,2101,1],[13973,2790,1],[16031,1338,1],[13398,235,1],[14686,909,1],[13969,161,1],[14204,-445,1],[15801,-437,1],[15029,-872,1],[15572,-971,1],[13569,-383,1],[14516,3519,1],[14047,3351,1],[14171,3856,1],[14676,4102,1],[15097,3851,1],[13518,3697,1],[15600,3427,1],[13415,4532,1],[15540,3851,1],[15228,3225,1]];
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
    const men = (1 + 24 * Math.pow(s, 1.35)) * (K[2] === 'hunt' ? .75 : 1), cap = 300 + 1500 * Math.pow(s, 1.6), n = { id: 'w' + (i + 1), kind: 'camp', wild: K[2], x: p[0], y: p[1], wall: Math.min(10, Math.floor(s * 1.2)), regen: Math.round(Math.min(480, 60 + 60 * s)), guard: {}, loot: {}, name: [K[0] + ' ' + by[0], K[1] + ' ' + by[1]] };
    if (p[2]) n.sea = true;
    for (const u of Object.keys(mix[0])) n.guard[u] = Math.max(1, Math.round(men * mix[0][u]));
    if (K[2] === 'den' && s > 3) n.guard.lcav = Math.round(men * .15);   // far dens keep riders
    for (const k of Object.keys(mix[1])) n.loot[k] = Math.round(cap * mix[1][k] / 10) * 10;
    return n;
  });
  /* Small villages: founded anywhere on dry land (or won from a neighbour), eight plots each, the player picks what stands where.
     Stock, food and people are shared with the realm; every barracks and stable trains on its own. */
  const HAM = {
    slots: 8, max: 10, lands: ['plain', 'forest', 'coast', 'rock', 'desert', 'snow', 'tropic', 'river'],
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
      /* the walls ring the whole village (state: the village's `wall`), they never take a plot; built through the village's
         normal queue. Each level strengthens the defence (engine.js defenceOf). `tiers`: from these wall levels the landscape
         shows a palisade, a timber rampart with towers, stone walls (art/ham/<land>-wall<1|2|3>.jpg). */
      hwall: { cost: { wood: 300, stone: 500 }, secs: 50, wall: true, tiers: [1, 4, 8] },
      /* the small harbour: only in a village flagged coastal, one per village. It builds the small ships (`needs`: the level a
         ship asks for here; war galleys stay in the big shipyard), its fishermen feed a few mouths and the village's carts
         roll `cart` faster per level (goods go along the shore). */
      hport: { cost: { wood: 600, stone: 350, silver: 250 }, secs: 70, one: true, coast: true, feeds: 5, cart: .03, trains: ['barge', 'cog'], needs: { barge: 1, cog: 5 } }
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
      { lo: 'art/ne3/lo.jpg', dir: 'art/ne3/t', x: 10368, y: -1536, w: 2880, h: 1536 },
      { lo: 'art/e4/lo.jpg', dir: 'art/e4/t', x: 13248, y: 0, w: 2880, h: 3072 },
      { lo: 'art/ne4/lo.jpg', dir: 'art/ne4/t', x: 13248, y: -1536, w: 2880, h: 1536 },
      { lo: 'art/se4/lo.jpg', dir: 'art/se4/t', x: 13248, y: 3072, w: 2880, h: 1536 }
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
    { id: 'b24', who: 'Bohdana', town: 'Písečná', x: 2156, y: 2204, base: 1, rate: .9, mood: 'def' },
    /* Neighbours of the far lands (far = the index of their region in WORLD.regions, land = the look of the village when it
       is won). Their spots were picked on dry land with the map's own land test. They are the stronger the farther they live
       (base), they do not ride against you unless one of your towns or small villages lies within RULE.farRaid of them (or you
       plundered them); the home village is never their goal by itself, and their heroes stay out of the hero events, so the first days of a new game are what they were. */
    { id: 'b25', who: 'Hynek', town: 'Mlýnská Lhota', x: 6286, y: 2293, base: 12, rate: 1.6, mood: 'mix', far: 1, land: 'plain' },
    { id: 'b26', who: 'Markéta', town: 'Hraniční Brod', x: 4907, y: 2187, base: 10, rate: 1.6, mood: 'def', far: 1, land: 'plain' },
    { id: 'b27', who: 'Zbyněk', town: 'Zelená Louka', x: 5791, y: 2764, base: 12, rate: 1.8, mood: 'att', far: 1, land: 'plain' },
    { id: 'b28', who: 'Anežka', town: 'Podskalí', x: 5857, y: 1536, base: 11, rate: 1.5, mood: 'mix', far: 1, land: 'rock' },
    { id: 'b29', who: 'Bořivoj', town: 'Horní Stráž', x: 6483, y: 615, base: 12, rate: 1.7, mood: 'def', far: 1, land: 'rock' },
    { id: 'b30', who: 'Sudomír', town: 'Vodopády', x: 9234, y: 631, base: 16, rate: 2.0, mood: 'def', far: 2, land: 'rock' },
    { id: 'b31', who: 'Kunhuta', town: 'Listopadná', x: 8821, y: 1995, base: 16, rate: 1.8, mood: 'att', far: 2, land: 'forest' },
    { id: 'b32', who: 'Vítek', town: 'Jantarová', x: 9387, y: 1136, base: 16, rate: 2.0, mood: 'mix', far: 2, land: 'forest' },
    { id: 'b33', who: 'Eliška', town: 'Ústí', x: 9611, y: 2118, base: 17, rate: 2.1, mood: 'def', far: 2, land: 'forest' },
    { id: 'b34', who: 'Ojíř', town: 'Medová', x: 8561, y: 492, base: 15, rate: 1.8, mood: 'att', far: 2, land: 'forest' },
    { id: 'b35', who: 'Mstislav', town: 'Sněžná', x: 4170, y: -525, base: 10, rate: 1.5, mood: 'att', far: 3, land: 'snow' },
    { id: 'b36', who: 'Doubravka', town: 'Sopečná', x: 12776, y: 1635, base: 21, rate: 2.4, mood: 'att', far: 4, land: 'snow' },
    { id: 'b37', who: 'Radim', town: 'Vinice', x: 11965, y: 1394, base: 20, rate: 2.1, mood: 'mix', far: 4, land: 'forest' },
    { id: 'b38', who: 'Svatava', town: 'Bílé Útesy', x: 12347, y: 2135, base: 21, rate: 2.2, mood: 'def', far: 4, land: 'rock' },
    { id: 'b39', who: 'Lutobor', town: 'Bahnisko', x: 10759, y: 1194, base: 18, rate: 2.2, mood: 'att', far: 4, land: 'rock' },
    { id: 'b40', who: 'Přibyslava', town: 'Rákosí', x: 10752, y: 2672, base: 18, rate: 2.0, mood: 'mix', far: 4, land: 'rock' },
    { id: 'b41', who: 'Jarohněv', town: 'Rudý Kaňon', x: 3611, y: 4197, base: 11, rate: 1.6, mood: 'mix', far: 5, land: 'rock' },
    { id: 'b42', who: 'Háta', town: 'Polná', x: 2087, y: 3997, base: 10, rate: 1.6, mood: 'def', far: 5, land: 'plain' },
    { id: 'b43', who: 'Děpolt', town: 'Stará Mez', x: 3686, y: 3389, base: 10, rate: 1.4, mood: 'att', far: 5, land: 'plain' },
    { id: 'b44', who: 'Rostislav', town: 'Želví Zátoka', x: -2197, y: 3440, base: 13, rate: 1.7, mood: 'mix', far: 8, land: 'tropic' },
    { id: 'b45', who: 'Zubejda', town: 'Červená Skála', x: 6835, y: 3484, base: 13, rate: 1.9, mood: 'mix', far: 9, land: 'desert' },
    { id: 'b46', who: 'Chval', town: 'Palmový Háj', x: 4979, y: 3987, base: 12, rate: 1.6, mood: 'def', far: 9, land: 'desert' },
    { id: 'b47', who: 'Sámo', town: 'Duny', x: 5529, y: 4124, base: 12, rate: 1.7, mood: 'att', far: 9, land: 'desert' },
    { id: 'b48', who: 'Vojen', town: 'Ledová Sluj', x: 5199, y: -516, base: 11, rate: 1.7, mood: 'att', far: 10, land: 'snow' },
    { id: 'b49', who: 'Neklan', town: 'Savana', x: 9701, y: 3684, base: 17, rate: 1.9, mood: 'att', far: 11, land: 'tropic' },
    { id: 'b50', who: 'Libuše', town: 'Bílá Pláž', x: 9311, y: 4244, base: 17, rate: 2.0, mood: 'mix', far: 11, land: 'tropic' },
    { id: 'b51', who: 'Křesomysl', town: 'Staré Zříceniny', x: 8783, y: 4091, base: 16, rate: 2.1, mood: 'def', far: 11, land: 'desert' },
    { id: 'b52', who: 'Itzel', town: 'Termití Vrch', x: 11039, y: 4232, base: 19, rate: 2.0, mood: 'mix', far: 13, land: 'tropic' },
    { id: 'b53', who: 'Hostivít', town: 'Hadí Chrám', x: 10858, y: 3362, base: 19, rate: 2.1, mood: 'def', far: 13, land: 'tropic' },
    { id: 'b54', who: 'Tecún', town: 'Liánov', x: 11858, y: 4284, base: 20, rate: 2.3, mood: 'att', far: 13, land: 'tropic' },
    { id: 'b55', who: 'Spytihněv', town: 'Kořeny', x: 13515, y: 1519, base: 22, rate: 2.2, mood: 'def', far: 15, land: 'rock' },
    { id: 'b56', who: 'Adléta', town: 'Padlé Město', x: 14358, y: 1601, base: 23, rate: 2.4, mood: 'att', far: 15, land: 'rock' },
    { id: 'b57', who: 'Vnislav', town: 'Zlatý Lán', x: 13907, y: 913, base: 23, rate: 2.5, mood: 'mix', far: 15, land: 'plain' },
    { id: 'b58', who: 'Krok', town: 'Sráz', x: 13708, y: 2511, base: 23, rate: 2.3, mood: 'def', far: 15, land: 'rock' },
    { id: 'b59', who: 'Strojmír', town: 'Poslední Výspa', x: 14877, y: 887, base: 24, rate: 2.5, mood: 'att', far: 15, land: 'rock' },
    { id: 'b60', who: 'Sněhna', town: 'Zmrzlá', x: 3126, y: -1287, base: 10, rate: 1.7, mood: 'mix', far: 3, land: 'snow' },
    { id: 'b61', who: 'Mrazoň', town: 'Vichrov', x: 2356, y: -1199, base: 10, rate: 1.4, mood: 'def', far: 3, land: 'snow' },
    { id: 'b62', who: 'Ondráš', town: 'Ostrovec', x: -1152, y: 2677, base: 11, rate: 1.6, mood: 'att', far: 6, land: 'coast' },
    { id: 'b63', who: 'Vlna', town: 'Racčí Skála', x: -594, y: 1214, base: 10, rate: 1.7, mood: 'mix', far: 6, land: 'coast' },
    { id: 'b64', who: 'Ledomír', town: 'Kra', x: -297, y: -1180, base: 11, rate: 1.5, mood: 'mix', far: 7, land: 'snow' },
    { id: 'b65', who: 'Korál', town: 'Laguna', x: -1610, y: 3741, base: 12, rate: 1.7, mood: 'mix', far: 8, land: 'tropic' },
    { id: 'b66', who: 'Jinovatka', town: 'Modrý Led', x: 5917, y: -1264, base: 13, rate: 1.8, mood: 'att', far: 10, land: 'snow' },
    { id: 'b67', who: 'Zimoslav', town: 'Ledopád', x: 7004, y: -941, base: 14, rate: 1.7, mood: 'mix', far: 10, land: 'snow' },
    { id: 'b68', who: 'Severín', town: 'Tulení Mys', x: 10041, y: -891, base: 18, rate: 2.0, mood: 'att', far: 12, land: 'snow' },
    { id: 'b69', who: 'Krasava', town: 'Bílé Ticho', x: 9567, y: -1136, base: 17, rate: 2.1, mood: 'mix', far: 12, land: 'snow' },
    { id: 'b70', who: 'Ledana', town: 'Ledové Jehly', x: 15513, y: -1092, base: 25, rate: 2.4, mood: 'mix', far: 16, land: 'snow' },
    { id: 'b71', who: 'Hromnice', town: 'Mrazivá Brána', x: 14101, y: -1242, base: 23, rate: 2.4, mood: 'def', far: 16, land: 'snow' },
    { id: 'b72', who: 'Tajfun', town: 'Dýmající Ostrov', x: 14353, y: 3316, base: 24, rate: 2.5, mood: 'def', far: 17, land: 'tropic' },
    { id: 'b73', who: 'Lávka', town: 'Vrakoviště', x: 13803, y: 3684, base: 23, rate: 2.3, mood: 'att', far: 17, land: 'tropic' }
  ];
  const MOODS = { def: { spear: 3, sword: 2, archer: 3 }, att: { spear: 1, axe: 4, lcav: 1 }, mix: { spear: 2, sword: 1, axe: 2, archer: 1 } };

  /* ====== Dukáty (the bonus currency), Královská přízeň (VIP), packages, the building queue ======
     EVERY price and amount of these systems lives in this one table, so it can be tuned in one place.
     Dukáty are earned only by playing: there is no purchase anywhere. The aim is that an active player earns roughly
     30-60 a day (daily reward ~4, three daily tasks 16, weekly goals ~9, defences, finds, guided tasks, badges and
     first-time achievements the rest) and a casual one 10-20 (daily reward and a daily task or two). */
  const ECON = {
    /* ---- income ---- */
    daily: [2, 2, 3, 3, 4, 4, 10],                  // dukáty with the daily reward, by the day of the streak
    dailyPack: { 2: 'p_wood_s', 4: 'p_stone_s', 6: 'p_silver_s', 7: 'p_all_m' },   // packages that come with it on those days
    quest: { n: 3, duc: 4, share: .04, all: { duc: 4, item: 'p_all_s' } },   // daily tasks: how many a day, dukáty each, resources each (share of the storage), the bonus for doing all of them
    week: { n: 3, duc: 20, item: 'p_all_m' },       // weekly realm goals: how many, dukáty and the package for each
    first: { ham: 10, fort: 10, conquer: 20, region: 8 },   // first village founded / first stronghold / first conquered village / each new region reached
    defence: 2, siege: 3,                           // a neighbour's raid held off / a siege of your stronghold held off
    find: { raid: .08, raidDuc: [1, 3], raidPack: .05, mission: .5, missionDuc: [2, 6] },   // a won manual raid: chance of dukáty (from-to) and of a small package; hero missions: the same for the missions helper
    feat: [2, 4, 8],                                // badges: the first, second and third badge of one kind
    migrate: 60,                                    // the most an older save gets at once for guided tasks it had already done
    /* ---- prices ---- */
    vip: { 1: 30, 7: 180, 30: 600 }, vipTrial: 24,  // Královská přízeň: days -> dukáty (a week = what an active player earns in 4-5 days); once per game the first `vipTrial` hours are free (a taste before saving up)
    finish: { per: 600, min: 1, cap: 30, free: 300 },   // "finish now": 1 dukát per started `per` seconds, at least `min`, at most `cap`; the last `free` seconds of a construction are free for everyone
    pack: { s: { hours: 1, price: 3 }, m: { hours: 4, price: 10 }, l: { hours: 12, price: 25 }, all: .6, allPrice: 1.6, floor: 400 },   // packages: hours of the realm's own hourly output of that resource (never counted below `floor` an hour); the mixed one gives `all` x the hours of each resource for `allPrice` x the price
    rename: 5, look: 10, carts: 2, streak: 5, streakDays: 3,   // rename a village (the first time is free), change its look, call empty carts home, keep the daily streak after up to `streakDays` missed days
    /* ---- what Královská přízeň changes ---- */
    vipProd: .2, vipCart: .5,                       // output of wood, stone and silver; what a cart carries
    queue: 2, vipQueue: 5, refund: .7,              // constructions per settlement (running + waiting) without / with VIP; share returned when a STARTED construction is cancelled (a waiting one returns everything)
    auto: { range: [15, 30, 60, 120], keep: 0 }     // automatic raiding: the reach offered (minutes of infantry on the march) and the default home reserve
  };
  /* Daily tasks and weekly realm goals. Each counts a lifetime counter from the moment it was dealt.
     k = the counter; n = [base, + per village level]; hours = instead: that many hours of the realm's output; need = when it may be dealt
     (a building that must stand, 'many' = more than one settlement, 'chain' = guided tasks left, 'inc' = an attack is announced). */
  const QUESTS = {
    day: [
      { id: 'q_built', k: 'built', n: [2, .15] }, { id: 'q_made', k: 'made', hours: 4 }, { id: 'q_tasks', k: 'tasks', n: [2, 0], need: 'chain' },
      { id: 'q_wins', k: 'wins', n: [3, 1], need: 'barracks' }, { id: 'q_loot', k: 'loot', hours: 1.5, need: 'barracks' }, { id: 'q_trained', k: 'trained', n: [5, 3], need: 'barracks' },
      { id: 'q_scouts', k: 'scouts', n: [1, .2], need: 'stables' }, { id: 'q_carts', k: 'carts', n: [2, .2], need: 'many' }, { id: 'q_events', k: 'events', n: [1, 0], need: 'hall' },
      { id: 'q_study', k: 'studied', n: [1, 0], need: 'smithy' }, { id: 'q_def', k: 'defended', n: [1, 0], need: 'inc' }
    ],
    week: [
      { id: 'q_built', k: 'built', n: [10, 1] }, { id: 'q_made', k: 'made', hours: 60 }, { id: 'q_tasks', k: 'tasks', n: [6, 0], need: 'chain' },
      { id: 'q_wins', k: 'wins', n: [25, 6], need: 'barracks' }, { id: 'q_loot', k: 'loot', hours: 20, need: 'barracks' }, { id: 'q_trained', k: 'trained', n: [40, 12], need: 'barracks' },
      { id: 'q_hauled', k: 'hauled', hours: 10, need: 'many' }, { id: 'q_def', k: 'defended', n: [2, 0], need: 'barracks' }, { id: 'q_study', k: 'studied', n: [3, 0], need: 'smithy' },
      { id: 'q_quests', k: 'quests', n: [9, 0] }
    ]
  };

  /* The guided tasks. Several chains run side by side (a chain opens when its `need` is met), each is worked through in order;
     the settlement screen always shows one next step: a finished one waiting to be collected, otherwise the open step with the
     lowest `at` (roughly the village level it belongs to).
     step: id, at, kind, what, n, reward (resources into the settlement being looked at), and optionally duc (dukáty), item (a
     package or another item), go (where a tap leads: a building, 'region', 'farm', 'moves', 'pan', 'vip', 'hero', 'items').
     kinds: level (building `what` at level n), people, army, forts (held), tech (research levels), town (founded), raid (camp
     `what` beaten once), stat (lifetime counter `what` >= n), did (the player has done `what` once: see `mark` in engine.js),
     units (owns n of unit `what`), hams (small villages), hamn (buildings standing in one small village), hamb (building
     `what` at level n in a small village), regions (regions of the world reached, the home one included).
     A text `tk_<id>` names a step that the kind cannot name by itself; `th_<id>` tells how to do it. */
  const st = (id, at, kind, what, n, reward, more) => Object.assign({ id, at, kind, what, n, reward: reward || {} }, more || {});
  const CHAINS = [
    { id: 'start', steps: [   /* every reward pays most of the step after it; steps marked nw came later (older saves skip them, see chainV in engine.js) */
      st('t1', 0, 'level', 'sawmill', 1, { wood: 60, stone: 60 }), st('t2', 0, 'level', 'quarry', 1, { wood: 80, stone: 40 }), st('t3', 0, 'level', 'houses', 1, { wood: 80, stone: 60 }),
      st('t4', 0, 'level', 'farm', 1, { wood: 80, silver: 40 }), st('t5', 0, 'level', 'mine', 1, { wood: 100, stone: 60, silver: 40 }),
      st('g_queue', 0, 'did', 'queue', 1, { wood: 120, stone: 100 }, { duc: 3, go: 'list' }),
      st('t6', 0, 'level', 'sawmill', 2, { wood: 100, stone: 80 }), st('n1', 0, 'level', 'quarry', 2, { wood: 120, stone: 40 }, { nw: 1 }), st('t7', 0, 'level', 'fishery', 1, { wood: 120, silver: 40 }), st('t8', 0, 'people', null, 12, { wood: 150, stone: 120, silver: 60 }),
      st('t9', 1, 'level', 'hall', 1, { wood: 200, stone: 200, silver: 100 }, { duc: 5 }), st('n2', 1, 'level', 'sawmill', 3, { wood: 150, stone: 100 }, { nw: 1 }), st('t10', 1, 'level', 'store', 1, { wood: 150, stone: 150 }),
      st('n3', 1, 'level', 'quarry', 3, { wood: 200, stone: 60 }, { nw: 1 }), st('t11', 1, 'level', 'market', 1, { wood: 200, silver: 80 }),
      st('t12', 1, 'level', 'smithy', 1, { wood: 200, stone: 100, silver: 80 }), st('t13', 1, 'level', 'tavern', 1, { wood: 250, stone: 150, silver: 100 }), st('n4', 1, 'level', 'sawmill', 4, { wood: 350, stone: 200 }, { nw: 1 }),
      st('t14', 1, 'level', 'mine', 3, { wood: 300, stone: 150 }), st('t15', 1, 'people', null, 25, { wood: 250, stone: 250, silver: 150 }),
      st('t16', 2, 'level', 'hall', 2, { wood: 400, stone: 400 }, { duc: 8, item: 'p_all_s' }), st('t20', 2, 'level', 'windmill', 1, { wood: 200, silver: 300 }),
      st('n5', 2.5, 'level', 'sawmill', 5, { wood: 400, stone: 300 }, { nw: 1 }), st('n6', 2.5, 'level', 'quarry', 5, { wood: 500, stone: 200 }, { nw: 1 }),
      st('t21', 3, 'level', 'hall', 3, { wood: 800, stone: 800 }, { duc: 8 }), st('t23', 3, 'level', 'vineyard', 1, { wood: 400, stone: 900 }), st('t24', 3, 'people', null, 45, { wood: 500, silver: 700 }), st('t25', 3, 'level', 'houses', 6, { wood: 900, stone: 700 }),
      st('n7', 3.5, 'level', 'mine', 5, { wood: 800, stone: 600, silver: 500 }, { nw: 1 }), st('n8', 3.5, 'level', 'quarry', 6, { wood: 1000, stone: 600 }, { nw: 1 }), st('n10', 3.5, 'level', 'sawmill', 6, { wood: 800, stone: 800 }, { nw: 1 }),
      st('t26', 4, 'level', 'hall', 4, { wood: 1500, stone: 1500, silver: 1500 }, { duc: 10, item: 'p_all_s' }), st('n9', 4.5, 'level', 'store', 4, { wood: 1500, stone: 1500 }, { nw: 1 }), st('t29', 5, 'people', null, 90, { silver: 2500 }),
      st('t30', 6, 'level', 'hall', 6, { wood: 5000, stone: 5000, silver: 3000 }, { duc: 10, item: 'p_all_m' }), st('t51', 7, 'tech', null, 6, { silver: 20000 }, { duc: 5 }),
      st('t32', 10, 'level', 'hall', 10, { wood: 30000, stone: 30000, silver: 20000 }, { duc: 15, item: 'p_all_l' }), st('t59', 14, 'tech', null, 30, { wood: 120000, stone: 120000, silver: 120000 }, { duc: 15 })
    ] },
    /* soldiers, the first raids, the raid helper, scouting, the movement overview, Královská přízeň */
    { id: 'war', need: { hall: 2 }, steps: [
      st('t17', 2, 'level', 'barracks', 1, { wood: 500, stone: 300, silver: 200 }), st('t18', 2, 'army', null, 15, { wood: 400, stone: 300, silver: 300 }),
      st('g_raid', 2, 'stat', 'wins', 1, { wood: 600, stone: 400, silver: 300 }, { duc: 6, go: 'region' }),
      st('g_tpl', 2, 'did', 'tpl', 1, { silver: 200 }, { go: 'farm' }), st('g_send', 2, 'did', 'farmSend', 1, { wood: 300, silver: 200 }, { go: 'farm' }),
      st('g_rep', 2, 'did', 'repeat', 1, { wood: 400, stone: 400 }, { duc: 5, go: 'farm' }), st('g_moves', 2, 'did', 'moves', 1, { silver: 300 }, { go: 'moves' }),
      st('t19', 2, 'level', 'lodge', 1, { stone: 300 }), st('t22', 3, 'level', 'stables', 1, { wood: 600 }),
      st('g_scout', 3, 'stat', 'scouts', 1, { silver: 500 }, { duc: 4, go: 'region' }),
      st('g_vip', 3, 'did', 'vip', 1, { wood: 500, stone: 500, silver: 300 }, { item: 'p_all_s', go: 'vip' }), st('g_auto', 3, 'did', 'auto', 1, { silver: 600 }, { duc: 3, go: 'farm' }),
      st('t27', 4, 'level', 'castle', 1, { silver: 2000 }), st('t28', 4, 'army', null, 40, { silver: 2500 }),
      st('g_def', 6, 'stat', 'defended', 1, { wood: 1500, stone: 1500 }, { duc: 3, go: 'moves' }),
      st('t31', 6, 'level', 'castle', 5, { wood: 12000, stone: 12000 }), st('g_w100', 8, 'stat', 'wins', 100, { silver: 20000 }, { duc: 10, go: 'farm' })
    ] },
    /* the first village, building in it, carts, moving soldiers, walls, support */
    { id: 'realm', need: { hall: 4 }, steps: [
      st('g_noble', 4, 'units', 'noble', 1, { silver: 2000 }, { go: 'hall' }), st('g_spot', 4, 'did', 'spot', 1, { wood: 1000, stone: 1000 }, { go: 'region' }),
      st('g_ham', 4, 'hams', null, 1, { wood: 2000, stone: 2000, silver: 1000 }, { item: 'p_all_m', go: 'region' }), st('g_hamn', 4, 'hamn', null, 2, { wood: 1500, stone: 1500 }, { go: 'pan' }),
      st('g_haul', 4, 'did', 'haul', 1, { silver: 1500 }, { duc: 3, go: 'pan' }), st('g_shift', 4, 'did', 'shift', 1, { silver: 1500 }, { duc: 3, go: 'pan' }),
      st('g_hwall', 5, 'hamb', 'hwall', 1, { stone: 3000 }, { go: 'pan' }), st('g_ham3', 6, 'hams', null, 3, { wood: 8000, stone: 8000, silver: 5000 }, { duc: 8, go: 'region' }),
      st('g_help', 9, 'did', 'help', 1, { silver: 4000 }, { duc: 5, go: 'moves' })
    ] },
    /* strongholds, a neighbour's village, new regions */
    { id: 'conq', need: { hall: 5 }, steps: [
      st('t33', 5, 'forts', null, 1, { silver: 4000 }, { go: 'region' }), st('g_conq', 6, 'stat', 'conquered', 1, { wood: 8000, stone: 8000, silver: 6000 }, { item: 'p_all_m', go: 'region' }),
      st('g_reg', 6, 'regions', null, 2, { silver: 6000 }, { go: 'region' }), st('t42', 7, 'forts', null, 3, { silver: 9000 }, { duc: 5, go: 'region' }),
      st('g_reg4', 9, 'regions', null, 4, { wood: 15000, stone: 15000 }, { go: 'region' }), st('t47', 10, 'forts', null, 6, { wood: 20000, stone: 20000, silver: 20000 }, { duc: 10, go: 'region' }),
      st('t50', 14, 'forts', null, 12, { wood: 100000, stone: 100000, silver: 100000 }, { duc: 20, go: 'region' })
    ] },
    /* the harbour, ships and the sea */
    { id: 'sea', need: { hall: 8 }, steps: [
      st('t34', 8, 'town', 'port', 1, { wood: 4000, stone: 4000 }, { duc: 5, go: 'region' }), st('t35', 8, 'level', 'pdock', 1, { wood: 1500, silver: 800 }), st('t36', 8, 'level', 'phouses', 1, { stone: 1500, silver: 800 }),
      st('t37', 8, 'level', 'ptrade', 1, { wood: 2000, stone: 2000 }), st('t38', 8, 'level', 'phall', 2, { wood: 3000, stone: 3000, silver: 1500 }), st('t39', 8, 'level', 'pyard', 1, { silver: 4000 }),
      st('g_barge', 8, 'units', 'barge', 1, { wood: 2000 }, { go: 'pyard' }), st('g_sea', 9, 'stat', 'seaWins', 1, { wood: 5000, stone: 5000 }, { duc: 5, go: 'region' }),
      st('t41', 9, 'level', 'pware', 3, { wood: 6000, stone: 6000 }), st('t43', 9, 'level', 'plight', 1, { silver: 6000 }), st('t44', 10, 'level', 'phall', 5, { wood: 12000, stone: 12000, silver: 8000 }, { duc: 5 }),
      st('t45', 11, 'raid', 'c13', 1, { silver: 15000 }), st('t46', 11, 'level', 'pyard', 5, { wood: 15000, stone: 10000 }), st('t48', 12, 'level', 'phall', 10, { wood: 40000, stone: 40000, silver: 25000 }, { duc: 10 }),
      st('t49', 13, 'raid', 'c16', 1, { silver: 60000 }), st('g_hport', 13, 'hamb', 'hport', 1, { wood: 10000, stone: 10000 }, { duc: 5, go: 'pan' })
    ] },
    { id: 'mount', need: { hall: 13 }, steps: [
      st('t52', 13, 'town', 'mount', 1, { wood: 30000, stone: 30000 }, { duc: 5, go: 'region' }), st('t53', 13, 'level', 'mmine', 1, { wood: 12000, silver: 8000 }), st('t54', 13, 'level', 'mpasture', 1, { stone: 12000, silver: 8000 }),
      st('t55', 13, 'level', 'msmelt', 1, { wood: 15000, stone: 15000 }), st('t56', 14, 'level', 'mhall', 3, { wood: 30000, stone: 30000, silver: 20000 }), st('t57', 14, 'level', 'mmonk', 1, { silver: 40000 }),
      st('t58', 15, 'level', 'mtower', 5, { wood: 50000, stone: 80000 }), st('t60', 16, 'level', 'mhall', 10, { wood: 200000, stone: 200000, silver: 150000 }, { duc: 10 })
    ] },
    { id: 'delta', need: { hall: 14 }, steps: [
      st('t61', 14, 'town', 'delta', 1, { wood: 80000, stone: 60000 }, { duc: 5, go: 'region' }), st('t62', 14, 'level', 'dfish', 1, { wood: 30000, silver: 20000 }), st('t63', 14, 'level', 'dreed', 1, { stone: 30000, silver: 20000 }),
      st('t64', 14, 'level', 'dsmoke', 1, { wood: 40000, stone: 40000 }), st('t65', 15, 'level', 'dhall', 3, { wood: 80000, stone: 80000, silver: 50000 }), st('t66', 15, 'level', 'dsalt', 3, { silver: 100000 }),
      st('t67', 16, 'level', 'dferry', 5, { wood: 150000, stone: 150000 }), st('t68', 17, 'level', 'dhall', 10, { wood: 400000, stone: 400000, silver: 300000 }, { duc: 10 })
    ] },
    /* the hero's missions: this chain stays closed until the missions exist (the missions helper sets FEATURES.missions and
       calls G.mark('mission') when the first one is sent, G.mark('missionWon') when one succeeds) */
    { id: 'hero', need: { feature: 'missions' }, steps: [
      st('g_mis', 3, 'did', 'mission', 1, { silver: 1000 }, { duc: 5, go: 'hero' }), st('g_mis2', 4, 'did', 'missionWon', 1, { silver: 3000 }, { duc: 5, item: 'p_all_s', go: 'hero' })
    ] }
  ];
  const FEATURES = { missions: true };   // parts of the game that later helpers switch on
  const TASKS = CHAINS.reduce((a, c) => a.concat(c.steps), []);   // every guided step in one list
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
  /* Resource packages ("zásilky"): opened into the settlement being looked at; sizes and prices are in ECON.pack */
  for (const res of ['wood', 'stone', 'silver', 'all']) for (const size of ['s', 'm', 'l']) ITEMS['p_' + res + '_' + size] = { pic: 'art/items/pack-' + res + '.jpg', pack: { res, size } };
  /* A tribe's totem: the one bonus all its members share. It starts at 8 % and gains 1 % with each tribe level. */
  const TOTEMS = ['wood', 'stone', 'silver', 'war', 'guard', 'trade'];
  /* three tribes the neighbours have founded themselves (for the tribe ranking) */
  const TRIBES = [{ id: 'tr1', name: 'Vlčí smečka', members: ['b1', 'b4', 'b9', 'b15', 'b20', 'b23'] }, { id: 'tr2', name: 'Bratrstvo brodu', members: ['b2', 'b6', 'b12', 'b13', 'b19'] }, { id: 'tr3', name: 'Kupecký spolek', members: ['b3', 'b7', 'b14', 'b16', 'b22'] }, { id: 'tr4', name: 'Východní liga', members: ['b25', 'b28', 'b31', 'b32', 'b37', 'b39', 'b55', 'b57', 'b59'] }, { id: 'tr5', name: 'Ledová družina', members: ['b35', 'b48', 'b60', 'b66', 'b67', 'b68', 'b70', 'b71'] }, { id: 'tr6', name: 'Bratři jižních moří', members: ['b44', 'b47', 'b49', 'b52', 'b54', 'b65', 'b72', 'b73'] }];
  /* the player's title by points */
  const TITLES = [[0, 'tl_0'], [300, 'tl_1'], [1500, 'tl_2'], [6000, 'tl_3'], [20000, 'tl_4'], [60000, 'tl_5'], [150000, 'tl_6']];
  /* ====== The hero ======
     Three looks to choose from. EVERY number of the hero lives in the two tables below (GEAR and HERO).
     GEAR: eight slots, three qualities each. stat = what the piece changes, v = the bonus of quality 1, 2, 3:
       att   attack of the party he leads            def   defence of the settlement he stands in
       save  fewer losses in the party he leads      speed his party (and he alone) travels faster
       loot  his party carries more home             luck  more experience and better finds
     Two slots feed attack and two feed defence, so with everything legendary the hero adds at most +24 % from gear. */
  const HEROES = ['knight', 'huntress', 'steward'];
  const GEAR = {
    weapon: { stat: 'att', v: [.04, .08, .14] }, banner: { stat: 'att', v: [.03, .06, .1] },
    armour: { stat: 'def', v: [.04, .08, .14] }, shield: { stat: 'def', v: [.03, .06, .1] },
    helmet: { stat: 'save', v: [.04, .08, .14] }, horse: { stat: 'speed', v: [.05, .1, .18] },
    charm: { stat: 'loot', v: [.1, .2, .35] }, ring: { stat: 'luck', v: [.05, .1, .18] }
  };
  const H3600 = 3600;
  const HERO = {
    max: 100,                                         // the highest level
    need: { a: 6, pow: 1.9, b: 20 },                  // experience from level n to n+1 = a x n^pow + b x n (rounded to 5): 25 for level 2, about 15 000 in all for level 20, 1.4 million for level 100
    /* Skills: one point per level. A skill has `skillMax` levels; the first `skillFull` give `per` each, the rest half of it
       (diminishing returns), so no skill goes above per x 15: war +22 %, guard +30 %, econ +30 %, quarter +45 %, path +15 %,
       luck +30 %. war = attack of the party he leads, guard = defence of the settlement he stands in, econ = output of that
       settlement, quarter = what his party carries, path = speed of his party, luck = chance and quality of finds. */
    skillMax: 20, skillFull: 10,
    skills: { war: .015, guard: .02, econ: .02, quarter: .03, path: .01, luck: .02 },
    respec: 20,                                       // dukáty for taking all skill points back
    /* Experience. A fight: a + b x sqrt(the enemy's strength), so a strong enemy teaches more but never runs away.
       A finished construction: a + level^b (a quarter more in the settlement he stands in); research: a + b x level. */
    xp: { win: [4, 1.2], lose: 3, defend: [4, .8], build: [4, 1.5], here: .25, study: [10, 8], ham: 150, conquer: 400, fort: 120 },
    rest: 3 * H3600,                                  // wounded after a lost raid (seconds)
    bag: 24, sell: [200, 1500, 8000], merge: 3,       // chest size; silver for a piece by quality; equal pieces that make one of the next quality
    drop: { raid: .22, fort: .6 },                    // chance of a piece of gear from a won raid he led / a stronghold taken
    power: { base: 20, level: 10, gear: 6, skill: 2 },   // "strength" of the hero (events and the screen): base + level + gear qualities + skill points spent
    /* Missions. The board offers `board` missions and deals new ones every `refresh` seconds (at once for `price` dukáty).
       diff: short / medium / long: secs = how long he is away, base = chance of success before bonuses, xp (x (1 + xpLv x level)),
       hours = resources worth that many hours of the realm's output, gear / duc / pack = chances of a piece of gear, of dukáty
       (x ECON.find.mission) and of a package [chance, size], rest = seconds of rest after a failure.
       The chance shown before sending = base + level x per.level + sum of equipped gear qualities x per.gear + levels of the
       mission's skill x per.skill, kept between min and max. A failure gives `fail` of the experience and resources, no finds,
       and the escort loses `failEscort` of its men; the hero is never lost.
       types: skill = which skill helps, res = how the resources are split, escort = soldiers he takes along (by difficulty),
       xp / gear / duc / pack / hours = multipliers of the difficulty's values. */
    mission: {
      board: 4, refresh: 4 * H3600, price: 3, min: .2, max: .95, fail: .35, failEscort: .2, xpLv: .05,
      per: { level: .0025, gear: .01, skill: .01 },
      diff: [
        { secs: 900, base: .75, xp: 30, hours: .15, gear: .06, duc: .3, pack: [.04, 's'], rest: 600 },
        { secs: 2 * H3600, base: .6, xp: 150, hours: .8, gear: .2, duc: .6, pack: [.12, 's'], rest: 2400 },
        { secs: 8 * H3600, base: .45, xp: 450, hours: 2.5, gear: .45, duc: 1, pack: [.3, 'm'], rest: 2 * H3600 }
      ],
      dragon: { secs: 12 * H3600, base: .25, xp: 1200, hours: 6, gear: 1, gearMin: 2, duc: 2, ducN: [10, 20], pack: [1, 'l'], rest: 4 * H3600, chance: .1, level: 8 },
      types: {
        hunt: { skill: 'path', res: { wood: .6, silver: .4 } },
        escort: { skill: 'quarter', res: { silver: 1 }, escort: [6, 25, 80], duc: 1.5 },
        ruins: { skill: 'luck', res: { stone: .7, silver: .3 }, gear: 1.8 },
        bandits: { skill: 'war', res: { wood: .3, stone: .3, silver: .4 }, escort: [10, 40, 120], pack: 2 },
        beast: { skill: 'guard', res: { wood: .7, stone: .3 }, xp: 1.4 },
        tourney: { skill: 'war', res: { silver: 1 }, xp: 1.2, hours: .6, duc: 1.3 },
        dragon: { skill: 'guard', res: { wood: .34, stone: .33, silver: .33 }, rare: true }
      }
    },
    /* Hero events: one runs at any time, they follow each other in the order of `list`, each `len` seconds long, counted from
       `epoch` (the same for everybody, so real players can later share it). An attempt costs one stamina (at most `stamina`,
       one comes back every `regen` seconds) and keeps the hero busy for `secs`; it scores his strength x (1 + the event's
       skill bonus) x a roll between roll[0] and roll[1]. marks = milestones: points as a multiple of his strength when he
       first joined, and what each gives; places = rewards by final place [up to place, reward]. gear = quality of a piece.
       The neighbours' heroes: level = bot.base x lv[0] + bot.rate x lv[1] x sqrt(hours the world is old), they make between
       tries[0] and tries[1] attempts an hour. */
    event: {
      len: 48 * H3600, epoch: Date.UTC(2026, 0, 5), list: ['tourney', 'dragon', 'beast', 'bandits'],
      skill: { tourney: 'war', dragon: 'guard', beast: 'path', bandits: 'luck' },
      stamina: 5, regen: 45 * 60, secs: 300, xp: 25, roll: [.8, 1.2],
      marks: [[3, { duc: 1, silver: 500 }], [8, { item: 'p_all_s' }], [16, { duc: 3, gear: 1 }], [30, { duc: 5, item: 'p_all_m', gear: 2 }]],
      places: [[1, { duc: 20, item: 'p_all_l', gear: 3 }], [3, { duc: 10, item: 'p_all_m', gear: 2 }], [10, { duc: 4, item: 'p_all_s' }], [99, { duc: 1 }]],
      bots: { lv: [.5, .55], tries: [.2, .5] }
    }
  };
  /* Badges: [id, what is counted, how many, reward] (every badge also pays dukáty: ECON.feat). Counted: lifetime stats, or towns / forts / tech / hero level / tribe. */
  const FEATS = [
    ['f_build1', 'built', 10, { silver: 300 }], ['f_build2', 'built', 60, { silver: 4000 }], ['f_build3', 'built', 200, { item: 'i_builders' }],
    ['f_train1', 'trained', 50, { silver: 500 }], ['f_train2', 'trained', 500, { item: 'i_drill' }], ['f_train3', 'trained', 3000, { silver: 30000 }],
    ['f_win1', 'wins', 1, { silver: 300 }], ['f_win2', 'wins', 25, { item: 'i_horn' }], ['f_win3', 'wins', 150, { silver: 40000 }],
    ['f_loot1', 'loot', 10000, { item: 'i_chest' }], ['f_loot2', 'loot', 250000, { silver: 25000 }],
    ['f_def1', 'defended', 5, { item: 'i_truce' }], ['f_fort1', 'forts', 1, { silver: 2000 }], ['f_fort2', 'forts', 6, { silver: 30000 }],
    ['f_town1', 'towns', 2, { item: 'i_builders' }], ['f_town2', 'towns', 3, { silver: 8000 }], ['f_tech1', 'tech', 10, { item: 'i_harvest' }],
    ['f_hero1', 'hero', 5, { silver: 3000 }], ['f_hero2', 'hero', 15, { silver: 40000 }], ['f_hero3', 'hero', 40, { item: 'p_all_l' }], ['f_tribe1', 'tribe', 1, { item: 'i_chest' }]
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
      tribeWhy: 'Kmen spojí tvou osadu se sousedy. Členové tě nepřepadají, občas pošlou pomoc a všichni sdílíte bonus totemu. Kmen roste tím, že plníš jeho pokladnici.', tribeName: 'Jméno kmene', tribeNamePh: 'třeba Lipový kmen', totem: 'Totem', foundTribe: 'Založit kmen', tribeNeed: 'Kmen jde založit od úrovně osady 5', tribeFounded: 'Kmen založen!', membersN: 'členů', members1: 'člen', members2: 'členové', members: 'Členové', founder: 'zakladatel', you: 'Ty', ally: 'spojenec', allyNo: 'Na člena vlastního kmene neútočíš',
      tribeBonus: 'Bonus kmene', treasury: 'Pokladnice kmene', donateSub: 'Každý příspěvek plní pokladnici. S novou úrovní roste bonus o 1 % a přidá se další soused.', tribeMax: 'Kmen je na nejvyšší úrovni', tribePerks: 'Členové kmene tě nepřepadají ani neobléhají tvé tvrze a občas ti pošlou suroviny.', changeTotem: 'Změnit totem', changeTotemCost: 'Změna stojí 2 000 stříbra.', totemSet: 'Totem změněn', tribeRank: 'Žebříček kmenů', leaveTribe: 'Rozpustit kmen', leaveAsk: 'Opravdu rozpustit kmen? Úroveň kmene se ztratí.', tribeUp: 'Kmen postoupil na úroveň {n}!',
      to_wood: 'Dub', tod_wood: 'výroba dřeva', to_stone: 'Skála', tod_stone: 'výroba kamene', to_silver: 'Stříbrná žíla', tod_silver: 'výroba stříbra', to_war: 'Vlk', tod_war: 'útok vojska', to_guard: 'Medvěd', tod_guard: 'obrana vojska', to_trade: 'Váhy', tod_trade: 'kurz na tržišti',
      tGift: '{who} posílá {n} – {r}', tJoined: '{who} vstupuje do kmene', tFounded: 'Kmen založen. Přidali se: {who}', howTo: 'Jak hrát', saveNote: 'Hra se ukládá v tomhle prohlížeči. Až bude registrace, půjde ji přenést mezi zařízeními.',
      hero: 'Hrdina', hc_knight: 'Rytíř', hc_huntress: 'Lovkyně', hc_steward: 'Správce', xp: 'zkušenosti', ptsFree: '{n} bodů k rozdání', skills: 'Dovednosti', sk_war: 'Velitel', skd_war: '+2 % k útoku výprav, které vede', sk_guard: 'Ochránce', skd_guard: '+2 % k obraně, když je doma', sk_econ: 'Hospodář', skd_econ: '+1 % k výrobě všech surovin',
      gear: 'Výstroj', g_weapon: 'Zbraň', g_armour: 'Zbroj', g_charm: 'Talisman', gd_weapon: 'útok', gd_armour: 'obrana', gd_charm: 'kořist', q_1: 'Obyčejná', q_2: 'Vzácná', q_3: 'Legendární', gearNone: 'nic nenasazeno', bag: 'Truhlice', bagEmpty: 'Prázdná. Výstroj občas přiveze hrdina z vítězné výpravy; silnější cíl dává lepší kusy.', equip: 'Nasadit', sell: 'Prodat',
      heroAttB: 'Útok výprav', heroDefB: 'Obrana doma', heroLootB: 'Kořist', heroEconB: 'Výroba', leadOn: 'Hrdina vede výpravy', leadOff: 'Hrdina zůstává doma', heroHome: 'Je doma a hlídá osadu', heroAway: 'Je na výpravě', heroHurt: 'Zraněn, uzdraví se za', heroHurtNow: 'hrdina byl zraněn', heroHow: 'Hrdina sbírá zkušenosti v každém boji. S každou úrovní dostane bod do dovedností. Když výprava prohraje, je tři hodiny zraněn.',
      badges: 'Odznaky', ft_built: 'Dokonči {n} staveb', ft_trained: 'Vycvič {n} vojáků', ft_wins: 'Vyhraj {n} výprav', ft_loot: 'Přivez kořist {n}', ft_defended: 'Odraz {n} útoků', ft_forts: 'Dobuď {n} tvrzí', ft_towns: 'Měj {n} osady', ft_tech: 'Měj {n} úrovní výzkumu', ft_hero: 'Hrdina na úrovni {n}', ft_tribe: 'Založ kmen',
      soundOn: 'Zvuk: zapnutý', soundOff: 'Zvuk: vypnutý',
      perf: 'Výkon', perf_auto: 'Automaticky', perf_smooth: 'Plynulost', perf_beauty: 'Krása',
      perfSmoothSub: 'Méně kouře, jisker a chodců, bez měkkých stínů: obraz se hýbe plynuleji i na slabším telefonu.',
      perfBeautySub: 'Všechno, co je namalované a živé: kouř, voda, chodci, stíny. Pro rychlejší zařízení.',
      perfAutoWait: 'Hra si první minutu hlídá, jak plynule se obraz hýbe, a když nestíhá, sama přepne na Plynulost.',
      perfAutoBeauty: 'Toto zařízení stíhá: hra ukazuje Krásu.', perfAutoSmooth: 'Toto zařízení nestíhalo: hra přepnula na Plynulost. Krásu si můžeš zapnout sám.',
      e_offer: 'Nabídka souseda', ed_offer: 'Soused nabízí výhodnou výměnu.', youGive: 'Dáš', youGet: 'Dostaneš', revengeT: 'Odveta!', siegeT: 'Útok na tvrz', siegeHeld: 'Tvrz ubráněna', siegeLost: 'Tvrz padla', holds: 'Drží ji',
      b_prod: 'výroba', b_grow: 'příchod lidí', settlers: 'noví obyvatelé',
      buildings: 'Budovy', empty: 'Volná parcela', away: 'Zatímco jsi byl pryč', awaySub: 'Osady pracovaly {t}', awaySubLong: 'Byl jsi pryč {g}. Bez pána osady pracují nejdéle {t} – suroviny přibyly za tuhle dobu; výpravy, stavby a nájezdy běžely dál.', awNet: 'Ve skladech celého panství přibylo (po odečtení všeho, co se utratilo a co odnesli nájezdníci)', awTaken: 'Vesnice {b} přešla k sousedovi – loajalita klesla na nulu.', awLost: 'Prohrané obrany: {n} · vyrabováno: {b}', awHeld: 'Ubráněné nájezdy: {n} · {b}', awFarm: 'Pomocník rabování: {n} výprav přivezlo {w} surovin', awFell: 'padlo {n} mužů', awBeaten: 'poražených výprav: {n}', awRaids: 'Tvoje výpravy se vrátily: {n} · vítězných {w}', awMisWin: 'Mise hrdiny se zdařila: {b}', awMisFail: 'Mise hrdiny se nezdařila: {b}', awConq: 'Dobytá vesnice: {b}', awBuilt: 'Dostavěno', awLog: 'Hlášení ve Zprávách', ok: 'Pokračovat',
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
      hd_hstore: 'Zvětšuje sklad této vesnice, ukryje část zásob před nájezdem a přidá povozy.', hwall: 'Hradby', hd_hwall: 'Obepínají celou vesnici: každá úroveň zesílí obranu její posádky a postaví na hradby domobranu. Bez hradeb a bez vojska si nájezdník odnese, co chce.', hd_hhouses: 'Lůžka pro další lidi.', hd_hfarm: 'Jídlo pro lidi i vojsko.', hd_hsaw: 'Dává dřevo.', hd_hquarry: 'Dává kámen.', hd_hmine: 'Dává stříbro.',
      hd_hbarr: 'Cvičí pěchotu a lučištníky ve vlastní frontě. Vyšší úroveň odemyká lepší jednotky a zrychluje výcvik.', hd_hstable: 'Cvičí zvědy a jízdu ve vlastní frontě. Vyšší úroveň odemyká lepší jednotky a zrychluje výcvik.',
      land_plain: 'Louky', land_forest: 'Lesní mýtina', land_coast: 'Pobřeží', land_rock: 'Horská pláň',
      hams: 'Vesnice', realm: 'Říše', upTo: 'nejvýš', hamFree: 'Volná parcela', wallBtn: 'Hradby', wallNone: 'žádné', wallBuild: 'Postavit hradby', wallBonus: 'Obrana posádky', wallMilitia: 'Domobrana', wallNow: 'Obrana vesnice teď', wallNext: 'Úroveň {n} dá', wallNextB: 'obrana posádky +{b} %, domobrana {m}, obrana vesnice {d}', wallLookNow: 'Vzhled', wallLookAt: 'Od úrovně {n}: {w}', wallT0: 'bez hradeb', wallT1: 'dřevěná palisáda', wallT2: 'dřevěný val s věžemi', wallT3: 'kamenné hradby', wallRing: 'Hradby obepínají celou vesnici a nezabírají žádnou parcelu.', hamPick: 'Co tu postavit?', hamBuildB: 'Postavit', hamUp: 'Vylepšit', hamRaze: 'Zbourat', hamRazeSure: 'Opravdu zbourat? Suroviny se nevrátí.', hamBusy: 'Ve vesnici se už staví', hamTraining: 'Tady se ještě cvičí',
      hamFoundT: 'Založit vesnici zde', hamLook: 'Vzhled vesnice', hamSend: 'Vyslat šlechtice s osadníky', hamTrip: 'Osadníci na cestě', hamNeedNoble: 'Potřebuješ šlechtice (radnice, úroveň 5)', hamLimit: 'Víc vesnic zatím nemůžeš mít – zvyš radnici', hamWater: 'Tady je voda – vyber místo na souši', hamFog: 'Neprozkoumaný kraj – sem se zatím nedá dojít', tooClose: 'Moc blízko jiného místa', hamCount: 'Vesnice {n} / {m}',
      townFounded: 'Osadníci dorazili: {b} stojí!', townsT: 'Města', tnFits: 'Tady se hodí', tnNo: 'Tady se nehodí', tnSend: 'Vyslat osadníky: {b}', tnTrip: 'Osadníci na cestě: {b}', tnNoNoble: 'Město nepotřebuje šlechtice – stačí suroviny.', tnOne: 'Každý typ města můžeš mít jen jednou.', tnPick: 'Klepni na mapě na místo, které se hodí – panel ukáže, zda tu město může stát.',
      tnNeed_port: 'Potřebuje pobřeží: vodu hned u místa a otevřené moře kolem (jako vesnice se značkou lodi).', tnNeed_mount: 'Potřebuje hory: aspoň {n} % skal a sněhu kolem místa.', tnNeed_delta: 'Potřebuje sladkou vodu: řeku, deltu nebo jezero blízko (aspoň {n} % vody), ne otevřené moře a ne vysoké hory.',
      tnHave: 'Tohle město už máš (nebo k němu jdou osadníci)', tnNoCoast: 'Tady není pobřeží – přístav potřebuje moře u místa', tnIslet: 'Moc vody, málo souše – vyber pevný břeh', tnNoRock: 'Málo hor: skály a sníh {have} %, potřeba {need} %', tnNoWater: 'Málo vody: {have} %, potřeba {need} % (řeka, jezero, delta)', tnSea: 'Tady je otevřené moře – rybářské město chce řeku nebo jezero (moře je pro přístav)', tnRocky: 'Vysoké hory – rybářské město chce nížinu u vody',
      hamCountFree: 'Vesnice {n} · bez omezení', hamFreeAt: 'od radnice {n} bez omezení', nobleDear: 'Každá tvoje vesnice zdražuje šlechtice o {p} % (teď vesnic: {n}).',
      th_t34: 'Přístav se zakládá na mapě: klepni na volnou souš u moře (voda hned u místa, otevřené moře kolem). Hodí se třeba západní pobřeží kousek od vesnice. Panel ukáže, zda se místo hodí, a vyšle osadníky.', th_t52: 'Horské město se zakládá na mapě v horách: aspoň 65 % skal a sněhu kolem. Hory leží hned severně od vesnice. Panel ukáže, zda se místo hodí, a vyšle osadníky.', th_t61: 'Rybářské město chce sladkou vodu: řeku, deltu nebo jezero v nížině, ne otevřené moře. Řeka teče jižně od vesnice. Panel ukáže, zda se místo hodí, a vyšle osadníky.', tnShow: 'Ukázat vhodné místo',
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
      agoT: 'před {t}', speedPer: '{t} na 1000 honů', dist: '{n} honů', parties: 'Výpravy {n} / {m}', moves: 'Přehled pohybů', farmH: 'Nájezdy – pomocník rabování', farmShort: 'Nájezdy',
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
      farmSent: 'Vysláno {n}× oddíl {k}', farmStrong: 'vynecháno táborů: {n} – tam by oddíl měl ztráty (pošli ho tlačítkem u tábora, nebo ho posil)', farmStrongAll: 'Oddíl {k} by měl všude ztráty. „Všude“ jezdí jen tam, kde nikdo nepadne – pošli ho tlačítkem u tábora, nebo ho posil.', farmNone: 'Není kam poslat – všude už výprava je',
      tplEmpty: 'Oddíl {k} je prázdný – nastav ho v pomocníkovi rabování', tplLack: 'Na oddíl {k} teď nemáš doma dost vojáků',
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
      findHelp: 'Najít podporu', helpT: 'Podpora pro: {b}', helpSub: 'Dopad za', defNow: 'obrana teď', helpBefore: 'stihne to', helpLate: 'dorazí pozdě', helpNone: 'V jiných osadách nemáš žádné vojsko, které by přišlo na pomoc.', helpSend: 'Poslat podporu', helpSent: 'Podpora je na cestě (osad: {n})', helpHit: 'sama čeká útok',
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
      tribeWhy: 'A tribe joins your village with its neighbours. Members do not raid you, send help now and then, and all share the totem’s bonus. The tribe grows as you fill its treasury.', tribeName: 'Tribe name', tribeNamePh: 'e.g. Linden tribe', totem: 'Totem', foundTribe: 'Found the tribe', tribeNeed: 'A tribe can be founded from village level 5', tribeFounded: 'Tribe founded!', membersN: 'members', members1: 'member', members2: 'members', members: 'Members', founder: 'founder', you: 'You', ally: 'ally', allyNo: 'You do not attack a member of your own tribe',
      tribeBonus: 'Tribe bonus', treasury: 'Tribe treasury', donateSub: 'Every gift fills the treasury. Each new level adds 1 % to the bonus and another neighbour joins.', tribeMax: 'The tribe is at its highest level', tribePerks: 'Tribe members do not raid you or besiege your strongholds, and send you resources now and then.', changeTotem: 'Change the totem', changeTotemCost: 'Changing costs 2,000 silver.', totemSet: 'Totem changed', tribeRank: 'Tribe ranking', leaveTribe: 'Disband the tribe', leaveAsk: 'Really disband the tribe? Its level will be lost.', tribeUp: 'The tribe reached level {n}!',
      to_wood: 'Oak', tod_wood: 'wood output', to_stone: 'Rock', tod_stone: 'stone output', to_silver: 'Silver vein', tod_silver: 'silver output', to_war: 'Wolf', tod_war: 'army attack', to_guard: 'Bear', tod_guard: 'army defence', to_trade: 'Scales', tod_trade: 'market rate',
      tGift: '{who} sends {n} – {r}', tJoined: '{who} joins the tribe', tFounded: 'Tribe founded. Joined by: {who}', howTo: 'How to play', saveNote: 'The game is saved in this browser. Once registration exists it can be moved between devices.',
      hero: 'Hero', hc_knight: 'Knight', hc_huntress: 'Huntress', hc_steward: 'Steward', xp: 'experience', ptsFree: '{n} points to spend', skills: 'Skills', sk_war: 'Commander', skd_war: '+2 % attack for raids he leads', sk_guard: 'Protector', skd_guard: '+2 % defence while at home', sk_econ: 'Steward', skd_econ: '+1 % output of every resource',
      gear: 'Gear', g_weapon: 'Weapon', g_armour: 'Armour', g_charm: 'Charm', gd_weapon: 'attack', gd_armour: 'defence', gd_charm: 'loot', q_1: 'Common', q_2: 'Rare', q_3: 'Legendary', gearNone: 'nothing equipped', bag: 'Chest', bagEmpty: 'Empty. The hero sometimes brings gear home from a won raid; stronger targets give better pieces.', equip: 'Equip', sell: 'Sell',
      heroAttB: 'Raid attack', heroDefB: 'Defence at home', heroLootB: 'Loot', heroEconB: 'Output', leadOn: 'The hero leads raids', leadOff: 'The hero stays home', heroHome: 'At home, guarding the village', heroAway: 'Away on a raid', heroHurt: 'Wounded, recovers in', heroHurtNow: 'the hero was wounded', heroHow: 'The hero gains experience in every fight. Each level gives a skill point. When a raid is lost, the hero is wounded for three hours.',
      badges: 'Badges', ft_built: 'Finish {n} buildings', ft_trained: 'Train {n} soldiers', ft_wins: 'Win {n} raids', ft_loot: 'Bring home loot of {n}', ft_defended: 'Repel {n} attacks', ft_forts: 'Capture {n} strongholds', ft_towns: 'Have {n} settlements', ft_tech: 'Have {n} research levels', ft_hero: 'Hero at level {n}', ft_tribe: 'Found a tribe',
      soundOn: 'Sound: on', soundOff: 'Sound: off',
      perf: 'Performance', perf_auto: 'Automatic', perf_smooth: 'Smoothness', perf_beauty: 'Beauty',
      perfSmoothSub: 'Less smoke, sparkle and fewer walkers, no soft shadows: the picture moves smoothly even on a weaker phone.',
      perfBeautySub: 'Everything painted and alive: smoke, water, walkers, shadows. For faster devices.',
      perfAutoWait: 'For the first minute the game watches how smoothly the picture moves and switches to Smoothness by itself if it falls behind.',
      perfAutoBeauty: 'This device keeps up: the game shows Beauty.', perfAutoSmooth: 'This device fell behind: the game switched to Smoothness. You can turn Beauty on yourself.',
      e_offer: 'A neighbour’s offer', ed_offer: 'A neighbour offers a good swap.', youGive: 'You give', youGet: 'You get', revengeT: 'Revenge!', siegeT: 'Attack on a stronghold', siegeHeld: 'Stronghold held', siegeLost: 'Stronghold lost', holds: 'Held by',
      b_prod: 'output', b_grow: 'settlers', settlers: 'new villagers',
      buildings: 'Buildings', empty: 'Empty plot', away: 'While you were away', awaySub: 'The settlements worked for {t}', awaySubLong: 'You were away for {g}. Without their lord the settlements work for {t} at most – resources were added for that long; marches, building and raids went on.', awNet: 'Added to the stores of the whole estate (after everything spent and everything raiders carried off)', awTaken: 'The village {b} went over to a neighbour – its loyalty fell to zero.', awLost: 'Defences lost: {n} · plundered: {b}', awHeld: 'Raids held off: {n} · {b}', awFarm: 'Raid helper: {n} parties brought home {w} resources', awFell: '{n} men fell', awBeaten: 'parties beaten: {n}', awRaids: 'Your parties came back: {n} · {w} victorious', awMisWin: 'The hero’s mission succeeded: {b}', awMisFail: 'The hero’s mission failed: {b}', awConq: 'Village conquered: {b}', awBuilt: 'Finished', awLog: 'Reports in Messages', ok: 'Continue',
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
      hd_hstore: 'Enlarges this village\'s storage, hides part of the stock from raiders and adds carts.', hwall: 'Walls', hd_hwall: 'They ring the whole village: every level strengthens its garrison\'s defence and puts militia on the walls. Without walls and soldiers a raider takes what he likes.', hd_hhouses: 'Beds for more people.', hd_hfarm: 'Food for people and army.', hd_hsaw: 'Gives wood.', hd_hquarry: 'Gives stone.', hd_hmine: 'Gives silver.',
      hd_hbarr: 'Trains infantry and archers in its own queue. Higher levels unlock better units and train faster.', hd_hstable: 'Trains scouts and cavalry in its own queue. Higher levels unlock better units and train faster.',
      land_plain: 'Meadows', land_forest: 'Forest clearing', land_coast: 'Coast', land_rock: 'Mountain plateau',
      hams: 'Villages', realm: 'Realm', upTo: 'up to', hamFree: 'Free plot', wallBtn: 'Walls', wallNone: 'none', wallBuild: 'Build walls', wallBonus: 'Garrison defence', wallMilitia: 'Militia', wallNow: 'Village defence now', wallNext: 'Level {n} gives', wallNextB: 'garrison defence +{b} %, militia {m}, village defence {d}', wallLookNow: 'Look', wallLookAt: 'From level {n}: {w}', wallT0: 'no walls', wallT1: 'a timber palisade', wallT2: 'a timber rampart with towers', wallT3: 'stone walls', wallRing: 'The walls ring the whole village and take no plot.', hamPick: 'What to build here?', hamBuildB: 'Build', hamUp: 'Upgrade', hamRaze: 'Demolish', hamRazeSure: 'Really demolish? Resources are not returned.', hamBusy: 'The village is already building', hamTraining: 'Units are still training here',
      hamFoundT: 'Found a village here', hamLook: 'Look of the village', hamSend: 'Send a nobleman with settlers', hamTrip: 'Settlers on the way', hamNeedNoble: 'You need a nobleman (hall, level 5)', hamLimit: 'You cannot have more villages yet – raise the hall', hamWater: 'This is water – pick a place on dry land', hamFog: 'Unexplored land – nobody can reach it yet', tooClose: 'Too close to another place', hamCount: 'Villages {n} / {m}',
      townFounded: 'The settlers arrived: {b} stands!', townsT: 'Towns', tnFits: 'Suits this spot', tnNo: 'Does not suit this spot', tnSend: 'Send settlers: {b}', tnTrip: 'Settlers on the way: {b}', tnNoNoble: 'A town needs no nobleman – only resources.', tnOne: 'You may have each type of town once.', tnPick: 'Tap a fitting spot on the map – the panel tells whether the town can stand there.',
      tnNeed_port: 'Needs the coast: water right at the spot and open sea around (like a village with the ship mark).', tnNeed_mount: 'Needs mountains: at least {n} % rock and snow around the spot.', tnNeed_delta: 'Needs fresh water: a river, delta or lake close by (at least {n} % water), not the open sea and not high mountains.',
      tnHave: 'You already have this town (or settlers are on the way)', tnNoCoast: 'No coast here – a harbour needs the sea at the spot', tnIslet: 'Too much water, too little land – pick a firm shore', tnNoRock: 'Not mountainous enough: rock and snow {have} %, needs {need} %', tnNoWater: 'Too little water: {have} %, needs {need} % (river, lake, delta)', tnSea: 'Open sea here – the fishing town wants a river or lake (the sea is for the harbour)', tnRocky: 'High mountains – the fishing town wants lowland by the water',
      hamCountFree: 'Villages {n} · no limit', hamFreeAt: 'no limit from hall {n}', nobleDear: 'Every village you own makes the nobleman {p} % dearer (villages now: {n}).',
      th_t34: 'The harbour is founded on the map: tap free land by the sea (water right at the spot, open sea around). The west coast a little way from the village suits. The panel says whether the spot fits and sends the settlers.', th_t52: 'The mountain town is founded on the map in the mountains: at least 65 % rock and snow around. The mountains lie just north of the village. The panel says whether the spot fits and sends the settlers.', th_t61: 'The fishing town wants fresh water: a river, delta or lake in the lowland, not the open sea. A river runs south of the village. The panel says whether the spot fits and sends the settlers.', tnShow: 'Show a fitting spot',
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
      agoT: '{t} ago', speedPer: '{t} per 1000 furlongs', dist: '{n} furlongs', parties: 'Parties {n} / {m}', moves: 'Movements', farmH: 'Raids – the raid helper', farmShort: 'Raids',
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
      farmSent: 'Party {k} sent {n}×', farmStrong: 'camps skipped: {n} – the party would take losses there (send it with the button next to the camp, or make it stronger)', farmStrongAll: 'Party {k} would take losses everywhere. “Everywhere” rides only where nobody falls – send it with the button next to a camp, or make it stronger.', farmNone: 'Nowhere to send – a party is already on its way everywhere',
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
      findHelp: 'Find support', helpT: 'Support for: {b}', helpSub: 'Impact in', defNow: 'defence now', helpBefore: 'in time', helpLate: 'arrives late', helpNone: 'You have no troops in other settlements that could come to help.', helpSend: 'Send support', helpSent: 'Support is on its way (settlements: {n})', helpHit: 'awaits an attack itself',
      incNoble: 'with a nobleman – he wants to take the village!', incToastAt: '{who} is marching on {b}! Impact in {t}', incToastN: '{who} is leading a nobleman to {b} – he wants to take it! Impact in {t}', plunderedAt: '{b} plundered',
      loyDropMine: 'A foreign nobleman lowered the village\'s loyalty by {n} to {l}. At zero the village is lost – strengthen the garrison and build walls.', nobleOff: 'The nobleman was driven off – he will not try for this village again.',
      takenT: 'Village lost', takenD: '{who} has taken the village of {b}.', takenHow: 'Its stock and garrison are gone. Whatever was on the way there is turning back.', armyRealm: 'In the whole realm you have {n} soldiers (garrisons, parties, training).', realmHow: 'every settlement has its own stock and garrison', mRealmSub: '{n} settlements · stock, garrisons, carts'
    }
  };

  /* Panství (the realm on one screen), the land under a village, the farthest east */
  Object.assign(TEXT.cs, {
    f29: 'Padlé město', c100: 'Prastarý strom', c101: 'Stará hradba', c102: 'Provazová lávka', c103: 'Koňská step', c104: 'Zbořený akvadukt', c105: 'Padlý kolos', c106: 'Hvězdný kráter', c107: 'Bílé útesy', c108: 'Východní mys', c109: 'Skalní ostrůvky',
    f30: 'Ledové pleso', f31: 'Majákový průsmyk', c110: 'Kruh ledových kamenů', c111: 'Trpasličí vrata', c112: 'Visuté údolí', c113: 'Lavinové pole', c114: 'Modrý ledopád',
    f32: 'Kamenná modla', c115: 'Ostrov v džungli', c116: 'Podkovový atol', c117: 'Ostrov černého písku', c118: 'Zřícený maják', c119: 'Vrak galeony',
    land_desert: 'Pouštní oáza', land_snow: 'Zasněžená tundra', land_tropic: 'Tropický ostrov', land_river: 'Říční louka',
    pan: 'Panství', panBack: 'Zpět do Panství', backPan: '‹ Panství', pSum: 'Osad: {n}', pNeed: 'Vyžaduje pozornost', pNeedOf: '{n} z {m}', pCalm: 'Nic nehoří. Nikdo neútočí, sklady mají místo, všude se staví a verbuje.', pAlarm: 'Útoky na cestě: {n}', pShow: 'Ukázat',
    pv_over: 'Přehled', pv_stock: 'Zásoby', pv_army: 'Vojsko', pv_time: 'Pohyby',
    pfHit: 'Pod útokem', pfFull: 'Sklad ≥ 90 %', pfRec: 'Volný nábor', pfFav: 'Oblíbené', pFav: 'Oblíbená osada', pSearch: 'Hledat osadu…', pSort: 'Řadit', ps_urg: 'naléhavost', ps_name: 'název', ps_fill: 'zaplnění skladu', ps_dist: 'vzdálenost od vybrané', pCount: 'Zobrazeno {n} z {m}', pEnter: 'Vstoupit', pNone: 'Tomuhle výběru neodpovídá žádná osada.',
    pHome: 'hlavní ves', pHomeHint: 'střed panství', pTown: 'město', pHam: 'vesnice', dir0: 'Z', dir1: 'SZ', dir2: 'S', dir3: 'SV', dir4: 'V', dir5: 'JV', dir6: 'J', dir7: 'JZ',
    psHit: 'Útok za', psNoble: 'Šlechtic útočí za', psHelp: 'posily na cestě: {n}', psFull: 'Sklad je plný', psFullIn: 'Sklad plný za {t}', psIdle: 'Nestaví se', psLack: 'Na stavbu chybí suroviny', psRec: 'Volný nábor', psRecNo: 'kasárna stojí', psOk: 'V pořádku',
    pGuard: 'Poslat posádku', pSurplus: 'Odeslat přebytek', pSpend: 'Utratit', pBuild: 'Stavět', pRecruit: 'Verbovat', pSend: 'Poslat', pFetch: 'Přivézt sem', pMove: 'Přesunout vojsko', pMoveIn: 'Přivolat vojsko', pFarm: 'Rabovat odsud',
    pFillT: 'Nejplnější surovina ve skladu', pNoMen: 'bez posádky', pAway: '{n} na výpravách', pHelpIn: '+{n} na cestě sem', pAwayL: 'Na výpravách ({n}):', pHelpL: 'Posily na cestě sem:', pCarts: 'Povozy: {n} volných z {m}', pUnder: 'Co tu běží',
    pnImpact: 'dopad za', pnImpactN: 'se šlechticem, dopad za', pnSiege: 'Tvrz brání vojsko celého panství.', pnComing: 'Posily jsou na cestě: {n} mužů dorazí včas.', pnLeave: 'Posila z osady {b} ({n} mužů) musí vyrazit do', pnNoHelp: 'Včas už nikdo nedorazí. Když se neubrání, přijde o část skladu.', pnNoHelpN: 'Včas už nikdo nedorazí. Když se neubrání, klesne věrnost vesnice.', pnAlone: 'Když se neubrání, přijde o část skladu. Verbuj, nebo utrať suroviny.',
    pnLoy: 'Věrnost klesla na {n}.', pnLoyB: 'Při nule vesnice přejde k sousedovi. Posil posádku a postav hradby.', pnFull: 'Sklad je plný – propadá {n} surovin za hodinu.', pnFullIn: 'Sklad se zaplní za', pnFullB: 'Co se nevejde, propadne. Pošli přebytek tam, kde je místo.', pnFullAlone: 'Co se nevejde, propadne. Utrať suroviny, nebo rozšiř sklad.',
    pnLack: '{b} {n} tu nejde zaplatit.', pnIdle: 'Stavitelé stojí.', pnIdleB: 'Hned se dá stavět: {b} {n}.', pnRec: 'Kasárna stojí.', pnRecB: 'Surovin i lidí je dost na nové vojáky.', pnNoble: 'Šlechtic čeká na úkol – můžeš založit další vesnici.', pnPick: 'Vybrat místo', pnHero: 'Hrdina může být silnější.', pnSpendPts: 'Rozdělit body', pnMore: 'další osady: {n}',
    pBulk: 'Hromadně:', pbRecS: 'Verbovat všude', pbSurS: 'Přebytky do…', pbRaidS: 'Rabovat odevšad', pbRec: 'Verbovat ve všech volných kasárnách', pbSur: 'Poslat přebytky do…', pbRaid: 'Rabovat ze všech vesnic', pbRaid1: 'Rabovat všechny tábory', pbRecHow: 'Jedna šablona pro kasárna a jedna pro stáje. Verbuje se jen tam, kde se zrovna necvičí, a nejvýš tolik, na kolik má osada suroviny a panství lidi.', pbBarr: 'Kasárna a hájovny', pbStable: 'Stáje', pbPlan: 'Co se stane',
    pbRecNone: 'Žádná volná kasárna teď nemají na vojáky suroviny.', pbRecGo: 'Verbovat · vojáků: {n} · osad: {m}', pbRecDone: 'Verbuje se · vojáků: {n} · osad: {m}', pbSurHow: 'Každá osada si nechá rezervu a zbytek pošle povozy do vybrané osady – kolik uvezou volné povozy a kolik se v cíli vejde.', pbKeep: 'Rezerva v každé osadě', pbKeepN: '{n} % jejího skladu',
    pbRaidFull: 'Není kam vyrazit: na každý tábor v dosahu už někdo jede, nebo je na oddíl {k} příliš silný.', pbSurNone: 'Žádná osada teď nemá přebytek nad rezervu (nebo volné povozy).', pbSurGo: 'Poslat {n} surovin', pbSurDone: 'Povozy vyjely · surovin: {n} · osad: {m}', pbRaidHow: 'Z každé osady, která má vojsko, vyrazí uložený oddíl na všechny tábory, kde nikdo nepadne – nejbližší napřed, dokud stačí vojáci.', pbRaidFrom: 'osad s vojskem: {n}', pbRaidDone: 'Výpravy vyrazily · oddílů: {n} · osad: {m}',
    pTimeHow: 'Všechno, co se stane, v pořadí, v jakém se to stane. Zkontroluj si, že posily a suroviny dorazí dřív než útok.', pTimeNone: 'Nic není na cestě, nic se nestaví ani necvičí.', pTimeMore: 'a dalších {n} událostí později',
    pe_hit: 'Útok', pe_haul: 'Povozy dorazí', pe_back: 'Prázdné povozy doma', pe_shift: 'Vojsko dorazí', pe_raid: 'Dopad výpravy', pe_scout: 'Zvědové dorazí', pe_home: 'Návrat výpravy', pe_built: 'Dostavěno', pe_train: 'Výcvik hotov ({n} vojáků)', pe_trip: 'Osadníci založí vesnici', pe_study: 'Výzkum hotov',
    tb_wood: 'dřevo', tb_stone: 'kámen', tb_silver: 'stříbro', tb_food: 'jídlo ze statků', tb_cart: 'rychlost povozů', tb_build: 'rychlost stavby', tbCoast: 'pobřeží: kotví tu lodě', tbCoastT: 'Pobřežní vesnice: lodě sem lze přesunout a vyplouvat odsud přes moře', tbHow: 'Co vesnici dává krajina kolem. Je to dané místem a nemění se.', tbIn: 'Včetně {n} % za polohu vesnice.',
    spLand: 'Co dává tohle místo', spLandWait: 'Čtu krajinu…', ld_forest: 'les', ld_rock: 'skály', ld_snow: 'sníh a led', ld_water: 'voda', ld_field: 'louky a pole', ld_sand: 'písek a step', spOwn: 'Jak je to daleko', spFrom: 'Osadníci vyjdou z osady', spCartT: 'povozy', spWalkT: 'pěchota', spBots: 'Nejbližší sousedé', mood_att: 'nájezdník', mood_def: 'obránce', mood_mix: 'nevyzpytatelný',
    spReach: 'Co je na dosah', spCamps: 'Táborů do {m} minut pěchoty: {n}', spYield: 'dohromady vynášejí {n} za hodinu', spForts: 'Tvrze poblíž:', spMove: 'Klepni jinam na mapu a čísla se přepočítají pro nové místo.',
    sp_great: 'výborné místo pro: {b}', sp_good: 'dobré místo pro: {b}', sp_coast: 'u moře – můžeš sem přesunout lodě a plout odsud', sp_barren: 'neúrodná půda – statky tu uživí méně lidí', sp_far: 'odlehlé – pomoc dorazí pozdě ({t})', sp_near: 'blízko tvých osad – pomoc je tu rychle', sp_camps: 'bohaté loviště: {n} táborů na dosah', sp_nocamps: 'skoro žádné tábory na dosah – výpravy odsud budou dlouhé', sp_danger: 'nebezpečné sousedství: {b}',
    shipsStay: 'Lodě kotví jen v přístavu a v pobřežních vesnicích', shipsNote: 'Lodě lze přesunout jen do přístavu nebo do vesnice na pobřeží.', needFleetHere: 'Odsud lodě nevyplují. Kotví v přístavu a v pobřežních vesnicích – přesuň vojsko k nim, nebo lodě sem, je-li to vesnice u moře.', seaFrom: 'Přes moře se pluje z přístavu nebo z pobřežní vesnice: tam, kde kotví lodě.',
    mRealmSub: '{n} osad · vše na jedné obrazovce', realm: 'Panství'
  });
  Object.assign(TEXT.en, {
    f29: 'Fallen city', c100: 'Ancient tree', c101: 'Old wall', c102: 'Rope bridge', c103: 'Horse steppe', c104: 'Broken aqueduct', c105: 'Toppled colossus', c106: 'Star crater', c107: 'White cliffs', c108: 'Eastern cape', c109: 'Rock islets',
    f30: 'Ice tarn keep', f31: 'Beacon pass', c110: 'Circle of ice stones', c111: 'Dwarven gate', c112: 'Hanging valley', c113: 'Avalanche fan', c114: 'Blue icefall',
    f32: 'Stone idol', c115: 'Jungle island', c116: 'Horseshoe atoll', c117: 'Black-sand island', c118: 'Ruined lighthouse', c119: 'Galleon wreck',
    land_desert: 'Desert oasis', land_snow: 'Snowy tundra', land_tropic: 'Tropical island', land_river: 'River meadow',
    pan: 'Estate', panBack: 'Back to the Estate', backPan: '‹ Estate', pSum: 'Settlements: {n}', pNeed: 'Needs your attention', pNeedOf: '{n} of {m}', pCalm: 'Nothing is burning. Nobody attacks, the stores have room, everyone is building and recruiting.', pAlarm: 'Attacks on the way: {n}', pShow: 'Show',
    pv_over: 'Overview', pv_stock: 'Stock', pv_army: 'Army', pv_time: 'Movements',
    pfHit: 'Under attack', pfFull: 'Storage ≥ 90 %', pfRec: 'Free recruiting', pfFav: 'Favourites', pFav: 'Favourite settlement', pSearch: 'Find a settlement…', pSort: 'Sort', ps_urg: 'urgency', ps_name: 'name', ps_fill: 'storage fill', ps_dist: 'distance from the selected', pCount: 'Showing {n} of {m}', pEnter: 'Enter', pNone: 'No settlement matches this selection.',
    pHome: 'home village', pHomeHint: 'heart of the estate', pTown: 'town', pHam: 'village', dir0: 'W', dir1: 'NW', dir2: 'N', dir3: 'NE', dir4: 'E', dir5: 'SE', dir6: 'S', dir7: 'SW',
    psHit: 'Attack in', psNoble: 'Nobleman attacks in', psHelp: 'support coming: {n}', psFull: 'Storage full', psFullIn: 'Storage full in {t}', psIdle: 'Not building', psLack: 'Short of resources to build', psRec: 'Free recruiting', psRecNo: 'barracks idle', psOk: 'All well',
    pGuard: 'Send a garrison', pSurplus: 'Send the surplus', pSpend: 'Spend', pBuild: 'Build', pRecruit: 'Recruit', pSend: 'Send', pFetch: 'Bring here', pMove: 'Move troops', pMoveIn: 'Call troops', pFarm: 'Raid from here',
    pFillT: 'The fullest resource in the store', pNoMen: 'no garrison', pAway: '{n} on raids', pHelpIn: '+{n} coming here', pAwayL: 'On raids ({n}):', pHelpL: 'Support on the way here:', pCarts: 'Carts: {n} free of {m}', pUnder: 'Under way here',
    pnImpact: 'impact in', pnImpactN: 'with a nobleman, impact in', pnSiege: 'The soldiers of the whole estate hold the stronghold.', pnComing: 'Support is on its way: {n} men arrive in time.', pnLeave: 'Support from {b} ({n} men) must leave within', pnNoHelp: 'Nobody can arrive in time. If it falls, it loses part of its stock.', pnNoHelpN: 'Nobody can arrive in time. If it falls, the village\'s loyalty drops.', pnAlone: 'If it falls, it loses part of its stock. Recruit, or spend the resources.',
    pnLoy: 'Loyalty is down to {n}.', pnLoyB: 'At zero the village goes over to the neighbour. Strengthen the garrison and build walls.', pnFull: 'The storage is full – {n} resources an hour are lost.', pnFullIn: 'The storage fills up in', pnFullB: 'What does not fit is lost. Send the surplus where there is room.', pnFullAlone: 'What does not fit is lost. Spend the resources or enlarge the storehouse.',
    pnLack: '{b} {n} cannot be paid here.', pnIdle: 'The builders are idle.', pnIdleB: 'Ready to build: {b} {n}.', pnRec: 'The barracks are idle.', pnRecB: 'There are resources and people for new soldiers.', pnNoble: 'A nobleman is waiting – you can found another village.', pnPick: 'Pick a spot', pnHero: 'The hero could be stronger.', pnSpendPts: 'Spend points', pnMore: 'more settlements: {n}',
    pBulk: 'In bulk:', pbRecS: 'Recruit all', pbSurS: 'Surpluses to…', pbRaidS: 'Raid from all', pbRec: 'Recruit in all idle barracks', pbSur: 'Send surpluses to…', pbRaid: 'Raid from all villages', pbRaid1: 'Raid every camp', pbRecHow: 'One template for barracks and one for stables. Recruiting starts only where nobody is training, and never more than the settlement can pay and the estate has people for.', pbBarr: 'Barracks and lodges', pbStable: 'Stables', pbPlan: 'What will happen',
    pbRecNone: 'No idle barracks can pay for soldiers right now.', pbRecGo: 'Recruit · soldiers: {n} · settlements: {m}', pbRecDone: 'Recruiting · soldiers: {n} · settlements: {m}', pbSurHow: 'Every settlement keeps a reserve and sends the rest by cart to the chosen one – as much as its free carts carry and the target can hold.', pbKeep: 'Reserve kept in each settlement', pbKeepN: '{n} % of its storage',
    pbRaidFull: 'Nowhere to go: every camp in reach already has a party on the way, or is too strong for party {k}.', pbSurNone: 'No settlement has a surplus above the reserve (or free carts) right now.', pbSurGo: 'Send {n} resources', pbSurDone: 'Carts have left · resources: {n} · settlements: {m}', pbRaidHow: 'From every settlement with troops the saved party rides to every camp where nobody will fall – nearest first, while the soldiers last.', pbRaidFrom: 'settlements with troops: {n}', pbRaidDone: 'Parties have left · parties: {n} · settlements: {m}',
    pTimeHow: 'Everything that is going to happen, in the order it happens. Check that support and goods arrive before the attack.', pTimeNone: 'Nothing is on the road, nothing is being built or trained.', pTimeMore: 'and {n} more events later',
    pe_hit: 'Attack', pe_haul: 'Carts arrive', pe_back: 'Empty carts home', pe_shift: 'Troops arrive', pe_raid: 'Raid hits', pe_scout: 'Scouts arrive', pe_home: 'Raid returns', pe_built: 'Built', pe_train: 'Training done ({n} soldiers)', pe_trip: 'Settlers found the village', pe_study: 'Research done',
    tb_wood: 'wood', tb_stone: 'stone', tb_silver: 'silver', tb_food: 'food from farms', tb_cart: 'cart speed', tb_build: 'building speed', tbCoast: 'coast: ships may lie here', tbCoastT: 'A coastal village: ships can be moved here and sail from here across the sea', tbHow: 'What the land around gives the village. It comes with the spot and never changes.', tbIn: 'Including {n} % for where the village stands.',
    spLand: 'What this spot gives', spLandWait: 'Reading the land…', ld_forest: 'forest', ld_rock: 'rock', ld_snow: 'snow and ice', ld_water: 'water', ld_field: 'meadows and fields', ld_sand: 'sand and steppe', spOwn: 'How far it is', spFrom: 'The settlers leave from', spCartT: 'carts', spWalkT: 'infantry', spBots: 'Nearest neighbours', mood_att: 'raider', mood_def: 'defender', mood_mix: 'unpredictable',
    spReach: 'Within reach', spCamps: 'Camps within {m} minutes of infantry: {n}', spYield: 'together they yield {n} an hour', spForts: 'Strongholds nearby:', spMove: 'Tap elsewhere on the map and the numbers follow the new spot.',
    sp_great: 'an excellent spot for: {b}', sp_good: 'a good spot for: {b}', sp_coast: 'by the sea – ships can be moved here and sail from here', sp_barren: 'poor soil – farms feed fewer people here', sp_far: 'remote – help arrives late ({t})', sp_near: 'close to your settlements – help is quick', sp_camps: 'rich hunting ground: {n} camps within reach', sp_nocamps: 'hardly any camp within reach – raids from here will be long', sp_danger: 'dangerous neighbourhood: {b}',
    shipsStay: 'Ships lie only in the harbour and in coastal villages', shipsNote: 'Ships can be moved only to the harbour or to a village on the coast.', needFleetHere: 'No ships sail from here. They lie in the harbour and in coastal villages – move your troops to them, or the ships here if this is a village by the sea.', seaFrom: 'Across the sea you sail from the harbour or from a coastal village: wherever the ships lie.',
    mRealmSub: '{n} settlements · everything on one screen', realm: 'Estate'
  });

  /* Dukáty, Královská přízeň, packages, the building queue, the tasks sheet, the small harbour */
  Object.assign(TEXT.cs, {
    packLost: 'nevejde se {n}', dayN: 'den {n}', hamRazeBusy: 'Na téhle parcele se staví nebo čeká stavba – nejdřív ji zruš', packBuyFor: 'Koupit',
    autoTplL: 'Oddíl', sendAllS: '{k} všude', cartsHomeS: 'Domů',
    duc: 'Dukáty', duc1: 'dukát', duc2: 'dukáty', duc5: 'dukátů', ducLog: 'Účet dukátů', ducNone: 'Zatím tu není žádný pohyb.', ducLack: 'Chybí ti dukáty: máš {n}, potřebuješ {m}',
    ducSub: 'Dukáty se nedají koupit za peníze. Získáš je jen hraním – a utratíš, za co chceš.',
    ducHow: 'Kde je získáš', ducHowL: 'denní odměna a série dní · denní úkoly a týdenní cíle · průvodce a odznaky · první vesnice, první tvrz, první dobytá vesnice, každý nový kraj · ubráněný nájezd · vzácný nález z výpravy, kterou pošleš sám',
    ducUse: 'Za co je utratíš', ducUseL: 'Královská přízeň · okamžité dokončení stavby, výzkumu nebo výcviku · zásilky surovin · přejmenování a nový vzhled vesnice · přivolání povozů · zachování série denní odměny',
    ducBal: 'Máš', ducLast: 'Posledních {n} pohybů',
    dl_daily: 'Denní odměna', dl_task: 'Úkol', dl_quest: 'Denní úkol', dl_questAll: 'Všechny denní úkoly', dl_week: 'Týdenní cíl', dl_feat: 'Odznak', dl_ham: 'První založená vesnice', dl_fort: 'První dobytá tvrz', dl_conquer: 'První dobytá vesnice',
    dl_region: 'Nový kraj', dl_defence: 'Ubráněný nájezd', dl_siege: 'Ubráněná tvrz', dl_raid: 'Nález z výpravy', dl_mission: 'Nález z mise hrdiny', dl_old: 'Dříve splněné úkoly', dl_vip: 'Královská přízeň', dl_finish: 'Dokončeno ihned', dl_buy: 'Koupená zásilka',
    dl_rename: 'Přejmenování vesnice', dl_look: 'Nový vzhled vesnice', dl_carts: 'Povozy přivolány domů', dl_streak: 'Zachovaná série dní', dl_gift: 'Dar',
    vip: 'Královská přízeň', vipShort: 'Přízeň', vipOn: 'Přízeň platí ještě', vipOff: 'Královskou přízeň teď nemáš', vipSub: 'Král drží nad tvým panstvím ochrannou ruku. Přízeň se získává za dukáty z hraní – nikdy za peníze. Čas se sčítá.',
    vipD1: '1 den', vipD7: '7 dní', vipD30: '30 dní', vipGet: 'Získat', vipMore: 'Prodloužit', vipBought: 'Královská přízeň: +{n}', vipTry: 'Vyzkoušet den zdarma', vipTrySub: 'Poprvé je přízeň darem od krále: 24 hodin se vším všudy.', vipTried: 'Královská přízeň na 24 hodin – dar od krále', vipAsk: 'Koupit Královskou přízeň na {n} za {p}?', vipPerks: 'Co přízeň dává', vipNow: 'platí', vipWould: 'dala by ti',
    vp_prod: 'Výroba +{p} % ve všech osadách', vp_prodN: '+{w} dřeva, +{s} kamene a +{g} stříbra za hodinu',
    vp_auto: 'Automatické nájezdy', vp_autoN: 'Vybraný oddíl jezdí sám z každé osady na poražené tábory v dosahu – i když je hra zavřená. Teď v dosahu: {n} táborů.', vp_autoOn: 'zapnuto, jezdí na {n} táborů', vp_autoOff: 'vypnuto – zapneš je v pomocníkovi rabování',
    vp_queue: 'Delší stavební fronta', vp_queueN: '{a} staveb za sebou v každé osadě místo {b}', vp_cart: 'Povozy uvezou o polovinu víc', vp_cartN: '{a} místo {b} na vůz · všechny povozy panství dohromady {n}',
    vp_tpl: 'Třetí oddíl v pomocníkovi rabování', vp_tplN: 'oddíl C vedle A a B', needVip: 'Jen s Královskou přízní', vipEnd: 'Královská přízeň skončila',
    finNow: 'Dokončit ihned', finFree: 'Dokončit zdarma', finDone: 'Dokončeno', finNone: 'Není co dokončit', finFreeSub: 'posledních 5 minut stavby je zdarma',
    queueT: 'Stavební fronta', queueAdd: 'Zařadit do fronty', queueLv: 'úroveň {n}', queueFull: 'Fronta je plná ({n}). S Královskou přízní se do ní vejde {m} staveb.', queueFullV: 'Fronta je plná ({n})', queueWait: 'čeká ve frontě', queueRun: 'staví se',
    qCancel: 'Zrušit', qCancelSure: 'Zrušit rozestavěnou stavbu? Vrátí se {p} % surovin.', qCancelled: 'Zrušeno, suroviny se vrátily', queued: 'Zařazeno do fronty', queueMore: '+{n} ve frontě', queueHint: 'Zařazená stavba se zaplatí hned a začne sama, až na ni přijde řada. Dokud čeká, zrušíš ji bez ztráty.', queueEmpty: 'Fronta je prázdná',
    needQueueLv: 'Budova na cílovou úroveň ještě nedosáhne', hamBusy: 'Fronta vesnice je plná', busy: 'Stavební fronta je plná',
    tools: 'Předměty', packs: 'Zásilky', packOpen: 'Otevřít', packBuy: 'Koupit', packSub: 'Zásilku otevřeš, kdy chceš – do osady, ve které právě jsi ({b}). Jejich velikost roste s výrobou tvého panství. Přicházejí za úkoly a odměny; koupit jdou za dukáty.',
    packOver: 'Do skladu se nevejde {n}. Otevřít i tak?', packGot: 'Zásilka otevřena', packNow: 'teď', packHours: '{h} h výroby', packBought: 'Koupeno', noItem: 'Tenhle předmět nemáš',
    pk_wood: 'dřeva', pk_stone: 'kamene', pk_silver: 'stříbra', pk_all: 'surovin', pz_s: 'Malá zásilka', pz_m: 'Zásilka', pz_l: 'Velká zásilka',
    hamRenameFree: 'Přejmenovat (poprvé zdarma)', hamLook: 'Vzhled', hamLookT: 'Vzhled vesnice', hamLookSub: 'Vyber krajinu, do které se vesnice přestaví. Budovy, zásoby i bonusy krajiny zůstanou.', hamLookNow: 'nynější', hamLookDone: 'Vesnice má nový vzhled',
    cartsHome: 'Zavolat povozy domů', cartsHomeSub: '{n} prázdných povozů je na cestě zpět', cartsBack: 'Povozy jsou doma', cartsNone: 'Žádné prázdné povozy nejsou na cestě',
    dailyKeep: 'Zachovat sérii · den {n}', dailyMissed: 'Vynechal jsi den, série by začala znovu od začátku. Za dukáty v ní můžeš pokračovat.', dailyFrom1: 'Vyzvednout (den 1)',
    tasksT: 'Úkoly', tabGuide: 'Průvodce', tabDay: 'Denní', tabWeek: 'Týdenní', chLocked: 'Otevře se: {b}', chDone: 'Vše splněno', chStep: '{n} z {m}', show: 'Ukázat', taskNext: 'Další krok', taskGot: 'Odměna',
    ch_start: 'Osada', ch_war: 'Vojsko a nájezdy', ch_realm: 'Vesnice a panství', ch_conq: 'Výboje', ch_sea: 'Přístav a moře', ch_mount: 'Horské město', ch_delta: 'Rybářské město', ch_hero: 'Hrdina',
    dayLeft: 'Nové úkoly za', weekLeft: 'Nové cíle za', questAll: 'Bonus za všechny dnešní úkoly', questSub: 'Tři úkoly na každý den. Počítá se od chvíle, kdy přišly.', weekSub: 'Větší cíle pro celé panství. Na každý je celý týden.', questNone: 'Dnes už nic dalšího.',
    q_built: 'Dokonči {n} staveb', q_made: 'Vyrob v osadách {n} surovin', q_tasks: 'Splň {n} úkoly z průvodce', q_wins: 'Vyhraj {n} výprav', q_loot: 'Přivez domů {n} kořisti', q_trained: 'Vycvič {n} vojáků', q_scouts: 'Vyšli zvědy {n}×',
    q_carts: 'Pošli {n} transportů povozy', q_events: 'Využij {n} událost', q_study: 'Dokonči {n} výzkum', q_def: 'Ubraň {n} nájezd', q_hauled: 'Převez povozy {n} surovin', q_quests: 'Splň {n} denních úkolů',
    tk_g_queue: 'Zařaď druhou stavbu do fronty', th_g_queue: 'Dej stavět jednu budovu a hned vyber další: zaplatí se a začne sama, až ta první skončí.',
    tk_g_raid: 'Vyplen první tábor', th_g_raid: 'Otevři Mapu kraje, klepni na nejbližší tábor a pošli na něj všechny vojáky: čím větší přesila, tím menší ztráty. Tlačítko útoku předem ukáže, jak boj dopadne.',
    tk_g_tpl: 'Nastav oddíl A v pomocníkovi rabování', th_g_tpl: 'Menu → Pomocník rabování → u oddílu A klepni na Upravit a zvol, kolik vojáků v něm jezdí.',
    tk_g_send: 'Pošli oddíl A z pomocníka', th_g_send: 'V pomocníkovi rabování klepni u tábora na tlačítko A, nebo nahoře na „Poslat A všude“.',
    tk_g_rep: 'Zapni u tábora opakování ↻', th_g_rep: 'Tlačítko ↻ u tábora: oddíl se tam vydá znovu pokaždé, když se vrátí – i když je hra zavřená. Po ztrátách se zastaví.',
    tk_g_moves: 'Otevři Přehled pohybů', th_g_moves: 'Menu → Přehled pohybů: všechny výpravy na cestě, návraty i útoky, které jdou na tebe.',
    tk_g_scout: 'Pošli zvěda na průzkum', th_g_scout: 'Ve stájích vycvič zvěda. Na mapě pak u tábora zvol Průzkum: uvidíš posádku, zásoby i to, jak rychle rostou.',
    tk_g_vip: 'Vyzkoušej Královskou přízeň', th_g_vip: 'Za dukáty z úkolů si vezmi přízeň na 1 den: výroba +20 %, delší fronta, větší povozy a automatické nájezdy.',
    tk_g_auto: 'Zapni automatické nájezdy', th_g_auto: 'V pomocníkovi rabování zapni přepínač Automatické nájezdy a nastav, kolik vojáků má zůstat doma.',
    tk_g_def: 'Ubraň osadu před nájezdem', th_g_def: 'Nájezd je ohlášen předem. Měj doma vojáky a hradby – nebo si pošli posily z jiné osady.',
    tk_g_w100: 'Vyhraj 100 výprav',
    tk_g_noble: 'Vycvič šlechtice', th_g_noble: 'Šlechtic se cvičí v Kapli a radnici (od úrovně 4). Povede osadníky na místo, které vybereš.',
    tk_g_spot: 'Prohlédni si místo pro vesnici', th_g_spot: 'Na Mapě kraje klepni na volnou zem. Uvidíš, co místo dává: les dřevo, skály kámen, voda jídlo a rychlé povozy – a jak je daleko.',
    tk_g_ham: 'Založ první vesnici', th_g_ham: 'Na vybraném místě potvrď založení. Blízko domova se snáz brání a zásobuje, daleko otevírá nové tábory.',
    tk_g_hamn: 'Postav ve vesnici dvě budovy', th_g_hamn: 'Vesnice má osm parcel a vlastní sklad. Začni skladem a tím, co zdejší krajina zvýhodňuje.',
    tk_g_haul: 'Pošli povozy do jiné osady', th_g_haul: 'Panství nebo vesnice → Poslat suroviny. Každá osada má svůj sklad; povozy mezi nimi vozí, co je třeba.',
    tk_g_shift: 'Přesuň vojáky mezi osadami', th_g_shift: 'Panství nebo vesnice → Přesunout vojsko. Posádka chrání jen osadu, ve které stojí.',
    tk_g_hwall: 'Postav ve vesnici hradby', th_g_hwall: 'Ve vesnici klepni na tlačítko Hradby. Obepnou celou vesnici a násobí obranu posádky. Vesnici bez hradeb a vojska nájezdník vybere.',
    tk_g_ham3: 'Měj tři vesnice',
    tk_g_help: 'Najdi podporu pro napadenou osadu', th_g_help: 'Až bude na některou osadu ohlášen útok: Přehled pohybů → Útoky na tebe → Najít podporu. Uvidíš, kdo stihne dorazit včas.',
    tk_g_conq: 'Získej sousedovu vesnici', th_g_conq: 'Pošli s vojskem šlechtice na sousedovu vesnici. Každá vyhraná bitva sníží její věrnost; na nule je tvoje.',
    tk_g_reg: 'Doraz do nového kraje', th_g_reg: 'Svět má osmnáct krajů. Kraj je tvůj „dosažený“, když v něm založíš vesnici nebo tam dorazí tvoje výprava či zvěd.',
    tk_g_reg4: 'Doraz do čtyř krajů',
    tk_g_barge: 'Postav převozní loď', th_g_barge: 'Lodě staví loděnice v přístavu – a malé lodě i přístaviště ve vesnici u moře.',
    tk_g_sea: 'Vyplen tábor za mořem', th_g_sea: 'Na mapě vyber cíl za vodou. Vypluješ jen z osady, kde kotví lodě; vojáků smí být nejvýš tolik, kolik lodě pojmou.',
    tk_g_hport: 'Postav přístaviště ve vesnici u moře', th_g_hport: 'Vesnice založená na pobřeží (značka lodi u bonusů krajiny) může mít malé přístaviště a stavět vlastní lodě.',
    tk_g_mis: 'Vyšli hrdinu na první misi', tk_g_mis2: 'Vrať se z mise s úspěchem',
    hport: 'Přístaviště', hd_hport: 'Malý přístav pro vesnici u moře: staví převozní lodě (od úrovně 5 i kogy), rybáři přidají trochu jídla a zboží se vozí podél břehu, takže zdejší povozy jsou rychlejší. Válečné galéry staví jen velká loděnice.',
    hamCoastOnly: 'Přístaviště lze postavit jen ve vesnici na pobřeží', hamOne: 'Tahle budova může stát ve vesnici jen jednou', fx_cartFast: 'Povozy rychlejší',
    needShips: 'Po moři – postav loděnici v přístavu nebo přístaviště ve vesnici u moře', needFleet: 'Přes moře potřebuješ lodě – postav je v loděnici nebo v přístavišti',
    needFleetHere: 'Odsud lodě nevyplují. Kotví v přístavu a v pobřežních vesnicích – přesuň vojsko k nim, nebo si lodě postav v přístavišti zdejší vesnice u moře.',
    tbCoast: 'pobřeží: přístaviště a lodě', tbCoastT: 'Pobřežní vesnice: může mít přístaviště, stavět malé lodě a vyplouvat přes moře',
    d_pyard: 'Staví lodě, které vozí vojsko přes moře. Vyšší úroveň odemyká větší lodě a zrychluje stavbu i plavbu. Malé lodě postaví i přístaviště ve vesnici u moře; válečné galéry jen tady.',
    ud_barge: 'Malá loď s plachtou a vesly. Převeze 25 vojáků přes moře a odveze trochu kořisti. Staví ji loděnice i vesnické přístaviště.',
    autoT: 'Automatické nájezdy', autoSub: 'Oddíl {k} jezdí sám z každé osady na poražené tábory do {n} min pochodu, kdykoli je vojsko doma.', autoOn: 'Zapnuto', autoOff: 'Vypnuto', autoKeep: 'Doma nechat', autoKeepOf: 'vojáků v osadě {b}',
    autoRange: 'Dosah', autoMin: '{n} min', autoRules: 'Nejede tam, kde poslední výprava prohrála. Po ztrátách cíl opustí. Nikdy nevezme vojáky pod domácí zálohu.', autoCount: 'Teď jezdí na {n} táborů.', autoCount1: 'Teď jezdí na 1 tábor.', autoCount2: 'Teď jezdí na {n} tábory.', autoNone: 'V dosahu zatím není žádný tábor poražený beze ztrát – pošli tam nejdřív oddíl sám (tlačítka A, B), pak už bude jezdit automat.', autoStarted: 'Automatické nájezdy zapnuty', autoStopped: 'Automatické nájezdy vypnuty',
    autoNeed: 'Automatické nájezdy patří ke Královské přízni.', sendAllC: 'Poslat C všude',
    firstT: 'Poprvé', gotDuc: '+{n}', regionNew: 'Nový kraj: {b}', t_units: 'Měj jednotku: {b}', taskTap: 'Klepni a vyzvedni odměnu',
    rg0: 'Lipový kraj', rg1: 'Kraj Osamělé hory', rg2: 'Podzimní hvozdy', rg3: 'Zasněžené hory', rg4: 'Mokřady pod sopkou', rg5: 'Jižní nížina', rg6: 'Západní ostrovy', rg7: 'Ledové ostrovy', rg8: 'Korálové ostrovy', rg9: 'Rudá poušť',
    rg10: 'Ledovcové hory', rg11: 'Písečné laguny', rg12: 'Zamrzlé moře', rg13: 'Chrámová džungle', rg14: 'Ohnivé štíty', rg15: 'Kraj Velkého stromu', rg16: 'Ledová brána', rg17: 'Sopečné ostrovy',
    mTasksSub: 'průvodce, denní a týdenní', mVipSub: 'dukáty, účet a přízeň', mItemsSub: 'předměty a zásilky', itemsSub: 'Předměty a zásilky dostáváš za denní odměny, úkoly, odznaky a někdy je přiveze vojsko z výpravy.',
    tip2: 'Úkol vlevo dole ti vždy poradí další krok. Všechny úkoly – průvodce, denní i týdenní – najdeš pod značkou ☰ vedle něj.',
    tip4: 'Za úkoly dostáváš i dukáty: za ně je Královská přízeň, zásilky surovin nebo okamžité dokončení stavby. Koupit za peníze se nedají.'
  });
  Object.assign(TEXT.en, {
    packLost: '{n} will not fit', dayN: 'day {n}', hamRazeBusy: 'Something is being built or queued on this plot – cancel it first', packBuyFor: 'Buy',
    autoTplL: 'Party', sendAllS: '{k} everywhere', cartsHomeS: 'Home',
    duc: 'Ducats', duc1: 'ducat', duc2: 'ducats', duc5: 'ducats', ducLog: 'Ducat ledger', ducNone: 'Nothing here yet.', ducLack: 'Not enough ducats: you have {n}, you need {m}',
    ducSub: 'Ducats cannot be bought with money. You earn them only by playing – and spend them on what you like.',
    ducHow: 'Where they come from', ducHowL: 'the daily reward and its streak · daily tasks and weekly goals · the guide and badges · your first village, first stronghold, first conquered village, every new region · a raid held off · a rare find on a raid you send yourself',
    ducUse: 'What they buy', ducUseL: 'Royal Favour · finishing a construction, research or training at once · resource packages · renaming a village and giving it a new look · calling carts home · keeping the daily streak',
    ducBal: 'You have', ducLast: 'The last {n} entries',
    dl_daily: 'Daily reward', dl_task: 'Task', dl_quest: 'Daily task', dl_questAll: 'All daily tasks', dl_week: 'Weekly goal', dl_feat: 'Badge', dl_ham: 'First village founded', dl_fort: 'First stronghold taken', dl_conquer: 'First village conquered',
    dl_region: 'New region', dl_defence: 'Raid held off', dl_siege: 'Stronghold held', dl_raid: 'Found on a raid', dl_mission: 'Found on a hero mission', dl_old: 'Tasks done earlier', dl_vip: 'Royal Favour', dl_finish: 'Finished at once', dl_buy: 'Package bought',
    dl_rename: 'Village renamed', dl_look: 'New village look', dl_carts: 'Carts called home', dl_streak: 'Streak kept', dl_gift: 'Gift',
    vip: 'Royal Favour', vipShort: 'Favour', vipOn: 'Favour lasts another', vipOff: 'You do not have the Royal Favour now', vipSub: 'The king holds his hand over your realm. The Favour is paid in ducats earned by playing – never with money. Time adds up.',
    vipD1: '1 day', vipD7: '7 days', vipD30: '30 days', vipGet: 'Get', vipMore: 'Extend', vipBought: 'Royal Favour: +{n}', vipTry: 'Try a day for free', vipTrySub: 'The first time the favour is a gift from the king: 24 hours with everything.', vipTried: 'Royal Favour for 24 hours – a gift from the king', vipAsk: 'Buy Royal Favour for {n} for {p}?', vipPerks: 'What the Favour gives', vipNow: 'active', vipWould: 'it would give you',
    vp_prod: 'Output +{p} % in every settlement', vp_prodN: '+{w} wood, +{s} stone and +{g} silver an hour',
    vp_auto: 'Automatic raiding', vp_autoN: 'The chosen party rides by itself from every settlement to the beaten camps in reach – even while the game is closed. In reach now: {n} camps.', vp_autoOn: 'on, riding to {n} camps', vp_autoOff: 'off – switch it on in the raid helper',
    vp_queue: 'A longer building queue', vp_queueN: '{a} constructions in a row in every settlement instead of {b}', vp_cart: 'Carts carry half as much again', vp_cartN: '{a} instead of {b} a cart · all the carts of the realm together {n}',
    vp_tpl: 'A third party in the raid helper', vp_tplN: 'party C beside A and B', needVip: 'Only with the Royal Favour', vipEnd: 'The Royal Favour has ended',
    finNow: 'Finish now', finFree: 'Finish for free', finDone: 'Finished', finNone: 'Nothing to finish', finFreeSub: 'the last 5 minutes of a construction are free',
    queueT: 'Building queue', queueAdd: 'Add to the queue', queueLv: 'level {n}', queueFull: 'The queue is full ({n}). The Royal Favour makes room for {m} constructions.', queueFullV: 'The queue is full ({n})', queueWait: 'waiting', queueRun: 'building',
    qCancel: 'Cancel', qCancelSure: 'Cancel the construction already started? {p} % of the resources come back.', qCancelled: 'Cancelled, the resources are back', queued: 'Added to the queue', queueMore: '+{n} queued', queueHint: 'A queued construction is paid at once and starts by itself when its turn comes. While it waits you can cancel it without loss.', queueEmpty: 'The queue is empty',
    needQueueLv: 'The building cannot reach that level yet', hamBusy: 'The village queue is full', busy: 'The building queue is full',
    tools: 'Items', packs: 'Packages', packOpen: 'Open', packBuy: 'Buy', packSub: 'Open a package whenever you like – into the settlement you are in ({b}). Their size grows with your realm\'s output. They come from tasks and rewards; ducats buy more.',
    packOver: '{n} will not fit under the roof. Open anyway?', packGot: 'Package opened', packNow: 'now', packHours: '{h} h of output', packBought: 'Bought', noItem: 'You do not have this item',
    pk_wood: 'of wood', pk_stone: 'of stone', pk_silver: 'of silver', pk_all: 'of resources', pz_s: 'Small package', pz_m: 'Package', pz_l: 'Large package',
    hamRenameFree: 'Rename (free the first time)', hamLook: 'Look', hamLookT: 'The village\'s look', hamLookSub: 'Choose the landscape the village is rebuilt into. Buildings, stock and the land\'s bonuses stay.', hamLookNow: 'current', hamLookDone: 'The village has a new look',
    cartsHome: 'Call the carts home', cartsHomeSub: '{n} empty carts are on their way back', cartsBack: 'The carts are home', cartsNone: 'No empty carts are on the road',
    dailyKeep: 'Keep the streak · day {n}', dailyMissed: 'You missed a day, so the streak would start again. Ducats let you carry on with it.', dailyFrom1: 'Collect (day 1)',
    tasksT: 'Tasks', tabGuide: 'Guide', tabDay: 'Daily', tabWeek: 'Weekly', chLocked: 'Opens with: {b}', chDone: 'All done', chStep: '{n} of {m}', show: 'Show', taskNext: 'Next step', taskGot: 'Reward',
    ch_start: 'The village', ch_war: 'Army and raids', ch_realm: 'Villages and the estate', ch_conq: 'Conquest', ch_sea: 'Harbour and sea', ch_mount: 'The mountain town', ch_delta: 'The fishing town', ch_hero: 'The hero',
    dayLeft: 'New tasks in', weekLeft: 'New goals in', questAll: 'Bonus for all of today\'s tasks', questSub: 'Three tasks every day. They count from the moment they arrive.', weekSub: 'Bigger goals for the whole realm. Each has the whole week.', questNone: 'Nothing more today.',
    q_built: 'Finish {n} constructions', q_made: 'Produce {n} resources in your settlements', q_tasks: 'Complete {n} guide tasks', q_wins: 'Win {n} raids', q_loot: 'Bring home {n} loot', q_trained: 'Train {n} soldiers', q_scouts: 'Send scouts {n}×',
    q_carts: 'Send {n} cart transports', q_events: 'Take {n} event', q_study: 'Finish {n} research', q_def: 'Hold off {n} raid', q_hauled: 'Carry {n} resources by cart', q_quests: 'Complete {n} daily tasks',
    tk_g_queue: 'Queue a second construction', th_g_queue: 'Start one building and pick another right away: it is paid now and starts by itself when the first is done.',
    tk_g_raid: 'Plunder your first camp', th_g_raid: 'Open the Region map, tap the nearest camp and send all your soldiers: the bigger your edge, the fewer fall. The attack button shows beforehand how the fight will go.',
    tk_g_tpl: 'Set up party A in the raid helper', th_g_tpl: 'Menu → Raid helper → tap Edit on party A and choose how many soldiers ride in it.',
    tk_g_send: 'Send party A from the helper', th_g_send: 'In the raid helper tap the A button next to a camp, or "Send A everywhere" at the top.',
    tk_g_rep: 'Switch on repeat ↻ for a camp', th_g_rep: 'The ↻ button next to a camp: the party sets out again every time it comes home – even while the game is closed. It stops after losses.',
    tk_g_moves: 'Open the Movements overview', th_g_moves: 'Menu → Movements: every party on the road, every return and every attack coming at you.',
    tk_g_scout: 'Send a scout', th_g_scout: 'Train a scout in the stables. On the map choose Scout at a camp: you see its garrison, its stock and how fast it grows.',
    tk_g_vip: 'Try the Royal Favour', th_g_vip: 'Spend the ducats from your tasks on one day of Favour: output +20 %, a longer queue, bigger carts and automatic raiding.',
    tk_g_auto: 'Switch on automatic raiding', th_g_auto: 'In the raid helper turn on the Automatic raiding switch and set how many soldiers stay at home.',
    tk_g_def: 'Hold off a raid', th_g_def: 'A raid is announced ahead. Keep soldiers and walls at home – or send help from another settlement.',
    tk_g_w100: 'Win 100 raids',
    tk_g_noble: 'Train a nobleman', th_g_noble: 'A nobleman is trained in the Chapel and town hall (from level 4). He leads settlers to the spot you choose.',
    tk_g_spot: 'Look at a spot for a village', th_g_spot: 'Tap free land on the Region map. You see what the spot gives: forest wood, rock stone, water food and fast carts – and how far it is.',
    tk_g_ham: 'Found your first village', th_g_ham: 'Confirm the founding on the chosen spot. Near home it is easier to defend and supply; far away it opens new camps.',
    tk_g_hamn: 'Build two buildings in a village', th_g_hamn: 'A village has eight plots and its own storage. Start with a storehouse and with what the land there favours.',
    tk_g_haul: 'Send carts to another settlement', th_g_haul: 'Estate or a village → Send resources. Every settlement has its own storage; carts carry what is needed between them.',
    tk_g_shift: 'Move soldiers between settlements', th_g_shift: 'Estate or a village → Move troops. A garrison protects only the settlement it stands in.',
    tk_g_hwall: 'Build walls in a village', th_g_hwall: 'In a village tap the Walls button. They ring the whole village and multiply the garrison\'s defence. A village without walls and soldiers is emptied by any raider.',
    tk_g_ham3: 'Have three villages',
    tk_g_help: 'Find support for an attacked settlement', th_g_help: 'When an attack on a settlement is announced: Movements → Attacks on you → Find support. You see who can arrive in time.',
    tk_g_conq: 'Win a neighbour\'s village', th_g_conq: 'Send a nobleman with your army against a neighbour\'s village. Every won battle lowers its loyalty; at zero it is yours.',
    tk_g_reg: 'Reach a new region', th_g_reg: 'The world has eighteen regions. A region counts as reached when you found a village there or your party or scout arrives there.',
    tk_g_reg4: 'Reach four regions',
    tk_g_barge: 'Build a ferry boat', th_g_barge: 'Ships are built by the shipyard in the harbour – and small ones by the landing in a village by the sea.',
    tk_g_sea: 'Plunder a camp across the sea', th_g_sea: 'Pick a target across the water on the map. You sail only from a settlement where ships lie; no more soldiers than the ships can hold.',
    tk_g_hport: 'Build a landing in a village by the sea', th_g_hport: 'A village founded on the coast (the ship mark among the land\'s bonuses) may have a small landing and build its own ships.',
    tk_g_mis: 'Send the hero on a first mission', tk_g_mis2: 'Come back from a mission with success',
    hport: 'Landing', hd_hport: 'A small harbour for a village by the sea: it builds ferry boats (cogs too from level 5), its fishermen add a little food, and goods travel along the shore, so this village\'s carts are faster. War galleys are built only in the big shipyard.',
    hamCoastOnly: 'A landing can be built only in a village on the coast', hamOne: 'This building can stand only once in a village', fx_cartFast: 'Carts faster',
    needShips: 'Across the sea – build a shipyard in the harbour or a landing in a village by the sea', needFleet: 'You need ships to cross the sea – build them in the shipyard or in a landing',
    needFleetHere: 'No ships sail from here. They lie in the harbour and in coastal villages – move your troops to them, or build ships in this village\'s landing if it stands by the sea.',
    tbCoast: 'coast: a landing and ships', tbCoastT: 'A coastal village: it may have a landing, build small ships and sail across the sea',
    d_pyard: 'Builds the ships that carry your army across the sea. Higher levels unlock bigger ships and speed up building and sailing. Small ships are also built by a landing in a village by the sea; war galleys only here.',
    ud_barge: 'A small boat with a sail and oars. Takes 25 soldiers across the sea and brings back a little loot. Built by the shipyard and by a village landing.',
    autoT: 'Automatic raiding', autoSub: 'Party {k} rides by itself from every settlement to the beaten camps within {n} min of marching, whenever the troops are home.', autoOn: 'On', autoOff: 'Off', autoKeep: 'Keep at home', autoKeepOf: 'soldiers in {b}',
    autoRange: 'Reach', autoMin: '{n} min', autoRules: 'It never rides where the last raid was lost. After losses it drops the target. It never takes soldiers below the home reserve.', autoCount: 'Riding to {n} camps now.', autoCount1: 'Riding to 1 camp now.', autoCount2: 'Riding to {n} camps now.', autoNone: 'No camp in reach has been beaten without losses yet – send a party there yourself first (buttons A, B); the automat takes over from then on.', autoStarted: 'Automatic raiding is on', autoStopped: 'Automatic raiding is off',
    autoNeed: 'Automatic raiding belongs to the Royal Favour.', sendAllC: 'Send C everywhere',
    firstT: 'A first', gotDuc: '+{n}', regionNew: 'New region: {b}', t_units: 'Have the unit: {b}', taskTap: 'Tap to collect the reward',
    rg0: 'Linden country', rg1: 'Lone Mountain country', rg2: 'Autumn woods', rg3: 'Snowy mountains', rg4: 'Marshes under the volcano', rg5: 'Southern lowland', rg6: 'Western isles', rg7: 'Ice isles', rg8: 'Coral isles', rg9: 'Red desert',
    rg10: 'Glacier mountains', rg11: 'Sandy lagoons', rg12: 'Frozen sea', rg13: 'Temple jungle', rg14: 'Fire peaks', rg15: 'Land of the Great Tree', rg16: 'Ice gate', rg17: 'Volcano isles',
    mTasksSub: 'guide, daily and weekly', mVipSub: 'ducats, ledger and Favour', mItemsSub: 'items and packages', itemsSub: 'Items and packages come from daily rewards, tasks, badges and sometimes the army brings one home from a raid.',
    tip2: 'The task in the bottom left always suggests the next step. All tasks – the guide, daily and weekly – are under the ☰ mark beside it.',
    tip4: 'Tasks also pay ducats: they buy the Royal Favour, resource packages or finishing a construction at once. Money cannot buy them.'
  });
  /* ---- the hero: levels, six skills, eight gear slots, missions, events ---- */
  Object.assign(TEXT.cs, {
    ptsFree: 'body k rozdání: {n}', heroTabSkills: 'Dovednosti', heroTabGear: 'Výstroj', heroTabMis: 'Mise', heroTabEv: 'Událost', heroPower: 'Síla', heroLook: 'Vzhled',
    hs_idle: 'Stojí v osadě {b}', hs_idle1: 'Je doma', hs_idleD: 'Brání ji a vede odtud výpravy.', hs_raid: 'Vede výpravu: {b}', hs_mission: 'Na misi: {b}', hs_travel: 'Na cestě do osady {b}', hs_event: 'Na události: {b}', hs_rest: 'Odpočívá',
    hs_back: 'návrat za', hs_arr: 'dorazí za', hs_fit: 'v pořádku za', hs_awayD: 'Dokud je pryč, osadu nebrání a výpravy nevede.',
    heroMove: 'Poslat jinam', heroMoveT: 'Kam má hrdina jet?', heroMoveSub: 'Pojede sám. Bránit a vést výpravy bude tam, kam dorazí; výroba se zvedne té osadě, ve které stojí.', heroMoveGo: 'Vyslat', heroMoveSent: 'Hrdina vyrazil, cesta potrvá {t}', heroBusy: 'Hrdina má teď jinou práci.', heroResting: 'Hrdina odpočívá.',
    sk_war: 'Velitel', skd_war: 'útok výpravy, kterou vede', sk_guard: 'Ochránce', skd_guard: 'obrana osady, ve které stojí', sk_econ: 'Hospodář', skd_econ: 'výroba osady, ve které stojí',
    sk_quarter: 'Zásobovatel', skd_quarter: 'náklad, který jeho výprava uveze', sk_path: 'Stopař', skd_path: 'rychlost jeho výpravy i cest', sk_luck: 'Štěstěna', skd_luck: 'šance a kvalita nálezů',
    skNow: 'teď +{a} %', skNext: 'další bod +{b} %', skCap: 'nejvýše +{c} %', skFull: 'naplno', skHalf: 'Prvních {n} bodů dává plný přínos, dalších {m} poloviční. Nad uvedený strop se žádná dovednost nedostane.',
    respec: 'Rozdat body znovu', respecAsk: 'Vrátit všech {n} bodů k novému rozdání?', respecDone: 'Body jsou zpět k rozdání', heroMovedT: 'Hrdina má nové dovednosti', heroMoved: 'Dovedností je teď šest a každá má svůj strop. Tvoje body jsou zpět – rozdej je znovu.',
    g_helmet: 'Přilba', g_shield: 'Štít', g_ring: 'Prsten', g_horse: 'Kůň', g_banner: 'Praporec',
    gd_weapon: 'útok výpravy', gd_banner: 'útok výpravy', gd_armour: 'obrana osady', gd_shield: 'obrana osady', gd_helmet: 'ztráty výpravy', gd_horse: 'rychlost výpravy', gd_charm: 'náklad výpravy', gd_ring: 'zkušenosti a nálezy',
    gq_1: 'obyčejný kus', gq_2: 'vzácný kus', gq_3: 'legendární kus', gearEmpty: 'prázdné', unequip: 'Sundat', equipBest: 'Nasadit nejlepší', merge: 'Sloučit 3 → 1', mergeAll: 'Sloučit, co jde', mergeDone: 'Sloučeno: {b}', mergeNeed: 'Ke sloučení jsou třeba {n} stejné kusy.', mergeNone: 'Není co sloučit – jsou třeba tři stejné kusy.',
    bagFull: 'Truhlice je plná.', gearSold: 'truhlice byla plná, prodáno za {n} stříbra', sortQ: 'Podle kvality', sortS: 'Podle druhu', bestDone: 'Nasazeno lepších kusů: {n}', bestNone: 'Nic lepšího v truhlici není.', gearBetter: 'lepší než nasazený', gearSame: 'stejný jako nasazený', gearWorse: 'horší než nasazený', gearOn: 'Nasazeno',
    bagEmpty: 'Truhlice je prázdná. Výstroj přiveze hrdina z vítězné výpravy, kterou sám vedl, z mise, z události nebo z dobyté tvrze.', gearHow: 'Výpravy pomocníka výstroj nevozí. Tři stejné kusy sloučíš v jeden lepší; co se nehodí, prodáš za stříbro.', sellFor: 'Prodat za {n}',
    heroAttB: 'Útok výpravy', heroDefB: 'Obrana osady', heroLootB: 'Náklad', heroEconB: 'Výroba osady', heroSaveB: 'Ztráty výpravy', heroSpeedB: 'Rychlost', heroLuckB: 'Nálezy', heroXpB: 'Zkušenosti',
    heroHow: 'Zkušenosti sbírá hrdina v bojích, za každou dokončenou stavbu a výzkum, na misích a událostech. Každá úroveň dá bod do dovedností. Po prohrané výpravě je tři hodiny zraněn.',
    heroHow2: 'Hrdina patří k osadě, ve které stojí: brání jen ji, výpravy vede jen z ní a jen jí zvedá výrobu. Jinam ho pošleš tady, nebo s přesunem vojska.',
    mi_hunt: 'Lov v hlubokém lese', mi_escort: 'Doprovod kupců', mi_ruins: 'Staré ruiny', mi_bandits: 'Lapkové na cestě', mi_beast: 'Šelma v horách', mi_tourney: 'Rytířské klání', mi_dragon: 'Dračí sluj',
    mid_hunt: 'Zvěřina a kožešiny pro osadu.', mid_escort: 'Kupci dobře zaplatí, když dojedou celí.', mid_ruins: 'V sutinách bývá kámen – a někdy i výstroj.', mid_bandits: 'Vyčistit cestu a pobrat, co lapkové nakradli.', mid_beast: 'Těžký boj, ze kterého se hrdina hodně naučí.', mid_tourney: 'Sláva, stříbro a zkušenosti z kolbiště.', mid_dragon: 'Vzácná a dlouhá výprava. Kdo uspěje, veze poklad.',
    md_0: 'Krátká', md_1: 'Střední', md_2: 'Dlouhá', md_r: 'Vzácná',
    misChance: 'Šance na úspěch', misBase: 'základ', misLevel: 'úroveň', misGear: 'výstroj', misCap: 'nejvýše {n} %', misGain: 'Přiveze', misMaybe: 'Možná navíc', misGearP: 'výstroj', misDucP: 'dukáty', misPackP: 'zásilka', misSure: 'jistě',
    misEscort: 'Doprovod: {n} vojáků z osady {b} (vrátí se s ním)', needEscort: 'Na tuhle misi je třeba doprovod {n} vojáků v osadě, kde hrdina stojí.', misSend: 'Vyslat hrdinu', misTaken: 'Na tuhle misi už hrdina vyjel', misToDone: 'Suroviny jsou v osadě {b}.', misRunning: 'Hrdina je na misi', misBack: 'Návrat za',
    misNew: 'Nové mise za', misRefresh: 'Nové mise hned', misBoard: 'Nabídka misí', misTo: 'Suroviny přiveze do osady {b}.', misFailNote: 'Když se mise nezdaří, přiveze hrdina jen třetinu a musí si odpočinout. O hrdinu nikdy nepřijdeš.', misSent: 'Hrdina vyrazil: {b}', misHow: 'Šanci zvedá úroveň hrdiny (+{a} % za úroveň), každá hvězda nasazené výstroje (+{b} %) a dovednost, kterou mise žádá (+{c} % za bod).', misPer: '{s}: +{n} % za každý bod',
    misWin: 'Mise se zdařila', misLose: 'Mise se nezdařila', misRest: 'Hrdina si musí odpočinout', misLost: 'Z doprovodu padli', misFor: 'za', misRep: 'Mise',
    dl_board: 'Nové mise na tabuli', dl_respec: 'Body dovedností znovu', dl_hevent: 'Událost hrdinů',
    xpPlus: '+{n} zkušeností', xpToast: 'Hrdina: +{n} zkušeností · {b}', xw_ham: 'nová vesnice', xw_town: 'nová osada', heroXpL: 'Hrdina',
    lvUpT: 'Nová úroveň!', lvUpD: 'Hrdina je na úrovni {n}', lvUpPts: 'Body do dovedností', lvUpOdds: 'Šance na misích', lvUpPow: 'Síla', lvUpGo: 'Rozdat body', lvUpDragon: 'Na tabuli misí se teď může objevit drak.', lvUpMax: 'Hrdina dosáhl nejvyšší úrovně.', lvUpXp: 'Odměny misí a událostí rostou s úrovní.',
    ev_tourney: 'Velký turnaj', ev_dragon: 'Dračí hon', ev_beast: 'Královský lov', ev_bandits: 'Tažení proti lapkům',
    evd_tourney: 'Hrdinové z celého kraje se sjeli na kolbiště. Kdo nasbírá nejvíc bodů, odveze si cenu.', evd_dragon: 'V horách se usadil drak. Každý výpad proti němu se počítá.', evd_beast: 'Král vypsal odměnu za největší úlovek.', evd_bandits: 'Lapkové se roztáhli po cestách. Kdo jich pochytá nejvíc?',
    evEnds: 'Končí za', evNext: 'Potom přijde: {b}', evStamina: 'Síly', evStaminaNext: 'další za', evTry: 'Vyrazit', evTrySub: '{t} · asi {n} bodů · +{x} zkušeností', evScore: 'Tvoje body', evPlace: 'Pořadí', evOf: 'z {n}', evPts: '+{n} bodů', evMarks: 'Mety', evMarkAt: '{n} bodů',
    evPlaces: 'Odměny podle konečného pořadí', evPl1: '1. místo', evPl3: '2.–3. místo', evPl10: '4.–10. místo', evPl99: 'za účast', evRankT: 'Pořadí hrdinů', evYou: 'Ty', evPer: 'Jeden pokus: síla {a}, dovednost {s} +{b} %', noStamina: 'Hrdina nemá síly. Další se vrátí za chvíli.',
    evOverT: 'Událost skončila', evOverD: '{b}: {n}. místo z {m}, {p} bodů.', evMarkGot: 'Meta splněna', evHow: 'Každý pokus stojí jednu sílu a hrdina je při něm {t} pryč z osady. Body dává jeho síla: úroveň, výstroj a dovednosti. Odměnu na konci dostane každý, kdo se zúčastnil.',
    evWon: 'Vítězové', evNoScore: 'Ještě jsi nevyrazil.', gearPiece: 'výstroj', ft_hero: 'Hrdina na úrovni {n}', pnHero: 'Hrdina má body k rozdání.', pnHeroIdle: 'Hrdina nemá co dělat.', heroArrived: 'Hrdina dorazil: {b}', heroAway: 'Hrdina je teď pryč', pnHeroIdleB: 'Na tabuli čekají mise.'
  });
  Object.assign(TEXT.en, {
    ptsFree: 'points to spend: {n}', heroTabSkills: 'Skills', heroTabGear: 'Gear', heroTabMis: 'Missions', heroTabEv: 'Event', heroPower: 'Strength', heroLook: 'Look',
    hs_idle: 'Stands in {b}', hs_idle1: 'At home', hs_idleD: 'Guards it and leads raids from it.', hs_raid: 'Leading a raid: {b}', hs_mission: 'On a mission: {b}', hs_travel: 'On the way to {b}', hs_event: 'At the event: {b}', hs_rest: 'Resting',
    hs_back: 'back in', hs_arr: 'arrives in', hs_fit: 'fit again in', hs_awayD: 'While away he neither guards the settlement nor leads raids.',
    heroMove: 'Send elsewhere', heroMoveT: 'Where should the hero ride?', heroMoveSub: 'He rides alone. He will guard and lead raids where he arrives; output rises in the settlement he stands in.', heroMoveGo: 'Send', heroMoveSent: 'The hero set out, the ride takes {t}', heroBusy: 'The hero is busy right now.', heroResting: 'The hero is resting.',
    sk_war: 'Commander', skd_war: 'attack of the party he leads', sk_guard: 'Guardian', skd_guard: 'defence of the settlement he stands in', sk_econ: 'Steward', skd_econ: 'output of the settlement he stands in',
    sk_quarter: 'Quartermaster', skd_quarter: 'what his party can carry', sk_path: 'Pathfinder', skd_path: 'speed of his party and rides', sk_luck: 'Fortune', skd_luck: 'chance and quality of finds',
    skNow: 'now +{a} %', skNext: 'next point +{b} %', skCap: 'at most +{c} %', skFull: 'maxed', skHalf: 'The first {n} points give the full gain, the next {m} half of it. No skill ever goes above its cap.',
    respec: 'Spend points again', respecAsk: 'Take all {n} points back to spend them again?', respecDone: 'The points are back', heroMovedT: 'The hero has new skills', heroMoved: 'There are six skills now and each has a cap. Your points are back – spend them again.',
    g_helmet: 'Helmet', g_shield: 'Shield', g_ring: 'Ring', g_horse: 'Horse', g_banner: 'Banner',
    gd_weapon: 'party attack', gd_banner: 'party attack', gd_armour: 'settlement defence', gd_shield: 'settlement defence', gd_helmet: 'party losses', gd_horse: 'party speed', gd_charm: 'party load', gd_ring: 'experience and finds',
    gq_1: 'common', gq_2: 'rare', gq_3: 'legendary', gearEmpty: 'empty', unequip: 'Take off', equipBest: 'Equip the best', merge: 'Combine 3 → 1', mergeAll: 'Combine all', mergeDone: 'Combined: {b}', mergeNeed: 'Combining takes {n} equal pieces.', mergeNone: 'Nothing to combine – it takes three equal pieces.',
    bagFull: 'The chest is full.', gearSold: 'the chest was full, sold for {n} silver', sortQ: 'By quality', sortS: 'By kind', bestDone: 'Better pieces equipped: {n}', bestNone: 'Nothing better in the chest.', gearBetter: 'better than equipped', gearSame: 'same as equipped', gearWorse: 'worse than equipped', gearOn: 'Equipped',
    bagEmpty: 'The chest is empty. The hero brings gear from a won raid he led himself, from a mission, from an event or from a captured stronghold.', gearHow: 'Helper parties bring no gear. Three equal pieces combine into a better one; sell what you do not need for silver.', sellFor: 'Sell for {n}',
    heroAttB: 'Party attack', heroDefB: 'Settlement defence', heroLootB: 'Load', heroEconB: 'Settlement output', heroSaveB: 'Party losses', heroSpeedB: 'Speed', heroLuckB: 'Finds', heroXpB: 'Experience',
    heroHow: 'The hero gains experience in fights, for every finished construction and research, on missions and at events. Each level gives a skill point. After a lost raid he is wounded for three hours.',
    heroHow2: 'The hero belongs to the settlement he stands in: he guards only that one, leads raids only from it and raises only its output. Send him elsewhere here, or with a troop move.',
    mi_hunt: 'A hunt in the deep forest', mi_escort: 'Merchant escort', mi_ruins: 'Old ruins', mi_bandits: 'Bandits on the road', mi_beast: 'A beast in the hills', mi_tourney: 'Knights\' joust', mi_dragon: 'The dragon\'s lair',
    mid_hunt: 'Game and furs for the settlement.', mid_escort: 'The merchants pay well when they arrive whole.', mid_ruins: 'The rubble holds stone – and sometimes gear.', mid_bandits: 'Clear the road and take what the bandits stole.', mid_beast: 'A hard fight that teaches the hero a lot.', mid_tourney: 'Glory, silver and experience from the lists.', mid_dragon: 'A rare and long journey. Whoever succeeds brings a hoard.',
    md_0: 'Short', md_1: 'Medium', md_2: 'Long', md_r: 'Rare',
    misChance: 'Chance of success', misBase: 'base', misLevel: 'level', misGear: 'gear', misCap: 'at most {n} %', misGain: 'Brings', misMaybe: 'Maybe also', misGearP: 'gear', misDucP: 'ducats', misPackP: 'package', misSure: 'surely',
    misEscort: 'Escort: {n} soldiers from {b} (they come back with him)', needEscort: 'This mission needs an escort of {n} soldiers in the settlement where the hero stands.', misSend: 'Send the hero', misTaken: 'The hero has already ridden this one', misToDone: 'The resources are in {b}.', misRunning: 'The hero is on a mission', misBack: 'Back in',
    misNew: 'New missions in', misRefresh: 'New missions now', misBoard: 'Missions on offer', misTo: 'Resources go to {b}.', misFailNote: 'If a mission fails the hero brings only a third and has to rest. You never lose the hero.', misSent: 'The hero set out: {b}', misHow: 'The chance rises with the hero\'s level (+{a} % a level), every star of equipped gear (+{b} %) and the skill the mission asks for (+{c} % a point).', misPer: '{s}: +{n} % for every point',
    misWin: 'The mission succeeded', misLose: 'The mission failed', misRest: 'The hero has to rest', misLost: 'Fallen from the escort', misFor: 'for', misRep: 'Mission',
    dl_board: 'New missions on the board', dl_respec: 'Skill points spent again', dl_hevent: 'Hero event',
    xpPlus: '+{n} experience', xpToast: 'Hero: +{n} experience · {b}', xw_ham: 'a new village', xw_town: 'a new settlement', heroXpL: 'Hero',
    lvUpT: 'A new level!', lvUpD: 'The hero is at level {n}', lvUpPts: 'Skill points', lvUpOdds: 'Mission chance', lvUpPow: 'Strength', lvUpGo: 'Spend points', lvUpDragon: 'A dragon may now turn up on the mission board.', lvUpMax: 'The hero has reached the highest level.', lvUpXp: 'Mission and event rewards grow with the level.',
    ev_tourney: 'The Great Tournament', ev_dragon: 'The Dragon Hunt', ev_beast: 'The Royal Hunt', ev_bandits: 'The Bandit Campaign',
    evd_tourney: 'Heroes of the whole land have gathered at the lists. Whoever scores the most takes the prize.', evd_dragon: 'A dragon has settled in the hills. Every strike against it counts.', evd_beast: 'The king has put up a reward for the greatest catch.', evd_bandits: 'Bandits have spread along the roads. Who will catch the most?',
    evEnds: 'Ends in', evNext: 'Next: {b}', evStamina: 'Stamina', evStaminaNext: 'next in', evTry: 'Set out', evTrySub: '{t} · about {n} points · +{x} experience', evScore: 'Your points', evPlace: 'Place', evOf: 'of {n}', evPts: '+{n} points', evMarks: 'Milestones', evMarkAt: '{n} points',
    evPlaces: 'Rewards by final place', evPl1: '1st place', evPl3: '2nd–3rd place', evPl10: '4th–10th place', evPl99: 'for taking part', evRankT: 'Ranking of heroes', evYou: 'You', evPer: 'One attempt: strength {a}, skill {s} +{b} %', noStamina: 'The hero is out of stamina. More comes back shortly.',
    evOverT: 'The event is over', evOverD: '{b}: place {n} of {m}, {p} points.', evMarkGot: 'Milestone reached', evHow: 'Each attempt costs one stamina and takes the hero away from his settlement for {t}. Points come from his strength: level, gear and skills. Everyone who took part gets a reward at the end.',
    evWon: 'Winners', evNoScore: 'You have not set out yet.', gearPiece: 'gear', pnHero: 'The hero has points to spend.', pnHeroIdle: 'The hero is idle.', heroArrived: 'The hero has arrived: {b}', heroAway: 'The hero is away', pnHeroIdleB: 'Missions are waiting on the board.'
  });
  /* the twelve packages are named from their size and their content */
  for (const id of Object.keys(ITEMS)) if (ITEMS[id].pack) for (const l of ['cs', 'en']) TEXT[l][id] = TEXT[l]['pz_' + ITEMS[id].pack.size] + ' ' + TEXT[l]['pk_' + ITEMS[id].pack.res];

  for (const n of WILD) { TEXT.cs[n.id] = n.name[0]; TEXT.en[n.id] = n.name[1]; }   // the small camps are named like every other place

  /* v93: the navigation bar, in-game questions, the how-to page, the first raid */
  Object.assign(TEXT.cs, {
    navMap: 'Mapa', navFarm: 'Nájezdy', askT: 'Opravdu?', askYes: 'Ano', askNo: 'Ne', askCancel: 'Zrušit', askSave: 'Uložit', qCancelYes: 'Zrušit stavbu', taskGo: 'Jdu na to', tasksAll: 'Všechny úkoly',
    upSection: 'Vylepšení budovy', testBtn: 'Ukázka vzhledu (test)', mHowSub: 'celá hra v sedmi krocích', mItemsN: 'máš {n} věcí · zásilky surovin', mSetSub: 'jazyk, zvuk, ukázka, nová hra',
    sightNote: 'na dohled z osady', sightHow: 'Tábory blízko tvých osad vidíš z hlásky: posádku znáš i bez zvěda a tlačítko útoku ukáže, jak boj dopadne.',
    firstRaidTip: 'Tip: pošli všechny vojáky najednou. Čím větší přesila, tím míň jich padne.',
    tip2: 'Úkol nad spodní lištou ti vždy poradí další krok a jeho odměna zaplatí ten následující. Všechny úkoly najdeš pod značkou ☰ u něj.',
    tip4: 'Dole je lišta: Mapa, Nájezdy, Panství, Hrdina a Menu. V Menu je i stránka „Jak hrát“ – celá hra v sedmi krocích.',
    th_g_raid: 'Mapa se otevře rovnou na nejbližším táboře, Lapkové v lese. Je na dohled z osady, takže jeho posádku vidíš a tlačítko útoku předem ukáže, jak boj dopadne. Pošli všechny vojáky najednou: čím větší přesila, tím menší ztráty.',
    guardNone: 'nikdo – stráže se rozutekly',
    nobleNote: 'Založí novou vesnici (na mapě klepni na volné místo), nebo získá sousedovu.', alarmPill: 'Útok na {b} za', ft_wins1: 'Vyhraj první výpravu', ft_forts1: 'Dobuď první tvrz', pts1: 'bod', pts2: 'body', pts5: 'bodů', pointsL: 'Body',
    psHelp: 'posily dorazí včas: {n}', psLate: 'pozdě dorazí: {n}',
    fl_g: 'bez ztrát', fl_y: 'se ztrátami', fl_r: 'prohra', fl_n: 'posádka neznámá',
    th_g_tpl: 'Dole na liště otevři Nájezdy. U oddílu A klepni na Upravit a nastav, kolik vojáků v něm jezdí – tolik, aby na blízký tábor bohatě stačili. Uložený oddíl pak posíláš jedním klepnutím.',
    th_g_send: 'V Nájezdech klepni u tábora na tlačítko A. Zelené A = nikdo nepadne, žluté = výhra se ztrátami, červené = prohra; bez barvy posádku neznáš. Šedé tlačítko znamená, že doma není dost vojáků na celý oddíl. Poražený tábor je nějakou dobu oslabený – tam se vracej.',
    th_g_moves: 'Přehled pohybů najdeš v Menu, na mapě i v Nájezdech: všechny výpravy na cestě, návraty i útoky, které jdou na tebe.',
    th_g_mis: 'Otevři Hrdinu (dole na liště) a na kartě Mise vyber první úkol. U každé mise vidíš šanci na úspěch, dobu i odměnu.',
    th_g_mis2: 'Vybírej mise s vysokou šancí. Zvedá ji úroveň hrdiny, jeho dovednosti a výstroj.',
    th_g_help: 'Až bude na některou osadu ohlášen útok: Přehled pohybů → Útoky na tebe → Najít podporu. Uvidíš, která osada stihne dorazit včas.',
    howSub: 'Stavíš osadu, rabuješ tábory, zakládáš vesnice a bráníš je. Hra běží, i když je zavřená.',
    how1T: 'Stav', how1: 'Pila, lom a důl dávají suroviny pořád. Chalupy a statek přivedou lidi, radnice otevírá nové budovy a zvětšuje sklad. Drž se úkolu nad spodní lištou – jeho odměna zaplatí další krok.', how1B: 'Úkoly',
    how2T: 'Rabuj tábory', how2: 'V kasárnách naverbuj vojáky a pošli je na tábory na mapě. Tábory suroviny pořád hromadí: čím častěji jezdíš, tím víc přivezeš. Tábory blízko osady vidíš i bez zvěda a tlačítko útoku předem řekne, jak boj dopadne. Čím větší přesila, tím menší ztráty. V Nájezdech si uložíš oddíl a posíláš ho jedním klepnutím.', how2B: 'Nájezdy',
    how3T: 'Zakládej vesnice tam, kde krajina pomáhá', how3: 'Od 5. úrovně osady vycvičíš v radnici šlechtice. Pak na mapě klepni na volné místo: uvidíš, co ta krajina dává (les dřevo, skály kámen, hory stříbro, voda a pole jídlo), jak je to daleko a kdo je soused. Bonus zůstane vesnici napořád.', how3B: 'Mapa',
    how4T: 'Voz suroviny a přesouvej vojsko', how4: 'Každá osada má vlastní sklad a vlastní posádku. Povozy vozí suroviny mezi osadami, vojáky přesuneš tam, kde jsou potřeba. Všechny osady na jedné obrazovce najdeš v Panství.', how4B: 'Panství',
    how5T: 'Braň se', how5: 'Sousedé útočí. Útok vidíš předem i s časem dopadu – červená značka na liště. Pošli posily z jiné osady („Najít podporu“ ukáže, kdo to stihne), nebo suroviny včas odvez či utrať. Hradby, kopiníci a lučištníci drží obranu.', how5B: 'Přehled pohybů',
    how6T: 'Rozvíjej hrdinu', how6: 'Hrdina sbírá zkušenosti v bojích, za stavby i na misích. Body rozdej do dovedností, nalezenou výstroj nasaď. Když zrovna nevede výpravu, pošli ho na misi.', how6B: 'Hrdina',
    how7T: 'Dukáty a Královská přízeň', how7: 'Dukáty se nedají koupit, jen vyhrát: denní odměna, úkoly, odznaky, ubráněné útoky. Utratíš je za Královskou přízeň (automatické nájezdy, delší stavební fronta, +20 % výroby), zásilky surovin nebo okamžité dokončení stavby.', how7B: 'Dukáty',
    howNewT: 'Co je nového:', howNew: 'spodní lišta (Mapa · Nájezdy · Panství · Hrdina · Menu) · každá osada má vlastní sklad a posádku · povozy, přesuny vojska i lodí mezi pobřežními osadami · Panství: celé panství na jedné obrazovce · tábory, které pořád vynášejí, a pomocník nájezdů · krajina dává vesnici bonus · osmnáct pojmenovaných krajů a sousedé i v těch vzdálených – čím dál od domova, tím silnější; dají se rabovat i dobýt · dukáty a Královská přízeň · hrdina do úrovně 100, mise a události · po návratu do hry jeden přehled „Zatímco jsi byl pryč“ · mapa i vesnice se načítají rychleji.'
  });
  Object.assign(TEXT.en, {
    navMap: 'Map', navFarm: 'Raids', askT: 'Are you sure?', askYes: 'Yes', askNo: 'No', askCancel: 'Cancel', askSave: 'Save', qCancelYes: 'Cancel it', taskGo: 'Take me there', tasksAll: 'All tasks',
    upSection: 'Upgrade the building', testBtn: 'Preview of looks (test)', mHowSub: 'the whole game in seven steps', mItemsN: 'you hold {n} · resource packages', mSetSub: 'language, sound, preview, new game',
    sightNote: 'in sight of your village', sightHow: 'Camps near your settlements are watched from the tower: you know their garrison without scouts and the attack button shows how the fight will go.',
    firstRaidTip: 'Tip: send all your soldiers at once. The bigger your edge, the fewer fall.',
    tip2: 'The task above the bottom bar always suggests the next step, and its reward pays for the one after. All tasks are behind the ☰ mark next to it.',
    tip4: 'The bar at the bottom: Map, Raids, Estate, Hero and Menu. The Menu also holds “How to play” – the whole game in seven steps.',
    th_g_raid: 'The map opens right on the nearest camp, the Bandits in the woods. It is in sight of your village, so you see its garrison and the attack button shows beforehand how the fight will go. Send all your soldiers at once: the bigger your edge, the fewer fall.',
    guardNone: 'nobody – the guards have scattered',
    nobleNote: 'Founds a new village (tap a free spot on the map), or wins over a neighbour’s.', alarmPill: 'Attack on {b} in', ft_wins1: 'Win your first raid', ft_forts1: 'Capture your first stronghold', pts1: 'point', pts2: 'points', pts5: 'points', pointsL: 'Points',
    psHelp: 'support in time: {n}', psLate: 'arriving too late: {n}',
    fl_g: 'no losses', fl_y: 'with losses', fl_r: 'a defeat', fl_n: 'garrison unknown',
    th_g_tpl: 'Open Raids on the bottom bar. Tap Edit on party A and set how many soldiers ride in it – enough to beat a nearby camp with ease. A saved party goes out with one tap.',
    th_g_send: 'In Raids tap the A button next to a camp. A green A = nobody falls, yellow = a win with losses, red = a defeat; no colour means you do not know the garrison. A grey button means there are not enough soldiers at home for the whole party. A beaten camp stays weak for a while – go back there.',
    th_g_moves: 'Movements are in the Menu, on the map and in Raids: every party on its way, coming home, and attacks heading for you.',
    th_g_mis: 'Open the Hero (bottom bar) and pick your first mission on the Missions tab. Each shows its chance of success, its length and its reward.',
    th_g_mis2: 'Pick missions with a high chance. The hero’s level, skills and gear raise it.',
    th_g_help: 'When an attack on one of your settlements is announced: Movements → Attacks on you → Find support. You will see which settlement can make it in time.',
    howSub: 'You build a village, plunder camps, found new villages and defend them. The game keeps running while it is closed.',
    how1T: 'Build', how1: 'The sawmill, quarry and mine produce all the time. Cottages and the farm bring people, the town hall unlocks new buildings and enlarges the store. Follow the task above the bottom bar – its reward pays for the next step.', how1B: 'Tasks',
    how2T: 'Plunder camps', how2: 'Recruit soldiers in the barracks and send them to the camps on the map. Camps keep gathering resources: the more often you ride, the more you bring. Camps near your village are visible without scouts and the attack button tells you beforehand how the fight will go. The bigger your edge, the fewer fall. In Raids you save a party and send it with one tap.', how2B: 'Raids',
    how3T: 'Found villages where the land helps', how3: 'From village level 5 you can train a nobleman in the town hall. Then tap a free spot on the map: you will see what the land gives (forest wood, rocks stone, mountains silver, water and fields food), how far it is and who lives next door. The bonus stays with the village for good.', how3B: 'Map',
    how4T: 'Move goods and troops', how4: 'Every settlement has its own store and its own garrison. Carts carry resources between settlements, and soldiers can be moved to where they are needed. All settlements are on one screen: the Estate.', how4B: 'Estate',
    how5T: 'Defend', how5: 'Neighbours attack. You see an attack coming with its time of impact – a red mark on the bar. Send support from another settlement (“Find support” shows who makes it in time), or carry the resources away or spend them. Walls, spearmen and archers hold the defence.', how5B: 'Movements',
    how6T: 'Grow the hero', how6: 'The hero gains experience in fights, for finished buildings and on missions. Spend his points on skills and put on the gear he finds. When he is not leading a raid, send him on a mission.', how6B: 'Hero',
    how7T: 'Ducats and Royal Favour', how7: 'Ducats cannot be bought, only earned: the daily reward, tasks, badges, attacks held off. Spend them on Royal Favour (automatic raids, a longer building queue, +20 % output), resource packages or finishing a construction at once.', how7B: 'Ducats',
    howNewT: 'What is new:', howNew: 'the bottom bar (Map · Raids · Estate · Hero · Menu) · every settlement has its own store and garrison · carts, troop moves and ships between coastal settlements · the Estate screen: the whole realm at a glance · camps that keep producing, and the raid helper · the land gives a village its bonus · eighteen named lands with neighbours in the far ones too – the farther from home, the stronger; they can be raided and conquered · ducats and Royal Favour · the hero up to level 100, missions and events · one “While you were away” summary when you come back · the map and the villages load faster.'
  });
  window.VillageData = Object.freeze({ WILD, BUILDINGS, ORDER, RES, TASKS, TEXT, UNITS, SPEED, REGION, HOME, BOTS, MOODS, REGION_SIZE, TOWNS, HAM, WORLD, EVENTS, DAILY, RESEARCH, ITEMS, TOTEMS, TRIBES, TITLES, CATS, HEROES, GEAR, HERO, FEATS, ECON, QUESTS, CHAINS, FEATURES });
})();
