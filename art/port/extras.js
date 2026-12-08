/* Life in the harbour, in map pixels (1536 x 1024). Open the game with ?town=port&paths=1 to see the routes. */
window.PortPaths = {
  /* the dirt road: in from the east, behind the trading post, up between the cottages and the harbour office to the woods.
     Traced over the map with every building at its largest, so figures keep to open ground. */
  main: [[1536, 405], [1430, 375], [1340, 345], [1250, 330], [1120, 290], [985, 262], [880, 262], [805, 240], [765, 190], [750, 110], [770, 40]],
  side: [
    [[770, 40], [750, 110], [765, 190], [805, 240], [700, 262], [600, 278], [480, 285], [400, 300]],            // the lane below the cottages
    [[1536, 405], [1430, 375], [1340, 345], [1262, 352], [1225, 420], [1170, 468], [1080, 500], [1010, 530]]   // down to the beach between the quay and the shipyard
  ],
  sea: [
    [[-90, 560], [140, 610], [330, 700], [470, 820], [560, 1100]],
    [[-90, 840], [160, 780], [360, 690], [520, 600], [600, 560]],
    [[300, 1100], [330, 900], [420, 740], [560, 620], [620, 575]]
  ]
};
window.PortPeople = [
  { src: 'fisher', size: 46 }, { src: 'fisher', size: 46 }, { src: 'sailor', size: 46 }, { src: 'sailor', size: 46 }, { src: 'fishwife', size: 44 }, { src: 'fishwife', size: 44 },
  { src: 'woman', size: 44 }, { src: 'merchant', size: 46 }, { src: 'girl', size: 38 }, { src: 'cart', size: 90, cart: true },
  { src: 'sailboat', size: 120, sea: true }, { src: 'rowboat', size: 84, sea: true }, { src: 'cog', size: 170, sea: true }
];
/* chimneys (smoke) and open fires (glow), by building and picture stage */
window.PortAnchors = {
  smoke: {
    "phouses-1": [[558, 60], [658, 112]],
    "phouses-2": [[446, 72], [554, 60], [651, 100], [493, 115]],
    "phouses-3": [[426, 60], [541, 62], [626, 52], [678, 95]],
    "phouses-4": [[425, 42], [468, 47], [538, 52], [630, 84], [678, 80]],
    "phouses-5": [[424, 42], [544, 37], [627, 52], [704, 57]],
    "pdock-3": [[772, 306]], "pdock-4": [[801, 313]], "pdock-5": [[730, 250]],
    "phall-4": [[921, 57]],
    "pyard-4": [[1480, 562]], "pyard-5": [[1376, 508]],
    "ptrade-3": [[1132, 196]], "ptrade-4": [[1136, 206]],
    "plight-4": [[262, 105]]
  },
  fire: {
    "plight-1": [182, 116], "plight-2": [165, 93], "plight-3": [180, 55], "plight-4": [182, 55], "plight-5": [188, 45],
    "pyard-4": [1397, 656], "pyard-5": [1389, 640]
  }
};
