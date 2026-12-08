/* Life in the harbour, in map pixels (1536 x 1024). Open the game with ?town=port&paths=1 to see the routes. */
window.PortPaths = {
  /* the dirt road: down from the woods, past the harbour office and the trading post, out to the east */
  main: [[770, 40], [748, 100], [760, 170], [850, 215], [985, 250], [1110, 268], [1250, 318], [1400, 380], [1536, 412]],
  side: [
    [[770, 40], [748, 100], [760, 170], [700, 215], [600, 250], [520, 262]],                               // to the cottages
    [[1536, 412], [1400, 380], [1250, 318], [1110, 268], [985, 250], [930, 330], [900, 420], [860, 455]],   // down to the jetty
    [[520, 262], [640, 330], [780, 420], [900, 470], [1010, 540], [1090, 610]]                              // along the beach to the shipyard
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
