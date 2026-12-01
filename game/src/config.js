// Emberfall Vale — tuning constants. One place holds every number the game
// balances on, so a balance pass touches this file and nothing else.
export const TUNING = {
  worldWidth: 2600,
  worldHeight: 1900,
  viewZoom: 1.35, // the camera zooms in so the wanderer, the fire and the wolves read at a glance
  dayLengthSeconds: 240,
  dayFraction: 0.62, // 0 .. dayFraction is daylight
  duskFraction: 0.7, // dayFraction .. duskFraction is sunset
  nightFraction: 0.95, // duskFraction .. nightFraction is night
  nightsToWin: 3,
  playerSpeed: 185,
  playerRadius: 16,
  swingRange: 78,
  swingCooldownSeconds: 0.34,
  swingArcRadians: 1.1,
  axeDamage: 1,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrainPerSecond: 0.55,
  hungerDrainNightMultiplier: 1.6,
  starvingDamagePerSecond: 3,
  healthRegenNearFirePerSecond: 4,
  wolfBiteDamage: 12,
  wolfBiteCooldownSeconds: 1.1,
  wolfSpeed: 118,
  wolfChargeSpeed: 205,
  wolfHealth: 3,
  wolfSpawnPerNight: 2, // plus one per night already survived
  wolfFirelightFearRadius: 150,
  campfireLightRadius: 190,
  campfireFuelSeconds: 90,
  campfireFeedSeconds: 60,
  torchLightRadius: 110,
  wallBlockRadius: 26,
  treeChops: 3,
  rockChops: 3,
  bushPicks: 2,
  nodeRegrowSeconds: 45,
  rainChancePerSecond: 0.004,
  rainDurationSeconds: 25,
  rainFireDrainMultiplier: 2,
};

export const RECIPES = {
  campfire: { wood: 5, stone: 3, name: 'Campfire', key: '3', blurb: 'Light, warmth and cooking. Wolves will not cross its glow.' },
  wall: { wood: 4, name: 'Palisade', key: '4', blurb: 'A wooden wall. Wolves cannot pass it.' },
  torch: { wood: 2, name: 'Torch', key: '5', blurb: 'A small light that follows you into the dark.' },
  meal: { berry: 3, name: 'Cooked Meal', key: '2', blurb: 'Roast berries at a campfire. Restores 40 hunger and 25 health.' },
};

export const COSTS = {
  eatBerryHunger: 18,
  eatMealHunger: 40,
  eatMealHealth: 25,
};

export const COLORS = {
  grassLight: '#5d8a3c',
  grassDark: '#4a7030',
  groundPath: '#8a6f45',
  trunk: '#6b4a2f',
  canopy: '#2f6b2a',
  canopyLight: '#3f8a35',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  berry: '#c0392b',
  bush: '#2a5d24',
  playerCloak: '#7a4a21',
  playerHood: '#5d3416',
  wolfFur: '#7d7d88',
  wolfDark: '#55555f',
  fireCore: '#ffd23e',
  fireMid: '#ff8c1a',
  fireEdge: '#e2481f',
  hudWood: '#3d2a17',
  hudWoodEdge: '#8a6f45',
  hudParchment: '#f2e3c0',
};
