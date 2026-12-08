/* Life in the fishing town in the delta, in map pixels (1536 x 1024). Open the game with ?town=delta&paths=1 to see the routes. */
window.DeltaPaths = {
  /* Traced over the map with every building at its largest, so figures keep to open ground:
     from the reed cutters over the eastern bridge, along the foot of the reeve's square and over the western bridge */
  main: [[1250, 445], [1100, 440], [1040, 428], [905, 398], [800, 410], [640, 428], [535, 442], [420, 470]],
  side: [
    [[60, 80], [180, 112], [330, 172], [470, 178], [575, 190]]                              // the lane below the stilt cottages
  ],
  sea: [
    [[400, 540], [600, 590], [760, 680], [850, 800], [930, 920], [1000, 1100]],             // down the middle channel to the sea
    [[-90, 860], [150, 900], [330, 960], [420, 1100]],                                      // along the surf
    [[1000, 1100], [930, 920], [850, 800], [760, 680], [600, 590], [430, 545]]
  ]
};
window.DeltaPeople = [
  { src: 'fisher', size: 46 }, { src: 'fisher', size: 46 }, { src: 'fishwife', size: 44 }, { src: 'fishwife', size: 44 }, { src: 'woodcutter', size: 46 },
  { src: 'woman', size: 44 }, { src: 'merchant', size: 46 }, { src: 'girl', size: 38 }, { src: 'sailor', size: 46 },
  { src: 'rowboat', size: 84, sea: true }, { src: 'sailboat', size: 120, sea: true }, { src: 'rowboat', size: 84, sea: true }
];
/* chimneys (smoke) and open fires (glow), by building and picture stage */
window.DeltaAnchors = {
  smoke: {
    "dsmoke-1": [[704, 100]], "dsmoke-2": [[696, 88], [741, 98]], "dsmoke-3": [[720, 75]], "dsmoke-4": [[658, 72], [726, 82]], "dsmoke-5": [[635, 92], [658, 95], [712, 108]],
    "dsalt-2": [[256, 490]], "dsalt-3": [[215, 476]], "dsalt-4": [[256, 459], [293, 464]], "dsalt-5": [[199, 396], [226, 404]]
  },
  fire: { "dsalt-3": [194, 544], "dsalt-4": [231, 539] }
};
