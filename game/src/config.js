// Emberfall Vale — tuning constants for the whole game. One place holds every
// number the designers argue about: world size, day length, drain rates, costs.
export const WORLD = {
  width: 2600,
  height: 1700,
  trees: 46,
  rocks: 22,
  bushes: 26,
  pond: { x: 1950, y: 420, rx: 260, ry: 150 },
};

export const DAY_LENGTH = 80; // seconds per full day
export const DAY_END = 52; // daylight ends, dusk begins
export const DUSK_END = 62; // dusk ends, night begins
export const WIN_DAY = 6; // reaching the dawn of day 6 wins the game

export const PLAYER = {
  radius: 16,
  speed: 205,
  maxHp: 100,
  maxHunger: 100,
  maxWarmth: 100,
  gatherRange: 86,
  swingTime: 0.32,
  swingCooldown: 0.38,
  chopDamage: 1,
  attackDamage: 34,
  attackRange: 92,
};

export const COST = {
  campfire: { wood: 5 },
  shelter: { wood: 8, stone: 4 },
  torch: { wood: 2, fiber: 1 },
};

export const YIELD = {
  treeWood: 3,
  treeHits: 3,
  rockStone: 2,
  rockHits: 3,
  bushBerries: 2,
  bushFiber: 1,
};

export const DRAIN = {
  hungerPerSecond: 0.55,
  warmthNightPerSecond: 2.4,
  warmthDayPerSecond: -1.6, // negative drains warm the player back up
  starveHpPerSecond: 2.2,
  freezeHpPerSecond: 2.6,
  regenHpPerSecond: 1.8,
  fireWarmRadius: 190,
  shelterWarmRadius: 110,
  fireFuelPerSecond: 0.55,
};

export const WOLF = {
  radius: 15,
  speed: 148,
  hp: 68,
  biteDamage: 12,
  biteCooldown: 1.1,
  senseRadius: 560,
  avoidFireRadius: 130,
  avoidShelterRadius: 100,
};

export const SCREEN = {
  title: 'title',
  play: 'play',
  over: 'over',
  win: 'win',
  paused: 'paused',
};

export const VIEW = { width: 1280, height: 720 };
