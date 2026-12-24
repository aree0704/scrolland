// The eight districts: where each lies, its printed name, its people, its colours, its crop and its landmark.

/**
 * around/along: the middle of the district. ground: its crops from light to dark. wild: grass between fields.
 * roof/wall: what its houses are made of. people: the animal that lives there.
 */
export const DISTRICTS = [
  {
    id: 'helter', name: 'HELTER', around: 1246, along: 270, people: 'ram', landmark: 'Helter Hill',
    ground: ['#a9c27c', '#8fb06a', '#c0d08f', '#7da05c'], wild: '#93b56e', tree: ['#5f8a4c', '#7ba35a'],
    roof: '#6f7f52', wall: '#efe6cf', fieldSize: 74, hedges: 0.75, ink: '#2f4a33', nameAt: [1150, 232], nameSize: 50,
  },
  {
    id: 'tierwick', name: 'TIERWICK', around: 330, along: 330, people: 'badger', landmark: 'The Tiers',
    ground: ['#d9a06f', '#c98a5a', '#e4b98c', '#b97a50'], wild: '#cfa777', tree: ['#8a8f4c', '#a89a55'],
    roof: '#b65a38', wall: '#ecd3b0', fieldSize: 60, hedges: 0.35, ink: '#5a2f22', nameAt: [322, 176], nameSize: 50,
  },
  {
    id: 'windrow', name: 'WINDROW', around: 640, along: 340, people: 'hare', landmark: 'The Great Mill',
    ground: ['#ecc765', '#ddb14c', '#f3d98a', '#cf9f41'], wild: '#d8c06c', tree: ['#8b9a48', '#a5a350'],
    roof: '#8a5a34', wall: '#f6ead0', fieldSize: 92, hedges: 0.45, ink: '#59401c', nameAt: [636, 556], nameSize: 58,
  },
  {
    id: 'longspan', name: 'LONGSPAN', around: 960, along: 360, people: 'otter', landmark: 'Bridge Street',
    ground: ['#8cc3b2', '#73b0a2', '#a9d3c0', '#5f9c93'], wild: '#84b99f', tree: ['#4c8a78', '#6aa38a'],
    roof: '#3f7f86', wall: '#f0ead6', fieldSize: 58, hedges: 0.4, ink: '#1f4a50', nameAt: [972, 452], nameSize: 46,
  },
  {
    id: 'inkwell', name: 'INKWELL', around: 150, along: 1010, people: 'magpie', landmark: 'The Quill',
    ground: ['#7fa8cf', '#6690bd', '#a9c6df', '#4f7aa8'], wild: '#86b0bd', tree: ['#3f6f86', '#568c96'],
    roof: '#33465c', wall: '#dcdcd2', fieldSize: 52, hedges: 0.35, ink: '#1f2f44', nameAt: [150, 850], nameSize: 50,
  },
  {
    id: 'ringlet', name: 'RINGLET', around: 480, along: 980, people: 'pig', landmark: 'The Pear',
    ground: ['#b6cf7a', '#9cbf66', '#cfdf98', '#86ad58'], wild: '#a6c572', tree: ['#6d9a45', '#8bb052'],
    roof: '#c98a4a', wall: '#f3e2c4', fieldSize: 66, hedges: 0.6, ink: '#3c5222', nameAt: [478, 812], nameSize: 50,
  },
  {
    id: 'quarters', name: 'QUARTERS', around: 800, along: 1000, people: 'heron', landmark: 'The Needle',
    ground: ['#eadcae', '#dcc58a', '#f6ecce', '#cbb06e'], wild: '#d3cd94', tree: ['#7c9450', '#98a95c'],
    roof: '#a3a08f', wall: '#f4eedd', fieldSize: 70, hedges: 0.3, ink: '#4b4436', nameAt: [800, 822], nameSize: 48,
  },
  {
    id: 'midmeet', name: 'MIDMEET', around: 1118, along: 1010, people: 'mole', landmark: 'The Meeting Viaduct',
    ground: ['#cf9f8c', '#bb8370', '#e0bda9', '#a56c5c'], wild: '#b3b483', tree: ['#61835a', '#7f9a5c'],
    roof: '#7d4f49', wall: '#e8d9c8', fieldSize: 64, hedges: 0.45, ink: '#432d2c', nameAt: [1118, 850], nameSize: 48,
  },
];

export const districtById = Object.fromEntries(DISTRICTS.map((district) => [district.id, district]));
