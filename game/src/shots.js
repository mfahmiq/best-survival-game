// Emberfall Vale — screenshot staging. A ?shot= URL rebuilds one exact moment
// of the game (same seed, same camp, same wolves) so the screenshots are real
// renders of the game's own code, not composites: ?shot=cover, day, dusk, dawn.
import { TUNING } from './config.js';

const SHOT_SEED = 20261130;

function buildCamp(game, withWalls) {
  const { world, player } = game;
  player.inventory.wood = 14;
  player.inventory.stone = 9;
  player.inventory.berry = 7;
  player.inventory.meal = 2;
  player.inventory.torch = 1;
  player.torchLit = true;
  world.structures.push({ kind: 'campfire', x: TUNING.worldWidth / 2 + 60, y: TUNING.worldHeight / 2 + 30, fuel: 68, flicker: 0.4 });
  if (withWalls) {
    const cx = TUNING.worldWidth / 2 + 60;
    const cy = TUNING.worldHeight / 2 + 30;
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + 0.3;
      world.structures.push({ kind: 'wall', x: cx + Math.cos(angle) * 150, y: cy + Math.sin(angle) * 120 });
    }
  }
}

function placeWolves(game, count, distance) {
  const { world, player, pack } = game;
  for (let i = 0; i < count; i++) {
    const angle = -0.9 + i * 0.75;
    pack.wolves.push({
      x: player.x + Math.cos(angle) * distance,
      y: player.y + Math.sin(angle) * distance,
      hp: TUNING.wolfHealth,
      state: i === 0 ? 'charge' : 'stalk',
      stateTimer: 2,
      biteTimer: 0,
      phase: i * 1.3,
      flashTimer: 0,
    });
  }
}

export function stageShot(game, name) {
  const { world, player } = game;
  world.seed = SHOT_SEED;
  player.x = TUNING.worldWidth / 2;
  player.y = TUNING.worldHeight / 2;
  player.health = 82;
  player.hunger = 64;
  game.state = 'playing';
  game.shotMode = true;
  if (name === 'day') {
    world.timeOfDay = 0.3;
    world.day = 1;
    player.inventory.wood = 6;
    player.inventory.stone = 4;
    player.inventory.berry = 5;
    player.x = TUNING.worldWidth / 2 - 40;
    player.y = TUNING.worldHeight / 2 + 60;
    // A tree beside the player, already half-chopped, shows the gathering.
    const tree = world.nodes.find((n) => n.kind === 'tree');
    if (tree) {
      tree.x = player.x + 70;
      tree.y = player.y - 30;
      tree.hp = 1;
    }
    const bush = world.nodes.find((n) => n.kind === 'bush');
    if (bush) {
      bush.x = player.x - 90;
      bush.y = player.y + 80;
    }
  } else if (name === 'dusk') {
    world.timeOfDay = 0.66;
    world.day = 2;
    buildCamp(game, true);
    placeWolves(game, 2, 320);
    player.x = TUNING.worldWidth / 2 - 30;
    player.y = TUNING.worldHeight / 2 + 90;
    player.health = 74;
    player.hunger = 52;
  } else if (name === 'dawn') {
    world.timeOfDay = 0.97;
    world.day = 3;
    world.raining = false;
    buildCamp(game, true);
    placeWolves(game, 1, 420);
    player.x = TUNING.worldWidth / 2 - 10;
    player.y = TUNING.worldHeight / 2 + 110;
    player.health = 91;
    player.hunger = 71;
    player.inventory.meal = 3;
  } else {
    // cover: deep night, fire roaring, palisade up, wolves at the light's edge.
    world.timeOfDay = 0.82;
    world.day = 2;
    world.raining = true;
    world.rainTimer = 20;
    buildCamp(game, true);
    placeWolves(game, 3, 210);
    player.x = TUNING.worldWidth / 2 - 20;
    player.y = TUNING.worldHeight / 2 + 70;
  }
  return name;
}

export function readShotParam() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function readSeedParam() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 20261130;
}
