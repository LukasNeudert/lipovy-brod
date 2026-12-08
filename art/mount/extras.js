/* Life in the mountain town, in map pixels (1536 x 1024). Open the game with ?town=mount&paths=1 to see the routes. */
window.MountPaths = {
  /* the mule track: in from the east below the cave, past the hall, over the footbridge and out to the west */
  main: [[1536, 560], [1380, 520], [1230, 490], [1090, 540], [960, 600], [840, 650], [700, 680], [560, 672], [470, 655], [330, 640], [170, 660], [0, 690]],
  side: [
    [[1536, 560], [1380, 520], [1230, 490], [1090, 540], [960, 600], [860, 520], [760, 450]],            // up to the hall
    [[0, 690], [170, 660], [330, 640], [470, 655], [560, 672], [700, 680], [840, 650], [960, 700], [1100, 740]]   // to the dairy
  ]
};
window.MountPeople = [
  { src: 'miner', size: 46 }, { src: 'miner', size: 46 }, { src: 'monk', size: 46 }, { src: 'woodcutter', size: 46 }, { src: 'farmer', size: 46 },
  { src: 'woman', size: 44 }, { src: 'merchant', size: 46 }, { src: 'soldier', size: 46 }, { src: 'girl', size: 38 }, { src: 'cart', size: 90, cart: true }
];
window.MountAnchors = { smoke: {}, fire: {} };
