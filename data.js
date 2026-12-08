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
    plight: { town: 'port', cost: { wood: 150, stone: 400, silver: 150 }, secs: 50, max: 20, needHall: 2 }
  };
  const ORDER = ['sawmill', 'quarry', 'mine', 'houses', 'farm', 'fishery', 'hall', 'store', 'market', 'smithy', 'tavern', 'windmill', 'barracks', 'lodge', 'stables', 'vineyard', 'castle',
    'phall', 'pdock', 'phouses', 'pware', 'ptrade', 'pyard', 'plight'];
  /* settlements you can found: where on the region map, what it costs, which village level it needs */
  const TOWNS = { port: { site: 's1', cost: { wood: 4000, stone: 4000, silver: 2500 }, needHall: 8 } };
  const RES = ['wood', 'stone', 'silver'];

  /* Soldiers: recruited from villagers in the building `at` once it reaches level `need`. Each eats like one villager.
     kind: inf (infantry, archers and rams attack as infantry) or cav. att = attack; dInf / dCav = defence against
     infantry / cavalry; carry = loot one soldier brings home. Own values, tuned for this game. */
  const UNITS = {
    spear: { at: 'barracks', need: 1, kind: 'inf', att: 8, dInf: 14, dCav: 30, carry: 20, cost: { wood: 50, stone: 30, silver: 10 }, secs: 15 },
    sword: { at: 'barracks', need: 3, kind: 'inf', att: 18, dInf: 34, dCav: 12, carry: 12, cost: { wood: 30, stone: 30, silver: 70 }, secs: 22 },
    axe: { at: 'barracks', need: 5, kind: 'inf', att: 30, dInf: 8, dCav: 6, carry: 15, cost: { wood: 60, stone: 30, silver: 40 }, secs: 20 },
    archer: { at: 'lodge', need: 1, kind: 'inf', att: 14, dInf: 30, dCav: 26, carry: 8, cost: { wood: 100, stone: 30, silver: 60 }, secs: 25 },
    scout: { at: 'stables', need: 1, kind: 'cav', att: 0, dInf: 1, dCav: 1, carry: 0, cost: { wood: 50, stone: 50, silver: 20 }, secs: 15 },
    lcav: { at: 'stables', need: 3, kind: 'cav', att: 70, dInf: 18, dCav: 24, carry: 60, cost: { wood: 125, stone: 100, silver: 250 }, secs: 30 },
    hcav: { at: 'stables', need: 10, kind: 'cav', att: 110, dInf: 90, dCav: 50, carry: 35, cost: { wood: 200, stone: 150, silver: 600 }, secs: 60 },
    ram: { at: 'smithy', need: 5, kind: 'inf', att: 4, dInf: 12, dCav: 20, carry: 0, ram: true, cost: { wood: 300, stone: 200, silver: 100 }, secs: 80 }
  };
  /* How fast each unit marches: time to a place = its `secs` × the slowest unit's factor. */
  const SPEED = { spear: 1, sword: 1.2, axe: 1, archer: 1, scout: .4, lcav: .5, hcav: .6, ram: 1.8 };
  /* The region around the village (single-player for now; these become shared places on the server later).
     x, y = position on the region map picture (1536 x 1024). secs = marching time one way for infantry.
     camp: guarded loot that grows back within `regen` minutes after a raid.
     fort: neutral stronghold; beat its garrison and it is yours and gives `bonus` (share added to that output).
     site: a place where a second settlement can be founded later. */
  const REGION = [
    { id: 'c1', kind: 'camp', x: 1997, y: 1443, secs: 60, wall: 0, regen: 20, guard: { spear: 5 }, loot: { wood: 160, stone: 60, silver: 60 } },
    { id: 'c2', kind: 'camp', x: 1704, y: 1401, secs: 180, wall: 1, regen: 45, guard: { spear: 14, archer: 6 }, loot: { wood: 400, stone: 400, silver: 250 } },
    { id: 'c3', kind: 'camp', x: 2932, y: 1862, secs: 300, wall: 2, regen: 60, guard: { spear: 20, axe: 12, archer: 8 }, loot: { wood: 700, stone: 500, silver: 600 } },
    { id: 'c4', kind: 'camp', x: 2883, y: 1247, secs: 600, wall: 4, regen: 120, guard: { spear: 25, sword: 25, archer: 14 }, loot: { wood: 900, stone: 1400, silver: 1500 } },
    { id: 'c5', kind: 'camp', x: 2932, y: 1108, secs: 1800, wall: 8, regen: 240, guard: { spear: 60, sword: 50, archer: 40, lcav: 12 }, loot: { wood: 5000, stone: 5000, silver: 4000 } },
    { id: 'c6', kind: 'camp', x: 2625, y: 1094, secs: 3600, wall: 14, regen: 480, guard: { spear: 150, sword: 140, archer: 110, hcav: 40 }, loot: { wood: 20000, stone: 20000, silver: 18000 } },
    { id: 'f1', kind: 'fort', x: 2206, y: 1561, secs: 240, wall: 3, guard: { spear: 20, sword: 10, archer: 10 }, bonus: { silver: .1 } },
    { id: 'f2', kind: 'fort', x: 1711, y: 1129, secs: 480, wall: 5, guard: { archer: 40, sword: 20 }, bonus: { wood: .1 } },
    { id: 'f3', kind: 'fort', x: 2206, y: 1129, secs: 900, wall: 6, guard: { spear: 40, sword: 40, archer: 25 }, bonus: { stone: .15 } },
    { id: 'c7', kind: 'camp', x: 3971, y: 1309, wall: 5, regen: 150, guard: { spear: 40, sword: 30, archer: 25 }, loot: { wood: 1500, stone: 2200, silver: 2000 } },
    { id: 'c8', kind: 'camp', x: 4388, y: 2691, wall: 10, regen: 300, guard: { spear: 90, sword: 80, archer: 60, lcav: 25 }, loot: { wood: 8000, stone: 9000, silver: 7000 } },
    { id: 'c9', kind: 'camp', x: 3313, y: 2538, wall: 3, regen: 90, guard: { spear: 30, axe: 20, archer: 15 }, loot: { wood: 1200, stone: 900, silver: 1100 } },
    { id: 'c10', kind: 'camp', x: 1843, y: 2373, wall: 6, regen: 180, guard: { sword: 45, axe: 35, archer: 30 }, loot: { wood: 2500, stone: 1800, silver: 3500 } },
    { id: 'c11', kind: 'camp', x: 2260, y: 2779, wall: 2, regen: 100, guard: { spear: 25, axe: 25, archer: 10 }, loot: { wood: 1400, stone: 700, silver: 1800 } },
    { id: 'c12', kind: 'camp', x: 4454, y: 1199, wall: 4, regen: 240, guard: { axe: 60, lcav: 50 }, loot: { wood: 3000, stone: 2500, silver: 4500 } },
    { id: 'f4', kind: 'fort', x: 4015, y: 1638, wall: 7, guard: { spear: 60, sword: 50, archer: 40 }, bonus: { silver: .15 } },
    { id: 'f5', kind: 'fort', x: 4432, y: 1496, wall: 8, guard: { spear: 70, sword: 70, archer: 50, lcav: 10 }, bonus: { wood: .15 } },
    { id: 'f6', kind: 'fort', x: 4235, y: 2209, wall: 9, guard: { spear: 90, sword: 80, archer: 70 }, bonus: { stone: .2 } },
    { id: 'f7', kind: 'fort', x: 3445, y: 1259, wall: 10, guard: { sword: 90, archer: 90, hcav: 15 }, bonus: { silver: .2 } },
    { id: 'c13', sea: true, kind: 'camp', x: 706, y: 1526, wall: 8, regen: 300, guard: { sword: 110, axe: 90, archer: 80 }, loot: { wood: 4000, stone: 14000, silver: 12000 } },
    { id: 'c14', sea: true, kind: 'camp', x: 878, y: 2477, wall: 1, regen: 200, guard: { axe: 70, archer: 40 }, loot: { wood: 6000, stone: 1500, silver: 9000 } },
    { id: 'c15', sea: true, kind: 'camp', x: 432, y: 216, wall: 6, regen: 280, guard: { axe: 140, sword: 60, archer: 50 }, loot: { wood: 7000, stone: 6000, silver: 11000 } },
    { id: 'c16', kind: 'camp', x: 3499, y: 706, wall: 14, regen: 480, guard: { spear: 200, sword: 220, archer: 180, hcav: 60 }, loot: { wood: 20000, stone: 25000, silver: 40000 } },
    { id: 'c17', kind: 'camp', x: 4320, y: 619, wall: 7, regen: 260, guard: { spear: 80, sword: 70, archer: 90 }, loot: { wood: 5000, stone: 9000, silver: 8000 } },
    { id: 'c18', kind: 'camp', x: 4032, y: 864, wall: 5, regen: 220, guard: { spear: 70, axe: 60, archer: 40 }, loot: { wood: 3500, stone: 7000, silver: 5000 } },
    { id: 'f8', sea: true, kind: 'fort', x: 274, y: 1763, wall: 12, guard: { spear: 120, sword: 110, archer: 120 }, bonus: { silver: .25 } },
    { id: 'f9', sea: true, kind: 'fort', x: 230, y: 2664, wall: 9, guard: { spear: 80, sword: 60, archer: 110 }, bonus: { wood: .2 } },
    { id: 'f10', kind: 'fort', x: 2117, y: 432, wall: 13, guard: { spear: 130, sword: 150, archer: 90 }, bonus: { stone: .3 } },
    { id: 'f11', kind: 'fort', x: 2808, y: 518, wall: 10, guard: { spear: 100, sword: 80, archer: 100 }, bonus: { silver: .2, wood: .1 } },
    { id: 'f12', kind: 'fort', x: 3859, y: 173, wall: 15, guard: { spear: 160, sword: 170, archer: 150, hcav: 30 }, bonus: { stone: .2, silver: .2 } },
    { id: 's5', sea: true, kind: 'site', x: 922, y: 1987, needHall: 16 },
    { id: 's6', kind: 'site', x: 3139, y: 490, needHall: 18 },
    { id: 's4', kind: 'site', x: 2677, y: 2209, needHall: 14 },
    { id: 's1', kind: 'site', x: 1815, y: 1722, secs: 600, needHall: 8 },
    { id: 's2', kind: 'site', x: 2388, y: 1806, secs: 500, needHall: 10 },
    { id: 's3', kind: 'site', x: 2597, y: 1275, secs: 900, needHall: 12 }
  ];
  const HOME = { x: 2178, y: 1345 };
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
    { id: 't32', kind: 'level', what: 'hall', n: 10, reward: { wood: 30000, stone: 30000, silver: 20000 } }
  ];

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
      buildings: 'Budovy', empty: 'Volná parcela', away: 'Zatímco jsi byl pryč', awaySub: 'Osada pracovala {t}', ok: 'Pokračovat',
      shortHands: 'Chybí pracovníci – výroba běží na {p} %', reset: 'Začít znovu', resetAsk: 'Opravdu smazat celou osadu?', yes: 'Smazat', no: 'Zpět',
      lang: 'English', done: 'Hotovo: {b} ({l})', claimed: 'Odměna vyzvednuta',
      army: 'Vojsko', power: 'síla', recruit: 'Verbovat', training: 'Ve výcviku', raids: 'Výpravy', march: 'Vyrazit', units: 'Jednotky',
      u_spear: 'Kopiník', u_sword: 'Šermíř', u_axe: 'Sekerník', u_archer: 'Lučištník', u_scout: 'Zvěd', u_lcav: 'Lehká jízda', u_hcav: 'Těžká jízda', u_ram: 'Beranidlo',
      needLevel: 'od úrovně {n}', c1: 'Lapkové v lese', c2: 'Tábor zbojníků', c3: 'Bažinní lupiči', c4: 'Vypálená tvrz', c5: 'Vlčí průsmyk', c6: 'Medvědí jeskyně',
      f1: 'Starý brod', f2: 'Strážní věž', f3: 'Opuštěná štola', s1: 'Tichá zátoka', s2: 'Vinný vrch', s3: 'Horská louka',
      c7: 'Menhiry', c8: 'Rudý kaňon', c9: 'Kamenný kruh', c10: 'Zřícený maják', c11: 'Pašerácká zátoka', c12: 'Stepní nájezdníci', f4: 'Kamenný most', f5: 'Spálené hradiště', f6: 'Starý lom', f7: 'Jezerní ostrov', s4: 'Říční delta', p_s4: 'Rybářské město',
      c13: 'Sopečný ostrov', c14: 'Vrak na útesech', c15: 'Severní ostrov', c16: 'Dračí sluj', c17: 'Zamrzlá věž', c18: 'Obří schody', f8: 'Mořská pevnost', f9: 'Věž na útesu', f10: 'Trpasličí brána', f11: 'Horský klášter', f12: 'Orlí hrad', s5: 'Ostrovní zátoka', p_s5: 'Ostrovní přístav', s6: 'Skryté údolí', p_s6: 'Horské město',
      bot: 'Osada souseda', owner: 'Vládce', points: 'body', rank: 'Žebříček kraje', you: 'Ty', shield: 'Pod ochranou ještě', stockNow: 'Zásoby k odnesení', hallLv: 'Úroveň osady',
      raided: 'Přepadení!', heldOff: 'Útok odražen', plundered: 'Osada vyrabována', attacker: 'Útočník', stolen: 'Odneseno', protect: 'Jsi pod ochranou nováčka do úrovně osady 3',
      region: 'Mapa kraje', backHome: 'Zpět do osady', camp: 'Tábor', fort: 'Pevnost', site: 'Místo pro sídlo', held: 'Je tvoje', unknown: 'Posádka neznámá – pošli zvěda',
      scoutIt: 'Vyslat zvěda', attack: 'Zaútočit', pickArmy: 'Koho poslat', all: 'Vše', none: 'Nikoho', travel: 'Cesta tam', lootNow: 'Kořist', regrow: 'obnoví se za',
      bonus: 'Bonus za držení', b_wood: 'dřevo', b_stone: 'kámen', b_silver: 'stříbro', siteSoon: 'Tady půjde založit nové sídlo. Připravujeme.',
      phall: 'Přístavní správa', pdock: 'Rybářské molo', phouses: 'Rybářské domky', pware: 'Přístavní sklad', ptrade: 'Obchodní stanice', pyard: 'Loděnice', plight: 'Maják',
      d_phall: 'Řídí přístav. Každá úroveň dovolí stavět ostatní přístavní budovy o dvě úrovně výš a zrychluje stavbu.', d_pdock: 'Rybáři z mola nakrmí další obyvatele i vojáky celé říše.', d_phouses: 'Domky pro rybáře a námořníky. Víc lůžek znamená víc lidí.',
      d_pware: 'Zboží z lodí se skládá tady. Zvětšuje sklady celé říše.', d_ptrade: 'Kupci vykupují zboží z lodí. Přináší stříbro.', d_pyard: 'Staví lodě. Bez loděnice se vojsko nedostane na ostrovy; vyšší úroveň zrychluje plavbu.', d_plight: 'Bezpečně navádí kupecké lodě. Obchodní stanice díky němu vydělá víc.',
      portName: 'Tichá zátoka', foundPort: 'Založit přístav', enterPort: 'Vstoupit do přístavu', toVillage: 'Do vesnice', toPort: 'Do přístavu', foundSub: 'Druhá osada tvé říše: vlastní stavby, rybáři, obchod a lodě na ostrovy.', founded: 'Přístav založen!', yourTown: 'Tvoje osada',
      needPHall: 'Nejdřív zvyš přístavní správu', needHomeHall: 'Přístavní správa nemůže být výš než radnice ve vesnici', needShips: 'Po moři – postav v přístavu loděnici', overSea: 'Leží za mořem', fx_sail: 'Rychlost plavby', fx_trade: 'Výnos obchodní stanice', siteNeed: 'Od úrovně osady {n}',
      p_s1: 'Přístav', p_s2: 'Klášter s vinicemi', p_s3: 'Horní městečko', marching: 'Na pochodu', returning: 'Vrací se', tooMany: 'Na pochodu už jsou tři oddíly', pickSome: 'Vyber, koho poslat', needScout: 'Potřebuješ zvěda (stáje)',
      scouted: 'Zvědové se vrátili', captured: 'Pevnost obsazena', raidsOnMap: 'Výpravy najdeš na mapě kraje', openMap: 'Otevřít mapu',
      att: 'útok', def: 'obrana', carry: 'unese', guards: 'Posádka', wall: 'hradby', f_sure: 'Jasná výhra', f_good: 'Dobré šance', f_even: 'Vyrovnané', f_bad: 'Nebezpečné', noArmy: 'Nemáš vojsko',
      report: 'Hlášení z výpravy', won: 'Vítězství', lostFight: 'Porážka', losses: 'Ztráty', loot: 'Kořist', nothing: 'nic', armyAtt: 'Útok', armyDef: 'Obrana osady',
      onRaid: 'Vojsko je na výpravě', noFood: 'Osada víc krků neuživí – rozšiř statek nebo rybárnu', noPeople: 'Osada potřebuje aspoň 5 obyvatel', weak: 'Slabé vojsko', needPower: 'potřeba síla {n}',
      raidBack: 'Vojsko se vrátilo: {t}', lost: 'padlo {n}', noLoss: 'beze ztrát',
      trade: 'Směna', tradeDone: 'Vyměněno', noMarket: 'Postav tržiště'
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
      buildings: 'Buildings', empty: 'Empty plot', away: 'While you were away', awaySub: 'The village worked for {t}', ok: 'Continue',
      shortHands: 'Short of workers – output at {p}%', reset: 'Start over', resetAsk: 'Really erase the whole village?', yes: 'Erase', no: 'Back',
      lang: 'Česky', done: 'Finished: {b} ({l})', claimed: 'Reward collected',
      army: 'Army', power: 'power', recruit: 'Recruit', training: 'In training', raids: 'Raids', march: 'March', units: 'Units',
      u_spear: 'Spearman', u_sword: 'Swordsman', u_axe: 'Axeman', u_archer: 'Archer', u_scout: 'Scout', u_lcav: 'Light cavalry', u_hcav: 'Heavy cavalry', u_ram: 'Ram',
      needLevel: 'from level {n}', c1: 'Bandits in the woods', c2: 'Outlaw camp', c3: 'Marsh robbers', c4: 'Burned keep', c5: 'Wolf pass', c6: 'Bear cave',
      f1: 'Old ford', f2: 'Watchtower', f3: 'Abandoned mine', s1: 'Quiet bay', s2: 'Vine hill', s3: 'Mountain meadow',
      c7: 'Standing stones', c8: 'Red canyon', c9: 'Stone ring', c10: 'Ruined lighthouse', c11: 'Smugglers’ cove', c12: 'Steppe raiders', f4: 'Stone bridge', f5: 'Burnt hill fort', f6: 'Old quarry', f7: 'Lake island', s4: 'River delta', p_s4: 'Fishing town',
      c13: 'Volcano island', c14: 'Wreck on the reef', c15: 'Northern island', c16: 'Dragon’s lair', c17: 'Frozen tower', c18: 'Giant’s stair', f8: 'Sea fortress', f9: 'Tower on the stack', f10: 'Dwarven gate', f11: 'Mountain monastery', f12: 'Eagle castle', s5: 'Island cove', p_s5: 'Island harbour', s6: 'Hidden valley', p_s6: 'Mountain town',
      bot: 'Neighbour’s village', owner: 'Ruler', points: 'points', rank: 'Region ranking', you: 'You', shield: 'Protected for', stockNow: 'Stock to carry off', hallLv: 'Village level',
      raided: 'Raid!', heldOff: 'Attack repelled', plundered: 'Village plundered', attacker: 'Attacker', stolen: 'Taken', protect: 'You are under beginner protection until village level 3',
      region: 'Region map', backHome: 'Back to the village', camp: 'Camp', fort: 'Stronghold', site: 'Settlement site', held: 'Yours', unknown: 'Garrison unknown – send a scout',
      scoutIt: 'Send a scout', attack: 'Attack', pickArmy: 'Who to send', all: 'All', none: 'None', travel: 'Travel time', lootNow: 'Loot', regrow: 'regrows in',
      bonus: 'Bonus while held', b_wood: 'wood', b_stone: 'stone', b_silver: 'silver', siteSoon: 'A new settlement can be founded here. Coming soon.',
      phall: 'Harbour Office', pdock: 'Fishing Jetty', phouses: 'Fishermen’s Cottages', pware: 'Harbour Warehouse', ptrade: 'Trading Post', pyard: 'Shipyard', plight: 'Lighthouse',
      d_phall: 'Runs the harbour. Each level lets the other harbour buildings rise two levels higher and speeds up building.', d_pdock: 'Fishermen from the jetty feed more villagers and soldiers across your realm.', d_phouses: 'Homes for fishermen and sailors. More beds, more people.',
      d_pware: 'Goods from the ships are stacked here. Enlarges the storage of your whole realm.', d_ptrade: 'Merchants buy up goods from the ships. Brings silver.', d_pyard: 'Builds ships. Without it your army cannot reach the islands; higher levels sail faster.', d_plight: 'Guides merchant ships in safely. The trading post earns more.',
      portName: 'Quiet Bay', foundPort: 'Found the harbour', enterPort: 'Enter the harbour', toVillage: 'To the village', toPort: 'To the harbour', foundSub: 'The second settlement of your realm: its own buildings, fishermen, trade and ships to the islands.', founded: 'Harbour founded!', yourTown: 'Your settlement',
      needPHall: 'Raise the harbour office first', needHomeHall: 'The harbour office cannot outrank the village hall', needShips: 'Across the sea – build a shipyard in the harbour', overSea: 'Lies across the sea', fx_sail: 'Sailing speed', fx_trade: 'Trading post income', siteNeed: 'From village level {n}',
      p_s1: 'Harbour', p_s2: 'Monastery with vineyards', p_s3: 'Mining town', marching: 'Marching', returning: 'Returning', tooMany: 'Three parties are already out', pickSome: 'Choose who to send', needScout: 'You need a scout (stables)',
      scouted: 'The scouts are back', captured: 'Stronghold captured', raidsOnMap: 'Raids are on the region map', openMap: 'Open the map',
      att: 'attack', def: 'defence', carry: 'carries', guards: 'Garrison', wall: 'wall', f_sure: 'Certain win', f_good: 'Good odds', f_even: 'Even', f_bad: 'Dangerous', noArmy: 'You have no army',
      report: 'Raid report', won: 'Victory', lostFight: 'Defeat', losses: 'Losses', loot: 'Loot', nothing: 'nothing', armyAtt: 'Attack', armyDef: 'Village defence',
      onRaid: 'The army is away on a raid', noFood: 'The village cannot feed more mouths – enlarge the farm or fishery', noPeople: 'The village needs at least 5 villagers', weak: 'Army too weak', needPower: 'needs power {n}',
      raidBack: 'The army is back: {t}', lost: '{n} fell', noLoss: 'no losses',
      trade: 'Exchange', tradeDone: 'Exchanged', noMarket: 'Build a market'
    }
  };

  window.VillageData = Object.freeze({ BUILDINGS, ORDER, RES, TASKS, TEXT, UNITS, SPEED, REGION, HOME, BOTS, MOODS, REGION_SIZE, TOWNS });
})();
