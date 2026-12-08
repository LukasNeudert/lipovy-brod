/* Static content: buildings, tasks and all texts (Czech + English). */
(() => {
  'use strict';

  /* cost = base × 1.6^(level-1), time = secs × 1.7^(level-1), output = out × level × 1.25^(level-1) */
  const BUILDINGS = {
    sawmill: { cost: { wood: 40, stone: 30 }, secs: 10, makes: 'wood', out: 120, workers: 2 },
    quarry: { cost: { wood: 60, stone: 10, gold: 20 }, secs: 15, makes: 'stone', out: 90, workers: 2 },
    houses: { cost: { wood: 70, stone: 40 }, secs: 15, beds: 6 },
    farm: { cost: { wood: 50, gold: 20 }, secs: 12, feeds: 8, workers: 1 },
    market: { cost: { wood: 80, stone: 60, gold: 40 }, secs: 25, makes: 'gold', out: 70, workers: 2 },
    hall: { cost: { wood: 120, stone: 120, gold: 80 }, secs: 40 },
    fishery: { cost: { wood: 60, gold: 15 }, secs: 14, feeds: 6, workers: 1 },
    smithy: { cost: { stone: 90, gold: 60 }, secs: 30, workers: 1, needHall: 1 },
    tavern: { cost: { wood: 110, stone: 50, gold: 50 }, secs: 30, workers: 1, needHall: 1 },
    store: { cost: { wood: 100, stone: 70 }, secs: 25, needHall: 1 },
    lodge: { cost: { wood: 60, stone: 70, gold: 30 }, secs: 30, makes: 'wood', out: 100, workers: 2, needHall: 2 },
    stables: { cost: { wood: 130, stone: 60, gold: 40 }, secs: 35, workers: 1, needHall: 2 },
    windmill: { cost: { wood: 120, stone: 80 }, secs: 35, workers: 1, needHall: 2 },
    mine: { cost: { wood: 150, stone: 60, gold: 80 }, secs: 45, makes: 'gold', out: 110, workers: 3, needHall: 3 },
    vineyard: { cost: { wood: 140, gold: 90 }, secs: 40, makes: 'gold', out: 85, workers: 2, needHall: 3 },
    castle: { cost: { wood: 400, stone: 500, gold: 300 }, secs: 120, needHall: 4 },
    barracks: { cost: { wood: 160, stone: 120, gold: 80 }, secs: 45, needHall: 2 }
  };
  /* Soldiers are recruited in the barracks from villagers. `need` = barracks level that unlocks the unit. */
  const UNITS = {
    spear: { need: 1, cost: { gold: 25, wood: 10 }, secs: 15, power: 4 },
    archer: { need: 3, cost: { gold: 45, wood: 25 }, secs: 25, power: 7 },
    rider: { need: 6, cost: { gold: 110, wood: 20 }, secs: 45, power: 16, stables: 1 }
  };
  /* Places the army can march to. It needs at least `power`; a stronger army loses fewer men. */
  const RAIDS = [
    { id: 'r1', power: 12, secs: 60, loot: { wood: 150, gold: 60 } },
    { id: 'r2', power: 40, secs: 180, loot: { wood: 300, stone: 300, gold: 150 } },
    { id: 'r3', power: 110, secs: 600, loot: { stone: 500, gold: 900 } },
    { id: 'r4', power: 280, secs: 1800, loot: { wood: 2500, stone: 2500, gold: 2000 } },
    { id: 'r5', power: 700, secs: 3600, loot: { wood: 8000, stone: 8000, gold: 7000 } }
  ];
  const ORDER = ['sawmill', 'quarry', 'houses', 'farm', 'fishery', 'market', 'hall', 'smithy', 'tavern', 'store', 'lodge', 'stables', 'windmill', 'mine', 'vineyard', 'castle', 'barracks'];
  const RES = ['wood', 'stone', 'gold'];

  const TASKS = [
    { id: 't1', kind: 'level', what: 'sawmill', n: 1, reward: { wood: 60, stone: 60 } },
    { id: 't2', kind: 'level', what: 'quarry', n: 1, reward: { wood: 80, gold: 30 } },
    { id: 't3', kind: 'level', what: 'houses', n: 1, reward: { wood: 80, stone: 60 } },
    { id: 't4', kind: 'level', what: 'farm', n: 1, reward: { gold: 60 } },
    { id: 't5', kind: 'level', what: 'sawmill', n: 2, reward: { stone: 120 } },
    { id: 't6', kind: 'level', what: 'fishery', n: 1, reward: { wood: 100, gold: 40 } },
    { id: 't7', kind: 'level', what: 'market', n: 1, reward: { wood: 150, stone: 100 } },
    { id: 't8', kind: 'people', n: 12, reward: { gold: 120 } },
    { id: 't9', kind: 'level', what: 'hall', n: 1, reward: { wood: 200, stone: 200, gold: 100 } },
    { id: 't10', kind: 'level', what: 'smithy', n: 1, reward: { wood: 200, gold: 80 } },
    { id: 't11', kind: 'level', what: 'store', n: 1, reward: { stone: 250 } },
    { id: 't12', kind: 'level', what: 'tavern', n: 1, reward: { gold: 200 } },
    { id: 't13', kind: 'level', what: 'sawmill', n: 3, reward: { gold: 150 } },
    { id: 't14', kind: 'level', what: 'quarry', n: 3, reward: { wood: 300 } },
    { id: 't15', kind: 'people', n: 25, reward: { gold: 250 } },
    { id: 't16', kind: 'level', what: 'hall', n: 2, reward: { wood: 400, stone: 400 } },
    { id: 't16a', kind: 'level', what: 'lodge', n: 1, reward: { stone: 300 } },
    { id: 't16b', kind: 'level', what: 'stables', n: 1, reward: { wood: 300 } },
    { id: 't16c', kind: 'level', what: 'windmill', n: 1, reward: { gold: 300 } },
    { id: 't16d', kind: 'level', what: 'barracks', n: 1, reward: { gold: 300, wood: 200 } },
    { id: 't17', kind: 'level', what: 'market', n: 3, reward: { gold: 400 } },
    { id: 't18', kind: 'level', what: 'smithy', n: 3, reward: { wood: 600, stone: 600 } },
    { id: 't19', kind: 'people', n: 45, reward: { gold: 700 } },
    { id: 't19a', kind: 'level', what: 'hall', n: 3, reward: { wood: 800, stone: 800 } },
    { id: 't19b', kind: 'level', what: 'mine', n: 1, reward: { wood: 900 } },
    { id: 't19c', kind: 'level', what: 'vineyard', n: 1, reward: { stone: 900 } },
    { id: 't20', kind: 'level', what: 'houses', n: 6, reward: { wood: 900, stone: 700 } },
    { id: 't21', kind: 'level', what: 'hall', n: 4, reward: { wood: 1500, stone: 1500, gold: 800 } },
    { id: 't22', kind: 'level', what: 'tavern', n: 6, reward: { gold: 1500 } },
    { id: 't23', kind: 'people', n: 90, reward: { gold: 2500 } },
    { id: 't24', kind: 'level', what: 'hall', n: 6, reward: { wood: 5000, stone: 5000, gold: 3000 } },
    { id: 't25', kind: 'level', what: 'castle', n: 1, reward: { gold: 4000 } },
    { id: 't26', kind: 'people', n: 150, reward: { gold: 6000 } },
    { id: 't27', kind: 'level', what: 'castle', n: 3, reward: { wood: 12000, stone: 12000 } },
    { id: 't28', kind: 'level', what: 'hall', n: 8, reward: { wood: 20000, stone: 20000, gold: 12000 } }
  ];

  const TEXT = {
    cs: {
      village: 'Lipový Brod', level: 'Úroveň', wood: 'Dřevo', stone: 'Kámen', gold: 'Zlato', people: 'Obyvatelé',
      sawmill: 'Vodní pila', quarry: 'Kamenolom', houses: 'Chalupy', farm: 'Statek', market: 'Tržiště', hall: 'Kaple a radnice',
      d_sawmill: 'Řeže klády na prkna. Dřevo potřebuje každá stavba.',
      d_quarry: 'Láme kámen ze skály pod vodopádem.',
      d_houses: 'Bydlení pro nové osadníky. Bez lidí nemá kdo pracovat.',
      d_farm: 'Živí osadu. Kolik lidí statek uživí, tolik jich může přijít.',
      d_market: 'Kupci platí zlatem. Čím větší trh, tím víc zlata.',
      d_hall: 'Srdce osady. Zvyšuje úroveň osady, sklady a dovolí vyšší úrovně ostatních budov.',
      fishery: 'Rybárna', smithy: 'Kovárna', tavern: 'Hospoda', store: 'Sklad',
      d_fishery: 'Ryby z řeky uživí další osadníky.',
      d_smithy: 'Lepší nářadí: pila i lom vyrábějí víc.',
      d_tavern: 'Dobré pivo láká nové osadníky a z každého je víc zlata.',
      d_store: 'Víc místa na dřevo, kámen i zlato.',
      fx_tools: 'Bonus pily a lomu', fx_tax: 'Zlato z obyvatele', fx_arrive: 'Rychlost příchodu lidí', locked: 'Odemkne se s úrovní osady {n}',
      lodge: 'Hájovna', stables: 'Stáje', windmill: 'Větrný mlýn', mine: 'Stříbrný důl', vineyard: 'Vinice', castle: 'Tvrz',
      d_lodge: 'Dřevorubci z lesa přivážejí další dřevo.',
      d_stables: 'Koně a povozy zrychlují každou stavbu.',
      d_windmill: 'Mele obilí na mouku: statek i rybárna uživí víc lidí.',
      d_mine: 'Stříbro ze skály se razí na mince.',
      d_vineyard: 'Víno z jižního svahu se dobře prodává.',
      d_castle: 'Sídlo pána osady. Pod jeho ochranou roste veškerá výroba.',
      barracks: 'Kasárny', d_barracks: 'Tady se z osadníků stávají vojáci. Vojsko posíláš na výpravy pro kořist.',
      fx_army: 'Velikost vojska', army: 'Vojsko', power: 'síla', recruit: 'Verbovat', training: 'Ve výcviku', raids: 'Výpravy', march: 'Vyrazit',
      u_spear: 'Kopiník', u_archer: 'Lučištník', u_rider: 'Jezdec', needBarracks: 'Kasárny úr. {n}', needStables: 'Postav stáje',
      r1: 'Lapkové v lese', r2: 'Tábor zbojníků', r3: 'Vypálená tvrz', r4: 'Vlčí průsmyk', r5: 'Dračí sluj',
      onRaid: 'Vojsko je na výpravě', armyFull: 'Kasárny jsou plné – vylepši je', noPeople: 'Osada potřebuje aspoň 5 lidí', weak: 'Slabé vojsko', needPower: 'potřeba síla {n}',
      raidBack: 'Vojsko se vrátilo: {t}', lost: 'padlo {n}', noLoss: 'beze ztrát',
      fx_food: 'Bonus jídla', fx_build: 'Rychlost stavby', fx_all: 'Bonus veškeré výroby', needStore: 'Cena se nevejde do skladu – zvětši sklad nebo radnici',
      build: 'Postavit', upgrade: 'Vylepšit', building: 'Staví se', busy: 'Stavitelé už pracují jinde', notBuilt: 'Nepostaveno',
      cost: 'Cena', costUp: 'Cena vylepšení', time: 'Doba stavby', maxed: 'Nejvyšší úroveň', needHall: 'Nejdřív vylepši kapli a radnici',
      lacking: 'Chybí suroviny', perHour: '/ h', out_wood: 'Výroba dřeva', out_stone: 'Těžba kamene', out_gold: 'Výnos zlata',
      workers: 'Pracovníci', beds: 'Lůžka', feeds: 'Uživí lidí', storage: 'Kapacita skladu', maxLevel: 'Strop ostatních budov',
      task: 'Úkol osady', taskDone: 'Splněno – vyzvednout', reward: 'Odměna', allTasks: 'Osada vzkvétá', allTasksSub: 'Všechny úkoly splněny',
      t_level1: 'Postav: {b}', t_level: '{b} na úroveň {n}', t_people: 'Měj {n} obyvatel',
      buildings: 'Budovy', empty: 'Volná parcela', away: 'Zatímco jsi byl pryč', awaySub: 'Osada pracovala {t}', ok: 'Pokračovat',
      full: 'Sklad plný', shortHands: 'Chybí pracovníci – výroba běží na {p} %', menu: 'Nastavení', reset: 'Začít znovu', resetAsk: 'Opravdu smazat celou osadu?', yes: 'Smazat', no: 'Zpět',
      lang: 'English', done: 'Hotovo: {b} ({l})', claimed: 'Odměna vyzvednuta', taxes: 'Daně', capPeople: 'Místo pro {n} lidí'
    },
    en: {
      village: 'Linden Ford', level: 'Level', wood: 'Wood', stone: 'Stone', gold: 'Gold', people: 'Villagers',
      sawmill: 'Water Sawmill', quarry: 'Quarry', houses: 'Cottages', farm: 'Farmstead', market: 'Market', hall: 'Chapel & Town Hall',
      d_sawmill: 'Saws logs into planks. Every building needs wood.',
      d_quarry: 'Cuts stone from the cliff below the waterfall.',
      d_houses: 'Homes for new settlers. No people, no workers.',
      d_farm: 'Feeds the village. The more it feeds, the more people can come.',
      d_market: 'Merchants pay in gold. A bigger market earns more.',
      d_hall: 'The heart of the village. Raises village level and storage and unlocks higher levels for other buildings.',
      fishery: 'Fishery', smithy: 'Smithy', tavern: 'Tavern', store: 'Storehouse',
      d_fishery: 'Fish from the river feed more settlers.',
      d_smithy: 'Better tools: the sawmill and quarry produce more.',
      d_tavern: 'Good ale draws new settlers and each one pays more gold.',
      d_store: 'More room for wood, stone and gold.',
      fx_tools: 'Sawmill & quarry bonus', fx_tax: 'Gold per villager', fx_arrive: 'Settler arrival speed', locked: 'Unlocks at village level {n}',
      lodge: 'Forester’s Lodge', stables: 'Stables', windmill: 'Windmill', mine: 'Silver Mine', vineyard: 'Vineyard', castle: 'Keep',
      d_lodge: 'Woodcutters bring in more timber from the forest.',
      d_stables: 'Horses and wagons speed up every construction.',
      d_windmill: 'Grinds grain into flour: the farm and fishery feed more people.',
      d_mine: 'Silver from the rock is struck into coins.',
      d_vineyard: 'Wine from the sunny slope sells well.',
      d_castle: 'Seat of the lord. Under its protection all production grows.',
      barracks: 'Barracks', d_barracks: 'Villagers become soldiers here. Send the army on raids for loot.',
      fx_army: 'Army size', army: 'Army', power: 'power', recruit: 'Recruit', training: 'In training', raids: 'Raids', march: 'March',
      u_spear: 'Spearman', u_archer: 'Archer', u_rider: 'Rider', needBarracks: 'Barracks lv {n}', needStables: 'Build stables',
      r1: 'Bandits in the woods', r2: 'Outlaw camp', r3: 'Burned keep', r4: 'Wolf pass', r5: 'Dragon’s lair',
      onRaid: 'The army is away on a raid', armyFull: 'The barracks are full – upgrade them', noPeople: 'The village needs at least 5 people', weak: 'Army too weak', needPower: 'needs power {n}',
      raidBack: 'The army is back: {t}', lost: '{n} fell', noLoss: 'no losses',
      fx_food: 'Food bonus', fx_build: 'Build speed', fx_all: 'Bonus to all output', needStore: 'The cost exceeds your storage – enlarge the storehouse or town hall',
      build: 'Build', upgrade: 'Upgrade', building: 'Under construction', busy: 'Builders are busy elsewhere', notBuilt: 'Not built',
      cost: 'Cost', costUp: 'Upgrade cost', time: 'Build time', maxed: 'Highest level', needHall: 'Upgrade the Chapel & Town Hall first',
      lacking: 'Not enough resources', perHour: '/ h', out_wood: 'Wood output', out_stone: 'Stone output', out_gold: 'Gold income',
      workers: 'Workers', beds: 'Beds', feeds: 'Feeds people', storage: 'Storage', maxLevel: 'Cap for other buildings',
      task: 'Village task', taskDone: 'Done – collect', reward: 'Reward', allTasks: 'The village thrives', allTasksSub: 'All tasks complete',
      t_level1: 'Build: {b}', t_level: '{b} to level {n}', t_people: 'Reach {n} villagers',
      buildings: 'Buildings', empty: 'Empty plot', away: 'While you were away', awaySub: 'The village worked for {t}', ok: 'Continue',
      full: 'Storage full', shortHands: 'Short of workers – output at {p}%', menu: 'Settings', reset: 'Start over', resetAsk: 'Really erase the whole village?', yes: 'Erase', no: 'Back',
      lang: 'Česky', done: 'Finished: {b} ({l})', claimed: 'Reward collected', taxes: 'Taxes', capPeople: 'Room for {n} people'
    }
  };

  window.VillageData = Object.freeze({ BUILDINGS, ORDER, RES, TASKS, TEXT, UNITS, RAIDS, MAX_LEVEL: 20 });
})();
