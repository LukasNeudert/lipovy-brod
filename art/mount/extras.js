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
/* chimneys (smoke) and open fires (glow), by building and picture stage */
window.MountAnchors = {
  smoke: {
    "msmelt-1": [[482, 374]], "msmelt-2": [[445, 306]], "msmelt-3": [[436, 311], [487, 341]],
    "msmelt-4": [[381, 306], [454, 324], [516, 346]], "msmelt-5": [[397, 278], [455, 306]],
    "mhouses-2": [[425, 71], [520, 116], [459, 146]],
    "mhouses-3": [[253, 105], [400, 75], [488, 95], [580, 128], [335, 135]],
    "mhouses-4": [[281, 117], [358, 92], [438, 64], [494, 97], [584, 97], [354, 152]],
    "mhouses-5": [[224, 97], [384, 62], [462, 67], [559, 92]],
    "mmine-4": [[1283, 227]], "mpasture-3": [[1219, 528]]
  },
  fire: {
    "msmelt-1": [466, 441], "msmelt-2": [478, 456], "msmelt-3": [509, 468], "msmelt-4": [549, 466], "msmelt-5": [592, 446],
    "mtower-3": [103, 230], "mtower-4": [94, 223], "mtower-5": [100, 157]
  }
};
